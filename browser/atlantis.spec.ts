/** The page that one goes about in the city on the rings of water with: by itself, without a server. */
import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";

const dir = join(process.cwd(), "verification-reports/atlantis-2026-12-29");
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
type Own = {
	atlantis: {
		picture(
			name: string,
			hour: string,
			second: number,
			metres?: number,
		): string;
		on(): void;
		shapes(): number;
		at(): {
			eye: [number, number, number];
			turn: number;
			view: string;
			moved: boolean;
			gone?: number;
		};
	};
};
const picture = async (
	page: Page,
	...asked: Parameters<Own["atlantis"]["picture"]>
) => {
	const url = await page.evaluate(
		(asked) => (window as unknown as Own).atlantis.picture(...asked),
		asked,
	);
	return Buffer.from(url.slice(url.indexOf(",") + 1), "base64");
};
const at = (page: Page) =>
	page.evaluate(() => (window as unknown as Own).atlantis.at());

test("オフラインで舟と徒歩の道をたどり、全部の場所と時刻、順不同の時刻、値の変更と保存を確かめる", async ({
	page,
}) => {
	test.setTimeout(240000);
	execFileSync("bun", ["scripts/atlantis.ts"]);
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
	page.on("request", (r) => /^https?:/.test(r.url()) && errors.push(r.url()));
	await page.goto(pathToFileURL(join(dir, "index.html")).href);
	await page.locator("body[data-ready=yes]").waitFor({ timeout: 60000 });
	const names = await page
		.locator("#sights button")
		.evaluateAll((all) => all.map((b) => (b as HTMLElement).dataset.view!));
	expect(names).toHaveLength(16);
	const shown: Buffer[] = [];
	const keep = async (name: string, hour: string, second = 3, metres = 0) => {
		const shot = await picture(page, name, hour, second, metres);
		const small = sharp(shot).resize(480, 270);
		const { channels } = await small.clone().stats();
		expect(channels[1]!.stdev, `${name} ${hour}`).toBeGreaterThan(
			hour === "night" ? 7 : 14,
		);
		shown.push(await small.webp({ quality: 84 }).toBuffer());
		return shot;
	};
	for (const name of names) await keep(name, "day");
	for (const name of ["quay", "temple", "street"])
		for (const hour of ["morning", "evening", "night"]) await keep(name, hour);
	for (const metres of [60, 150, 260, 420, 520])
		await keep("boat", "day", 3, metres);
	for (const metres of [20, 80, 125, 160])
		await keep("foot", "evening", 3, metres);
	await sharp({
		create: {
			width: 4 * 484,
			height: Math.ceil(shown.length / 4) * 274,
			channels: 3,
			background: "#202426",
		},
	})
		.composite(
			shown.map((input, k) => ({
				input,
				left: (k % 4) * 484,
				top: Math.floor(k / 4) * 274,
			})),
		)
		.webp({ quality: 84 })
		.toFile(join(dir, "places.webp"));

	// A second is the same picture whatever was drawn before it.
	const first = await picture(page, "quay", "day", 7.25);
	await picture(page, "boat", "evening", 31, 215);
	await picture(page, "temple", "night", 2);
	const again = await picture(page, "quay", "day", 7.25);
	const [a, b] = await Promise.all(
		[first, again].map((it) => sharp(it).raw().toBuffer()),
	);
	let most = 0;
	for (let i = 0; i < a!.length; i++)
		most = Math.max(most, Math.abs(a![i]! - b![i]!));
	expect(most).toBeLessThanOrEqual(1);

	// The boat goes ahead by itself; on foot one goes with the keys, and not into the water.
	await page.evaluate(() => (window as unknown as Own).atlantis.on());
	await page.getByRole("button", { name: "舟で入る" }).click();
	await expect
		.poll(async () => (await at(page)).gone, { timeout: 10000 })
		.toBeGreaterThan(2);
	await page.getByRole("button", { name: "運河の岸" }).click();
	const from = (await at(page)).eye;
	await page.keyboard.down("w");
	await expect
		.poll(
			async () =>
				Math.hypot(
					(await at(page)).eye[0] - from[0],
					(await at(page)).eye[2] - from[2],
				),
			{ timeout: 10000 },
		)
		.toBeGreaterThan(1);
	await page.keyboard.up("w");
	expect((await at(page)).eye[1]).toBeCloseTo(from[1], 1);

	// Another height of the sea is built, kept in a file, and read again.
	const street = await picture(page, "street", "day", 3);
	await page.locator("summary").click();
	await page.locator("#sea").evaluate((it: HTMLInputElement) => {
		it.value = "4.2";
		it.dispatchEvent(new Event("change"));
	});
	await expect(page.locator("#wait")).toHaveClass("gone", { timeout: 60000 });
	const drowned = await keep("street", "day");
	// (The lower half of the picture is the street: there is water on it now.)
	const [wet, dry] = await Promise.all(
		[drowned, street].map((it) =>
			sharp(it)
				.extract({ left: 0, top: 360, width: 1280, height: 360 })
				.greyscale()
				.raw()
				.toBuffer(),
		),
	);
	let changed = 0;
	for (let i = 0; i < wet!.length; i++)
		if (Math.abs(wet![i]! - dry![i]!) > 24) changed++;
	expect(changed / wet!.length).toBeGreaterThan(0.25);
	// The same city once more: what the one before it had is let go.
	const shapes = () =>
		page.evaluate(() => (window as unknown as Own).atlantis.shapes());
	const many = await shapes();
	await page.locator("#sea").dispatchEvent("change");
	await expect(page.locator("#wait")).not.toHaveClass("gone");
	await expect(page.locator("#wait")).toHaveClass("gone", { timeout: 60000 });
	await picture(page, "street", "day", 3);
	expect(await shapes()).toBeLessThanOrEqual(many);
	await sharp(drowned).webp({ quality: 86 }).toFile(join(dir, "drowned.webp"));
	await page.evaluate(() => (window as unknown as Own).atlantis.on());
	const [saved] = await Promise.all([
		page.waitForEvent("download"),
		page.locator("#save").click(),
	]);
	const path = join(dir, "kept.json");
	await saved.saveAs(path);
	const kept = JSON.parse(readFileSync(path, "utf8"));
	expect(kept).toMatchObject({ seed: 41, values: { sea: 4.2 } });
	writeFileSync(
		path,
		JSON.stringify({
			seed: 7,
			values: { ...kept.values, sea: 0, stadion: 16 },
		}),
	);
	await page.locator("#file").setInputFiles(path);
	await expect(page.locator("#seed")).toHaveValue("7");
	await expect(page.locator("#wait")).toHaveClass("gone", { timeout: 60000 });
	await expect(page.locator("#stadion")).toHaveValue("16");
	await page.locator("#file").setInputFiles({
		name: "wrong.json",
		mimeType: "application/json",
		buffer: Buffer.from("{"),
	});
	await expect(page.locator("#about")).toHaveText(
		"読めない値です。元のままにしました",
	);
	await expect(page.locator("#seed")).toHaveValue("7");
	expect(errors).toEqual([]);
});
