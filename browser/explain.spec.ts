import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { bindGuide } from "../scripts/explain/ai";

const folder = join(process.cwd(), "verification-reports/explain-2026-12-29");
const url = (mode: string) => pathToFileURL(join(folder, mode + ".html")).href;
test.use({
	launchOptions: { args: ["--mute-audio"] },
	viewport: { width: 1360, height: 850 },
});
test.beforeAll(() => {
	execFileSync("bun", ["scripts/explain.ts"]);
});

async function chooseTopic(page: Page, topic: string) {
	await page.click("#tools");
	await page.click("[data-topic=" + topic + "]");
}
async function send(page: Page, q: string) {
	const input = page.locator("textarea");
	await input.fill(q);
	await input.press("Enter");
}
async function picture(page: Page, id: string) {
	await page.evaluate(() => document.fonts.ready.then(() => true));
	await page.waitForFunction(() => {
		const c = document.querySelector("canvas")!,
			g = c.getContext("2d")!;
		return (
			c.width && g.getImageData(c.width / 2, c.height / 2, 1, 1).data[3] === 255
		);
	});
	expect(
		await page.evaluate(
			() =>
				document.documentElement.scrollWidth <= innerWidth &&
				document.querySelector("#panel")!.scrollWidth <=
					document.querySelector("#panel")!.clientWidth + 1,
		),
	).toBe(true);
	await sharp(await page.screenshot({ animations: "disabled" }))
		.webp({ quality: 88 })
		.toFile(join(folder, id + ".webp"));
}
for (const mode of ["artifact", "canvas"]) {
	test(mode + " ・ 会話、比較、復帰、橋の再生", async ({ page }) => {
		const errors: string[] = [];
		page.on("pageerror", (e) => errors.push(e.message));
		page.on("request", (r) => {
			if (!r.url().startsWith("file:")) errors.push(r.url());
		});
		await page.goto(url(mode));
		await expect(page).toHaveTitle("chat");
		await expect(page.locator("#explore")).toHaveText("chat");
		const holder = mode === "artifact" ? "#rail" : "#messages";
		await expect(page.locator(holder + " #model")).toHaveCount(1);
		await expect(page.locator("#summary")).toContainText("78.44°");
		await picture(page, mode);
		await expect(page.locator(".hemispheres")).toContainText("31.56°");
		await page.locator("textarea").fill("変換中");
		await page
			.locator("textarea")
			.dispatchEvent("keydown", { key: "Enter", isComposing: true });
		await expect(page.locator(".user")).toHaveCount(1);
		await send(page, "地軸をまっすぐにして");
		await expect(page.locator("#tilt")).toHaveValue("0");
		await expect(page.locator(".answer").last()).toContainText("55°");
		await page.locator("#compare").click();
		await expect(page.locator("#summary span")).toHaveCount(2);
		await picture(page, "compare-" + mode);
		await page.locator("textarea").fill("下書き");
		await page
			.locator(
				"[data-mode=" + (mode === "artifact" ? "canvas" : "artifact") + "]",
			)
			.click();
		await expect(page.locator("#model")).toHaveCount(1);
		await expect(page.locator("#compare")).toHaveAttribute(
			"aria-pressed",
			"true",
		);
		await expect(page.locator("textarea")).toHaveValue("下書き");
		await page.locator("#undo").click();
		await expect(page.locator("#tilt")).toHaveValue("23.44");
		await page.locator("#turns .saved").last().click();
		await expect(page.locator("#tilt")).toHaveValue("0");
		await chooseTopic(page, "town");
		await expect(page.locator("#play")).toBeDisabled();
		await picture(page, "bridges-" + mode);
		await send(page, "左上の橋を消して");
		await expect(page.locator(".answer").last()).toContainText("どの橋");
		await send(page, "中央の橋を外して");
		await expect(page.locator("#summary")).toContainText("6本");
		await page.locator("#play").click();
		await page.locator("[data-mode=" + mode + "]").click();
		await expect(page.locator("#time")).toHaveText("1 本");
		await page.locator("#play").click();
		await page.locator("#reset").click();
		await page.selectOption("#edge", "e");
		await page.locator("#remove").click();
		await page.selectOption("#start", "A");
		await expect(page.locator("#play")).toBeDisabled();
		await page.selectOption("#start", "C");
		await expect(page.locator("#play")).toBeEnabled();
		await picture(page, "town-" + mode);
		await chooseTopic(page, "sky");
		await expect(page.locator("textarea")).toHaveValue("下書き");
		await page.locator("#ground").click();
		await page.setViewportSize({ width: 390, height: 844 });
		await page.locator("[data-mode=" + mode + "]").click();
		await picture(page, "mobile-" + mode);
		if (mode === "artifact") {
			await expect(page.locator("#model")).toBeInViewport({ ratio: 0.95 });
			await expect(page.locator("textarea")).toBeInViewport();
			await page.click("#adjust");
			await expect(page.locator("#tilt")).toBeInViewport();
			await page.click("#adjust");
		}
		await page.locator("#reset").click();
		await page.locator("#compare").click();
		await expect(page.locator("#summary span")).toHaveCount(2);
		await picture(page, "mobile-compare-" + mode);
		await chooseTopic(page, "town");
		await page.click("#reset");
		if (mode === "artifact") await page.click("#adjust");
		await page.click("#add");
		if (mode === "artifact") await page.click("#adjust");
		await expect(page.locator("#summary")).toContainText("8本");
		await picture(page, "mobile-town-" + mode);
		expect(errors).toEqual([]);
	});
}
test("待機中の切替、直接変更、遅れた回答と不正な提案", async ({ page }) => {
	let finish: ((value: string) => void) | undefined;
	let cancelled = 0;
	await page.exposeFunction("askExplain", (q: unknown) => {
		if (q === null) {
			cancelled++;
			return "";
		}
		return new Promise<string>((resolve) => {
			finish = resolve;
		});
	});
	await page.goto(url("artifact"));
	const reply = (ops: object[]) =>
		JSON.stringify({
			destination: { topic: "sky", start: "current" },
			intent: { mode: "change", effects: ops },
			proposal: { focus: "steps", ops },
		});
	const valid = reply([{ op: "tilt", value: 0 }]);
	const next = async () => {
		finish = undefined;
		await send(page, "地軸をまっすぐに");
		await expect.poll(() => !!finish).toBe(true);
	};
	await next();
	await page.click("[data-mode=canvas]");
	finish!(valid);
	await expect(page.locator(".answer").last()).toContainText("55°");
	await expect(page.locator("#tilt")).toHaveValue("0");
	await next();
	await page.click("#reset");
	await expect.poll(() => cancelled).toBe(1);
	finish!(valid);
	await next();
	finish!(
		reply([
			{ op: "tilt", value: 1 },
			{ op: "lat", value: 98 },
		]),
	);
	await expect(page.locator(".answer").last()).toContainText("範囲");
	await expect(page.locator("#tilt")).toHaveValue("23.44");
	await expect(page.locator(".user")).toHaveCount(3);
	await next();
	finish!("invalid");
	await expect(page.locator(".answer").last()).toContainText("もう一度");
	await expect(page.locator("#tilt")).toHaveValue("23.44");
	await next();
	await chooseTopic(page, "town");
	await expect.poll(() => cancelled).toBe(2);
	finish!(valid);
	await chooseTopic(page, "sky");
	await expect(page.locator("#tilt")).toHaveValue("23.44");
	await expect(page.locator("textarea")).toHaveValue("地軸をまっすぐに");
});

