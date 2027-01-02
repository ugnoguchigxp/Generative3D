/** @jest-environment jsdom */
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "bun:test";
import type { OpenWork } from "@shared/schemas/works";
import { fakeHost } from "../test/host";
import { fakeServer } from "../test/server";
import { ApiStatusError } from "./api";
import { App } from "./App";
import { router } from "./router";

const stages: ReturnType<typeof fakeHost>[] = [];
vi.mock("./domains/stage/drawn/host", () => ({
	openHost() {
		const stage = fakeHost();
		stages.push(stage);
		return stage.host;
	},
}));

type Asked = { method: string; path: string; body: unknown };
/** Answers the page as the API would, with one work in it. */
function api() {
	const { server, opened } = fakeServer();
	const asked: Asked[] = [];
	const other: { answer?: Response } = {};
	const answerTo = async ({ path, body }: Asked) => {
		const [, way] = /^\/api\/works\/\w+(?:\/(\w+))?$/.exec(path)!;
		const json = body as never;
		if (way === "revision") return { revision: await server.revision() };
		if (way === "edits") return server.edit(json);
		if (way === "head") return server.goTo(json);
		if (way === "ask") return server.ask(json, new AbortController().signal);
		return opened();
	};
	vi.stubGlobal(
		"fetch",
		vi.fn(async (url: string | URL, init?: RequestInit) => {
			const one: Asked = {
				method: init?.method ?? "GET",
				path: String(url),
				body: init?.body ? JSON.parse(String(init.body)) : undefined,
			};
			if (one.path === "/api/episodes")
				return Response.json({
					episodes: [
						{ id: "thor-the-bride", title: "花嫁トール", thumbnail: false },
						{ id: "eight-barrels", title: "八つの酒樽", thumbnail: true },
						{
							id: "helen-on-stage",
							title: "舞台の上の一問一答",
							thumbnail: true,
						},
						{
							id: "hairy-patients",
							title: "いちばん困っている人に、聞きに行く",
							thumbnail: false,
						},
						{
							id: "tesla-at-sunset",
							title: "夕日と、回る磁石",
							thumbnail: true,
						},
						{ id: "fourth-launch", title: "四度目の正直", thumbnail: false },
					],
					revisions: ["tesla-at-sunset", "carry-the-one"],
					excluded: ["thor-the-bride", "eight-barrels"],
					preparing: [
						{ id: "carry-the-one", title: "999たす1を、機械にまかせたら" },
					],
				});
			asked.push(one);
			if (other.answer) return other.answer.clone();
			try {
				return Response.json(await answerTo(one));
			} catch (error) {
				if (!(error instanceof ApiStatusError)) throw error;
				return Response.json(error.problem, { status: error.status });
			}
		}),
	);
	return { asked, other, opened: (): OpenWork => opened() };
}

beforeEach(() => {
	api();
	// (It is over only when a page is there again to go to it.)
	void router.navigate({ to: "/theater" });
});
afterEach(() => vi.unstubAllGlobals());

/** Until the menu is there with its episodes. */
const menu = () => screen.findByRole("link", { name: "八つの酒樽" });

