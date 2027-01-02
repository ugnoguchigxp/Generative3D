/**
 * Takes pictures of how models move: a sheet each, with a row for every clip at eight moments of it, over a grid on the
 * ground. It says too how far a clip's end is from its beginning. No server is needed.
 *   bun scripts/commons/clips.ts <file.glb>...
 * The sheets go to verification-reports/models/commons/clips (not kept by git).
 */
import { basename, join } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { turn } from "../workshop";
import type { Clips } from "./clips-page";

const out = join(
	import.meta.dir,
	"../../verification-reports/models/commons/clips",
);
const made = await Bun.build({
	entrypoints: [join(import.meta.dir, "clips-page.ts")],
	target: "browser",
});
if (!made.success) throw new Error(made.logs.join("\n"));
const code = await made.outputs[0]!.text();
const leave = await turn("browser", 2);
const browser = await chromium.launch({
	args: ["--mute-audio", "--use-gl=angle", "--use-angle=metal"],
});
try {
	const page = await browser.newPage();
	await page.route("http://127.0.0.1/**", (route) =>
		route.fulfill({ contentType: "text/html", body: "<body></body>" }),
	);
	await page.goto("http://127.0.0.1/");
	await page.addScriptTag({ content: code });
	for (const file of process.argv.slice(2)) {
		const bytes = Buffer.from(await Bun.file(file).arrayBuffer());
		const { said, picture } = await page.evaluate(
			([url, many, size]) =>
				(window as unknown as { clips: Clips }).clips(url, many, size),
			[
				`data:model/gltf-binary;base64,${bytes.toString("base64")}`,
				8,
				240,
			] as const,
		);
		const sheet = join(out, `${basename(file, ".glb")}.webp`);
		await Bun.write(
			sheet,
			await sharp(Buffer.from(picture.split(",")[1]!, "base64"))
				.webp({ quality: 80 })
				.toBuffer(),
		);
		console.log(`${said.join("\n")}\n  ${sheet}`);
	}
} finally {
	await browser.close();
	leave();
}