if (process.env.EXPLAIN_LIVE === "1")
	test("実モデル ・ 二つの表示で三題の対話", async ({ page }) => {
		test.setTimeout(560000);
		await bindGuide(page, url("artifact"));
		await page.goto(url("artifact"));
		const results: unknown[] = [];
		async function ask(q: string, op: string, value?: string | number) {
			const start = Date.now();
			await send(page, q);
			await expect(page.locator("#send")).toHaveAttribute(
				"aria-label",
				"送信",
				{ timeout: 65000 },
			);
			const ms = Date.now() - start;
			const text = await page.locator(".answer").last().textContent();
			await page.click("#json");
			const { ops } = JSON.parse(await page.locator("pre").innerText());
			await page.click("#close");
			results.push({ q, ms, ops, text });
			writeFileSync(
				join(folder, "live.json"),
				JSON.stringify(results, null, 2),
			);
			expect
				.soft(ops, q)
				.toContainEqual(value === undefined ? { op } : { op, value });
		}
		await ask("地軸をまっすぐにして", "tilt", 0);
		await ask("南緯35度では？", "lat", -35);
		await ask("地上から見たい", "view", "ground");
		await ask("さっきと比べて", "compare");
		expect((await snapshot(page)).comparison.ground).toBe(true);
		await ask("明日の天気は？", "unsupported");
		await page.click("[data-mode=canvas]");
		await chooseTopic(page, "town");
		await ask("左上の橋を取り除いて", "clarify");
		await page.selectOption("#edge", "e");
		await ask("これを外して", "remove", "e");
		await ask("その前を残して、二つを並べて比べて", "compare");
		expect((await snapshot(page)).comparison.links).toHaveLength(7);
		await ask("北岸から出発したい", "start", "C");
		await ask("その経路を歩いて見せて", "play");
		await expect(page.locator("#time")).toHaveText("1 本", { timeout: 4000 });
		await chooseTopic(page, "gears");
		await ask("繰り上げの爪を外して", "claw", "off");
		await ask("最初の数を１９９にして", "number", 199);
		await ask("爪を付けて前と比較して", "compare");
		await expect(page.locator("#summary")).toContainText("0200");
		await expect(page.locator("#summary")).toContainText("0190");
		await picture(page, "live-gears");
	});

