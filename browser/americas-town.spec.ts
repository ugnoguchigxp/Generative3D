import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const dir = join(
	process.cwd(),
	"verification-reports/americas-town-2026-12-29",
);
test.use({
	viewport: { width: 1280, height: 720 },
	launchOptions: {
		args: [
			"--mute-audio",
			...(process.platform === "darwin"
				? ["--use-gl=angle", "--use-angle=metal"]
				: []),
		],
	},
});
test("オフラインで三つの町を歩き、道と庭、小物の有無、俯瞰と保存した指定を確認する", async ({
	page,
}) => {
	test.setTimeout(180000);
	execFileSync("bun", ["scripts/americas-town.ts"]);
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("console", (m) => {
		if (m.type() === "error") errors.push(m.text());
	});
	page.on("request", (r) => {
		if (/^https?:/.test(r.url())) errors.push(r.url());
	});
	await page.goto(pathToFileURL(join(dir, "index.html")).href);
	const view = page.locator("#views button");
	await expect(view).toHaveCount(5);
	async function image() {
		await page.keyboard.press("h");
		await page.evaluate(
			() =>
				new Promise<void>((ready) =>
					requestAnimationFrame(() => requestAnimationFrame(() => ready())),
				),
		);
		const shot = await page.screenshot();
		await page.keyboard.press("h");
		const stat = await sharp(shot).resize(180).stats();
		expect(stat.channels[0]!.stdev).toBeGreaterThan(11);
		return shot;
	}
	type Tile = { input: Buffer; left: number; top: number };
	const pics: Tile[] = [],
		pairs: Tile[] = [];
	const speed: Record<string, number> = {};
	for (const [i, site] of ["ceren", "mexica", "ollantaytambo"].entries()) {
		await page.click("[data-site=" + site + "]");
		for (let j = 0; j < 5; j++) {
			await view.nth(j).click();
			const shot = await image();
			await sharp(shot)
				.webp({ quality: 91 })
				.toFile(join(dir, site + j + ".webp"));
			pics.push({
				input: await sharp(shot).resize(528, 297).webp().toBuffer(),
				left: i * 530,
				top: j * 299,
			});
			if (j === (i === 2 ? 3 : 2)) {
				await page.click("summary");
				await page.uncheck("#props");
				const off = await image();
				expect(off.equals(shot)).toBe(false);
				for (const [k, p] of [off, shot].entries())
					pairs.push({
						input: await sharp(p).resize(768, 432).webp().toBuffer(),
						left: 770 * k,
						top: i * 434,
					});
				await page.check("#props");
				await page.click("summary");
			}
		}
		await page.setViewportSize({ width: 1920, height: 1080 });
		await page.click("#walk");
		await expect(page.locator("#walk")).toHaveAttribute("aria-pressed", "true");
		speed[site] = await page.evaluate(async () => {
			const frame = () => new Promise<number>((r) => requestAnimationFrame(r));
			for (let i = 0; i < 10; i++) await frame();
			const begin = await frame();
			for (let i = 0; i < 59; i++) await frame();
			return Math.round(600000 / ((await frame()) - begin)) / 10;
		});
		await page.keyboard.down("w");
		await page.evaluate(
			() => new Promise<number>((r) => requestAnimationFrame(r)),
		);
		await page.keyboard.up("w");
		await expect(page.locator("#walk")).toHaveAttribute(
			"aria-pressed",
			"false",
		);
		await page.setViewportSize({ width: 1280, height: 720 });
		await page.click("summary");
		for (const slider of await page.locator("#ranges input").all()) {
			for (const key of ["Home", "End"]) await slider.press(key);
		}
		await page.click("summary");
		await page.click("#next");
		await expect(page.locator("#place")).toContainText("種 42");
		for (let j = 0; j < 4; j++) await view.nth(j).click();
		await page.click("summary");
		const [saved] = await Promise.all([
			page.waitForEvent("download"),
			page.click("#save"),
		]);
		const path = await saved.path();
		const data = JSON.parse(readFileSync(path, "utf8"));
		expect(data.seed).toBe(42);
		expect(data.values.site).toBe(site);
		await page.click("#reset");
		await page.setInputFiles("#file", path);
		await expect(page.locator("#place")).toContainText("種 42");
		await expect(page.locator("#hint")).toBeEmpty();
		await page.click("#reset");
		await page.click("summary");
	}
	for (const [name, width, height, tiles] of [
		["towns", 1588, 1493, pics],
		["details", 1538, 1300, pairs],
	] as const)
		await sharp({
			create: { width, height, channels: 3, background: "#ffffff" },
		})
			.composite(tiles)
			.webp({ quality: 91 })
			.toFile(join(dir, name + ".webp"));
	writeFileSync(join(dir, "fps.json"), JSON.stringify(speed));
	expect(errors).toEqual([]);
});
