/** bun scripts/greek-town.ts --seed=41 --row=north --lot=3 --bays=10 */
import { join } from "node:path";
import { greekTown, type GreekOptions } from "../src/algorithms/greek-town";

const directory = join(import.meta.dir, "greek-town");
const destination = join(
	import.meta.dir,
	"../verification-reports/greek-town-2026-12-29",
);
const args = Object.fromEntries(
	process.argv.slice(2).map((arg) => {
		const match = /^--(\w+)=(.+)$/.exec(arg);
		if (!match) throw new Error("use --name=value");
		const [, name, v] = match;
		return [name!, Number.isFinite(Number(v)) ? Number(v) : v];
	}),
);
const { seed = 41, bays, jars, lot, row, ...values } = args;
const t = greekTown(
	{ ...values, agora: { bays, jars }, openHouse: { lot, row } } as GreekOptions,
	Number(seed),
);
const bundle = await Bun.build({
	entrypoints: [join(directory, "page.ts")],
	target: "browser",
	minify: true,
	plugins: [
		{
			name: "Greek town GLBs",
			setup(build) {
				build.onLoad({ filter: /greek-town\/three\.ts$/ }, async ({ path }) => {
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
	.replace("/*settings*/", () =>
		JSON.stringify({
			seed,
			...t.values,
			bays: t.columns.length - 1,
			jars: t.vessels.length,
			row: t.home.north ? "north" : "south",
			lot: t.home.lot,
		}),
	)
	.replace("/*code*/", () => code.replaceAll("</script", "<\\/script"));
await Bun.write(join(destination, "town.json"), JSON.stringify(t, null, 2));
await Bun.write(join(destination, "index.html"), html);
console.log(join(destination, "index.html"));
