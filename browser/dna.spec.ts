import { playURL } from "../scripts/play/library";
import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";

import { join } from "node:path";

import { readPart } from "../scripts/film/json/source";
import type { Timing } from "../scripts/film/dna/parts";

const { beats, chapters, duration } = await readPart<Timing>(
	"works/dna/timing.json",
);

test.use({ launchOptions: { args: ["--mute-audio", "--use-angle=metal"] } });
test("DNA plays offline, seeks back to the same question, and leaves the answer visible", async ({
	page,
}) => {
	test.setTimeout(120_000);
	const cwd = join(import.meta.dirname, "..");
	const { sound: heard } = JSON.parse(
		execFileSync(
			"bun",
			["run", "film", "page", "works/dna/main.json", "--json"],
			{ cwd, encoding: "utf8" },
		),
	);
	const faults: string[] = [];
	page.on("pageerror", (e) => faults.push(e.message));
	page.on("request", (r) => {
		if (/^https?:/.test(r.url())) faults.push(r.url());
	});
	await page.goto(playURL(cwd, "film", "dna"));
	const play = page.locator("#start");
	await expect(play).toBeEnabled({ timeout: 45000 });
	await expect(page.locator("audio")).toHaveCount(heard ? 1 : 0);
	if (heard) {
		const len = await page
			.locator("audio")
			.evaluate((a) => (a as HTMLAudioElement).duration);
		expect(Math.abs(len - duration)).toBeLessThan(0.2);
	}
	await expect(page.locator("#events h3")).toHaveCount(chapters.length);
	await expect(page.locator("[data-event]")).toHaveCount(
		beats.filter((b) => b.speech).length,
	);
	const slider = page.locator("#second");
	const seconds = async () => Number(await slider.inputValue());
	await play.click();
	await expect.poll(seconds).toBeGreaterThan(0.18);
	await play.click();
	await expect(play).toHaveText("再生");
	// 台詞ごとに一度、実際の再生画面で絵・目次・音声の時刻を照合する。
	const spoken = beats.flatMap(({ speech, voice, text }) =>
		speech
			? [
					{
						at: speech.start + speech.take.seconds / 2,
						text: `${voice}「${text}」`,
					},
				]
			: [],
	);
	const missed = await page.evaluate(async (lines) => {
		const seek = document.querySelector<HTMLInputElement>("#second")!;
		const sound = document.querySelector("audio");
		const picture =
			document.querySelector<HTMLCanvasElement>("#picture canvas")!;
		const sample = document.createElement("canvas");
		sample.width = 160;
		sample.height = 90;
		const ctx = sample.getContext("2d", { willReadFrequently: true })!;
		const faults: string[] = [];
		for (const { at, text } of lines) {
			seek.value = at.toFixed(2);
			seek.dispatchEvent(new Event("input"));
			await new Promise(requestAnimationFrame);
			const active = document.querySelector(
				'[data-event][aria-current="true"]',
			);
			if (active?.lastElementChild?.textContent !== text)
				faults.push("目次 " + text);
			if (sound && Math.abs(sound.currentTime - at) > 1 / 24)
				faults.push("時刻 " + text);
			ctx.drawImage(picture, 0, 0, sample.width, sample.height);
			const pixels = ctx.getImageData(0, 18, sample.width, 50).data;
			if (!pixels.some((v, i) => i % 4 !== 3 && v > 128))
				faults.push("絵 " + text);
		}
		return faults;
	}, spoken);
	expect(missed).toEqual([]);
	const go = async (t: number) => {
		await slider.fill(t.toFixed(2));
		await expect(page.locator("#clock")).toHaveText(
			t.toFixed(1) + " / " + duration.toFixed(1) + " 秒",
		);
		return page.locator("#picture canvas").evaluate((node) => {
			const canvas = node as HTMLCanvasElement;
			return canvas.toDataURL("image/webp", 0.55);
		});
	};
	const mid = (v: string) => {
		const b = beats.find((b) => b.view === v)!;
		return Math.floor((b.start + b.end) / 2);
	};
	const question = await go(mid("quiz"));
	const answer = await go(mid("trick"));
	expect(question !== answer).toBe(true);
	await go(mid("twins"));
	await go(mid("turn"));
	expect((await go(mid("quiz"))) === question).toBe(true);
	const order = await go(mid("order"));
	const fragment = await go(mid("insert"));
	expect((await go(mid("broken"))) === fragment).toBe(false);
	expect((await go(mid("insert"))) === fragment).toBe(true);
	expect((await go(mid("order"))) === order).toBe(true);
	const sketch = await go(mid("crease"));
	expect((await go(mid("correct"))) === sketch).toBe(false);
	const explain = await go(mid("trace"));
	const full = await go(mid("path"));
	expect(full === explain).toBe(false);
	expect((await go(mid("path") + 1)) === full).toBe(false);
	await go(mid("cheek"));
	await go(mid("think"));
	const last = await go(mid("finish"));
	expect((await go(mid("crease"))) === sketch).toBe(true);
	expect((await go(mid("finish"))) === last).toBe(true);
	const close = await go(894);
	expect(close !== answer).toBe(true);
	expect((await go(899.99)).length).toBeLessThan(close.length);
	await expect(page.locator("#faults")).toBeHidden();
	expect(faults).toEqual([]);
});
