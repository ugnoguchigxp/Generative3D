import { join } from "node:path";
export async function townPage(
	directory: string,
	t: { version: number; seed: number; values: object },
) {
	const bundle = await Bun.build({
		entrypoints: [join(directory, "page.ts")],
		target: "browser",
		minify: true,
		plugins: [
			{
				name: "Han market GLBs",
				setup(build) {
					build.onLoad(
						{ filter: /han-market\/three\.ts$/ },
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
			JSON.stringify({ version: t.version, seed: t.seed, values: t.values }),
		)
		.replace("/*code*/", () => code.replaceAll("</script", "<\\/script"));
	return html;
}
