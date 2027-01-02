import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "@playwright/test";
import sharp from "sharp";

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
test("後漢の市場をオフラインで歩き、町を組み替えて復元する", async ({
	page,
}) => {
	test.setTimeout(90000);
	execFileSync("bun", ["scripts/han-market.ts"]);
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("console", (m) => {
		if (m.type() === "error") errors.push(m.text());
	});
	page.on("request", (r) => {
		if (/^https?:/.test(r.url())) errors.push(r.url());
	});
	await page.goto(
		pathToFileURL(
			join(
				process.cwd(),
				"verification-reports/han-market-2026-12-29/index.html",
			),
		).href,
	);
	await expect(page.locator("body")).toHaveAttribute("data-ready", "yes");
	const frames = () =>
		page.evaluate(async () => {
			for (let j = 0; j < 5; j++) await new Promise(requestAnimationFrame);
		});
	const shot = async () => {
		await frames();
		const b = await page.screenshot({
			clip: { x: 490, y: 60, width: 736, height: 676 },
		});
		const c = (await sharp(b).stats()).channels;
		expect(c[0]!.stdev).toBeGreaterThan(16);
		return b;
	};
	const click = (id: string) => page.locator("#" + id).click();
	const view = (name: string) =>
		page.getByRole("button", { name, exact: true }).click();
	const street = await shot();
	await view("店先");
	const jars = await shot();
	expect(jars.equals(street)).toBe(false);
	await click("coarse");
	expect(jars.equals(await shot())).toBe(false);
	await click("coarse");
	await click("letters");
	await click("evening");
	expect(jars.equals(await shot())).toBe(false);
	await page.locator("summary").click();
	const download = page.waitForEvent("download");
	await click("save");
	const buffer = readFileSync(await (await download).path());
	expect(JSON.parse(buffer.toString())).toEqual({
		version: 1,
		seed: 41,
		values: { bays: 8, street: 10, focus: "wine" },
	});
	await page.fill("#bays", "10");
	await page.fill("#street", "12");
	await page.selectOption("#focus", "silk");
	await page.fill("#seed", "57");
	await view("組み替え");
	const stats = page.locator("#stats");
	await expect(stats).toContainText("88 × 60 m");
	await page.locator("#file").setInputFiles({
		name: "town.json",
		mimeType: "application/json",
		buffer: Buffer.from('{"version":0}'),
	});
	await expect(page.locator("output")).toContainText("配置の版");
	await expect(stats).toContainText("88 × 60 m");
	await page
		.locator("#file")
		.setInputFiles({ name: "town.json", mimeType: "application/json", buffer });
	await expect(stats).toContainText("74 × 58 m");
	await expect(page.locator("#focus")).toHaveValue("wine");
	await expect(page.locator("#seed")).toHaveValue("41");
	await expect(page.locator("output")).toBeHidden();
	await click("evening");
	await click("letters");
	expect(jars.equals(await shot())).toBe(true);
	await view("西門");
	await page.keyboard.press("h");
	await expect(page.locator("aside")).toBeHidden();
	const gate = await shot();
	await page.keyboard.down("w");
	await frames();
	await page.keyboard.up("w");
	expect(gate.equals(await shot())).toBe(false);
	await page.keyboard.press("h");
	await click("walk");
	await expect(page.locator("#walk")).toHaveText("止まる");
	await frames();
	await click("walk");
	await view("東城門");
	const east = await shot();
	expect(east.equals(gate)).toBe(false);
	await view("門道");
	expect(east.equals(await shot())).toBe(false);
	await click("enter");
	await expect(page.locator("#enter")).toHaveText("止まる");
	await frames();
	await click("enter");
	await expect(page.locator("#enter")).toHaveText("入城");
	const places = [
		"門前通り",
		"番所",
		"荷下ろし",
		"共同井戸",
		"木工房",
		"染め場",
		"横路",
		"北城門",
		"馬道",
		"階段",
		"城壁上",
		"城内俯瞰",
	];
	let previous = east;
	for (const place of places) {
		await view(place);
		const current = await shot();
		expect(current.equals(previous)).toBe(false);
		previous = current;
	}
	await view("全景");
	expect(east.equals(await shot())).toBe(false);
	await page.setViewportSize({ width: 390, height: 844 });
	await view("中庭");
	expect(
		await page.locator("aside").evaluate((e) => e.scrollWidth <= e.clientWidth),
	).toBe(true);
	await click("hide");
	await click("open");
	await view("鳥瞰");
	expect(errors).toEqual([]);
});
