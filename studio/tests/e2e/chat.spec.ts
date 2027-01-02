import type { Page } from "@playwright/test";
import { wavOf } from "../../api/test/tone";
import type { ChatEffect } from "../../shared/chat-effects";
import { samples } from "../../shared/play";
import { answers as told, expect, made, pictured, test } from "./studio";

/** Whoever writes is played here: the edits come when a test says so, and are done by the real API. */
async function writes(
	page: Page,
	answers: {
		edits: unknown[];
		says: string;
		without?: string[];
		effects?: ChatEffect[];
	}[],
) {
	// (Whoever is asked first what is to be made says each time that it is a scene.)
	const scene = { kind: "scene", title: "", says: "", core: [], shows: [] };
	told.plan.push(...answers.map(() => scene));
	const asked: string[] = [];
	const gate: { until?: Promise<void> } = {};
	await page.route("**/ask", async (route) => {
		const body = route.request().postDataJSON() as {
			revision: number;
			request: string;
		};
		asked.push(body.request);
		await gate.until;
		const { edits, says, without = [], effects } = answers.shift()!;
		const done = await page.evaluate(
			async ({ path, sent }) =>
				(
					await fetch(path, {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify(sent),
					})
				).json(),
			{
				path: route.request().url().replace(/ask$/, "edits"),
				sent: { revision: body.revision, edits, says },
			},
		);
		await route.fulfill({ json: { ...done, says, without, effects } });
	});
	return { asked, gate };
}
const button = (page: Page, name: string) =>
	page.getByRole("button", { name, exact: true });

/** The edits that make this work of an empty one. */
const { cast, props, scenes, title } = samples[0]!;
const making = [
	{ op: "change", set: { title } },
	...cast.map((person) => ({ op: "addCast", person })),
	...props.map((thing) => ({ op: "addProp", thing })),
	...scenes.map((scene) => ({ op: "addScene", scene })),
];

test("shows separate chat voices and keeps the chosen voice after a rewrite and reload", async ({
	page,
}) => {
	const { asked } = await writes(page, [
		{ edits: making, says: "川辺の場面です。" },
		{
			edits: [{ op: "change", id: "grandmother", set: { name: "祖母" } }],
			says: "役名を変えました。",
		},
	]);
	await page.goto("/generative3d");
	const first = page.getByLabel("見たい場面");
	await first.fill("声の配役をつけて川辺を見せて。");
	await first.press("Enter");
	await page.getByText("声の配役", { exact: true }).click();
	const narrator = page.getByRole("combobox", { name: "ナレーター" });
	const actor = page.getByRole("combobox", { name: "おばあさん" });
	await expect(narrator).toHaveValue("ja-JP-Chirp3-HD-Kore");
	await expect(actor).toHaveValue("ja-JP-Chirp3-HD-Pulcherrima");
	await expect(
		actor.getByRole("option", {
			name: "Kore（女性・低め）（ナレーターが使用中）",
		}),
	).toBeDisabled();
	const selected = page.waitForResponse(
		(response) =>
			response.url().endsWith("/voice-cast") &&
			response.request().method() === "POST",
	);
	await actor.selectOption("ja-JP-Chirp3-HD-Puck");
	expect((await selected).ok()).toBe(true);
	await expect(actor).toHaveValue("ja-JP-Chirp3-HD-Puck");
	await expect(
		actor.getByRole("option", { name: "Pulcherrima（女性・低め） おすすめ" }),
	).toBeEnabled();
	const next = page.getByLabel("続けて頼む");
	await next.fill("おばあさんの役名を祖母に変えて。");
	await next.press("Enter");
	await expect(page.getByText("役名を変えました。")).toBeVisible();
	expect(asked).toHaveLength(2);
	const renamed = page.getByRole("combobox", { name: "祖母", exact: true });
	await expect(renamed).toHaveValue("ja-JP-Chirp3-HD-Puck");
	const path = new URL(page.url()).pathname;
	await page.reload();
	await page.getByText("声の配役", { exact: true }).click();
	await expect(renamed).toHaveValue("ja-JP-Chirp3-HD-Puck");
	await expect(narrator).toHaveValue("ja-JP-Chirp3-HD-Kore");
	await page.goto("/generative3d");
	expect(
		await page.evaluate(
			async (path) =>
				(
					await fetch(path.replace("/generative3d/", "/api/works/"), {
						method: "DELETE",
					})
				).status,
			path,
		),
	).toBe(204);
});

