/**
 * Pictures of the cars (../../src/algorithms/car), into verification-reports/cars/look:
 *   bun scripts/cars/look.ts <sheet or name of a car>...
 * No server: the page asks for nothing that is not answered here.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { carNames, type CarName } from "../../src/algorithms/car";
import { turn } from "../workshop";
import type { View } from "./look-page";
import { sheets, type Sheet } from "./sheets";

/** One car from all round. */
const round = (name: CarName): Sheet => ({
	across: 3,
	size: [720, 460],
	cells: (
		[
			[35, 10],
			[90, 3],
			[145, 12],
			[0, 4],
			[180, 4],
			[50, 55],
		] as const
	).map(([yaw, up]) => ({
		name,
		view: { yaw, up, far: up === 3 ? 0.9 : 0.94 },
	})),
});
const asked = process.argv.slice(2);
const wanted = (asked.length ? asked : Object.keys(sheets)).map((name) => {
	const own =
		sheets[name] ??
		(carNames.includes(name as CarName) ? round(name as CarName) : undefined);
	if (!own)
		throw new Error(
			`no such sheet: ${name}; there are ${[...Object.keys(sheets), ...carNames].join(", ")}`,
		);
	return [name, own] as const;
});
const out = join(import.meta.dir, "../../verification-reports/cars/look");
mkdirSync(out, { recursive: true });
const built = await Bun.build({
	entrypoints: [join(import.meta.dir, "look-page.ts")],
	target: "browser",
});
if (!built.success) throw new Error(built.logs.join("\n"));
const code = await built.outputs[0]!.text();
const leave = await turn("browser", 2);
try {
	const browser = await chromium.launch({
		args: ["--mute-audio", "--use-gl=angle", "--use-angle=metal"],
	});
	try {
		const page = await browser.newPage();
		page.on("pageerror", (e) => console.error("page:", e.message));
		await page.route("http://127.0.0.1/**", (route) =>
			new URL(route.request().url()).pathname === "/page.js"
				? route.fulfill({ contentType: "text/javascript", body: code })
				: route.fulfill({
						contentType: "text/html",
						body: '<body style="margin:0"></body><script type="module" src="/page.js"></script>',
					}),
		);
		await page.goto("http://127.0.0.1/");
		await page.waitForFunction(() => "cars" in window, null, {
			timeout: 20_000,
		});
		for (const [called, { cells, across, size: own }] of wanted) {
			const size: [number, number] = own ?? [640, 420];
			const pictures = [];
			const said = new Set<string>();
			for (const [
				i,
				{ name, changes = {}, called: label = name, view = {} },
			] of cells.entries()) {
				const seen = await page.evaluate(
					([own, values, how]) => window.cars.look(own, values, how),
					[name, changes, { size, ...view } as View] as const,
				);
				said.add(`${label}: ${seen.said}`);
				const text = Buffer.from(
					`<svg width="${size[0]}" height="26"><text x="10" y="19" font-family="Helvetica" font-size="15" fill="#33373b">${label.replaceAll("&", "&amp;").replaceAll("<", "&lt;")}</text></svg>`,
				);
				pictures.push({
					input: await sharp(Buffer.from(seen.picture.split(",")[1]!, "base64"))
						.resize(size[0], size[1])
						.composite([{ input: text, left: 0, top: 0 }])
						.png()
						.toBuffer(),
					left: (i % across) * size[0],
					top: Math.floor(i / across) * size[1],
				});
			}
			const file = join(out, `${called}.webp`);
			await sharp({
				create: {
					width: across * size[0],
					height: Math.ceil(cells.length / across) * size[1],
					channels: 3,
					background: "#c3c7ca",
				},
			})
				.composite(pictures)
				.webp({ quality: 88 })
				.toFile(file);
			for (const line of new Set(
				[...said].map((s) => s.replace(/, \d+ ms/, "")),
			))
				console.log(line);
			console.log(file);
		}
	} finally {
		await browser.close();
	}
} finally {
	leave();
}
