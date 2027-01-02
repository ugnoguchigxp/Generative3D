/** From which files a model comes: where the code says what it is, and all that it alone is made of. */
import { readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { root } from "../film/build";

const scan = (glob: string) =>
	[...new Bun.Glob(glob).scanSync({ cwd: root, onlyFiles: true })].sort();
const texts = new Map<string, string>();
const read = (path: string) => {
	const text = texts.get(path) ?? readFileSync(join(root, path), "utf8");
	texts.set(path, text);
	return text;
};
const files = new Map<string, boolean>();
export function isFile(path: string) {
	const is =
		files.get(path) ??
		Boolean(statSync(join(root, path), { throwIfNoEntry: false })?.isFile());
	files.set(path, is);
	return is;
}

const from = (file: string, path: string) => {
	const at = relative(root, join(root, dirname(file), path));
	return [at, `${at}.ts`, `${at}/index.ts`, `${at}.json`].find(isFile);
};
/** A part of a work in JSON (docs/film-json.md): what it needs and does, without what is only said to whoever reads it. */
function partOf(file: string) {
	if (!file.endsWith(".json")) return;
	const it = JSON.parse(read(file), (key, value) =>
		key === "note" ? undefined : value,
	);
	return it?.format === "film"
		? (it as Partial<Record<"needs" | "passes", object>>)
		: undefined;
}
const beside = new Map<string, string[]>();
/** What of our own a file has from others. */
function hasOf(file: string) {
	let all = beside.get(file);
	if (!all) {
		const { needs = {}, passes = {} } = partOf(file) ?? {};
		const paths = file.endsWith(".ts")
			? new Bun.Transpiler({ loader: "ts" })
					.scanImports(read(file))
					.map(({ path }) => path)
			: Object.keys({ ...needs, ...passes });
		all = paths.flatMap((path) =>
			path.startsWith(".") ? (from(file, path) ?? []) : [],
		);
		beside.set(file, all);
	}
	return all;
}
/** The file, and all that it has from others, and those from others. */
function madeOf(file: string, had = new Set<string>()): Set<string> {
	if (had.has(file)) return had;
	had.add(file);
	for (const it of hasOf(file)) madeOf(it, had);
	return had;
}

type Kind = "stages" | "props" | "spells";
type Said = { path: string; line: number };
const indexed = new Map<Kind, Map<string, Said[]>>();
/** The lines where a name is told what it is: as a key, or else in a list of names. */
export function saidIn(kind: Kind, own: string) {
	let index = indexed.get(kind);
	if (!index) {
		index = new Map();
		const paths = ["scripts/play/*.ts", `src/${kind}/**/*.ts`].flatMap(scan);
		for (const [i, is] of [
			/^\t{1,2}"?([\w-]+)"?: /g,
			/"([a-z][\w-]+)"/g,
		].entries())
			for (const path of paths) {
				if (path.endsWith("japanese.ts")) continue;
				for (const [k, text] of read(path).split("\n").entries())
					for (const [, name] of text.matchAll(is)) {
						const at = i ? `listed ${name}` : name!;
						const had = index.get(at) ?? [];
						if (!had.some((it) => it.path === path))
							index.set(at, [...had, { path, line: k + 1 }]);
					}
			}
		indexed.set(kind, index);
	}
	return index.get(own) ?? index.get(`listed ${own}`)?.slice(0, 2) ?? [];
}
/** The files that are named where it says what a model is, up to where the next one begins. */
function namedAt({ path, line }: Said) {
	const lines = read(path)
		.split("\n")
		.slice(line - 1);
	const deep = /^\t*/.exec(lines[0]!)![0];
	const end = lines.findIndex(
		(it, i) =>
			i > 0 && it.startsWith(deep) && /^[^\t})\]]/.test(it.slice(deep.length)),
	);
	const text = lines.slice(0, end < 0 ? 1 : end).join("\n");
	const imports = read(path).matchAll(
		/^import (?!type)(?:\{([^}]+)\}|(\w+)) from "(\.[^"]+)";/gm,
	);
	return [...imports].flatMap(([, many = "", one = "", to = ""]) =>
		`${many},${one}`
			.split(",")
			.map((it) => it.trim().split(" as ").at(-1)!)
			.some((it) => it && new RegExp(`\\b${it}\\b`).test(text))
			? (from(path, to) ?? [])
			: [],
	);
}
const rooted = new Map<string, string[]>();
let modelled: string[] | undefined;
/** Where to begin with a registered model: its own files, not those that tell of all. */
function rootsOf(name: string, same: readonly string[]) {
	let all = rooted.get(name);
	if (!all) {
		const [kind, own] = name.split("/") as [Kind, string];
		const said = saidIn(kind, own);
		const folders = said.flatMap(
			({ path }) =>
				/^src\/(?:stages|props|spells)\/(?!modelled)[^/]+\//.exec(path) ?? [],
		);
		all = [
			...new Set([
				...same,
				...folders.map((it) => `${it}index.ts`),
				...said.flatMap(namedAt),
				...(modelled ??= scan("src/props/modelled/assets/*.glb")).filter(
					(it) => {
						const file = it.split("/").at(-1)!;
						return file === `${own}.glb` || file.startsWith(`${own}-`);
					},
				),
			]),
		].filter(isFile);
		rooted.set(name, all);
	}
	return all;
}

/** From so many beginnings on, what is had from there is for all, and no model's own. */
const COMMON = 4;
let begun: { of: Map<string, number>; had: Map<string, number> } | undefined;
const add = (all: Map<string, number>, it: string) =>
	all.set(it, (all.get(it) ?? 0) + 1);
/**
 * What a registered model is made of and few others are; `all` has the names of all that are registered, each with the
 * files of the same name. Without what many have, for a change in that would have every note read again. Where one place
 * makes many models, as the grounds do, what it has from elsewhere is a model's own only if it is called like that.
 */
export function sourcesOf(name: string, all: ReadonlyMap<string, string[]>) {
	if (!begun) {
		begun = { of: new Map(), had: new Map() };
		for (const [it, same] of all)
			for (const begin of rootsOf(it, same)) add(begun.of, begin);
		for (const begin of begun.of.keys())
			for (const file of madeOf(begin)) add(begun.had, file);
	}
	const { of, had } = begun;
	const words = name.split("/")[1]!.split("-");
	const called = (path: string) =>
		path.split(/[/.-]/).some((it) => words.includes(it));
	const files = rootsOf(name, all.get(name) ?? []).flatMap((begin) =>
		[...madeOf(begin)].filter((it) =>
			of.get(begin)! > COMMON
				? called(it) ||
					(begin.endsWith("/index.ts") && dirname(it) === dirname(begin))
				: had.get(it)! <= COMMON || called(it),
		),
	);
	return [...new Set(files)].sort();
}
/** What a file with a model of its own is made of, from beside it. */
export const besideOf = (file: string) =>
	[...madeOf(file)]
		.filter((it) => dirname(it) === dirname(file) || it === file)
		.sort();

/** What is in these files, but for what is only said of it and how it is set out. */
export function hashOf(files: readonly string[], more = "") {
	const hash = new Bun.CryptoHasher("sha256").update(more);
	for (const file of files) {
		const part = partOf(file);
		hash.update(
			file.endsWith(".ts")
				? read(file)
						.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "")
						.replace(/\s+/g, "")
				: part
					? JSON.stringify(part)
					: readFileSync(join(root, file)),
		);
	}
	return hash.digest("hex").slice(0, 6);
}
