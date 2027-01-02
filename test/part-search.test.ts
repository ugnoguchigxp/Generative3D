import { expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { documents, fromNote, noteName } from "../scripts/notes/documents";
import { fill } from "../scripts/notes/fill";
import { motions } from "../scripts/notes/motions";
import {
	alike,
	indexText,
	indexVectors,
	pendingVectors,
	prepareVectors,
	textSearch,
	together,
	vectorSearch,
} from "../scripts/notes/search";
import { scenesIn } from "../scripts/search";
import { RuriBusy, withRuri, type Ruri } from "../scripts/notes/ruri";

const bridge = fromNote(
	"stages/bridge",
	`# 木の跳ね橋

古い町にある白い橋。

- 使える所: JSON の台本
- 別名: 運河、Drawbridge
- 向く: 帆船が通る
- 向く: 両岸で待つ
- 向かない: 石橋
- 近い物: 鉄橋
- 置き方: 目印

| 値 | 外観 |
| --- | --- |
| oak | 木目 |

\`\`\`json
{"title":"出すな"}
\`\`\`

- 形を変える: 白く塗る
<!-- 確かめた版 999999 -->
`,
);
const boat = fromNote(
	"props/boat",
	`# 舟

川で流すもの。

- 別名: 和船、boat
- 向く: 岸辺の場面
- 向かない: 跳ね橋
`,
);

test("a note keeps its own names, appearance and all uses together, with choices apart", () => {
	expect(bridge.passages).toEqual([
		"木の跳ね橋\n古い町にある白い橋。\n- 別名: 運河、Drawbridge\n帆船が通る\n両岸で待つ",
		"木の跳ね橋\n| 値 | 外観 |\n| oak | 木目 |",
	]);
	expect(bridge.details).toContain("鉄橋");
	expect(bridge.details).toContain("白く塗る");
	expect(bridge.details).not.toContain("出すな");
	expect(bridge.details).not.toContain("999999");
});
test("each row, even in a short table, repeats its own column labels", () => {
	const doc = fromNote(
		"test",
		`# 門

- 別名: 門扉
- 向く: 城

| 材料 |
| --- |
| 木 |
| 鉄 |

| 形 |
| --- |
| 丸 |
`,
	);
	expect(doc.passages.slice(1)).toEqual([
		"門\n| 材料 |\n| 木 |",
		"門\n| 材料 |\n| 鉄 |",
		"門\n| 形 |\n| 丸 |",
	]);
});
test("one result per part, published notes before files, including parts with no note", () => {
	const all = documents();
	expect(documents("notes")).toEqual(
		all.filter((d) => d.source.startsWith("catalog/")),
	);
	const name = noteName("./catalog/props/mug.md");
	expect(name).toBe("props/mug");
	expect(documents({ name })).toEqual([all.find((d) => d.name === name)!]);
	expect(new Set(all.map((d) => d.name)).size).toBe(all.length);
	expect(all.find((d) => d.name === "props/boat")?.source).toBe(
		"catalog/props/boat.md",
	);
	expect(
		all.some((d) => d.name.startsWith("parts/") && d.source.endsWith(".ts")),
	).toBe(true);
	expect(
		all.every(
			(d) =>
				!d.source.endsWith(".draft.md") && d.passages.every((t) => !!t.trim()),
		),
	).toBe(true);
});
test("registration accepts only a finished catalog note", () => {
	for (const file of [
		"catalog/props/mug.draft.md",
		"catalog/props/unknown-missing.md",
		"catalog/../docs/catalog.md",
		"catalog/props",
	])
		expect(() => noteName(file)).toThrow("完成した説明文");
	expect(() => fromNote(bridge.name, "")).toThrow(bridge.source);
	expect(() => fromNote(boat.name, "# 作業中\n\n- 別名: 船")).toThrow(
		boat.source,
	);
});
test("FTS finds literal terms across fields, including short Japanese words, with no connection", () => {
	using db = new Database(":memory:");
	indexText(db, [boat, bridge]);
	const found = (words: string) => textSearch(db, words, 5).map((d) => d.name);
	expect(found("跳ね橋")).toEqual([bridge.name, boat.name]);
	expect(found("運河　帆船")).toEqual([bridge.name]);
	expect(found("ＤＲＡＷＢＲＩＤＧＥ 白")).toEqual([bridge.name]);
	expect(found("石橋")).toEqual([bridge.name]);
	expect(found("和船 運河")).toEqual([]);
	expect(found("舟")).toEqual([boat.name]);
	expect(found("stages/bridge")).toEqual([bridge.name]);
	expect(found('abc" OR *')).toEqual([]);
	expect(found("出すな")).toEqual([]);
	expect(() => found(" ")).toThrow();
});

test("two letters that stand by themselves come before those within a word", () => {
	using db = new Database(":memory:");
	const note = (name: string, title: string) =>
		fromNote(
			name,
			`# ${title}\n\n見た目。\n\n- 使える所: JSON の台本\n- 別名: 物\n- 向く: 場面\n- 向かない: なし\n`,
		);
	indexText(db, [
		note("props/a", "Island の岩"),
		note("props/b", "汽車（SL）"),
	]);
	expect(textSearch(db, "SL", 5).map((d) => d.name)).toEqual([
		"props/b",
		"props/a",
	]);
});

const space: Ruri["space"] = {
	contractVersion: "v1",
	workload: "embedding",
	model: { id: "cl-nagoya/ruri-test", revision: "a", artifactDigest: "digest" },
	dimension: 2,
	normalization: "l2",
	prefixes: { query: "質問", passage: "文書" },
	tokenization: {
		kind: "test",
		tokenizerDigest: "t",
		maxTokens: 500,
		pooling: "mean",
		truncation: "end",
	},
};
const ruri: Ruri = {
	space,
	embed: async (texts) =>
		texts.map(
			(t) =>
				new Float32Array(
					t.includes("木目") ? [1, 0] : t.includes("舟") ? [0, 1] : [-1, 0],
				),
		),
};

test("scene searches keep parts intact and need only the scene notes to have vectors", async () => {
	using db = new Database(":memory:");
	const scene = fromNote(
		"scenes/canal",
		"# 運河の跳ね橋\n\n木目の橋。\n\n- 別名: 運河\n- 向く: 舟を通す場面",
	);
	indexText(db, [boat, bridge]);
	indexText(db, [scene], "scenes");
	expect(textSearch(db, "運河", 10, "scenes").map(({ name }) => name)).toEqual([
		scene.name,
	]);
	expect(textSearch(db, "和船", 10).map(({ name }) => name)).toEqual([
		boat.name,
	]);
	expect(await indexVectors(db, ruri, undefined, "scenes")).toBe(1);
	expect(pendingVectors(db, ruri, "all")).toHaveLength(3);
	const find = await prepareVectors(db, ruri, ["木目"], "scenes");
	expect(find(10)[0]?.map(({ name }) => name)).toEqual([scene.name]);
});

test("register one note, reuse its unchanged passages, and keep the other note searchable", async () => {
	using db = new Database(":memory:");
	const scope = { name: bridge.name };
	const register = (doc: typeof bridge) =>
		fill(db, {
			scope,
			read: () => [doc],
			tell: () => {},
			connect: async (work) => work(ruri),
		});
	indexText(db, [boat]);
	expect(await register(bridge)).toBe(2);
	expect(pendingVectors(db, ruri, scope)).toEqual([]);
	expect(pendingVectors(db, ruri, "all")).toEqual([
		{ passage: boat.passages[0]! },
	]);
	expect(await indexVectors(db, ruri)).toBe(1);
	const before = db
		.query("SELECT rowid, * FROM parts WHERE name=?")
		.get(boat.name);
	const next = {
		...bridge,
		details: bridge.details.replace("oak", "cedar"),
		passages: bridge.passages.map((p) => p.replace("oak", "cedar")),
	};
	expect(await register(next)).toBe(1);
	expect(await register(next)).toBe(0);
	await expect(register(boat)).rejects.toThrow("一致しません");
	expect(
		db.query("SELECT rowid, * FROM parts WHERE name=?").get(boat.name),
	).toEqual(before);
	expect(db.query("SELECT count(*) n FROM vectors").get()).toEqual({ n: 3 });
	expect(textSearch(db, "oak", 1)).toEqual([]);
	expect(textSearch(db, "cedar", 1)[0]?.name).toBe(bridge.name);
	expect(textSearch(db, "和船", 1)[0]?.name).toBe(boat.name);
	expect((await vectorSearch(db, ruri, "木目", 1))[0]?.choice).toBe(
		next.passages[1]!,
	);
	expect((await vectorSearch(db, ruri, "舟", 1))[0]?.name).toBe(boat.name);
});

test("the closest passage represents the part, the next query uses its own vector", async () => {
	using db = new Database(":memory:");
	indexText(db, [boat, bridge]);
	expect(await indexVectors(db, ruri)).toBe(3);
	const result = await vectorSearch(db, ruri, "木目", 10);
	expect(result.map((x) => [x.name, x.choice, x.score])).toEqual([
		[bridge.name, bridge.passages[1], 1],
		[boat.name, null, 0],
	]);
	expect((await vectorSearch(db, ruri, "舟", 1)).map((r) => r.name)).toEqual([
		boat.name,
	]);
});

test("a text update during embedding cannot silently drop vector hits", async () => {
	using db = new Database(":memory:");
	indexText(db, [boat, bridge]);
	await indexVectors(db, ruri);
	const updating: Ruri = {
		space,
		async embed(texts, kind) {
			expect(db.inTransaction).toBe(false);
			indexText(db, [boat, { ...bridge, passages: ["架け替えた橋"] }]);
			return ruri.embed(texts, kind);
		},
	};
	await expect(vectorSearch(db, updating, "橋", 5)).rejects.toThrow("未変換");
	expect(db.inTransaction).toBe(false);
	expect(textSearch(db, "跳ね橋", 1)[0]?.name).toBe(bridge.name);
	await indexVectors(db, ruri);
	expect(await vectorSearch(db, ruri, "橋", 5)).toHaveLength(2);
});

test("only new passages need embedding, deleted ones go away, a change of space invalidates all", async () => {
	using db = new Database(":memory:");
	indexText(db, [bridge, boat]);
	await indexVectors(db, ruri);
	indexText(db, [boat, { ...bridge, details: "別の置き方" }]);
	expect(await indexVectors(db, ruri)).toBe(0);
	indexText(db, [{ ...bridge, passages: [bridge.passages[0]!, "新しい表"] }]);
	await expect(vectorSearch(db, ruri, "木目", 1)).rejects.toThrow("未変換");
	expect(await indexVectors(db, ruri)).toBe(1);
	expect(db.query("select count(*) n from vectors").get()).toEqual({ n: 2 });
	const other = {
		...ruri,
		space: { ...space, model: { ...space.model, revision: "b" } },
	};
	await expect(vectorSearch(db, other, "舟", 1)).rejects.toThrow("未変換");
	expect(await indexVectors(db, other)).toBe(2);
	expect(textSearch(db, "舟", 10)).toEqual([]);
});

test("a failed batch leaves text searchable and the completed batches reusable", async () => {
	using db = new Database(":memory:");
	indexText(db, [
		{ ...bridge, passages: Array.from({ length: 65 }, (_, i) => String(i)) },
	]);
	const batches: number[] = [];
	await expect(
		indexVectors(db, {
			space,
			async embed(texts, type) {
				batches.push(texts.length);
				if (batches.length === 2) throw new Error("offline");
				return ruri.embed(texts, type);
			},
		}),
	).rejects.toThrow("offline");
	expect(batches).toEqual([64, 1]);
	expect(textSearch(db, "橋", 1)[0]?.name).toBe(bridge.name);
	expect(await indexVectors(db, ruri)).toBe(1);
});

function larm(endpoint = "/v1/embed", answer: object = {}) {
	const provider = {
		name: "embedding",
		model: "ruri-test",
		protocol: "larm.embedding.v1",
		embeddingSpace: space,
	};
	const calls: {
		method: string | undefined;
		path: string;
		auth: string | null;
		body: unknown;
	}[] = [];
	const ready = { id: "one", status: "ready" };
	const access = {
		base: "https://larm.test",
		key: "control",
		async fetch(url: URL, init: RequestInit) {
			const { pathname: path } = url;
			expect(init.redirect).toBe("error");
			const body =
				typeof init.body === "string" ? JSON.parse(init.body) : undefined;
			calls.push({
				path,
				method: init.method,
				auth: new Headers(init.headers).get("authorization"),
				body,
			});
			if (init.method === "DELETE") return new Response(null, { status: 204 });
			if (path.endsWith("profiles"))
				return Response.json({
					contractVersion: "agent-connection.v3",
					catalogRevision: "a",
					requestedProfile: "embeddingCanary",
					profiles: [{ id: "search", providers: [provider] }],
				});
			if (path.endsWith("connections"))
				return Response.json(ready, { status: 201 });
			if (path.endsWith("/claim"))
				return Response.json({
					...ready,
					providers: [
						{
							...provider,
							endpoint,
							credential: { type: "bearer", token: "temporary" },
						},
					],
				});
			return Response.json({
				count: 1,
				type: body.type,
				normalize: true,
				dimension: 2,
				embeddings: [[0, 1]],
				...answer,
			});
		},
	};
	return { access, calls };
}

test("only the short-lived bearer goes to the embedding endpoint and prefixes are left to LARM", async () => {
	const { access, calls } = larm();
	await withRuri(async (provider) => {
		await provider.embed(["橋"], "passage");
		await provider.embed(["川"], "query");
	}, access);
	expect(
		calls.filter((c) => c.path === "/v1/embed").map((c) => [c.auth, c.body]),
	).toEqual([
		[
			"Bearer temporary",
			{ texts: ["橋"], type: "passage", normalize: true, priority: "low" },
		],
		[
			"Bearer temporary",
			{ texts: ["川"], type: "query", normalize: true, priority: "normal" },
		],
	]);
	expect(calls.at(-1)).toMatchObject({
		method: "DELETE",
		path: "/v1/agent-connections/one",
		auth: "Bearer control",
	});
});
test("a foreign endpoint gets no request, and the connection is released", async () => {
	const { access, calls } = larm("https://elsewhere.test/v1/embed");
	await expect(
		withRuri((p) => p.embed(["橋"], "query"), access),
	).rejects.toThrow("外へ");
	expect(calls.some((c) => c.path === "/v1/embed")).toBe(false);
	expect(calls.at(-1)?.method).toBe("DELETE");
});
test("bad embedding results are refused and release the connection", async () => {
	for (const error of [
		{ dimension: 1 },
		{ count: 2 },
		{ embeddings: [[1]] },
		{ embeddings: [[0, 0]] },
		{ type: "passage" },
		{ normalize: false },
	]) {
		const { access, calls } = larm(undefined, error);
		await expect(
			withRuri((p) => p.embed(["橋"], "query"), access),
		).rejects.toThrow();
		expect(calls.at(-1)?.method).toBe("DELETE");
	}
});

test("fill updates just published notes, replacing a source entry and keeping other files", async () => {
	using db = new Database(":memory:");
	const code = {
		...boat,
		name: "parts/boat",
		source: "src/parts/boat.ts",
		passages: ["model"],
	};
	indexText(db, [
		bridge,
		code,
		{ ...boat, source: "src/props/boat.ts", passages: ["before"] },
	]);
	await indexVectors(db, ruri);
	const asked: string[] = [];
	const options = {
		scope: "notes" as const,
		read: () => [bridge, boat],
		tell: () => {},
		connect: async (work: (r: Ruri) => Promise<void>) =>
			work({
				space,
				embed(texts, type) {
					asked.push(...texts);
					return ruri.embed(texts, type);
				},
			}),
	};
	expect(await fill(db, options)).toBe(1);
	expect(asked).toEqual(boat.passages);
	expect(db.query("select count(*) n from parts").get()).toEqual({ n: 3 });
	expect(
		db.query("select source from parts where name=?").get(boat.name),
	).toEqual({ source: boat.source });
	expect(pendingVectors(db, ruri, "all")).toEqual([]);
	db.run("DELETE FROM vectors WHERE passage='model'");
	db.run("UPDATE vectors SET vector=NULL WHERE passage=?", [
		bridge.passages[1]!,
	]);
	expect(await fill(db, options)).toBe(1);
	expect(asked).toEqual([...boat.passages, bridge.passages[1]!]);
	expect(pendingVectors(db, ruri, "all")).toEqual([{ passage: "model" }]);
	const changes = () => db.query("SELECT total_changes() n").get();
	const before = changes();
	expect(await fill(db, options)).toBe(0);
	expect(changes()).toEqual(before);
	await fill(db, { ...options, read: () => [boat] });
	expect(textSearch(db, "stages/bridge", 1)).toEqual([]);
	expect(textSearch(db, code.name, 1)[0]?.name).toBe(code.name);
});

test("after a busy batch, fill resumes with only unsaved passages and notices newly finished notes", async () => {
	using db = new Database(":memory:");
	const first = {
		...boat,
		passages: Array.from({ length: 65 }, (_, i) => String(i)),
	};
	let calls = 0;
	const waits: number[] = [];
	const batches: number[] = [];
	const count = await fill(db, {
		scope: "notes",
		read: () => (waits.length ? [first, bridge] : [first]),
		tell: () => {},
		sleep: async (ms) => {
			waits.push(ms);
		},
		connect: async (work) =>
			work({
				space,
				async embed(texts, type) {
					batches.push(texts.length);
					if (++calls === 2) throw new RuriBusy(3000);
					return ruri.embed(texts, type);
				},
			}),
	});
	expect(waits).toEqual([3000]);
	expect(batches).toEqual([64, 1, 1, 2]);
	expect(count).toBe(67);
	expect(pendingVectors(db, ruri, "notes")).toEqual([]);
});

test("a busy LARM gives back its turn before sleeping and the queue needs no lease when done", async () => {
	using db = new Database(":memory:");
	const { access, calls } = larm();
	const events: string[] = [];
	const busy = [429, 503, 409];
	const options = {
		...access,
		async turn() {
			events.push("enter");
			return () => {
				events.push("leave");
			};
		},
		async fetch(url: URL, init: RequestInit) {
			if (url.pathname === "/v1/embed") {
				const status = busy.shift();
				if (status)
					return Response.json(
						{ error: { code: "on_demand_busy" } },
						{ status, headers: { "Retry-After": "7" } },
					);
			}
			return access.fetch(url, init);
		},
	};
	const run = () =>
		fill(db, {
			scope: "notes",
			read: () => [boat],
			tell: () => {},
			connect: (work) => withRuri(work, options),
			sleep: async (ms) => {
				events.push("wait " + ms);
			},
		});
	expect(await run()).toBe(1);
	expect(events).toEqual([
		...Array(3).fill(["enter", "leave", "wait 7000"]).flat(),
		"enter",
		"leave",
	]);
	calls.length = 0;
	expect(await run()).toBe(0);
	expect(calls.map((c) => c.method)).toEqual(["GET"]);
});

test("invalid credentials and unrelated conflicts do not wait forever", async () => {
	for (const status of [401, 409]) {
		using db = new Database(":memory:");
		const options = {
			...larm().access,
			fetch: async () =>
				Response.json({ error: { code: "bad_profile" } }, { status }),
		};
		await expect(
			fill(db, {
				scope: "notes",
				read: () => [bridge],
				tell: () => {},
				connect: (work) => withRuri(work, options),
				sleep: async () => {
					throw new Error("should not retry");
				},
			}),
		).rejects.toThrow("HTTP " + status);
	}
});

test("what people do is found as parts are, by the event of a script and with what the guide says of it", () => {
	const all = motions();
	expect(new Set(all.map((it) => it.name)).size).toBe(all.length);
	expect(all.filter((it) => !it.title || !it.about.trim())).toEqual([]);
	const wave = all.find((it) => it.name === "gesture/wave")!;
	expect(wave).toMatchObject({
		title: "手を振る（人の身ぶり）",
		source: "docs/play.md#身ぶり",
	});
	expect(wave.about).toContain("見送り");
	// Only what it says goes to the embedding: how many hands it takes and for how long is for the search by words.
	expect(wave.about).not.toContain("秒");
	expect(wave.details).toContain("3秒");
	expect(all.find((it) => it.name === "do/give")?.about).toContain("渡す");
	expect(all.find((it) => it.name === "gesture/chest-trap")).toMatchObject({
		source: "docs/players.md#球を使う動き",
		about: expect.stringContaining("胸で受けて"),
	});
	const untold = all.filter(
		(it) => !it.details && !it.name.startsWith("feel/"),
	);
	expect(untold.map((it) => it.name)).toEqual([]);
	expect(documents().some((it) => it.name === wave.name)).toBe(true);
	expect(documents("notes").some((it) => it.name === wave.name)).toBe(false);
});

test("to read all again writes only what changed", () => {
	using db = new Database(":memory:");
	indexText(db, [bridge, boat]);
	const rows = () =>
		db
			.query<{ id: number; name: string }, []>(
				"SELECT rowid AS id,name FROM parts ORDER BY name",
			)
			.all();
	const [before] = rows();
	const changes = () =>
		db.query<{ n: number }, []>("SELECT total_changes() AS n").get()!.n;
	const written = changes();
	indexText(db, [bridge, boat]);
	expect(changes()).toBe(written);
	indexText(db, [boat]);
	expect(rows()).toEqual([before!]);
});

test("what is like a part is found by the vectors that are there, and is never the part itself", async () => {
	using db = new Database(":memory:");
	const twin = { ...boat, name: "props/raft" };
	indexText(db, [bridge, boat, twin]);
	await indexVectors(db, ruri);
	expect(alike(db, boat.name, 1).map((it) => it.name)).toEqual([twin.name]);
	expect(alike(db, boat.name, 9)).toHaveLength(2);
	expect(() => alike(db, "props/none", 1)).toThrow("props/none");
});

test("a scene gets its place, its motions and its things apart, and what both searches have comes first", () => {
	const part = (name: string, score?: number) => ({
		name,
		title: name,
		source: "",
		...(score && { score }),
	});
	const found = together(
		[
			[part("props/oar"), part("stages/quay")],
			[
				part("gesture/wave", 0.9),
				part("props/sloop", 0.89),
				part("props/oar", 0.88),
				part("stages/quay", 0.87),
				part("stages/room", 0.8),
			],
		],
		2,
	);
	expect(
		found.map(({ sort, parts }) => [sort, parts.map((it) => it.name)]),
	).toEqual([
		["場所", ["stages/quay", "stages/room"]],
		["動き", ["gesture/wave"]],
		["物", ["props/oar", "props/sloop"]],
	]);
	expect(found[2]!.parts[0]!.score).toBe(0.88);
});

test("a list of scenes is read a line at a time, without its marks and headings", () => {
	expect(
		scenesIn("# 場面\n1. 夜の砂浜\n- 手紙を渡す\n\n  帆船\n2人で歩く\n"),
	).toEqual(["夜の砂浜", "手紙を渡す", "帆船", "2人で歩く"]);
});