async function snapshot(page: Page) {
	await page.click("#json");
	const value = JSON.parse(await page.locator("pre").innerText());
	await page.click("#close");
	return value;
}
async function seek(page: Page, time: string) {
	await page.locator("#seek").evaluate((el, t) => {
		(el as HTMLInputElement).value = t;
		el.dispatchEvent(new Event("input", { bubbles: true }));
	}, time);
}
for (const mode of ["artifact", "canvas"])
	test(mode + " ・ 同期再生・比較の復元・繰り上げ", async ({ page }) => {
		const errors: string[] = [];
		page.on("pageerror", (e) => errors.push(e.message));
		await page.goto(url(mode));
		for (const q of ["地軸をまっすぐに", "南緯35度では？", "前と比べて"])
			await send(page, q);
		const initial = await snapshot(page);
		expect(initial.comparison.lat).toBe(35);
		const pixels = await page.locator("#model").evaluateHandle((el) => {
			const canvas = el as HTMLCanvasElement;
			return canvas
				.getContext("2d")!
				.getImageData(0, 0, canvas.width, canvas.height);
		});
		await page.click("#play");
		await page.waitForFunction(
			() =>
				Number((document.querySelector("#seek") as HTMLInputElement).value) >
				13,
		);
		await page.click("#play");
		const paused = await snapshot(page);
		expect(paused.comparison.hour).toBe(paused.state.hour);
		const changedPixels = () =>
			pixels.evaluate((saved) => {
				const canvas = document.querySelector("canvas")!;
				if (canvas.width !== saved.width || canvas.height !== saved.height)
					throw new Error("寸法が変わりました。");
				const now = canvas
					.getContext("2d")!
					.getImageData(0, 0, canvas.width, canvas.height).data;
				let n = 0;
				for (let i = 0; i < now.length; i += 4)
					if (
						now[i] !== saved.data[i] ||
						now[i + 1] !== saved.data[i + 1] ||
						now[i + 2] !== saved.data[i + 2] ||
						now[i + 3] !== saved.data[i + 3]
					)
						n++;
				return n;
			});
		expect(await changedPixels()).toBeGreaterThan(100);
		await seek(page, "14");
		const heights = await page.locator("#summary span").allInnerTexts();
		expect(heights[0]!.split("太陽高度")[1]).toBe(
			heights[1]!.split("太陽高度")[1],
		);
		await send(page, "半年後は？");
		await page.locator("#turns .saved").last().click();
		const restored = await snapshot(page);
		expect(restored.state).toEqual(initial.state);
		expect(restored.comparison).toEqual(initial.comparison);
		expect(await changedPixels()).toBe(0);
		await pixels.dispose();
		await chooseTopic(page, "gears");
		await expect(page.locator("#summary")).toContainText("1000");
		await picture(page, "gears-" + mode);
		await send(page, "爪を外して");
		await send(page, "前と比べて");
		await seek(page, "2.6");
		const read = await page.locator("#summary span").allInnerTexts();
		expect(read[0]).toContain("現在 1000");
		expect(read[1]).toContain("現在 0990");
		await picture(page, "gear-pair-" + mode);
		await page.click("#compare");
		await page.fill("#number", "19");
		await page.press("#number", "Enter");
		await page.locator("#number").blur();
		await expect(page.locator("#summary")).toContainText("0010");
		await page.click("#clawOn");
		await expect(page.locator("#summary")).toContainText("0020");
		await page.setViewportSize({ width: 390, height: 844 });
		await picture(page, "gear-phone-" + mode);
		await chooseTopic(page, "town");
		for (const q of [
			"中央と右上、どちらの橋を外すとよい？",
			"中央の橋は外さないで",
		]) {
			await send(page, q);
			await expect(page.locator("#summary")).toContainText("7本");
		}
		expect(errors).toEqual([]);
	});
