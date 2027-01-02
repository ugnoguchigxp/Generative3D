/** @jest-environment jsdom */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	createMemoryHistory,
	createRouter,
	RouterProvider,
} from "@tanstack/react-router";
import {
	act,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "bun:test";
import { assignChatVoices } from "@shared/chat-speech";
import { sample, type Work } from "@shared/play";
import { fakeHost } from "../../test/host";
import type { Chat } from "@shared/schemas/chats";
import type { OpenWork } from "@shared/schemas/works";
import { plan as leverPlan, seesaw } from "../../../../test/fixtures/seesaw";
import { fakeServer } from "../../test/server";
import { ApiStatusError } from "../api";
import { router } from "../router";

const stages: ReturnType<typeof fakeHost>[] = [];
type StageAudio = Parameters<
	typeof import("../domains/stage/drawn/host").openHost
>[0];
const stageAudio: StageAudio[] = [];
let failPreview = false;
vi.mock("../domains/stage/drawn/host", () => ({
	openHost(chat?: StageAudio) {
		if (failPreview) throw new Error("preview unavailable");
		const stage = fakeHost();
		stages.push(stage);
		stageAudio.push(chat);
		return stage.host;
	},
}));
vi.mock("../domains/made/model", () => ({
	ModelPicture: () => <p>模型の試写</p>,
	ModelControls: ({ take }: { take: () => void }) => (
		<button type="button" onClick={take}>
			絵を見やすくする
		</button>
	),
	ModelComing: () => <p>模型を用意しています</p>,
}));
vi.mock("../domains/made/drawn/room", () => ({
	createRoom: () => ({
		now: () => ({ state: "empty" }),
		put: vi.fn(),
		close: vi.fn(),
	}),
}));
afterEach(() => {
	failPreview = false;
	vi.unstubAllGlobals();
	localStorage.clear();
});

const versions = {
	head: 2,
	versions: [
		{
			id: 2,
			parent: 1,
			by: "ai",
			says: "桃を流しました。",
			asked: [
				{
					request: "桃を見せて",
					says: "桃を流しました。",
					without: ["川の魚"],
				},
			],
		},
		{ id: 1, parent: null, by: "person", says: "", asked: [] },
	].map((it) => ({ ...it, madeAt: "2026-12-31T00:00:00.000Z" })),
};
const chat = (id: string, title: string, request?: string): Chat => ({
	id,
	title,
	...(request && { request }),
	updatedAt: "2026-12-31T00:00:00.000Z",
});

/** The chat with an API in which one work is, that is made when a chat is begun. */
function open(
	path: string,
	{
		known = false,
		branch,
		problem,
		chats = [],
		voiceCast,
		model,
		work,
		plan = { kind: "scene", title: "", says: "" },
	}: {
		known?: boolean;
		branch?: (path: string, body: unknown, open: OpenWork) => unknown;
		problem?: ApiStatusError;
		chats?: Chat[];
		/** What whoever reads a request makes of it. */
		plan?: {
			kind: string;
			title: string;
			says: string;
			core?: string[];
			shows?: string[];
		};
		model?: OpenWork["model"];
		work?: Work;
		voiceCast?: { voices: string[]; select(body: unknown): unknown };
	} = {},
) {
	const fake = fakeServer(work);
	const { server } = fake;
	const opened = (): OpenWork => ({
		...fake.opened(),
		...(model && { model }),
	});
	const paths: string[] = [];
	/** Set, the API has this against everything. */
	const against = { problem };
	const kept: unknown[] = [];
	const answerTo = async (
		method: string,
		path: string,
		body: never,
		signal: AbortSignal,
	) => {
		if (against.problem) throw against.problem;
		const result = branch?.(path, body, opened());
		if (result !== undefined) return result;
		if (path === "/api/works") return method === "GET" ? chats : opened();
		if (path === "/api/works/w1/made/plan") return plan;
		if (path === "/api/works/w1/made/keep") {
			kept.push(body);
			return opened();
		}
		if (method === "DELETE") {
			const [gone] = chats.splice(
				chats.findIndex(({ id }) => path.endsWith(`/${id}`)),
				1,
			);
			return gone;
		}
		const [, way] = /^\/api\/works\/w1(?:\/([\w-]+))?$/.exec(path) ?? [];
		if (way === "speech" || way === "effect") return { clip: way };
		if (way === "versions")
			return known ? versions : { head: 1, versions: [versions.versions[1]] };
		if (way === "head") return server.goTo(body);
		if (way === "ask") return server.ask(body, signal);
		if (way === "revision") return { revision: await server.revision() };
		if (way === "voice-cast" && voiceCast)
			return method === "GET" ? voiceCast.voices : voiceCast.select(body);
		return opened();
	};
	vi.stubGlobal(
		"fetch",
		vi.fn(async (url: string | URL, init?: RequestInit) => {
			const method = init?.method ?? "GET";
			paths.push(`${method} ${url}`);
			try {
				const body = init?.body ? JSON.parse(String(init.body)) : undefined;
				const signal = init?.signal ?? new AbortController().signal;
				return Response.json(
					await answerTo(method, String(url), body as never, signal),
				);
			} catch (error) {
				if (!(error instanceof ApiStatusError)) throw error;
				return Response.json(error.problem, { status: error.status });
			}
		}),
	);
	const history = createMemoryHistory({ initialEntries: [path] });
	const local = createRouter({ routeTree: router.routeTree, history });
	render(
		<QueryClientProvider
			client={
				new QueryClient({ defaultOptions: { queries: { retry: false } } })
			}
		>
			<RouterProvider router={local} />
		</QueryClientProvider>,
	);
	return { ...fake, paths, against, kept, history, user: userEvent.setup() };
}
const button = (name: string) => screen.getByRole("button", { name });
const log = () => screen.getByRole("log", { name: "会話" });

describe("a chat", () => {
	it("plays the sample on demand and closes it without creating a session", async () => {
		const previous = stages.length;
		const { user, paths } = open("/generative3d");
		const play = await screen.findByRole("button", { name: "見本を再生" });
		expect(stages).toHaveLength(previous);
		await user.click(play);
		await user.click(
			await screen.findByRole("button", { name: "見本を止める" }),
		);
		const example = stages.at(-1)!;
		const position = screen.getByRole("slider", {
			name: "見本の再生位置（秒）",
		});
		fireEvent.change(position, { target: { value: "1.5" } });
		expect(example.host.now().second).toBe(1.5);
		await user.click(play);
		expect(example.host.now().playing).toBe(true);
		act(() => example.set({ state: "lost", playing: false }));
		expect(await screen.findByText("見本を再生できません。")).toBeVisible();
		await user.click(play);
		await screen.findByRole("button", { name: "見本を止める" });
		expect(example.closed()).toBe(true);
		const another = stages.at(-1)!;
		await user.click(screen.getByRole("link", { name: "ホーム" }));
		await screen.findByRole("navigation", { name: "機能一覧" });
		expect(another.closed()).toBe(true);
		expect(paths).toEqual(["GET /api/works"]);
	});

	it("leaves the preview ready to retry when its stage fails to open", async () => {
		failPreview = true;
		const { user } = open("/generative3d");
		await user.click(await screen.findByRole("button", { name: "見本を再生" }));
		expect(await screen.findByText("見本を再生できません。")).toBeVisible();
		failPreview = false;
		await user.click(button("見本を再生"));
		expect(
			await screen.findByRole("button", { name: "見本を止める" }),
		).toBeVisible();
	});

	it("requests clips for the open chat and shows its playback status", async () => {
		const work = structuredClone(sample);
		work.sound = { ...work.sound, told: { name: "young-woman-calm" } };
		const { paths } = open("/generative3d/w1", { work });
		await screen.findByLabelText("続けて頼む");
		const audio = stageAudio.at(-1)!;
		const signal = new AbortController().signal;
		await audio.read(1, "line", signal);
		await audio.readEffect(1, "door", signal);
		expect(paths).toContain("POST /api/works/w1/speech");
		expect(paths).toContain("POST /api/works/w1/effect");
		const stage = stages.at(-1)!;
		act(() => stage.set({ speech: "waiting", effect: "waiting" }));
		expect(screen.getByText("次の効果音を待っています…")).toBeVisible();
		act(() => stage.set({ effect: undefined }));
		expect(screen.getByText("次のせりふの音声を待っています…")).toBeVisible();
		act(() => stage.set({ speech: "blocked" }));
		expect(screen.getByText(/音声を有効にするには/)).toBeVisible();
		act(() => stage.set({ speech: "failed", effect: "failed" }));
		expect(screen.getByText(/字幕で表示します/)).toBeVisible();
		expect(screen.getByText(/効果音を省いて再生します/)).toBeVisible();
	});

	it("shows the saved model and talks through the plan for the next one", async () => {
		const model: OpenWork["model"] = {
			player: 1,
			code: seesaw(),
			plan: leverPlan,
			per: { force: 0.01 },
		};
		const { user } = open("/generative3d/w1", { model, plan: leverPlan });
		const answers = fetch;
		const writing = Promise.withResolvers<Response>();
		vi.stubGlobal("fetch", (url: string, init?: RequestInit) =>
			url.endsWith("/made/write") ? writing.promise : answers(url, init),
		);
		expect(await screen.findByText("模型の試写")).toBeVisible();
		expect(screen.queryByRole("link", { name: "細かく直す" })).toBeNull();
		await user.click(button("絵を見やすくする"));
		await user.type(
			screen.getByLabelText("続けて頼む"),
			"支点を動かして{Enter}",
		);
		try {
			expect(await screen.findByText(leverPlan.says)).toBeVisible();
			expect(screen.getByText("重りの位置で傾きが変わる")).toBeVisible();
			expect(screen.getByText("回す強さの矢印")).toBeVisible();
		} finally {
			writing.resolve(
				Response.json({ message: "書けません。" }, { status: 500 }),
			);
		}
		await within(log()).findByText("書けません。");
	});

	it("keeps the saved voice when a selection fails and accepts another choice", async () => {
		const kore = "ja-JP-Chirp3-HD-Kore";
		const original = "ja-JP-Chirp3-HD-Pulcherrima";
		const puck = "ja-JP-Chirp3-HD-Puck";
		const aoede = "ja-JP-Chirp3-HD-Aoede";
		const select = vi.fn((body: unknown) => {
			const saved = opened();
			const attempt = select.mock.calls.length;
			if (attempt === 1) throw new Error("network unavailable");
			if (attempt === 2) {
				expect(body).toEqual({
					revision: saved.revision,
					role: "grandmother",
					voice: puck,
				});
				throw new ApiStatusError(409, {
					message: "先に更新されました。",
					now: saved,
				});
			}
			expect(body).toEqual({
				revision: saved.revision,
				role: "grandmother",
				voice: aoede,
			});
			return {
				...saved,
				revision: saved.revision + 1,
				voiceCast: assignChatVoices(saved.work, [
					{ role: "grandmother", voice: aoede },
				]),
			};
		});
		const { opened, paths, user } = open("/generative3d/w1", {
			voiceCast: { voices: [kore, puck, aoede], select },
		});
		const panel = await screen.findByText("声の配役");
		expect(paths).not.toContain("GET /api/works/w1/voice-cast");
		await user.click(panel);
		const actor = await screen.findByRole("combobox", { name: "おばあさん" });
		await waitFor(() =>
			expect(
				within(actor).getByRole("option", {
					name: "Pulcherrima（女性・低め）",
				}),
			).toBeDisabled(),
		);
		expect(actor).toHaveValue(original);
		expect(
			within(actor).getByRole("option", {
				name: "Aoede（女性・中音） おすすめ",
			}),
		).toBeEnabled();
		await user.selectOptions(actor, puck);
		expect(await screen.findByRole("alert")).toHaveTextContent(
			"声の配役を保存できませんでした。",
		);
		expect(actor).toHaveValue(original);
		await user.selectOptions(actor, puck);
		expect(await screen.findByRole("alert")).toHaveTextContent(
			"先に更新されました。",
		);
		expect(actor).toHaveValue(original);
		await user.selectOptions(actor, aoede);
		await waitFor(() => expect(actor).toHaveValue(aoede));
		expect(screen.queryByRole("alert")).toBeNull();
		expect(screen.getByRole("combobox", { name: "ナレーター" })).toHaveValue(
			kore,
		);
	});

	it("routes a calculation from an open work without asking the writer or saving an edit", async () => {
		const { user, paths, asked, history } = open("/generative3d/w1", {
			known: true,
		});
		const question = "地軸を0度にすると昼の長さはどうなる？";
		await user.type(
			await screen.findByLabelText("続けて頼む"),
			`${question}{Enter}`,
		);
		const frame = await screen.findByTitle("chat 単体版");
		expect(history.location.pathname).toBe("/generative3d/lessons");
		expect(
			new URLSearchParams(frame.getAttribute("src")!.split("#ask?")[1]).get(
				"question",
			),
		).toBe(question);
		expect(
			screen.getByRole("link", { name: "元の chat に戻る" }),
		).toHaveAttribute("href", "/generative3d/w1");
		expect(paths.filter((path) => path.startsWith("POST"))).toEqual([]);
		expect(asked).toEqual([]);
	});

	it("answers in words where there is nothing to be shown", async () => {
		const says = "猫は安心すると喉を鳴らします。";
		const { user, kept, asked } = open("/generative3d", {
			plan: { kind: "words", title: "猫", says },
		});
		await user.type(
			await screen.findByLabelText("見たい場面"),
			"なぜ？{Enter}",
		);
		expect(await screen.findByText(says)).toBeVisible();
		expect(kept).toEqual([{ revision: 1, request: "なぜ？", says }]);
		expect(asked).toEqual([]);
	});

	it("makes a work of the first request, and goes on with the next", async () => {
		const { user, paths, asked, history } = open("/generative3d");
		const first = await screen.findByLabelText("見たい場面");
		expect(document.title).toBe("chat");
		expect(button("送る")).toBeDisabled();
		await user.click(button("てこの原理を見せて。"));
		expect(first).toHaveValue("てこの原理を見せて。");
		// Nothing is made before it is sent.
		expect(paths).toEqual(["GET /api/works"]);
		await user.type(first, "{Enter}");
		expect(await screen.findByText("驚きを強めました。")).toBeVisible();
		expect(history.location.pathname).toBe("/generative3d/w1");
		expect(document.title).toBe("chat");
		expect(paths.filter((it) => it.startsWith("POST"))).toEqual([
			"POST /api/works",
			"POST /api/works/w1/made/plan",
			"POST /api/works/w1/ask",
		]);
		expect(log()).toHaveTextContent("てこの原理を見せて。");
		expect(log()).toHaveTextContent("用意が無くて出せなかった物：踊り");
		expect(button("再生する")).toBeEnabled();
		expect(stages.at(-1)!.host.now().playing).toBe(false);
		// Names that are not in Japanese are for whoever edits.
		expect(button("上から")).toBeVisible();
		expect(screen.queryByRole("button", { name: "up-the-bank" })).toBeNull();

		const next = screen.getByLabelText("続けて頼む");
		await user.type(next, "夜にして{Shift>}{Enter}{/Shift}暗く");
		expect(next).toHaveValue("夜にして\n暗く");
		// The Enter that ends the choosing of characters sends nothing.
		fireEvent.keyDown(next, { key: "Enter", keyCode: 229 });
		expect(asked).toHaveLength(1);
		await user.click(button("送る"));
		await waitFor(() => expect(asked).toHaveLength(2));
		expect(next).toHaveValue("");
		expect(asked).toEqual(["てこの原理を見せて。", "夜にして\n暗く"]);
	});

	it("plays what was made by itself once somebody wants that, and keeps to it", async () => {
		const { user } = open("/generative3d");
		const first = await screen.findByLabelText("見たい場面");
		const wanted = () => screen.getByRole("checkbox", { name: "自動再生" });
		expect(wanted()).not.toBeChecked();
		act(() => {
			localStorage.setItem("chat-autoplay", "on");
			window.dispatchEvent(
				new StorageEvent("storage", { key: "chat-autoplay" }),
			);
		});
		expect(wanted()).toBeChecked();
		await user.type(first, "馬{Enter}");
		await screen.findByText("驚きを強めました。");
		expect(wanted()).toBeChecked();
		expect(button("止める")).toBeVisible();
		await user.click(button("止める"));
		await user.click(wanted());
		await user.type(screen.getByLabelText("続けて頼む"), "夜にして{Enter}");
		await waitFor(() =>
			expect(screen.getAllByText("驚きを強めました。")).toHaveLength(2),
		);
		expect(stages.at(-1)!.host.now().playing).toBe(false);
	});

	it("goes back and forward, and leaves its stage closed", async () => {
		const { user, opened } = open("/generative3d/w1", { known: true });
		// What was done before is told by its versions.
		expect(await screen.findByText("桃を流しました。")).toBeVisible();
		expect(log()).toHaveTextContent("桃を見せて");
		expect(log()).toHaveTextContent("用意が無くて出せなかった物：川の魚");
		expect(button("取り消す")).toBeDisabled();
		await user.type(screen.getByLabelText("続けて頼む"), "驚かせて{Enter}");
		await screen.findByText("驚きを強めました。");
		await user.click(button("取り消す"));
		expect(await screen.findByText("一つ前に戻しました。")).toBeVisible();
		await user.click(button("やり直す"));
		expect(await screen.findByText("やり直しました。")).toBeVisible();
		expect(opened().version).toBe(2);
		expect(screen.getByRole("link", { name: "細かく直す" })).toHaveAttribute(
			"href",
			"/works/w1",
		);
		const stage = stages.at(-1)!;
		await user.click(screen.getByRole("link", { name: "新しいチャット" }));
		expect(await screen.findByLabelText("見たい場面")).toHaveValue("");
		expect(stage.closed()).toBe(true);
	});

	it("tells that it is being written, and sends once more what was given up", async () => {
		const { user, gate, asked } = open("/generative3d/w1");
		const next = await screen.findByLabelText("続けて頼む");
		const { promise, resolve } = Promise.withResolvers<void>();
		gate.until = promise;
		await user.type(next, "驚かせて{Enter}");
		expect(await screen.findByRole("timer")).toBeVisible();
		expect(screen.getByText("書いています")).toHaveAttribute("role", "status");
		await user.type(next, "夜にして{Enter}");
		// It can be written meanwhile, and not sent.
		expect(next).toHaveValue("夜にして");
		expect(asked).toEqual(["驚かせて"]);
		await user.click(button("やめる"));
		await waitFor(() => expect(next).toHaveFocus());
		expect(await screen.findByText("やめました。")).toBeVisible();
		resolve();
		await user.click(button("もう一度頼む"));
		expect(await screen.findByText("驚きを強めました。")).toBeVisible();
		expect(asked).toEqual(["驚かせて", "驚かせて"]);
	});

	it("opens a dialog when something went wrong, with all that is known of it to be copied", async () => {
		const { user, against, asked } = open("/generative3d/w1");
		const next = await screen.findByLabelText("続けて頼む");
		against.problem = new ApiStatusError(502, {
			message: "AI から答えをもらえませんでした。",
			detail: "Error: claude ended with 1: not logged in",
		});
		await user.type(next, "矢を射て{Enter}");
		const dialog = await screen.findByRole("dialog", {
			name: "エラーが起きました",
		});
		expect(dialog).toHaveTextContent("AI から答えをもらえませんでした。");
		const report =
			within(dialog).getByLabelText<HTMLTextAreaElement>("エラーの内容").value;
		for (const said of [
			"頼んだ文: 矢を射て",
			"w1（revision 1、version 1）",
			"POST /api/works/w1/ask",
			"HTTP 502",
			"claude ended with 1: not logged in",
		])
			expect(report).toContain(said);
		await user.click(button("コピーする"));
		expect(await within(dialog).findByText("コピーしました。")).toBeVisible();
		expect(await navigator.clipboard.readText()).toBe(report);
		await user.click(within(dialog).getByRole("button", { name: "閉じる" }));
		expect(dialog).not.toBeVisible();

		// It is there to be opened again, and to be taken by hand where the browser does not copy.
		await user.click(button("エラーの詳細"));
		expect(dialog).toBeVisible();
		vi.spyOn(navigator.clipboard, "writeText").mockRejectedValueOnce(
			new Error("not allowed"),
		);
		await user.click(button("コピーする"));
		expect(
			await within(dialog).findByText(/コピーできませんでした。/),
		).toBeVisible();
		await user.click(within(dialog).getByRole("button", { name: "閉じる" }));

		against.problem = undefined;
		await user.click(button("もう一度頼む"));
		expect(await screen.findByText("驚きを強めました。")).toBeVisible();
		expect(asked).toEqual(["矢を射て"]);
		expect(
			screen.getAllByRole("button", { name: "エラーの詳細" }),
		).toHaveLength(1);
	});

	it("lists the ones there have been, and is rid of one if that is meant", async () => {
		const chats = [
			chat("w1", "桃を拾う", "桃を見せて"),
			chat("w2", "", "馬を見せて"),
			...Array.from({ length: 10 }, (_, i) => chat(`x${i}`, `その${i}`)),
		];
		const { user, paths, against, history } = open("/generative3d", { chats });
		const sessions = await screen.findByRole("region", {
			name: "セッション一覧",
		});
		await within(sessions).findByRole("list");
		const names = () =>
			within(within(sessions).getByRole("list"))
				.getAllByRole("link")
				.map((it) => it.firstElementChild!.textContent);
		expect(names()).toHaveLength(10);
		expect(names().slice(0, 2)).toEqual(["桃を拾う", "馬を見せて"]);
		await user.click(button("ほかの2件も出す"));
		expect(names()).toHaveLength(12);

		await user.click(button("「馬を見せて」を削除"));
		const dialog = screen.getByRole("dialog", { name: "chat を削除" });
		expect(dialog).toHaveTextContent(
			"会話、音声、効果音、BGM、解説用の模型を削除",
		);
		expect(dialog).toHaveTextContent("台本は過去の版も含めて削除済み");
		await user.click(button("やめる"));
		expect(paths.filter((it) => it.startsWith("DELETE"))).toEqual([]);
		await user.click(button("「馬を見せて」を削除"));
		await user.click(button("削除する"));
		await waitFor(() => expect(names()).toHaveLength(11));
		expect(names()).not.toContain("馬を見せて");
		expect(paths).toContain("DELETE /api/works/w2");

		await user.click(button("「その0」を削除"));
		against.problem = new ApiStatusError(404, { message: "ありません。" });
		await user.click(button("削除する"));
		expect(
			await screen.findByText("セッション一覧を読み込めませんでした。"),
		).toBeVisible();
		against.problem = undefined;
		await user.click(screen.getByRole("link", { name: "ホーム" }));
		await user.click(await screen.findByRole("link", { name: /^chat/ }));
		await user.click(button("セッション一覧"));
		expect(button("セッション一覧")).toHaveAttribute("aria-expanded", "true");
		await user.click(await screen.findByRole("link", { name: /^桃を拾う/ }));
		expect(await screen.findByLabelText("続けて頼む")).toBeVisible();
		expect(history.location.pathname).toBe("/generative3d/w1");
		expect(button("セッション一覧")).toHaveAttribute("aria-expanded", "false");
		expect(
			await screen.findByRole("link", { name: "桃を拾う" }),
		).toHaveAttribute("aria-current", "page");
	});

	it("tells that it could not begin, and keeps what was written", async () => {
		const { user, against } = open("/generative3d");
		against.problem = new ApiStatusError(500, { message: "書けません。" });
		const first = await screen.findByLabelText("見たい場面");
		await user.type(first, "馬{Enter}");
		expect(await screen.findByRole("alert")).toHaveTextContent("書けません。");
		expect(first).toHaveValue("馬");
		expect(button("送る")).toBeEnabled();
		expect(
			screen.getByLabelText<HTMLTextAreaElement>("エラーの内容").value,
		).toContain("POST /api/works\n- 結果: HTTP 500");
	});

	it("does not fetch back whoever went elsewhere before it began", async () => {
		const { user, asked, history, paths } = open("/generative3d");
		const answers = fetch;
		const { promise, resolve } = Promise.withResolvers<void>();
		vi.stubGlobal(
			"fetch",
			vi.fn(async (...asked: Parameters<typeof fetch>) => {
				await promise;
				return answers(...asked);
			}),
		);
		const first = await screen.findByLabelText("見たい場面");
		await user.type(first, "馬{Enter}");
		await user.click(screen.getByRole("link", { name: "ホーム" }));
		await screen.findByRole("navigation", { name: "機能一覧" });
		resolve();
		await waitFor(() => expect(paths).toContain("POST /api/works"));
		await Bun.sleep(50);
		expect(history.location.pathname).toBe("/");
		expect(asked).toEqual([]);
	});

	it("tells that it is being opened, and opens another version where one cannot be read", async () => {
		const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
		const torn = new ApiStatusError(500, { message: "読めません。" });
		const { user, against } = open("/generative3d/w1", { known: true });
		const answers = fetch;
		const { promise, resolve } = Promise.withResolvers<void>();
		vi.stubGlobal(
			"fetch",
			vi.fn(async (...asked: Parameters<typeof fetch>) => {
				await promise;
				// (Its versions can be read, whatever is in one of them.)
				const listed = /versions|revision/.test(String(asked[0]));
				against.problem = listed || healed ? undefined : torn;
				if (String(asked[0]).endsWith("/head")) {
					healed = true;
					return Response.json({ ...opened(), version: 1 });
				}
				return answers(...asked);
			}),
		);
		let healed = false;
		const { opened } = fakeServer();
		expect(
			await screen.findByText("chat を開いています…", {}, { timeout: 3000 }),
		).toBeVisible();
		resolve();
		expect(await screen.findByText("読めません。")).toBeVisible();
		const [other] = await screen.findAllByRole("button", {
			name: "この版にする",
		});
		await user.click(other!);
		expect(await screen.findByLabelText("続けて頼む")).toBeVisible();
		quiet.mockRestore();
	});

	it("leads to a new one from one that is not there", async () => {
		const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
		open("/generative3d/w1", {
			problem: new ApiStatusError(404, { message: "作品がありません。" }),
		});
		expect(await screen.findByText("作品がありません。")).toBeVisible();
		expect(
			screen.getByRole("link", { name: "新しい chat を始める" }),
		).toHaveAttribute("href", "/generative3d");
		quiet.mockRestore();
	});
});

it("previews older scripts without saving, protects a failed branch and retries with one key", async () => {
	const sent: unknown[] = [];
	const versions = [1, 2, 3, 4].map((id) => ({
		id,
		parent: id === 1 ? null : id === 4 ? 1 : id - 1,
		kind: "script",
		by: id === 2 ? "person" : "ai",
		says: "台本" + id,
		asked: [],
		madeAt: "2027-01-01T00:00:00Z",
	}));
	const { user, paths, opened } = open("/generative3d/w1", {
		branch(path, body, now) {
			if (path.endsWith("/versions"))
				return { revision: now.revision, head: now.version, versions };
			if (path.endsWith("/versions/3"))
				throw new ApiStatusError(404, { message: "台本がありません。" });
			if (path.endsWith("/versions/4"))
				return { ...now, version: 4, work: { ...now.work, title: "四番目" } };
			if (path.endsWith("/ask")) {
				sent.push(body);
				if (sent.length === 1)
					throw new ApiStatusError(409, {
						message: "更新を確認してください。",
						now,
					});
				return { ...now, made: [], says: "変更はありません。", without: [] };
			}
		},
	});
	const input = await screen.findByLabelText("続けて頼む");
	await user.type(input, "元の入力");
	const head = opened();
	const select = screen.getByRole("combobox", { name: "台本のリビジョン" });
	expect(select).toHaveValue("1");
	expect(within(select).getAllByRole("option")).toHaveLength(4);
	expect(
		within(select).getByRole("option", { name: /第4版.*第1版から/ }),
	).toBeVisible();
	await user.selectOptions(select, "4");
	await screen.findByText("第4版を表示中");
	expect(select).toHaveValue("4");
	expect(screen.getByRole("article")).toHaveTextContent("四番目");
	expect(log()).not.toHaveTextContent("台本3");
	await user.selectOptions(select, "1");
	expect(await screen.findByLabelText("続けて頼む")).toHaveValue("元の入力");
	expect(screen.queryByRole("article")).toBeNull();
	expect(opened()).toEqual(head);
	await user.click(button("版の履歴"));
	const dialog = await screen.findByRole("dialog", { name: "版の履歴" });
	const row = (number: number) =>
		within(dialog).getByRole("listitem", { name: "第" + number + "版" });
	await user.click(within(row(3)).getByRole("button", { name: "見る" }));
	expect(await within(dialog).findByRole("alert")).toHaveTextContent(
		"台本がありません。",
	);
	await user.click(within(row(4)).getByRole("button", { name: "見る" }));
	expect(await screen.findByText("第4版を表示中")).toBeVisible();
	expect(stages.at(-1)!.shown.at(-1)!.work.title).toBe("四番目");
	expect(log()).toHaveTextContent("台本4");
	expect(log()).not.toHaveTextContent("台本3");
	expect(paths.filter((it) => it.startsWith("POST"))).toEqual([]);
	expect(screen.queryByRole("link", { name: "細かく直す" })).toBeNull();
	await user.click(button("台本を読む"));
	expect(
		await screen.findByRole("dialog", { name: "第4版の台本" }),
	).toHaveTextContent("四番目");
	await user.click(button("閉じる"));
	await user.click(button("ここから別案を作る"));
	const draft = screen.getByLabelText("別案の依頼");
	await user.type(draft, "夜にする{Enter}");
	expect(await screen.findByRole("alert")).toHaveTextContent(
		"更新を確認してください。",
	);
	expect(draft).toHaveValue("夜にする");
	await user.click(button("送る"));
	await screen.findByText(/変更はありません。/);
	expect(sent).toHaveLength(2);
	expect(sent[0]).toEqual({
		chat: true,
		baseVersion: 4,
		revision: 1,
		request: "夜にする",
		key: expect.any(String),
	});
	expect(sent[1]).toEqual(sent[0]);
	expect(opened()).toEqual(head);
	await user.click(button("今の版に戻る"));
	expect(await screen.findByLabelText("続けて頼む")).toHaveValue("元の入力");
	expect(stages.at(-1)!.shown.at(-1)!.work.title).toBe(head.work.title);
});

it("retains drafts and retry keys per parent when a reply is lost or another preview is cancelled", async () => {
	const pending = Promise.withResolvers<OpenWork>();
	const answer = Promise.withResolvers<never>();
	const sent: { baseVersion: number; key: string }[] = [];
	const { user, opened } = open("/generative3d/w1", {
		branch(path, body, now) {
			if (path.endsWith("/versions"))
				return {
					revision: now.revision,
					head: now.version,
					versions: versions.versions.map((item) => ({
						...item,
						kind: "script",
					})),
				};
			if (path.endsWith("/versions/1")) return now;
			if (path.endsWith("/versions/2")) return pending.promise;
			if (path.endsWith("/ask")) {
				sent.push(body as (typeof sent)[number]);
				if (sent.length === 1) return answer.promise;
				return { ...now, made: [], says: "変更なし", without: [] };
			}
		},
	});
	const choose = async (id: number) => {
		await user.click(await screen.findByRole("button", { name: "版の履歴" }));
		const row = await screen.findByRole("listitem", { name: "第" + id + "版" });
		await user.click(
			within(row).getByRole("button", { name: "ここから別案を作る" }),
		);
	};
	await choose(1);
	const field = await screen.findByLabelText("別案の依頼");
	await user.type(field, "朝にして{Enter}");
	await waitFor(() => expect(field).toHaveAttribute("readonly"));
	answer.reject(new TypeError("reply lost"));
	await screen.findByRole("alert");
	expect(field).not.toHaveAttribute("readonly");
	await choose(2);
	await user.click(button("閉じる"));
	expect(screen.getByText("第1版から台本を直す")).toBeVisible();
	expect(field).toHaveValue("朝にして");
	pending.resolve({ ...opened(), version: 2 });
	await choose(2);
	await screen.findByText("第2版から台本を直す");
	await user.type(screen.getByLabelText("別案の依頼"), "夜にして{Enter}");
	await screen.findByText(/変更なし/);
	await user.click(button("今の版に戻る"));
	await choose(1);
	expect(await screen.findByLabelText("別案の依頼")).toHaveValue("朝にして");
	await user.click(button("送る"));
	await screen.findByText(/変更なし/);
	expect(sent.map((it) => it.baseVersion)).toEqual([1, 2, 1]);
	expect(sent[0]!.key).not.toBe(sent[1]!.key);
	expect(sent[2]).toEqual(sent[0]);
});

it("lets the reader expand minor revisions and choose a direct child on redo", async () => {
	const rows = [null, 1, 2, 3, 1].map((parent, i) => ({
		id: i + 1,
		parent,
		kind: "script",
		by: i === 2 ? "person" : "ai",
		says: "案" + (i + 1),
		asked:
			i === 2
				? []
				: [{ request: "依頼" + (i + 1), says: "案" + (i + 1), without: [] }],
		madeAt: "2027-01-01T00:00:00Z",
	}));
	let head = 1;
	let revision = 1;
	let offline = true;
	const { user } = open("/generative3d/w1", {
		branch(path, body, now) {
			if (path.endsWith("/versions")) {
				if (offline)
					throw new ApiStatusError(503, { message: "履歴を取得できません。" });
				return { revision, head, versions: rows };
			}
			if (path.endsWith("/head")) {
				expect(body).toEqual({ revision: 1, to: 5 });
				head = 5;
				revision++;
			}
			if (path.endsWith("/w1") || path.endsWith("/head"))
				return {
					...now,
					version: head,
					revision,
					before: head !== 1,
					after: head === 1,
				};
			if (path.endsWith("/revision")) return { revision };
		},
	});
	await user.click(await screen.findByRole("button", { name: "版の履歴" }));
	await screen.findByRole("button", { name: "読み直す" });
	offline = false;
	await user.click(button("読み直す"));
	const toggle = await screen.findByRole("checkbox", {
		name: /細かい変更も表示/,
	});
	expect(screen.queryByRole("listitem", { name: "第3版" })).toBeNull();
	await user.click(toggle);
	expect(screen.getByRole("listitem", { name: "第3版" })).toBeVisible();
	await user.click(button("やり直す"));
	const dialog = await screen.findByRole("dialog", {
		name: "やり直す版を選ぶ",
	});
	expect(within(dialog).getAllByRole("listitem")).toHaveLength(2);
	const next = within(dialog).getByRole("listitem", { name: "第5版" });
	await user.click(within(next).getByRole("button", { name: "この続きへ" }));
	await waitFor(() => expect(log()).toHaveTextContent("依頼5"));
	expect(log()).toHaveTextContent("依頼1");
	expect(log()).not.toHaveTextContent("依頼2");
	expect(head).toBe(5);
});
