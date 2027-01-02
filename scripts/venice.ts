/** bun scripts/venice.ts --seed=41 --district=rio --canal=9 */
import { join } from "node:path";
import { venice, type Values } from "../src/algorithms/venice";

import {
	districtAt,
	stageValues,
	kinds,
	type Setting,
} from "../src/algorithms/venice/sections";
const directory = join(import.meta.dir, "venice");
const args = Object.fromEntries(
	process.argv.slice(2).map((arg) => {
		const match = /^--(\w+)=(.+)$/.exec(arg);
		if (!match) throw new Error("use --name=value");
		const [, name, v] = match;
		return [name!, Number.isFinite(Number(v)) ? Number(v) : v];
	}),
);
const { seed = 41, mode = "classic", layout, block = 0, ...values } = args;
if (!["classic", "walk", "stage"].includes(String(mode)))
	throw new Error("mode は classic、walk、stage から選んでください");
const destination = join(
	import.meta.dir,
	"../verification-reports/",
	mode === "classic" ? "venice-town-2026-12-29" : "venice-walk-2026-12-29",
);
const t = venice(values as Partial<Values>, Number(seed));
const fixed = layout ?? (mode === "stage" ? "campo" : undefined);
if (fixed !== undefined && !kinds.includes(fixed as Setting))
	throw new Error("ベニスにない構成です");
if (
	!Number.isSafeInteger(block) ||
	Math.abs(Number(block)) > Number.MAX_SAFE_INTEGER - 5
)
	throw new Error("区画番号を確認してください");
const settings = {
	seed: t.seed,
	values: t.values,
	mode,
	block: Number(block),
	layout: fixed,
};
const section =
	mode === "classic"
		? undefined
		: districtAt(t.values, t.seed, Number(block), fixed as Setting | undefined);
const output = section
	? {
			...settings,
			section,
			stage: { like: "venice", values: stageValues(section) },
		}
	: t;
const bundle = await Bun.build({
	entrypoints: [join(directory, "page.ts")],
	target: "browser",
	minify: true,
	plugins: [
		{
			name: "Venice GLBs",
			setup(build) {
				build.onLoad({ filter: /venice\/three\.ts$/ }, async ({ path }) => {
					let contents = await Bun.file(path).text();
					for (const [, file] of contents.matchAll(
						/"(\.\/assets\/\w+\.glb)\?no-inline"/g,
					)) {
						const bytes = await Bun.file(join(path, "..", file!)).bytes();
						contents = contents.replace(
							file + "?no-inline",
							"data:model/gltf-binary;base64," + bytes.toBase64(),
						);
					}
					return { contents, loader: "ts" };
				});
			},
		},
	],
});
if (!bundle.success) throw new AggregateError(bundle.logs);
const code = await bundle.outputs[0]!.text();
const html = (await Bun.file(join(directory, "page.html")).text())
	.replace("/*settings*/", () => JSON.stringify(settings))
	.replace("/*code*/", () => code.replaceAll("</script", "<\\/script"));
await Bun.write(
	join(destination, "town.json"),
	JSON.stringify(output, null, 2),
);
await Bun.write(join(destination, "index.html"), html);
console.log(join(destination, "index.html"));
