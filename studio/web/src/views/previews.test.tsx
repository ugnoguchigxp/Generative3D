/** @jest-environment jsdom */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	createMemoryHistory,
	createRouter,
	RouterProvider,
} from "@tanstack/react-router";
import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "bun:test";
import { router } from "../router";

const pause = vi.fn();
const adjust = vi.fn();
const release = vi.fn();
const show = vi.fn();
const dispose = vi.fn();
let failTrain = false;
vi.mock("../domains/stage/drawn/backdrop", () => ({
	openBackdrop: (_: HTMLElement, id: string, failed: () => void) => {
		if (id === "train" && failTrain) failed();
		return { adjust, pause, close: release };
	},
}));
vi.mock("../domains/stage/drawn/portrait", () => ({
	openPortrait: (_: HTMLElement, failed: () => void) => ({
		show: (person: { id: string }, options: unknown) => {
			if (person.id === "unavailable") failed();
			else show(person, options);
		},
		close: dispose,
	}),
}));

function open(path: string, response = Response.json([])) {
	vi.stubGlobal(
		"fetch",
		vi.fn(async () => response.clone()),
	);
	const local = createRouter({
		routeTree: router.routeTree,
		history: createMemoryHistory({ initialEntries: [path] }),
	});
	const queries = new QueryClient({
		defaultOptions: { queries: { retry: false } },
	});
	render(
		<QueryClientProvider client={queries}>
			<RouterProvider router={local} />
		</QueryClientProvider>,
	);
	return userEvent.setup();
}

afterEach(() => {
	failTrain = false;
	localStorage.clear();
	vi.unstubAllGlobals();
});

it("opens each tool from home without reading the program", async () => {
	const user = open("/");
	expect(
		await screen.findByRole("heading", { name: "Generative3D" }),
	).toBeVisible();
	expect(document.title).toBe("Generative3D");
	expect(
		screen.getAllByRole("link").map((a) => a.getAttribute("href")),
	).toEqual([
		"/theater",
		"/generative3d",
		"/simulations",
		"/backdrops",
		"/people",
		"/parts",
		"/scenes",
	]);
	expect(fetch).not.toHaveBeenCalled();
	await user.click(screen.getByRole("link", { name: "chat" }));
	expect(await screen.findByLabelText("見たい場面")).toBeVisible();
	expect(screen.getByRole("heading", { name: "chat" })).toBeVisible();
	expect(document.title).toBe("chat");
	await user.click(screen.getByRole("link", { name: "仕組みの実験" }));
	expect(await screen.findByTitle("chat 単体版")).toHaveAttribute(
		"src",
		"/assets/explain/index.html#ask",
	);
	expect(screen.getByRole("heading", { name: "仕組みの実験" })).toBeVisible();
	expect(document.title).toBe("chat");
	// (The chats there have been are asked for, and nothing else.)
	expect(vi.mocked(fetch).mock.calls.map(([url]) => url)).toEqual([
		"/api/works",
	]);
	await user.click(screen.getByRole("link", { name: "ホーム" }));
	expect(
		await screen.findByRole("navigation", { name: "機能一覧" }),
	).toBeVisible();
	expect(document.title).toBe("Generative3D");
	await user.click(screen.getByRole("link", { name: "部品図鑑" }));
	expect(await screen.findByTitle("部品の一覧と検索")).toHaveAttribute(
		"src",
		"/assets/parts/index.html",
	);
	expect(document.title).toBe("部品図鑑");
	await user.click(screen.getByRole("link", { name: "ホーム" }));
	expect(await screen.findByRole("link", { name: "部品図鑑" })).toBeVisible();
});

