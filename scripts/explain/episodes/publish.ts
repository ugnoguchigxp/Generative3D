import type { Database } from "bun:sqlite";
import { openWriter } from "../../sqlite";
import type { Document } from "../../notes/documents";
import type { Ruri } from "../../notes/ruri";
import {
	indexText,
	indexVectors,
	pendingVectors,
	textSearch,
	vectorSearch,
} from "../../notes/search";

type Vector = { passage: string; space: string; vector: Uint8Array };
function copy(from: Database, to: Database, docs: Document[]) {
	const get = from.query<Vector, [string]>(
		"SELECT passage,space,vector FROM vectors WHERE passage=?",
	);
	const insert = to.query(
		"INSERT OR REPLACE INTO vectors(passage,space,vector) VALUES (?,?,?)",
	);
	for (const doc of docs)
		for (const passage of doc.passages) {
			const cached = get.get(passage);
			if (cached) insert.run(passage, cached.space, cached.vector);
		}
}

/** The caller holds the shared writer lease. No network I/O inside a transaction.
 * Other scenes, books and the user's personal library are never rewritten. */
export async function publish(
	db: Database,
	docs: Document[],
	ruri: Ruri,
	commit: () => void,
) {
	using stage = openWriter(":memory:");
	indexText(stage.db, docs);
	const ready = db
		.query("SELECT 1 FROM sqlite_master WHERE name='vectors'")
		.get();
	if (ready) copy(db, stage.db, docs);
	const made = await indexVectors(stage.db, ruri);
	const changed = docs.filter((d) => {
		if (!ready) return true;
		const existing = db
			.query<{ texts: string }, string[]>(
				"SELECT (SELECT json_group_array(passage ORDER BY section) FROM passages WHERE part=parts.rowid) AS texts FROM parts WHERE name=? AND title=? AND about=? AND details=? AND source=?",
			)
			.get(
				d.name,
				d.title.normalize("NFKC"),
				d.about.normalize("NFKC"),
				d.details.normalize("NFKC"),
				d.source,
			);
		return (
			existing?.texts !== JSON.stringify(d.passages) ||
			pendingVectors(db, ruri, { name: d.name }).length > 0
		);
	});
	for (const doc of changed) {
		const found = (rows: { name: string }[]) =>
			rows.some((r) => r.name === doc.name);
		if (
			!found(textSearch(stage.db, doc.title, 12)) ||
			!found(await vectorSearch(stage.db, ruri, doc.title, 12))
		)
			throw new Error(doc.name + " の検索に失敗しました。");
	}
	db.transaction(() => {
		for (const doc of changed) indexText(db, [doc], { name: doc.name });
		copy(stage.db, db, changed);
		if (pendingVectors(db, ruri, "all").length)
			throw new Error(
				"索引全体の未変換があります。bun scripts/search.ts index で索引をそろえてください。",
			);
		commit();
	})();
	return { indexed: changed.length, embedded: made };
}
