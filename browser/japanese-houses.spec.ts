import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import { houses } from "../src/algorithms/japanese-house/plan";

const folder = join(
	process.cwd(),
	"verification-reports/japanese-houses-2026-12-29",
);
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
test("町奉行所の玄関から塀際の植え込みに寄り、寺の石灯籠と本尊を間近で見る", async ({
	page,
}) => {
	execFileSync("bun", ["scripts/japanese-houses.ts"]);
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	test.setTimeout(75000);
	page.on("console", (m) => {
		if (m.type() === "error" || /GL_INVALID|WebGL:|THREE\./.test(m.text()))
			errors.push(m.text());
	});
	await page.setViewportSize({ width: 1680, height: 840 });
	const canvas = page.locator("canvas");
	await page.goto(pathToFileURL(join(folder, "bugyo.html")).href);
	await expect(canvas).toHaveAttribute("data-frame", /\d+/, { timeout: 15000 });
	await page.locator("#hide").click();
	await page.addStyleTag({ content: "#show{visibility:hidden}" });
	await page.mouse.move(544, 374);
	await page.mouse.down();
	await page.mouse.move(960, 440);
	await page.mouse.up();
	await page.evaluate(
		() =>
			new Promise<void>((r) =>
				requestAnimationFrame(() => requestAnimationFrame(() => r())),
			),
	);
	const before = await canvas.getAttribute("data-frame");
	await page.mouse.wheel(0, -1100);
	await page.waitForFunction(
		(v) => document.querySelector("canvas")!.dataset.frame !== v,
		before,
	);
	const shot = sharp(await page.screenshot()).extract({
		left: 0,
		top: 112,
		width: 1680,
		height: 616,
	});
	await shot.webp({ quality: 95 }).toFile(join(folder, "bugyo-shrubs.webp"));
	await page.goto(pathToFileURL(join(folder, "temple.html")).href + "?view=6");
	await expect(canvas).toHaveAttribute("data-frame", /\d+/, { timeout: 15000 });
	await page.locator("#hide").click();
	await page.addStyleTag({ content: "#show{visibility:hidden}" });
	const shoot = async (name: string) =>
		sharp(await page.screenshot())
			.webp({ quality: 95 })
			.toFile(join(folder, name + ".webp"));
	await shoot("temple-amida");
	// Approach from the left of the worship area as well. In profile the
	// figure must stand clear of the screen and sit on the top lotus ring.
	await page.keyboard.down("a");
	await page.waitForTimeout(516);
	await page.keyboard.up("a");
	await page.mouse.move(520, 412);
	await page.mouse.down();
	await page.mouse.move(654, 331);
	await page.mouse.up();
	await page.evaluate(
		() =>
			new Promise<void>((r) =>
				requestAnimationFrame(() => requestAnimationFrame(() => r())),
			),
	);
	await shoot("temple-side");
	for (const i of [2, 4, 0, 5, 9]) {
		const frame = await canvas.getAttribute("data-frame");
		await page
			.locator("footer button")
			.nth(i)
			.evaluate((el) => (el as HTMLElement).click());
		await page.waitForFunction(
			(v) => document.querySelector("canvas")!.dataset.frame !== v,
			frame,
		);
		await shoot("temple-wide-" + i);
		if (i === 2) {
			for (let j = 0; j < 2; j++) {
				const prev = await canvas.getAttribute("data-frame");
				await page
					.locator("#dusk")
					.evaluate((el) => (el as HTMLElement).click());
				await page.waitForFunction(
					(v) => document.querySelector("canvas")!.dataset.frame !== v,
					prev,
				);
				if (!j) await shoot("temple-approach-dusk");
			}
		}
	}
	expect(errors).toEqual([]);
});