test("prepares chat effects during playback and waits before a voice with an unready action sound", async ({
	page,
}) => {
	test.setTimeout(100_000);
	const action = Promise.withResolvers<void>();
	const ambient = Promise.withResolvers<void>();
	const music = Promise.withResolvers<void>();
	await page.addInitScript(() => {
		const starts: { duration: number; at: number; offset: number }[] = [];
		Object.defineProperty(window, "effectStarts", { value: starts });
		const start = AudioBufferSourceNode.prototype.start;
		AudioBufferSourceNode.prototype.start = function (...args) {
			if (this.buffer)
				starts.push({
					duration: Math.round(this.buffer.duration * 100),
					at: args[0] ?? 0,
					offset: args[1] ?? 0,
				});
			start.apply(this, args);
		};
	});
	const starts = () =>
		page.evaluate(
			() =>
				Reflect.get(window, "effectStarts") as {
					duration: number;
					at: number;
					offset: number;
				}[],
		);
	await page.route("**/speech", async (route) => {
		const { event } = route.request().postDataJSON() as { event: string };
		await route.fulfill({
			body: Buffer.from(wavOf(event === "e1" ? 0.11 : 0.44)),
			contentType: "audio/wav",
		});
	});
	const requests: string[] = [];
	await page.route("**/effect", async (route) => {
		const { target } = route.request().postDataJSON() as { target: string };
		requests.push(target);
		if (target === "@music") {
			await music.promise;
			return route.fulfill({
				body: Buffer.from(wavOf(4)),
				contentType: "audio/wav",
			});
		}
		await (target === "river" ? ambient.promise : action.promise);
		await route.fulfill({
			body: Buffer.from(wavOf(target === "river" ? 0.31 : 0.24)),
			contentType: "audio/wav",
		});
	});
	const scene = {
		...scenes[0],
		beats: [
			{
				id: "b1",
				events: [
					{ id: "e1", do: "narrate", text: "朝です。" },
					{ id: "e2", do: "wait", long: "long" },
				],
			},
			{
				id: "b2",
				events: [
					{ id: "e6", do: "say", who: "grandmother", text: "蒸気が出ます。" },
				],
			},
			{ id: "b3", events: [{ id: "e8", do: "wait", long: "long" }] },
		],
	};
	await writes(page, [
		{
			edits: [
				{ op: "change", set: { title: "川辺の効果音" } },
				...making.filter(({ op }) => op === "addCast" || op === "addProp"),
				{ op: "addScene", scene },
			],
			effects: [
				{ kind: "music", preset: "thinking", target: "@music" },
				{ kind: "ambient", preset: "rain", target: "river" },
				{ kind: "action", preset: "steam-valve", target: "e6", after: 0.15 },
			],
			says: "川辺で蒸気が出る場面です。",
		},
	]);
	await page.goto("/generative3d");
	await page.getByRole("checkbox", { name: "自動再生" }).check();
	const first = page.getByLabel("見たい場面");
	await first.fill("川辺で蒸気を出して。");
	await first.press("Enter");
	const durations = async () =>
		(await starts()).map(({ duration }) => duration);
	await expect.poll(durations, { timeout: 60_000 }).toContain(51);
	expect(await durations()).not.toContain(64);
	ambient.resolve();
	const waiting = page.getByText("次の効果音を待っています…", { exact: true });
	await expect(waiting).toBeVisible({ timeout: 20_000 });
	const position = await page.locator(".clock").innerText();
	expect(await durations()).toContain(71);
	expect(await durations()).not.toContain(84);
	await expect(page.locator(".clock")).toHaveText(position);
	expect(requests).not.toContain("@music");
	action.resolve();
	await expect.poll(durations).toContain(64);
	const played = await starts();
	const voice = played.filter(({ duration }) => duration === 84);
	const steam = played.filter(({ duration }) => duration === 64);
	expect(played.filter(({ duration }) => duration === 51)).toHaveLength(1);
	expect(voice).toHaveLength(1);
	expect(steam).toHaveLength(1);
	expect(steam[0]!.offset).toBe(0);
	expect(Math.abs(steam[0]!.at - voice[0]!.at - 0.15)).toBeLessThan(0.085);
	await expect.poll(() => requests.at(-1)).toBe("@music");
	expect(requests.slice(0, -1).sort()).toEqual(["e6", "river"]);
	// The picture reaches the end even with the score still outstanding.
	const replay = button(page, "最初から");
	await expect(replay).toBeVisible({ timeout: 20_000 });
	expect(await durations()).not.toContain(440);
	const received = page.waitForResponse("**/effect");
	music.resolve();
	await received;
	await replay.click();
	await expect.poll(durations).toContain(440);
	expect(requests.filter((target) => target === "@music")).toHaveLength(1);
	const id = new URL(page.url()).pathname.split("/").at(-1);
	await page.goto("/generative3d");
	expect(
		await page.evaluate(
			async (id) =>
				(await fetch(`/api/works/${id}`, { method: "DELETE" })).status,
			id,
		),
	).toBe(204);
});

