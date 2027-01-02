import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import { fileAt, workers } from "./files";
import type {} from "./castle-stage.fixture";

const folder = join(
	process.cwd(),
	"verification-reports/castle-stages-2026-12-29",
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
test("登城路での切り返し、城門の開閉と通行、石段、橋、主郭をシアターで撮る", async ({
	page,
}) => {
	test.setTimeout(300000);
	mkdirSync(folder, { recursive: true });
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("console", (m) => {
		if (m.type() === "error" || /GL_INVALID|WebGL:|THREE\./.test(m.text()))
			errors.push(m.text());
	});
	execFileSync("bun", [
		"build",
		join(import.meta.dirname, "castle-stage.fixture.ts"),
		...workers,
		"--target=browser",
		"--entry-naming=[name].[ext]",
		`--outdir=${folder}`,
	]);
	await page.route("http://127.0.0.1/**", (route) => {
		const { pathname } = new URL(route.request().url());
		if (pathname === "/castle-stage.fixture.js")
			return route.fulfill({ path: join(folder, pathname) });
		if (pathname === "/people.bin")
			return route.fulfill({
				path: join(process.cwd(), "src/people/assets/people.bin"),
			});
		return route.fulfill(
			fileAt(folder, pathname) ?? {
				contentType: "text/html",
				body: '<body><script type="module" src="/castle-stage.fixture.js"></script></body>',
			},
		);
	});
	await page.goto("http://127.0.0.1/");
	await page.waitForFunction(() => !!window.castleTrial);
	const photos: Buffer[] = [],
		sites: Buffer[] = [];
	for (const [style, place, view] of [
		["edo", "gate", "wide"],
		["azuchi", "stairs", "castle-up"],
		["himeji", "approach", "wide"],
		["gifu", "summit", "castle-up"],
		["odawara", "court", "wide"],
		["osaka", "approach", "castle-up"],
		["kumamoto", "stairs", "castle-up"],
		["hirajiro", "summit", "wide"],
		["late-edo", "summit", "wide"],
	] as const) {
		const events = await page.evaluate(
			([s, p]) => window.castleTrial.open(s, p),
			[style, place] as const,
		);
		const take = async (shot: string, when: number, label: string) => {
			const url = await page.evaluate(
				({ shot, when }) => window.castleTrial.picture(shot, when),
				{ shot, when },
			);
			expect(errors).toEqual([]);
			const image = Buffer.from(url.split(",")[1]!, "base64");
			writeFileSync(join(folder, label + ".webp"), image);
			const stats = await sharp(image).stats();
			expect(stats.channels[0]!.stdev).toBeGreaterThan(10);
			photos.push(image);
			return image;
		};
		const at = events[2]![0] + 0.5;
		const first = await take(view, at, style + "-" + place);
		sites.push(first);
		if (style === "edo" || style === "azuchi") {
			const ms = await page.evaluate((at) => window.castleTrial.pace(at), at);
			writeFileSync(
				join(folder, style + "-pace.json"),
				JSON.stringify({ medianMs: ms }),
			);
		}
		if (place === "gate") {
			await take("castle-left", at, "left");
			await take("castle-right", at, "right");
			const opened = await take("wide", events[5]![0], "open");
			await take(
				"wide",
				events[5]![0] + 0.55 * (events[5]![1] - events[5]![0]),
				"pass",
			);
			const closed = await take("wide", events[7]![0], "closed");
			const door = (im: Buffer) =>
				sharp(im)
					.extract({ left: 869, top: 368, width: 240, height: 165 })
					.resize(60)
					.removeAlpha()
					.raw()
					.toBuffer();
			const difference = async (a: Buffer, b: Buffer) => {
				const x = await door(a),
					y = await door(b);
				return x.reduce((n, v, i) => n + Math.abs(v - y[i]!), 0) / x.length;
			};
			expect(await difference(opened, closed)).toBeGreaterThan(6);
			const back = await page.evaluate(
				(t) => window.castleTrial.picture("wide", t),
				at,
			);
			expect(
				await difference(first, Buffer.from(back.split(",")[1]!, "base64")),
			).toBeLessThan(1);
		}
		if (style === "azuchi") {
			const [start, stop] = events[3]!;
			await take("castle-beyond", stop - (stop - start) * 0.17, "steps");
			await take("castle-beyond", stop, "landing");
		}
	}
	await page.evaluate(() => window.castleTrial.close());
	async function sheet(items: Buffer[], name: string) {
		const tiles = await Promise.all(
			items.map(async (pic, k) => ({
				input: await sharp(pic).resize(608).webp().toBuffer(),
				left: (k % 3) * 608,
				top: Math.floor(k / 3) * 342,
			})),
		);
		await sharp({
			create: {
				width: 1824,
				height: 342 * Math.ceil(tiles.length / 3),
				channels: 3,
				background: "#252521",
			},
		})
			.composite(tiles)
			.webp({ quality: 91 })
			.toFile(join(folder, name + ".webp"));
	}
	await sheet(photos.slice(0, 12), "stage");
	await sheet(sites, "sites");
	expect(errors).toEqual([]);
});

test("城の閲覧画面で舞台を選び、開門し、画角と設定を取り出す", async ({
	page,
}) => {
	test.setTimeout(120000);
	mkdirSync(folder, { recursive: true });
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("console", (m) => {
		if (m.type() === "error" || /GL_INVALID|WebGL:|THREE\./.test(m.text()))
			errors.push(m.text());
	});
	await page.setViewportSize({ width: 1440, height: 960 });
	const file = execFileSync("bun", ["scripts/edo.ts", "--castle=edo"], {
		encoding: "utf8",
	}).trim();
	await page.goto(pathToFileURL(file).href);
	await expect(page.locator("#wait")).toBeHidden({ timeout: 30000 });
	await page.selectOption("#placement", "gate");
	await expect(page.locator("#stageTools")).toBeVisible();
	await page.check("#openGate");
	await page.selectOption("#framing", "wide");
	await page.waitForFunction(
		() =>
			document.querySelector<HTMLSelectElement>("#framing")!.value === "wide",
	);
	await page.evaluate(
		() =>
			new Promise<void>((resolve) =>
				requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
			),
	);
	await sharp(await page.screenshot())
		.webp({ quality: 92 })
		.toFile(join(folder, "viewer.webp"));
	const done = page.waitForEvent("download");
	await page.click("#saveStage");
	const download = await done;
	const fileName = download.suggestedFilename();
	expect(fileName).toBe("edo-gate.json");
	const json = JSON.parse(readFileSync(await download.path(), "utf8"));
	expect(json["edo-gate"]).toMatchObject({
		like: "japanese-castle",
		values: { style: "edo", place: "gate", relief: 1 },
	});
	await page.selectOption("#placement", "stairs");
	await expect(page.locator("#openGate")).toBeHidden();
	await page.selectOption("#framing", "follow");
	await page.locator("#track").press("End");
	await page.locator("#styles button").nth(6).click();
	await expect(page.locator("h1")).toHaveText("岐阜城");
	await page.locator("#reliefInput").press("End");
	await page.locator("#reset").click();
	await expect(page.locator("#stageTools")).toBeHidden();
	expect(errors).toEqual([]);
});
