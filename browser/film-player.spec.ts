import { infoOf, playURL } from "../scripts/play/library";
import { expect, type Page, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import {
	existsSync,
	copyFileSync,
	mkdirSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { join } from "node:path";

test.use({
	viewport: { width: 1280, height: 720 },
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

const root = join(import.meta.dirname, "..");
const [fps, seconds] = [24, 26];
/** Each picture is of one colour, which says which frame it is of. */
const film = {
	format: "film",
	needs: { "../../../film/caption": ["drawCaption", "drawDialogue"] },
	film: {
		fps,
		size: [640, 360],
		seed: 1,
		duration: seconds,
		create: {
			$fn: ["{ width, height }"],
			do: [
				{
					let: {
						canvas: {
							$: [
								"Object.assign",
								{ $: ["document.createElement", "canvas"] },
								{ width: "=width", height: "=height" },
							],
						},
						c: {
							$: [
								"canvas.getContext",
								"2d",
								{ alpha: false, willReadFrequently: true },
							],
						},
					},
				},
				{
					give: {
						canvas: "=canvas",
						draw: {
							$fn: ["{ frame }"],
							do: [
								{
									set: { fillStyle: "=`rgb(${frame >> 8} ${frame & 255} 77)`" },
									of: "=c",
								},
								["c.fillRect", 0, 0, "=width", "=height"],
								["drawCaption", "=c", "図の注釈", { centerY: 540 }],
								{
									if: "frame >= 24 && frame < 96",
									do: [["drawDialogue", "=c", "一行目。"]],
								},
								// Like uphill-boat, return a canvas on the first draw.
								{ if: "frame === 0", do: [{ give: "=canvas" }] },
							],
						},
						dispose: { $fn: [], do: [] },
					},
				},
			],
		},
	},
};
const episode = {
	title: "ため<b>し</b>",
	about: "見本",
	titleAt: 1.5,
	scenes: [
		{
			name: "はじめ",
			from: 0,
			to: 10,
			lines: [
				{ text: "一行目。", from: 1, to: 4 },
				{
					text: "二行目。",
					who: "パスカル",
					from: 5,
					to: 9,
					opening: { text: "二", until: 6.01 },
				},
			],
		},
		{
			name: "おわり",
			from: 10,
			to: seconds,
			lines: [{ text: "三行目。", from: 12, to: 20 }],
		},
	],
};

const issues: string[] = [];
const folders: string[] = [];
/** Opens the page that the command for all films makes of it, with a recording or without one. */
async function open(page: Page, sound: boolean, revealOnCue = false) {
	const name = `player-test-${sound ? "heard" : "silent"}${revealOnCue ? "-question" : ""}`;
	// (Test data is kept apart from published episodes.)
	const folder = join(root, "verification-reports/film", name);
	folders.push(
		folder,
		join(root, "verification-reports/theater/sample", name + ".js"),
	);
	mkdirSync(folder, { recursive: true });
	writeFileSync(join(folder, "main.json"), JSON.stringify(film));
	writeFileSync(
		join(folder, "episode.json"),
		JSON.stringify({
			format: "film",
			gives: ["episode"],
			do: [{ let: { episode: { ...episode, revealOnCue } } }],
		}),
	);
	if (sound)
		copyFileSync(
			join(root, "works/pascal/fx/room.mp3"),
			join(folder, "mix.mp3"),
		);
	execFileSync("bun", ["run", "film", "page", join(folder, "main.json")], {
		cwd: root,
	});
	page.on("pageerror", (error) => issues.push(error.message));
	page.on("download", (it) => issues.push(it.suggestedFilename()));
	page.on("request", (it) => {
		if (/^https?:/.test(it.url())) issues.push(it.url());
	});
	expect(existsSync(join(folder, "play.html"))).toBe(false);
	await page.goto(playURL(root, "sample", name));
	await expect(page.locator("#start")).toBeEnabled();
}
test.afterEach(() => expect(issues.splice(0)).toEqual([]));
test.afterAll(() => {
	for (const folder of folders)
		rmSync(folder, { recursive: true, force: true });
});

const frameOf = (page: Page) =>
	page.locator("canvas").evaluate((canvas) => {
		const [high, low] = (canvas as HTMLCanvasElement)
			.getContext("2d")!
			.getImageData(1, 1, 1, 1).data;
		return high! * 256 + low!;
	});
const secondOf = async (page: Page) =>
	Number(await page.locator("#second").inputValue());
/** What is seen is the frame of the second that is told. (That is told in hundredths.) */
async function at(page: Page, second: number) {
	await expect.poll(() => secondOf(page)).toBeCloseTo(second, 2);
	const [from, to] = [-0.005, 0.005].map((off) =>
		Math.min(seconds * fps - 1, Math.floor((second + off) * fps + 1e-4)),
	) as [number, number];
	await expect.poll(() => frameOf(page)).toBeGreaterThanOrEqual(from);
	expect(await frameOf(page)).toBeLessThanOrEqual(to);
}

test("先の答えと場面名は、その時刻か、一覧を開くまで見せない", async ({
	page,
}) => {
	await open(page, true, true);
	const all = page.getByRole("checkbox", { name: "先の台詞も表示" });
	const first = page.locator('[data-event="1-1"]');
	const answer = page.locator('[data-event="1-2"]');
	const next = page.locator('[data-scene="2"]');
	const seek = page.locator("#second");
	await expect(all).not.toBeChecked();
	await expect(first).toBeHidden();
	await seek.fill("4.99");
	await expect(first).toBeVisible();
	await expect(answer).toBeHidden();
	await expect(next).toBeHidden();
	await seek.fill("5");
	await expect(answer).toBeVisible();
	// A pause between frames ends on the first frame that can show the reply.
	await expect(answer).toHaveText("5.0パスカル「二」");
	await seek.fill("6.03");
	await expect(answer).toHaveText("5.0パスカル「二」");
	await seek.fill("6.05");
	await expect(answer).toHaveText("5.0パスカル「二行目。」");
	await seek.fill("5.5");
	await expect(answer).toHaveText("5.0パスカル「二」");
	await all.check();
	await expect(answer).toHaveText("5.0パスカル「二行目。」");
	await all.uncheck();
	await expect(answer).toHaveText("5.0パスカル「二」");
	await seek.fill("10");
	await expect(next).toBeVisible();
	await seek.fill("4");
	await expect(answer).toBeHidden();
	await expect(next).toBeHidden();
	await all.check();
	await expect(answer).toBeVisible();
	await expect(next).toBeVisible();
	await all.uncheck();
	await expect(answer).toBeHidden();
	await expect(next).toBeHidden();
	await at(page, 4);
	await page.locator("#after").click();
	await expect(next).toBeVisible();
	await expect(page.locator('[data-event="2-1"]')).toBeHidden();
});

for (const sound of [true, false])
	test(`a film ${sound ? "with its sound" : "without a sound yet"} is played by the one player of all episodes`, async ({
		page,
	}) => {
		await open(page, sound);
		const start = page.locator("#start");
		const rows = page.locator("#events [data-event]");
		await expect(
			page.getByRole("checkbox", { name: "先の台詞も表示" }),
		).toHaveCount(0);
		await expect(rows.last()).toBeVisible();
		await expect(page).toHaveTitle("ため<b>し</b>　見本");
		await expect(page.locator("#bar button")).toHaveText([
			"前の場面へ",
			"再生",
			"次の場面へ",
			...(sound ? ["音"] : []),
			"台詞字幕",
			"動画出力",
		]);
		await expect(page.locator("#clock")).toHaveText("0.0 / 26.0 秒");
		await expect(page.locator("#events h3")).toHaveText(["はじめ", "おわり"]);
		await expect(rows).toHaveText([
			"1.0語り「一行目。」",
			"5.0パスカル「二行目。」",
			"12.0語り「三行目。」",
		]);
		await expect(page.locator("#second")).toHaveAttribute(
			"data-thumbnail-at",
			"1.50",
		);
		await at(page, 0);

		await page.locator("#after").click();
		await at(page, 10);
		await expect(page.locator("#after")).toBeDisabled();
		await page.locator("#before").click();
		await at(page, 0);
		await page.locator("#second").fill("7.31");
		await at(page, 7.31);
		await expect(rows.nth(1)).toHaveAttribute("aria-current", "true");

		// Half a sentence says nothing: it goes on from where that begins.
		await start.click();
		await expect(start).toHaveText("止める");
		await expect.poll(() => secondOf(page)).toBeGreaterThan(5.3);
		await start.click();
		await expect(start).toHaveText("再生");
		const stopped = await secondOf(page);
		expect(stopped).toBeLessThan(7);
		await at(page, stopped);

		await rows.nth(2).click();
		await expect(start).toHaveText("止める");
		await expect.poll(() => secondOf(page)).toBeGreaterThan(12.2);
		await page.locator("#speed").selectOption("2");
		await page.locator("#second").fill("25");
		await expect(start).toHaveText("最初から");
		await at(page, seconds);
		await start.click();
		await expect(start).toHaveText("止める");
		await expect.poll(() => secondOf(page)).toBeLessThan(5);
		await start.click();
	});

test("pausing and hiding dialogue leaves the film's note and replay list visible", async ({
	page,
}) => {
	await open(page, false);
	await page.locator("#second").fill("1.5");
	await at(page, 1.5);
	const canvas = page.locator("#picture canvas");
	const stripes = () =>
		canvas.evaluate((element: HTMLCanvasElement) => {
			const c = element.getContext("2d")!;
			const pixels = (top: number, height: number) =>
				Array.from(c.getImageData(200, top, 240, height).data);
			return { note: pixels(160, 40), speech: pixels(320, 38) };
		});
	const on = await stripes();
	const toggle = page.getByRole("button", { name: "台詞字幕" });
	await expect(toggle).toHaveAttribute("aria-pressed", "true");
	await toggle.click();
	await expect(toggle).toHaveAttribute("aria-pressed", "false");
	await expect
		.poll(async () => (await stripes()).speech)
		.not.toEqual(on.speech);
	expect((await stripes()).note).toEqual(on.note);
	await expect(page.locator('[data-event="1-1"]')).toContainText("一行目。");
	await expect(page.locator("#second")).toHaveValue("1.5");
	await toggle.click();
	await expect.poll(async () => (await stripes()).speech).toEqual(on.speech);
});

test("the sound of a film is what its player goes by", async ({ page }) => {
	await open(page, true);
	const heard = (name: "currentTime" | "paused" | "muted" | "playbackRate") =>
		page.locator("audio").evaluate((it, name) => {
			return (it as HTMLAudioElement)[name];
		}, name);
	await page.locator("#second").fill("21.25");
	await expect.poll(() => heard("currentTime")).toBeCloseTo(21.25, 3);
	expect(await heard("paused")).toBe(true);
	await page.locator("#speed").selectOption("1.5");
	expect(await heard("playbackRate")).toBe(1.5);
	const sound = page.getByRole("button", { name: "音", exact: true });
	await sound.click();
	await expect(sound).toHaveAttribute("aria-pressed", "false");
	expect(await heard("muted")).toBe(true);
	await sound.click();
	expect(await heard("muted")).toBe(false);
	await page.locator("#start").click();
	await expect.poll(() => heard("paused")).toBe(false);
	await expect.poll(() => secondOf(page)).toBeGreaterThan(21.5);
	await page.locator("#start").click();
	expect(await heard("paused")).toBe(true);
	await at(page, (await heard("currentTime")) as number);
});

test("試写で Studio とは別のエピソード一覧を作らない", async ({ page }) => {
	const index = join(root, "verification-reports/theater/index.js");
	const modified = () => statSync(index, { throwIfNoEntry: false })?.mtimeMs;
	const before = modified();
	await open(page, false);
	expect(modified()).toBe(before);
	const url = new URL(page.url());
	url.hash = "";
	const requests: string[] = [];
	page.on("request", (request) => requests.push(request.url()));
	await page.goto(url.href);
	await expect(
		page.getByText("Studio の「エピソード一覧」から作品を選んでください。"),
	).toBeVisible();
	await expect(page.locator("main a")).toHaveCount(0);
	expect(requests).not.toContain(new URL("index.js", url).href);
});

test("both episode formats open offline in the same player", async ({
	page,
}) => {
	const base = join(root, "verification-reports/theater");
	const entries = ["film/ai-history", "sound/which-light"];
	test.skip(
		!entries.every((key) => existsSync(join(base, key + ".js"))),
		"ready episodes are local to the theater",
	);
	// Opening the complete works warms every shot on each of their stages.
	test.setTimeout(540_000);
	await page.context().setOffline(true);
	page.on("pageerror", (error) => issues.push(error.message));
	const requests: string[] = [];
	page.on("request", (request) => {
		if (/^https?:/.test(request.url())) issues.push(request.url());
		requests.push(request.url());
	});
	const url = playURL(root, "film", "ai-history").split("#")[0]!;
	for (const key of entries) {
		const info = await infoOf(join(base, key + ".js"));
		requests.length = 0;
		await page.goto(url + "#" + key);
		await expect(page).toHaveTitle(info!.title, { timeout: 30000 });
		await expect(page.locator("#start")).toBeEnabled({ timeout: 240_000 });
		expect(page.url()).toBe(url + "#" + key);
		expect(
			requests.filter((path) => /theater\/(film|sound)\//.test(path)),
		).toEqual([new URL(key + ".js", url).href]);
		await expect(page.locator("#start")).toHaveText("再生");
		await page.locator("#second").fill("8.5");
		await expect.poll(() => secondOf(page)).toBeCloseTo(8.5, 1);
		await page.goto("about:blank");
	}
});
