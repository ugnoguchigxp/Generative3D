import { test, expect, type Page } from "@playwright/test";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import type { journey } from "../scripts/medina/journey";
import { restore } from "../src/stages/medina/bookmark";
import { advance, routeCache } from "../src/algorithms/medina/walk";
import { far } from "../src/algorithms/medina/ground";
import { keyOf } from "../src/algorithms/medina/district";

type Town = Window["town"] & {
	roaming: ReturnType<typeof journey>;
	resources: { geometries: number; textures: number };
};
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
async function ready(page: Page) {
	await page.waitForFunction(() => (window.town as Town).roaming.ready, null, {
		timeout: 45000,
	});
	await page.evaluate(
		() =>
			new Promise<void>((r) =>
				requestAnimationFrame(() => requestAnimationFrame(() => r())),
			),
	);
}
test("町と撮影の往復、読込、別の地域、手動と自動の切替、解放", async ({
	page,
}) => {
	test.setTimeout(210000);
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("request", (r) => {
		if (/^https?:/.test(r.url())) errors.push(r.url());
	});
	page.on("console", (m) => {
		if (m.type() === "error") errors.push(m.text().slice(0, 200));
	});
	await page.goto(
		pathToFileURL(
			execFileSync("bun", ["scripts/medina.ts"], { encoding: "utf8" }).trim(),
		).href,
	);
	await page.waitForSelector("fieldset:not([disabled])");
	const before = await page.evaluate(() => (window.town as Town).resources);
	await page.click("#enter");
	await ready(page);
	const data = () => page.evaluate(() => (window.town as Town).roaming.data!);
	const entry = await data();
	expect(entry.site.ix).toBe("0");
	const screen = () =>
		page.screenshot({ clip: { x: 380, y: 100, width: 1100, height: 780 } });
	const opening = await screen();
	await page.click("#here");
	await ready(page);
	await expect(page.locator("#address")).toContainText("門");
	await page.click("#resume");
	await ready(page);
	expect((await data()).view).toEqual(entry.view);
	expect(opening.equals(await screen())).toBe(true);
	await page.fill("#walk-seed", "234");
	await page.locator("#walk-seed").press("Tab");
	expect((await data()).walk.seed).toBe(234);
	await page.click("#auto");
	await page.waitForFunction(
		() => (window.town as Town).roaming.data!.walk.via.length > 0,
	);
	await page.click("#auto");
	const saved = restore(await data());
	expect(saved.auto).toBe(false);
	expect(await page.evaluate(() => (window.town as Town).roaming.valid)).toBe(
		true,
	);
	expect(opening.equals(await screen())).toBe(false);
	const download = page.waitForEvent("download");
	await page.click("#save");
	const file = await (await download).path();
	await page.selectOption("#region", "samarkand");
	await expect(page.locator("#address")).toContainText("学院");
	await page.selectOption("#setting", "observatory");
	await page.click("#search");
	await expect(page.locator("#address")).toContainText("観測施設");
	await page.selectOption("#shot", "detail");
	await ready(page);
	const photo = await screen();
	await page.selectOption("#time", "night");
	await ready(page);
	expect(photo.equals(await screen())).toBe(false);
	await page.selectOption("#time", "day");
	await ready(page);
	expect(photo.equals(await screen())).toBe(true);
	for (const [region, place] of [
		["sanaa", "market"],
		["jeddah", "study"],
	] as const) {
		await page.selectOption("#region", region);
		await page.waitForFunction(
			(k) => (window.town as Town).roaming.data?.world.profile === k,
			region,
		);
		await page.selectOption("#setting", place);
		await page.click("#search");
		await ready(page);
		expect((await data()).site.part).toBe(place);
		expect(
			await page.evaluate(
				() => (window.town as Town).roaming.place!.stats.blocks,
			),
		).toBe(25);
	}
	await page.selectOption("#shot", "door");
	await ready(page);
	const through = await screen();
	await page.locator("#door").press("Home");
	await ready(page);
	expect((await data()).stage?.door).toBe(0);
	expect(through.equals(await screen())).toBe(false);
	await page.locator("#door").press("End");
	await ready(page);
	expect(through.equals(await screen())).toBe(true);
	await page.locator("#file").setInputFiles(file);
	await page.waitForFunction(
		() => (window.town as Town).roaming.data?.world.profile === "yazd",
	);
	await ready(page);
	expect(restore(await data())).toEqual(saved);
	const actual = await page.evaluate(() => {
		const r = (window.town as Town).roaming;
		r.advanceBy(487, 1);
		return r.data!;
	});
	const want = advance(routeCache(saved.w), saved.walk, 487);
	const observed = restore(actual).walk;
	expect(keyOf(observed.at)).toBe(keyOf(want.at));
	expect(far(observed.point, want.point)).toBeLessThan(0.001);
	await page.click("#leave");
	await expect(page.locator("#enter")).toBeVisible();
	expect(await page.evaluate(() => (window.town as Town).resources)).toEqual(
		before,
	);
	expect(errors).toEqual([]);
});
