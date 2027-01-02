import { infoOf, library, playURL } from "../scripts/play/library";
import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

import { readPart } from "../scripts/film/json/source";
import type { Shots, Timing } from "../scripts/atlantic/parts";

const { beats, chapters, cue, duration, fps } = await readPart<Timing>(
	"works/atlantic/timing.json",
);
const { shots } = await readPart<Shots>("works/atlantic/shots.json");

test.describe.configure({ timeout: 180_000 });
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

const root = join(import.meta.dirname, "..");
const episode = playURL(root, "film", "atlantic");
test.beforeAll(async () => {
	const saved = await infoOf(join(library(root), "film/atlantic.js"));
	execFileSync(
		"bun",
		saved?.sound
			? ["run", "film", "page", "works/atlantic/main.json"]
			: ["scripts/atlantic/page.ts"],
		{ cwd: root },
	);
});

test("the offline episode has all of its sound, and light and silence where the story wants them", async ({
	page,
}) => {
	const issues: string[] = [];
	page.on("download", (d) => issues.push(d.suggestedFilename()));
	page.on("pageerror", (err) => issues.push(err.message));
	page.on("request", (r) => {
		if (/^https?:/.test(r.url())) issues.push(r.url());
	});
	await page.goto(episode);
	const canvas = page.locator("#picture canvas");
	const media = page.locator("audio");
	const seek = page.locator("#second");
	const checkTime = async (t: number) => {
		await expect
			.poll(async () => Number(await seek.inputValue()))
			.toBeCloseTo(t, 1);
		await expect
			.poll(async () =>
				Math.abs(
					(await media.evaluate((it) => (it as HTMLAudioElement).currentTime)) -
						t,
				),
			)
			.toBeLessThan(1 / fps);
	};
	await expect(page.locator("#start")).toBeEnabled({ timeout: 60_000 });
	await expect(media).toHaveJSProperty("paused", true);
	await expect(media).toHaveJSProperty("muted", false);
	await expect(page.locator("#events h3")).toHaveCount(chapters.length);
	await expect(page.locator("#events [data-event]")).toHaveCount(
		beats.filter(({ text }) => text).length,
	);
	const decoded = await media.evaluate(
		async (el, { start, stop, listen, reply }) => {
			const audio = el as HTMLAudioElement;
			if (!audio.src.startsWith("data:audio/mpeg;base64,"))
				throw new Error("録音を内蔵してください");
			const data = await (await fetch(audio.src)).arrayBuffer();
			const sound = await new OfflineAudioContext(2, 1, 48000).decodeAudioData(
				data,
			);
			const peak = (a: number, b: number) => {
				let high = 0;
				for (let ch = 0; ch < 2; ch++) {
					const channel = sound.getChannelData(ch);
					for (let i = Math.round(a * 48000); i < Math.round(b * 48000); i++)
						high = Math.max(high, Math.abs(channel[i]!));
				}
				return high;
			};
			return {
				seconds: sound.duration,
				peak: peak(0, sound.duration),
				start: peak(0, start),
				silence: peak(stop + 0.1, sound.duration),
				light: peak(listen + 0.1, reply - 0.1),
			};
		},
		{
			start: cue("part").start,
			stop: cue("credit").start,
			listen: cue("listen").start,
			reply: cue("words").start,
		},
	);
	expect(Math.abs(decoded.seconds - duration)).toBeLessThan(1 / fps);
	expect(decoded.peak).toBeGreaterThan(0.1);
	expect(decoded.peak).toBeLessThan(1);
	expect(decoded.start).toBeGreaterThan(0.01);
	expect(decoded.silence).toBeLessThan(0.00001);
	expect(decoded.light).toBeLessThan(0.001);
	const order = cue("order").start,
		glint = cue("glint").start;
	const pixels = () =>
		canvas.evaluate((it) => (it as HTMLCanvasElement).toDataURL("image/webp"));
	const set = async (t: number) => {
		await seek.fill(t.toFixed(2));
		await checkTime(t);
		// スライダーと音声は先に動く。画がその時刻に描き終わるまで待つ。
		await expect(page.locator("#clock")).toHaveText(
			`${Number(t.toFixed(2)).toFixed(1)} / ${duration.toFixed(1)} 秒`,
		);
		return pixels();
	};
	const same = async (t: number, image: string) => {
		const again = await set(t);
		expect(again === image).toBe(true);
	};
	const first = await set(order);
	const center = await set(glint);
	const moved = await set(glint + 1);
	expect(moved !== first && moved !== center).toBe(true);
	await same(order, first);
	const middle = (name: string) => {
		const s = shots.find((s) => s.angle === name)!;
		return Math.round(50 * (s.start + s.end)) / 100;
	};
	const boots = await set(middle("boots"));
	const finger = await set(middle("finger"));
	const eyes = await set(middle("eyes"));
	expect(new Set([first, boots, finger, eyes]).size).toBe(4);
	await same(middle("boots"), boots);
	await same(middle("finger"), finger);
	const play = page.locator("#start");
	await page.locator("#before").click();
	await checkTime(cue("call").start);
	await play.click();
	await expect(play).toHaveText("止める");
	await expect
		.poll(async () => Number(await seek.inputValue()))
		.toBeGreaterThan(cue("call").start + 0.25);
	await play.click();
	await expect(media).toHaveJSProperty("paused", true);
	await page.locator("#heard button").click();
	await expect(media).toHaveJSProperty("muted", true);
	await seek.fill((duration - 1).toFixed(2));
	await play.click();
	await expect(play).toHaveText("最初から");
	await expect(media).toHaveJSProperty("ended", true);
	await play.click();
	await expect(play).toHaveText("止める");
	await play.click();
	expect(issues).toEqual([]);
});