it("finds scenes by cast and opens each source in the common preview", async () => {
	const source = {
		episode: "pretending-to-be-human",
		work: "人間のふりをする機械",
		stage: "ロンドンの講堂",
	};
	const user = open(
		"/scenes",
		Response.json([
			{
				id: "london-lecture-hall@1",
				title: "ロンドンの講堂",
				item: "階段席",
				sources: [
					{
						...source,
						scene: "fair-play",
						title: "機械にも、フェアプレーを",
						cast: ["アラン・チューリング"],
					},
					{
						...source,
						scene: "jefferson-says",
						title: "心で感じなければ",
						cast: ["ジェファーソン"],
					},
				],
			},
		]),
	);
	const search = await screen.findByRole("searchbox", { name: "シーンを探す" });
	await user.type(search, "ない場面");
	expect(screen.getByRole("status")).toHaveTextContent("0件");
	await user.clear(search);
	await user.type(search, "チューリング");
	expect(screen.getByRole("status")).toHaveTextContent("1件");
	expect(screen.queryByTitle("出典場面の3D試写")).toBeNull();
	await user.click(screen.getByRole("link", { name: /ロンドンの講堂/ }));
	const preview = await screen.findByTitle("出典場面の3D試写");
	expect(preview).toHaveAttribute(
		"src",
		"/episodes/pretending-to-be-human?scene=fair-play",
	);
	await user.selectOptions(
		screen.getByLabelText("出典"),
		"pretending-to-be-human#jefferson-says",
	);
	expect(screen.getByTitle("出典場面の3D試写")).toHaveAttribute(
		"src",
		"/episodes/pretending-to-be-human?scene=jefferson-says",
	);
	await user.click(screen.getByRole("link", { name: "テンプレート" }));
	expect(await screen.findByTitle("テンプレートの3D表示")).toHaveAttribute(
		"src",
		"/assets/explain/index.html#scene=london-lecture-hall%401",
	);
});

it("respects reduced motion, pauses, cleans up and keeps the still on failure", async () => {
	vi.stubGlobal("matchMedia", () => ({ matches: true }));
	const user = open("/backdrops");
	await user.click(await screen.findByRole("button", { name: "再生" }));
	expect(pause).toHaveBeenLastCalledWith(false);
	await user.click(screen.getByRole("button", { name: "一時停止" }));
	expect(pause).toHaveBeenLastCalledWith(true);
	failTrain = true;
	await user.click(screen.getByRole("button", { name: "車窓" }));
	expect(release).toHaveBeenCalled();
	expect(await screen.findByRole("status")).toHaveTextContent("静止画");
	expect(screen.getByRole("img", { name: "車窓の見本" })).toBeVisible();
	failTrain = false;
	await user.click(screen.getByRole("button", { name: "再試行" }));
	expect(screen.getByRole("combobox", { name: "景色" })).toBeVisible();
});

it("opens a bookmark of a former home section in the theater", async () => {
	open(
		"/#revisions",
		Response.json({ episodes: [], revisions: [], excluded: [], preparing: [] }),
	);
	expect(await screen.findByText("エピソードはまだありません。")).toBeVisible();
	expect(document.title).toBe("シアター");
});

it("shows the profile even if a portrait is unavailable", async () => {
	open(
		"/people",
		Response.json([
			{
				id: "unavailable",
				names: ["人物"],
				line: "紹介",
				profile: "略歴",
				face: "imagined",
			},
		]),
	);
	expect(await screen.findByText("姿を表示できません。")).toBeVisible();
	expect(screen.getByText("略歴")).toBeVisible();
});

it("searches aliases and biographies, keeping only the selected person's dates and sources", async () => {
	const archimedes = {
		id: "archimedes",
		names: ["アルキメデス", "Archimedes"],
		line: "数学者",
		profile: "浮力",
		born: -287,
		died: -212,
		face: "imagined",
		sources: ["https://www.wikidata.org/wiki/Q8739", "資料"],
	};
	const more = Array.from({ length: 40 }, (_, i) => ({
		id: "other" + i,
		names: ["人物" + i],
		line: "数学者",
		face: "photo",
		born: 1950,
	}));
	const user = open("/people", Response.json([...more, archimedes]));
	await user.click(await screen.findByRole("button", { name: "もっと見る" }));
	await user.click(screen.getByRole("button", { name: /アルキメデス/ }));
	expect(show).toHaveBeenLastCalledWith(
		archimedes,
		expect.objectContaining({ expression: "original", paused: true }),
	);
	expect(screen.getByText("資料")).toBeVisible();
	expect(screen.getByRole("article")).toHaveTextContent(
		"紀元前287年生 紀元前212年没",
	);
	const search = screen.getByRole("searchbox");
	await user.type(search, "ＡＲＣＨＩ");
	expect(screen.getByRole("status")).toHaveTextContent("1人");
	await user.clear(search);
	await user.type(search, "浮力");
	expect(screen.getByRole("article")).toHaveAccessibleName("アルキメデス");
	await user.type(search, "なし");
	expect(screen.getByText(/該当する人物/)).toBeVisible();
	await waitFor(() => expect(dispose).toHaveBeenCalled());
});

