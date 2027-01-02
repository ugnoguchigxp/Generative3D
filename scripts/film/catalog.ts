import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { root } from "./build";

const scan = (glob: string) =>
	[...new Bun.Glob(glob).scanSync({ cwd: root, onlyFiles: true })].sort();
const read = (path: string) => readFileSync(join(root, path), "utf8");

/** The parts of works in JSON (docs/film-json.md), and not the data beside them. */
const partsIn = (dir: string) =>
	scan(dir + "/**/*.json").filter((path) =>
		/"format":\s*"film"/.test(read(path)),
	);

export function guides() {
	return scan(".agents/skills/film-*/SKILL.md").map((path) => {
		const [, front] = /^---\n([\s\S]*?)\n---\n/.exec(read(path)) ?? [];
		if (!front) throw new Error(path);
		const { name, description } = Bun.YAML.parse(front) as {
			name: string;
			description: string;
		};
		if (!description || path.split("/")[2] !== name) throw new Error(path);
		return { name, description, path };
	});
}
export function guide(name: string) {
	const found = guides().find((s) => s.name === name);
	if (!found)
		throw new Error(
			`手引きがありません。bun run film guide で探してください。${name}`,
		);
	return { ...found, body: read(found.path) };
}

/** Only read source text for discovery. Running an entry is a separate, explicit action. */
function sampleOf(key: string) {
	if (!/^(things|spells)\/[\w-]+$/.test(key)) return;
	if (!existsSync(join(root, "src", `${key}.ts`))) return;
	const [family, name] = key.split("/");
	if (family === "things")
		return {
			script: "thing",
			name: name!,
			files: [`models/things/${name}.webp`, `models/things/${name}-range.webp`],
		};
	if (family === "spells" && name !== "plans")
		return { script: "spell", name: name!, files: [`spells/${name}.webp`] };
}
export async function sample(key: string, signal: AbortSignal) {
	const tool = sampleOf(key);
	if (!tool)
		throw new Error(
			`この素材には専用の見本がありません。catalog の source を作品から読み、frame で撮ってください。${key}`,
		);
	const p = Bun.spawn(["bun", `scripts/${tool.script}.ts`, tool.name], {
		cwd: root,
		stdout: "pipe",
		stderr: "pipe",
		signal,
	});
	const [code, out, err] = await Promise.all([
		p.exited,
		new Response(p.stdout).text(),
		new Response(p.stderr).text(),
	]);
	if (code) throw new Error(err || out);
	return tool.files.map((path) => "verification-reports/" + path);
}

export function catalog(query = "") {
	const examples = new Map<string, string[]>();
	for (const paths of [
		partsIn("examples/film"),
		partsIn("works"),
		scan("test/**/*.ts"),
	]) {
		for (const path of paths) {
			// (In JSON, what a part needs stands in front of the names that it takes.)
			for (const [, name] of read(path).matchAll(
				path.endsWith(".json")
					? /"(\.{1,2}\/[^"]+)":\s*\[/g
					: /(?:from\s*|import\(\s*|file:\s*)["'](\.{1,2}\/[^"']+)["']/g,
			)) {
				const key = join(dirname(path), name!).replace(/\.ts$/, "");
				const paths = examples.get(key) ?? [];
				if (paths.length < 3 && !paths.includes(path)) paths.push(path);
				examples.set(key, paths);
			}
		}
	}
	const q = query.toLowerCase();
	const candidates = [
		...scan(
			"src/{things,parts,props,stages,places,spells,algorithms,people,animals,acting,crowd}/**/*.ts",
		),
		...partsIn("examples/film"),
		...partsIn("works"),
		...scan("film/**/*.ts"),
		...scan("scripts/play/*.json"),
		...scan("models/**/*.glb"),
	];
	return candidates.flatMap((source) => {
		const name = source
			.replace(/^(src|scripts)\//, "")
			.replace(/(\/main)?\.(ts|json|glb)$/, "");
		const text = source.endsWith(".ts") ? read(source) : "";
		const part = /^(?:works|examples)\/.*\.json$/.test(source)
			? (JSON.parse(read(source)) as { gives?: string[]; do?: unknown[] })
			: undefined;
		const [first] = (part?.do ?? []) as { note?: string }[];
		const description =
			first?.note?.split("\n")[0] ??
			text.match(/\bmeans:\s*"([^"]+)"/)?.[1] ??
			text.match(/\/\*\*\s*([^\n*]+)/)?.[1]?.trim() ??
			"";

		const usage = examples.get(source.replace(/\.ts$/, "")) ?? [];
		const symbols = [
			...text.matchAll(
				/export (?:async )?(?:function|class|type|const|interface) (\w+)/g,
			),
		]
			.map((m) => m[1]!)
			.concat(part?.gives ?? []);
		if (
			![name, description, ...symbols].some((value) =>
				value.toLowerCase().includes(q),
			)
		)
			return [];
		const skill =
			name.startsWith("acting/") || name.startsWith("crowd/")
				? "film-acting"
				: name.startsWith("people/")
					? "film-cast"
					: name.startsWith("play/")
						? "film-play"
						: name.startsWith("spells/")
							? "film-effects"
							: /^(places|stages)\//.test(name)
								? "film-world"
								: name.startsWith("works/")
									? "film-extend"
									: "film-assets";
		const command = sampleOf(name)
			? `bun run film sample ${name}`
			: /\/main\.ts$|\.json$/.test(source) &&
				  !/^(?:works|examples)\/.*\/(?!main\.)[^/]+\.json$/.test(source)
				? `bun run film contact ${source}`
				: undefined;
		return [{ name, source, description, symbols, usage, command, skill }];
	});
}
