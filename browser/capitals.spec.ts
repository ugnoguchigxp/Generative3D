import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { capital } from "../src/algorithms/grounds/capitals";
import { lanesOf } from "../src/algorithms/grounds/capitals/lanes";

test.use({
	launchOptions: {
		args: [
			"--mute-audio",
			...(process.platform === "darwin"
				? ["--use-gl=angle", "--use-angle=metal"]
				: []),
		],
	},
	viewport: { width: 1280, height: 800 },
});
test("唐宋元明の五都をオフラインで歩く。橋と宮城、夕景、都市をまたぐ復元", async ({
	page,
}) => {
	test.setTimeout(120000);
	execFileSync("bun", ["scripts/capitals.ts"]);
	const errors: string[] = [];
	page.on("console", (m) => {
		if (m.type() === "error") errors.push(m.text());
	});
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("request", (r) => {
		if (/^https?:/.test(r.url())) errors.push(r.url());
	});
	const url = pathToFileURL(
		join(process.cwd(), "verification-reports/capitals-2026-12-29/index.html"),
	).href;
	await page.goto(url + "#dadu");
	const body = page.locator("body");
	await expect(body).toHaveAttribute("data-ready", "yes");
	await expect(body).toHaveAttribute("data-city", "dadu");
	const button = (name: string) =>
		page.getByRole("button", { name, exact: true });
	const shot = async () => {
		await page.evaluate(async () => {
			for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
		});
		const bytes = await page.screenshot({
			clip: { x: 495, y: 32, width: 746, height: 732 },
		});
		expect((await sharp(bytes).stats()).channels[0]!.stdev).toBeGreaterThan(16);
		return bytes;
	};
	let previous = await shot();
	for (const [name, id, view] of [
		["唐 長安", "changan", "東市"],
		["宋 開封", "kaifeng", "汴河"],
		["元 上都", "shangdu", "幕舎"],
		["元 大都", "dadu", "胡同"],
		["明 南京", "nanjing", "甕城"],
	] as const) {
		await button(name).click();
		await expect(body).toHaveAttribute("data-city", id);
		const street = await shot();
		expect(street.equals(previous)).toBe(false);
		await button(view).click();
		expect(street.equals(await shot())).toBe(false);
		await button("南城門").click();
		const gate = await shot();
		expect(street.equals(gate)).toBe(false);
		await button("入城散策").click();
		await expect(button("止まる")).toBeVisible();
		await page.keyboard.down("w");
		await expect(button("入城散策")).toBeVisible();
		await page.keyboard.up("w");
		await button("全景").click();
		previous = await shot();
		expect(previous.equals(gate)).toBe(false);
	}
	await button("商いの街").click();
	await page.keyboard.press("h");
	await expect(page.locator("aside")).toBeHidden();
	const street = await shot();
	await page.keyboard.down("w");
	expect(street.equals(await shot())).toBe(false);
	await page.keyboard.up("w");
	await page.keyboard.press("h");
	await button("夕景").click();
	const dusk = await shot();
	await button("夕景").click();
	expect((await shot()).equals(dusk)).toBe(false);
	await page.locator("summary").click();
	await page.fill("#street", "13");
	await page.fill("#seed", "73");
	await button("組み替え").click();
	const downloaded = page.waitForEvent("download");
	await button("保存").click();
	const buffer = readFileSync(await (await downloaded).path());
	expect(JSON.parse(buffer.toString())).toEqual({
		version: 1,
		values: { city: "nanjing", street: 13 },
		seed: 73,
	});
	await button("唐 長安").click();
	const load = async (bytes: Buffer) =>
		page.locator("#file").setInputFiles({
			name: "plan.json",
			mimeType: "application/json",
			buffer: bytes,
		});
	await load(Buffer.from("{}"));
	await expect(page.locator("output")).toContainText("設定と版");
	await expect(body).toHaveAttribute("data-city", "changan");
	await load(buffer);
	await expect(body).toHaveAttribute("data-city", "nanjing");
	await expect(page.locator("#street")).toHaveValue("13");
	await expect(page.locator("#seed")).toHaveValue("73");
	await expect(page.locator("output")).toBeHidden();
	await button("舞台").click();
	for (const [name, setting] of [
		["唐 長安", "寺の灯籠"],
		["宋 開封", "船着き場"],
		["元 上都", "交易の広場"],
		["元 大都", "荷揚げ場前"],
		["明 南京", "甕城の中"],
	]) {
		await button(name!).click();
		await button(setting!).click();
		const wide = await shot();
		await button("寄り").click();
		expect(wide.equals(await shot())).toBe(false);
		await button("切り返し").click();
		expect(wide.equals(await shot())).toBe(false);
		await button("俯瞰").click();
		const marks = await shot();
		await button("立ち位置").click();
		expect(marks.equals(await shot())).toBe(false);
		await button("立ち位置").click();
	}
	await button("宋 開封").click();
	await button("散歩道").click();
	const jump = async (m: number) => {
		await page.fill("#metres", String(m));
		await button("移動").click();
	};
	await jump(31.6);
	await button("歩き続ける").click();
	await expect
		.poll(async () => Number(await page.inputValue("#metres")))
		.toBeGreaterThan(33);
	await button("止まる").click();
	await page.keyboard.down("s");
	await expect
		.poll(async () => Number(await page.inputValue("#metres")))
		.toBeLessThan(31);
	await page.keyboard.up("s");
	await jump(0);
	await expect(page.locator("#here")).toContainText("運河の橋");
	const original = await shot();
	await button("次の街区").click();
	expect(original.equals(await shot())).toBe(false);
	await button("前の街区").click();
	await expect(page.locator("#metres")).toHaveValue("0");
	await jump(-128);
	await expect(page.locator("#here")).toContainText("城門前");
	await jump(64000000);
	await button("ここを舞台に").click();
	await button("切り返し").click();
	const scene = await shot();
	const saved = page.waitForEvent("download");
	await button("保存").click();
	const data = readFileSync(await (await saved).path());
	expect(JSON.parse(data.toString())).toEqual({
		version: 2,
		seed: 73,
		values: { city: "kaifeng", street: 13 },
		mode: "stage",
		shot: "reverse",
		setting: 64000000,
	});
	await button("城内").click();
	await button("明 南京").click();
	await load(data);
	await expect(button("舞台")).toHaveAttribute("aria-pressed", "true");
	await expect(button("切り返し")).toHaveAttribute("aria-pressed", "true");
	const pixels = async (b: Buffer) => sharp(b).removeAlpha().raw().toBuffer();
	const a = await pixels(scene),
		b = await pixels(await shot());
	const mean = a.reduce((sum, v, i) => sum + Math.abs(v - b[i]!), 0) / a.length;
	expect(mean).toBeLessThan(0.3);
	await button("散歩道").click();
	await expect(page.locator("#metres")).toHaveValue("64000000");
	await page.setViewportSize({ width: 390, height: 844 });
	await button("元 大都").click();
	for (const panel of ["header", "aside"])
		expect(
			await page.locator(panel).evaluate((e) => e.scrollWidth <= e.clientWidth),
		).toBe(true);
	await button("城内").click();
	for (const panel of ["header", "aside"])
		expect(
			await page.locator(panel).evaluate((e) => e.scrollWidth <= e.clientWidth),
		).toBe(true);
	await button("隠す").click();
	await button("視点を選ぶ").click();
	expect(errors).toEqual([]);
});
test("Full HDの5都市で街区をまたいで歩き、門前の舞台を撮る", async ({
	page,
}) => {
	test.setTimeout(120000);
	execFileSync("bun", ["scripts/capitals.ts"]);
	const folder = join(
		process.cwd(),
		"verification-reports/capital-streets-2026-12-29",
	);
	mkdirSync(folder, { recursive: true });
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("console", (m) => {
		if (m.type() === "error") errors.push(m.text());
	});
	await page.setViewportSize({ width: 1920, height: 1080 });
	await page.goto(
		pathToFileURL(join(folder, "../capitals-2026-12-29/index.html")).href,
	);
	await expect(page.locator("body")).toHaveAttribute("data-ready", "yes");
	const pace = [];
	const pictures: Buffer[] = [];
	const picture = async () => {
		await page.keyboard.press("h");
		await expect(page.locator("aside")).toBeHidden();
		pictures.push(
			await sharp(await page.screenshot())
				.resize(640)
				.webp({ quality: 92 })
				.toBuffer(),
		);
		await page.keyboard.press("h");
	};
	for (const city of ["唐 長安", "宋 開封", "元 上都", "元 大都", "明 南京"]) {
		await page.getByRole("button", { name: city, exact: true }).click();
		await page.locator("#stage").click();
		await page.getByRole("button", { name: "南門前" }).click();
		await picture();
		await page.locator("#path").click();
		await picture();
		await page.fill("#metres", "30");
		await page.getByRole("button", { name: "移動" }).click();
		const crossing = await page.evaluate(async () => {
			const tick = () => new Promise<number>((r) => requestAnimationFrame(r));
			const button = document.querySelector<HTMLButtonElement>("#walk")!;
			const field = document.querySelector<HTMLInputElement>("#metres")!;
			button.click();
			for (let j = 0; j < 6; j++) await tick();
			const from = field.valueAsNumber;
			const t = await tick();
			let current = t,
				max = 0,
				frames = 0;
			while (field.valueAsNumber < 33.5 && frames < 600) {
				const next = await tick();
				max = Math.max(max, next - current);
				current = next;
				frames++;
			}
			button.click();
			return {
				from,
				to: field.valueAsNumber,
				frames,
				fps: (frames * 1000) / (current - t),
				max,
			};
		});
		expect(crossing.from).toBeLessThan(32);
		expect(crossing.to).toBeGreaterThan(33);
		pace.push({ city, ...crossing });
	}
	await page.getByRole("button", { name: "元 大都" }).click();
	await page.locator("#stage").click();
	await picture();
	await page.getByRole("button", { name: "水門の岸" }).click();
	await picture();
	await sharp({
		create: { width: 1280, height: 2160, channels: 3, background: "#252827" },
	})
		.composite(
			pictures.map((input, i) => ({
				input,
				left: (i % 2) * 640,
				top: Math.floor(i / 2) * 360,
			})),
		)
		.webp({ quality: 90 })
		.toFile(join(folder, "streets.webp"));
	writeFileSync(join(folder, "pace.json"), JSON.stringify(pace, null, 2));
	expect(errors).toEqual([]);
});

