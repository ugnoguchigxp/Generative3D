/** What knip goes by (`bun run deadcode`): ../knip.json, and the works in JSON, which take names as a program does. */
import { readFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import config from "../knip.json" with { type: "json" };
import { isPart, partIn } from "../film/json/form";
import { moduleOf } from "../film/json/module";

const works = ["works", "examples/film"];
/** What is heard of the tales that are told in JSON. */
const scores = [
	...new Bun.Glob("scripts/play/tales/*/score.json").scanSync("."),
];
const parts = works
	.flatMap((folder) => [...new Bun.Glob(`${folder}/**/*.json`).scanSync(".")])
	.map((path) => ({
		path,
		json: JSON.parse(readFileSync(path, "utf8")) as unknown,
	}));
const data = parts.filter(({ json }) => !isPart(json)).map(({ path }) => path);
/** What has a film is asked for by `bun run film`, whatever it is called. */
const films = parts
	.filter(({ json }) => isPart(json) && Object.hasOwn(json as object, "film"))
	.map(({ path }) => path);
const code = "*.{ts,tsx,js,mjs}";
/** What a script or a test has of a work by `readPart` (./film/json/source.ts) is told as if it were imported. */
const imported = (text: string, path: string) => {
	const all: string[] = [];
	const rest = text.replace(
		/(^const (\{[^}]*\}|\w+) =\s+await )?readPart<(?:(?!readPart<)[^])*?>\(\s*"([^"]+\.json)",?\s*\)/gm,
		(_, whole, names, part) => {
			const from = JSON.stringify(
				relative(dirname(path), resolve(part)).replace(/^(?!\.)/, "./"),
			);
			if (!whole) {
				all.push(`import * as _${all.length} from ${from};`);
				return `({ ..._${all.length - 1} })`;
			}
			return `import ${
				names.startsWith("{") ? names.replaceAll(":", " as ") : `* as ${names}`
			} from ${from}`;
		},
	);
	return all.join("") + rest;
};
export default {
	...config,
	entry: [
		...config.entry,
		...works.map((it) => `${it}/*/{episode,voices,sound}.json`),
		...films,
		...scores,
	],
	// (Of all the other JSON it is not told whether anybody reads it.)
	project: [
		...config.project.map((path) => path.replace(/\*\*$/, `**/${code}`)),
		...works.map((it) => `${it}/**/*.json`),
		...scores,
		...data.map((path) => `!${path}`),
	],
	compilers: {
		ts: (text: string, path: string) =>
			text.includes("readPart<") ? imported(text, path) : text,
		json: (text: string) => {
			const json: unknown = JSON.parse(text);
			if (!isPart(json)) return "";
			// (Knip follows what is taken out of a whole part only so: `const { a } = part`.)
			return moduleOf(partIn(json)).replace(
				/^let (.*) = \((\w+)\);$/gm,
				"const $1 = $2;",
			);
		},
	},
};
