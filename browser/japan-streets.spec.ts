import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";

test.use({
	viewport: { width: 1920, height: 1080 },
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

test("Edo: cross a boundary, restore a walk and frame the same well from a stage address", async ({
	page,
}) => {
	test.setTimeout(150000);
	const folder = resolve("verification-reports/japan-walks-2026-12-29");
	execFileSync("bun", ["scripts/japan-streets.ts"]);
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("console", (msg) => {
		if (msg.type() === "error" || /GL_INVALID|THREE\./.test(msg.text()))
			errors.push(msg.text());
	});
	page.on("request", (req) => {
		if (/^https?:/.test(req.url())) errors.push(req.url());
	});
	await page.goto(pathToFileURL(resolve(folder, "index.html")).href);
	const get = (id: string) => page.locator("#" + id);
	const press = async (id: string) => get(id).click();
	const save = async (id: string) => {
		const event = page.waitForEvent("download");
		await press(id);
		return (await event).path();
	};
	const images: Buffer[] = [];
	// The cursor remains over the load button. Compare the scene independently
	// of hover state and of how many alternatives the search panel lists.
	async function difference(before: Buffer, after: Buffer) {
		const scene = (b: Buffer) =>
			sharp(b)
				.extract({ left: 60, top: 155, width: 1470, height: 750 })
				.removeAlpha()
				.raw()
				.toBuffer();
		const a = await scene(before),
			b = await scene(after);
		let total = 0;
		for (let i = 0; i < a.length; i++) total += Math.abs(a[i]! - b[i]!);
		return total / a.length;
	}
	async function picture() {
		const shot = await page.screenshot();
		images.push(await sharp(shot).resize(800).webp({ quality: 91 }).toBuffer());
		return shot;
	}
	await expect(get("wait")).toBeHidden({ timeout: 50000 });
	expect(errors).toEqual([]);
	const entry = await picture();
	await press("open");
	const start = await save("save");
	const first = JSON.parse(readFileSync(start, "utf8"));
	expect(first.version).toBe("edo-walk-2");
	const west = {
		...first.walk,
		x: -29.85,
		z: 0,
		yaw: Math.PI,
		direction: -1,
	};
	const place = async (walk: object, version = first.version) =>
		get("file").setInputFiles({
			name: "walk.json",
			mimeType: "application/json",
			buffer: Buffer.from(JSON.stringify({ version, walk })),
		});
	await place(west);
	await press("auto");
	await expect(get("place")).toContainText("地区 -1");
	const fps = await page.evaluate(async () => {
		const tick = () =>
			new Promise<number>((resolve) => requestAnimationFrame(resolve));
		for (let i = 0; i < 32; i++) await tick();
		const t = await tick();
		for (let i = 0; i < 47; i++) await tick();
		return 48000 / ((await tick()) - t);
	});
	await press("auto");
	await picture();
	await press("open");
	await get("file").setInputFiles(start);
	await expect(get("place")).toContainText("地区 0");
	const streetDifference = await difference(entry, await page.screenshot());
	await press("open");
	expect(readFileSync(await save("save"), "utf8")).toBe(
		readFileSync(start, "utf8"),
	);
	await page.keyboard.press("Escape");
	await press("finder");
	await get("use").selectOption("well");
	await expect(page.locator("#results button")).toHaveCount(3);
	await get("people").selectOption("3");
	await expect(get("choice")).toBeHidden();
	await get("people").selectOption("2");
	await page.locator('[data-shot="medium"]').click();
	const original = await picture();
	const file = await save("export");
	const stored = JSON.parse(readFileSync(file, "utf8"));
	expect(stored.setting.use).toBe("well");
	expect(stored.plan.reach).toHaveLength(1);
	await press("from");
	await expect(get("place")).toContainText("裏路地");
	await press("open");
	await get("block").fill("9007199254740993");
	await press("apply");
	await expect(get("place")).toContainText("9007199254740993");
	await press("open");
	await get("file").setInputFiles(file);
	await expect(get("place")).toContainText("井戸端");
	await expect(page.locator('[data-shot="medium"]')).toHaveAttribute(
		"aria-pressed",
		"true",
	);
	const wellDifference = await difference(original, await page.screenshot());
	expect(JSON.parse(readFileSync(await save("export"), "utf8"))).toEqual(
		stored,
	);
	writeFileSync(
		resolve(folder, "walk.json"),
		JSON.stringify({ fps, streetDifference, wellDifference }),
	);
	await page.locator('[data-shot="above"]').click();
	await picture();
	await get("use").selectOption("shop");
	await picture();
	await get("use").selectOption("gate");
	await picture();
	await sharp({
		create: { width: 1600, height: 1350, channels: 3, background: "#1d2424" },
	})
		.composite(
			images.map((input, i) => ({
				input,
				left: (i % 2) * 800,
				top: Math.floor(i / 2) * 450,
			})),
		)
		.webp({ quality: 92 })
		.toFile(resolve(folder, "walk.webp"));
	await press("from");
	await press("open");
	await place({ ...west, block: "-01" });
	await expect(get("issue")).toBeVisible();
	await place(west, "edo-walk-1");
	await expect(get("place")).toContainText("表通り・西へ");
	await expect(get("sight")).toBeHidden();
	await press("open");
	expect(JSON.parse(readFileSync(await save("save"), "utf8")).version).toBe(
		"edo-walk-1",
	);
	expect(errors).toEqual([]);
	expect(streetDifference).toBeLessThan(0.1);
	expect(wellDifference).toBeLessThan(0.1);
});

test("Edo: find landmarks in either direction and see all eight trades", async ({
	page,
}) => {
	test.setTimeout(120000);
	const folder = resolve("verification-reports/japan-walks-2026-12-29");
	execFileSync("bun", ["scripts/japan-streets.ts"]);
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	await page.goto(pathToFileURL(resolve(folder, "index.html")).href);
	const get = (id: string) => page.locator("#" + id);
	await expect(get("wait")).toBeHidden({ timeout: 50000 });
	const images: Buffer[] = [];
	async function picture() {
		await page.keyboard.press("h");
		const shot = await page.screenshot();
		await page.keyboard.press("h");
		images.push(await sharp(shot).resize(640).webp({ quality: 94 }).toBuffer());
	}
	await get("sight").click();
	await expect(get("place")).toContainText("火の見櫓");
	await get("marks").uncheck();
	await page.locator('[data-shot="wide"]').click();
	await picture();
	await get("further").click();
	await expect(get("place")).toContainText("白壁の土蔵");
	await picture();
	await page.keyboard.press("Escape");
	await get("reverse").click();
	await get("sight").click();
	await get("further").click();
	await expect(get("place")).toContainText("稲荷の鳥居");
	await picture();
	const address = page.waitForEvent("download");
	await get("export").click();
	const shrine = await (await address).path();
	await page.keyboard.press("Escape");
	await get("finder").click();
	await get("use").selectOption("shop");
	const names = new Set<string>();
	for (let i = 0; i < 3; i++) {
		if (i) await get("more").click();
		for (const button of await page.locator("#results button").all()) {
			const name = (await button.innerText()).split("の店先")[0]!;
			if (names.has(name)) continue;
			names.add(name);
			await button.click();
			await picture();
		}
	}
	expect(names).toEqual(
		new Set([
			"紙問屋",
			"呉服店",
			"八百屋",
			"米屋",
			"蕎麦屋",
			"酒屋",
			"瀬戸物屋",
			"傘屋",
		]),
	);
	await page.keyboard.press("Escape");
	await get("home").click();
	await picture();
	await get("open").click();
	await get("file").setInputFiles(shrine);
	await expect(get("place")).toContainText("稲荷の鳥居");
	await get("from").click();
	await expect(get("place")).toContainText("地区 -1");
	await expect(get("sight")).toContainText("稲荷の鳥居");
	expect(errors).toEqual([]);
	await sharp({
		create: { width: 1920, height: 1440, channels: 3, background: "#1d2424" },
	})
		.composite(
			images.map((input, i) => ({
				input,
				left: (i % 3) * 640,
				top: Math.floor(i / 3) * 360,
			})),
		)
		.webp({ quality: 94 })
		.toFile(resolve(folder, "shops.webp"));
});
