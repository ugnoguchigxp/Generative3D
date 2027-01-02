import { afterEach, describe, expect, it } from "bun:test";
import { sample } from "@shared/play";
import { fakeHost } from "../../../test/host";
import { fakeServer } from "../../../test/server";
import { createSession } from "../editor/session";
import { createTalk, earlier, undoes } from "./talk";

const close: (() => void)[] = [];
afterEach(() => close.splice(0).forEach((it) => it()));

function talking(autoplays?: () => boolean) {
	const server = fakeServer(sample);
	const stage = fakeHost();
	const session = createSession(server.opened(), server.server);
	close.push(session.close);
	stage.host.put(session.now().judged);
	session.subscribe(() => stage.host.put(session.now().judged));
	const talk = createTalk({ session, host: stage.host }, undefined, autoplays);
	const said = () => talk.now().map(({ by, text }) => `${by}: ${text}`);
	return { ...server, stage, session, talk, said };
}

describe("what is said in the chat", () => {
	it("has the work written on, and shows it from what is new", async () => {
		const { talk, asked, stage } = talking();
		stage.host.to(1);
		await talk.send("もっと驚かせて");
		// (All of the work may be changed, whatever has been seen of it.)
		expect(asked).toEqual(["もっと驚かせて"]);
		expect(talk.now()).toEqual([
			{ by: "person", text: "もっと驚かせて" },
			{ by: "ai", text: "驚きを強めました。", without: ["踊り"], version: 2 },
		]);
		const { times, second, playing } = stage.host.now();
		expect(second).toBe(times.get("e6")!.from);
		expect(second).toBeGreaterThan(1);
		expect(playing).toBe(false);
	});

	it("shows the chosen path and its new answer as soon as a branch is saved", async () => {
		const { talk, session, server, opened, stage } = talking();
		talk.tell("別の続き");
		const parent = opened();
		session.preview(parent);
		const ask = server.ask;
		server.ask = async (input, signal) => {
			expect(input).toMatchObject({
				baseVersion: parent.version,
				key: "another",
			});
			const result = await ask(input, signal);
			return { ...result, branchVersion: result.version };
		};
		const path = [{ by: "person", text: "最初の依頼" }] as const;
		const child = await talk.branch(
			"もっと驚かせて",
			parent.version,
			"another",
			path,
		);
		expect(child).toBe(opened().version);
		expect(session.now().preview).toBeUndefined();
		expect(talk.now()).toEqual([
			...path,
			{ by: "person", text: "もっと驚かせて" },
			{
				by: "ai",
				text: "驚きを強めました。",
				without: ["踊り"],
				version: child,
			},
		]);
		expect(stage.host.now().playing).toBe(false);
	});

	it("plays at once what was made, if that is wanted, and nothing else", async () => {
		let on = true;
		const { talk, stage } = talking(() => on);
		const { host } = stage;
		await talk.send("もっと驚かせて");
		const { times, second, playing } = host.now();
		expect([playing, second]).toEqual([true, times.get("e6")!.from]);
		host.stop();
		await talk.send("元に戻して");
		expect(host.now().playing).toBe(false);
		on = false;
		await talk.send("もっと驚かせて");
		expect(host.now().playing).toBe(false);
	});

	it("is done by the show itself where that can do it", async () => {
		const { talk, asked, stage, said } = talking();
		await talk.send("上から見せて");
		expect(stage.told).toEqual(["view"]);
		expect(said()).toEqual(["person: 上から見せて"]);
		stage.can.obey = false;
		await talk.send("もう一度");
		expect(said().at(-1)).toBe("page: 今の場面では、それはできません。");
		expect(asked).toEqual([]);
	});

	it("goes back and forward without an AI", async () => {
		const { talk, asked, said, opened } = talking();
		await talk.send("もっと驚かせて");
		await talk.send("元に戻して");
		expect(said().at(-1)).toBe("page: 一つ前に戻しました。");
		expect(opened().work).toEqual(sample);
		await talk.goTo("after");
		expect(said().at(-1)).toBe("page: やり直しました。");
		expect(opened().work).not.toEqual(sample);
		expect(asked).toEqual(["もっと驚かせて"]);
		await talk.goTo("after");
		expect(said().at(-1)).toBe("page: ありません。");
	});

	it("keeps a request that was given up, to be sent again", async () => {
		const { talk, gate, session } = talking();
		gate.until = new Promise(() => {});
		const sent = talk.send("もっと驚かせて");
		while (session.now().doing !== "asking") await Bun.sleep(1);
		// (Only one is written at a time.)
		await talk.send("夜にして");
		expect(talk.now().at(-1)).toEqual({
			by: "page",
			text: "今は頼めません。少し待ってください。",
			again: "夜にして",
		});
		session.giveUp();
		await sent;
		expect(talk.now().at(-1)).toEqual({
			by: "page",
			text: "やめました。",
			again: "もっと驚かせて",
		});
	});

	it("does not say that it went back when nobody answered", async () => {
		const { talk, gate, said, stage, opened } = talking();
		await talk.send("もっと驚かせて");
		stage.host.to(0);
		gate.until = Promise.reject(new TypeError("no connection"));
		await talk.send("元に戻して");
		expect(said().at(-1)).toBe(
			"page: サーバーにつながらず、できませんでした。",
		);
		expect(opened().version).toBe(2);
		expect(stage.host.now().second).toBe(0);
	});

	it("leaves the words where no model came, and has the model do what a show would", async () => {
		const server = fakeServer(sample);
		const { host } = fakeHost();
		const model = { player: 1, code: "", per: {}, plan: {} } as never;
		const session = createSession({ ...server.opened(), model }, server.server);
		close.push(session.close);
		const orders: string[] = [];
		const talk = createTalk({ session, host }, [], () => true, {
			maker: {
				ask: async () => {
					throw new TypeError("no connection");
				},
				said: () => "支点があるからです。",
			},
			room: { obey: ({ do: it }) => orders.push(it) > 0 },
		});
		await talk.send("止めて");
		expect(orders).toEqual(["stop"]);
		await talk.send("なぜ？");
		expect(talk.now().slice(-2)).toMatchObject([
			{ by: "ai", text: "支点があるからです。" },
			{ by: "page", again: "なぜ？" },
		]);
		talk.tell("見やすくしました。");
		expect(talk.now().at(-1)).toEqual({ by: "ai", text: "見やすくしました。" });
	});

	it("never shows the previous branch or its notice after a remote change, even before history loads", async () => {
		const { talk, session, others } = talking();
		await talk.send("前の案");
		await talk.goTo("before");
		expect(talk.now().at(-1)?.text).toBe("一つ前に戻しました。");
		const next = others([{ op: "change", set: { title: "別の窓" } }]);
		await session.look();
		expect(talk.now()).toEqual([]);
		talk.recall({
			revision: next.revision,
			head: next.version,
			versions: [
				{
					id: next.version,
					parent: null,
					by: "ai",
					kind: "script",
					says: "新しい案",
					asked: [],
					madeAt: next.updatedAt,
				},
			],
		});
		expect(talk.now()).toEqual([
			{ by: "ai", text: "新しい案", version: next.version },
		]);
	});

	it("tells whoever listens, until they leave", async () => {
		const { talk } = talking();
		let told = 0;
		const leave = talk.subscribe(() => told++);
		await talk.send("もっと驚かせて");
		expect(told).toBe(2);
		leave();
		await talk.send("元に戻して");
		expect(told).toBe(2);
	});
});

