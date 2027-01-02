/** What the guides to scripts, and the code that moves a model, say of it: whoever writes its note is not to have to look for that. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { models } from "../../src/props/modelled/plans";
import { root } from "../film/build";

type Said = { at: string; text: string };
/** The guides in which stages and props have their rows. */
const guides = ["play", "things", "stations", "grounds"].map(
	(it) => `docs/${it}.md`,
);
let all: Map<string, Said[]> | undefined;
/** What stands right above the tables, by the names in their rows: it holds for all in them. */
const before = new Map<string, Said[]>();
/** The last words before the table that this line is in, if they are not a heading. */
function aboveOf(lines: readonly string[], row: number) {
	let i = row;
	while (lines[i]?.startsWith("|")) i--;
	while (i > 0 && !lines[i]!.trim()) i--;
	return /^[#|]/.test(lines[i] ?? "#") ? undefined : i;
}
/** What the manuals say of all in the tables that have it: from where it is to be seen, where it is put, and where more is told. */
export function tablesOf(own: string): readonly Said[] {
	guidesOf(own);
	return before.get(own) ?? [];
}
/** What a link calls a heading. */
const anchorOf = (heading: string) =>
	heading
		.replace(/^#+ /, "")
		.toLowerCase()
		.replace(/[^\p{L}\p{N}\s_-]/gu, "")
		.replace(/\s/g, "-");
/** The rows of tables that begin with its name, the headings that have it, and those that such a row sends its reader on to. */
export function guidesOf(own: string): readonly Said[] {
	if (!all) {
		all = new Map();
		for (const path of guides) {
			const lines = readFileSync(join(root, path), "utf8").split("\n");
			const headings = new Map(
				lines.flatMap((text, i) =>
					/^#{2,4} /.test(text)
						? [[anchorOf(text), { at: `${path}:${i + 1}`, text }] as const]
						: [],
				),
			);
			for (const [i, text] of lines.entries()) {
				const first = /^\|([^|]*)\||^(#{2,4} .*)/.exec(text);
				for (const [, name] of (first?.[1] ?? first?.[2] ?? "").matchAll(
					/`([\w-]+)`/g,
				)) {
					const further = [...text.matchAll(/\]\(#([^)]+)\)/g)]
						.map(([, to]) => headings.get(decodeURIComponent(to!)))
						.filter((it) => it !== undefined);
					const had = all.get(name!) ?? [];
					all.set(name!, [
						...had,
						{ at: `${path}:${i + 1}`, text },
						...further.filter((it) => !had.some(({ at }) => at === it.at)),
					]);
					const above = first?.[1] && aboveOf(lines, i);
					if (above)
						before.set(name!, [
							...(before.get(name!) ?? []),
							{ at: `${path}:${above + 1}`, text: lines[above]! },
						]);
				}
			}
		}
	}
	return all.get(own) ?? [];
}

type Moves = Readonly<
	Record<
		string,
		{ keys: readonly { at: number }[]; breathes?: unknown; sways?: unknown }
	>
>;
/** For how many seconds it goes on once it has come open, by what was chosen; what sways or breathes never ends. */
export function runsOf(own: string) {
	const model: object = Object.hasOwn(models, own)
		? models[own as keyof typeof models]
		: {};
	const plays =
		"plays" in model ? (model.plays as Readonly<Record<string, Moves>>) : {};
	return Object.entries(plays).map(([kind, moves]) => {
		const parts = Object.values(moves);
		const ends = parts.flatMap((it) => it.keys.map((key) => key.at));
		return {
			kind,
			seconds: Math.max(0, ...ends),
			ever: parts.some((it) => it.breathes || it.sways),
		};
	});
}