describe("the menu", () => {
	it("has the episodes, which link to their players, and no works", async () => {
		const { asked } = api();
		render(<App />);
		const episode = await menu();
		expect(screen.getByText("全7作品")).toBeVisible();
		expect(episode).toHaveAttribute("href", "/episodes/eight-barrels");
		expect(episode.querySelector("img")).toHaveAttribute(
			"src",
			"/api/episodes/eight-barrels/thumbnail",
		);
		const main = screen.getByRole("list", { name: "エピソード一覧" });
		expect(main.tagName).toBe("OL");
		expect(
			within(main)
				.getAllByRole("listitem")
				.map((it) => it.textContent),
		).toEqual([
			"1.舞台の上の一問一答",
			"2.いちばん困っている人に、聞きに行く",
			"3.四度目の正直",
		]);
		expect(
			within(main).getByRole("link", { name: /いちばん困っている人/ }),
		).toHaveAttribute("href", "/episodes/hairy-patients");
		const revisions = within(screen.getByRole("region", { name: "改稿" }));
		expect(revisions.getByRole("link")).toHaveAttribute(
			"href",
			"/episodes/tesla-at-sunset",
		);
		expect(revisions.getByText("再生準備中").parentElement).toHaveTextContent(
			"999たす1を、機械にまかせたら",
		);
		const excluded = within(screen.getByRole("region", { name: "選外一覧" }));
		expect(
			excluded.getAllByRole("link").map((link) => link.getAttribute("href")),
		).toEqual(["/episodes/thor-the-bride", "/episodes/eight-barrels"]);
		expect(screen.getAllByRole("listitem")).toHaveLength(6);
		expect(screen.getAllByRole("heading").map((it) => it.textContent)).toEqual([
			"シアター",
			"エピソード",
			"改稿",
			"選外一覧",
		]);
		expect(screen.queryByRole("button")).toBeNull();
		expect(asked).toEqual([]);
	});

	it("tells that the episodes could not be read", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => Response.json({ message: "無" }, { status: 500 })),
		);
		render(<App />);
		expect(
			await screen.findByText(
				"エピソード一覧を読み込めませんでした。",
				{},
				{ timeout: 10_000 },
			),
		).toBeVisible();
	}, 15_000);
});

