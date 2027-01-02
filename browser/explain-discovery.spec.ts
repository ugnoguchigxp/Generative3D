import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { bindFiles, type modules, freePages } from "../scripts/explain/build";
import { offline } from "../scripts/explain/offline";
import { negotiate } from "../scripts/explain/discovery";
import { catalogSearch } from "../scripts/explain/search";
const folder = join(
	process.cwd(),
	"verification-reports/explain-discovery-2026-12-29",
);
test.use({
	launchOptions: { args: ["--mute-audio", "--enable-unsafe-swiftshader"] },
	viewport: { width: 1360, height: 850 },
	serviceWorkers: "block",
});
let build: Awaited<ReturnType<typeof modules>>;
test.beforeAll(async () => {
	mkdirSync(folder, { recursive: true });
	build = JSON.parse(
		execFileSync(
			"bun",
			[
				"-e",
				'import {modules,standalone} from "./scripts/explain/build";await standalone();console.log(JSON.stringify(await modules()))',
			],
			{ encoding: "utf8", maxBuffer: 4 * 1024 * 1024 },
		),
	);
});
async function ask(page: Page, q: string) {
	const input = page.locator("textarea");
	await input.fill(q);
	await input.press("Enter");
	await expect(page.locator("#send")).toHaveAttribute("aria-label", "送信", {
		timeout: 18000,
	});
}
async function capture(page: Page, name: string) {
	await page.evaluate(() => document.fonts.ready.then(() => true));
	await sharp(await page.screenshot())
		.webp({ quality: 86 })
		.toFile(join(folder, name + ".webp"));
}
async function view(page: Page, name: string, expected: string) {
	await expect(page.locator("#sceneTitle")).toContainText(expected);
	await expect(page.locator("#space")).toBeVisible();
	const data = await page
		.locator("#space")
		.screenshot({ animations: "disabled" });
	const stats = await sharp(data).stats();
	expect.soft(stats.channels[0]!.stdev, name).toBeGreaterThan(3);
	await sharp(data)
		.resize({ width: 480 })
		.webp()
		.toFile(join(folder, name + ".webp"));
}
function errorsOf(page: Page) {
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("console", (e) => {
		if (e.type() === "error" && !e.text().includes("favicon"))
			errors.push(e.text().slice(0, 300));
	});
	return errors;
}
const sample =
	"若手の男性弁護士は、証人に対して矛盾を突きつけて、裁判所の全員が驚く、証人はひどく取り乱すシーン";
for (const canvas of [false, true])
	test(
		(canvas ? "Canvas" : "Artifact") +
			" ・ 一文のサンプルは入力だけ。編集してから送信できる",
		async ({ page }) => {
			const errors = errorsOf(page);
			const sent: string[] = [];
			await page.exposeFunction("exploreExplain", (input: string) => {
				sent.push(JSON.parse(input).question);
				return {
					choices: [],
					raw: JSON.stringify({
						kind: "unsupported",
						version: 1,
						reason: "unavailable",
						capability: "other",
					}),
				};
			});
			if (canvas) await page.setViewportSize({ width: 390, height: 844 });
			await page.goto(await bindFiles(page, canvas, build));
			const field = page.locator("textarea");
			const example = page.locator("#examples button");
			await expect(example).toHaveText([sample]);
			await expect(example).toBeInViewport({ ratio: 1 });
			await expect(field).toHaveValue("");
			await expect(page.locator("#rail")).toBeHidden();
			await expect(page.locator("#picker")).toBeHidden();
			await expect(page.locator("#send")).toBeDisabled();
			await capture(page, canvas ? "chat-phone" : "chat");
			await example.click();
			await expect(field).toBeFocused();
			await expect(field).toHaveValue(sample);
			await expect(page.locator("#turns")).toBeEmpty();
			await expect(page.locator("#send")).toBeEnabled();
			await expect(field).toBeInViewport({ ratio: 1 });
			expect(
				await field.evaluate(
					(e: HTMLTextAreaElement) => e.scrollHeight <= e.clientHeight + 1,
				),
			).toBe(true);
			await field.press("Shift+Enter");
			await page.keyboard.insertText("俯瞰で");
			await expect(field).toHaveValue(sample + "\n俯瞰で");
			expect(sent).toEqual([]);
			await page.click("#send");
			await expect(page.locator(".user")).toHaveText([sample + "\n俯瞰で"]);
			await expect(page.locator("#send")).toHaveAttribute("aria-label", "送信");
			await expect(page.locator(".answer")).toHaveText([
				"この質問に必要な計算や素材は未対応です。",
			]);
			expect(sent).toEqual([sample + "\n俯瞰で"]);
			await expect(page.locator("#rail")).toBeHidden();
			await expect(example).toBeHidden();
			await field.fill("下書き");
			await page.click("#newChat");
			await expect(example).toBeVisible();
			await expect(field).toHaveValue("");
			await page.click("#tools");
			await expect(page.locator("#recent button")).toBeInViewport();
			await page.click("#recent button");
			await expect(field).toHaveValue("下書き");
			await expect(page.locator(".user")).toHaveCount(1);
			expect(sent).toHaveLength(1);
			expect(errors).toEqual([]);
		},
	);
