import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

test.use({ launchOptions: { args: ["--mute-audio", "--use-angle=metal"] } });
const glbPath = "verification-reports/animals/glb/shiba.glb";
const creatorPath = "verification-reports/animals/creator.html";

test("shiba.glb loads with plain GLTFLoader", async ({ page }) => {
	test.skip(!existsSync(glbPath), "Run scripts/animals.ts verify-glb first");

	const pageJs = execFileSync(
		"bun",
		[
			"build",
			join(process.cwd(), "browser/animals-page.ts"),
			"--target=browser",
			"--minify",
		],
		{ encoding: "utf8" },
	);
	const glbBuf = readFileSync(glbPath);

	await page.route("http://127.0.0.1/**", (route) => {
		const path = new URL(route.request().url()).pathname;
		if (path === "/shiba.glb")
			return route.fulfill({ contentType: "model/gltf-binary", body: glbBuf });
		if (path === "/page.js")
			return route.fulfill({ contentType: "text/javascript", body: pageJs });
		return route.fulfill({
			contentType: "text/html",
			body: '<script type="module" src="/page.js"></script>',
		});
	});
	await page.goto("http://127.0.0.1/");
	await page.waitForFunction(() => "loadGlbCheck" in window);

	const info = await page.evaluate(() =>
		(
			window as unknown as {
				loadGlbCheck: (u: string) => Promise<{
					meshCount: number;
					boneCount: number;
					clipNames: string[];
					walkSpeed: number;
				}>;
			}
		).loadGlbCheck("/shiba.glb"),
	);
	expect(info.meshCount).toBeGreaterThanOrEqual(1);
	expect(info.boneCount).toBe(45);
	expect(info.clipNames).toEqual([
		"idle",
		"walk",
		"trot",
		"run",
		"sit",
		"graze",
	]);
	expect(info.walkSpeed).toBeGreaterThan(0);
});

test("creator.html switches pets, poses and coat type, including both retrievers", async ({
	page,
}) => {
	test.skip(!existsSync(creatorPath), "Run scripts/animals.ts creator first");
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));

	const html = readFileSync(creatorPath, "utf8");
	await page.setContent(html, { waitUntil: "domcontentloaded" });
	await expect(page.locator("#hud")).toContainText("柴犬");
	const lie = page.getByRole("button", { name: "lie", exact: true });
	await lie.click();
	await expect(lie).toHaveClass(/active/);
	await page.getByRole("button", { name: "イエネコ", exact: true }).click();
	await expect(page.locator("#hud")).toContainText("イエネコ");
	await page.evaluate(
		() =>
			new Promise<void>((resolve) =>
				requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
			),
	);
	const kind = page.locator("#coat-kind");
	await expect(kind).toHaveValue("smooth");
	await kind.selectOption("long");
	await expect(kind).toHaveValue("long");
	await page
		.getByRole("button", { name: "ゴールデン・レトリーバー", exact: true })
		.click();
	await expect(page.locator("#hud")).toContainText("ゴールデン・レトリーバー");
	await expect(kind).toHaveValue("long");
	const walk = page.getByRole("button", { name: "walk", exact: true });
	await walk.click();
	await expect(walk).toHaveClass(/active/);
	await page.evaluate(
		() =>
			new Promise<void>((resolve) =>
				requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
			),
	);
	const samples = page
		.getByRole("group", { name: "毛色見本" })
		.getByRole("button");
	await expect(samples).toHaveCount(3);
	await page.locator("#dial-eye_size").fill("0.3");
	await samples.nth(1).click();
	await expect(samples.nth(1)).toHaveAttribute("aria-pressed", "true");
	await expect(page.locator("#col-base")).toHaveValue("#dfbd87");
	await expect(page.locator("#col-sub")).toHaveValue("#f2dfbc");
	await expect(page.locator("#dial-eye_size")).toHaveValue("0.3");
	await expect(kind).toHaveValue("long");
	await kind.selectOption("smooth");
	await page.getByRole("button", { name: "レトリバー", exact: true }).click();
	await expect(kind).toHaveValue("long");
	await expect(page.locator("#hud")).toContainText("レトリバー");
	expect(errors).toEqual([]);
});