it("lists the works and lets a merged template switch between source scenes", async () => {
	const { opened } = api();
	const scene = ({ scene, title }: { scene: string; title: string }) => ({
		episode: "same-room",
		work: "部屋の話",
		scene,
		title,
		stage: "居間",
		cast: [],
	});
	const sources = [
		{
			...scene({ scene: "one", title: "朝の席" }),
			continues: true,
			status: "registered",
			template: "approved-room@1",
		},
		scene({ scene: "two", title: "もう一度" }),
	];
	const chapter = {
		episode: "a-film",
		work: "映像の話",
		scene: "1",
		title: "第1章",
		stage: "",
		cast: [],
		chapter: 1,
		available: false,
	};
	const more = Array.from({ length: 41 }, (_, index) => ({
		...chapter,
		episode: "more-scenes",
		work: "章の多い作品",
		scene: String(index + 1),
		title: `追加の章 ${index + 1}`,
		chapter: index + 1,
		available: true,
	}));
	let copyFails = true;
	const otherwise = fetch;
	vi.stubGlobal(
		"fetch",
		vi.fn(async (url: string | URL, init?: RequestInit) => {
			if (String(url).startsWith("/api/scenes/search?")) {
				if (String(url).includes("offline"))
					return Response.json({ message: "検索できません" }, { status: 500 });
				return Response.json({
					mode: "hybrid",
					hits: [
						{
							name: "scenes/tale-same-room-one",
							title: "二人で座る居間",
							about: "窓のある居間",
							use: "向かい合って話す",
						},
					],
				});
			}
			if (String(url) === "/api/episodes/same-room/scenes/one")
				return copyFails
					? new Response(null, { status: 500 })
					: Response.json(opened().work);
			if (String(url) === "/api/works" && init?.method === "POST")
				return Response.json(opened());
			if (String(url) === "/assets/scenes.json")
				return Response.json([
					{
						id: "room-setup@1",
						title: "朝の席",
						item: "居間",
						kind: "tale",
						sources,
					},
					{
						id: "a-film-1@1",
						title: "第1章",
						item: "映像の話",
						kind: "film",
						sources: [chapter],
					},
					{
						id: "approved-room@1",
						title: "窓辺の配置",
						item: "居間",
						sources: [sources[0]],
					},
					...more.map((source) => ({
						id: `more-scene-${source.chapter}@1`,
						title: source.title,
						item: source.work,
						kind: "film",
						sources: [source],
					})),
				]);
			if (String(url) === "/assets/episode-scenes.json")
				return Response.json([
					{
						episode: "same-room",
						title: "部屋の話",
						kind: "tale",
						prepared: true,
						indexed: true,
						scenes: sources,
					},
					{
						episode: "a-film",
						title: "映像の話",
						kind: "film",
						prepared: false,
						indexed: true,
						scenes: [chapter],
					},
					{
						episode: "more-scenes",
						title: "章の多い作品",
						kind: "film",
						prepared: true,
						indexed: true,
						scenes: more,
					},
					{
						episode: "unindexed",
						title: "章を準備中の作品",
						kind: "film",
						prepared: false,
						indexed: false,
						scenes: [],
					},
				]);
			return otherwise(url, init);
		}),
	);
	render(<App />);
	await act(async () => {
		await router.navigate({ to: "/scenes" });
	});
	expect(
		await screen.findByText("4作品 · 出典44件 · テンプレート44件"),
	).toBeVisible();
	await userEvent.click(screen.getByRole("button", { name: "さらに表示" }));
	expect(screen.getByRole("link", { name: /追加の章 41/ })).toBeVisible();
	await userEvent.selectOptions(
		screen.getByRole("combobox", { name: "種類" }),
		"film",
	);
	await userEvent.click(screen.getByRole("link", { name: /^第1章/ }));
	expect(screen.getByText("この映像の試写を準備中です。")).toBeVisible();
	await userEvent.selectOptions(
		screen.getByRole("combobox", { name: "種類" }),
		"tale",
	);
	await userEvent.selectOptions(
		screen.getByRole("combobox", { name: "作品" }),
		"same-room",
	);
	expect(screen.getByRole("status")).toHaveTextContent("1件");
	await userEvent.click(screen.getByRole("link", { name: /朝の席/ }));
	await userEvent.selectOptions(
		screen.getByRole("combobox", { name: "出典" }),
		"same-room#two",
	);
	expect(screen.getByTitle("出典場面の3D試写")).toHaveAttribute(
		"src",
		"/episodes/same-room?scene=two",
	);
	await userEvent.type(
		screen.getByRole("searchbox", { name: "シーンを探す" }),
		"窓際で向き合う",
	);
	await userEvent.click(screen.getByRole("button", { name: "説明から探す" }));
	await userEvent.click(
		await screen.findByRole("link", { name: /二人で座る居間/ }),
	);
	expect(screen.getByText("全文・ベクトル検索")).toBeVisible();
	expect(screen.getByTitle("出典場面の3D試写")).toHaveAttribute(
		"src",
		"/episodes/same-room?scene=one",
	);
	const search = screen.getByRole("searchbox", { name: "シーンを探す" });
	await userEvent.clear(search);
	await userEvent.type(search, "offline{Enter}");
	expect(await screen.findByText("説明を検索できませんでした。")).toBeVisible();
	await userEvent.click(screen.getByRole("link", { name: "エピソードの場面" }));
	const work = await screen.findByRole("combobox", { name: "作品" });
	await userEvent.selectOptions(work, "unindexed");
	expect(screen.getByRole("status")).toHaveTextContent(
		"章の一覧を準備中です。",
	);
	await userEvent.selectOptions(work, "more-scenes");
	await userEvent.click(screen.getByRole("button", { name: "さらに表示" }));
	await userEvent.click(screen.getByRole("link", { name: /追加の章 41/ }));
	expect(screen.getByTitle("出典映像の試写")).toHaveAttribute(
		"src",
		"/episodes/more-scenes?chapter=41",
	);
	await userEvent.type(
		screen.getByRole("searchbox", { name: "章を探す" }),
		"40",
	);
	expect(screen.getByRole("status")).toHaveTextContent("1章");
	await userEvent.selectOptions(work, "a-film");
	await userEvent.click(screen.getByRole("link", { name: /^第1章/ }));
	expect(screen.getByText("この映像の試写データを準備中です。")).toBeVisible();
	await userEvent.selectOptions(work, "same-room");
	await userEvent.selectOptions(
		screen.getByRole("combobox", { name: "抽出状況" }),
		"registered",
	);
	await userEvent.click(screen.getByRole("link", { name: /朝の席/ }));
	expect(screen.getByText("前の場面から引き継ぐ")).toBeVisible();
	await userEvent.click(
		screen.getByRole("link", { name: "再利用テンプレートを開く" }),
	);
	expect(screen.getByTitle("テンプレートの3D表示")).toBeVisible();
	await userEvent.click(screen.getByRole("link", { name: "出典場面" }));
	await userEvent.click(screen.getByRole("button", { name: "台本として複製" }));
	expect(await screen.findByText("複製を作れませんでした。")).toBeVisible();
	copyFails = false;
	await userEvent.click(screen.getByRole("button", { name: "台本として複製" }));
	expect(
		await screen.findByRole("button", { name: "場面を足す" }),
	).toBeVisible();
});