test("新しいチャットに前の条件を持ち込まず、ツールから会話と実験を開き直す", async ({
	page,
}) => {
	const errors = errorsOf(page);
	await page.goto(await bindFiles(page, false, build));
	await ask(page, "12枚と24枚の歯車の回転比は？");
	await expect(page.locator("#readings")).toContainText("-0.5");
	await page.fill("textarea", "続きの質問");
	await page.click("#newChat");
	await expect(page.locator("#sample")).toBeVisible();
	await expect(page.locator("#rail")).toBeHidden();
	await ask(page, "中央の橋を外して");
	await expect(page.locator("#summary")).toContainText("6本");
	await page.click("#tools");
	await page
		.locator("#recent")
		.getByText("12枚と24枚の歯車の回転比は？")
		.click();
	await expect(page.locator("#readings")).toContainText("-0.5");
	await expect(page.locator("textarea")).toHaveValue("続きの質問");
	await page.click("#tools");
	await page.locator("#recent").getByText("七つの橋").click();
	await expect(page.locator("#summary")).toContainText("6本");
	await expect(page.locator("textarea")).toHaveValue("");
	expect(errors).toEqual([]);
});
test("対話版のコールド起動、表と立体、同じCanvasの移動、復帰、素材の選択取得", async ({
	page,
}) => {
	test.setTimeout(120000);
	const errors = errorsOf(page);
	const requests: string[] = [];
	page.on("request", (r) => requests.push(r.url()));
	const url = await bindFiles(page, false, build);
	await page.goto(url);
	await page.click("#explore");
	await capture(page, "home");
	const initial = requests.slice();
	const meter = (stage: string) => ({
		stage,
		scriptBytes: build
			.filter((m) => requests.includes(new URL(m.path, url).href))
			.reduce((n, m) => n + Buffer.byteLength(m.body), 0),
		files: requests.map((f) => new URL(f).pathname),
	});
	const stages = [meter("initial")];
	expect(initial.filter((v) => v.endsWith(".glb"))).toHaveLength(0);
	await ask(page, "12枚と24枚の歯車の回転比は？");
	await expect(page.locator("#readings")).toContainText("-0.5");
	expect(requests).toEqual(initial);
	await page.locator("#actions button").filter({ hasText: "歯車対" }).click();
	await view(page, "pair", "歯車対");
	const node = await page.locator("#space").elementHandle();
	const count = requests.length;
	stages.push(meter("pair"));
	await page.click("[data-mode=canvas]");
	await expect(page.locator("#messages #space")).toBeVisible();
	expect(
		await node!.evaluate((el) => el === document.getElementById("space")),
	).toBe(true);
	expect(requests).toHaveLength(count);
	await ask(page, "大きい方を36枚にして前と比べて");
	await expect(page.locator("#readings")).toContainText("-0.33333");
	await expect(page.locator("#readings .value")).toHaveCount(2);
	await capture(page, "pair-canvas");
	stages.push(meter("comparison"));
	await ask(page, "大きい方を48枚にして");
	await page.click("#back");
	await expect(page.locator("#readings .value")).toHaveCount(2);
	await page.click("#fold");
	await page.locator(".saved").nth(1).click();
	await expect(page.locator("#readings .value")).toHaveCount(2);
	await page.click("[data-mode=artifact]");
	await ask(page, "大きい方を48枚にして");
	await ask(page, "横から見たい");
	await ask(page, "前と比べて");
	await expect(page.locator("#readings .value")).toHaveText([/36枚/, /48枚/]);
	await ask(page, "マグカップの隣にやかんを置いて");
	await view(page, "desk", "やかん");
	await page.click("#actions button:has-text('取っ手を外す')");
	await page.click("#actions button:has-text('上から')");
	await page.click("#actions button:has-text('満たす')");
	await view(page, "tea", "マグ");
	await page.click("#fold");
	await page.click("#reopen");
	await expect(page.locator("#space")).toBeVisible();
	await expect(page.locator("#send")).toHaveAttribute("aria-label", "送信");
	await expect(page.locator("#actions")).toContainText("取っ手を付ける");
	await expect(page.locator("#actions")).toContainText("空にする");
	await expect(
		page.locator("#actions button:has-text('上から')"),
	).toHaveAttribute("aria-pressed", "true");
	expect(requests.some((r) => r.endsWith(".glb"))).toBe(false);
	stages.push(meter("desk"));
	await ask(page, "旅客機を外から見たい");
	await expect(page.locator(".user").last()).toContainText("旅客機");
	await expect(page.locator(".answer").last()).toContainText("機体");
	await view(page, "flight", "旅客機");
	stages.push(meter("flight"));
	await ask(page, "操縦室に入って");
	await view(page, "inside", "操縦室");
	await ask(page, "七つの橋の街を立体で見たい");
	await view(page, "map", "七つの橋");
	for (const label of ["地図", "七本", "六本", "七本"]) {
		await page.locator("#actions").getByText(label, { exact: true }).click();
		await expect(
			page.locator("#actions").getByText(label, { exact: true }),
		).toHaveAttribute("aria-pressed", "true");
	}
	expect(
		requests.filter((r) => r.endsWith(".glb")).map((r) => r.split("/").at(-1)),
	).toEqual([
		"airliner.glb",
		"bridges-walk.glb",
		"bridges-town.glb",
		"bridges-lines.glb",
	]);
	stages.push(meter("map"));
	writeFileSync(join(folder, "requests.json"), JSON.stringify(stages));
	expect(errors).toEqual([]);
});
test("単体HTML、開閉の三時点、比較・聞き返し、駅と滝の視点、狭い画面", async ({
	page,
}) => {
	test.setTimeout(120000);
	const errors = errorsOf(page);
	page.on("request", (r) => {
		if (!r.url().startsWith("file:")) errors.push(r.url());
	});
	await page.goto(pathToFileURL(join(freePages, "artifact.html")).href);
	await ask(page, "船が通るとき、なぜ道路を持ち上げるの？");
	await expect(page.locator(".answer").last()).toContainText("模式図");
	await capture(page, "clearance");
	await ask(page, "鋼の跳ね橋を立体で見たい");
	await view(page, "bridge", "鋼の跳ね橋");
	await ask(page, "上から見たい");
	await ask(page, "橋を開いて");
	await expect(page.locator("#readings")).toContainText("進入禁止");
	await ask(page, "木の橋と比べて");
	for (const [p, second] of [
		[0, "0.0"],
		[0.5, "3.5"],
		[1, "7.0"],
	] as const) {
		await page.locator("#scrub").evaluate((input, t) => {
			(input as HTMLInputElement).value = String(t);
			input.dispatchEvent(new Event("input"));
		}, p);
		await expect(page.locator("#moment")).toContainText(second);
		await expect(page.locator("#readings .value")).toHaveText([
			new RegExp(p * 100 + "%"),
			new RegExp(p * 100 + "%"),
		]);
		if (p === 0.5) await capture(page, "both");
	}
	await ask(page, "この川の橋を一度ずつ渡れる？");
	await expect(page.locator(".answer").last()).toContainText("地点");
	await expect(page.locator("#readings .value")).toHaveCount(2);
	await ask(page, "昔と今の駅のホームを比べたい");
	await view(page, "station", "駅のホーム");
	await ask(page, "改札から見たい");
	await view(page, "hall", "改札");
	await ask(page, "滝つぼに近づいて");
	await view(page, "waterfall", "滝つぼ");
	await expect(page.locator("#motion")).toBeVisible();
	await ask(page, "ここから上を見たい");
	await view(page, "up", "滝つぼ");
	await ask(page, "木箱を見せて");
	await view(page, "chest", "木箱");
	await page.setViewportSize({ width: 390, height: 844 });
	await page.click("[data-mode=canvas]");
	await ask(page, "廊下の経路 玄関-教室 教室-図書室 図書室-玄関");
	await expect(page.locator("#readings")).toContainText("3地点");
	await capture(page, "phone");
	await ask(page, "人参 90 120 円、芋 140 110 円 の差を棒グラフで");
	await expect(page.locator("#readings")).toContainText("2項目");
	expect(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= innerWidth,
		),
	).toBe(true);
	await expect(page.locator("textarea")).toBeInViewport();
	expect(errors).toEqual([]);
});
test("具体名で検索CLIを呼び、説明から取っ手を選び、追加検索した道具と並べる", async ({
	page,
}) => {
	test.skip(
		!existsSync("verification-reports/part-search-2026-12-30/parts.sqlite"),
		"ローカルの部品索引が必要",
	);
	const terms: string[][] = [];
	const find = catalogSearch(new AbortController().signal, true);
	await page.exposeFunction("exploreExplain", (input: string) =>
		negotiate(
			input,
			async (_, data) => {
				const [state, details] = data
					.split("\n")
					.map((line) => JSON.parse(line));
				if (state.mustFind)
					return JSON.stringify({
						find: ["湯呑", "マグカップ"],
						destination: { topic: "free", start: "initial" },
						intent: {
							mode: "observe",
							effects: [],
							nodes: [
								{ id: "cup", key: "mug", values: { ear: "none" } },
								{ id: "pot", key: "kettle" },
							],
						},
					});
				const cup = details.candidates.find(
					(v: { key: string }) => v.key === "mug",
				);
				expect(cup.note).toContain("取っ手");
				if (state.canFind)
					return JSON.stringify({ find: ["やかん"], inspect: [cup.choice] });
				const kettle = details.candidates.find(
					(v: { key: string }) => v.key === "kettle",
				);
				expect(kettle.note).toContain("注");
				return JSON.stringify({
					proposal: {
						kind: "compose",
						version: 1,
						nodes: [
							{ id: "cup", choice: cup.choice, values: { ear: "none" } },
							{ id: "pot", choice: kettle.choice },
						],
						steps: [{ show: ["cup", "pot"], focus: "reason" }],
					},
				});
			},
			(names, ms) => {
				terms.push(names);
				return find(names, ms);
			},
		),
	);
	await page.goto(await bindFiles(page, false, build));
	await ask(page, "取っ手のないお茶の器とお湯を注ぐ道具を並べて");
	expect(terms).toEqual([["湯呑", "マグカップ"], ["やかん"]]);
	await expect(page.locator("#notice")).toContainText("全文検索");
	await expect(page.locator(".answer").last()).toContainText("取っ手なし");
	await expect(page.locator("#sceneTitle")).toContainText("やかん");
	await expect(page.locator("#space")).toBeVisible();
});