test("the beach, the seabed, the ship and both telegraph rooms survive a seek in the offline player", async ({
	page,
}) => {
	const problems: string[] = [];
	page.on("pageerror", (error) => problems.push(error.message));
	page.on("console", (m) => {
		if (m.type() === "error") problems.push(m.text());
	});
	await page.goto(episode);
	await expect(page.locator("#start")).toBeEnabled({ timeout: 60_000 });
	const picture = async (t: number) => {
		await page.locator("#second").fill(t.toFixed(2));
		await expect(page.locator("#clock")).toHaveText(
			`${t.toFixed(1)} / ${duration.toFixed(1)} 秒`,
		);
		return page
			.locator("#picture canvas")
			.evaluate((el) => (el as HTMLCanvasElement).toDataURL("image/webp"));
	};
	const coast = cue("dial").start + 1;
	const sea = cue("eastern").start + 1;
	const beach = await picture(coast);
	const ship = await picture(sea);
	const floor = cue("across").end - 0.5;
	const sand = await picture(floor);
	const cabin = shots.find((s) => s.angle === "cabin")!.start + 1;
	const station = cue("wire").start + 1;
	const onBoard = await picture(cabin);
	const onLand = await picture(station);
	expect(new Set([beach, ship, sand]).size).toBe(3);
	expect(new Set([beach, ship, sand, onBoard, onLand]).size).toBe(5);
	expect((await picture(coast)) === beach).toBe(true);
	expect((await picture(sea)) === ship).toBe(true);
	expect((await picture(floor)) === sand).toBe(true);
	expect((await picture(cabin)) === onBoard).toBe(true);
	expect((await picture(station)) === onLand).toBe(true);
	const trace = cue("pause");
	const wire = () =>
		page.locator("#picture canvas").evaluate((el) => {
			const canvas = el as HTMLCanvasElement;
			const c = canvas.getContext("2d")!;
			// アイルランドに近い同じ経度で、七月の線と拾った線を見分ける。
			return [394, 714].map((y) => {
				const [red, , blue] = c.getImageData(
					Math.floor((canvas.width * 1450) / 1920),
					Math.floor((canvas.height * y) / 1080),
					1,
					1,
				).data;
				return blue! - red!;
			});
		});
	await picture(cue("new").start + 1.5);
	const july = await wire();
	const map = await picture(trace.start + 0.25);
	const both = await wire();
	expect(both[0]!).toBeGreaterThan(40);
	expect(both[0]).toBe(july[0]);
	expect(both[1]!).toBeLessThan(-40);
	expect((await picture(trace.end - 0.25)) === map).toBe(true);
	const returning = cue("back").start + 4.5;
	const atlantic = await picture(returning);
	expect(atlantic === map).toBe(false);
	expect((await picture(cue("ashore").end - 0.5)) === atlantic).toBe(false);
	expect((await picture(returning)) === atlantic).toBe(true);
	for (const view of [
		"channel",
		"clock",
		"both",
		"right",
		"answer",
		"network",
		"baggage",
	] as const) {
		const { start, end } = cue(view);
		const middle = Math.round(50 * (start + end)) / 100;
		const frame = await picture(middle);
		expect((await picture(coast)) === frame).toBe(false);
		expect((await picture(middle)) === frame).toBe(true);
	}
	expect(problems).toEqual([]);
});