test("plays ready Google chat speech before the next line and resumes only while wanted", async ({
	page,
}) => {
	test.setTimeout(150_000);
	const second = Promise.withResolvers<void>();
	const third = Promise.withResolvers<void>();
	const requested: string[] = [];
	await page.addInitScript(() => {
		const starts: number[] = [];
		Object.defineProperty(window, "voiceStarts", { value: starts });
		const start = AudioBufferSourceNode.prototype.start;
		AudioBufferSourceNode.prototype.start = function (...args) {
			if (this.buffer) starts.push(Math.round(this.buffer.duration * 100));
			start.apply(this, args);
		};
	});
	const spoken = () =>
		page.evaluate(() => Reflect.get(window, "voiceStarts") as number[]);
	await page.route("**/speech", async (route) => {
		const { event } = route.request().postDataJSON() as { event: string };
		requested.push(event);
		if (event === "e6") await second.promise;
		if (event === "e8") await third.promise;
		const seconds =
			({ e1: 0.51, e6: 0.87, e8: 0.67 } as Record<string, number>)[event] ??
			0.45;
		await route.fulfill({
			body: Buffer.from(wavOf(seconds - 0.4)),
			contentType: "audio/wav",
		});
	});
	const speechScene = {
		...scenes[0],
		beats: [
			{ id: "b1", events: [{ id: "e1", do: "narrate", text: "朝です。" }] },
			{
				id: "b2",
				events: [
					{ id: "e6", do: "say", who: "grandmother", text: "おはよう。" },
				],
			},
			{
				id: "b3",
				events: [
					{ id: "e8", do: "say", who: "grandmother", text: "よい天気です。" },
				],
			},
		],
	};
	const edits = [
		{ op: "change", set: { title: "朝のせりふ" } },
		...making.filter(({ op }) => op === "addCast" || op === "addProp"),
		{ op: "addScene", scene: speechScene },
	];
	await writes(page, [{ edits, says: "音声つきの場面です。" }]);
	await page.goto("/generative3d");
	await page.getByRole("checkbox", { name: "自動再生" }).check();
	const first = page.getByLabel("見たい場面");
	await first.fill("桃を拾う場面を作って。");
	await first.press("Enter");
	await expect.poll(spoken, { timeout: 60_000 }).toContain(51);
	const waiting = page.getByText("次のせりふの音声を待っています…", {
		exact: true,
	});
	await expect(waiting).toBeVisible({ timeout: 20_000 });
	const clock = page.locator(".clock");
	const stoppedAt = await clock.innerText();
	await expect.poll(spoken).not.toContain(87);
	await expect(clock).toHaveText(stoppedAt);
	second.resolve();
	await expect.poll(spoken).toContain(87);
	expect((await spoken()).filter((duration) => duration === 87)).toHaveLength(
		1,
	);

	await expect(waiting).toBeVisible({ timeout: 35_000 });
	await button(page, "止める").click();
	third.resolve();
	await expect(waiting).toHaveCount(0);
	await expect(button(page, "再生する")).toBeVisible();
	await expect.poll(spoken).not.toContain(67);
	const count = requested.length;
	await page.getByRole("checkbox", { name: "自動再生" }).uncheck();
	await button(page, "再生する").click();
	await expect(button(page, "止める")).toBeVisible();
	expect(requested).toHaveLength(count);
	expect(await spoken()).not.toContain(67);
	const id = new URL(page.url()).pathname.split("/").at(-1);
	await page.goto("/generative3d");
	const deleted = await page.evaluate(
		async (id) =>
			(await fetch(`/api/works/${id}`, { method: "DELETE" })).status,
		id,
	);
	expect(deleted).toBe(204);
});

