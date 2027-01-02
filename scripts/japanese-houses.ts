/** bun scripts/japanese-houses.ts — self-contained views of the same houses. */
import { join } from "node:path";
import {
	gardenParts,
	householdParts,
} from "../src/algorithms/japanese-house/plan";

const here = join(import.meta.dir, "japanese-houses");
const files = [
	...[...householdParts, "amida"].map((name) => ({ name, part: "edo" })),
	...gardenParts.map((name) => ({ name, part: "garden" })),
];
const models = Object.fromEntries(
	await Promise.all(
		files.map(async ({ name, part }) => [
			name,
			(
				await Bun.file(
					join(here, "../../src/parts", part, "assets", name + ".glb"),
				).bytes()
			).toBase64(),
		]),
	),
);
const result = await Bun.build({
	entrypoints: [join(here, "viewer.ts")],
	target: "browser",
	format: "iife",
	minify: true,
});
if (!result.success) throw new AggregateError(result.logs);
const script = await result.outputs[0]!.text();
const html = (await Bun.file(join(here, "index.html")).text())
	.replace("/*models*/", () => JSON.stringify(models))
	.replace("/*code*/", () => script.replaceAll("</script", "<\\/script"));
const folder = join(
	here,
	"../../verification-reports/japanese-houses-2026-12-29",
);
const out = join(folder, "index.html");
await Bun.write(out, html);
for (const kind of ["tea", "hiroma", "temple", "bugyo", "shirasu"]) {
	await Bun.write(
		join(folder, kind + ".html"),
		html.replace("<body>", '<body data-kind="' + kind + '">'),
	);
}
console.log(out);
