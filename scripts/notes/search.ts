/** A disposable SQLite index. Text is searchable before the first call to LARM. */
import type { Database } from "bun:sqlite";
import { readSnapshot } from "../sqlite";
import type { Document, Scope } from "./documents";
import { isMotion } from "./motions";
import type { Ruri } from "./ruri";

export type Match = Pick<Document, "name" | "source" | "title"> & {
	score?: number;
	choice?: string | null;
};
const normalize = (s: string) => s.normalize("NFKC");

/** Local proof that the current note is searchable and its passages have been embedded. */
export function indexedNote(db: Database, doc: Document) {
	const row = db
		.query<
			Omit<Document, "passages"> & { texts: string; embedded: number },
			[string]
		>(
			`
			SELECT name,source,title,about,details,
				(SELECT json_group_array(passage ORDER BY section) FROM passages WHERE part=parts.rowid) AS texts,
				(SELECT count(*) FROM passages JOIN vectors USING(passage)
				 WHERE part=parts.rowid AND length(vector)>0) AS embedded
			FROM parts WHERE name=?`,
		)
		.get(doc.name);
	return (
		row?.source === doc.source &&
		row.title === normalize(doc.title) &&
		row.about === normalize(doc.about) &&
		row.details === normalize(doc.details) &&
		row.texts === JSON.stringify(doc.passages) &&
		row.embedded === doc.passages.length
	);
}

export function indexText(
	db: Database,
	docs: Document[],
	scope: Scope = "all",
) {
	if (
		typeof scope === "object" &&
		(docs.length !== 1 || docs[0]!.name !== scope.name)
	)
		throw new Error("指定した部品と説明文が一致しません");
	db.transaction(() => {
		db.run(`
			CREATE VIRTUAL TABLE IF NOT EXISTS parts USING fts5(
				name, title, about, details, source UNINDEXED, tokenize='trigram'
			);
			CREATE TABLE IF NOT EXISTS passages(part INTEGER, section INTEGER, passage TEXT,
				PRIMARY KEY(part,section));
			CREATE TABLE IF NOT EXISTS vectors(passage TEXT PRIMARY KEY, space TEXT, vector BLOB) WITHOUT ROWID;
		`);
		const write = new Map(docs.map((doc) => [doc.name, doc]));
		// Only what changed is written: whoever searches meanwhile is not kept waiting. A newly published note supersedes the
		// entry that used to come from the source file alone. What is not of this scope stays.
		const drop = db.query("DELETE FROM parts WHERE rowid=?");
		const dropPassages = db.query("DELETE FROM passages WHERE part=?");
		const one = typeof scope === "object";
		for (const row of db
			.query<
				Omit<Document, "passages"> & { id: number; texts: string },
				string[]
			>(
				`SELECT rowid AS id,name,source,title,about,details,
				(SELECT json_group_array(passage ORDER BY section) FROM passages WHERE part=parts.rowid) AS texts
				FROM parts ${one ? "WHERE name=?" : ""}`,
			)
			.all(...(one ? [scope.name] : []))) {
			const doc = write.get(row.name);
			if (
				!doc &&
				(one ||
					(scope === "notes" && !row.source.startsWith("catalog/")) ||
					(scope === "scenes" && !row.name.startsWith("scenes/")))
			)
				continue;
			if (
				doc &&
				doc.source === row.source &&
				normalize(doc.title) === row.title &&
				normalize(doc.about) === row.about &&
				normalize(doc.details) === row.details &&
				JSON.stringify(doc.passages) === row.texts
			) {
				write.delete(row.name);
				continue;
			}
			drop.run(row.id);
			dropPassages.run(row.id);
		}
		const add = db.query(
			"INSERT INTO parts(name,title,about,details,source) VALUES (?,?,?,?,?)",
		);
		const block = db.query("INSERT INTO passages VALUES (?,?,?)");
		for (const doc of write.values()) {
			const { lastInsertRowid } = add.run(
				doc.name,
				normalize(doc.title),
				normalize(doc.about),
				normalize(doc.details),
				doc.source,
			);
			doc.passages.forEach((text, j) => block.run(lastInsertRowid, j, text));
		}
		db.run(
			"DELETE FROM vectors WHERE passage NOT IN (SELECT passage FROM passages)",
		);
	})();
}

