import { names } from "../src/algorithms/solar/bodies";
import { exportModels, folder } from "./film/solar/file";
import { atlas, landPath } from "./film/solar/atlas";
import { horizons } from "./film/solar/horizons";
async function room() {
	const build = await Bun.build({
		entrypoints: ["scripts/film/solar/page.ts"],
		target: "browser",
		minify: true,
	});
	if (!build.success) throw new Error(build.logs.join("\n"));
	const base64 = async (path: string) =>
		Buffer.from(await Bun.file(path).bytes()).toString("base64");
	const assets: Record<string, string> = {
		land: await base64(landPath),
	};
	for (const name of names)
		assets[name] = await base64("models/solar/" + name + ".glb");
	const code = await build.outputs[0]!.text();
	const html = await Bun.file("scripts/film/solar.html").text();
	const path = folder + "/solar.html";
	await Bun.write(
		path,
		html
			.replace(
				'<script id="assets" type="application/json">',
				(s) => s + JSON.stringify(assets),
			)
			.replace(
				'<script type="module">',
				(s) => s + code.replaceAll("</script", "<\\/script"),
			),
	);
	console.log(path);
}
const args = process.argv.slice(2);
if (args[0] === "--view") await room();
else if (args[0] === "--atlas") await atlas();
else if (args[0] === "--horizons") await horizons();
else await exportModels(args);
