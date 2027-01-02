/** Removes recordings no episode needs; --dry-run only lists them. */
import { lstatSync, unlinkSync } from "node:fs";
import { basename, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { programOf } from "../film/json/source";
import { repositoryRoot } from "../root";
import { works } from "./missing";

export type Code = { path: string; text: string };

/** The names that a text puts together, in a template or with plus signs: `\0` stands for what is put in. */
function* joinedIn(text: string) {
	for (const [, template] of text.matchAll(/`([^`]*\$\{[^`]*)`/g))
		yield template!.replaceAll(/\$\{[^}]*\}/g, "\0");
	// (A name, a number, a call, or a sum of its own in brackets, two deep.)
	const term =
		/"[^"\n]*"|'[^'\n]*'|[\w.![\]]*\((?:[^()\n]|\([^()\n]*\))*\)|[\w.![\]]+/;
	const sum = new RegExp(
		`(?:${term.source})(?:\\s*\\+\\s*(?:${term.source}))+`,
		"g",
	);
	for (const [all] of text.matchAll(sum))
		if (/["']/.test(all))
			yield [...all.matchAll(new RegExp(term.source, "g"))]
				.map(([it]) => (/^["']/.test(it) ? it.slice(1, -1) : "\0"))
				.join("");
}

/** Whether some code names it: in quotes, at the end of a path, as a key, or put together of such names. */
function named(stem: string, texts: readonly string[]): boolean {
	const said = (word: string) => {
		const own = RegExp.escape(word);
		const name = new RegExp(
			`["'\`/]${own}(?:\\.mp3)?["'\`]|(?:^|[\\s{,])${own}\\s*:`,
			"m",
		);
		return texts.some((text) => name.test(text));
	};
	if (said(stem)) return true;
	return texts.some((text) =>
		[...joinedIn(text)].some((whole) => {
			const last = whole
				.split("/")
				.at(-1)!
				.replace(/\.mp3$/, "")
				.replaceAll(/\0+/g, "\0");
			// (One that is all name says nothing of which.)
			if (!/[^\0]/.test(last) || !last.includes("\0")) return false;
			const parts = new RegExp(
				`^${last.split("\0").map(RegExp.escape).join("(.+)")}$`,
			).exec(stem);
			return !!parts?.slice(1).every((it) => /^\d+$/.test(it) || said(it));
		}),
	);
}

/**
 * The recordings that nobody needs. Kept are, besides those needed, a tale's if film-making code mentions its folder, and
 * a film's if its own code, or other code that mentions its folder, names them.
 */
export function unused(
	files: readonly string[],
	needed: ReadonlySet<string>,
	code: readonly Code[],
	root: string,
): string[] {
	const filming = code.filter(({ path }) =>
		/^(works|scripts\/film)\//.test(path),
	);
	/** Its folder as a part of a path, or as a word of its own that is put into one. */
	const mentions = (text: string, folder: string) =>
		[`${folder}/`, `${folder}"`, `${folder}'`, `${folder}\``].some((it) =>
			text.includes(it),
		);
	const about = new Map<string, string[]>();
	const textsOf = (film: string) => {
		const known = about.get(film);
		if (known) return known;
		const texts = code
			.filter(
				({ path, text }) =>
					path.split("/").includes(film) || mentions(text, film),
			)
			.map(({ text }) => text);
		about.set(film, texts);
		return texts;
	};
	return files
		.filter((file) => {
			if (needed.has(file)) return false;
			const path = relative(root, file).replaceAll("\\", "/");
			const tale = /^scripts\/play\/tales\/([^/]+)\//.exec(path)?.[1];
			if (tale) return !filming.some(({ text }) => mentions(text, tale));
			const film = /^works\/([^/]+)\//.exec(path)?.[1];
			return !named(basename(file, ".mp3"), film ? textsOf(film) : []);
		})
		.toSorted();
}

/** What a file says as a program, where it is a work's part in JSON: there every name stands in plain quotes. */
const codeOf = async (file: string) =>
	(/\/works\/.*\.json$/.test(file) && (await programOf(file))) ||
	Bun.file(file).text();

async function plan(root: string) {
	const all = await works();
	const needed = new Set<string>();
	const folders = new Set<string>();
	for (const work of all) {
		// If even one script cannot be read, no deletion is safe.
		const { lines, sounds } = await work.heard();
		for (const item of [...lines, ...sounds])
			if (item.file) needed.add(resolve(item.file));
		folders.add(
			join(
				root,
				work.name.startsWith("works/")
					? work.name
					: `scripts/play/tales/${work.name}`,
			),
		);
	}
	const files: string[] = [];
	for (const folder of folders)
		for (const name of new Bun.Glob("**/*.mp3").scanSync({
			cwd: folder,
			followSymlinks: false,
		})) {
			const path = join(folder, name);
			if (lstatSync(path).isFile()) files.push(path);
		}
	const code: Code[] = [];
	for (const folder of ["works", "scripts", "film"])
		for (const name of new Bun.Glob("**/*.{ts,js,json}").scanSync({
			cwd: join(root, folder),
			followSymlinks: false,
		}))
			code.push({
				path: `${folder}/${name.replaceAll("\\", "/")}`,
				text: await codeOf(join(root, folder, name)),
			});
	return unused(files, needed, code, root);
}

export function clean(files: readonly string[], dryRun: boolean) {
	if (!dryRun) for (const file of files) unlinkSync(file);
}

async function main() {
	const { values } = parseArgs({
		options: {
			"dry-run": { type: "boolean" },
			help: { type: "boolean", short: "h" },
		},
	});
	if (values.help) {
		console.log(
			"bun scripts/sound/unused.ts [--dry-run]\n全作品の未使用 MP3 を削除します。--dry-run は一覧表示だけです。",
		);
		return;
	}
	const root = repositoryRoot();
	const files = await plan(root);
	for (const file of files) console.log(relative(root, file));
	clean(files, !!values["dry-run"]);
	console.log(
		`${files.length} 件${values["dry-run"] ? "（未削除）" : "を削除しました"}`,
	);
}

if (import.meta.main)
	await main().catch((error: unknown) => {
		console.error(error instanceof Error ? error.message : String(error));
		process.exitCode = 1;
	});
