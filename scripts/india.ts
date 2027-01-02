/** Build two self-contained previews. Only the walk needs the inscription images. */
import { basename, join } from "node:path";
const dir = join(import.meta.dir, "india");
const template = await Bun.file(join(dir, "page.html")).text();
const built = await Bun.build({
	entrypoints: [join(dir, "page.ts"), join(dir, "laboratory.ts")],
	target: "browser",
	minify: true,
	plugins: [
		{
			name: "stone record",
			setup(build) {
				build.onLoad(
					{ filter: /places\/india\/gwalior\.ts$/ },
					async ({ path }) => {
						let contents = await Bun.file(path).text();
						for (const [, image] of contents.matchAll(
							/"([./\w-]+\.webp)\?no-inline"/g,
						)) {
							const data = await Bun.file(join(path, "..", image!)).bytes();
							contents = contents.replace(
								image + "?no-inline",
								"data:image/webp;base64," + data.toBase64(),
							);
						}
						return { contents, loader: "ts" };
					},
				);
			},
		},
	],
});
if (!built.success) throw new AggregateError(built.logs);

for (const output of built.outputs) {
	const lab = basename(output.path) === "laboratory.js";
	const target = join(
		dir,
		"../../verification-reports/india-stages-2026-12-29",
		lab ? "laboratory.html" : "index.html",
	);
	const js = await output.text();
	await Bun.write(
		target,
		template
			.replace("{{title}}", lab ? "カルカッタの実験室" : "インドの舞台を歩く")
			.replace("/*bundle*/", () => js.replaceAll("</script", "<\\/script")),
	);
	console.log(target);
}