it("finds a Renaissance profile with either spelling of the period", async () => {
	const user = open(
		"/people",
		Response.json([
			{
				id: "raphael",
				names: ["ラファエロ"],
				line: "聖母子像を描いた画家",
				profile: "イタリア・ルネサンス期の画家、建築家。",
				face: "portrait",
				portrait: { seed: 5, costume: "renaissance.raphael" },
			},
		]),
	);
	const search = await screen.findByRole("searchbox");
	for (const term of ["ルネサンス", "ルネッサンス"]) {
		await user.clear(search);
		await user.type(search, term);
		expect(screen.getByRole("article")).toHaveAccessibleName("ラファエロ");
	}
});

it("ranks aliases ahead of mentions and combines profile and clothing terms", async () => {
	const user = open(
		"/people",
		Response.json([
			{
				id: "other",
				names: ["画家"],
				line: "マネや印象派と交流した",
				face: "portrait",
			},
			{
				id: "manet",
				names: ["エドゥアール・マネ", "マネ"],
				line: "画家",
				keywords: ["印象派", "シルクハット"],
				face: "photo",
			},
			{
				id: "cezanne",
				names: ["セザンヌ", "Paul Cézanne"],
				line: "画家",
				keywords: ["印象派", "黒ひげ"],
				face: "photo",
			},
		]),
	);
	const search = await screen.findByRole("searchbox");
	for (const [term, who, count] of [
		["マネ", "エドゥアール・マネ", "2人"],
		["印象派", "エドゥアール・マネ", "3人"],
		["印象派　黒ひげ", "セザンヌ", "1人"],
		["Paul Cezanne", "セザンヌ", "1人"],
		["マネ シルクハット", "エドゥアール・マネ", "1人"],
	] as const) {
		await user.clear(search);
		await user.type(search, term);
		expect(screen.getByRole("status")).toHaveTextContent(count);
		expect(screen.getByRole("article")).toHaveAccessibleName(who);
	}
});

it("switches outfits on the same profile and resets to the usual one", async () => {
	const visit = { seed: 1, age: 46, costume: "threeKingdoms.liuBeiVisit" };
	const emperor = { seed: 1, age: 60, costume: "threeKingdoms.liuBei" };
	const person = {
		id: "liu-bei",
		names: ["劉備"],
		line: "蜀の君主",
		face: "imagined",
		portrait: emperor,
		outfits: [{ label: "三顧の礼（46歳）", portrait: visit }],
	};
	const user = open("/people", Response.json([person]));
	const select = await screen.findByRole("combobox", { name: "衣装" });
	await user.selectOptions(select, "三顧の礼（46歳）");
	expect(show).toHaveBeenLastCalledWith(
		{ ...person, portrait: visit },
		expect.anything(),
	);
	expect(screen.getByRole("slider", { name: "年代" })).toHaveValue("46");
	await user.click(screen.getByRole("button", { name: "元に戻す" }));
	expect(show).toHaveBeenLastCalledWith(person, expect.anything());
	expect(select).toHaveValue("usual");
});