test("不正な自由文・対象の食い違い・混在リセット・自動選択", async ({
	page,
}) => {
	let response: unknown;
	await page.exposeFunction("askExplain", () => JSON.stringify(response));
	await page.goto(url("artifact"));
	await chooseTopic(page, "town");
	const propose = async (question: string, p: unknown) => {
		response = p;
		await send(page, question);
		await expect(page.locator("#send")).toHaveAttribute("aria-label", "送信");
		return await snapshot(page);
	};
	await page.selectOption("#edge", "a");
	const remove = { ops: [{ op: "remove", value: "e" }] };
	const envelope = (
		topic: string,
		start: string,
		effects: object[],
		proposal: object,
		mode = "change",
	) => ({ destination: { topic, start }, intent: { mode, effects }, proposal });
	const central = { op: "remove", target: { via: "id", id: "e" } };
	const blocked = await propose(
		"この橋を外して",
		envelope(
			"town",
			"current",
			[{ op: "remove", target: { via: "selected" } }],
			remove,
		),
	);
	expect(blocked.state.links).toHaveLength(7);
	expect(blocked.state.selected).toBe("a");
	await propose("中央を外して", {
		...remove,
		lead: "中央の橋を外しても一筆書きはできません。",
	});
	await expect(page.locator("#messages")).not.toContainText(
		"中央の橋を外しても",
	);
	const earlier = await snapshot(page);
	const observed = await propose(
		"外側を見せて",
		envelope("town", "current", [], remove, "observe"),
	);
	expect(observed.state).toEqual(earlier.state);
	const simulated = await propose(
		"中央の橋を外すと？",
		envelope("town", "current", [central], remove, "simulate"),
	);
	expect(simulated.state).toEqual(earlier.state);
	expect(simulated.revision).toBe(earlier.revision);
	await expect(page.locator(".answer").last()).toContainText("南岸・北岸");
	const six = await propose(
		"中央を外して",
		envelope("town", "current", [central], remove),
	);
	expect(six.state.links).toHaveLength(6);
	const invalid = await propose("初期化して北岸から", {
		ops: [{ op: "reset" }, { op: "start", value: "C" }],
	});
	expect(invalid.state).toEqual(six.state);
	expect(invalid.ops).toEqual([]);
	await page.check("#auto");
	const claw = { op: "claw", value: "off" };
	const gears = await propose(
		"繰り上げの爪を外して",
		envelope("gears", "initial", [claw], { ops: [claw] }),
	);
	expect(gears.state.claw).toBe(false);
	await expect(page.locator("#auto")).not.toBeChecked();
	await chooseTopic(page, "town");
	expect((await snapshot(page)).state).toEqual(six.state);
	await page.check("#auto");
	const independent = await propose(
		"右下の橋を外して",
		envelope(
			"town",
			"initial",
			[{ op: "remove", target: { via: "id", id: "g" } }],
			{ ops: [{ op: "remove", value: "g" }] },
		),
	);
	expect(independent.state.links.map((l: { id: string }) => l.id)).toEqual([
		"a",
		"b",
		"c",
		"d",
		"e",
		"f",
	]);
	await page.click("#undo");
	expect((await snapshot(page)).state).toEqual(six.state);
});