test("a calculation goes straight from chat to the offline experiment", async ({
	page,
}) => {
	const writes: string[] = [];
	page.on("request", (request) => {
		if (request.method() === "POST")
			writes.push(new URL(request.url()).pathname);
	});
	await page.goto("/generative3d");
	const first = page.getByLabel("見たい場面");
	await first.fill("12枚と24枚の歯車の回転比は？");
	await first.press("Enter");
	await expect(page).toHaveURL(/\/generative3d\/lessons$/);
	const lesson = page.frameLocator('iframe[title="chat 単体版"]');
	await expect(lesson.getByText(/相手は逆向きに/)).toBeVisible();
	await page.getByRole("link", { name: "場面を頼む chat へ" }).click();
	await first.fill("地軸を0度にすると昼の長さはどうなる？");
	await first.press("Enter");
	await expect(lesson.getByText(/昼の長さは12時間00分です/)).toBeVisible();
	expect(writes).toEqual([]);
});

test("a chat keeps its prompt when an outdated module needs a reload", async ({
	page,
	wrong,
}) => {
	const modulePath = /\/assets\/server-[a-z0-9]+\.js$/;
	const posts: string[] = [];
	let missing = 0;
	await page.route(modulePath, async (route) => {
		missing++;
		await route.fulfill({ status: 404, body: "Not found" });
	});
	page.on("request", (request) => {
		if (request.method() === "POST")
			posts.push(new URL(request.url()).pathname);
	});
	await page.goto("/generative3d");
	const prompt = "馬が朝の草原を駆けるところを見せて。";
	const first = page.getByLabel("見たい場面");
	await first.fill(prompt);
	await first.press("Enter");
	await expect(page.getByRole("alert")).toContainText(
		"画面の部品を読み込めませんでした。",
	);
	const dialog = page.getByRole("dialog", { name: "エラーが起きました" });
	await expect(dialog.getByLabel("エラーの内容")).toHaveValue(
		/失敗した処理: 画面のモジュール読み込み/,
	);
	await dialog.getByRole("button", { name: "閉じる" }).click();
	await page.unroute(modulePath);
	await button(page, "入力を残して更新").click();
	await expect(first).toHaveValue(prompt);
	await expect(page.getByRole("alert")).toHaveCount(0);
	expect(missing).toBe(1);
	expect(posts).toEqual([]);
	// A 404 for the intercepted module is the only expected browser error.
	const notice = wrong.findIndex((line) =>
		/Failed to load resource:.*404/.test(line),
	);
	if (notice !== -1) wrong.splice(notice, 1);
});

