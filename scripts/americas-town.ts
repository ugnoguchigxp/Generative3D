/** bun scripts/americas-town.ts --seed=41 --site=mexica --canal=6 */
import { join } from "node:path";
import { americasTown, type Options } from "../src/algorithms/americas-town";

const directory = join(import.meta.dir, "americas-town");
const destination = join(
	import.meta.dir,
	"../verification-reports/americas-town-2026-12-29",
);
const args = Object.fromEntries(
	process.argv.slice(2).map((arg) => {
		const match = /^--(\w+)=(.+)$/.exec(arg);
		if (!match) throw new Error("use --name=value");
		const [, name, v] = match;
		return [name!, Number.isFinite(Number(v)) ? Number(v) : v];
	}),
);
const { seed = 41, ...values } = args;
const t = americasTown({ site: "ceren", ...values } as Options, Number(seed));
const bundle = await Bun.build({
	entrypoints: [join(directory, "page.ts")],
	target: "browser",
	minify: true,
	plugins: [
		{
			name: "Americas GLBs",
			setup(build) {
				build.onLoad(
					{ filter: /americas-town\/three\.ts$/ },
					async ({ path }) => {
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
					},
				);
			},
		},
	],
});
if (!bundle.success) throw new AggregateError(bundle.logs);
const code = await bundle.outputs[0]!.text();
const html = (await Bun.file(join(directory, "page.html")).text())
	.replace("/*settings*/", () =>
		JSON.stringify({ seed: t.seed, values: t.values }),
	)
	.replace("/*code*/", () => code.replaceAll("</script", "<\\/script"));
await Bun.write(join(destination, "town.json"), JSON.stringify(t, null, 2));
await Bun.write(join(destination, "index.html"), html);
console.log(join(destination, "index.html"));
