import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const dir = join(process.cwd(), "verification-reports/venice-town-2026-12-29");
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
test("オフラインでベニスの街路を歩き、舟からの眺め、夜景、小物、区画の復元を確認する", async ({
	page,
}) => {
	test.setTimeout(180000);
	execFileSync("bun", ["scripts/venice.ts"]);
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
	await expect(view).toHaveCount(13, { timeout: 20000 });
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
		expect(errors).toEqual([]);
		const stat = await sharp(shot).resize(180).stats();
		expect(stat.channels[0]!.stdev).toBeGreaterThan(11);
		return shot;
	}

	const speed: Record<string, number> = {};
	async function shot(name: string) {
		const data = await image();
		await sharp(data)
			.webp({ quality: 93 })
			.toFile(join(dir, name + ".webp"));
		return data;
	}
	for (const district of ["rio", "quay", "grand"]) {
		if (district !== "rio")
			await page.click("[data-district=" + district + "]");
		for (const j of district === "rio"
			? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
			: [0, 8, 12]) {
			await view.nth(j).click();
			const on = await shot(district + j);
			if (j === 10) {
				await page.click("#transfer");
				await expect(page.locator("#transfer")).toHaveText("降りる");
				await page.click("#transfer");
				await expect(view.nth(10)).toHaveAttribute("aria-pressed", "true");
			}
			if (j === 5) {
				await page.click("summary");
				await page.uncheck("#props");
				const off = await image();
				expect(off.equals(on)).toBe(false);
				await sharp({
					create: { width: 1600, height: 450, channels: 3, background: "#fff" },
				})
					.composite(
						await Promise.all(
							[off, on].map(async (data, i) => ({
								input: await sharp(data).resize(800).webp().toBuffer(),
								left: 800 * i,
								top: 0,
							})),
						),
					)
					.webp({ quality: 93 })
					.toFile(join(dir, "goods.webp"));
				await page.check("#props");
				await page.click("summary");
			}
		}
		await view.nth(district === "grand" ? 8 : 0).click();
		for (const h of ["dusk", "night", "day"]) {
			await page.click("[data-light=" + h + "]");
			if (h !== "day") await shot(district + "-" + h);
		}
		await page.setViewportSize({ width: 1920, height: 1080 });
		for (const id of ["walk", "sail"]) {
			await page.click("#" + id);
			await expect(page.locator("#" + id)).toHaveAttribute(
				"aria-pressed",
				"true",
			);
			speed[district + "-" + id] = await page.evaluate(async () => {
				const frame = () =>
					new Promise<number>((r) => requestAnimationFrame(r));
				for (let i = 0; i < 12; i++) await frame();
				const begin = await frame();
				for (let i = 0; i < 59; i++) await frame();
				return Math.round(600000 / ((await frame()) - begin)) / 10;
			});
			writeFileSync(join(dir, "fps.json"), JSON.stringify(speed));
			if (id === "sail" && district === "rio") await shot("aboard");
			await page.keyboard.down("w");
			await page.evaluate(
				() => new Promise<number>((r) => requestAnimationFrame(r)),
			);
			await page.keyboard.up("w");
			await expect(page.locator("#" + id)).toHaveAttribute(
				"aria-pressed",
				"false",
			);
		}
		await page.setViewportSize({ width: 1280, height: 720 });
	}
	await page.click("summary");
	for (const slider of await page.locator("#ranges input").all())
		await slider.press("End");
	await page.click("summary");
	await page.click("#next");
	await expect(page.locator("#place")).toContainText("種 42");
	await view.nth(0).click();
	await shot("high");
	await page.click("summary");
	const [saved] = await Promise.all([
		page.waitForEvent("download"),
		page.click("#save"),
	]);
	const path = await saved.path();
	const data = JSON.parse(readFileSync(path, "utf8"));
	expect(data.seed).toBe(42);
	expect(data.values.district).toBe("grand");
	expect(data.values.tide).toBe(0.25);
	await page.click("#reset");
	await page.setInputFiles("#file", path);
	await expect(page.locator("#place")).toContainText("種 42");
	await expect(page.locator("#hint")).toBeEmpty();
	expect(errors).toEqual([]);
});
