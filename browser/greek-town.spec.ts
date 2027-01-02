import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { greekTown } from "../src/algorithms/greek-town";

const folder = join(
	process.cwd(),
	"verification-reports/greek-town-2026-12-29",
);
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
test("1枚のHTMLで街区を再構成し、保存した配置で再び歩く", async ({ page }) => {
	execFileSync("bun", ["scripts/greek-town.ts"]);
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("console", (msg) => {
		if (msg.type() === "error") errors.push(msg.text());
	});
	page.on("request", (r) => {
		if (/^https?:/.test(r.url())) errors.push(r.url());
	});
	await page.goto(pathToFileURL(join(folder, "index.html")).href);
	const status = page.locator("#status");
	await expect(status).toContainText("北列 3戸目");
	const click = async (name: string) =>
		page.getByRole("button", { name, exact: true }).click();
	const screenshot = async () => {
		await page.evaluate(
			() =>
				new Promise<void>((resolve) =>
					requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
				),
		);
		const data = await page.screenshot({
			clip: { x: 300, y: 82, width: 900, height: 566 },
		});
		const { channels } = await sharp(data).stats();
		expect(channels[0]!.stdev).toBeGreaterThan(12);
		return data;
	};
	const first = await screenshot();
	await click("次の町へ");
	await expect(status).toContainText("種 42");
	await page.selectOption("#row", "south");
	await page.selectOption("#lot", "5");
	await page.selectOption("#roof", "earth");
	await page.selectOption("#upper", "all");
	await page.locator("#bays").press("End");
	await page.locator("#width").press("Home");
	await page.locator("#jars").press("End");
	await expect(page.locator("#road")).toHaveText("5 m");
	await expect(page.locator("#length")).toContainText("17本");
	await expect(page.locator("#vases")).toHaveText("5 個");
	expect(first.equals(await screenshot())).toBe(false);
	await click("アテナ");
	const armed = await screenshot();
	await page.selectOption("#athena", "unarmed");
	expect(armed.equals(await screenshot())).toBe(false);
	const download = page.waitForEvent("download");
	await page.locator("#save").click();
	const json = readFileSync(await (await download).path());
	const planned = greekTown(
		{
			roof: "earth",
			upper: "all",
			athena: "unarmed",
			width: 5,
			openHouse: { row: "south", lot: 5 },
			agora: { bays: 16, jars: 5 },
		},
		42,
	);
	expect(JSON.parse(json.toString())).toEqual(
		JSON.parse(JSON.stringify(planned)),
	);
	await click("初期化");
	await expect(page.locator("#athena")).toHaveValue("armed");
	await expect(status).toContainText("種 41");
	await page.locator("#file").setInputFiles({
		name: "town.json",
		mimeType: "application/json",
		buffer: json,
	});
	await expect(status).toContainText("南列 5戸目");
	await expect(page.locator("#length")).toContainText("17本");
	await expect(page.locator("#roof")).toHaveValue("earth");
	await expect(page.locator("#athena")).toHaveValue("unarmed");
	await click("店先");
	const pottery = await screenshot();
	await page.selectOption("#time", "dusk");
	expect(pottery.equals(await screenshot())).toBe(false);
	let previous = await screenshot();
	for (const name of [
		"織物店",
		"青果市",
		"水場",
		"野外劇場",
		"舞台",
		"客席",
		"民会場",
		"演壇",
		"祭壇",
		"ゼウス",
		"アテナ",
		"アレス",
		"ポセイドン",
		"アポロン",
		"ニケ",
		"ヘラクレス",
		"市民像",
	]) {
		await click(name);
		await expect(
			page.getByRole("button", { name, exact: true }),
		).toHaveAttribute("aria-pressed", "true");
		const current = await screenshot();
		expect(previous.equals(current)).toBe(false);
		previous = current;
	}
	await click("中庭");
	await page.keyboard.press("h");
	await expect(status).toBeHidden();
	const court = await screenshot();
	await page.keyboard.down("w");
	await page.evaluate(
		() =>
			new Promise<void>((resolve) =>
				requestAnimationFrame(() =>
					requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
				),
			),
	);
	await page.keyboard.up("w");
	expect(court.equals(await screenshot())).toBe(false);
	await page.keyboard.press("Escape");
	await click("散歩");
	const before = await screenshot();
	expect(before.equals(await screenshot())).toBe(false);
	await click("柱廊");
	const columns = await screenshot();
	await click("神殿");
	expect(columns.equals(await screenshot())).toBe(false);
	await click("神殿へ歩く");
	const elevation = page.locator("#elevation");
	await expect(elevation).toContainText("大通り");
	await page.keyboard.down("w");
	await expect(
		page.getByRole("button", { name: "参道", exact: true }),
	).toHaveAttribute("aria-pressed", "true");
	await page.keyboard.up("w");
	await click("参道");
	const advance = async (steps: number) =>
		page.locator("canvas").evaluate((canvas, n) => {
			for (let i = 0; i < Math.abs(n); i++)
				canvas.dispatchEvent(
					new WheelEvent("wheel", { deltaY: -Math.sign(n) }),
				);
		}, steps);
	await advance(80);
	await expect(elevation).toContainText("参道");
	await advance(155);
	await expect(elevation).toContainText("神殿の列柱　広場から 21.4 m");
	await advance(-220);
	await expect(elevation).toContainText("大通り　広場から 0.0 m");
	await click("舞台");
	await expect(elevation).toHaveText("野外劇場　広場から 0.6 m");
	await advance(95);
	await expect(elevation).toHaveText("野外劇場　広場から 5.4 m");
	await click("演壇");
	await expect(elevation).toHaveText("民会場　広場から 1.1 m");
	await click("商店街");
	await expect(elevation).toContainText("両側14軒");
	const street = await screenshot();
	await advance(172);
	await expect(elevation).toContainText("商店街");
	await advance(31);
	await expect(elevation).toHaveText("公衆浴場");
	expect(street.equals(await screenshot())).toBe(false);
	await advance(-43);
	await expect(elevation).toContainText("商店街");
	await click("浴場前");
	await expect(elevation).toContainText("商店街");
	const entrance = await screenshot();
	await click("公衆浴場");
	await expect(elevation).toHaveText("公衆浴場");
	expect(entrance.equals(await screenshot())).toBe(false);
	await click("浴場へ歩く");
	await advance(2);
	await expect(
		page.getByRole("button", { name: "商店街", exact: true }),
	).toHaveAttribute("aria-pressed", "true");
	await page.setViewportSize({ width: 390, height: 844 });
	await page.reload();
	await expect(status).toContainText("北列 3戸目");
	expect(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= innerWidth,
		),
	).toBe(true);
	expect(errors).toEqual([]);
});

