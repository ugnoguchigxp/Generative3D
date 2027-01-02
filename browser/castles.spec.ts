import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "@playwright/test";
import sharp from "sharp";

test.use({
	viewport: { width: 1280, height: 820 },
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
test("nine castle sites with the same Edo street", async ({ page }) => {
	test.setTimeout(365000);
	const dir = resolve("verification-reports/castle-terrain-2026-12-29");
	execFileSync("bun", ["scripts/edo.ts", "--castle=edo"]);
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("request", (r) => {
		if (/^https?:/.test(r.url())) errors.push(r.url());
	});
	page.on("console", (m) => {
		if (m.type() === "error" || /THREE\.|GL_INVALID/.test(m.text()))
			errors.push(m.text());
	});
	await page.goto(pathToFileURL(resolve(dir, "castles.html")).href);
	await expect(page.locator("#wait")).toBeHidden({ timeout: 15000 });
	const styles = page.locator("#styles button");
	await expect(styles).toHaveCount(9);
	const size = page.locator("#size");
	const names = [
		"江戸城",
		"姫路城",
		"大阪城",
		"安土城",
		"熊本城",
		"小田原城",
		"岐阜城",
		"五重天守の平城",
		"江戸後期風の三重櫓",
	];
	const original = await size.innerText();
	for (const field of ["span", "height", "pitch", "base"]) {
		const slider = page.locator("input[name=" + field + "]");
		await slider.press("End");
		await expect(slider).toHaveValue((await slider.getAttribute("max"))!);
		if (field !== "pitch") await expect(size).not.toHaveText(original);
		await page.locator("#reset").click();
		await expect(size).toHaveText(original);
	}
	const views = [
		"keeps",
		"courts",
		"from-edo",
		"detail",
		"bridge",
		"palace",
		"inner",
		"gates",
		"outer",
		"third",
		"west",
		"district",
	];
	const nav = page.locator("nav button");
	await expect(nav).toHaveCount(views.length);
	const comparison: Buffer[] = [];
	const pictures = views.map(() => [] as Buffer[]);
	const details = new Map([
		["3-keeps", "azuchi"],
		["3-district", "azuchi-lake"],
		["3-outer", "azuchi-bridge"],
		["5-keeps", "odawara"],
		["5-west", "hachimanyama"],
		["5-detail", "shojibori"],
		["5-outer", "horikiri"],
		["6-keeps", "gifu"],
		["6-detail", "gifu-keep"],
		["6-inner", "gifu-summit"],
	]);
	for (const [i, name] of names.entries()) {
		await styles.nth(i).click();
		await expect(page.locator("h1")).toHaveText(name);
		for (const [k, view] of views.entries()) {
			await nav.nth(k).click();
			if (view === "courts") {
				const keep = page.locator("#keep"),
					fixed = page.locator("#fixed");
				if (await keep.isVisible()) await keep.uncheck();
				await fixed.check();
				await page.keyboard.press("h");
				comparison.push(
					await sharp(await page.screenshot())
						.resize(760, 487)
						.webp({ quality: 94 })
						.toBuffer(),
				);
				await page.keyboard.press("h");
				await fixed.uncheck();
				if (await keep.isVisible()) await keep.check();
			}
			if (view === "courts" && (i === 3 || i === 5 || i === 6)) {
				await expect(page.locator("#map")).toContainText(
					i === 3 ? "琵琶湖の内湖" : i === 5 ? "総構の虎口" : "尾根の砦",
				);
				if (i === 5) await expect(page.locator("#tower")).toBeHidden();
				else await expect(page.locator("#tower")).toBeVisible();
				await sharp(await page.screenshot())
					.webp({ quality: 94 })
					.toFile(
						resolve(
							dir,
							i === 3
								? "azuchi-map.webp"
								: i === 5
									? "odawara-map.webp"
									: "gifu-map.webp",
						),
					);
			}
			if (view === "courts" && !i) {
				await expect(page.locator("#map")).toContainText("吹上");
				// Redrawing the map replaces its labels. Measure both in one frame.
				await expect
					.poll(() =>
						page.evaluate(() => {
							const start = [...document.querySelectorAll("#map span")]
								.find((el) => el.textContent === "表通り")
								?.getBoundingClientRect();
							const buttons = document
								.querySelector("nav")!
								.getBoundingClientRect();
							return start && start.height > 0 && start.bottom < buttons.top;
						}),
					)
					.toBe(true);
				await sharp(await page.screenshot())
					.webp({ quality: 94 })
					.toFile(resolve(dir, "map.webp"));
			}
			await page.keyboard.press("h");
			await expect(page.locator("aside")).toBeHidden();
			const picture = await page.screenshot();
			const detail = details.get(i + "-" + view);
			if (detail)
				await sharp(picture)
					.webp({ quality: 94 })
					.toFile(resolve(dir, detail + ".webp"));
			if (!i)
				await sharp(picture)
					.webp({ quality: 94 })
					.toFile(resolve(dir, "edo-" + view + ".webp"));
			pictures[k]!.push(
				await sharp(picture).resize(720, 461).webp({ quality: 91 }).toBuffer(),
			);
			await page.keyboard.press("h");
		}
		await nav.nth(7).click();
		const walk = page.locator("#walk");
		await expect(walk).toBeVisible();
		if (i === 5) {
			await walk.fill("0");
			await expect(page.locator("#progress")).toContainText("城外");
			await walk.fill("80");
			await expect(page.locator("#progress")).toContainText("虎口");
			await walk.fill("244");
			await expect(page.locator("#progress")).toContainText("表通り");
			await walk.fill("457");
			await expect(page.locator("#progress")).toContainText("馬出");
			await page.getByRole("button", { name: "八幡山へ" }).click();
			await expect(walk).toHaveValue("457");
			await expect(page.locator("#rise")).toContainText("51.0");
			await walk.fill("1010");
			await expect(page.locator("#progress")).toContainText("障子堀の土橋");
			await walk.press("End");
			await expect(page.locator("#progress")).toContainText("八幡山本曲輪");
			await page.getByRole("button", { name: "主郭へ" }).click();
			await expect(page.locator("#progress")).toContainText("主郭");
		}
		if (i === 6) {
			for (const distance of [130, 330, 736]) {
				await walk.fill(String(distance));
				await sharp(await page.screenshot())
					.webp({ quality: 92 })
					.toFile(resolve(dir, "ridge-" + distance + ".webp"));
			}
			const first = await walk.getAttribute("max");
			await walk.fill("252");
			await expect(page.locator("#progress")).toContainText("尾根道");
			await page.getByRole("button", { name: "谷道" }).click();
			await expect(walk).not.toHaveAttribute("max", first!);
			await expect(page.locator("#progress")).toContainText("谷道");
			await sharp(await page.screenshot())
				.webp({ quality: 92 })
				.toFile(resolve(dir, "valley.webp"));
			await walk.press("End");
			await expect(page.locator("#progress")).toContainText("主郭");
			await page.locator("#reliefInput").press("End");
			await expect(page.locator("#rise")).toContainText("137.5");
			await page.locator("#reset").click();
		}
		if (!i) {
			for (const [metres, place] of [
				[4, "表通り"],
				[78, "外堀"],
				[117, "見附"],
				[201, "武家地"],
				[295, "内堀"],
				[370, "三の丸"],
				[455, "木橋"],
				[490, "枡形"],
				[500, "櫓門"],
				[520, "二の丸"],
				[542, "石段"],
				[557, "本丸"],
			] as const) {
				await walk.fill(String(metres));
				await expect(page.locator("#progress")).toContainText(place);
				await page.keyboard.press("h");
				await sharp(await page.screenshot())
					.webp({ quality: 91 })
					.toFile(resolve(dir, "walk-" + metres + ".webp"));
				await page.keyboard.press("h");
			}
			await walk.press("End");
			await expect(page.locator("#progress")).toContainText("本丸");
			await walk.fill("72");
		}
	}
	for (const [k, view] of views.entries()) {
		const shots = pictures[k]!;
		expect(new Set(shots.map((b) => b.toString("base64"))).size).toBe(
			names.length,
		);
		const lead = await sharp(resolve(dir, "edo-" + view + ".webp"))
			.resize(1444, 925)
			.webp({ quality: 92 })
			.toBuffer();
		await sharp({
			create: { width: 1444, height: 2785, channels: 3, background: "#f7f4eb" },
		})
			.composite([
				{ input: lead, top: 0, left: 0 },
				...shots.slice(1).map((input, i) => ({
					input,
					left: (i % 2) * 724,
					top: 929 + Math.floor(i / 2) * 465,
				})),
			])
			.webp({ quality: 91 })
			.toFile(resolve(dir, view + ".webp"));
	}
	await sharp({
		create: { width: 2288, height: 1469, channels: 3, background: "#f7f4eb" },
	})
		.composite(
			comparison.map((input, i) => ({
				input,
				left: (i % 3) * 764,
				top: Math.floor(i / 3) * 491,
			})),
		)
		.webp({ quality: 93 })
		.toFile(resolve(dir, "same-scale.webp"));
	await page.locator("nav button").first().click();
	await styles.first().click();
	await sharp(await page.screenshot())
		.webp({ quality: 92 })
		.toFile(resolve(dir, "castles.webp"));
	await page.setViewportSize({ width: 390, height: 844 });
	await styles.last().click();
	await expect(page.locator("h1")).toHaveText(names.at(-1)!);
	expect(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= innerWidth,
		),
	).toBe(true);
	expect(errors).toEqual([]);
});
