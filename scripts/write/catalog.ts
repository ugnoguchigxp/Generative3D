/** Names mentioned in the request, from the same catalog used by the production tools. */
import { join } from "node:path";
import { plain } from "../cast/store";
import { costumes } from "../../src/people/costumes";
import type { Registered } from "../../src/play";
import { repositoryRoot } from "../root";

export function mentions(text: string) {
	const folded = text.normalize("NFKC").toLowerCase();
	const compact = plain(folded);
	// Keep word boundaries for Latin names (e.g. a train is not a strain).
	const words: string[] = folded.match(/[a-z0-9]+/g) ?? [];
	const runs = ` ${words.join(" ")} `;
	return (name: string) => {
		const key = plain(name);
		if (key.length < 2) return false;
		if (!/^[a-z0-9]+$/.test(key)) return compact.includes(key);
		const terms = name
			.normalize("NFKC")
			.toLowerCase()
			.match(/[a-z0-9]+/g);
		return runs.includes(` ${terms!.join(" ")} `) || words.includes(key);
	};
}

/** A role can be requested by its label without naming a particular person. */
export function namedCostumes(text: string) {
	const mentioned = mentions(text);
	return costumes
		.filter(({ name, label }) => name.includes(".") && mentioned(label))
		.map(({ name, label }) => ({ label, costume: name }));
}

export async function namedAssets(text: string, registered: Registered) {
	const mentioned = mentions(text);
	const terms = new Set(
		[...new Intl.Segmenter("ja", { granularity: "word" }).segment(text)].map(
			({ segment }) => segment,
		),
	);
	const root = repositoryRoot();
	const matches = await Promise.all(
		Object.entries({
			stages: registered.stages,
			props: registered.props,
			spells: registered.spells ?? {},
		}).flatMap(([kind, plans]) =>
			Object.keys(plans).map(async (id) => {
				// Stage fixtures are not free props. Their names are in the stage's digest.
				if (kind === "props" && registered.props[id]?.built) return [];
				const note = Bun.file(join(root, "catalog", kind, `${id}.md`));
				if (!(await note.exists())) return [];
				const markdown = await note.text();
				const title = /^# (.+)$/m.exec(markdown)?.[1];
				const aliases =
					/^- 別名: (.+)$/m.exec(markdown)?.[1]?.split("、") ?? [];
				const names = [id, ...aliases, ...(title ? [title] : [])].filter(
					(name) =>
						mentioned(name) ||
						(kind === "props" &&
							/^\p{Script=Han}$/u.test(name) &&
							terms.has(name)),
				);
				return names.length ? [{ kind, id, title, names }] : [];
			}),
		),
	);
	return matches
		.flat()
		.sort(
			(a, b) =>
				Math.max(...b.names.map((name) => name.length)) -
				Math.max(...a.names.map((name) => name.length)),
		)
		.slice(0, 30);
}
