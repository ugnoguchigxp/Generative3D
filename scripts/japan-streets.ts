/** bun scripts/japan-streets.ts — a standalone walk and stage finder. */
import { join } from "node:path";
import { edoStreet, type Item } from "../src/algorithms/edo";

const source = join(import.meta.dir, "japan-streets");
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
					join(import.meta.dir, "../src/parts/edo/assets", name + ".glb"),
				).bytes()
			).toBase64(),
		]),
	),
);
const { seed, values } = edoStreet({}, 7);
const bundle = await Bun.build({
	entrypoints: [join(source, "page.ts")],
	target: "browser",
	format: "iife",
	minify: true,
});
if (!bundle.success) throw new AggregateError(bundle.logs);
const code = await bundle.outputs[0]!.text();
const html = (await Bun.file(join(source, "page.html")).text())
	.replace("/*data*/", () => JSON.stringify({ seed, values, models }))
	.replace("/*code*/", () => code.replaceAll("</script", "<\\/script"));
const out = join(
	import.meta.dir,
	"../verification-reports/japan-walks-2026-12-29/index.html",
);
await Bun.write(out, html);
console.log(out);
