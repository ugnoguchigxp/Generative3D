import { playURL } from "../scripts/play/library";
import { test, expect } from "@playwright/test";

import { execFileSync } from "node:child_process";
import { join } from "node:path";

import { readPart } from "../scripts/film/json/source";
import type { Timing } from "../scripts/quantum-cat/parts";

const {
	beats,
	chapters,
	duration,
	startOf: t,
} = await readPart<Timing>("works/quantum-cat/timing.json");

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
test("the offline episode plays and restores the same shot after a cutaway", async ({
	page,
}) => {
	test.setTimeout(570000);
	const root = join(import.meta.dirname, "..");
	const { sound: mixed } = JSON.parse(
		execFileSync(
			"bun",
			["run", "film", "page", "works/quantum-cat/main.json", "--json"],
			{
				cwd: root,
				encoding: "utf8",
			},
		),
	);
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("request", (r) => {
		if (/^https?:/.test(r.url())) errors.push(r.url());
	});
	await page.context().setOffline(true);
	// The film and soundtrack are embedded. Wait for the player and media to be ready below.
	await page.goto(playURL(root, "film", "quantum-cat"), {
		waitUntil: "commit",
		timeout: 120000,
	});
	const play = page.locator("#start"),
		seek = page.locator("#second");
	await expect(play).toBeEnabled({ timeout: 300000 });
	const audio = page.locator("audio");
	await expect(audio).toHaveCount(mixed ? 1 : 0);
	if (mixed) {
		await expect
			.poll(
				async () => {
					const length = await audio.evaluate(
						(a: HTMLAudioElement) => a.duration,
					);
					return Math.abs(length - duration);
				},
				{ timeout: 60000 },
			)
			.toBeLessThan(0.2);
		await seek.fill(String(t.first));
	}
	await expect(page.locator("#events h3")).toHaveCount(chapters.length);
	await expect(page.locator("#events [data-event]")).toHaveCount(
		beats.filter((b) => b.text).length,
	);
	await play.click();
	await expect
		.poll(async () => Number(await seek.inputValue()), { timeout: 30000 })
		.toBeGreaterThan((mixed ? t.first : 0) + 0.35);
	await play.click();
	const sample = async (when: number) => {
		const second = Math.round(when * 100) / 100;
		await seek.fill(String(second));
		await expect(page.locator("#clock")).toHaveText(
			second.toFixed(1) + " / " + duration.toFixed(1) + " 秒",
			{ timeout: 20000 },
		);
		if (mixed)
			expect(
				await audio.evaluate((a: HTMLAudioElement) => a.currentTime),
			).toBeCloseTo(second, 2);
		return page.locator("#picture canvas").evaluate((el) => {
			const copy = document.createElement("canvas");
			copy.width = 128;
			copy.height = 72;
			copy.getContext("2d")!.drawImage(el as HTMLCanvasElement, 0, 0, 128, 72);
			return copy.toDataURL("image/webp");
		});
	};
	const a = await sample(t.pitch + 1),
		b = await sample(t.miss + 1);
	expect(a === b).toBe(false);
	const letter = await sample(t.august + 5);
	const reply = await sample(t.reply + 4);
	expect(letter === reply).toBe(false);
	await sample(t.paperCat + 1);
	await sample(t.real + 1);
	// Coming from the wide shot of the same letter must also repaint its inset.
	await sample(t.august + 1);
	expect((await sample(t.august + 5)) === letter).toBe(true);
	await sample(t.reply + 1);
	expect((await sample(t.reply + 4)) === reply).toBe(true);
	expect((await sample(t.miss + 1)) === b).toBe(true);
	expect((await sample(t.pitch + 1)) === a).toBe(true);
	await sample(t.safe + 1);
	const old = await sample(t.flip + 0.3);
	const blank = await sample(t.flip + 2.5);
	expect(old === blank).toBe(false);
	const halfway = await sample(t.write + 2.4);
	expect(halfway === (await sample(t.write + 3.75))).toBe(false);
	const written = await sample(t.answer + 1);
	await sample(t.welcome + 1);
	expect((await sample(t.write + 2.4)) === halfway).toBe(true);
	expect((await sample(t.flip + 0.3)) === old).toBe(true);
	expect((await sample(t.answer + 1)) === written).toBe(true);
	await sample(t.credit + 1);
	if (mixed) {
		await sample(t.fade + 0.3);
		await play.click();
		await expect(play).toHaveText("最初から", { timeout: 18000 });
		expect(await audio.evaluate((a: HTMLAudioElement) => a.ended)).toBe(true);
	}
	expect(errors).toEqual([]);
});
