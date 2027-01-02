import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { kinds } from "../src/algorithms/venice/sections";

const folder = join(
	process.cwd(),
	"verification-reports/venice-walk-2026-12-29",
);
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
test("ベニスの舞台を連続散歩に置き、境界を越えて元の区画へ戻る", async ({
	page,
}) => {
	test.setTimeout(240000);
	execFileSync("bun", [
		"scripts/venice.ts",
		"--mode=walk",
		"--block=-1",
		"--layout=calle",
	]);
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("console", (m) => {
		if (m.type() === "error" || /GL_INVALID|WebGL:/.test(m.text()))
			errors.push(m.text());
	});
	page.on("request", (r) => {
		if (/^https?:/.test(r.url())) errors.push(r.url());
	});
	await page.goto(pathToFileURL(join(folder, "index.html")).href);
	const canvas = page.locator("canvas");
	await expect(canvas).toHaveAttribute("data-block", "-1", { timeout: 30000 });
	await page.click("#walk");
	const frame = async () => {
		await page.keyboard.press("h");
		await page.evaluate(
			() =>
				new Promise<void>((done) =>
					requestAnimationFrame(() => requestAnimationFrame(() => done())),
				),
		);
		const shot = await page.screenshot();
		await page.keyboard.press("h");
		expect(errors).toEqual([]);
		const stat = await sharp(shot).resize(220).stats();
		expect(stat.channels[0]!.stdev).toBeGreaterThan(11);
		return sharp(shot).webp({ quality: 92 }).toBuffer();
	};
	const before = await frame();
	await page.selectOption("#mode", "stage");
	const shots: Buffer[] = [];
	for (const k of kinds) {
		if (k !== "calle") await page.selectOption("#layout", k);
		await expect(canvas).toHaveAttribute("data-layout", k);
		await page.locator("#views button").nth(3).click();
		const shot = await frame();
		writeFileSync(join(folder, k + ".webp"), shot);
		shots.push(shot);
	}
	async function sheet(rows: Buffer[], name: string) {
		await sharp({
			create: {
				width: 1600,
				height: (450 * rows.length) / 2,
				channels: 3,
				background: "#fff",
			},
		})
			.composite(
				await Promise.all(
					rows.map(async (b, i) => ({
						input: await sharp(b).resize(800).webp().toBuffer(),
						left: (i % 2) * 800,
						top: Math.floor(i / 2) * 450,
					})),
				),
			)
			.webp({ quality: 92 })
			.toFile(join(folder, name + ".webp"));
	}
	await sheet(shots, "districts");
	await page.click("summary");
	const download = page.waitForEvent("download");
	await page.click("#save");
	const saved = join(folder, "saved.json");
	await (await download).saveAs(saved);
	expect(JSON.parse(readFileSync(saved, "utf8")).stage).toMatchObject({
		like: "venice",
		values: { layout: "court", block: -1 },
	});
	await page.click("summary");
	await page.selectOption("#layout", "market");
	await page.click("summary");
	await page.setInputFiles("#file", saved);
	await expect(canvas).toHaveAttribute("data-layout", "court");
	await page.click("summary");
	await page.selectOption("#mode", "walk");
	await page.evaluate(
		() =>
			new Promise<void>((done) => {
				let count = 0;
				const draw = () => {
					if (++count === 88) done();
					else requestAnimationFrame(draw);
				};
				requestAnimationFrame(draw);
			}),
	);
	await page.click("#border");
	const entrance = await frame();
	const sample = await page.evaluate(
		() =>
			new Promise<{ dt: number[]; kept: number[]; crossing: number }>(
				(done) => {
					let time = performance.now(),
						crossing = -1;
					const dt: number[] = [],
						kept: number[] = [];
					const canvas = document.querySelector("canvas")!;
					function record(ms: number) {
						if (ms > time) dt.push(ms - time);
						time = ms;
						kept.push(Number(canvas.dataset.kept));
						if (canvas.dataset.block === "0" && crossing < 0)
							crossing = dt.length;
						if (dt.length > 560 || (crossing >= 0 && dt.length > crossing + 14))
							done({ dt, kept, crossing });
						else requestAnimationFrame(record);
					}
					requestAnimationFrame(record);
				},
			),
	);
	writeFileSync(join(folder, "crossing.json"), JSON.stringify(sample));
	expect(sample.crossing).toBeGreaterThanOrEqual(0);
	expect(Math.max(...sample.kept)).toBeLessThanOrEqual(4);
	await page.click("#walk");
	const exit = await frame();
	await sheet([entrance, exit], "boundary");
	await page.keyboard.down("s");
	await expect(canvas).toHaveAttribute("data-block", "-1", { timeout: 15000 });
	await page.keyboard.up("s");
	await expect(canvas).toHaveAttribute("data-layout", "court");
	await page.selectOption("#mode", "stage");
	async function resources() {
		await page.evaluate(
			() =>
				new Promise<void>((done) =>
					requestAnimationFrame(() => requestAnimationFrame(() => done())),
				),
		);
		return (await canvas.getAttribute("data-resources"))!
			.split("/")
			.map(Number);
	}
	const initial = await resources();
	await page.click("#following");
	await page.click("#following");
	await page.click("#previous");
	await page.click("#previous");
	await expect(canvas).toHaveAttribute("data-layout", "court");
	await expect(page.locator("#layout")).toHaveValue("court");
	const again = await resources();
	writeFileSync(
		join(folder, "resources.json"),
		JSON.stringify({ initial, again }),
	);
	expect(again[0]!).toBeLessThanOrEqual(initial[0]! + 12);
	expect(again[1]!).toBeLessThanOrEqual(initial[1]! + 1);
	await page.selectOption("#mode", "classic");
	await expect(page.locator("#views button")).toHaveCount(13);
	await page.click("summary");
	await page.setInputFiles("#file", saved);
	await expect(page.locator("#mode")).toHaveValue("stage");
	await expect(canvas).toHaveAttribute("data-layout", "court");
	await page.reload();
	await expect(canvas).toHaveAttribute("data-layout", "calle", {
		timeout: 30000,
	});
	expect(before.byteLength).toBeGreaterThan(5000);
	expect(errors).toEqual([]);
});