test("日本家屋と寺・奉行所の全視点で庭の植え込みと室内を確認し、建具、夕景、寸法を変更する", async ({
	page,
}) => {
	test.setTimeout(260000);
	execFileSync("bun", ["scripts/japanese-houses.ts"]);
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("console", (m) => {
		if (m.type() === "error" || /GL_INVALID|WebGL:|THREE\./.test(m.text()))
			errors.push(m.text());
	});
	await page.setViewportSize({ width: 1280, height: 720 });
	await page.goto(pathToFileURL(join(folder, "index.html")).href);
	const canvas = page.locator("canvas");
	const wait = async (prev: string | null) => {
		try {
			await page.waitForFunction(
				(p) =>
					document.querySelector("canvas")!.getAttribute("data-frame") !== p,
				prev,
				{ timeout: 12000 },
			);
		} catch (e) {
			if (errors.length) throw Error(errors.join("\n"));
			throw e;
		}
		expect(errors).toEqual([]);
	};
	await wait(null);
	await page
		.screenshot()
		.then((b) => sharp(b).webp().toFile(join(folder, "viewer.webp")));
	const shoot = async (name: string) => {
		const b = await page.screenshot();
		await sharp(b)
			.webp({ quality: 91 })
			.toFile(join(folder, name + ".webp"));
		expect
			.soft((await sharp(b).stats()).channels[0]!.stdev, name)
			.toBeGreaterThan(9);
	};
	const click = async (sel: string) => {
		const before = await canvas.getAttribute("data-frame");
		await page.locator(sel).evaluate((el) => (el as HTMLElement).click());
		await wait(before);
	};
	await page.locator("#hide").click();
	await page.addStyleTag({ content: "#show{visibility:hidden}" });
	await page.mouse.move(640, 360);
	const photos: { input: Buffer; left: number; top: number }[] = [];
	let n = 0,
		total = 0;
	for (const kind of Object.keys(houses)) {
		const prev = await canvas.getAttribute("data-frame");
		await page.locator("#kind").evaluate((el, k) => {
			(el as HTMLSelectElement).value = k;
			el.dispatchEvent(new Event("change"));
		}, kind);
		await wait(prev);
		const suite = ["tea", "hiroma", "temple", "bugyo", "shirasu"].includes(
			kind,
		);
		if (suite) await expect(page.locator("footer button")).toHaveCount(10);
		const count = await page.locator("footer button").count();
		total += count;
		for (let i = 0; i < count; i++) {
			if (i) await click("footer button:nth-child(" + (i + 1) + ")");
			const file = kind + "-" + i;
			await shoot(file);
			if (i === 0) {
				const input = await sharp(join(folder, file + ".webp"))
					.resize(640)
					.webp({ quality: 94 })
					.toBuffer();
				photos.push({
					input,
					left: (n % 2) * 640,
					top: Math.floor(n / 2) * 360,
				});
				n++;
			}
		}
		if (suite) {
			const id = kind === "temple" ? 4 : kind === "tea" ? 2 : 0;
			await click("footer button:nth-child(" + (id + 1) + ")");
			await expect(page.locator("#door")).toHaveText(
				(
					{
						tea: "躙口",
						hiroma: "襖",
						temple: "格子戸",
						bugyo: "玄関戸",
						shirasu: "奥の襖",
					} as Record<string, string>
				)[kind] + "を閉める",
			);
			await click("#door");
			await page.waitForTimeout(930);
			await shoot(kind + "-closed");
			const pix = (name: string) =>
				sharp(join(folder, name + ".webp"))
					.resize(160)
					.raw()
					.toBuffer();
			const open = await pix(kind + "-" + id),
				shut = await pix(kind + "-closed");
			expect(
				open.reduce((sum, x, i) => sum + Math.abs(x - shut[i]!), 0) /
					open.length,
			).toBeGreaterThan(1.5);
			await click("#door");
			await page.waitForTimeout(930);
			await click("footer button:first-child");
			await click("#dusk");
			await shoot(kind + "-dusk");
			await click("#dusk");
		}
		if (kind === "retainer") {
			await click("footer button:nth-child(5)");
			await shoot("open");
			await click("#door");
			await page.waitForTimeout(1250);
			await shoot("closed");
			const opened = await sharp(join(folder, "open.webp"))
				.resize(120)
				.raw()
				.toBuffer();
			const closed = await sharp(join(folder, "closed.webp"))
				.resize(120)
				.raw()
				.toBuffer();
			expect(
				opened.reduce((sum, x, i) => sum + Math.abs(x - closed[i]!), 0) /
					opened.length,
			).toBeGreaterThan(2);
			await click("#door");
			await page.waitForTimeout(1250);
			await click("#dusk");
			await shoot("dusk");
			await click("#dusk");
		}
		if (
			kind === "nagasaki" ||
			kind === "retainer" ||
			kind === "headman" ||
			suite
		) {
			await page.setViewportSize({ width: 1920, height: 1080 });
			await click("footer button:first-child");
			await page.keyboard.down("a");
			const median = await page.evaluate(async () => {
				const times: number[] = [];
				let previous = performance.now();
				for (let i = 0; i < 29; i++) {
					await new Promise(requestAnimationFrame);
					const now = performance.now();
					if (i >= 4) times.push(now - previous);
					previous = now;
				}
				return times.sort((a, b) => a - b)[12];
			});
			await page.keyboard.up("a");
			writeFileSync(
				join(folder, kind + "-walk.json"),
				JSON.stringify({ median }),
			);
			await page.setViewportSize({ width: 1280, height: 720 });
		}
	}
	expect(total).toBe(119);
	await sharp({
		create: {
			width: 1280,
			height: 360 * Math.ceil(n / 2),
			channels: 3,
			background: "#111",
		},
	})
		.composite(photos)
		.webp({ quality: 93 })
		.toFile(join(folder, "homes.webp"));
	const selectKind = async (kind: string) => {
		const prev = await canvas.getAttribute("data-frame");
		await page.locator("#kind").evaluate((el, name) => {
			(el as HTMLSelectElement).value = name;
			el.dispatchEvent(new Event("change"));
		}, kind);
		await wait(prev);
	};
	await page.locator("#extra").evaluate((el) => {
		(el as HTMLInputElement).value = "2";
		el.dispatchEvent(new Event("change"));
	});
	await expect(page.locator("#size")).toContainText("38.5畳");
	await selectKind("tea");
	await expect(page.locator("#size")).toContainText("1.82 m 四方");
	await selectKind("headman");
	await expect(page.locator("#size")).toContainText("14.56");
	for (const kind of ["tea", "hiroma", "temple", "bugyo", "shirasu"]) {
		await page.goto(pathToFileURL(join(folder, kind + ".html")).href);
		await wait(null);
		await expect(page.locator("#kind")).toHaveValue(kind);
		await expect(page.locator("footer button:first-child")).toHaveAttribute(
			"aria-pressed",
			"true",
		);
	}
	expect(errors).toEqual([]);
});
