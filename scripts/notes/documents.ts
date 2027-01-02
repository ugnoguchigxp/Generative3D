/** Read the published prose, never the draft or the example script. */
import { realpathSync, statSync } from "node:fs";
import { relative, resolve } from "node:path";
import { root } from "../film/build";
import {
	finishedOf,
	kinds,
	known,
	noted,
	ownLines,
	parts,
	planOf,
	read,
	saidOf,
} from "./known";
import { motions } from "./motions";

const clean = (s: string) =>
	s
		.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
		.replace(/[`*]/g, "")
		.trim();

/** Repeat the heading and column labels. A row describes one choice or a group of related choices. */
function choicesOf(title: string, prose: string) {
	const choices: string[] = [];
	for (const table of prose.matchAll(
		/^(\|.+)\n\| *:?-.*\n((?:\|.+(?:\n|$))+)/gm,
	)) {
		const header = title + "\n" + clean(table[1]!);
		for (const row of table[2]!.trim().split("\n"))
			choices.push(header + "\n" + clean(row));
	}
	return choices;
}

export type Document = {
	name: string;
	source: string;
	title: string;
	about: string;
	details: string;
	passages: string[];
};

export type Scope = "all" | "notes" | "scenes" | { name: string };

/** Only a finished note in this repository can be sent to the embedding provider. */
export function noteName(file: string) {
	const path = resolve(root, file);
	const source = relative(root, path);
	const name = /^catalog\/(.+)\.md$/.exec(source)?.[1];
	if (
		!name ||
		name.endsWith(".draft") ||
		!statSync(path, { throwIfNoEntry: false })?.isFile() ||
		realpathSync(path) !== path
	)
		throw new Error("catalog/ にある完成した説明文を指定してください");
	return name;
}

/** Instructions and comparisons are useful for literal searches. They would also recommend the
 * model for precisely what its author warns against if we sent them to the embedding provider. */
export function fromNote(name: string, markdown: string): Document {
	const text = markdown.replace(/\r\n/g, "\n").replace(/<!--[\s\S]*?-->/g, "");
	const prose = text.split("```")[0]!.trim();
	const [heading = "", ...appearance] = ownLines(prose);
	const title = clean(/^# +(.+)$/.exec(heading)?.[1] ?? "");
	const uses = [...prose.matchAll(/^- 向く: (.+)$/gm)].map((m) => clean(m[1]!));
	if (
		!title ||
		!appearance.some((line) => /^- 別名: \S/.test(line)) ||
		!uses.some(Boolean)
	)
		throw new Error(
			`${finishedOf(name)} の題、別名、向く場面を確認してください`,
		);
	const about = clean([title, ...appearance].filter(Boolean).join("\n"));
	const details = text
		.replace(/```[\s\S]*?```/g, "")
		.split("\n")
		.filter((line) => line && line !== heading && !appearance.includes(line))
		.join("\n");
	return {
		name,
		source: finishedOf(name),
		title,
		about,
		details,
		passages: [[about, ...uses].join("\n"), ...choicesOf(title, prose)],
	};
}

function registeredText(kind: (typeof kinds)[number], own: string) {
	const { itself, told, choices } = saidOf(kind, own);
	const details = [
		itself,
		told,
		...choices.map((it) => it.value + " " + it.text),
	].join("\n");
	return { itself, details };
}

function published(name: string) {
	const doc = fromNote(name, read(finishedOf(name)));
	const plan = planOf(name);
	if (plan) doc.details += "\n" + registeredText(plan.kind, plan.own).details;
	return doc;
}

/** As in --find, a note takes precedence over the file for the same part. */
export function documents(scope: Scope = "all"): Document[] {
	if (typeof scope === "object") {
		const name = noteName(finishedOf(scope.name));
		return [published(name)];
	}
	const names = noted();
	if (scope === "scenes")
		return names.filter((name) => name.startsWith("scenes/")).map(published);
	const docs = new Map(names.map((name) => [name, published(name)]));
	if (scope === "notes") return [...docs.values()];
	for (const kind of kinds) {
		for (const own of Object.keys(known[kind])) {
			const name = `${kind}/${own}`;
			if (docs.has(name)) continue;
			const { itself, details } = registeredText(kind, own);
			docs.set(name, {
				name,
				source: "scripts/play/registered.ts",
				title: itself,
				about: itself,
				details,
				passages: [itself],
			});
		}
	}
	for (const it of motions())
		docs.set(it.name, { ...it, passages: [it.about] });
	for (const { name, source, description, symbols } of parts()) {
		if (docs.has(name)) continue;
		const title = description || symbols.join(" ") || name.split("/").at(-1)!;
		const about = [name, description, ...symbols].filter(Boolean).join(" ");
		docs.set(name, {
			name,
			source,
			title,
			about,
			details: "",
			passages: [about],
		});
	}
	return [...docs.values()];
}