it("finds a battle outfit and switches to a robe without changing age", async () => {
	const base = { seed: 7, age: 46, costume: "threeKingdoms.guanYu" };
	const robe = { ...base, costume: base.costume + "Robe" };
	const armour = { ...base, costume: base.costume + "Battle" };
	const actor = {
		id: "guan-yu",
		names: ["関羽"],
		line: "蜀の武将",
		face: "imagined",
		portrait: base,
		outfits: [
			{ label: "平服（46歳）", portrait: robe },
			{ label: "合戦の鎧（46歳）", portrait: armour },
		],
	};
	const user = open("/people", Response.json([actor]));
	await user.type(await screen.findByRole("searchbox"), "合戦の鎧");
	expect(screen.getByRole("article")).toHaveAccessibleName("関羽");
	const select = screen.getByRole("combobox", { name: "衣装" });
	for (const { label, portrait } of [...actor.outfits].reverse()) {
		await user.selectOptions(select, label);
		expect(show).toHaveBeenLastCalledWith(
			{ ...actor, portrait },
			expect.anything(),
		);
		expect(screen.getByRole("slider", { name: "年代" })).toHaveValue("46");
	}
});

it("keeps a way home when the registry cannot be read", async () => {
	open("/people", new Response(null, { status: 404 }));
	expect(await screen.findByRole("alert")).toHaveTextContent(
		"人物台帳を読み込めませんでした",
	);
	expect(screen.getByRole("link", { name: "ホーム" })).toHaveAttribute(
		"href",
		"/",
	);
});

it("remembers each landscape and the area in each walk, and resets only the chosen theme", async () => {
	vi.stubGlobal("matchMedia", () => ({ matches: true }));
	const user = open("/backdrops");
	const choose = (name: string, value: string) =>
		user.selectOptions(screen.getByRole("combobox", { name }), value);
	const click = (name: string) =>
		user.click(screen.getByRole("button", { name }));
	await screen.findByRole("combobox", { name: "シェーダー" });
	expect(screen.getAllByRole("option")).toHaveLength(17);
	await choose("シェーダー", "anime");
	await click("別の景色を試す");
	expect(adjust.mock.lastCall![0].space.vision).toBe("anime");
	await click("車窓");
	await choose("季節", "winter");
	await choose("天候", "snow");
	await choose("時刻", "midnight");
	await choose("景色", "sea");
	await click("散歩");
	await choose("地形", "bamboo");
	await choose("移動", "bike");
	await choose("ロケーション", "steampunk");
	await choose("地形", "quai");
	await click("別の道を歩く");
	expect(adjust.mock.lastCall![0].walk).toMatchObject({
		land: "steampunk",
		steampunk: "quai",
		garden: "bamboo",
		pace: "bike",
		again: 1,
	});
	await choose("ロケーション", "edo");
	await choose("道順", "wells");
	expect(adjust.mock.lastCall![0].walk).toMatchObject({
		land: "edo",
		edo: "wells",
		steampunk: "quai",
		garden: "bamboo",
		pace: "bike",
	});
	await choose("ロケーション", "steampunk");
	expect(screen.getByRole("combobox", { name: "地形" })).toHaveValue("quai");
	await choose("ロケーション", "garden");
	expect(screen.getByRole("combobox", { name: "地形" })).toHaveValue("bamboo");
	await click("初期設定に戻す");
	expect(adjust.mock.lastCall![0].walk).toMatchObject({
		land: "garden",
		garden: "auto",
		pace: "walk",
		again: 0,
	});
	await click("海中探索");
	await choose("行き先", "reef");
	await choose("水の透明度", "murky");
	await click("飛行");
	await choose("地形", "glacier");
	await click("車窓");
	expect(adjust.mock.lastCall![0]).toMatchObject({
		space: { vision: "anime" },
		train: {
			time: "midnight",
			season: "winter",
			weather: "snow",
			landscape: "sea",
		},
		submarine: { sight: "reef", water: "murky" },
		flight: { land: "glacier" },
	});
	expect(screen.getByRole("combobox", { name: "天候" })).toHaveValue("snow");
	expect(pause).toHaveBeenLastCalledWith(true);
});