describe("the page of one work", () => {
	it("opens the draft of an episode in the editor", async () => {
		const { opened } = api();
		const saved: OpenWork = {
			...opened(),
			episode: "eight-barrels",
			draft: true,
		};
		const otherwise = fetch;
		vi.stubGlobal(
			"fetch",
			vi.fn(async (url: string | URL, init?: RequestInit) => {
				const path = String(url);
				if (
					path === "/api/episodes/eight-barrels/work" ||
					path === `/api/works/${saved.id}`
				)
					return Response.json(saved);
				// (It is opened without the mix too.)
				if (path === `/api/works/${saved.id}/audio`)
					return Response.json({ message: "読めません。" }, { status: 500 });
				return otherwise(url, init);
			}),
		);
		render(<App />);
		await act(() =>
			router.navigate({
				to: "/episodes/$id/edit",
				params: { id: "eight-barrels" },
			}),
		);
		expect(await screen.findByText("下書きを保存しました")).toBeVisible();
		expect(
			screen.queryByRole("button", { name: "HTML に書き出す" }),
		).toBeNull();
		expect(screen.getByRole("link", { name: "見る" })).toBeVisible();
	});

	it("saves what is done, and closes the stage as it is left", async () => {
		const { asked, opened } = api();
		const user = userEvent.setup();
		render(<App />);
		await act(() =>
			router.navigate({ to: "/works/$id", params: { id: "w1" } }),
		);
		const title = await screen.findByLabelText("作品の題");
		await user.type(title, "。");
		await user.tab();
		await waitFor(() => expect(opened().work.title).toBe("桃を拾う。"));
		// As soon as somebody comes back to the page it is asked whether others have changed the work.
		document.dispatchEvent(new Event("visibilitychange"));
		await waitFor(() =>
			expect(asked.at(-1)!.path).toBe("/api/works/w1/revision"),
		);
		await user.click(screen.getByRole("button", { name: "取り消す" }));
		await waitFor(() => expect(title).toHaveValue("桃を拾う"));
		await user.click(screen.getByRole("tab", { name: /AI に頼む/ }));
		await user.type(screen.getByLabelText("どう直しますか"), "驚かせて");
		await user.click(screen.getByRole("button", { name: "頼む" }));
		expect(await screen.findByText(/驚きを強めました/)).toBeVisible();
		await user.click(screen.getByRole("link", { name: "エピソード一覧" }));
		expect(await menu()).toBeVisible();
		expect(stages.at(-1)!.closed()).toBe(true);
	});

	it("closes the stage of one work when it goes straight to another", async () => {
		const { opened } = api();
		render(<App />);
		await menu();
		const before = stages.length;
		for (const id of ["w1", "w2"]) {
			vi.stubGlobal(
				"fetch",
				vi.fn(async () => Response.json({ ...opened(), id })),
			);
			await router.navigate({ to: "/works/$id", params: { id } });
			expect(await screen.findByLabelText("作品の題")).toBeVisible();
		}
		const [first, second] = stages.slice(before);
		expect([first!.closed(), second!.closed()]).toEqual([true, false]);
		await router.navigate({ to: "/" });
		await waitFor(() => expect(second!.closed()).toBe(true));
	});

	it("tells that it is being opened, when that takes a while", async () => {
		const { opened } = api();
		const gate = Promise.withResolvers<Response>();
		render(<App />);
		await menu();
		vi.stubGlobal(
			"fetch",
			vi.fn(() => gate.promise),
		);
		void router.navigate({ to: "/works/$id", params: { id: "slow" } });
		expect(
			await screen.findByText("作品を開いています…", {}, { timeout: 3000 }),
		).toBeVisible();
		gate.resolve(Response.json(opened()));
		expect(await screen.findByLabelText("作品の題")).toBeVisible();
	});

	it("opens another version of a work that cannot be read", async () => {
		const { opened } = api();
		const user = userEvent.setup();
		render(<App />);
		await menu();
		const { updatedAt: madeAt } = opened();
		const torn = "保存された中身の形が合わないため、読めません。";
		let head = 3;
		const asked: unknown[] = [];
		vi.stubGlobal(
			"fetch",
			vi.fn(async (url: string | URL, init?: RequestInit) => {
				const path = String(url);
				if (path.endsWith("/versions"))
					return Response.json({
						head,
						versions: [3, 2, 1].map((id) => ({
							id,
							parent: id - 1 || null,
							by: "person",
							says: `${id}番目`,
							madeAt,
							asked: [],
						})),
					});
				if (path.endsWith("/revision")) return Response.json({ revision: 7 });
				if (path.endsWith("/head")) {
					const { to } = JSON.parse(String(init!.body));
					asked.push(JSON.parse(String(init!.body)));
					if (to !== 2) head = to;
				}
				return head === 1
					? Response.json(opened())
					: Response.json({ message: torn }, { status: 500 });
			}),
		);
		const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
		await router.navigate({ to: "/works/$id", params: { id: "torn" } });
		expect(await screen.findByText(torn)).toBeVisible();
		const versions = await screen.findAllByRole("button", {
			name: "この版にする",
		});
		// The one before cannot be read either, the first can.
		await user.click(versions[0]!);
		await waitFor(() => expect(versions[0]!).toBeEnabled());
		expect(screen.getByRole("alert")).toHaveTextContent(torn);
		await user.click(versions[1]!);
		expect(await screen.findByLabelText("作品の題")).toBeVisible();
		expect(asked).toEqual([
			{ revision: 7, to: 2 },
			{ revision: 7, to: 1 },
		]);
		quiet.mockRestore();
	});

	it("tells when there is no such work, or no such page", async () => {
		const { other } = api();
		render(<App />);
		other.answer = Response.json(
			{ message: "作品がありません。" },
			{ status: 404 },
		);
		const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
		await router.navigate({ to: "/works/$id", params: { id: "none" } });
		expect(await screen.findByText("作品がありません。")).toBeVisible();
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => {
				throw new TypeError("no connection");
			}),
		);
		await router.navigate({ to: "/works/$id", params: { id: "other" } });
		expect(await screen.findByText("サーバーにつながりません。")).toBeVisible();
		await router.navigate({ to: "/nowhere" as "/" });
		expect(await screen.findByText("ページがありません")).toBeVisible();
		quiet.mockRestore();
	});
});

describe("an episode that is to be edited", () => {
	it("tells that it is being opened, and why it could not be", async () => {
		api();
		render(<App />);
		await menu();
		const gate = Promise.withResolvers<Response>();
		vi.stubGlobal(
			"fetch",
			vi.fn(() => gate.promise),
		);
		const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
		const to = "/episodes/$id/edit";
		void router.navigate({ to, params: { id: "slow" } });
		expect(
			await screen.findByText(
				"エピソードを開いています…",
				{},
				{ timeout: 3000 },
			),
		).toBeVisible();
		gate.resolve(
			Response.json(
				{ message: "このエピソードはありません。" },
				{ status: 404 },
			),
		);
		expect(
			await screen.findByText("このエピソードはありません。"),
		).toBeVisible();
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => {
				throw new TypeError("no connection");
			}),
		);
		await router.navigate({ to, params: { id: "away" } });
		expect(await screen.findByText("サーバーにつながりません。")).toBeVisible();
		quiet.mockRestore();
	});
});