/** Quoted literal phrases for FTS5. Its trigram tokenizer has no entries for one or two characters. */
export function textSearch(
	db: Database,
	query: string,
	limit: number,
	scope: "all" | "scenes" = "all",
) {
	const terms = normalize(query)
		.toLowerCase()
		.trim()
		.split(/\s+/)
		.filter(Boolean);
	if (!terms.length) throw new Error("検索する言葉が必要です");
	const long = terms.filter((term) => [...term].length >= 3);
	const short = terms.filter((term) => [...term].length < 3);
	const where = short.map(
		() =>
			"instr(lower(name||char(10)||title||char(10)||about||char(10)||details),?)>0",
	);
	const args = [...short];
	if (scope === "scenes") where.push("name GLOB 'scenes/*'");
	if (long.length) {
		where.push("parts MATCH ?");
		args.push(
			long.map((t) => '"' + t.replaceAll('"', '""') + '"').join(" AND "),
		);
	}
	// "SL" stands in "island" too: so short a word counts where it stands by itself.
	const alone = (term: string) => /^[a-z0-9]{1,2}$/.test(term);
	const has = (column: string) =>
		terms
			.map((term) =>
				alone(term)
					? `' '||lower(${column})||' ' GLOB ?`
					: `instr(lower(${column}),?)>0`,
			)
			.join(" AND ");
	const sought = terms.map((term) =>
		alone(term) ? `*[^a-z0-9]${term}[^a-z0-9]*` : term,
	);
	const sql = `SELECT name,title,source FROM parts WHERE ${where.join(" AND ")}
		ORDER BY lower(name)=? DESC,
			(${has("title")}) DESC,
			(${has("about")}) DESC,
			${long.length ? "bm25(parts,10,6,3,1)," : ""} name LIMIT ?`;
	return db
		.query<Match, (string | number)[]>(sql)
		.all(...args, terms.join(" "), ...sought, ...sought, limit);
}

/** Match both the exact passage and the provider's model and tokenization contract. */
export function pendingVectors(db: Database, ruri: Ruri, scope: Scope) {
	const selected = typeof scope === "object";
	const join =
		scope === "all"
			? ""
			: "JOIN parts ON parts.rowid=part AND " +
				(selected
					? "parts.name=?"
					: scope === "scenes"
						? "parts.name GLOB 'scenes/*'"
						: "substr(source,1,8)='catalog/'");
	return db
		.query<{ passage: string }, (string | number)[]>(
			`
		SELECT DISTINCT passage FROM passages ${join}
		LEFT JOIN vectors USING(passage)
		WHERE space IS NOT ? OR length(vector) IS NOT ? ORDER BY length(passage),passage`,
		)
		.all(
			...(selected ? [scope.name] : []),
			JSON.stringify(ruri.space),
			ruri.space.dimension * 4,
		);
}

/** Store each batch before asking for the next. */
export async function indexVectors(
	db: Database,
	ruri: Ruri,
	progress?: (done: number, all: number) => void,
	scope: Scope = "all",
) {
	const space = JSON.stringify(ruri.space);
	const pending = pendingVectors(db, ruri, scope);
	const insert = db.query("INSERT OR REPLACE INTO vectors VALUES (?,?,?)");
	const save = db.transaction((texts: string[], vectors: Float32Array[]) => {
		for (const [i, t] of texts.entries())
			insert.run(t, space, new Uint8Array(vectors[i]!.buffer));
	});
	let done = 0;
	while (done < pending.length) {
		const batch: string[] = [];
		let length = 0;
		for (const { passage } of pending.slice(done, done + 64)) {
			if (length && length + passage.length > 6400) break;
			batch.push(passage);
			length += passage.length;
		}
		save(batch, await ruri.embed(batch, "passage"));
		done += batch.length;
		progress?.(done, pending.length);
	}
	return done;
}

