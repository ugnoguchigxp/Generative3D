/** Puts a castle of any land, age, region and seed on one offline page: bun scripts/castles.ts --land=crag --age=keep --seed=7 */
import { join } from "node:path";
import { castle, known, knownSeeds } from "../src/algorithms/castle";

export async function castlesPage(settings: {
	values: Record<string, unknown>;
	seed: number;
}) {
	const directory = join(import.meta.dir, "castles");
	// (The page is one file: what grows the trees off its thread is in it as well.)
	const worker = await Bun.build({
		entrypoints: [join(import.meta.dir, "../src/parts/trees/tree-worker.ts")],
		target: "browser",
		minify: true,
	});
	if (!worker.success) throw new AggregateError(worker.logs);
	const grower = `data:text/javascript;base64,${new Uint8Array(await worker.outputs[0]!.arrayBuffer()).toBase64()}`;
	const bundle = await Bun.build({
		entrypoints: [join(directory, "page.ts")],
		target: "browser",
		minify: true,
		plugins: [
			{
				name: "castle fittings",
				setup(build) {
					build.onLoad({ filter: /trees\/stock\.ts$/ }, async ({ path }) => ({
						contents: (await Bun.file(path).text()).replace(
							'"./tree-worker.ts"',
							JSON.stringify(grower),
						),
						loader: "ts",
					}));
					build.onLoad(
						{ filter: /parts\/castle\/fittings\.ts$/ },
						async ({ path }) => {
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
						},
					);
				},
			},
		],
	});
	if (!bundle.success) throw new AggregateError(bundle.logs);
	const code = await bundle.outputs[0]!.text();
	return (await Bun.file(join(directory, "page.html")).text())
		.replace("/*settings*/", () => JSON.stringify(settings))
		.replace("/*code*/", () => code.replaceAll("</script", "<\\/script"));
}
if (import.meta.main) {
	const given = Object.fromEntries(
		process.argv.slice(2).map((arg) => {
			const match = /^--(\w+)=(.+)$/.exec(arg);
			if (!match) throw new Error("use --name=value");
			const [, name, v] = match;
			return [name!, Number.isFinite(Number(v)) ? Number(v) : v];
		}),
	);
	// (Who asks for nothing sees the one in the lake first.)
	const { seed = 7, ...values } =
		process.argv.length > 2
			? given
			: { ...known.chillon, seed: knownSeeds.chillon };
	// (Told here what is wrong with the values, and not by an empty page.)
	castle(values, Number(seed));
	const to = join(
		import.meta.dir,
		"../verification-reports/castles/index.html",
	);
	await Bun.write(to, await castlesPage({ values, seed: Number(seed) }));
	console.log(to);
}
