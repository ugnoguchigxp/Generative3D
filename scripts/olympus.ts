/** bun scripts/olympus.ts --seed=41 --ruin=0.4 --cloud=-24: the city of the gods as one page to walk about in. */
import { join } from "node:path";
import { olympusValues, type OlympusValues } from "../src/algorithms/olympus";
import { understood } from "../src/algorithms/values";
import { carried } from "./play/worker";

const directory = join(import.meta.dir, "olympus");
const destination = join(
	import.meta.dir,
	"../verification-reports/olympus-2026-12-29",
);
const { seed = 41, ...values } = Object.fromEntries(
	process.argv.slice(2).map((arg) => {
		const [, name, value] = /^--(\w+)=(.+)$/.exec(arg) ?? [];
		if (!name || !Number.isFinite(Number(value)))
			throw new Error("use --name=number");
		return [name, Number(value)];
	}),
) as Partial<OlympusValues> & { seed?: number };
if (!Number.isSafeInteger(seed) || seed < 0)
	throw new RangeError("seed: a whole number from 0");
const settings = { seed, values: understood(olympusValues, values) };
const bundle = await Bun.build({
	entrypoints: [join(directory, "page.ts")],
	target: "browser",
	minify: true,
	plugins: [
		{
			// (Two parts have a basket.glb: by its name alone `carried` could not tell which.)
			name: "bronzes in the page",
			setup(build) {
				build.onLoad({ filter: /greek-town\/three\.ts$/ }, async ({ path }) => {
					let contents = await Bun.file(path).text();
					for (const [, file] of contents.matchAll(
						/"(\.\/assets\/\w+\.glb)\?no-inline"/g,
					)) {
						const bytes = await Bun.file(join(path, "..", file!)).bytes();
						contents = contents.replace(
							`${file}?no-inline`,
							`data:model/gltf-binary;base64,${bytes.toBase64()}`,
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
const own = await carried(join(import.meta.dir, ".."), code);
const html = (await Bun.file(join(directory, "page.html")).text())
	.replace("/*settings*/", () => JSON.stringify(settings))
	.replace("/*carried*/", () => own)
	.replace("/*code*/", () => code.replaceAll("</script", "<\\/script"));
const path = join(destination, "index.html");
await Bun.write(path, html);
console.log(path, `${(html.length / 1e6).toFixed(1)} MB`);
