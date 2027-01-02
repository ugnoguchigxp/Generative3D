/** Finds parts for a scene, in an index of its own. See docs/catalog.md. */
import { existsSync } from "node:fs";
import { parseArgs } from "node:util";
import { openReader, readSnapshot } from "./sqlite";
import {
	alike,
	type Match,
	prepareVectors,
	textSearch,
	together,
	vectorSearch,
} from "./notes/search";
import { indexFile, updateIndex } from "./notes/fill";
import { withRuri } from "./notes/ruri";

const usage = `bun scripts/search.ts find "場面" ["次の場面" …] [--from 場面.txt] [--limit 4]   索引を新しくし、場面ごとに場所・動き・物を全文と埋め込みの両方で探す
bun scripts/search.ts find --json --indexed [--scope template|part|scene] [--text-only] -- "名称" ["別名" …]   作成済みの索引を読み、説明付きの検索結果を返す
bun scripts/search.ts near props/mug [--limit 5]   その部品に似た部品
bun scripts/search.ts text "言葉" [--limit 10]
bun scripts/search.ts vector "探したい場面" [--limit 10]
bun scripts/search.ts index [--text-only]`;
const usual = { find: 4, near: 5, text: 10, vector: 10 };

async function main() {
	const {
		values,
		positionals: [action = "", ...words],
	} = parseArgs({
		allowPositionals: true,
		options: {
			"text-only": { type: "boolean" },
			json: { type: "boolean" },
			indexed: { type: "boolean" },
			scope: { type: "string" },
			from: { type: "string" },
			limit: { type: "string" },
			help: { type: "boolean" },
		},
	});
	if (values.help) return console.log(usage);
	if (
		values.scope !== undefined &&
		(!["template", "part", "scene"].includes(values.scope) || action !== "find")
	)
		throw new Error(usage);
	if ((values.json || values.indexed) && action !== "find")
		throw new Error(usage);
	if (action === "index" && !words.length && !values.limit && !values.from)
		return updateIndex("all", values["text-only"]);
	const query = words.join(" ").trim();
	const limit = Number(
		values.limit ?? usual[action as keyof typeof usual] ?? 0,
	);
	if (
		!Object.hasOwn(usual, action) ||
		(values["text-only"] && !(values.indexed && values.json)) ||
		(values.from && action !== "find") ||
		!(query || values.from) ||
		!Number.isSafeInteger(limit) ||
		limit <= 0
	)
		throw new Error(usage);
	if (action === "find") {
		const listed = values.from ? await Bun.file(values.from).text() : "";
		const queries = [...words, ...scenesIn(listed)];
		if (values.scope === "scene") {
			const { searchSceneNotes } = await import("./notes/scene-search");
			if (!queries.length) throw new Error("探す場面がありません");
			if (!values.indexed) await updateIndex("scenes", false, console.error);
			const matches = [];
			let mode: "text" | "hybrid" = "hybrid";
			for (const query of queries) {
				const found = await searchSceneNotes(query, {
					limit,
					textOnly: !!values["text-only"],
				});
				if (found.mode === "text") mode = "text";
				matches.push({ query, hits: found.hits });
			}
			if (values.json) console.log(JSON.stringify({ mode, matches }));
			else
				for (const { query, hits } of matches) {
					console.log(`\n## ${query}`);
					for (const hit of hits)
						console.log(`${hit.name}  ${hit.title}  ${hit.use}`);
				}
		} else await showScenes(queries, limit, values);
	} else if (action === "near") showAlike(query, limit);
	else await showMatches(action as "text" | "vector", query, limit);
}

/** One scene in a line, as in a list of a script or in a memo; headings and empty lines are none. */
export const scenesIn = (text: string) =>
	text
		.split("\n")
		.map((line) => line.replace(/^\s*(?:[-*]|\d+[.)])\s+/, "").trim())
		.filter((line) => line && !line.startsWith("#"));

function opened() {
	if (!existsSync(indexFile))
		throw new Error("先に bun scripts/search.ts index で索引を作ってください");
	return openReader(indexFile);
}

function show(results: readonly Match[]) {
	if (!results.length) console.log("見つかりません");
	for (const row of results) {
		const rank = row.score === undefined ? "" : row.score.toFixed(3) + " ";
		console.log(
			`${rank}${row.name}  ${row.title.slice(0, 120)}  ${row.source}`,
		);
		if (row.choice)
			console.log("  " + row.choice.split("\n").slice(1).join("  "));
	}
}