test("橋の英字を押して選び、歩行マーカーを六本の中点で照合する", async ({
	page,
}) => {
	await page.goto(url("artifact"));
	await chooseTopic(page, "town");
	// Collect the actual label positions independently of the route and hit-testing code.
	const locate = () =>
		page.evaluate(() => {
			const canvas = document.querySelector("canvas")!;
			const c = canvas.getContext("2d")!;
			const positions: Record<string, { x: number; y: number }> = {};
			const original = c.fillText;
			c.fillText = (text, x, y, width) => {
				if (/^[A-H]$/.test(text)) positions[text] = { x, y };
				original.call(c, text, x, y, width);
			};
			document.getElementById("seek")!.dispatchEvent(new Event("input"));
			c.fillText = original;
			return positions;
		});
	await page.locator("#model").click({ position: (await locate()).E! });
	await expect(page.locator("#edge")).toHaveValue("e");
	await send(page, "この橋を外して");
	const centers = await locate();
	const labels = (await page.locator("#note").innerText()).match(/[A-H]/g)!;
	expect(labels).toEqual(["C", "A", "B", "D", "G", "F"]);
	for (const [i, id] of labels.entries()) {
		await seek(page, String(i + 0.5));
		const color = await page.locator("#model").evaluate((el, pos) => {
			const c = (el as HTMLCanvasElement).getContext("2d")!;
			const { x, y } = c.getTransform().transformPoint(pos);
			return Array.from(c.getImageData(x, y, 1, 1).data);
		}, centers[id]!);
		expect(color, id).toEqual([209, 108, 56, 255]);
	}
	await send(page, "なぜ？");
	await page.click("#reset");
	await page.locator("#turns .saved").last().click();
	await expect(page.locator("#seek")).toHaveValue("5.5");
});

