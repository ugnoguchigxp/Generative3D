/** bun scripts/atlantis.ts --seed=41 --sea=3 --flow=0.5: the city on the rings of water as one page to go about in. */
import { join } from "node:path";
import {
	atlantisValues,
	type AtlantisValues,
} from "../src/algorithms/atlantis";
import { understood } from "../src/algorithms/values";
import { creatureIds } from "../src/parts/creatures/kinds";
import { carried } from "./play/worker";

const directory = join(import.meta.dir, "atlantis");
const destination = join(
	import.meta.dir,
	"../verification-reports/atlantis-2026-12-29",
);
const { seed = 41, ...values } = Object.fromEntries(
	process.argv.slice(2).map((arg) => {
		const [, name, value] = /^--(\w+)=(.+)$/.exec(arg) ?? [];
		if (!name || !Number.isFinite(Number(value)))
			throw new Error("use --name=number");
		return [name, Number(value)];
	}),
) as Partial<AtlantisValues> & { seed?: number };
if (!Number.isSafeInteger(seed) || seed < 0)
	throw new RangeError("seed: a whole number from 0");
const settings = { seed, values: understood(atlantisValues, values) };
const bundle = await Bun.build({
	entrypoints: [join(directory, "page.ts")],
	target: "browser",
	minify: true,
	plugins: [
		{
			// (The god is the Greek town's: `carried` looks only for what lies beside its own part.)
			name: "the god in the page",
			setup(build) {
				build.onLoad(
					{ filter: /stages\/atlantis\/god\.ts$/ },
					async ({ path }) => {
						let contents = await Bun.file(path).text();
						for (const [, file] of contents.matchAll(
							/"([./\w-]+\.glb)\?no-inline"/g,
						)) {
							const bytes = await Bun.file(join(path, "..", file!)).bytes();
							contents = contents.replace(
								`${file}?no-inline`,
								`data:model/gltf-binary;base64,${bytes.toBase64()}`,
							);
						}
						return { contents, loader: "ts" };
					},
				);
			},
		},
	],
});
if (!bundle.success) throw new AggregateError(bundle.logs);
const code = await bundle.outputs[0]!.text();
// (Of the sea's animals only dolphins swim here.)
const others = creatureIds.filter((id) => id !== "dolphin");
const own = await carried(
	join(import.meta.dir, ".."),
	code,
	others.map((id) => `${id}.glb`),
);
const html = (await Bun.file(join(directory, "page.html")).text())
	.replace("/*settings*/", () => JSON.stringify(settings))
	.replace("/*carried*/", () => own)
	.replace("/*code*/", () => code.replaceAll("</script", "<\\/script"));
const path = join(destination, "index.html");
await Bun.write(path, html);
console.log(path, `${(html.length / 1e6).toFixed(1)} MB`);
