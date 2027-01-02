/**
 * What the writer was asked for and could not have, what was missed most often first: bun run missing
 * It only reads, so the studio may be running meanwhile.
 */
import { readAppEnv } from "../api/app/env";
import { openReader } from "../shared/making/sqlite";

/** What is missing is told in a sentence: "ギター（小道具にありません）" is a guitar, whatever is said of it. */
const nameOf = (what: string) => what.split(/[（(]/)[0]!.trim() || what.trim();

export function missing(databaseUrl: string) {
	using db = openReader(databaseUrl);
	const rows = db
		.query<{ what: string; request: string; askedAt: string }, []>(
			`SELECT one.value AS what, request, asked_at AS askedAt
			FROM requests, json_each(requests.without) AS one ORDER BY requests.id DESC`,
		)
		.all();
	return [...Map.groupBy(rows, ({ what }) => nameOf(what))]
		.map(([name, all]) => ({ name, times: all.length, last: all[0]! }))
		.sort((a, b) => b.times - a.times);
}

if (import.meta.main) {
	const all = missing(readAppEnv().databaseUrl);
	for (const { name, times, last } of all)
		console.log(
			`${times}回　${name}　${new Date(last.askedAt).toLocaleDateString("ja-JP")}${last.request && `「${last.request}」`}`,
		);
	if (!all.length) console.log("無かった物の記録はありません。");
}
