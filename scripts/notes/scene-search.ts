import { openReader, readSnapshot } from "../sqlite";
import { indexFile } from "./fill";
import { withRuri } from "./ruri";
import { prepareVectors, textSearch, together } from "./search";

/** Knows the searchable scene notes, including chapters outside the explanation registry. */
export async function searchSceneNotes(
	query: string,
	{ limit = 40, file = indexFile, textOnly = false, connect = withRuri } = {},
) {
	if (!(await Bun.file(file).exists()))
		return { mode: "text" as const, hits: [] };
	using db = openReader(file);
	const vector = textOnly
		? undefined
		: await connect((ruri) =>
				prepareVectors(db, ruri, [query], "scenes"),
			).catch(() => undefined);
	return readSnapshot(db, () => {
		let near: ReturnType<typeof textSearch> | undefined;
		try {
			near = vector?.(limit)[0];
		} catch {
			// Notes may have changed while the query was being embedded.
		}
		const words = textSearch(db, query, limit, "scenes");
		const best = together(near ? [words, near] : [words], limit).flatMap(
			({ parts }) => parts,
		);
		const rows = db
			.query<{ name: string; about: string; details: string }, [string]>(
				"SELECT name,about,details FROM parts WHERE name IN (SELECT value FROM json_each(?))",
			)
			.all(JSON.stringify(best.map(({ name }) => name)));
		const byName = new Map(rows.map((row) => [row.name, row]));
		const hits = best.map(({ name, title, score }) => {
			const row = byName.get(name)!;
			const about = row.about
				.split("\n")
				.filter((line) => !line.startsWith("- 別名:"))
				.slice(1)
				.join(" ");
			const use = /^- 向く: (.+)$/m.exec(row.details)?.[1] ?? "";
			return { name, title, about, use, score };
		});
		return { mode: near ? ("hybrid" as const) : ("text" as const), hits };
	});
}
