/** Lists repository MP3s with no reference in JSON or in the dialogue resolved from it. */
import { readdirSync } from "node:fs";
import {
	basename,
	dirname,
	isAbsolute,
	join,
	relative,
	resolve,
} from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { repositoryRoot } from "../root";
import { works } from "./missing";

const excluded = new Set([
	".agents",
	".aws",
	".claude",
	".codex",
	".git",
	"node_modules",
]);
const reportKind = "mp3-reference-audit";

function* filesIn(folder: string): Generator<string> {
	for (const entry of readdirSync(folder, { withFileTypes: true })) {
		const path = join(folder, entry.name);
		if (entry.isDirectory() && !excluded.has(entry.name)) yield* filesIn(path);
		if (entry.isFile() && /\.(json|mp3)$/i.test(entry.name)) yield path;
	}
}

function* stringsIn(value: unknown): Generator<string> {
	if (typeof value === "string") yield value;
	else if (value && typeof value === "object")
		for (const child of Object.values(value)) yield* stringsIn(child);
}

function pathsFor(value: string, document: string, root: string) {
	if (!/(?:\.|%2e)mp3(?:[?#].*)?$/i.test(value)) return [];
	const local = value.split(/[?#]/, 1)[0]!;
	if (local.startsWith("file:")) {
		try {
			return [fileURLToPath(value)];
		} catch {
			return [];
		}
	}
	if (/^[\w+.-]+:/.test(local) || local.startsWith("//")) return [];
	let path = local;
	try {
		path = decodeURIComponent(local);
	} catch {
		// A local filename can contain a literal percent sign.
	}
	if (isAbsolute(path)) return [resolve(path)];
	// $asset and other relative links resolve beside the document. Some ledgers store repository-relative paths.
	return path.startsWith(".")
		? [resolve(dirname(document), path)]
		: [resolve(dirname(document), path), resolve(root, path)];
}

async function audit(root: string, literal: boolean) {
	const files = [...filesIn(root)];
	const audio = new Set(files.filter((path) => /\.mp3$/i.test(path)));
	const named = new Set<string>();
	const derived = new Set<string>();
	const unreadableJson: string[] = [];
	const otherScripts: string[] = [];

	async function readJson(path: string) {
		const name = relative(root, path);
		const mayBeScript =
			!literal &&
			name.startsWith("scripts/play/") &&
			dirname(name) !== "scripts/play/tales";
		try {
			const text = await Bun.file(path).text();
			if (!mayBeScript && !/mp3|\\u00/i.test(text)) return;
			const json: unknown = JSON.parse(text);
			if (
				json &&
				typeof json === "object" &&
				"kind" in json &&
				json.kind === reportKind
			)
				return;
			for (const value of stringsIn(json))
				for (const target of pathsFor(value, path, root))
					if (audio.has(target)) named.add(target);

			// Works in tales/ at its top level are found by works(). Also check examples and alternate scripts beside recordings.
			if (
				mayBeScript &&
				json &&
				typeof json === "object" &&
				"scenes" in json &&
				Array.isArray(json.scenes)
			)
				otherScripts.push(name);
		} catch {
			unreadableJson.push(name);
		}
	}
	const documents = files.filter((path) => /\.json$/i.test(path));
	const batch = 48;
	for (let i = 0; i < documents.length; i += batch)
		await Promise.all(documents.slice(i, i + batch).map(readJson));

	const all = literal
		? []
		: [...(await works()), ...(await works(otherScripts.sort()))];
	for (const work of all) {
		const { lines, sounds, script } = await work.heard();
		for (const { file } of [...lines, ...sounds]) {
			if (!file) continue;
			const path = resolve(file);
			if (audio.has(path)) derived.add(path);
		}
		// Alternate drafts can keep their new takes in voices/ beside the JSON itself.
		if (work.name.endsWith(".json"))
			for (const { file } of lines) {
				const path = join(dirname(script), "voices", basename(file));
				if (audio.has(path)) derived.add(path);
			}
	}

	const unreferenced = [...audio]
		.filter((path) => !named.has(path) && (literal || !derived.has(path)))
		.map((path) => relative(root, path))
		.sort();
	const byDirectory: Record<string, number> = {};
	for (const path of unreferenced) {
		const folder = path.split("/").slice(0, 2).join("/");
		byDirectory[folder] = (byDirectory[folder] ?? 0) + 1;
	}

	return {
		kind: reportKind,
		literal,
		total: audio.size,
		namedInJson: named.size,
		notNamedInJson: audio.size - named.size,
		resolvedFromWorks: literal
			? null
			: [...derived].filter((path) => !named.has(path)).length,
		unreadableJson: unreadableJson.sort(),
		byDirectory,
		unreferenced,
	};
}

async function main() {
	const { values } = parseArgs({
		options: {
			json: { type: "boolean" },
			literal: { type: "boolean" },
			help: { type: "boolean", short: "h" },
		},
	});
	if (values.help) {
		console.log(
			"bun scripts/sound/unreferenced.ts [--json] [--literal]\nリポジトリ内のMP3を調べ、JSONのパスや台本・音の台帳から参照されないファイルを表示します。\n--literal はJSONにファイルパスの指定がないMP3をすべて表示します。",
		);
		return;
	}
	const result = await audit(repositoryRoot(), !!values.literal);
	if (values.json) console.log(JSON.stringify(result, null, 2));
	else {
		for (const path of result.unreferenced) console.log(path);
		for (const path of result.unreadableJson)
			console.error(`読めないJSON ${path}`);
		console.error(
			`MP3 ${result.total}件、JSONにファイルパスの指定なし ${result.notNamedInJson}件、一覧 ${result.unreferenced.length}件`,
		);
	}
	if (result.unreadableJson.length) process.exitCode = 1;
}

if (import.meta.main) await main();