test("a chat makes a scene, changes it and takes the change back", async ({
	page,
}) => {
	test.setTimeout(180_000);
	const other = await made(page, samples[1]!);
	const otherTitle = "囲炉裏のそば";
	expect(
		await page.evaluate(
			async ({ other, otherTitle }) => {
				const response = await fetch(`/api/works/${other}/edits`, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						revision: 1,
						edits: [{ op: "change", set: { title: otherTitle } }],
						says: "家の中を見せました。",
					}),
				});
				return response.ok;
			},
			{ other, otherTitle },
		),
	).toBe(true);

	const heavy: string[] = [];
	page.on("request", (request) => {
		const path = new URL(request.url()).pathname;
		// (The list of chats is short, and has nothing of what is in them.)
		if (path === "/api/works") return;
		if (path.startsWith("/api/") || /\.(glb|bin)$/.test(path)) heavy.push(path);
	});
	const { asked, gate } = await writes(page, [
		{ edits: making, says: "桃を拾う場面を作りました。", without: ["川の魚"] },
		{
			edits: [{ op: "change", id: scenes[0]!.id, set: { time: "night" } }],
			says: "夜にしました。",
		},
	]);
	const { promise, resolve } = Promise.withResolvers<void>();
	gate.until = promise;
	await page.goto("/generative3d");
	const first = page.getByLabel("見たい場面");
	await expect(first).toBeFocused();
	const sessions = page.getByRole("region", { name: "セッション一覧" });
	const artifact = page.getByRole("region", { name: "アーティファクト" });
	await expect(sessions).toBeVisible();
	await expect(
		page.getByRole("list", { name: "シナリオ例" }).getByRole("button"),
	).toHaveCount(5);
	expect((await sessions.boundingBox())!.x).toBeLessThan(
		(await first.boundingBox())!.x,
	);
	expect((await first.boundingBox())!.x).toBeLessThan(
		(await artifact.boundingBox())!.x,
	);
	await pictured(page, "chat-start");
	await page.getByRole("button", { name: "海辺の天文台を見せて。" }).click();
	await expect(first).toHaveValue("海辺の天文台を見せて。");
	await expect(first).toBeFocused();
	await first.fill("川で桃を拾うところを見せて。");
	expect(heavy).toEqual([]);
	await button(page, "見本を再生").click();
	await expect(artifact.locator(".picture-place")).toHaveAttribute(
		"data-state",
		"ready",
		{ timeout: 60_000 },
	);
	await expect(button(page, "見本を止める")).toBeVisible();
	await button(page, "見本を止める").click();
	await pictured(page, "chat-start-preview");
	await first.press("Enter");
	await expect(page).toHaveURL(/\/generative3d\/[a-z0-9]+$/);
	await expect(page.getByRole("timer")).toBeVisible();
	await expect(page.getByText("作っています…")).toBeVisible({
		timeout: 30_000,
	});
	await pictured(page, "chat-asking");
	resolve();
	const log = page.getByRole("log", { name: "会話" });
	await expect(log).toContainText("桃を拾う場面を作りました。");
	await expect(log).toContainText("用意が無くて出せなかった物：川の魚");
	const picture = page.locator(".picture-place");
	await expect(picture).toHaveAttribute("data-state", "ready", {
		timeout: 60_000,
	});
	// Nothing plays, and nothing is heard, before somebody says so.
	await expect(button(page, "再生する")).toBeEnabled();
	await pictured(page, "chat-made");
	const autoplay = page.getByRole("checkbox", { name: "自動再生" });
	await expect(autoplay).not.toBeChecked();
	await autoplay.check();

	const next = page.getByLabel("続けて頼む");
	// What is made while somebody looks at another page is played when they are back.
	const away = (hidden: boolean) =>
		page.evaluate((hidden) => {
			Object.defineProperty(document, "hidden", {
				configurable: true,
				value: hidden,
			});
			document.dispatchEvent(new Event("visibilitychange"));
		}, hidden);
	await next.fill("夜にして");
	await away(true);
	await next.press("Enter");
	await expect(log).toContainText("夜にしました。");
	await page.waitForTimeout(500);
	await expect(button(page, "再生する")).toBeVisible();
	await away(false);
	await expect(button(page, "止める")).toBeVisible({ timeout: 60_000 });
	await expect(picture).toHaveAttribute("data-state", "ready", {
		timeout: 60_000,
	});
	await page.waitForTimeout(500);
	await pictured(page, "chat-changed");
	await next.fill("元に戻して");
	await next.press("Enter");
	await expect(log).toContainText("一つ前に戻しました。");
	await button(page, "版の履歴").click();
	await expect(button(page, "やり直す")).toBeEnabled();
	await button(page, "閉じる").click();
	expect(asked).toEqual(["川で桃を拾うところを見せて。", "夜にして"]);

	// What was done is still told when the page is opened anew, and nothing is asked for twice.
	await page.reload();
	await expect(log).toContainText("桃を拾う場面を作りました。");
	await expect(log).not.toContainText("夜にしました。");
	await expect(picture).toHaveAttribute("data-state", "ready", {
		timeout: 60_000,
	});
	expect(asked).toHaveLength(2);
	// (Only what was just made plays by itself.)
	await expect(autoplay).toBeChecked();
	await expect(button(page, "再生する")).toBeEnabled();

	await page.setViewportSize({ width: 390, height: 844 });
	await expect(button(page, "送る")).toBeInViewport({ ratio: 1 });
	expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390);
	await page.waitForTimeout(300);
	await pictured(page, "chat-phone");
	// On a low page there is still room for what is said.
	await page.setViewportSize({ width: 640, height: 360 });
	expect((await log.locator("..").boundingBox())!.height).toBeGreaterThan(150);
	await button(page, "送る").scrollIntoViewIfNeeded();
	await expect(button(page, "送る")).toBeInViewport({ ratio: 1 });

	// It is found again among the ones there have been, until it is thrown away.
	await page.setViewportSize({ width: 1280, height: 720 });
	await expect(sessions.getByRole("link", { name: title })).toHaveAttribute(
		"aria-current",
		"page",
	);
	await next.fill("送っていない依頼");
	await sessions.getByRole("link", { name: otherTitle }).click();
	await expect(log).toContainText("家の中を見せました。");
	await expect(next).toHaveValue("");
	await expect(artifact.getByText(otherTitle)).toBeVisible();
	await sessions.getByRole("link", { name: title }).click();
	await expect(log).toContainText("桃を拾う場面を作りました。");
	await page.getByRole("link", { name: "新しいチャット" }).click();
	const again = sessions.getByRole("link", { name: title });
	await expect(again).toBeVisible();
	await pictured(page, "chat-recent");
	await page.setViewportSize({ width: 390, height: 844 });
	const showSessions = button(page, "セッション一覧");
	await expect(sessions).toBeHidden();
	await showSessions.click();
	await expect(showSessions).toHaveAttribute("aria-expanded", "true");
	await expect(again).toBeVisible();
	expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390);
	await pictured(page, "chat-recent-phone");
	await button(page, `「${title}」を削除`).click();
	await pictured(page, "chat-remove");
	await button(page, "削除する").click();
	await expect(again).toHaveCount(0);
});