test("五つのポリスを切り替え、遠くの街区で自動散歩を引き継ぎ、配置と視点を戻す", async ({
	page,
}) => {
	execFileSync("bun", ["scripts/greek-town.ts"]);
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("console", (m) => {
		if (m.type() === "error") errors.push(m.text());
	});
	page.on("request", (r) => {
		if (/^https?:/.test(r.url())) errors.push(r.url());
	});
	await page.goto(pathToFileURL(join(folder, "index.html")).href + "#district");
	const here = page.locator("#district-name");
	await expect(here).toContainText("柱廊の広場");
	const polis = page.locator("#polis");
	for (const [p, name] of [
		["sparta", "集落の訓練場"],
		["corinth", "陶工の窯場"],
		["syracuse", "島を望む船着き場"],
		["thebes", "高台の城門"],
	] as const) {
		await polis.selectOption(p);
		await expect(here).toContainText(name);
	}
	await page.locator("#district").fill("-1234567");
	await page.locator("#scene").selectOption("market");
	await expect(here).toContainText("西1234567区　商店街");
	await page.locator("#time").selectOption("dusk");
	const save = async () => {
		const waiting = page.waitForEvent("download");
		await page.locator("#save").click();
		return readFileSync(await (await waiting).path());
	};
	await page.locator("#east").click();
	await expect(page.locator("#east")).toHaveAttribute("aria-pressed", "true");
	const first = JSON.parse((await save()).toString()).tour.pose;
	await page.evaluate(
		() =>
			new Promise<void>((resolve) =>
				requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
			),
	);
	await page.locator("#pause").click();
	const data = await save(),
		tour = JSON.parse(data.toString()).tour;
	expect(tour.pose.x).toBeGreaterThan(first.x);
	expect(tour.choice).toEqual({ number: -1234567, scene: "market" });
	await page.locator("#west").click();
	await page.keyboard.down("w");
	await expect(page.locator("#pause")).toHaveAttribute("aria-pressed", "true");
	await page.keyboard.up("w");
	await page.locator("#reset").click();
	await expect(here).toContainText("中心街");
	await page.locator("#file").setInputFiles({
		name: "tour.json",
		buffer: data,
		mimeType: "application/json",
	});
	await expect(here).toHaveText("テーバイ　·　西1234567区　商店街");
	await expect(page.locator("#time")).toHaveValue("dusk");
	expect(JSON.parse((await save()).toString()).tour).toEqual(tour);
	await page.locator("#scene").selectOption("local");
	await expect(here).toContainText("城壁の見張り台");
	await page.locator("#approach").click();
	await expect(page.locator("#approach")).toHaveAttribute(
		"aria-pressed",
		"true",
	);
	await page.locator("#first").click();
	await expect(page.locator("#approach")).toHaveAttribute(
		"aria-pressed",
		"false",
	);
	const shotA = JSON.parse((await save()).toString()).tour;
	await page.locator("#second").click();
	const shotB = JSON.parse((await save()).toString()).tour;
	expect(shotA.pose.x).not.toBe(shotB.pose.x);
	expect(shotA.pose.yaw).not.toBe(shotB.pose.yaw);
	expect(shotB.choice).toEqual({ number: -1234567, scene: "local" });
	await page.locator("#district").fill("0");
	await page.locator("#visit").click();
	await expect(page.locator("#status")).toContainText("整数");
	expect(errors).toEqual([]);
});
