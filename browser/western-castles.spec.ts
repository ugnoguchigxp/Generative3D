import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "@playwright/test";
import sharp from "sharp";
import type { Handle } from "../scripts/castles/page";

const folder = join(process.cwd(), "verification-reports/castles");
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
test("城のページを通信なしで開き、値と種で建て替え、主塔まで歩き、同じ城に戻れる", async ({
	page,
}) => {
	test.setTimeout(120_000);
	execFileSync("bun", ["scripts/castles.ts"]);
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
	page.on(
		"request",
		(r) => /^https?:/.test(r.url()) && errors.push(`asked for ${r.url()}`),
	);
	const url = pathToFileURL(join(folder, "index.html")).href;
	await page.goto(url);
	const wait = page.locator("#wait");
	await expect(wait).toBeHidden({ timeout: 30_000 });
	const at = () =>
		page.evaluate(() =>
			(globalThis as unknown as { castles: Handle }).castles.at(),
		);
	const seen = async (name: string) => {
		const shot = await page.locator("canvas").screenshot();
		const { channels } = await sharp(shot).resize(180).stats();
		expect(channels[1]!.stdev).toBeGreaterThan(9);
		await sharp(shot)
			.webp({ quality: 80 })
			.toFile(join(folder, `page-${name}.webp`));
	};

	// Each of the known ones, as it is first shown.
	const known = page.locator("#known button");
	await expect(known).toHaveCount(8);
	for (const i of [2, 5, 6]) {
		await known.nth(i).click();
		await expect(wait).toBeHidden({ timeout: 20_000 });
		await seen(`known-${i}`);
	}
	// Another age and seed give another castle, and the address brings it back.
	const before = (await at()).faces;
	await page.locator("#age").selectOption("concentric");
	await expect(wait).toBeHidden({ timeout: 20_000 });
	await page.locator("#next").click();
	await expect(wait).toBeHidden({ timeout: 20_000 });
	const own = await at();
	expect(own.values.age).toBe("concentric");
	expect(own.faces).not.toBe(before);
	const address = page.url();
	await page.goto("about:blank");
	await page.goto(address);
	await expect(wait).toBeHidden({ timeout: 30_000 });
	const again = await at();
	expect([again.values, again.seed, again.faces]).toEqual([
		own.values,
		own.seed,
		own.faces,
	]);
	// An address that says nothing sensible opens a castle all the same, and one is told.
	await page.goto("about:blank");
	await page.goto(`${url}#land=moon&seed=3`);
	await expect(wait).toContainText("この値では建てられません");
	expect((await at()).faces).toBeGreaterThan(1000);
	await page.goto("about:blank");
	await page.goto(address);
	await expect(wait).toBeHidden({ timeout: 30_000 });
	// One walks, stops, looks about, and comes to the end.
	await page.locator("#go").click();
	await expect.poll(async () => (await at()).metres).toBeGreaterThan(2);
	await page.locator("#go").click();
	const { metres } = await at();
	await page.waitForTimeout(200);
	expect((await at()).metres).toBe(metres);
	const [x, y] = [420, 300];
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x + 90, y - 20, { steps: 3 });
	await page.mouse.up();
	await seen("walk");
	await page.locator("#way").fill("1");
	await expect.poll(async () => (await at()).metres).toBeCloseTo(own.long, 1);
	for (const [i, name] of ["morning", "day", "evening", "night"].entries()) {
		await page.locator("#views button").nth(2).click();
		await page.locator("#hours button").nth(i).click();
		await page.waitForTimeout(120);
		await seen(name);
	}
	// On a narrow screen nothing sticks out.
	await page.setViewportSize({ width: 390, height: 844 });
	expect(
		await page.evaluate(() => document.documentElement.scrollWidth),
	).toBeLessThanOrEqual(390);
	expect(errors).toEqual([]);
});
test("Full HD で主塔まで歩いて、毎秒24コマを切らない", async ({ page }) => {
	test.setTimeout(120_000);
	await page.setViewportSize({ width: 1920, height: 1080 });
	await page.goto(pathToFileURL(join(folder, "index.html")).href);
	await expect(page.locator("#wait")).toBeHidden({ timeout: 30_000 });
	const slow = await page.evaluate(async () => {
		const { castles } = globalThis as unknown as { castles: Handle };
		const told = [];
		for (const [values, seed] of [
			[{ land: "flat", age: "palace", region: "loire" }, 5],
			[{ land: "ridge", age: "romantic", region: "bavaria" }, 5],
			[{ land: "lake", age: "concentric", region: "wales" }, 7],
		] as const) {
			castles.show(values, seed);
			castles.size(1920, 1080);
			await castles.grown();
			castles.speed(8);
			const all = castles.speed(60).sort((a, b) => a - b);
			// (All but the slowest twentieth: the machine has other work as well.)
			told.push({ age: values.age, middle: all[30]!, slow: all[56]! });
		}
		return told;
	});
	console.log(JSON.stringify(slow));
	for (const { slow: ms } of slow) expect(ms).toBeLessThan(1000 / 24);
});
