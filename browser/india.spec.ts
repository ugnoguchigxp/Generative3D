import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import { readFileSync, writeFileSync } from "node:fs";
const dir = join(process.cwd(), "verification-reports/india-stages-2026-12-29");
test.use({
	viewport: { width: 1920, height: 1080 },
	launchOptions: {
		args: [
			"--mute-audio",
			...(process.platform === "darwin"
				? ["--use-gl=angle", "--use-angle=metal"]
				: []),
		],
	},
});
type State = { site: string; eye: number[]; distance: number; auto: boolean };
type Walk = Window & {
	india: { state(): State; picture(i: number, h: string, d?: number): string };
};
test("インドの散策と実験室を個別に開き、オフラインで歩いて視点と時刻を戻す", async ({
	page,
}) => {
	test.setTimeout(200000);
	execFileSync("bun", ["scripts/india.ts"]);
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("console", (m) => {
		if (m.type() === "error") errors.push(m.text());
	});
	page.on("request", (r) => {
		if (/^https?:/.test(r.url())) errors.push(r.url());
	});
	const index = pathToFileURL(join(dir, "index.html")).href;
	const lab = pathToFileURL(join(dir, "laboratory.html")).href;
	const hasStone = (file: string) =>
		readFileSync(join(dir, file), "utf8").includes("data:image/webp;base64,");
	expect(hasStone("index.html")).toBe(true);
	expect(hasStone("laboratory.html")).toBe(false);
	await page.goto(index);
	await page
		.waitForFunction(() => !!(window as unknown as Walk).india, null, {
			timeout: 22000,
		})
		.catch(() => {
			throw Error(errors.join("\n") || "no stage");
		});
	const state = () =>
		page.evaluate(() => (window as unknown as Walk).india.state());
	const picture = async (i: number, h = "day", d?: number) => {
		const url = await page.evaluate(
			({ i, h, d }) => (window as unknown as Walk).india.picture(i, h, d),
			{ i, h, d },
		);
		return Buffer.from(url.split(",")[1]!, "base64");
	};
	const out: Buffer[] = [];
	const record = async (i: number, h = "day", d?: number) => {
		const data = await picture(i, h, d);
		const view = sharp(data);
		const info = await view.metadata();
		expect([info.width, info.height]).toEqual([1920, 1080]);
		const scaled = await view.resize(480, 270).webp({ quality: 89 }).toBuffer();
		expect((await sharp(scaled).stats()).channels[1]!.stdev).toBeGreaterThan(
			12,
		);
		out.push(scaled);
		return data;
	};
	async function sheet(file: string) {
		await sharp({
			create: {
				width: 4 * 484,
				height: Math.ceil(out.length / 4) * 274,
				channels: 3,
				background: "#27332e",
			},
		})
			.composite(
				out.map((input, i) => ({
					input,
					left: (i % 4) * 484,
					top: Math.floor(i / 4) * 274,
				})),
			)
			.webp({ quality: 90 })
			.toFile(join(dir, file));

		out.length = 0;
	}
	await expect(page.locator("nav button")).toHaveText([
		"カルカッタ",
		"グワーリヤル",
		"ケーララ",
	]);
	const fps: Record<string, number> = {};
	async function checkStage(name: string, n: number) {
		await expect(page.locator("body")).toHaveAttribute("data-ready", name);
		const spots = page.locator("#sights button");
		if (name === "laboratory") {
			await expect(spots).toHaveText(["実験台", "試料と接眼部"]);
			await expect(page.locator("nav button")).toHaveCount(0);
			await expect(page.locator("#tour")).toBeHidden();
			await expect(page.locator("#plate")).toBeHidden();
			await sharp(await page.screenshot())
				.webp()
				.toFile(join(dir, "laboratory.webp"));
		}
		await expect(spots).toHaveCount(n);
		for (let i = 0; i < n; i++) {
			const image = await record(i);
			writeFileSync(join(dir, name + "-" + i + ".webp"), image);
		}
		if (name === "gwalior") {
			await expect(page.locator("#plate")).toHaveAttribute(
				"aria-pressed",
				"true",
			);
			await page.click("#plate");
			await expect(page.locator("#plate")).toHaveAttribute(
				"aria-pressed",
				"false",
			);
			await spots.nth(3).click();
			await expect(page.locator("#plate")).toHaveAttribute(
				"aria-pressed",
				"true",
			);
		}
		const first = await record(0, "morning");
		await record(0, "evening");
		expect(await picture(0, "morning")).toEqual(first);
		await page.locator("#hour").selectOption("day");
		await spots.nth(0).click();
		const start = await state();
		await page.keyboard.down("w");
		await page.waitForFunction(
			(before) =>
				(window as unknown as Walk).india
					.state()
					.eye.some((v, i) => Math.abs(before[i]! - v) > 0.035),
			start.eye,
		);
		await page.keyboard.up("w");
		await page.mouse.move(805, 505);
		await page.mouse.down();
		fps[name] = await page.evaluate(async () => {
			const next = () => new Promise<number>((ok) => requestAnimationFrame(ok));
			const canvas = document.querySelector("canvas")!;
			let t = await next();
			const begin = t;
			for (let i = 0; i < 35; i++) {
				canvas.dispatchEvent(
					new PointerEvent("pointermove", {
						clientX: 805 + i,
						clientY: 505,
						pointerId: 1,
					}),
				);
				t = await next();
			}
			return Math.round((35000 / (t - begin)) * 10) / 10;
		});
		await page.mouse.up();
		if (name === "calcutta") {
			await page.click("#tour");
			await page.waitForFunction(
				() => (window as unknown as Walk).india.state().distance > 0.32,
			);
			await page.click("#tour");
			expect((await state()).auto).toBe(false);
			for (const d of [16, 46, 72, 112]) await record(0, "day", d);
		}
	}
	for (const [k, name] of ["calcutta", "gwalior", "kerala"].entries()) {
		await page.locator("nav button").nth(k).click();
		await checkStage(name, [10, 5, 4][k]!);
	}
	await page.locator("nav button").first().click();
	await expect(page.locator("body")).toHaveAttribute("data-ready", "calcutta");
	await sharp(await page.screenshot())
		.webp()
		.toFile(join(dir, "walk.webp"));

	await sheet("places.webp");
	await page.goto(lab);
	await checkStage("laboratory", 2);
	await sheet("laboratory-views.webp");
	writeFileSync(join(dir, "speed.json"), JSON.stringify(fps));
	await page.goto(index + "#laboratory", { waitUntil: "commit" });
	await expect(page).toHaveURL(lab);
	await expect(page.locator("body")).toHaveAttribute(
		"data-ready",
		"laboratory",
	);
	expect(errors).toEqual([]);
});