test("previews a script and writes several branches with separate conversations", async ({
	page,
}) => {
	test.setTimeout(120_000);
	const id = await made(page, samples[0]!);
	const change = (text: string) => ({
		edits: [{ op: "change", id: "e6", set: { text } }],
		says: text,
		without: [],
	});
	told.script.push(
		change("二つめのせりふ。"),
		change("三つめのせりふ。"),
		change("初版からの別案。"),
		change("もう一つの別案。"),
	);
	const plan = { kind: "scene", title: "", says: "", core: [], shows: [] };
	told.plan.push(plan, plan);
	const submit = async (label: string, request: string) => {
		const field = page.getByLabel(label);
		await field.fill(request);
		await field.press("Enter");
	};
	const history = async () =>
		page.evaluate(
			async (id: string) =>
				(await fetch("/api/works/" + id + "/versions")).json(),
			id,
		);
	await page.goto("/generative3d/" + id);
	const log = page.getByRole("log", { name: "会話" });
	await submit("続けて頼む", "二つめにして");
	await expect(log).toContainText("二つめのせりふ。");
	await submit("続けて頼む", "三つめにして");
	await expect(log).toContainText("三つめのせりふ。");
	const saved = await history();
	const select = page.getByRole("combobox", { name: "台本のリビジョン" });
	await expect(select.locator("option")).toHaveCount(3);
	await expect(
		log.getByRole("button", { name: "第1版の台本を読み込む" }),
	).toBeVisible();
	await expect(page.locator(".picture-place")).toHaveAttribute(
		"data-state",
		"ready",
		{ timeout: 30_000 },
	);
	await pictured(page, "chat-revisions");
	await log.getByRole("button", { name: "第2版の台本を読み込む" }).click();
	await expect(page.getByText("第2版を表示中")).toBeVisible();
	await expect(log).not.toContainText("三つめにして");
	const script = page
		.getByRole("region", { name: "chat", exact: true })
		.getByRole("article");
	await expect(script).toContainText("二つめのせりふ。");
	await expect(script).not.toContainText("三つめのせりふ。");
	await expect(select.locator("option:checked")).toContainText("第2版");
	await button(page, "台本を読む").click();
	const dialog = page.getByRole("dialog");
	await expect(dialog).toContainText("二つめのせりふ。");
	await expect(dialog).not.toContainText("三つめのせりふ。");
	await button(page, "閉じる").click();
	await expect(button(page, "再生する")).toBeEnabled({ timeout: 30000 });
	await button(page, "再生する").click();
	await expect(button(page, "止める")).toBeVisible();
	await button(page, "今の版に戻る").click();
	await expect(log).toContainText("三つめにして");
	expect(await history()).toEqual(saved);
	const row = (i: number) =>
		dialog.getByRole("listitem", { name: "第" + i + "版", exact: true });
	for (const [question, answer] of [
		["猫を登場させる", "初版からの別案。"],
		["犬を登場させる", "もう一つの別案。"],
	] as const) {
		await button(page, "版の履歴").click();
		await row(1).getByRole("button", { name: "ここから別案を作る" }).click();
		await expect(page.getByText("第1版から台本を直す")).toBeVisible();
		await submit("別案の依頼", question);
		await expect(log).toContainText(answer);
		await expect(log).not.toContainText("二つめにして");
	}
	await page.reload();
	await expect(log).toContainText("犬を登場させる");
	await expect(log).not.toContainText("猫を登場させる");
	await expect(select.locator("option")).toHaveCount(5);
	const options = await select.locator("option").allTextContents();
	expect(options[3]).toContain("第1版から");
	expect(options[4]).toContain("今の版");
	const original = await history();
	await select.selectOption({ index: 3 });
	await expect(log).toContainText("猫を登場させる");
	await expect(script).toContainText("初版からの別案。");
	await expect(log).not.toContainText("犬を登場させる");
	await select.selectOption({ index: 4 });
	await expect(log).toContainText("犬を登場させる");
	await expect(script).toHaveCount(0);
	expect(await history()).toEqual(original);
	await button(page, "版の履歴").click();
	await expect(row(5)).toContainText("第1版から");
	await expect(row(3)).toContainText("第2版から");
	await pictured(page, "chat-branches");
	await row(2).getByRole("button", { name: "この版にする" }).click();
	await expect(log).toContainText("二つめにして");
	await button(page, "版の履歴").click();
	await button(page, "取り消す").click();
	await expect(log).toContainText("一つ前に戻しました。");
	await button(page, "版の履歴").click();
	await button(page, "やり直す").click();
	await expect(dialog.getByRole("listitem")).toHaveCount(3);
	await row(4).getByRole("button", { name: "この続きへ" }).click();
	await expect(log).toContainText("猫を登場させる");
	await expect(log).not.toContainText("犬を登場させる");
	expect((await history()).versions).toHaveLength(5);
	await page.setViewportSize({ width: 390, height: 844 });
	await expect(select).toBeInViewport({ ratio: 1 });
	await select.selectOption({ index: 0 });
	await expect(page.getByText("第1版を表示中")).toBeVisible();
	expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390);
	await expect(page.locator(".picture-place")).toHaveAttribute(
		"data-state",
		"ready",
		{ timeout: 30000 },
	);
	await expect(button(page, "ここから別案を作る")).toBeInViewport();
	await pictured(page, "chat-preview-phone");
});
