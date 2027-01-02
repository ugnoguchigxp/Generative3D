import { registered, templates } from "../../src/explain/core/templates";
import { hallItems } from "../../src/explain/core/templates/hall-items";
import {
	isHall,
	roomPlan,
	type Hall,
} from "../../src/explain/core/templates/rooms";
import { NodeIO } from "@gltf-transform/core";
import { EXTTextureWebP } from "@gltf-transform/extensions";
import { dirname, join } from "node:path";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import type { Page } from "@playwright/test";
import { files } from "./files";
import { gzipSync } from "node:zlib";
const base = dirname(fileURLToPath(import.meta.url));
export const courtPeople = async () =>
	gzipSync(await readFile(join(base, "../../src/people/assets/people.bin")), {
		level: 9,
	});
export const asset = (id: string) =>
	readFile(join(base, "../../src/props/modelled/assets", id + ".glb"));
export const freePages = join(
	base,
	"../../verification-reports/explain-discovery-2026-12-29",
);
const directory = join(base, "../../verification-reports/explain-2026-12-29");
async function template(start?: Hall) {
	const html = await readFile(join(base, "page.html"), "utf8");
	const css = await readFile(join(base, "style.css"), "utf8");
	// The 2D lesson projects the exact same surface as the 3D globe.
	const earth = await new NodeIO()
		.registerExtensions([EXTTextureWebP])
		.read(join(base, "../../models/solar/earth.glb"));
	const map = earth.getRoot().listMaterials()[0]?.getBaseColorTexture();
	const image = map?.getImage();
	if (!image || map?.getMimeType() !== "image/webp")
		throw Error("Missing Earth surface");
	const licence = await readFile(
		join(base, "../../src/people/assets/GNM-LICENSE.txt"),
		"utf8",
	);
	const samples = registered()
		.filter((k) => !start || k === start)
		.map((key) => {
			const caption = templates[key].title
				.replaceAll("&", "&amp;")
				.replaceAll("<", "&lt;");
			return (
				'<button class="choice" data-template="' +
				key +
				'">' +
				caption +
				"</button>"
			);
		});
	return html
		.replace(
			"</body>",
			() => `<script type="text/plain" id="court-people-license">
Based on Google's GNM (https://github.com/google/gnm). Modified data with a reduced mesh,
quantised values, eyes attached to eyelids and extracted mean faces.
${licence}</script></body>`,
		)
		.replace("<!--templates-->", () => samples.join(""))
		.replace("/*style*/", () => css)
		.replace("/*earth*/", () => image.toBase64());
}
export async function bundle(split: boolean) {
	const result = await Bun.build({
		entrypoints: [join(base, "page.ts")],
		target: "browser",
		minify: true,
		splitting: split,
		format: "esm",
		metafile: true,
	});
	if (!result.success) throw new Error(result.logs.join("\n"));
	return result;
}
export async function standalone(selected = files, start?: string) {
	if (start !== undefined) {
		if (!isHall(start) || !registered().includes(start))
			throw Error("室内のテンプレートと版を確認してください。");
		selected = [hallItems[roomPlan(start).item].asset];
	}
	const result = await bundle(false);
	const js = await result.outputs[0]!.text();
	let models = start
		? ""
		: '<script type="application/octet-stream" id="court-people">' +
			(await courtPeople()).toString("base64") +
			"</script>";
	for (const name of selected) {
		if (!files.includes(name)) throw new Error("未登録のファイルです。");
		const bytes = await asset(name);
		models +=
			'<script type="application/octet-stream" id="' +
			name +
			'">' +
			bytes.toString("base64") +
			"</script>";
	}
	const html = (await template(start))
		.replace(
			"script-src 'unsafe-inline'",
			"script-src 'unsafe-inline' 'wasm-unsafe-eval'",
		)
		.replace("<script>", () => models + "<script>")
		.replace("/*bundle*/", () => js.replace(/<\/script/gi, "<\\/script"));
	if (start) {
		const output =
			"verification-reports/explain-episode-templates-2026-12-31/" +
			start.split("@")[0] +
			".html";
		await Bun.write(
			join(base, "../..", output),
			html
				.replace("DEMO_MODE", "artifact")
				.replace(
					"<body ",
					'<body data-explore="true" data-scene="' + start + '" ',
				),
		);
		return output;
	}
	for (const mode of ["artifact", "canvas"]) {
		const page = html.replace("DEMO_MODE", mode);
		await Bun.write(join(directory, mode + ".html"), page);
		await Bun.write(
			join(freePages, mode + ".html"),
			page.replace("<body ", '<body data-explore="true" '),
		);
	}
}
export async function modules() {
	const { outputs } = await bundle(true);
	return Promise.all(
		outputs.map(async (f) => ({ path: f.path, body: await f.text() })),
	);
}
export async function localPage(canvas = false) {
	return (await template())
		.replace("DEMO_MODE", canvas ? "canvas" : "artifact")
		.replace(
			"script-src 'unsafe-inline'",
			"script-src 'self' 'wasm-unsafe-eval'",
		)
		.replace("connect-src 'none'", "connect-src 'self'")
		.replace(
			/<script>\s*\/\*bundle\*\/\s*<\/script>/,
			'<script type="module" src="./page.js"></script>',
		);
}
const origin = "https://explain.invalid/";
/** Serve only this build's immutable chunks through the Chromium pipe. No network listener. */
export async function bindFiles(
	page: Page,
	canvas = false,
	result?: Awaited<ReturnType<typeof modules>>,
) {
	const output = result ?? (await modules());
	const scripts = new Map(output.map((f) => [new URL(f.path, origin).href, f]));
	const allowed = new Map(
		files.map((name) => [origin + "models/" + name + ".glb", name]),
	);
	const url = origin + (canvas ? "canvas" : "artifact");
	const html = await localPage(canvas);
	await page.route("**/*", async (route) => {
		const req = route.request(),
			target = req.url();
		if (req.method() !== "GET" || req.frame() !== page.mainFrame())
			return route.abort();
		if (target === url && req.isNavigationRequest())
			return route.fulfill({
				contentType: "text/html; charset=utf-8",
				body: html,
			});
		const script = scripts.get(target);
		if (script && req.resourceType() === "script")
			return route.fulfill({
				contentType: "text/javascript; charset=utf-8",
				body: script.body,
			});
		if (
			target === origin + "models/court-people.bin.gz" &&
			req.resourceType() === "fetch"
		)
			return route.fulfill({
				contentType: "application/octet-stream",
				body: await courtPeople(),
			});
		const file = allowed.get(target);
		if (file && req.resourceType() === "fetch")
			return route.fulfill({
				contentType: "model/gltf-binary",
				body: await asset(file),
			});
		return route.abort();
	});
	return url;
}
