/** bun scripts/european-town.ts — offline viewer, including the fittings and tree worker. */
import { join } from "node:path";
const base = join(import.meta.dir, "european-town");
const folder = join(
	import.meta.dir,
	"../verification-reports/european-town-2026-12-29",
);
const worker = await Bun.build({
	entrypoints: [join(base, "../../src/parts/trees/tree-worker.ts")],
	target: "browser",
	minify: true,
});
if (!worker.success) throw new AggregateError(worker.logs);
const src =
	"data:text/javascript;base64," +
	new Uint8Array(await worker.outputs[0]!.arrayBuffer()).toBase64();
const result = await Bun.build({
	entrypoints: [join(base, "page.ts")],
	minify: true,
	target: "browser",
	plugins: [
		{
			name: "Fittings",
			setup(build) {
				build.onLoad({ filter: /trees\/stock\.ts$/ }, async ({ path }) => ({
					contents: (await Bun.file(path).text()).replace(
						'"./tree-worker.ts"',
						JSON.stringify(src),
					),
					loader: "ts",
				}));
				build.onLoad(
					{ filter: /european-town\/three\.ts$/ },
					async ({ path }) => {
						let contents = await Bun.file(path).text();
						for (const [, name] of contents.matchAll(
							/"(\.\/assets\/\w+\.glb)\?no-inline"/g,
						)) {
							const data = await Bun.file(join(path, "..", name!)).bytes();
							contents = contents.replace(
								name + "?no-inline",
								"data:model/gltf-binary;base64," + data.toBase64(),
							);
						}
						return { contents, loader: "ts" };
					},
				);
			},
		},
	],
});
if (!result.success) throw new AggregateError(result.logs);
const code = await result.outputs[0]!.text();
const html = (await Bun.file(join(base, "page.html")).text()).replace(
	"/*code*/",
	() => code.replaceAll("</script", "<\\/script"),
);
await Bun.write(join(folder, "index.html"), html);