/** Search the same index from the search command and after registering a note. */
export async function showMatches(
	action: "text" | "vector",
	query: string,
	limit = usual[action],
) {
	using db = opened();
	show(
		action === "text"
			? textSearch(db, query, limit)
			: await withRuri((ruri) => vectorSearch(db, ruri, query, limit)),
	);
}

/** What a new part may be the same as, or be taken for. */
export function showAlike(name: string, limit = usual.near) {
	using db = opened();
	show(readSnapshot(db, () => alike(db, name, limit)));
}

const said = (error: unknown) =>
	error instanceof Error ? error.message : "理由は分かりません";

/** All that is in the checkout now is looked through, or whoever makes a scene would miss what was made an hour ago. */
async function showScenes(
	scenes: readonly string[],
	limit: number,
	options: {
		scope?: string;
		json?: boolean;
		indexed?: boolean;
		"text-only"?: boolean;
	},
) {
	if (!scenes.length) throw new Error("探す場面がありません");
	// A note that somebody else is mending must not keep all parts from being found: the index is then as it was. (On its
	// way this tells of a wait, which is not what was found.)
	const old = options.indexed
		? ""
		: await updateIndex("all", false, console.error).then(() => "", said);
	using db = opened();
	const allowed = options.scope
		? (await import("./explain/search")).searchNames(options.scope)
		: undefined;
	const include = ({ name }: Match) =>
		allowed ? allowed.has(name) : !name.startsWith("scenes/");
	const vectors = options["text-only"]
		? ""
		: await withRuri((ruri) => prepareVectors(db, ruri, scenes)).catch(said);
	const { results, lookup, reason } = readSnapshot(db, () => {
		const every = db
			.query<{ n: number }, []>("SELECT count(*) AS n FROM parts")
			.get()!.n;
		let near: Match[][] | string;
		try {
			near = typeof vectors === "string" ? vectors : vectors(every);
		} catch (error) {
			near = said(error);
		}
		const results = scenes.map((scene, i) => {
			const worded = textSearch(db, scene, every).filter(include).slice(0, 20);
			const both =
				typeof near === "string"
					? [worded]
					: [worded, near[i]!.filter(include)];
			return { scene, groups: together(both, limit) };
		});
		const reason = typeof near === "string" ? near : undefined;
		if (!options.json) return { results, reason };
		// FTS5 does not index equality on name. Fetch the excerpts for the whole batch in one scan.
		const names = results.flatMap(({ groups }) =>
			groups.flatMap(({ parts }) => parts.map((p) => p.name)),
		);
		const lookup = new Map(
			db
				.query<{ name: string; about: string; details: string }, [string]>(
					"SELECT name,about,details FROM parts WHERE name IN (SELECT value FROM json_each(?))",
				)
				.all(JSON.stringify(names))
				.map((row) => [row.name, row]),
		);
		return { results, reason, lookup };
	});
	if (lookup) {
		const matches = results.map(({ scene, groups }) => ({
			query: scene,
			hits: groups
				.flatMap(({ parts }) => parts)
				.sort((a, b) => b.rank - a.rank)
				.map((part) => {
					const row = lookup.get(part.name);
					if (!row)
						throw new Error(
							"検索中に索引が変わりました。もう一度検索してください。",
						);
					const use = row.details
						.split("\n")
						.filter((line) => /^- 向(く|かない):/.test(line))
						.join("\n");
					return {
						...part,
						about: row.about.slice(0, 400),
						use: use.slice(0, 300),
						choice: part.choice?.slice(0, 240),
					};
				}),
		}));
		console.log(
			JSON.stringify({
				mode: reason === undefined ? "hybrid" : "text",
				stale: !!old,
				matches,
			}),
		);
		if (reason) console.error(reason);
		if (old) console.error(old);
		return;
	}
	for (const { scene, groups } of results) {
		console.log(`\n## ${scene}`);
		for (const { sort, parts } of groups) {
			console.log(`### ${sort}`);
			show(parts);
		}
	}
	if (reason !== undefined)
		throw new Error(
			`埋め込みが使えないので、言葉だけで探しました（${reason}）。場面の文ではなく、「帆船」「砂浜」のような短い言葉で引いてください`,
		);
	if (old)
		throw new Error(`索引を新しくできず、前の索引で探しました（${old}）`);
}

if (import.meta.main) {
	try {
		await main();
	} catch (error) {
		console.error(said(error));
		process.exitCode = 1;
	}
}
