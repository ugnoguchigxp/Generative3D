import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import { bindFiles, freePages } from "../scripts/explain/build";

const folder = join(
	process.cwd(),
	"verification-reports/explain-episode-templates-2026-12-31",
);
test.use({
	launchOptions: { args: ["--mute-audio", "--enable-unsafe-swiftshader"] },
	viewport: { width: 1440, height: 925 },
	serviceWorkers: "block",
});
const rooms = [
	["syracuse-hall", "シラクサの王の間", "天びんに寄る"],
	["chess-hall", "チェス大会の広間", "対局席に寄る"],
	["london-lecture-hall", "ロンドンの講堂", "階段席に寄る"],
	["athens-palaestra", "アテナイの稽古場", "柱廊に寄る"],
	["vienna-maternity-ward", "19世紀の産院の病棟", "寝台に寄る"],
	["strasbourg-motor-workshop", "ストラスブールの電動機工房", "モーターに寄る"],
] as const;
test("無人の室内を切り替え、全景、対象への寄り、横からの画、取り消しを同じ画面で操作する", async ({
	page,
}) => {
	test.setTimeout(150000);
	mkdirSync(folder, { recursive: true });
	const build = JSON.parse(
		execFileSync(
			"bun",
			[
				"-e",
				'import {modules,standalone} from "./scripts/explain/build";await standalone();console.log(JSON.stringify(await modules()))',
			],
			{ encoding: "utf8", maxBuffer: 8 * 1024 * 1024 },
		),
	);
	const errors: string[] = [],
		assets: string[] = [],
		remote: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("request", (r) => {
		if (/\.(?:glb|gz|mp3|ogg|wav|m4a|webm|json)(?:\?|$)/.test(r.url()))
			assets.push(new URL(r.url()).pathname);
		if (/^https?:/.test(r.url())) remote.push(r.url());
	});
	const action = (label: string) =>
		page.locator("#actions").getByText(label, { exact: true });
	const capture = async (name: string) => {
		await expect(page.locator("#status3d")).toBeHidden();
		await sharp(await page.screenshot())
			.resize(1240)
			.webp({ quality: 87 })
			.toFile(join(folder, name + ".webp"));
	};
	const choose = async (title: string) => {
		await action("シーンを開く").click();
		await page
			.locator("dialog[open]")
			.getByText(title, { exact: true })
			.click();
	};
	await page.goto(await bindFiles(page, false, build));
	expect(assets).toEqual([]);
	await page.click("#tools");
	for (const [key, title, close] of rooms) {
		if (key === "syracuse-hall")
			await page.locator('#sets [data-template="' + key + '@1"]').click();
		else await choose(title);
		await expect(page.locator("#sceneTitle")).toHaveText(title);
		const canvas = page.locator("#space");
		await expect(canvas).toBeVisible();
		await expect(page.locator("#motion")).toBeHidden();
		const frames = new Set<string>();
		for (const [view, label] of [
			["wide", "全景"],
			["close", close],
			["side", "横から"],
		] as const) {
			if (view !== "wide") await action(label).click();
			await expect(action(label)).toHaveAttribute("aria-pressed", "true");
			await capture(key + "-" + view);
			const data = await canvas.screenshot();
			const { channels } = await sharp(data).stats();
			expect(channels[0]!.stdev).toBeGreaterThan(10);
			frames.add(data.toString("base64"));
		}
		expect(frames.size).toBe(3);
		await page.locator("#back").click();
		await expect(action(close)).toHaveAttribute("aria-pressed", "true");
		await action("全景").click();
		await expect(action("全景")).toHaveAttribute("aria-pressed", "true");
	}
	await choose(rooms[0][1]);
	await expect(page.locator("#sceneTitle")).toHaveText(rooms[0][1]);
	await expect(page.locator("#status3d")).toBeHidden();
	expect(assets).toEqual([
		"/models/wreathscale.glb",
		"/models/chessrows.glb",
		"/models/tierseats-nobody.glb",
		"/models/stoa.glb",
		"/models/wardrows.glb",
		"/models/fieldmotor-small.glb",
	]);
	await page.unrouteAll();
	remote.length = 0;
	await page.goto(pathToFileURL(join(freePages, "artifact.html")).href);
	await page.click("#tools");
	await expect(page.locator("#sets")).toBeVisible();
	await capture("ui");
	await page.locator('#sets [data-template="syracuse-hall@1"]').click();
	await expect(action(rooms[0][2])).toBeVisible();
	await choose(rooms[1][1]);
	await action(rooms[1][2]).click();
	await expect(action(rooms[1][2])).toHaveAttribute("aria-pressed", "true");
	await expect(page.locator("#status3d")).toBeHidden();
	for (const [key, title, close] of rooms) {
		execFileSync("bun", ["scripts/explain.ts", "--scene=" + key + "@1"]);
		await page.goto(pathToFileURL(join(folder, key + ".html")).href);
		await expect(page.locator("#sceneTitle")).toHaveText(title);
		await expect(page.locator("#space")).toBeVisible();
		await expect(
			page.locator('script[type="application/octet-stream"]'),
		).toHaveCount(1);
		await expect(page.locator("#court-people")).toHaveCount(0);
		await action(close).click();
		await expect(action(close)).toHaveAttribute("aria-pressed", "true");
		await expect(page.locator("#status3d")).toBeHidden();
	}
	expect(remote).toEqual([]);
	expect(errors).toEqual([]);
});