if (process.env.EXPLAIN_PERF === "1")
	test("フルHDで直接操作と比較再生を計測", async ({ page, browser }) => {
		test.setTimeout(150000);
		await page.setViewportSize({ width: 1920, height: 1080 });
		const start = Date.now();
		await page.goto(url("artifact"));
		await expect(page.locator("#summary")).toContainText("78.44°");
		const metrics: Record<string, unknown> = {
			browser: browser.version(),
			firstMs: Date.now() - start,
		};
		for (const topic of ["sky", "town", "gears"]) {
			await chooseTopic(page, topic);
			if (topic === "town") await page.click("#add");
			metrics[topic] = await page.evaluate(async (name) => {
				const frame = () =>
					new Promise<void>((f) => requestAnimationFrame(() => f()));
				const el = (id: string) => document.getElementById(id)!;
				const select = el("start") as HTMLSelectElement;
				const range = el("lat") as HTMLInputElement;
				const times = [];
				await frame();
				for (let i = 0; i < 100; i++) {
					const from = performance.now();
					if (name === "sky") {
						range.value = i % 2 ? "35" : "-35";
						range.dispatchEvent(new Event("input"));
						range.dispatchEvent(new Event("change"));
					} else if (name === "town") {
						select.value = i % 2 ? "A" : "D";
						select.dispatchEvent(new Event("change"));
					} else el(i % 2 ? "clawOn" : "clawOff").click();
					await frame();
					times.push(performance.now() - from);
				}
				times.sort((a, b) => a - b);
				el("compare").click();
				await frame();
				const canvas = el("model") as HTMLCanvasElement;
				const width = canvas.width,
					height = canvas.height;
				const measure = async () => {
					let count = 0;
					const observer = new MutationObserver(() => count++);
					observer.observe(el("time"), { childList: true });
					const begin = performance.now();
					el("play").click();
					while (performance.now() - begin < 2600) await frame();
					const seconds = (performance.now() - begin) / 1000;
					observer.disconnect();
					if (el("play").getAttribute("aria-label") === "一時停止")
						el("play").click();
					return (count - 1) / seconds;
				};
				const fps = await measure();
				const style = canvas.style.cssText;
				canvas.style.cssText =
					"position:fixed;inset:0;width:1920px!important;height:1080px!important;pointer-events:none";
				await frame();
				const seek = el("seek") as HTMLInputElement;
				seek.value = "0";
				seek.dispatchEvent(new Event("input"));
				const fullFps = await measure();
				const fullSize = [canvas.width, canvas.height];
				let tiltFps: number | undefined;
				if (name === "sky") {
					const tilt = el("tilt") as HTMLInputElement;
					tilt.value = "0";
					tilt.dispatchEvent(new Event("input"));
					tilt.dispatchEvent(new Event("change"));
					el("compare").click();
					await frame();
					tiltFps = await measure();
				}
				if (
					!el("notice").hidden ||
					!el("panel").classList.contains("comparing")
				)
					throw new Error("比較の描画を確認できません。");
				canvas.style.cssText = style;
				await frame();
				return {
					n: times.length,
					median: times[49],
					p95: times[94],
					fps,
					width,
					height,
					fullSize,
					fullFps,
					tiltFps,
				};
			}, topic);
		}
		writeFileSync(
			join(folder, "performance.json"),
			JSON.stringify(metrics, null, 2),
		);
	});

