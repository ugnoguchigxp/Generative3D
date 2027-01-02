import { infoOf, library, playURL } from "../scripts/play/library";
import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

import { readPart } from "../scripts/film/json/source";
import type { Timing } from "../scripts/eye-lens/parts";

const { beats, chapters, starts, duration, fps } = await readPart<Timing>(
	"works/eye-lens/timing.json",
);

test.use({
	launchOptions: {
		args: [
			"--mute-audio",
			"--use-gl=angle",
			process.platform === "darwin"
				? "--use-angle=metal"
				: "--use-angle=swiftshader",
			"--enable-unsafe-swiftshader",
		],
	},
});
test("the patient returns to the same chart in the offline episode", async ({
	page,
}) => {
	test.setTimeout(180000);
	const cwd = join(import.meta.dirname, "..");
	const dir = join(cwd, "verification-reports/film/eye-lens");
	const saved = await infoOf(join(library(cwd), "film/eye-lens.js"));
	if (!saved?.sound && !existsSync(join(dir, "mix.mp3")))
		execFileSync("bun", ["scripts/eye-lens/mix.ts"], { cwd });
	execFileSync("bun", ["run", "film", "page", "works/eye-lens/main.json"], {
		cwd,
	});
	const faults: string[] = [];
	page.on("pageerror", (e) => faults.push(e.message));
	page.on("request", (r) => {
		if (/^https?:/.test(r.url())) faults.push(r.url());
	});
	await page.context().setOffline(true);
	await page.goto(playURL(cwd, "film", "eye-lens"));
	const start = page.locator("#start"),
		sound = page.locator("audio"),
		seek = page.locator("#second"),
		image = page.locator("#picture canvas");
	await expect(start).toBeEnabled({ timeout: 60000 });
	await expect(sound).toHaveJSProperty("paused", true);
	await expect(sound).toHaveJSProperty("muted", false);
	expect(
		Math.abs(
			(await sound.evaluate((a: HTMLAudioElement) => a.duration)) - duration,
		),
	).toBeLessThan(1 / fps);
	await expect(page.locator("#events h3")).toHaveCount(chapters.length);
	await expect(page.locator("#events [data-event]")).toHaveCount(
		beats.filter((b) => b.speech).length,
	);
	await expect(image).toHaveJSProperty("width", 1920);
	await expect(image).toHaveJSProperty("height", 1080);
	const to = async (second: number) => {
		const t = Number(((Math.floor(second * fps) + 0.5) / fps).toFixed(2));
		await seek.fill(String(t));
		await expect(page.locator("#clock")).toHaveText(
			t.toFixed(1) + " / " + duration.toFixed(1) + " 秒",
		);
	};
	const sample = async (second: number) => {
		await to(second);
		return image.evaluate((canvas: HTMLCanvasElement) => {
			const small = document.createElement("canvas");
			small.width = 140;
			small.height = 80;
			const c = small.getContext("2d")!;
			c.drawImage(canvas, 0, 0, 140, 80);
			return Array.from(
				c.getImageData(24, 12, 92, 49).data.filter((_, i) => i % 4 === 1),
			);
		});
	};
	const woman = await sample(starts.cannot + 1);
	for (const when of [
		starts.studentNote + 1,
		starts.date1949 + 1,
		starts.smaller + 1,
	]) {
		const other = await sample(when);
		expect(
			woman.filter((v, i) => Math.abs(v - other[i]!) > 26).length,
		).toBeGreaterThan(600);
	}
	expect(await sample(starts.cannot + 1)).toEqual(woman);
	const contrast = (values: number[]) =>
		values.reduce((sum, v, i) => sum + Math.abs(v - (values[i - 1] ?? v)), 0);
	for (const chapter of chapters) {
		const opening = await sample(chapter.start + 0.5);
		expect(
			Math.max(...opening) - Math.min(...opening),
			chapter.name,
		).toBeGreaterThan(30);
	}
	const hazy = await sample(starts.blurOpen + 1),
		focusing = await sample(starts.read),
		clear = await sample(starts.read + 1);
	expect(contrast(clear)).toBeGreaterThan(contrast(hazy) * 1.8);
	expect(contrast(clear)).toBeGreaterThan(contrast(focusing));
	// 共通の起点から伸びる帯を、フルHDの再生画面で測る。
	const bars = async (second: number) => {
		await to(second);
		return image.evaluate((canvas: HTMLCanvasElement) => {
			const ctx = canvas.getContext("2d")!;
			return [433, 670].map((y) => {
				const pixels = ctx.getImageData(500, y, 1100, 1).data;
				let width = 0;
				while (width < 1100 && pixels[4 * width + 1]! > 170) width++;
				return width;
			});
		});
	};
	const [first, hidden] = await bars(starts.indexCompare + 2.4);
	expect(first).toBeGreaterThan(420);
	expect(hidden).toBe(0);
	const [natural, acrylic] = await bars(starts.indexCompare + 7);
	expect(natural).toBe(first);
	expect(acrylic! / natural!).toBeCloseTo(2.2, 1);
	const displaced = await sample(starts.cautionFair + 3.7);
	// 断面模型の裏が画面を覆って、顔への切り返しが消えていないか。
	const reaction = await sample(starts.cautionFair + 9.5);
	expect(contrast(reaction)).toBeGreaterThan(contrast(woman) * 0.45);
	expect(await sample(starts.cautionFair + 3.7)).toEqual(displaced);
	await page.locator("#heard button").click();
	await expect(sound).toHaveJSProperty("muted", true);
	const firstRow = page
		.locator("#events [data-event]")
		.filter({ hasText: "患者「ひ、か、り。" });
	await firstRow.click();
	await expect(firstRow).toHaveAttribute("aria-current", "true");
	await expect
		.poll(() => sound.evaluate((a: HTMLAudioElement) => a.currentTime))
		.toBeGreaterThan(starts.clearChart + 0.15);
	await start.click();
	await expect(sound).toHaveJSProperty("paused", true);
	const reply = page
		.locator("#events [data-event]")
		.filter({ hasText: "患者「ひこうき。" });
	await reply.click();
	await expect(reply).toHaveAttribute("aria-current", "true");
	await expect
		.poll(() => sound.evaluate((a: HTMLAudioElement) => a.currentTime))
		.toBeGreaterThan(starts.answer + 0.5);
	await start.click();
	await expect(sound).toHaveJSProperty("paused", true);
	expect(await sample(starts.holdEnd + 1)).toEqual(
		await sample(starts.holdEnd + 9),
	);
	expect(Math.max(...(await sample(duration - 1 / fps)))).toBeLessThan(4);
	await expect(page.getByRole("button", { name: "動画出力" })).toBeVisible();
	expect(faults).toEqual([]);
});