test("AIを待つ間に直接操作、遅着を棄却。切替だけなら採用", async ({ page }) => {
	let held: ((p: unknown) => void) | undefined;
	let delayed = false;
	await page.exposeFunction("exploreExplain", (input: string | null) => {
		if (!input) return null;
		const inquiry = JSON.parse(input);
		const original = offline(inquiry);
		const proposal = JSON.parse(original.raw);
		const intent = inquiry.current
			? {
					mode: "change",
					effects: [
						{
							op: "set",
							target: { via: "id", id: "drive" },
							field: "others",
							value: 36,
						},
					],
				}
			: {
					mode: "observe",
					effects: [],
					nodes: [
						{ id: "drive", key: "ratio", values: { teeth: 12, others: 24 } },
						{ id: "table", key: "table", from: "drive" },
						{ id: "pair", key: "pair", from: "drive" },
					],
					shows: [["table"], ["pair"]],
				};
		const packet = {
			choices: original.choices,
			plan: JSON.stringify({
				find: ["部品"],
				destination: {
					topic: "free",
					start: inquiry.current ? "current" : "initial",
				},
				intent,
			}),
			raw: JSON.stringify({ proposal }),
		};
		if (delayed)
			return new Promise((resolve) => {
				held = () => resolve(packet);
			});
		return packet;
	});
	await page.goto(await bindFiles(page, true, build));
	await ask(page, "歯車を12枚と24枚にして");
	delayed = true;
	for (const label of ["駆動側", "従動側", "形式"]) {
		held = undefined;
		await page.fill("textarea", "大きい方を36枚にして");
		await page.press("textarea", "Enter");
		await expect.poll(() => !!held).toBe(true);
		if (label === "形式") await page.click("[data-mode=artifact]");
		else {
			const field = page.locator("#actions").getByLabel(label);
			await field.fill(label === "駆動側" ? "14" : "28");
			await field.blur();
		}
		(held as unknown as () => void)();
		await expect(page.locator("#send")).toHaveAttribute("aria-label", "送信");
		await expect(page.locator("#readings")).toContainText(
			label === "形式" ? "36枚" : label === "駆動側" ? "24枚" : "28枚",
		);
	}
});
test("視点の回答を待つ間に進んだ開閉を巻き戻したり止めたりしない", async ({
	page,
}) => {
	const errors = errorsOf(page);
	let respond: (() => void) | undefined;
	await page.exposeFunction("exploreExplain", (input: string) => {
		const { current, base } = JSON.parse(input);
		if (!current)
			return {
				choices: ["chest"],
				plan: JSON.stringify({
					find: ["木箱"],
					destination: { topic: "free", start: "initial" },
					intent: {
						mode: "observe",
						effects: [],
						nodes: [{ id: "box", key: "chest" }],
					},
				}),
				raw: JSON.stringify({
					proposal: {
						kind: "compose",
						version: 1,
						nodes: [{ id: "box", choice: "c1" }],
						steps: [{ show: ["box"], focus: "reason" }],
					},
				}),
			};
		return new Promise((resolve) => {
			respond = () =>
				resolve({
					route: "current",
					choices: [],
					raw: JSON.stringify({
						destination: { topic: "free", start: "current" },
						intent: {
							mode: "observe",
							effects: [
								{
									op: "view",
									target: { via: "id", id: "box" },
									value: "above",
								},
							],
						},
						proposal: {
							kind: "edit",
							version: 1,
							base,
							changes: [{ target: "box", view: "above" }],
						},
					}),
				});
		});
	});
	await page.clock.install({ time: 0 });
	await page.goto(await bindFiles(page, false, build));
	await ask(page, "木箱を見せて");
	await expect(page.locator("#startMotion")).toBeVisible();
	await page.clock.pauseAt(60_000);
	await page
		.locator("#startMotion")
		.evaluate((el: HTMLButtonElement) => el.click());
	const progress = async () => Number(await page.inputValue("#scrub"));
	await page.clock.fastForward(250);
	const sent = await progress();
	await page.fill("textarea", "上から見たい");
	await page.press("textarea", "Enter");
	await expect.poll(() => !!respond).toBe(true);
	await page.clock.fastForward(600);
	const advanced = await progress();
	expect(advanced).toBeGreaterThan(sent);
	respond!();
	await expect(
		page.locator("#actions").getByText("上から", { exact: true }),
	).toHaveAttribute("aria-pressed", "true");
	expect(await progress()).toBe(advanced);
	await page.clock.fastForward(300);
	expect(await progress()).toBeGreaterThan(advanced);
	await page.clock.fastForward(1500);
	expect(await progress()).toBe(1);
	await expect(page.locator("#startMotion")).toHaveAttribute(
		"aria-label",
		"再生",
	);
	expect(errors).toEqual([]);
});
test("取得失敗・再試行・展開中の取消と50回の開閉", async ({ page }) => {
	test.setTimeout(120000);
	await page.goto(await bindFiles(page, false, build));
	await ask(page, "12枚と24枚の歯車の回転比は？");
	const target = "**/models/airliner.glb";
	await page.route(target, (r) => r.abort(), { times: 1 });
	await ask(page, "旅客機を外から見たい");
	await expect(page.locator("#readings")).toContainText("-0.5");
	await page.getByRole("button", { name: "再試行" }).click();
	await expect(page.locator("#sceneTitle")).toContainText("旅客機");
	const waiting = page.waitForRequest("**/models/bridges-walk.glb");
	let finish: () => void = () => {};
	const gate = new Promise<void>((resolve) => {
		finish = resolve;
	});
	await page.route(
		"**/models/bridges-walk.glb",
		async (r) => {
			await gate;
			await r.fallback();
		},
		{ times: 1 },
	);
	await page.fill("textarea", "七つの橋の街を立体で見たい");
	await page.press("textarea", "Enter");
	await waiting;
	await page.click("#send");
	finish();
	await expect(page.locator("textarea")).toHaveValue(
		"七つの橋の街を立体で見たい",
	);
	await expect(page.locator("#sceneTitle")).toContainText("旅客機");
	await ask(page, "マグカップを見せて");
	await expect(page.locator("#sceneTitle")).toContainText("マグ");
	const count = await page.evaluate(async () => {
		const ready = () =>
			new Promise<void>((resolve) => {
				const tick = () =>
					document.getElementById("send")!.ariaLabel === "送信"
						? resolve()
						: requestAnimationFrame(tick);
				tick();
			});
		for (let i = 0; i < 50; i++) {
			document.getElementById("fold")!.click();
			const restore = Array.from(
				document.querySelectorAll<HTMLButtonElement>("#turns .saved"),
			).at(-1)!;
			restore.click();
			await ready();
		}
		return document.querySelectorAll("#lab #space").length;
	});
	expect(count).toBe(1);
	await expect(page.locator("#space")).toBeVisible();
	await expect(page.locator("#notice")).toBeHidden();
});
test("直接変更の所要時間と歯車の二面再生を計測", async ({ page }) => {
	test.setTimeout(90000);
	await page.setViewportSize({ width: 1920, height: 1080 });
	await page.goto(await bindFiles(page, true, build));
	await ask(page, "12枚と24枚の歯車を立体で");
	await ask(page, "大きい方を36枚にして前と比べて");
	await expect(page.locator("#readings .value")).toHaveCount(2);
	const result = await page.evaluate(async () => {
		const next = () =>
			new Promise<void>((r) => requestAnimationFrame(() => r()));
		const seek = document.getElementById("scrub") as HTMLInputElement;
		const times: number[] = [];
		for (let i = 0; i < 100; i++) {
			const from = performance.now();
			seek.value = String(i / 100);
			seek.dispatchEvent(new Event("input"));
			await next();
			times.push(performance.now() - from);
		}
		const canvas = document.getElementById("space") as HTMLCanvasElement;
		canvas.style.cssText = "position:fixed;inset:0;width:1920px;height:1080px";
		seek.value = "0";
		seek.dispatchEvent(new Event("input"));
		await next();
		let count = 0;
		const gl = canvas.getContext("webgl2")!;
		const draw = gl.drawElements.bind(gl);
		let drawn = false;
		gl.drawElements = (...args) => {
			drawn = true;
			draw(...args);
		};
		const start = performance.now();
		document.getElementById("startMotion")!.click();
		while (performance.now() - start < 2200) {
			await next();
			if (drawn) count++;
			drawn = false;
		}
		const fps = (count * 1000) / (performance.now() - start);
		gl.drawElements = draw;
		const debug = gl.getExtension("WEBGL_debug_renderer_info");
		return {
			renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null,
			p95: times.sort((a, b) => a - b)[94],
			fps,
			width: canvas.width,
			height: canvas.height,
		};
	});
	writeFileSync(join(folder, "performance.json"), JSON.stringify(result));
	expect(result.width).toBe(1920);
	expect(result.height).toBe(1080);
	expect(result.fps).toBeGreaterThan(0);
});
test("カメラは両表示と比較面で同期し、視点だけを戻せる", async ({ page }) => {
	const errors = errorsOf(page);
	const requests: string[] = [];
	page.on("request", (r) => requests.push(r.url()));
	await page.goto(await bindFiles(page, true, build));
	await ask(page, "12枚と24枚の歯車の回転比は？");
	await expect(page.locator("#cameraTools")).toBeHidden();
	await page.getByRole("button", { name: /歯車対/ }).click();
	await expect(page.locator("#space")).toBeVisible();
	await ask(page, "大きい方を36枚にして前と比べて");
	await expect(page.locator("#readings .value")).toHaveCount(2);
	const space = page.locator("#space"),
		zoom = page.locator("#magnification");
	await space.scrollIntoViewIfNeeded();
	await expect(zoom).toHaveText("100%");
	const count = requests.length;
	const box = (await space.boundingBox())!;
	const x = box.x + box.width * 0.25,
		y = box.y + box.height * 0.45;
	const halves = async () => {
		const image = await space.screenshot();
		const { width: w, height: h } = await sharp(image).metadata();
		return Promise.all(
			[0, 1].map((i) =>
				sharp(image)
					.extract({
						left: Math.floor(w! * (0.08 + 0.5 * i)),
						top: Math.floor(h! * 0.2),
						width: Math.floor(w! * 0.34),
						height: Math.floor(h! * 0.6),
					})
					.raw()
					.toBuffer(),
			),
		);
	};
	const before = await halves();
	await page.mouse.move(x, y);
	expect(
		await space.evaluate((el) =>
			el.dispatchEvent(
				new WheelEvent("wheel", { deltaY: 40, cancelable: true }),
			),
		),
	).toBe(true);
	await page.mouse.down();
	await page.mouse.move(x + 65, y + 40, { steps: 5 });
	await page.mouse.up();
	const after = await halves();
	for (const i of [0, 1]) expect(after[i]!.equals(before[i]!)).toBe(false);
	await expect(space).toBeFocused();
	await page.mouse.wheel(0, -140);
	await expect(zoom).toHaveText("125%");
	await page.keyboard.down("Shift");
	await page.mouse.down();
	await page.mouse.move(x + 100, y + 21, { steps: 4 });
	await page.mouse.up();
	await page.keyboard.up("Shift");
	await capture(page, "camera-canvas");
	async function camera() {
		await page.click("#inspect");
		const offset = JSON.parse(await page.locator("dialog pre").innerText())
			.state.camera;
		await page.click("#close");
		return offset;
	}
	const offset = await camera();
	expect(offset.yaw).not.toBe(0);
	expect(offset.pitch).not.toBe(0);
	expect(offset.x).toBeGreaterThan(0);
	expect(offset.y).toBeLessThan(0);
	await page.click("[data-mode=artifact]");
	await expect(page.locator("#rail #space")).toBeVisible();
	expect(await camera()).toEqual(offset);
	await page.click("#fold");
	await page.click("#reopen");
	await expect(space).toBeVisible();
	expect(await camera()).toEqual(offset);
	await page.click("#resetView");
	await expect(zoom).toHaveText("100%");
	expect(await camera()).toBeUndefined();
	await expect(page.locator("#readings .value")).toHaveText([/24枚/, /36枚/]);
	await space.press("ArrowLeft");
	await space.press("=");
	await expect(zoom).toHaveText("125%");
	await capture(page, "camera-artifact");
	await space.press("0");
	await expect(page.locator("#resetView")).toBeDisabled();
	await page.click("#zoomIn");
	await expect(zoom).toHaveText("125%");
	await page.locator("#actions button").filter({ hasText: "横から" }).click();
	await expect(zoom).toHaveText("100%");
	expect(requests).toHaveLength(count);
	expect(errors).toEqual([]);
});