/** The provider normalizes both inputs. Their dot product is the cosine similarity. */
function cosine(query: Float32Array, bytes: Uint8Array) {
	if (bytes.byteLength !== query.byteLength)
		throw new Error("ベクトルの次元が違います");
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	let sum = 0;
	for (let i = 0; i < query.length; i++)
		sum += query[i]! * view.getFloat32(i * 4, true);
	return sum;
}

function requireVectors(db: Database, ruri: Ruri, scope: "all" | "scenes") {
	if (pendingVectors(db, ruri, scope).length)
		throw new Error(
			"今の ruri で未変換の文があります。bun scripts/search.ts index を実行してください",
		);
}

/** Skip the network for an incomplete index, then recheck inside the caller's
 * snapshot because a writer may have committed while we were embedding. */
export async function prepareVectors(
	db: Database,
	ruri: Ruri,
	queries: readonly string[],
	scope: "all" | "scenes" = "all",
) {
	requireVectors(db, ruri, scope);
	const needles: Float32Array[] = [];
	for (const query of queries) {
		const [needle] = await ruri.embed([query], "query");
		needles.push(needle!);
	}
	return (limit: number) => {
		requireVectors(db, ruri, scope);
		const space = JSON.stringify(ruri.space);
		return needles.map((needle) => closest(db, space, needle, limit, scope));
	};
}

export async function vectorSearch(
	db: Database,
	ruri: Ruri,
	query: string,
	limit: number,
) {
	const find = await prepareVectors(db, ruri, [query]);
	return readSnapshot(db, () => find(limit)[0]!);
}

function closest(
	db: Database,
	space: string,
	needle: Float32Array,
	limit: number,
	scope: "all" | "scenes" = "all",
) {
	db.function("cosine", (bytes: Uint8Array) => cosine(needle, bytes));
	// SQLite takes the bare columns for the matching choice from the row attaining the single MAX.
	return db
		.query<Match, [string, number]>(
			`
		SELECT name,title,source,choice,score FROM (
			SELECT part,CASE WHEN section>0 THEN passage END AS choice,max(cosine(vector)) AS score
			FROM passages JOIN vectors USING(passage) WHERE space = ?
			${scope === "scenes" ? "AND part IN (SELECT rowid FROM parts WHERE name GLOB 'scenes/*')" : ""}
			GROUP BY part
		) AS best JOIN parts ON parts.rowid = best.part
		ORDER BY score DESC,name LIMIT ?`,
		)
		.all(space, limit);
}

/** What is most like a part that is in the index, by the vectors that are there: no call to LARM. */
export function alike(db: Database, name: string, limit: number) {
	const own = db
		.query<{ space: string; vector: Uint8Array }, [string]>(
			`SELECT space,vector FROM parts JOIN passages ON part=parts.rowid
			JOIN vectors USING(passage) WHERE name=? AND section=0`,
		)
		.get(name);
	if (!own) throw new Error(`${name} のベクトルは、索引にありません`);
	const needle = new Float32Array(own.vector.slice().buffer);
	return closest(db, own.space, needle, limit + 1)
		.filter((it) => it.name !== name)
		.slice(0, limit);
}

/** What a scene is made of. Each is looked for by itself, or the many props would hide the stage and what is done there. */
const sorts = ["場所", "動き", "物"] as const;
const sortOf = (name: string): (typeof sorts)[number] =>
	name.startsWith("stages/") ? "場所" : isMotion(name) ? "動き" : "物";
/** Both searches in one order: what stands high in either comes first, and what is in both before that. */
export function together(found: readonly (readonly Match[])[], limit: number) {
	const all = new Map<string, Match & { rank: number }>();
	for (const matches of found)
		for (const [i, it] of matches.entries()) {
			const had = all.get(it.name);
			all.set(it.name, {
				...had,
				...it,
				rank: (had?.rank ?? 0) + 1 / (60 + i),
			});
		}
	const sorted = [...all.values()].sort((a, b) => b.rank - a.rank);
	return sorts.map((sort) => ({
		sort,
		parts: sorted.filter((it) => sortOf(it.name) === sort).slice(0, limit),
	}));
}
