import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { medina } from "../src/algorithms/medina";

const folder = join(
	process.cwd(),
	"verification-reports/middle-east-2026-12-29",
);
test.use({
	launchOptions: {
		args: [
			"--mute-audio",
			...(process.platform === "darwin"
				? ["--use-gl=angle", "--use-angle=metal"]
				: []),
		],
	},
	viewport: { width: 1280, height: 800 },
});
test("1枚のHTMLで町を組み替え、保存した町に戻って歩く", async ({ page }) => {
	execFileSync("bun", ["scripts/medina.ts"]);
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("console", (msg) => {
		if (msg.type() === "error") errors.push(msg.text());
	});
	page.on("request", (r) => {
		if (/^https?:/.test(r.url())) errors.push(r.url());
	});
	await page.goto(pathToFileURL(join(folder, "index.html")).href);
	await expect(page.locator("fieldset")).toBeEnabled();
	const status = page.locator("#status");
	await expect(status).toContainText("種 7");
	const click = async (name: string) =>
		page.getByRole("button", { name, exact: true }).click();
	const screenshot = async () => {
		await page.evaluate(
			() =>
				new Promise<void>((resolve) =>
					requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
				),
		);
		const data = await page.screenshot({
			clip: { x: 340, y: 90, width: 860, height: 560 },
		});
		const { channels } = await sharp(data).stats();
		expect(channels[0]!.stdev).toBeGreaterThan(12);
		return data;
	};
	// What one works it with lies over the picture, on a small screen too.
	for (const [width, height] of [
		[390, 780],
		[1280, 800],
	] as const) {
		await page.setViewportSize({ width, height });
		for (const name of ["aside", "nav", "#quiet", "#help"])
			await expect(page.locator(name)).toBeInViewport({ ratio: 0.99 });
	}
	const first = await screenshot();
	await page.selectOption("#style", "sanaa");
	await expect(page.locator("#high-is")).toHaveText("7 階");
	await click("次の町へ");
	await expect(status).toContainText("種 8");
	await page.locator("#high").press("Home");
	await expect(status).toContainText("低い家は高い家より低く");
	await page.locator("#high").press("End");
	await page.locator("#lane").press("End");
	await expect(status).toContainText("種 8");
	expect(first.equals(await screenshot())).toBe(false);
	const houses = (await status.textContent())!;
	const download = page.waitForEvent("download");
	await page.locator("#save").click();
	const json = readFileSync(await (await download).path());
	const { seed, ...values } = JSON.parse(json.toString());
	expect(medina(values, seed)).toEqual(
		medina({ style: "sanaa", high: 8, lane: 4 }, 8),
	);
	await page.selectOption("#style", "jeddah");
	await page.locator("#file").setInputFiles({
		name: "town.json",
		mimeType: "application/json",
		buffer: json,
	});
	await expect(page.locator("#style")).toHaveValue("sanaa");
	await expect(status).toHaveText(houses);
	await expect(page.locator("#lane-is")).toHaveText("4 m");
	// A value between the steps of its slider stays what it is.
	await page.locator("#file").setInputFiles({
		name: "fine.json",
		mimeType: "application/json",
		buffer: Buffer.from('{"seed":9,"style":"jeddah","lane":2.65}'),
	});
	await expect(page.locator("#lane-is")).toHaveText("2.65 m");
	await expect(status).toContainText("種 9");
	await page.locator("#file").setInputFiles({
		name: "seedless.json",
		mimeType: "application/json",
		buffer: Buffer.from('{"style":"yazd"}'),
	});
	await expect(status).toContainText("この画面で保存した町");
	await expect(page.locator("#style")).toHaveValue("jeddah");
	await click("次の町へ");
	await expect(status).toContainText("種 10");
	await page.locator("#file").setInputFiles({
		name: "other.json",
		mimeType: "application/json",
		buffer: Buffer.from('{"seed":1,"style":"paris"}'),
	});
	await expect(status).toContainText("この画面で保存した町");
	for (const name of ["屋根の上", "広場", "市場通り", "路地", "戸口", "鳥瞰"]) {
		await click(name);
		await screenshot();
	}
	await page.selectOption("#time", "night");
	await click("広場");
	await screenshot();
	await page.selectOption("#time", "day");
	const stood = await screenshot();
	await page.keyboard.down("w");
	await page.waitForTimeout(600);
	await page.keyboard.up("w");
	expect(stood.equals(await screenshot())).toBe(false);
	await click("散歩");
	const set = await screenshot();
	await page.waitForTimeout(600);
	expect(set.equals(await screenshot())).toBe(false);
	expect(errors).toEqual([]);
});