test.describe("タッチでのカメラ操作", () => {
	test.use({
		hasTouch: true,
		isMobile: true,
		viewport: { width: 390, height: 844 },
	});
	test("2本指の拡大と1本指の縦スクロールを区別する", async ({ page }) => {
		const errors = errorsOf(page);
		await page.goto(pathToFileURL(join(freePages, "canvas.html")).href);
		await ask(page, "マグカップの隣にやかんを置いて");
		const space = page.locator("#space");
		await space.scrollIntoViewIfNeeded();
		await expect(page.locator("#touchLook")).toBeVisible();
		const client = await page.context().newCDPSession(page);
		const box = (await space.boundingBox())!;
		const x = Math.round(box.x + box.width / 2),
			y = Math.round(box.y + box.height * 0.45);
		const send = (
			type: "touchStart" | "touchMove" | "touchEnd",
			...points: [number, number][]
		) =>
			client.send("Input.dispatchTouchEvent", {
				type,
				touchPoints: points.map(([dx, dy], id) => ({
					x: x + dx,
					y: y + dy,
					id,
				})),
			});
		await send("touchStart", [-40, 0], [40, 0]);
		await send("touchMove", [-60, 0], [60, 0]);
		await send("touchEnd");
		await expect(page.locator("#magnification")).toHaveText("150%");
		await page.tap("#resetView");
		await page.tap("#touchLook");
		await expect(page.locator("#touchLook")).toHaveAttribute(
			"aria-pressed",
			"true",
		);
		await send("touchStart", [0, 0]);
		await send("touchMove", [0, 52]);
		await send("touchEnd");
		await expect(page.locator("#resetView")).toBeEnabled();
		await capture(page, "camera-phone");
		await page.tap("#touchLook");
		await page.tap("#resetView");
		await send("touchStart", [0, 0]);
		await send("touchMove", [0, -60]);
		await send("touchEnd");
		await expect(page.locator("#resetView")).toBeDisabled();
		expect(errors).toEqual([]);
	});
});
test("跳ね橋の比較と単独表示で、開閉中も両岸と可動部が見える", async ({
	page,
}) => {
	test.setTimeout(90000);
	const errors = errorsOf(page);
	await page.setViewportSize({ width: 1760, height: 960 });
	await page.goto(pathToFileURL(join(freePages, "artifact.html")).href);
	const frame = async (name: string, t: number) => {
		await page.locator("#scrub").evaluate((el, p) => {
			(el as HTMLInputElement).value = String(p);
			el.dispatchEvent(new Event("input"));
		}, t);
		await page.mouse.move(5, 5);
		const data = await page.locator("#space").screenshot();
		// Leave the navy background visible around all four sides, including at full lift.
		const {
			data: pixels,
			info: { width: w, height: h, channels },
		} = await sharp(data).raw().toBuffer({ resolveWithObject: true });
		const red = (x: number, y: number) => pixels[(y * w + x) * channels]!;
		let edge = 0;
		for (let x = 3; x < w - 3; x++)
			edge = Math.max(edge, red(x, 3), red(x, h - 4));
		for (let y = 3; y < h - 3; y++)
			edge = Math.max(edge, red(3, y), red(w - 4, y));
		expect.soft(edge, name).toBeLessThan(60);
		await sharp(data)
			.webp({ quality: 93 })
			.toFile(join(folder, name + ".webp"));
		return data;
	};
	await ask(page, "鋼と木の跳ね橋を比べたい");
	await expect(page.locator("#readings .value")).toHaveCount(2);
	const down = await frame("bridges-down", 1);
	const halfway = await frame("bridges-half", 0.5);
	const up = await frame("bridges-up", 0);
	expect(down.equals(halfway)).toBe(false);
	expect(up.equals(halfway)).toBe(false);
	await ask(page, "鋼の跳ね橋を立体で見たい");
	await frame("steel", 1);
	await frame("steel-lift", 0.42);
	await page.click("#actions button:has-text('横から')");
	await frame("steel-side", 0);
	await ask(page, "木製の跳ね橋を見たい");
	await frame("dutch", 1);
	await frame("dutch-lift", 0.42);
	await frame("dutch-up", 0);
	await page.click("[data-mode=canvas]");
	await frame("dutch-chat", 0.5);
	await page.click("#actions button:has-text('横から')");
	await frame("dutch-side", 0);
	expect(errors).toEqual([]);
});