test("creator previews dog moods, exports ten clips and returns to ordinary poses", async ({
	page,
}) => {
	test.skip(!existsSync(creatorPath), "Run scripts/animals.ts creator first");
	const errors: string[] = [];
	page.on("pageerror", (err) => errors.push(err.message));
	await page.setContent(readFileSync(creatorPath, "utf8"));
	await page
		.getByRole("button", { name: "ゴールデン・レトリーバー", exact: true })
		.click();
	const group = page.getByRole("group", { name: "犬の気分" });
	for (const name of [
		"喜・うきうき",
		"怒・むすっ",
		"哀・しょんぼり",
		"楽・遊ぼう",
	]) {
		const mood = group.getByRole("button", { name });
		await mood.click();
		await expect(mood).toHaveAttribute("aria-pressed", "true");
		await expect(group.getByRole("button", { pressed: true })).toHaveCount(1);
	}
	await page.getByRole("slider", { name: "気分の強さ" }).fill("45");
	await expect(page.locator("#mood-level")).toHaveText("45%");
	const saved = page.waitForEvent("download");
	await page.locator("#btn-moods").click();
	const file = await saved;
	expect(file.suggestedFilename()).toBe("golden-moods.glb");
	const bytes = readFileSync(await file.path());
	const doc = JSON.parse(
		bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString("utf8"),
	);
	expect(doc.animations.map((clip: { name: string }) => clip.name)).toEqual([
		"idle",
		"walk",
		"trot",
		"run",
		"sit",
		"graze",
		"joy",
		"anger",
		"sadness",
		"play",
	]);
	await page.getByRole("button", { name: "walk", exact: true }).click();
	await expect(group.getByRole("button", { pressed: true })).toHaveCount(0);
	await group.getByRole("button", { name: "喜・うきうき" }).click();
	await page.getByRole("button", { name: "イエネコ", exact: true }).click();
	await expect(group).toBeHidden();
	await expect(page.locator("#btn-moods")).toBeHidden();
	await expect(
		page.getByRole("button", { name: "walk", exact: true }),
	).toHaveAttribute("aria-pressed", "true");
	expect(errors).toEqual([]);
});

