import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, type Page, test } from "@playwright/test";
import sharp from "sharp";
import { views } from "../src/algorithms/hades/views";

const file = pathToFileURL(
	join(process.cwd(), "verification-reports/hades-2026-12-29/index.html"),
).href;
test.use({
	launchOptions: {
		args: [
			"--mute-audio",
			...(process.platform === "darwin"
				? ["--use-gl=angle", "--use-angle=metal"]
				: []),
		],
	},
	viewport: { width: 1280, height: 720 },
});
test.describe.configure({ timeout: 120_000 });
test.beforeAll(() => {
	execFileSync("bun", ["scripts/hades.ts"]);
});

const built = (page: Page) =>
	expect(page.locator("#wait")).toHaveClass("gone", { timeout: 60_000 });
async function opened(page: Page, at = "") {
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("console", (msg) => {
		if (msg.type() === "error") errors.push(msg.text());
	});
	page.on("request", (r) => {
		if (/^https?:/.test(r.url())) errors.push(r.url());
	});
	await page.goto(file + at);
	await built(page);
	return errors;
}
/** The picture without what lies over it. */
async function picture(page: Page) {
	await page.evaluate(
		() =>
			new Promise<void>((resolve) =>
				requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
			),
	);
	const data = await page.screenshot({
		clip: { x: 320, y: 90, width: 640, height: 440 },
	});
	const { channels } = await sharp(data).stats();
	// It is dark down there, but nowhere black or plain.
	expect(channels[0]!.stdev).toBeGreaterThan(4);
	expect(channels[0]!.mean).toBeGreaterThan(14);
	return data;
}

test("川から火の川まで、1枚のHTMLで見て歩く", async ({ page }) => {
	const errors = await opened(page);
	await expect(page.locator("#name")).toHaveText("ハデスの街");
	let previous = await picture(page);
	for (const [key, { name, about }] of Object.entries(views)) {
		if (key === "over") continue;
		const button = page.getByRole("button", { name, exact: true });
		await button.click();
		await expect(page.locator("#name")).toHaveText(name);
		await expect(page.locator("#about")).toHaveText(about);
		await expect(button).toHaveAttribute("aria-pressed", "true");
		const current = await picture(page);
		expect(previous.equals(current)).toBe(false);
		previous = current;
	}
	// One goes on by oneself from there, and with nothing over the picture.
	await page.getByRole("button", { name: "大階段", exact: true }).click();
	await page.keyboard.down("w");
	await page.waitForTimeout(700);
	await page.keyboard.up("w");
	await expect(
		page.getByRole("button", { name: "大階段", exact: true }),
	).toHaveAttribute("aria-pressed", "false");
	await page.getByRole("button", { name: "街へ上る" }).click();
	await expect(page.locator("#name")).toHaveText("渡し場");
	await page.keyboard.press("h");
	await expect(page.locator("#title")).toBeHidden();
	expect(errors).toEqual([]);
});

test("種と値を変え、保存した街をもう一度建てる", async ({ page }) => {
	const errors = await opened(page, "#market");
	await page.getByText("街のかたち").click();
	await page.locator("#seed").fill("7");
	await page.locator("#seed").press("Enter");
	await built(page);
	await page.locator("#lamps").press("Home");
	await expect(page.locator("#lamps-told")).toHaveText("0 %");
	await built(page);
	const download = page.waitForEvent("download");
	await page.locator("#save").click();
	const json = readFileSync(await (await download).path());
	expect(JSON.parse(json.toString())).toMatchObject({
		seed: 7,
		values: { lamps: 0, fire: 1 },
	});
	await page.locator("#reset").click();
	await built(page);
	await expect(page.locator("#seed")).toHaveValue("41");
	await expect(page.locator("#lamps-told")).toHaveText("100 %");
	const give = (text: string) =>
		page.locator("#file").setInputFiles({
			name: "town.json",
			mimeType: "application/json",
			buffer: Buffer.from(text),
		});
	await give('{"seed":7,"values":{"lamps":4}}');
	await expect(page.locator("#about")).toContainText("読めない値");
	await expect(page.locator("#seed")).toHaveValue("41");
	await give(json.toString());
	await expect(page.locator("#seed")).toHaveValue("7", { timeout: 60_000 });
	await expect(page.locator("#lamps-told")).toHaveText("0 %");
	expect(errors).toEqual([]);
});

test.describe("幅390 pxの画面", () => {
	test.use({
		viewport: { width: 390, height: 844 },
		hasTouch: true,
		isMobile: true,
	});
	test("すべての場所を選べ、矢印で歩ける", async ({ page }) => {
		// (A name that no place has is no reason to stop.)
		const errors = await opened(page, "#toString");
		expect(
			await page.evaluate(() => document.documentElement.scrollWidth),
		).toBe(390);
		await expect(page.locator("#go")).toBeVisible();
		await page.getByRole("button", { name: "火の川", exact: true }).tap();
		await expect(page.locator("#name")).toHaveText("火の川");
		expect(errors).toEqual([]);
	});
});
