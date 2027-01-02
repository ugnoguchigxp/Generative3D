/** bun scripts/edo.ts [--seed=7] [--frontage=8] [--district=craft] [--castle=himeji] */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { edoStreet, type Item } from "../src/algorithms/edo";
import { siteValues } from "../src/algorithms/edo/castle-layout";
import { understood } from "../src/algorithms/values";

const here = join(import.meta.dir, "edo");
const {
	seed = 7,
	castle,
	...asked
} = Object.fromEntries(
	process.argv.slice(2).map((arg) => {
		const parts = /^--(\w+)=(.+)$/.exec(arg);
		if (!parts) throw new Error("use --name=value");
		const v = parts[2]!;
		return [parts[1]!, Number.isFinite(Number(v)) ? Number(v) : v];
	}),
);
const preview = castle !== undefined;
const style = preview
	? understood(siteValues, { style: castle === "inabayama" ? "gifu" : castle })
			.style
	: undefined;
const dir = join(
	import.meta.dir,
	"../verification-reports",
	preview ? "castle-terrain-2026-12-29" : "edo-town-2026-12-29",
);
const page = preview ? "castles" : "page";
const plan = edoStreet(asked, Number(seed));
const files: Item["name"][] = [
	"edo-paper",
	"edo-silk",
	"edo-bucket",
	"edo-pail",
	"edo-lantern",
];
const models = Object.fromEntries(
	await Promise.all(
		files.map(async (name) => [
			name,
			(
				await Bun.file(
					join(here, "../../src/parts/edo/assets", name + ".glb"),
				).bytes()
			).toBase64(),
		]),
	),
);
const bundle = await Bun.build({
	entrypoints: [join(here, page + ".ts")],
	target: "browser",
	format: "iife",
	minify: true,
});
if (!bundle.success) throw new AggregateError(bundle.logs);
const code = await bundle.outputs[0]!.text();
const html = (await Bun.file(join(here, page + ".html")).text())
	.replace("/*data*/", () =>
		JSON.stringify({ seed: plan.seed, values: plan.values, models, style }),
	)
	.replace("/*code*/", () => code.replaceAll("</script", "<\\/script"));
mkdirSync(dir, { recursive: true });
if (!preview)
	await Bun.write(join(dir, "street.json"), JSON.stringify(plan, null, 2));
const file = join(dir, preview ? "castles.html" : "index.html");
await Bun.write(file, html);
console.log(file);