test("分岐で東へ曲がり、保存・舞台を経て路地から大通りへ戻る", async ({
	page,
}) => {
	test.setTimeout(90000);
	execFileSync("bun", ["scripts/capitals.ts"]);
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("console", (m) => {
		if (m.type() === "error") errors.push(m.text());
	});
	const url = pathToFileURL(
		join(process.cwd(), "verification-reports/capitals-2026-12-29/index.html"),
	).href;
	await page.goto(url + "#kaifeng");
	await expect(page.locator("body")).toHaveAttribute("data-ready", "yes");
	const button = (name: string) =>
		page.getByRole("button", { name, exact: true });
	const map = page.locator("#map");
	const here = page.locator("#here");
	const arrow = () => page.locator("#you").getAttribute("transform");
	const course = () => page.locator("#course").getAttribute("d");
	await button("散歩道").click();
	await button("次の分岐へ").click();
	await expect(map).toBeVisible();
	const start = Number(await page.inputValue("#metres"));
	await button("西の路地").click();
	const west = await course();
	await button("大通り").click();
	const main = await course();
	await button("東の路地").click();
	expect(new Set([west, main, await course()]).size).toBe(3);
	await button("歩き続ける").click();
	await expect(here).toContainText("路地裏", { timeout: 25000 });
	await button("止まる").click();
	const position = await arrow();
	const rest = await course();
	await button("西の路地").click();
	expect(await course()).toBe(rest);
	await button("東の路地").click();
	await page.locator("summary").click();
	const saved = page.waitForEvent("download");
	await button("保存").click();
	const bytes = readFileSync(await (await saved).path());
	const data = JSON.parse(bytes.toString());
	expect(data).toMatchObject({
		mode: "path",
		via: "east",
		distance: start + 3,
	});
	expect(data.x).toBeGreaterThan(5.5);
	expect(data.yaw).toBeCloseTo(Math.PI / 2, 1);
	await button("ここを舞台に").click();
	await expect(page.locator("#lead")).toHaveText("路地裏");
	await expect(map).toBeHidden();
	await button("散歩道").click();
	expect(await arrow()).toBe(position);
	await button("次の分岐へ").click();
	await button("大通り").click();
	const load = async (buffer: Buffer) =>
		page.locator("#file").setInputFiles({
			name: "lane.json",
			mimeType: "application/json",
			buffer,
		});
	await load(bytes);
	await expect(here).toContainText("路地裏");
	await expect(button("東の路地")).toHaveAttribute("aria-pressed", "true");
	expect(await arrow()).toBe(position);
	const exit = 64 - lanesOf(capital({ city: "kaifeng" }), 1)!.exit;
	await load(
		Buffer.from(
			JSON.stringify({ ...data, x: 5, distance: exit, yaw: -Math.PI / 2 }),
		),
	);
	await expect(page.locator("#metres")).toHaveValue(String(exit));
	await button("歩き続ける").click();
	await expect
		.poll(async () => Number(await page.inputValue("#metres")), {
			timeout: 20000,
		})
		.toBeGreaterThan(exit + 2);
	await button("止まる").click();
	await expect(here).not.toContainText("路地裏");
	expect(await arrow()).toMatch(/^translate\(0 /);
	expect(errors).toEqual([]);
});
