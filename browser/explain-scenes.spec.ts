import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import { bindFiles, freePages, type modules } from "../scripts/explain/build";
import { bindLibrary } from "../scripts/explain/library";
import { negotiate } from "../scripts/explain/discovery";
const folder = join(
	process.cwd(),
	"verification-reports/explain-scenes-2026-12-31",
);
test.use({
	launchOptions: { args: ["--mute-audio", "--enable-unsafe-swiftshader"] },
	viewport: { width: 1360, height: 850 },
	serviceWorkers: "block",
});
let build: Awaited<ReturnType<typeof modules>>;
test.beforeAll(() => {
	mkdirSync(folder, { recursive: true });
	build = JSON.parse(
		execFileSync(
			"bun",
			[
				"-e",
				'import {modules,standalone} from "./scripts/explain/build";await standalone();console.log(JSON.stringify(await modules()))',
			],
			{ encoding: "utf8", maxBuffer: 6 * 1024 * 1024 },
		),
	);
});
async function openCourt(page: Page) {
	await page.click("#tools");
	await page.locator("#sets [data-template='courtroom@1']").click();
}
async function capture(page: Page, name: string) {
	await expect(page.locator("#status3d")).toBeHidden();
	await sharp(await page.screenshot())
		.webp({ quality: 89 })
		.toFile(join(folder, name + ".webp"));
}
test("演出を変更して舞台・配役・撮影を別々に編集できる", async ({ page }) => {
	test.setTimeout(100000);
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	await page.goto(pathToFileURL(join(freePages, "artifact.html")).href);
	await page.click("#sample");
	await page.click("#send");
	const seek = async (at: string) => {
		await page.locator("#scrub").fill(at);
		await expect(page.locator("#scrub")).toHaveValue(at);
	};
	const more = async () => {
		const b = page.getByRole("button", { name: "その他の操作" });
		if ((await b.getAttribute("aria-expanded")) !== "true") await b.click();
	};
	const info = async () => {
		await expect(page.locator("#status3d")).toBeHidden();
		await page.click("#inspect");
		const s = JSON.parse(await page.locator("dialog pre").innerText()).state
			.scene;
		await page.keyboard.press("Escape");
		return s;
	};
	await expect(page.locator("#space")).toBeVisible();
	await seek("0.25");
	await more();
	await page.getByText("間を置いて提示", { exact: true }).click();
	await expect(page.locator("#length")).not.toHaveText("7 秒");
	await seek("0.36");
	const initial = await info();
	expect(initial.staging.events).toHaveLength(12);
	await capture(page, "direct-recoil");
	await more();
	await page.getByText("西部の町へ", { exact: true }).click();
	await expect(page.locator("#sceneTitle")).toHaveText("西部の町の公開裁判");
	await seek("0.5");
	const west = await info();
	expect(west.staging).toEqual({
		...initial.staging,
		stage: "frontier",
	});
	await capture(page, "direct-west");
	await seek("0.21");
	await capture(page, "direct-lawyer");
	await more();
	await page.getByLabel("人物を選択").selectOption("counsel");
	await expect(page.getByLabel("人物を選択")).toHaveValue("counsel");
	await page.getByLabel("演者を入れ替える").selectOption("defendant");
	const swap = await info();
	expect(swap.staging).toEqual({
		...west.staging,
		cast: { counsel: "defendant", defendant: "counsel" },
	});
	expect(swap.progress).toBe(0.21);
	await capture(page, "direct-swap");
	await more();
	await page.getByText("証人をワンカットで", { exact: true }).click();
	const close = await info();
	expect(close.staging).toEqual({
		...swap.staging,
		shots: [["witness", "push", 0, 0]],
	});
	await page.click("#pairView");
	await seek("0.36");
	await capture(page, "direct-pair");
	await page.click("#back");
	await page.click("#back");
	expect((await info()).staging).toEqual(swap.staging);
	await more();
	await page.getByRole("button", { name: "AIの演出例" }).click();
	await expect(page.locator("#length")).toHaveText("7.9 秒");
	await seek("0.32");
	const recorded = await info();
	expect(recorded.staging.events).toHaveLength(12);
	expect(recorded.staging.shots).toHaveLength(4);
	expect(recorded.staging.stage).toBe("frontier");
	expect(recorded.staging.cast).toEqual(swap.staging.cast);
	await expect(page.locator("#readings")).toContainText("証人がのけぞる");
	await capture(page, "direct-recorded");
	expect(errors).toEqual([]);
});
test("法廷の表示領域はチャットより広く、再生と視点の操作が枠内に収まる", async ({
	page,
}) => {
	await page.goto(pathToFileURL(join(freePages, "artifact.html")).href);
	await page.click("#sample");
	await page.click("#send");
	await expect(page.locator("#space")).toBeVisible();
	await page.locator("#scrub").fill("0.36");
	await expect(page.locator("#readings")).toContainText("のけぞる");
	for (const [width, height] of [
		[1360, 850],
		[1280, 660],
		[1024, 600],
		[820, 920],
		[390, 844],
		[375, 667],
	] as const) {
		await page.setViewportSize({ width, height });
		const size = await page.evaluate(() => {
			const box = (id: string) => document.getElementById(id)!;
			return {
				w: box("space").clientWidth,
				h: box("space").clientHeight,
				overflow: ["lab", "rail", "scene"].filter((id) => {
					const e = box(id);
					return (
						e.scrollHeight > e.clientHeight + 1 ||
						e.scrollWidth > e.clientWidth + 1
					);
				}),
			};
		});
		expect(size.overflow, width + "×" + height).toEqual([]);
		expect(size.w).toBeGreaterThan(width * (width > 900 ? 0.65 : 0.9));
		expect(size.h).toBeGreaterThan(height * (width > 900 ? 0.54 : 0.32));
		for (const id of ["#motion", "#actions", "#send"])
			await expect(page.locator(id)).toBeInViewport({ ratio: 1 });
		if (width === 1360 || width === 390) await capture(page, "layout-" + width);
	}
	await page.click("#pairView");
	await expect(page.locator("#readings .value")).toHaveText([
		"全景（固定）",
		/のけぞる/,
	]);
	await expect(page.locator("#scrub")).toHaveValue("0.36");
	const lab = page.locator("#lab");
	expect(
		await lab.evaluate((e) => e.scrollHeight - e.clientHeight),
	).toBeLessThanOrEqual(1);
	await expect(page.locator("#actions")).toBeInViewport({ ratio: 1 });
	await capture(page, "layout-comparison-375");
	await page.getByRole("button", { name: "その他の操作" }).click();
	await expect(page.getByLabel("人物を選択")).toBeInViewport({ ratio: 1 });
});
test("法廷の全景を固定して比較。ズームは現在の視点だけで、AIを呼ばない", async ({
	page,
}) => {
	let calls = 0;
	await page.exposeFunction("exploreExplain", () => {
		calls++;
	});
	await page.goto(await bindFiles(page, false, build));
	await openCourt(page);
	await expect(page.locator("#space")).toBeVisible();
	const pair = page.locator("#pairView");
	await expect(pair).toBeDisabled();
	await page.locator("#actions").getByText("顔に寄る", { exact: true }).click();
	await expect(pair).toBeEnabled();
	await pair.click();
	await expect(page.locator("#readings .value")).toHaveText([
		"全景（固定）",
		/証人に寄る/,
	]);
	const panels = async () => {
		const frame = await page.locator("#space").screenshot();
		const { width, height } = await sharp(frame).metadata();
		return Promise.all(
			[0, 1].map((i) =>
				sharp(frame)
					.extract({
						left: Math.floor((i * 0.5 + 0.04) * width!),
						top: Math.floor(height! * 0.2),
						width: Math.floor(width! * 0.42),
						height: Math.floor(height! * 0.6),
					})
					.raw()
					.toBuffer(),
			),
		);
	};
	const before = await panels();
	await page.click("#zoomIn");
	await expect(page.locator("#magnification")).toHaveText("125%");
	const after = await panels();
	expect(before[0]!.equals(after[0]!)).toBe(true);
	expect(before[1]!.equals(after[1]!)).toBe(false);
	await capture(page, "layout-comparison");
	await pair.click();
	await expect(page.locator("#readings .value")).toHaveCount(1);
	await page.locator("#actions").getByText("全景", { exact: true }).click();
	await expect(pair).toBeDisabled();
	await page.click("#zoomIn");
	await expect(pair).toBeEnabled();
	await pair.click();
	await page.click("#resetView");
	await expect(pair).toBeDisabled();
	await expect(page.locator("#readings .value")).toHaveCount(1);
	expect(calls).toBe(0);
});
test("単体版で例文を送信すると証拠の提示から法廷の反応まで続けて再生する", async ({
	page,
}) => {
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	await page.goto(pathToFileURL(join(freePages, "artifact.html")).href);
	await page.locator("#sample").click();
	await expect(page.locator(".user")).toHaveCount(0);
	// Observe playback in the page so a busy software renderer cannot hide
	// the short-lived playing state between two Playwright queries.
	const pauseOnFirstFrame = () =>
		page.evaluate(
			() =>
				new Promise<{
					label: string | null;
					caption: string;
					progress: number;
				}>((resolve) => {
					const button =
						document.querySelector<HTMLButtonElement>("#startMotion")!;
					const scrub = document.querySelector<HTMLInputElement>("#scrub")!;
					const watch = new MutationObserver(() => {
						const progress = scrub.valueAsNumber;
						if (progress <= 0 || progress >= 1) return;
						const label = button.getAttribute("aria-label");
						const caption = document.querySelector("#readings")!.textContent;
						watch.disconnect();
						button.click();
						resolve({ label, caption, progress });
					});
					watch.observe(document.querySelector("#moment")!, {
						childList: true,
					});
				}),
		);
	const starting = pauseOnFirstFrame();
	await page.locator("textarea").press("Enter");
	const first = await starting;
	expect(first.label).toBe("一時停止");
	expect(first.progress).toBeGreaterThan(0);
	expect(first.caption).toContain("弁護人");
	await expect(page.locator(".user")).toHaveCount(1);
	await expect(page.locator("#space")).toBeVisible();
	await expect(page.locator("#length")).toHaveText("7 秒");
	await expect(page.locator("#startMotion")).toHaveAttribute(
		"aria-label",
		"再生",
	);
	await expect(page.locator("#turns .answer")).toContainText("1秒後");
	for (const [position, line, name] of [
		["0", "弁護人", "ready"],
		["0.18", "証拠の書類", "paper"],
		["0.29", "書類を見つめる", "still"],
		["0.36", "のけぞる", "shock"],
		["0.48", "検察官", "prosecutor"],
		["0.65", "裁判長", "judge"],
		["0.75", "首を振り", "denial"],
		["1", "顔を覆う", "distress"],
	] as const) {
		await page.locator("#scrub").fill(position);
		await expect(page.locator("#readings")).toContainText(line);
		await capture(page, "evidence-" + name);
	}
	const replaying = pauseOnFirstFrame();
	await page.locator("#startMotion").click();
	expect((await replaying).label).toBe("一時停止");
	await expect(page.locator("#readings")).toContainText("弁護人");
	await page.locator("#scrub").fill("0.51");
	await page.getByRole("button", { name: "全景", exact: true }).click();
	await expect(page.locator("#moment")).toHaveText("3.6 秒");
	await expect(
		page.getByRole("button", { name: "全景", exact: true }),
	).toHaveAttribute("aria-pressed", "true");
	await capture(page, "evidence-wide");
	await page.getByRole("button", { name: "自動カメラ" }).click();
	await expect(
		page.getByRole("button", { name: "自動カメラ" }),
	).toHaveAttribute("aria-pressed", "true");
	await expect(page.locator("#readings")).toContainText("検察官");
	await expect(page.getByLabel("人物を選択")).toBeHidden();
	await page.getByRole("button", { name: "その他の操作" }).click();
	await expect(page.getByLabel("人物を選択")).toBeVisible();
	expect(errors).toEqual([]);
});
test("法廷の人物、視点、追加、比較を共通の画面で操作する", async ({ page }) => {
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	let models = 0;
	page.on("request", (r) => {
		if (r.url().endsWith("/court-people.bin.gz")) models++;
	});
	let calls = 0;
	await page.exposeFunction("exploreExplain", (input: string) =>
		negotiate(
			input,
			async (_, data) => {
				calls++;
				const { base } = JSON.parse(data.split("\n")[0]!);
				return JSON.stringify({
					destination: { topic: "free", start: "current" },
					intent: {
						mode: "change",
						effects: [
							{
								op: "set",
								target: { via: "id", id: "witness" },
								field: "pose",
								value: "standing",
							},
							{
								op: "view",
								target: { via: "id", id: "room" },
								value: "to-witness",
							},
						],
					},
					proposal: {
						kind: "edit",
						version: 1,
						base,
						changes: [
							{ target: "witness", set: { pose: "standing" } },
							{ target: "room", view: "to-witness" },
						],
					},
				});
			},
			async () => {
				throw Error("unexpected search");
			},
		),
	);
	await page.goto(await bindFiles(page, false, build));
	expect(models).toBe(0);
	await openCourt(page);
	await expect(page.locator("#sceneTitle")).toContainText("法廷");
	await expect(page.locator("#space")).toBeVisible();
	await capture(page, "courtroom");
	expect(models).toBe(1);
	const press = async (label: string) => {
		await page.locator("#actions").getByText(label, { exact: true }).click();
	};
	await press("ここから見る");
	await capture(page, "witness-eye");
	await page.locator("textarea").fill("証人を立たせて寄って");
	await page.locator("textarea").press("Enter");
	await expect(page.locator("#readings")).toContainText("起立");
	await expect(page.locator("#startMotion")).toHaveAttribute(
		"aria-label",
		"再生",
	);
	await capture(page, "witness");
	await page.click("#pairView");
	await expect(page.locator("#readings .value")).toHaveCount(2);
	await page.click("[data-mode=canvas]");
	await expect(page.locator("#messages #space")).toBeVisible();
	await page.click("#back");
	await page.click("#back");
	await expect(page.locator("#readings")).toContainText("着席");
	await press("俯瞰");
	await press("後列Cに傍聴人を追加");
	await expect(page.locator("#readings")).toContainText("A・C");
	await capture(page, "courtroom-above");
	await page.getByLabel("人物を選択").selectOption("guest2");
	await press("B席へ移す");
	await expect(page.locator("#readings")).toContainText("A・B");
	await press("被告人に書類を渡す");
	await expect(page.locator("#actions")).toContainText("弁護人に書類を渡す");
	expect(models).toBe(1);
	expect(calls).toBe(1);
	expect(errors).toEqual([]);
});
test("主要5役と陪席裁判官をそれぞれの顔に寄って確認できる", async ({
	page,
}) => {
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	const dir = join(
		process.cwd(),
		"verification-reports/explain-court-cast-2026-12-31",
	);
	mkdirSync(dir, { recursive: true });
	await page.goto(await bindFiles(page, false, build));
	await openCourt(page);
	const select = page.getByLabel("人物を選択");
	for (const [id, role] of Object.entries({
		judge: "裁判長",
		prosecutor: "検察官",
		counsel: "弁護人",
		defendant: "被告人",
		associates: "陪席裁判官",
		witness: "証人",
	})) {
		await select.selectOption(id);
		await expect(select).toHaveValue(id);
		await page
			.locator("#actions")
			.getByText("顔に寄る", { exact: true })
			.click();
		await expect(page.locator("#readings")).toContainText(role + "に寄る");
		await expect(page.locator("#status3d")).toBeHidden();
		const portrait = await page.locator("#space").screenshot();
		expect((await sharp(portrait).stats()).channels[0]!.stdev).toBeGreaterThan(
			3,
		);
		await sharp(portrait)
			.webp({ quality: 92 })
			.toFile(join(dir, id + ".webp"));
	}
	await page.locator("#actions").getByText("証言する", { exact: true }).click();
	await expect(page.locator("#readings")).toContainText("発言 証人");
	await page.locator("#scrub").fill("0.5");
	await expect(page.locator("#moment")).toHaveText("1.0 秒");
	await sharp(await page.locator("#space").screenshot())
		.webp({ quality: 92 })
		.toFile(join(dir, "testimony.webp"));
	expect(errors).toEqual([]);
});
test("卓上から保存、再読込し、元の状態と切り離して編集・削除する", async ({
	page,
}) => {
	const url = await bindFiles(page, true, build);
	await bindLibrary(page, url, mkdtempSync(join(folder, "library-")));
	await page.goto(url);
	await page.fill("textarea", "マグカップの隣にやかんを置いて");
	await page.press("textarea", "Enter");
	await expect(page.locator("#sceneTitle")).toContainText("やかん");
	await page.getByLabel("操作対象").selectOption("kettle");
	await page.locator("#actions").getByText("横から").click();
	await page.locator("#actions").getByText("組み合わせを保存・開く").click();
	await expect(page.locator(".shelf")).toContainText("横から");
	await capture(page, "save");
	await page.getByText("この配置を保存", { exact: true }).click();
	await expect(page.locator(".shelf")).toHaveCount(0);
	await page.reload();
	await page.click("#tools");
	await page.click("#savedScenes");
	await page
		.locator(".shelf")
		.getByText(/マグカップ.*やかん/)
		.click();
	await expect(page.getByLabel("操作対象")).toHaveValue("");
	await expect(page.locator("#actions").getByText("横から")).toHaveAttribute(
		"aria-pressed",
		"true",
	);
	await page.getByLabel("操作対象").selectOption("a");
	await page.getByText("満たす", { exact: true }).click();
	await page.locator("#actions").getByText("組み合わせを保存・開く").click();
	await page.locator(".shelf").getByText("構成を見る").click();
	await expect(page.locator(".shelf pre")).toContainText('"full": "no"');
	await page.locator(".shelf").getByText("削除", { exact: true }).click();
	await page.locator(".shelf").getByText("削除を確定").click();
	await expect(page.locator(".shelf pre")).toHaveCount(0);
	await page.locator(".shelf").getByText("閉じる").click();
	await expect(page.locator("#actions")).toContainText("空にする");
});
test("裁判長席と証言台から法廷の設備を見渡せる", async ({ page }) => {
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("console", (m) => {
		if (m.type() === "error") errors.push(m.text());
	});
	await page.goto(await bindFiles(page, false, build));
	await openCourt(page);
	for (const [seat, label] of [
		["judgeSeat", "裁判長席"],
		["witnessSeat", "証言台"],
		["B", "傍聴席 前列B"],
	] as const) {
		await page.getByLabel("席を選択").selectOption(seat);
		await expect(page.locator("#readings")).toContainText(label + "から");
		await capture(page, "courtroom-" + seat);
		if (seat === "witnessSeat") {
			await page
				.locator("#actions")
				.getByText("席に寄る", { exact: true })
				.click();
			await expect(page.locator("#readings")).toContainText("証言台に寄る");
			await capture(page, "courtroom-stand");
		}
		if (seat === "judgeSeat") {
			const select = page.getByLabel("人物を選択");
			const actions = page.locator("#actions");
			await select.selectOption("judge");
			await actions.getByText("発言者にする", { exact: true }).click();
			await expect(page.locator("#readings")).toContainText("発言 裁判長");
			await capture(page, "courtroom-judge-speaking");
			await select.selectOption("witness");
			await actions.getByText("証言する", { exact: true }).click();
			await expect(page.locator("#readings")).toContainText("発言 証人");
			await page.locator("#scrub").fill("0.5");
			await expect(page.locator("#moment")).toHaveText("1.0 秒");
			await capture(page, "courtroom-testifying");
		}
	}
	await page.getByLabel("席を選択").selectOption("prosecutorSeat");
	await expect(page.locator("#readings")).toContainText("検察官席から");
	await page.locator("#actions").getByText("被告人に書類を渡す").click();
	await expect(page.locator("#actions")).toContainText("弁護人に書類を渡す");
	await page.locator("#scrub").fill("0.5");
	await capture(page, "courtroom-passing");
	await page.locator("#scrub").fill("1");
	await capture(page, "courtroom-passed");
	expect(errors).toEqual([]);
});
test("後列左の警備員は傍聴人を増やしても同じ席で見守る", async ({ page }) => {
	await page.goto(await bindFiles(page, false, build));
	await openCourt(page);
	const actions = page.locator("#actions");
	await expect(page.locator("#readings")).toContainText("全景");
	await expect(page.locator("#space")).toBeVisible();
	await actions.getByText("傍聴席", { exact: true }).click();
	await expect(page.locator("#readings")).toContainText("傍聴席全体");
	await expect(page.locator("#readings")).toContainText("傍聴人9人");
	await capture(page, "courtroom-gallery");
	await page.getByLabel("席を選択").selectOption("guardSeat");
	await expect(page.locator("#readings")).toContainText("法廷警備員席から");
	await capture(page, "courtroom-guardSeat");
	await actions.getByText("後列Cに傍聴人を追加").click();
	await expect(page.locator("#readings")).toContainText("傍聴席 A・C");
	await expect(page.locator("#readings")).toContainText("傍聴人10人");
	await expect(page.getByLabel("席を選択")).toHaveValue("guardSeat");
	await actions.getByText("席に寄る", { exact: true }).click();
	await expect(page.locator("#readings")).toContainText("法廷警備員席に寄る");
	await capture(page, "courtroom-guard");
	await actions.getByText("席から見る", { exact: true }).click();
	await expect(page.locator("#readings")).toContainText("法廷警備員席から");
});
test("単体版で通信せず法廷からお茶の支度に切り替える", async ({ page }) => {
	const errors: string[] = [],
		remote: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("request", (r) => {
		if (/^https?:/.test(r.url())) remote.push(r.url());
	});
	await page.goto(pathToFileURL(join(freePages, "artifact.html")).href);
	await expect(page.locator("#savedScenes")).toBeHidden();
	await openCourt(page);
	await expect(page.locator("#sceneTitle")).toContainText("法廷");
	await page.getByLabel("席を選択").selectOption("C");
	await expect(page.locator("#readings")).toContainText("後列C");
	await page.locator("#actions").getByText("シーンを開く").click();
	await page.locator(".shelf").getByText("お茶の支度").click();
	await expect(page.locator("#sceneTitle")).toContainText("やかん");
	await expect(page.locator("#status3d")).toBeHidden();
	expect(errors).toEqual([]);
	expect(remote).toEqual([]);
});
test("構成が定まらない場面は、確認した一回だけ部品を探す", async ({ page }) => {
	const phases: string[] = [];
	let calls = 0;
	await page.exposeFunction("exploreExplain", (input: string) =>
		negotiate(
			input,
			async (_, data) => {
				calls++;
				if (calls === 1)
					return JSON.stringify({
						scope: "template",
						find: ["朝の準備"],
						destination: { topic: "free", start: "initial" },
						scene: { range: [0, 4] },
						intent: { mode: "observe", effects: [] },
					});
				if (calls === 2)
					return JSON.stringify({
						kind: "suggest",
						version: 1,
						parts: ["マグ", "やかん"],
					});
				const { candidates } = JSON.parse(data.split("\n")[1]!);
				return JSON.stringify({
					bindings: { "1": "mug", "2": "kettle" },
					proposal: {
						kind: "compose",
						version: 1,
						nodes: ["mug", "kettle"].map((k, i) => ({
							id: i ? "b" : "a",
							choice: candidates.find((v: { key: string }) => v.key === k)
								.choice,
						})),
						steps: [{ show: ["a", "b"], focus: "reason" }],
					},
				});
			},
			async (_, __, scope) => {
				phases.push(scope!);
				return {
					mode: "hybrid",
					notes:
						scope === "part"
							? new Map([
									["mug", "マグ"],
									["kettle", "やかん"],
								])
							: new Map(),
				};
			},
		),
	);
	await page.goto(await bindFiles(page, false, build));
	await page.locator("textarea").fill("朝の準備");
	await page.locator("textarea").press("Enter");
	const confirm = page.getByText("この組み合わせで探す", { exact: true });
	await expect(confirm).toBeVisible();
	expect(phases).toEqual(["template"]);
	await confirm.click();
	await expect(page.locator("#sceneTitle")).toContainText("やかん");
	await expect(confirm).toHaveCount(0);
	expect(phases).toEqual(["template", "part"]);
	expect(calls).toBe(3);
});
