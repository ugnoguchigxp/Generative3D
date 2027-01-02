import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

test.use({ launchOptions: { args: ["--mute-audio"] } });
const root = join(import.meta.dirname, "..");
const folder = join(root, "verification-reports/film/episode-export-test");
const html = join(folder, "player.html");
test.beforeAll(() => {
	mkdirSync(folder, { recursive: true });
	const entry = join(folder, "button.ts");
	writeFileSync(
		entry,
		`import {videoButton} from "../../../scripts/play/export";
import {captureOf} from "../../../scripts/play/capture";
globalThis.episode={videoButton,captureOf};`,
	);
	const js = execFileSync(
		"bun",
		["build", entry, "--target=browser", "--format=iife"],
		{ cwd: root, maxBuffer: 10 * 1024 * 1024 },
	).toString();
	writeFileSync(
		html,
		`<!doctype html><title>出力試験</title><nav></nav><canvas width="320" height="180"></canvas>
 <script>${js.replaceAll(/<\/script/gi, "<\\/script")}
 const canvas=document.querySelector("canvas"),ctx=canvas.getContext("2d");
 const trace={started:0,rendered:0,returned:0};
 episode.videoButton(document.querySelector("nav"),true,()=>{
  trace.started++;
  return {canvas,fps:24,duration:1.25,
   draw(frame){trace.rendered++;ctx.fillStyle=frame>10?"#ddd":"#333";ctx.fillRect(0,0,320,180)},
   sound:async()=>new AudioBuffer({sampleRate:48000,length:60000,numberOfChannels:2}),
   restore(){trace.returned++}
  }
 });
 </script>`,
	);
});
test("only the button requests a silent offline render with both tracks and restores the player", async ({
	page,
}) => {
	await page.goto(pathToFileURL(html).href);
	const start = page.getByRole("button", { name: "動画出力" });
	await expect(start).toBeVisible();
	expect(await page.evaluate("trace")).toEqual({
		started: 0,
		rendered: 0,
		returned: 0,
	});
	await start.click();
	await page.getByRole("button", { name: "書き出す", exact: true }).click();
	const save = page.getByRole("link", { name: "MP4 を保存" });
	await expect(page.getByRole("status")).toHaveText("動画ができました。");
	expect(await page.evaluate("trace")).toEqual({
		started: 1,
		rendered: 30,
		returned: 1,
	});
	await expect(save).toHaveAttribute("download", "出力試験.mp4");
	const tracks = await save.evaluate(async (el) => {
		const response = await fetch((el as HTMLAnchorElement).href);
		const bytes = await response.arrayBuffer();
		const boxes = new TextDecoder("latin1").decode(bytes);
		return [
			response.headers.get("Content-Type"),
			boxes.slice(4, 8),
			boxes.includes("avc1"),
			boxes.includes("mp4a"),
		];
	});
	expect(tracks).toEqual(["video/mp4", "ftyp", true, true]);
	const decoded = await save.evaluate(async (el) => {
		const video = document.createElement("video");
		video.muted = true;
		video.src = (el as HTMLAnchorElement).href;
		await new Promise<void>((resolve, reject) => {
			video.onloadeddata = () => resolve();
			video.onerror = () => reject(new Error("MP4 の復号に失敗しました"));
		});
		const canvas = document.createElement("canvas");
		const c = canvas.getContext("2d")!;
		const levels = [];
		for (const t of [0.1, 1.1]) {
			await new Promise<void>((resolve) => {
				video.onseeked = () => resolve();
				video.currentTime = t;
			});
			c.drawImage(video, 0, 0);
			levels.push(c.getImageData(0, 0, 1, 1).data[0]!);
		}
		return {
			size: [video.videoWidth, video.videoHeight],
			length: video.duration,
			levels,
		};
	});
	expect(decoded.size).toEqual([320, 180]);
	expect(Math.abs(decoded.length - 1.25)).toBeLessThan(1 / 24);
	expect(decoded.levels[0]).toBeLessThan(70);
	expect(decoded.levels[1]).toBeGreaterThan(200);
	await page.getByRole("button", { name: "閉じる" }).click();
	await expect(start).toBeEnabled();
});

test("canceling stops the job without offering a partial file", async ({
	page,
}) => {
	await page.goto(pathToFileURL(html).href);
	const start = page.getByRole("button", { name: "動画出力" });
	await start.evaluate((el) => {
		(el as HTMLButtonElement).click();
		document.querySelector<HTMLButtonElement>("dialog div button")!.click();
		document.querySelector<HTMLButtonElement>("dialog button")!.click();
	});
	await expect(start).toBeEnabled();
	await expect(page.locator("dialog, a[download]")).toHaveCount(0);
	expect(await page.evaluate("trace")).toEqual({
		started: 1,
		rendered: 0,
		returned: 1,
	});
});

test("picking a YouTube export can be canceled before drawing", async ({
	page,
}) => {
	await page.goto(pathToFileURL(html).href);
	await page.getByRole("button", { name: "動画出力" }).click();
	const burn = page.getByRole("checkbox", { name: "台詞字幕を焼き込む" });
	await expect(burn).toBeChecked();
	await burn.uncheck();
	await expect(page.getByText(/日本語 SRT/)).toBeVisible();
	await page.getByRole("button", { name: "中止" }).click();
	await expect(page.getByRole("dialog")).toHaveCount(0);
	expect(await page.evaluate("trace")).toEqual({
		started: 0,
		rendered: 0,
		returned: 0,
	});
});

test("hiding dialogue in capture keeps the gloss and the closing credit", async ({
	page,
}) => {
	await page.goto(pathToFileURL(html).href);
	const frames = await page.evaluate(`(() => {
		const words = {
			who: "actor", text: "これは台詞です。",
			gloss: { term: "見本", meaning: "図の説明です。" }
		};
		const show = {
			clock: { seconds: () => 2 },
			draw(second) {
				ctx.fillStyle = "#333";
				ctx.fillRect(0, 0, 320, 180);
				return { scene: { words: second < 1 ? words : { text: "終幕の出典", credit: true } } };
			}
		};
		const capture = episode.captureOf(show, canvas, null, [], () => "役者");
		function paint(time, burn) {
			const { rgba, speech } = capture.frame(time, 320, 180, burn);
			const c = capture.canvas.getContext("2d");
			const changed = (x, y, w, h) =>
				c.getImageData(x, y, w, h).data.some((level, i) => i % 4 !== 3 && level !== 51);
			return { gloss: changed(225, 14, 90, 80), lower: changed(35, 140, 250, 40), speech, bytes: atob(rgba).length };
		}
		return [paint(0, true), paint(0, false), paint(1, true), paint(1, false)];
	})()`);
	expect(frames).toEqual([
		{ gloss: true, lower: true, speech: "", bytes: 320 * 180 * 4 },
		{
			gloss: true,
			lower: false,
			speech: "役者：これは台詞です。",
			bytes: 320 * 180 * 4,
		},
		{ gloss: false, lower: true, speech: "", bytes: 320 * 180 * 4 },
		{ gloss: false, lower: true, speech: "", bytes: 320 * 180 * 4 },
	]);
});