test("cat portraits keep the chosen face and markings through JSON and export the six base clips", async ({
	page,
}) => {
	test.skip(!existsSync(creatorPath), "Run scripts/animals.ts creator first");
	const errors: string[] = [];
	page.on("pageerror", (err) => errors.push(err.message));
	await page.setContent(readFileSync(creatorPath, "utf8"));
	await page.locator('[data-sp="cat"]').click();
	const breed = page.locator("#cat-breed");
	await expect(breed).toHaveValue("domestic");
	await expect(page.locator("#cat-marking")).toHaveValue("mackerel");
	for (const id of [
		"mix-with",
		"horn-kind",
		"mane",
		"wool",
		"pupil",
		"dial-muzzle_len",
	])
		await expect(page.locator("#" + id)).toBeHidden();
	await page.locator("#btn-rand").click();
	await expect(breed).toHaveValue("domestic");
	await page.locator("#btn-reset").click();
	await expect(page.locator("#cat-nose")).toHaveValue("0");
	await breed.selectOption("americanShorthair");
	await expect(breed).toHaveValue("americanShorthair");
	await expect(page.locator("#cat-marking")).toHaveValue("classic");
	for (const name of ["正面", "斜め", "反対側", "真横", "全身"]) {
		await page.getByRole("button", { name, exact: true }).click();
	}
	await page.locator("#cat-nose").fill("0.42");
	await page.locator("#cat-chin").fill("-0.32");
	await page.locator("#cat-aperture").fill("0.36");
	await page.locator("#cat-leftStripe").fill("-0.19");
	await page.locator("#cat-eyeBalance").fill("0.29");
	await page.locator("#cat-marking").selectOption("tuxedo");
	await expect(page.locator("#cat-blaze")).toHaveValue("0.5");
	await page.locator("#cat-blaze").fill("0.26");
	await page.locator("#cat-seed").fill("31");
	await page.locator("#cat-seed").press("Enter");
	await page.getByRole("button", { name: "すり寄る" }).click();
	await page.locator("#cat-time").fill("1.27");
	await expect(page.locator("#cat-pause")).toHaveText("再開");
	await expect(page.locator("#cat-time")).toHaveValue("1.27");
	const blink = page.getByRole("button", { name: "ゆっくり瞬く" });
	await blink.click();
	await expect(blink).toHaveAttribute("aria-pressed", "true");
	await page.locator("#cat-pause").click();
	await expect(page.locator("#cat-pause")).toHaveText("再開");
	const downloading = page.waitForEvent("download");
	await page.locator("#btn-json").click();
	const saved = readFileSync(await (await downloading).path());
	expect(JSON.parse(saved.toString())).toMatchObject({
		species: "cat",
		seed: 31,
		cat: {
			breed: "americanShorthair",
			nose: 0.42,
			chin: -0.32,
			aperture: 0.36,
			leftStripe: -0.19,
			eyeBalance: 0.29,
			marking: "tuxedo",
			blaze: 0.26,
		},
	});
	await breed.selectOption("maineCoon");
	await expect(page.locator("#coat-kind")).toHaveValue("long");
	await expect(page.locator("#cat-nose")).toHaveValue("0");
	await page.locator("#file-json").setInputFiles({
		name: "cat.json",
		mimeType: "application/json",
		buffer: saved,
	});
	await expect(breed).toHaveValue("americanShorthair");
	await expect(page.locator("#cat-nose")).toHaveValue("0.42");
	await expect(page.locator("#cat-chin")).toHaveValue("-0.32");
	await expect(page.locator("#cat-leftStripe")).toHaveValue("-0.19");
	await expect(page.locator("#cat-eyeBalance")).toHaveValue("0.29");
	await expect(page.locator("#cat-aperture")).toHaveValue("0.36");
	await expect(page.locator("#cat-blaze")).toHaveValue("0.26");
	await expect(page.locator("#cat-marking")).toHaveValue("tuxedo");
	const exporting = page.waitForEvent("download");
	await page.locator("#btn-glb").click();
	const bytes = readFileSync(await (await exporting).path());
	const doc = JSON.parse(
		bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString("utf8"),
	);
	expect(doc.skins[0].joints).toHaveLength(45);
	expect(doc.animations.map((clip: { name: string }) => clip.name)).toEqual([
		"idle",
		"walk",
		"trot",
		"run",
		"sit",
		"graze",
	]);
	await breed.selectOption("");
	await expect(page.locator("#cat-editor")).toBeHidden();
	await expect(page.locator("#generic-pattern")).toBeVisible();
	await expect(page.locator("#dial-muzzle_len")).toBeVisible();
	await expect(page.locator("#dial-eye_size")).toHaveAttribute("max", "1.1");
	expect(errors).toEqual([]);
});

test("wildlife presets draw without shader errors and the mane and antlers follow sex until edited", async ({
	page,
}) => {
	test.skip(!existsSync(creatorPath), "Run scripts/animals.ts creator first");
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("console", (m) => {
		if (m.type() === "error") errors.push(m.text());
	});
	await page.setContent(readFileSync(creatorPath, "utf8"));
	for (const sp of ["tiger", "goat", "sheep", "lion"]) {
		const button = page.locator(`[data-sp="${sp}"]`);
		await button.click();
		await expect(button).toHaveClass(/active/);
		await page.evaluate(
			() =>
				new Promise<void>((resolve) =>
					requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
				),
		);
	}
	await expect(page.locator("#sex")).toHaveValue("1");
	const mane = page.locator("#mane");
	expect(Number(await mane.inputValue())).toBeGreaterThan(0.9);
	await page.locator("#sex").fill("-1");
	await expect(mane).toHaveValue("0");
	await mane.fill("0.4");
	await page.locator("#sex").fill("0.8");
	await expect(mane).toHaveValue("0.4");
	await page.locator("#btn-reset").click();
	await expect(page.locator("#sex")).toHaveValue("1");
	expect(Number(await mane.inputValue())).toBeGreaterThan(0.9);
	await page.locator('[data-sp="deer"]').click();
	const antlers = page.locator("#horn-amt");
	await expect(page.locator("#sex")).toHaveValue("1");
	await expect(antlers).toHaveValue("0.95");
	await page.locator("#sex").fill("-1");
	await expect(antlers).toHaveValue("0");
	await antlers.fill("0.4");
	await page.locator("#sex").fill("1");
	await expect(antlers).toHaveValue("0.4");
	await page.locator("#btn-reset").click();
	await expect(antlers).toHaveValue("0.95");
	expect(errors).toEqual([]);
});