it("knows a wish to have it back from one to have something changed", () => {
	for (const said of [
		"元に戻して",
		"元に戻してください。",
		"一つ前に戻して",
		"やっぱり元に戻して",
		"今の直しを取り消して",
		"取り消し",
		"元に戻してくれる？",
	])
		expect([said, undoes(said)]).toEqual([said, true]);
	for (const said of [
		"椅子を元に戻して",
		"前の場面に戻して",
		"王の間に戻して",
		"約束を取り消して",
		"元に戻してから、夜にして",
	])
		expect([said, undoes(said)]).toEqual([said, false]);
});

it("tells what became of a work by the versions that led to it", () => {
	const version = (
		id: number,
		parent: number | null,
		by: "ai" | "person",
		says: string,
		asked: { request: string; says: string; without: string[] }[] = [],
	) => ({ id, parent, by, says, asked, madeAt: "2026-12-31T00:00:00.000Z" });
	const ran = "馬を走らせました。";
	expect(
		earlier({
			head: 4,
			versions: [
				version(4, 2, "person", "せりふを直した"),
				version(3, 2, "ai", "取り消された直し"),
				version(2, 1, "ai", ran, [
					{ request: "馬を見せて", says: ran, without: ["鞍"] },
					{
						request: "だれの馬？",
						says: "だれの物でもありません。",
						without: [],
					},
				]),
				version(1, null, "person", ""),
			],
		}),
	).toEqual([
		{ by: "person", text: "馬を見せて" },
		{ by: "ai", text: ran, without: ["鞍"] },
		{ by: "person", text: "だれの馬？" },
		{ by: "ai", text: "だれの物でもありません。", without: [] },
		{ by: "page", text: "せりふを直した" },
	]);
});

it("shows the imported script before any later questions, even with no summary", () => {
	const lines = earlier({
		head: 9,
		versions: [
			{
				id: 9,
				parent: null,
				kind: "script",
				by: "person",
				says: "",
				madeAt: "2027-01-01T00:00:00Z",
				asked: [{ request: "誰の話？", says: "旅人の話です。", without: [] }],
			},
		],
	});
	expect(lines.map((it) => [it.by, it.version])).toEqual([
		["page", 9],
		["person", undefined],
		["ai", undefined],
	]);
});

it("numbers only scripts in creation order and restores just the chosen path", async () => {
	const { treeOf } = await import("./revisions");
	const versions = [null, 1, 2, 3, 4, 2, 3, 7, 8, 9]
		.map((parent, i) => ({
			id: i + 1,
			parent,
			kind:
				i === 0
					? ("empty" as const)
					: i === 3
						? ("model" as const)
						: ("script" as const),
			madeAt: "2027-01-01T00:00:00Z",
			by: "person" as const,
			says: i === 0 ? "" : "場面" + (i + 1),
			asked: [],
		}))
		.reverse();
	const tree = treeOf(versions, 3, 9);
	expect([...tree.numbers]).toEqual([
		[2, 1],
		[3, 2],
		[5, 3],
		[6, 4],
		[7, 5],
		[8, 6],
		[9, 7],
		[10, 8],
	]);
	expect(tree.rows.map((row) => row.item.id)).toEqual([
		2, 3, 4, 5, 7, 8, 9, 10, 6,
	]);
	expect(tree.choices.map((row) => row.id)).toEqual([4, 7]);
	expect(
		tree.rows.filter((row) => row.minor).map((row) => row.item.id),
	).toEqual([8]);
	expect(earlier({ head: 6, versions }).map((line) => line.version)).toEqual([
		2, 6,
	]);
});
