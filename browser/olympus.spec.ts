import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, type Page, test } from "@playwright/test";
import sharp from "sharp";

const file = pathToFileURL(
	join(process.cwd(), "verification-reports/olympus-2026-12-29/index.html"),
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
	execFileSync("bun", ["scripts/olympus.ts"]);
});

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
const built = (page: Page) =>
	expect(page.locator("#wait")).toHaveClass("gone", { timeout: 60_000 });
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
	expect(channels[0]!.stdev).toBeGreaterThan(8);
	return data;
}

test("雲の門から十二の館まで、1枚のHTMLで見て歩く", async ({ page }) => {
	const errors = await opened(page);
	const click = (name: string) =>
		page.getByRole("button", { name, exact: true }).click();
	await expect(page.locator("#name")).toHaveText("オリュンポス");
	let previous = await picture(page);
	for (const [button, name] of [
		["雲の門", "雲の門"],
		["広場", "広場"],
		["ゼウス", "ゼウスの宮殿"],
		["ヘラ", "ヘラの館"],
		["ポセイドン", "ポセイドンの館"],
		["アテナ", "アテナの館"],
		["アポロン", "アポロンの館"],
		["アルテミス", "アルテミスの館"],
		["アレス", "アレスの館"],
		["アフロディテ", "アフロディテの館"],
		["ヘパイストス", "ヘパイストスの館"],
		["ヘルメス", "ヘルメスの館"],
		["デメテル", "デメテルの館"],
		["ディオニュソス", "ディオニュソスの館"],
	] as const) {
		await click(button);
		await expect(page.locator("#name")).toHaveText(name);
		await expect(
			page.getByRole("button", { name: button, exact: true }),
		).toHaveAttribute("aria-pressed", "true");
		const current = await picture(page);
		expect(previous.equals(current)).toBe(false);
		previous = current;
	}
	await click("広場");
	const day = await picture(page);
	await click("夜");
	expect(day.equals(await picture(page))).toBe(false);
	// One goes on by oneself from there, and with nothing over the picture.
	await page.keyboard.down("w");
	await page.waitForTimeout(700);
	await page.keyboard.up("w");
	await expect(
		page.getByRole("button", { name: "広場", exact: true }),
	).toHaveAttribute("aria-pressed", "false");
	await page.keyboard.press("h");
	await expect(page.locator("#title")).toBeHidden();
	expect(errors).toEqual([]);
});

test("種と値を変え、保存した都をもう一度建てる", async ({ page }) => {
	const errors = await opened(page, "#square");
	await page.getByText("都のかたち").click();
	await page.locator("#seed").fill("7");
	await page.locator("#seed").press("Enter");
	await built(page);
	await page.locator("#ruin").press("End");
	await expect(page.locator("#ruin-told")).toHaveText("60 %");
	await built(page);
	const download = page.waitForEvent("download");
	await page.locator("#save").click();
	const json = readFileSync(await (await download).path());
	expect(JSON.parse(json.toString())).toMatchObject({
		seed: 7,
		values: { ruin: 0.6, stair: 8 },
	});
	await page.locator("#reset").click();
	await built(page);
	await expect(page.locator("#seed")).toHaveValue("41");
	await expect(page.locator("#ruin-told")).toHaveText("なし");
	const give = (text: string) =>
		page.locator("#file").setInputFiles({
			name: "city.json",
			mimeType: "application/json",
			buffer: Buffer.from(text),
		});
	await give('{"seed":7,"values":{"ruin":4}}');
	await expect(page.locator("#about")).toContainText("読めない値");
	await expect(page.locator("#seed")).toHaveValue("41");
	// Whoever has gone off stays where they are when the city is built anew.
	await page.locator("canvas").click({ position: { x: 700, y: 300 } });
	await page.keyboard.down("s");
	await page.waitForTimeout(500);
	await page.keyboard.up("s");
	const square = page.getByRole("button", { name: "広場", exact: true });
	await expect(square).toHaveAttribute("aria-pressed", "false");
	await give(json.toString());
	await expect(page.locator("#seed")).toHaveValue("7", { timeout: 60_000 });
	await expect(page.locator("#ruin-told")).toHaveText("60 %");
	await built(page);
	await expect(square).toHaveAttribute("aria-pressed", "false");
	await page.locator("#seed").fill(String(Number.MAX_SAFE_INTEGER));
	await page.locator("#seed").press("Enter");
	await built(page);
	await expect(page.locator("#seed")).toHaveValue(
		String(Number.MAX_SAFE_INTEGER),
	);
	expect(errors).toEqual([]);
});

test.describe("幅390 pxの画面", () => {
	test.use({
		viewport: { width: 390, height: 844 },
		hasTouch: true,
		isMobile: true,
	});
	test("すべての場所を選べ、矢印で歩ける", async ({ page }) => {
		const errors = await opened(page, "#square");
		expect(
			await page.evaluate(() => document.documentElement.scrollWidth),
		).toBe(390);
		await expect(page.locator("#go")).toBeVisible();
		await page
			.getByRole("button", { name: "ディオニュソス", exact: true })
			.tap();
		await expect(page.locator("#name")).toHaveText("ディオニュソスの館");
		expect(errors).toEqual([]);
	});
});