test("自由質問と実験を往復する。仮定と失敗は元の表示を維持する", async ({
	page,
}) => {
	let calls = 0;
	let mode = "simulate";
	const lesson = () => ({
		choices: ["town"],
		plan: JSON.stringify({
			find: ["橋"],
			destination: { topic: "town", start: "initial" },
			intent: {
				mode,
				effects: [{ op: "remove", target: { via: "id", id: "e" } }],
			},
		}),
		raw: JSON.stringify({ proposal: { ops: [{ op: "remove", value: "e" }] } }),
	});
	await page.exposeFunction("exploreExplain", () => {
		calls++;
		return lesson();
	});
	const fresh = (key: string) => ({
		choices: [key],
		plan: JSON.stringify({
			find: ["対象"],
			destination: { topic: "free", start: "initial" },
			intent: { mode: "observe", effects: [], nodes: [{ id: "a", key }] },
		}),
		raw: JSON.stringify({
			proposal: {
				kind: "compose",
				version: 1,
				nodes: [{ id: "a", choice: "c1" }],
				steps: [{ show: ["a"], focus: "reason" }],
			},
		}),
	});
	let key = "airliner";
	await page.exposeFunction("askExplain", () => {
		calls++;
		return JSON.stringify({ packet: fresh(key) });
	});
	await page.goto(await bindFiles(page, false, build));
	await ask(page, "中央を外した場合は？");
	await expect(page.locator(".answer").last()).toContainText("仮定");
	await expect(page.locator("#explore")).toHaveAttribute(
		"aria-pressed",
		"true",
	);
	mode = "change";
	await ask(page, "中央を外して");
	await expect(page.locator("#summary")).toContainText("6本");
	await ask(page, "飛行機");
	await expect(page.locator("#summary")).toContainText("6本");
	key = "mug";
	await ask(page, "マグを見せて");
	await expect(page.locator("#space")).toBeVisible();
	await expect(page.locator("#sceneTitle")).toContainText("マグ");
	await page.click("#tools");
	await page.click("[data-topic=town]");
	await expect(page.locator("#summary")).toContainText("6本");
	expect(calls).toBe(4);
});
