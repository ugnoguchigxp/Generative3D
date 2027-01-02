/** Who is on file for a life or a trait that is told of ("poor, and learned by himself"). A name is not looked for here: store.ts does that, exactly. */
import { join } from "node:path";
import type { Document } from "../notes/documents";
import { fill } from "../notes/fill";
import { withRuri } from "../notes/ruri";
import { type Match, prepareVectors, textSearch } from "../notes/search";
import { openReader, readSnapshot, waitForWriter } from "../sqlite";
import type { OnFile } from "./form";
import { inWords } from "./words";

/** Its own index, beside that of the parts: nobody looks for a mug and wants a poet. It may be deleted at any time. */
export const indexFile = join(
	import.meta.dir,
	"../../verification-reports/people/people.sqlite",
);

/** Somebody who lived or is told of everywhere, and not a part of one work. */
const known = ({ kind }: OnFile) => kind === "real" || kind === "legend";

/** Everybody on file as text. The file itself is no text to embed: its numbers mean nothing there, and drown what does
 * (measured: spec/.archived/people-registry-2026-12-31.md). So it is told in words, and each matter for itself, for in
 * one text the clothes drown the life, and one turn of a life the others. */
export const documentsOf = (all: readonly OnFile[]): Document[] =>
	all.map((it) => {
		const { id, line, names, profile, roles = [] } = it;
		const { sex, who, face, hair, clothes, terms } = inWords(it);
		const head = [face && `顔: ${face}`, hair && `髪: ${hair}`].filter(Boolean);
		// Index the choices on the profile separately from the usual outfit.
		const outfits = it.card?.outfits?.map(({ label }) => label) ?? [];
		const details = [
			profile,
			who,
			face,
			hair,
			clothes,
			...terms,
			...outfits,
			roles.join(" "),
		]
			.filter(Boolean)
			.join("\n");
		return {
			name: id,
			source: `catalog/people/${id}.json`,
			title: names.join("、"),
			about: line,
			details: details.includes("ルネサンス")
				? details + "\nルネッサンス"
				: details,
			passages: [
				...new Set([
					...(profile
						? [
								`${line}\n${profile}`,
								...profile.split(/(?<=。)/).filter(Boolean),
							]
						: [`${names[0]}\n${line}`]),
					...(who ? [`${line}\n${who}`] : []),
					...(head.length ? [`${sex}。${head.join("。")}`] : []),
					...(clothes ? [`${sex}。服: ${clothes}`] : []),
					...outfits.map((label) => `${line}\n衣装: ${label}`),
				]),
			],
		};
	});

/** Both searches in one order: high in either, and before that in both. */
export function ranked(found: readonly (readonly Match[])[], limit: number) {
	const ranks = new Map<string, number>();
	for (const matches of found)
		for (const [i, { name }] of matches.entries())
			ranks.set(name, (ranks.get(name) ?? 0) + 1 / (60 + i));
	return [...ranks]
		.sort(([, a], [, b]) => b - a)
		.slice(0, limit)
		.map(([name]) => name);
}

type Tell = (message: string) => void;

/** All that is on file goes into the index, words and vectors; only what changed is embedded anew. */
export async function updateIndex(
	all: readonly OnFile[],
	{ tell, textOnly }: { tell: Tell; textOnly?: boolean },
) {
	using writer = await waitForWriter(indexFile, {
		waiting: () => tell("ほかの索引更新が終わるのを待っています"),
	});
	await fill(writer.db, {
		scope: "all",
		read: () => documentsOf(all),
		tell,
		textOnly,
	});
}

/** Whoever has all of these words in the file. No call to LARM. */
export async function worded(
	all: readonly OnFile[],
	query: string,
	limit: number,
	tell: Tell,
) {
	await updateIndex(all, { tell, textOnly: true });
	using db = openReader(indexFile);
	const by = new Map(all.map((it) => [it.id, it]));
	return textSearch(db, query, limit).map(({ name }) => by.get(name)!);
}

/** For each of the queries the nearest who are known, and the nearest parts of works: a passer-by is not to stand
 * before a poet. */
export async function sought(
	all: readonly OnFile[],
	queries: readonly string[],
	limit: number,
	tell: Tell,
) {
	await updateIndex(all, { tell });
	using db = openReader(indexFile);
	const vectors = await withRuri((ruri) => prepareVectors(db, ruri, queries));
	const by = new Map(all.map((it) => [it.id, it]));
	return readSnapshot(db, () => {
		const near = vectors(all.length);
		return queries.map((query, i) => {
			const both = [near[i]!, textSearch(db, query, all.length)];
			const of = (wanted: boolean) =>
				ranked(
					both.map((found) =>
						found
							.filter(({ name }) => known(by.get(name)!) === wanted)
							.slice(0, Math.max(20, limit)),
					),
					limit,
				).map((id) => by.get(id)!);
			return { query, known: of(true), parts: of(false) };
		});
	});
}
