import { playURL } from "../scripts/play/library";
import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

import { readPart } from "../scripts/film/json/source";
import type { Timing } from "../scripts/helium/parts";

const { beats, chapters, fps, line, total } = await readPart<Timing>(
	"works/helium/timing.json",
);

test.use({ launchOptions: { args: ["--mute-audio"] } });
test("the offline episode joins the two lines at the very frame at which they are said to be one", async ({
	page,
}) => {
	// 人体の組み立てと、二人の顔を含む複数時刻の初回描画を含む。各操作の待ち時間は通常のまま。
	test.setTimeout(90_000);
	const root = join(import.meta.dirname, "..");
	execFileSync("bun", ["run", "film", "page", "works/helium/main.json"], {
		cwd: root,
	});
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("request", (req) => {
		if (/^https?:/.test(req.url())) errors.push(req.url());
	});
	await page.context().setOffline(true);
	await page.goto(playURL(root, "film", "helium"));
	await expect(page.locator("#start")).toBeEnabled();
	expect(
		Math.abs(
			(await page
				.locator("audio")
				.evaluate((a: HTMLAudioElement) => a.duration)) -
				total / fps,
		),
	).toBeLessThan(1 / fps);
	await expect(page.locator("#events h3")).toHaveCount(chapters.length);
	await expect(page.locator("#events [data-event]")).toHaveCount(
		beats.filter(({ text }) => text).length,
	);
	for (const [name, count] of [
		["ロッキャーの報告（抄訳）", 6],
		["ラムゼーの回想（抄訳）", 6],
		["ラムゼーの手紙（抄訳）", 6],
		["ラムゼーの報告（抄訳）", 1],
		["クルックスの報告（抄訳）", 6],
	] as const) {
		await expect(
			page.locator("#events [data-event]").filter({ hasText: name + "「" }),
		).toHaveCount(count);
	}
	const seek = page.locator("#second");
	/** Goes to a frame, to the middle of it: the time is told in hundredths. */
	const to = async (frame: number) => {
		const second = ((frame + 0.5) / fps).toFixed(2);
		await seek.fill(second);
		await expect(page.locator("#clock")).toHaveText(
			`${Number(second).toFixed(1)} / ${(total / fps).toFixed(1)} 秒`,
		);
	};
	const pixel = (x: number, y: number) =>
		page
			.locator("#picture canvas")
			.evaluate(
				(el, [x, y]: [number, number]) =>
					Array.from(
						(el as HTMLCanvasElement).getContext("2d")!.getImageData(x, y, 1, 1)
							.data,
					),
				[x, y] as [number, number],
			);
	// 別の人物を挟んでも、同じ時刻に同じ表情・口・目線が戻るか。
	const sample = () =>
		page.locator("#picture canvas").evaluate((el) => {
			const reduced = document.createElement("canvas");
			reduced.width = 160;
			reduced.height = 90;
			const pen = reduced.getContext("2d")!;
			pen.drawImage(el as HTMLCanvasElement, 0, 0, 160, 90);
			return Array.from(pen.getImageData(28, 10, 85, 52).data);
		});
	await to(line("retry").start + 37);
	const mina = await sample();
	await to(line("fetch").start + 23);
	const ritsu = await sample();
	expect(
		mina.filter((v, i) => Math.abs(v - ritsu[i]!) > 25).length,
	).toBeGreaterThan(1000);
	await to(line("retry").start + 37);
	expect(await sample()).toEqual(mina);
	const sound = page.locator("audio");
	const start = page.locator("#start");
	const mute = page.locator("#heard button");
	await mute.click();
	await expect(sound).toHaveJSProperty("muted", true);
	await expect(sound).toHaveJSProperty("paused", true);
	const reply = page
		.locator("#events [data-event]")
		.filter({ hasText: "リツ「ところが、太陽が先なんだ。" });
	await reply.click();
	await expect(reply).toHaveAttribute("aria-current", "true");
	await expect(start).toHaveText("止める");
	await expect
		.poll(() => sound.evaluate((a: HTMLAudioElement) => a.currentTime))
		.toBeGreaterThan(line("fetch").start / fps);
	await start.click();
	await expect(sound).toHaveJSProperty("paused", true);
	await expect(start).toHaveText("再生");
	await mute.click();
	await expect(sound).toHaveJSProperty("muted", false);
	// ラムゼーの手紙。アルゴンの赤線は上下にあり、黄線だけがあとから上段に加わる。
	await to(line("third").start + 10);
	await expect
		.poll(async () => (await pixel(1769, 640))[0])
		.toBeGreaterThan(210);
	expect((await pixel(1769, 328))[0]).toBeGreaterThan(210);
	expect((await pixel(1293, 328))[0]).toBeLessThan(100);
	await to(
		line("third").start +
			Math.floor((line("third").end - line("third").start) * 0.68),
	);
	await expect
		.poll(async () => (await pixel(1293, 328))[0])
		.toBeGreaterThan(210);
	expect((await pixel(1293, 640))[0]).toBeLessThan(100);
	// クルックスの拡大。石の黄線は一本で、まだナトリウムの線は入らない。
	await to(line("single").end - 2);
	await expect
		.poll(async () => (await pixel(769, 454))[0])
		.toBeGreaterThan(210);
	for (const x of [1291, 1508])
		expect((await pixel(x, 454))[0]).toBeLessThan(100);
	// 板をどける前には右の二本しかない。無言の二秒は最初のコマから三本。
	await to(
		line("bet").start +
			Math.floor((line("bet").end - line("bet").start) * 0.79),
	);
	await expect
		.poll(async () => (await pixel(1291, 640))[0])
		.toBeGreaterThan(210);
	expect((await pixel(769, 640))[0]).toBeLessThan(100);
	await to(line("show").start);
	for (const x of [769, 1291, 1508])
		await expect
			.poll(async () => (await pixel(x, 640))[0])
			.toBeGreaterThan(210);
	expect((await pixel(769, 328))[0]).toBeLessThan(100);
	const three = await sample();
	await to(line("show").end - 1);
	expect(await sample()).toEqual(three);
	// 太陽の位置の印とナトリウムの二本を写した紙。同じ三つの印がそのまま戻る。
	for (const frame of [line("interval").end - 1, line("return").end - 1]) {
		await to(frame);
		await expect
			.poll(async () => (await pixel(922, 787))[0])
			.toBeGreaterThan(160);
		for (const x of [769, 1291, 1508])
			expect((await pixel(x, 787))[0]).toBeLessThan(100);
	}
	// The vertical join crosses the gap between the two tracks.
	await to(line("hit").start);
	for (const y of [330, 450, 640])
		await expect
			.poll(async () => (await pixel(769, y))[0])
			.toBeGreaterThan(210);
	const under = await pixel(810, 1018);
	const outside = await pixel(80, 1018);
	const margin = await pixel(960, 1060);
	await to(line("join").start);
	await expect.poll(async () => (await pixel(769, 450))[0]).toBeLessThan(100);
	// 無言から一行字幕になると、文字のすぐ裏だけが暗くなる。
	expect((await pixel(810, 1018))[2]).toBeGreaterThan(under[2]!);
	expect(await pixel(80, 1018)).toEqual(outside);
	expect(await pixel(960, 1060)).toEqual(margin);
	await to(line("hit").start);
	await expect
		.poll(async () => (await pixel(769, 450))[0])
		.toBeGreaterThan(210);
	// しおりは黄線を二段とも隠す。青と緑を結んだあとで三本目を見せる。
	await to(line("pattern").end - 1);
	for (const y of [328, 640])
		await expect
			.poll(async () => (await pixel(1269, y))[0])
			.toBeGreaterThan(160);
	for (const x of [680, 918])
		expect((await pixel(x, 450))[1]).toBeLessThan(100);
	await to(line("blue").end - 1);
	for (const x of [680, 918, 1293])
		await expect
			.poll(async () => (await pixel(x, 450))[1])
			.toBeGreaterThan(125);
	expect((await pixel(1269, 640))[0]).toBeLessThan(120);
	await to(total - 1);
	await expect.poll(() => pixel(960, 540)).toEqual([0, 0, 0, 255]);
	await expect(page.getByRole("button", { name: "動画出力" })).toBeVisible();
	expect(errors).toEqual([]);
});