it("plays the supplied clips and lets the viewer inspect a paused expression", async () => {
	const person = {
		id: "example",
		names: ["人物"],
		line: "紹介",
		face: "imagined",
	};
	const user = open("/people", Response.json([person]));
	await user.click(await screen.findByRole("button", { name: "再生" }));
	expect(show.mock.lastCall![1].paused).toBe(false);
	await user.selectOptions(
		screen.getByRole("combobox", { name: "動き" }),
		"nod",
	);
	await user.click(screen.getByRole("button", { name: "一時停止" }));
	await user.selectOptions(
		screen.getByRole("combobox", { name: "表情" }),
		"笑う",
	);
	await user.selectOptions(
		screen.getByRole("combobox", { name: "表示範囲" }),
		"face",
	);
	const angle = screen.getByRole("slider", { name: "角度" });
	fireEvent.change(angle, { target: { value: "35" } });
	expect(show).toHaveBeenLastCalledWith(person, {
		expression: "笑う",
		motion: "nod",
		view: "face",
		angle: 35,
		paused: true,
	});
	fireEvent.change(screen.getByRole("slider", { name: "年代" }), {
		target: { value: "70" },
	});
	fireEvent.change(screen.getByRole("slider", { name: "重量" }), {
		target: { value: "2.4" },
	});
	expect(show.mock.lastCall![1].shape).toEqual({ age: 70, weight: 2.4 });
	expect(screen.getByRole("slider", { name: "年代" })).toHaveAttribute(
		"aria-valuetext",
		"70歳",
	);
	await user.click(screen.getByText("顔の調整"));
	fireEvent.change(screen.getByRole("slider", { name: "目の縦の開き" }), {
		target: { value: "-0.8" },
	});
	fireEvent.change(screen.getByRole("slider", { name: "上まぶたの開き" }), {
		target: { value: "-0.3" },
	});
	expect(show.mock.lastCall![1].shape).toEqual({
		age: 70,
		weight: 2.4,
		look: { lidOpening: -0.8 },
		face: { eyeUpper: -0.3 },
	});
	await user.click(screen.getByRole("button", { name: "元に戻す" }));
	expect(show.mock.lastCall![1]).toEqual({
		expression: "original",
		motion: "idle",
		view: "bust",
		angle: 0,
		paused: true,
	});
});

it("saves a person's shape across visits and can save a return to the registered shape", async () => {
	const first = {
		id: "first",
		names: ["最初の人"],
		line: "紹介",
		face: "photo",
		portrait: { hair: { kind: "messy" } },
	};
	const other = { ...first, id: "other", names: ["別の人"] };
	const visit = () => open("/people", Response.json([first, other]));
	const save = () => screen.getByRole("button", { name: "調整を保存" });
	const change = (name: string, value: string) =>
		fireEvent.change(screen.getByRole("slider", { name }), {
			target: { value },
		});
	const opening = () => screen.getByRole("slider", { name: "目の縦の開き" });

	let user = visit();
	await user.click(await screen.findByText("顔の調整"));
	expect(save()).toBeDisabled();
	change("目の縦の開き", "-0.8");
	change("年代", "70");
	change("重量", "2.4");
	await user.click(screen.getByText("髪の調整"));
	change("前髪のカール", "0.8");
	change("カールの左右", "-0.4");
	expect(screen.getByText("未保存の変更")).toBeVisible();
	await user.click(save());
	expect(screen.getByText("このブラウザーに保存済み")).toBeVisible();
	change("目の縦の開き", "-0.5");

	cleanup();
	user = visit();
	await user.click(await screen.findByText("顔の調整"));
	await user.click(screen.getByText("髪の調整"));
	expect(opening()).toHaveValue("-0.8");
	expect(screen.getByRole("slider", { name: "カールの左右" })).toHaveValue(
		"-0.4",
	);
	expect(show.mock.lastCall![1].shape).toEqual({
		age: 70,
		weight: 2.4,
		look: { lidOpening: -0.8 },
		hair: { frontCurl: 0.8, curlDirection: -0.4 },
	});
	await user.click(screen.getByRole("button", { name: /別の人/ }));
	expect(opening()).toHaveValue("0");
	await user.click(screen.getByRole("button", { name: /最初の人/ }));
	expect(opening()).toHaveValue("-0.8");
	await user.click(screen.getByRole("button", { name: "元に戻す" }));
	expect(opening()).toHaveValue("0");
	await user.click(save());
	expect(screen.getByText("登録時の姿に戻しました")).toBeVisible();

	cleanup();
	user = visit();
	await user.click(await screen.findByText("顔の調整"));
	expect(opening()).toHaveValue("0");
	expect(save()).toBeDisabled();
});