test("題材を切り替えたとき、前の実験の自動再生を引き継がない", async ({
	page,
}) => {
	const errors: string[] = [];
	page.on("pageerror", (error) => errors.push(error.message));
	await page.exposeFunction("askExplain", () =>
		JSON.stringify({
			destination: { topic: "town", start: "initial" },
			intent: {
				mode: "observe",
				effects: [{ op: "select", target: { via: "id", id: "e" } }],
			},
			proposal: { ops: [{ op: "select", value: "e" }] },
		}),
	);
	await page.goto(url("artifact"));
	await page.click("#play");
	await expect(page.locator("#play")).toHaveAttribute("aria-label", "一時停止");
	await page.check("#auto");
	await send(page, "七つの橋の中央を選んで");
	await expect(page.locator("#play")).toBeDisabled();
	await expect(page.locator("#play")).toHaveAttribute("aria-label", "再生");
	expect((await snapshot(page)).state).toMatchObject({
		topic: "town",
		selected: "e",
		progress: 0,
	});
	expect(errors).toEqual([]);
});
test("初回描画が失敗した題材は確定せず、自動再生中の仮定は送信時の条件を使う", async ({
	page,
}) => {
	let reply: ((answer: string) => void) | undefined;
	await page.exposeFunction(
		"askExplain",
		() =>
			new Promise<string>((resolve) => {
				reply = resolve;
			}),
	);
	await page.goto(url("artifact"));
	const before = await snapshot(page);
	await page.check("#auto");
	await send(page, "中央の橋を外して");
	await expect.poll(() => !!reply).toBe(true);
	// Fail only the off-screen first frame. The existing visible canvas must survive.
	await page.evaluate(() => {
		const proto = HTMLCanvasElement.prototype;
		const original = proto.getContext;
		Object.defineProperty(proto, "getContext", {
			configurable: true,
			value: function (this: HTMLCanvasElement, ...args: unknown[]) {
				if (!this.isConnected && args[0] === "2d") {
					proto.getContext = original;
					throw new Error("描画を中断しました。");
				}
				return Reflect.apply(original, this, args);
			},
			writable: true,
		});
	});
	reply!(
		JSON.stringify({
			destination: { topic: "town", start: "initial" },
			intent: {
				mode: "change",
				effects: [{ op: "remove", target: { via: "id", id: "e" } }],
			},
			proposal: { ops: [{ op: "remove", value: "e" }] },
		}),
	);
	await expect(page.locator(".answer").last()).toContainText("描画を中断");
	expect(await snapshot(page)).toEqual(before);
	await expect(page.locator("#undo")).toBeDisabled();
	reply = undefined;
	await page.click("#play");
	await send(page, "地軸がまっすぐなら？");
	await expect.poll(() => !!reply).toBe(true);
	const at = await snapshot(page);
	await expect
		.poll(async () => Number(await page.inputValue("#seek")))
		.toBeGreaterThan(at.state.hour);
	reply!(
		JSON.stringify({
			destination: { topic: "sky", start: "current" },
			intent: { mode: "simulate", effects: [{ op: "tilt", value: 0 }] },
			proposal: { ops: [{ op: "tilt", value: 0 }] },
		}),
	);
	await expect(page.locator(".answer").last()).toContainText("仮定");
	await expect(page.locator("#play")).toHaveAttribute("aria-label", "一時停止");
	const after = await snapshot(page);
	expect(after.revision).toBe(at.revision);
	expect(after.state.tilt).toBe(before.state.tilt);
	expect(after.state.hour).toBeGreaterThan(at.state.hour);
	await expect(page.locator("#undo")).toBeDisabled();
	await page.click("#play");
});

test("自由な質問から4輪ラジコンの実験を開く", async ({ page }) => {
	await page.goto(url("canvas") + "#ask");
	await send(page, "4輪ラジコンを走らせて");
	await expect(page.locator("#subject")).toHaveText("4輪ラジコンの走行");
	await send(page, "直進して");
	await seek(page, "3");
	await expect(page.locator("#summary")).toContainText(
		"前方 1356 mm・横ずれ 0 mm",
	);
});

test("4輪ラジコン ・ 摩擦を変えて同じ時刻の軌跡を比較する", async ({
	page,
}) => {
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("request", (r) => {
		if (!r.url().startsWith("file:")) errors.push(r.url());
	});
	const question = encodeURIComponent("4輪ラジコンを左折させて");
	await page.goto(url("artifact") + "#ask?question=" + question);
	await expect(page.locator("#summary")).toContainText("左折・摩擦係数 0.8");
	await send(page, "摩擦係数を0.35にして");
	await page.click("#compare");
	await seek(page, "3");
	const read = page.locator("#summary span");
	await expect(read.nth(0)).toContainText("前方 738 mm・左 836 mm");
	await expect(read.nth(1)).toContainText("前方 717 mm・左 859 mm");
	await picture(page, "drive");
	await seek(page, "0");
	await expect(read.nth(1)).toContainText("前方 0 mm");
	await page.click("#compare");
	const right = page.locator('#direction button[value="right"]');
	if (!(await right.isVisible())) await page.click("#adjust");
	await right.click();
	await page.click('#friction button[value="0.8"]');
	await seek(page, "3");
	await expect(page.locator("#summary")).toContainText("右折・摩擦係数 0.8");
	await expect(page.locator("#summary")).toContainText("右 835 mm");
	await page.setViewportSize({ width: 390, height: 844 });
	await picture(page, "drive-phone");
	expect(errors).toEqual([]);
});