test("woodland animals switch motions, restore miniature dimensions and export eight clips", async ({
	page,
}) => {
	test.skip(!existsSync(creatorPath), "Run scripts/animals.ts creator first");
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	await page.setContent(readFileSync(creatorPath, "utf8"));
	const hop = page.getByRole("button", { name: "跳躍", exact: true });
	const rear = page.getByRole("button", { name: "後ろ足立ち", exact: true });
	for (const species of [
		"fox",
		"tanuki",
		"boar",
		"rabbit",
		"squirrel",
		"mouse",
	]) {
		const b = page.locator('[data-sp="' + species + '"]');
		await b.click();
		await expect(b).toHaveClass(/active/);
		await expect(page.locator("#dog-moods")).toBeHidden();
		if (["rabbit", "squirrel", "mouse"].includes(species)) {
			for (const action of [hop, rear]) {
				await action.click();
				await expect(action).toHaveAttribute("aria-pressed", "true");
			}
		} else {
			await expect(hop).toBeHidden();
			await expect(rear).toBeHidden();
		}
	}
	await expect(page.locator("#shoulder")).toHaveValue("0.038");
	await page.locator("#shoulder").fill("0.042");
	await page.locator("#age").fill("0.35");
	const downloading = page.waitForEvent("download");
	await page.locator("#btn-json").click();
	const saved = readFileSync(await (await downloading).path());
	expect(JSON.parse(saved.toString())).toMatchObject({
		species: "mouse",
		shoulderHeight: 0.042,
		age: 0.35,
	});
	await page.locator('[data-sp="fox"]').click();
	await expect(rear).toBeHidden();
	await expect(page.locator('#motion-chips [value="idle"]')).toHaveAttribute(
		"aria-pressed",
		"true",
	);
	await page.locator("#file-json").setInputFiles({
		name: "mouse.json",
		mimeType: "application/json",
		buffer: saved,
	});
	await expect(page.locator("#shoulder")).toHaveValue("0.042");
	await expect(page.locator("#hud")).toContainText("0.032m");
	const downloadingGlb = page.waitForEvent("download");
	await page.locator("#btn-glb").click();
	const bytes = readFileSync(await (await downloadingGlb).path());
	const doc = JSON.parse(
		bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString("utf8"),
	);
	expect(doc.skins[0].joints).toHaveLength(45);
	// Sum the local offsets down the chain as GLTFLoader does.
	let node = doc.nodes.findIndex(
		(n: { name: string }) => n.name === "hind_toe_l",
	);
	expect(node).toBeGreaterThanOrEqual(0);
	let y = 0;
	while (node >= 0) {
		y += doc.nodes[node].translation?.[1] ?? 0;
		const child = node;
		node = doc.nodes.findIndex((n: { children?: number[] }) =>
			n.children?.includes(child),
		);
	}
	expect(Math.abs(y)).toBeLessThan(0.00001);
	const walk = doc.animations.find((m: { name: string }) => m.name === "walk");
	expect(doc.accessors[walk.samplers[0].input].count).toBeGreaterThanOrEqual(
		49,
	);
	expect(doc.animations.map((clip: { name: string }) => clip.name)).toEqual([
		"idle",
		"walk",
		"trot",
		"run",
		"sit",
		"graze",
		"hop",
		"rear",
	]);
	expect(errors).toEqual([]);
});
