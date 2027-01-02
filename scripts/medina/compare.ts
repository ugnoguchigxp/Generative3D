/** The towns beside photographs of the real ones: bun scripts/medina/compare.ts [yazd ...]. The pictures are not in git. */
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import type { Medina, StyleName, ViewName } from "../../src/algorithms/medina";
import { folder, paged } from "../medina";

declare global {
	interface Window {
		town: {
			plan: Medina;
			look(eye: number[], to: number[], angle?: number): void;
		};
	}
}
/** What is set beside which photograph: how it is seen, and by what light. */
const pairs: Record<
	StyleName,
	readonly (readonly [
		view: ViewName | "towers",
		photo: string,
		time?: string,
	])[]
> = {
	yazd: [
		["roofs", "yazd-6"],
		["lane", "yazd-5"],
		["towers", "yazd-7"],
		["square", "yazd-6"],
		["corner", "yazd-1", "dusk"],
		["overview", "yazd-2"],
	],
	jeddah: [
		["corner", "jeddah-4"],
		["square", "jeddah-3"],
		["lane", "jeddah-1"],
		["market", "jeddah-2"],
		["front", "jeddah-5"],
		["overview", "jeddah-3"],
	],
	sanaa: [
		["corner", "sanaa-2"],
		["roofs", "sanaa-1"],
		["lane", "sanaa-3"],
		["market", "sanaa-4"],
		["overview", "sanaa-5"],
		["square", "sanaa-1"],
	],
};
const [wide, high] = [880, 560];
const asked = process.argv.slice(2) as StyleName[];
const path = pathToFileURL(await paged()).href;
const browser = await chromium.launch({
	args: ["--mute-audio", "--use-gl=angle", "--use-angle=metal"],
});
async function compared(style: StyleName) {
	const page = await browser.newPage({
		viewport: { width: wide, height: high },
	});
	const failed = new Promise<never>((_, reject) =>
		page.on("pageerror", reject),
	);
	page.on(
		"console",
		(it) => it.type() === "error" && console.error(style, it.text()),
	);
	const drawn = async () => {
		await page.goto(path);
		await page.locator("fieldset:not([disabled])").waitFor({ timeout: 20_000 });
		await page.locator("#style").selectOption(style);
		await page.locator("#quiet").click();
		await page.addStyleTag({ content: "#quiet { display: none }" });
		const rows: Buffer[] = [];
		for (const [view, photo, time = "day"] of pairs[style]) {
			await page.locator("#time").evaluate((it, to) => {
				(it as HTMLSelectElement).value = to;
				it.dispatchEvent(new Event("change", { bubbles: true }));
			}, time);
			await page.evaluate(async (to) => {
				if (to === "towers") {
					const { x, z } = window.town.plan.stands.find(
						(it) => it.kind === "cistern",
					)!;
					window.town.look([x + 9.5, 1.6, z - 9], [x - 0.5, 6.2, z], 46);
				} else
					document.querySelector<HTMLElement>(`[data-view=${to}]`)!.click();
				for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
			}, view);
			rows.push(await page.screenshot());
			rows.push(
				await sharp(join(folder, `refs/${photo}.jpg`))
					.resize(wide, high, { fit: "contain", background: "#222" })
					.png()
					.toBuffer(),
			);
		}
		return rows;
	};
	const rows = await Promise.race([drawn(), failed]);
	const across = 4;
	const all = await sharp({
		create: {
			width: across * wide,
			height: Math.ceil(rows.length / across) * high,
			channels: 3,
			background: "#222",
		},
	})
		.composite(
			rows.map((input, i) => ({
				input,
				left: (i % across) * wide,
				top: Math.floor(i / across) * high,
			})),
		)
		.png()
		.toBuffer();
	await sharp(all)
		.resize(across * 620)
		.webp({ quality: 82 })
		.toFile(join(folder, `compare-${style}.webp`));
	console.log(style);
}
try {
	await Promise.all(
		(Object.keys(pairs) as StyleName[])
			.filter((it) => !asked.length || asked.includes(it))
			.map(compared),
	);
} finally {
	await browser.close();
}
