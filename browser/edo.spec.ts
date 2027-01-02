import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import type {} from "../scripts/edo/page";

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

test("an offline walk from the main street through the gate, with a reproducible plan", async ({
	page,
}) => {
	test.setTimeout(120_000);
	const errors: string[] = [];
	page.on("pageerror", (error) => errors.push(error.message));
	page.on("console", (msg) => {
		if (msg.type() === "error" || /GL_INVALID|THREE\./.test(msg.text()))
			errors.push(msg.text());
	});
	page.on("request", (request) => {
		if (/^https?:/.test(request.url())) errors.push(request.url());
	});
	const folder = resolve("verification-reports/edo-town-2026-12-29");
	execFileSync("bun", ["scripts/edo.ts"]);
	await page.goto(pathToFileURL(resolve(folder, "index.html")).href);
	await page
		.waitForFunction(
			() =>
				window.edo ||
				document.querySelector("#wait")?.textContent !==
					"町並みを組み立てています",
			null,
			{ timeout: 20000 },
		)
		.catch((err) => {
			expect(errors).toEqual([]);
			throw err;
		});
	expect(errors).toEqual([]);
	await expect(page.locator("#wait")).toBeHidden();
	const capture = async (id: string) =>
		sharp(await page.screenshot())
			.resize(1280)
			.webp({ quality: 90 })
			.toFile(resolve(folder, id + ".webp"));
	await capture("walk");
	const names = ["street", "shop", "gate", "well", "row", "reverse", "above"];
	await expect(page.locator("nav button")).toHaveCount(names.length);
	await page.keyboard.press("h");
	const metrics = [];
	for (const [i, name] of names.entries()) {
		const stats = await page.evaluate((i) => {
			window.edo!.look(i);
			return window.edo!.draw();
		}, i);
		metrics.push({ name, ...stats });
		await capture(name);
	}
	const fps = await page.evaluate(async () => {
		const town = window.edo!;
		town.look(0);
		const frame = () =>
			new Promise<number>((done) =>
				requestAnimationFrame((t) => {
					town.move(0.054, 0);
					town.draw();
					done(t);
				}),
			);
		for (let i = 0; i < 6; i++) await frame();
		const start = await frame();
		for (let i = 1; i < 48; i++) await frame();
		const fps = 48000 / ((await frame()) - start);
		town.look(0);
		return fps;
	});
	await page.keyboard.press("h");
	await page.locator("#open").click();
	await page.locator("#goods").uncheck();
	const plain = await page.evaluate(() => window.edo!.draw());
	writeFileSync(
		resolve(folder, "measure.json"),
		JSON.stringify({ metrics, fps, plain }, null, 2),
	);
	expect(plain.triangles).toBeLessThan(metrics[0]!.triangles);
	await page.locator("#next").click();
	await expect(page.locator("#seed")).toHaveValue("8");
	await page.locator("#values select").last().selectOption("closed");
	await page.locator("#values input").first().press("Home");
	await capture("settings");
	const altered = page.waitForEvent("download");
	await page.locator("#save").click();
	const json = await (await altered).path();
	await page.locator("#reset").click();
	await expect(page.locator("#seed")).toHaveValue("7");
	await page.locator("#file").setInputFiles(json);
	await expect(page.locator("#seed")).toHaveValue("8");
	await expect(page.locator("#values select").last()).toHaveValue("closed");
	await expect(page.locator("#values input").first()).toHaveValue("36");
	await page.locator("#reset").click();
	const saved = page.waitForEvent("download");
	await page.locator("#save").click();
	expect(JSON.parse(readFileSync(await (await saved).path(), "utf-8"))).toEqual(
		JSON.parse(readFileSync(resolve(folder, "street.json"), "utf-8")),
	);
	await page.locator("nav button").nth(2).click();
	const end = await page.evaluate(() => {
		const town = window.edo!;
		for (let i = 0; i < 180; i++) town.move(0.25, 0);
		return town.position()[2];
	});
	expect(end).toBeLessThan(-39);
	expect(end).toBeGreaterThan(-40);
	await page.locator("nav button").nth(5).click();
	const last = await page.evaluate(() => window.edo!.position()[2]!);
	await page.mouse.move(790, 512);
	await page.mouse.wheel(0, -100);
	await page.waitForFunction((z) => window.edo!.position()[2]! > z, last);
	expect(errors).toEqual([]);
});
