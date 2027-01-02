import { test, expect } from "bun:test";
import { Box3, SkinnedMesh } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { tierBenches } from "../src/crowd/benches";
import cases from "./explain-episode-cases.json";
import {
	scan,
	extract,
	canonical,
	effectiveRoom,
	type Entry,
} from "../scripts/explain/episodes/extract";
import {
	select,
	totals,
	verified,
	layoutDigest,
} from "../scripts/explain/episodes/plan";
import { publish } from "../scripts/explain/episodes/publish";
import rooms from "../src/explain/core/templates/rooms.json";
import { expand, templateNames } from "../src/explain/core/templates";
import { roomPlan, type Hall } from "../src/explain/core/templates/rooms";
import { hallItems } from "../src/explain/core/templates/hall-items";
import { propose, validateScene } from "../src/explain/core/scenario";
import { fromNote } from "../scripts/notes/documents";
import {
	indexText,
	indexVectors,
	pendingVectors,
	textSearch,
	vectorSearch,
} from "../scripts/notes/search";
import type { Ruri } from "../scripts/notes/ruri";
import { openWriter } from "../scripts/sqlite";
import { negotiate, resolvePacket } from "../scripts/explain/discovery";
import { encodeInquiry } from "../scripts/explain/scene-requests";
import { searchNames } from "../scripts/explain/search";

test("台本検査で見つからない立ち位置と場面を報告する", async () => {
	const work = await Bun.file("test/fixtures/peach-river.json").json();
	work.scenes[0].begins.at.grandmother = "missing-place";
	expect(() => extract("peach", work)).toThrow(
		/peach の台本検査.*\nriver: no such mark: missing-place/,
	);
});

test("同じ観察巣は束ね、天気と小道具が異なる配置は分ける", async () => {
	const work = await Bun.file("scripts/play/tales/bee-map.json").json();
	const key = (rows: Entry[], scene: string) =>
		rows.find(({ id }) => id === `bee-map#${scene}`)?.setup;
	const rows = extract("bee-map", work, true);
	const same = key(rows, "four");
	expect(same).toBeDefined();
	expect(key(rows, "morning")).toBe(same);
	expect(key(rows, "noon")).not.toBe(same);
	work.scenes.find(({ id }: { id: string }) => id === "morning").weather =
		"rain";
	expect(key(extract("bee-map", work, true), "morning")).not.toBe(same);
});

test("全台本から97例を復元し、確認前、初回、既存登録ありの各条件を全IDで照合する", async () => {
	const { rows, tales, works } = await scan();
	expect(tales).toBeGreaterThanOrEqual(29);
	expect(works.length).toBeGreaterThanOrEqual(37);
	expect(rows.length).toBeGreaterThanOrEqual(741);
	const actions = ["create", "reuse", "skip", "hold"] as const;
	const expected: Record<string, (typeof actions)[number]> = {};
	for (const [work, groups] of Object.entries(cases))
		groups.forEach((ids, i) => {
			for (const id of ids.split(" ").filter(Boolean))
				expected[work + "#" + id] = actions[i]!;
		});
	const samples = rows.filter(
		(r) => r.sample && Object.hasOwn(cases, r.id.split("#")[0]!),
	);
	expect(Object.keys(expected)).toHaveLength(97);
	expect(samples.map((s) => s.id).sort()).toEqual(Object.keys(expected).sort());
	const approved = verified();
	const first = select(samples, {}, approved);
	expect(first.issues).toEqual([]);
	const registered = select(rows, rooms, approved);
	expect(registered.issues).toEqual([]);
	expect(registered.additions).toEqual({});
	expect(totals(registered.decisions).reuse).toBe(28);
	for (const [key, sources] of [
		["athens-palaestra@1", 16],
		["vienna-maternity-ward@1", 2],
		["strasbourg-motor-workshop@1", 1],
	] as const) {
		const hits = registered.decisions.filter((d) => d.template === key);
		expect(hits).toHaveLength(sources);
		expect(hits.every(({ action }) => action === "reuse")).toBeTrue();
	}
	expect(first.additions).toEqual(
		Object.fromEntries(
			Object.entries(rooms).filter(
				([id]) =>
					id !== "athens-palaestra@1" && id !== "vienna-maternity-ward@1",
			),
		),
	);
	expect(totals(first.decisions)).toEqual({
		create: 4,
		reuse: 6,
		skip: 34,
		hold: 53,
	});
	expect(select(samples.toReversed(), {}, approved)).toEqual(first);
	const after = select(samples, first.additions, approved);
	expect(after.additions).toEqual({});
	expect(after.issues).toEqual([]);
	const before = select(samples, {}, []);
	for (const [i, d] of first.decisions.entries()) {
		const want = expected[d.id]!;
		expect(d.action).toBe(want);
		expect(after.decisions[i]!.action).toBe(want === "create" ? "reuse" : want);
		expect(before.decisions[i]!.action).toBe(
			["create", "reuse"].includes(want) ? "hold" : want,
		);
		if (d.representative) expect(expected[d.representative]).toBe("create");
	}
	const index = new Map(rows.map((r) => [r.id, r]));
	const get = (id: string) => index.get(id)!;
	expect(get("faraday#s3d").removed).toBe(1);
	expect(
		get("ether#empty").items?.find((p) => p.type === "gasbag")?.high,
	).toBeCloseTo(0.78);
	expect(
		get("falling-together#kyoto").items?.find((p) => p.type === "board")
			?.position[0],
	).toBeCloseTo(4.53);
	expect(get("eight-barrels#told").reason).toBe("previous");
	expect(samples.filter((s) => s.lit)).toHaveLength(12);
	let same = 0,
		different = 0;
	function pairs(equal: boolean, ids: string[]) {
		for (const [i, id] of ids.entries())
			for (const other of ids.slice(i + 1)) {
				const a = get(id).signature,
					b = get(other).signature;
				expect(!!a && !!b).toBeTrue();
				expect(a === b).toBe(equal);
				if (equal) same++;
				else different++;
			}
	}
	pairs(true, ["archimedes#s1", "archimedes#s11"]);
	pairs(
		true,
		[
			"full-hall",
			"empty-hall",
			"three-hundred",
			"three-million",
			"ten-thousand-times",
		].map((id) => "game-boy-and-proteins#" + id),
	);
	pairs(false, [
		"clever-hans#the-man-who-was-a-horse",
		"faraday#s3d",
		"pretending-to-be-human#one-clue",
		"pretending-to-be-human#empty-seat",
		"two-wards#rain",
		"two-wards#nobody",
	]);
	pairs(false, [
		"ether#crowd",
		"ether#boston",
		"pretending-to-be-human#fair-play",
	]);
	pairs(false, ["tesla-at-sunset#strasbourg", "tesla-at-sunset#lab"]);
	pairs(true, [
		"pretending-to-be-human#fair-play",
		"pretending-to-be-human#jefferson-says",
	]);
	expect([same, different]).toEqual([12, 19]);
}, 120000);

test("配置の出典と並びを変えても複製しない。確認外の部品、座標、版、旧登録の衝突は自動公開しない", () => {
	const { title, ...layout } = rooms["syracuse-hall@1"];
	const row: Entry = {
		id: "example#one",
		sample: true,
		layout,
		reason: "candidate",
	};
	const room: Record<string, string | number> = { ...layout.room };
	delete room.style;
	expect(layoutDigest({ ...layout, room })).toBe(layoutDigest(layout));
	const ok = verified().filter((r) => r.title === title);
	const other = {
		...row,
		id: "second#renamed",
		layout: {
			...layout,
			room: Object.fromEntries(Object.entries(layout.room).reverse()),
		},
	};
	expect(totals(select([row, other], {}, ok).decisions)).toMatchObject({
		create: 1,
		reuse: 1,
	});
	const existing = { "syracuse-hall@1": rooms["syracuse-hall@1"] };
	expect(select([other], existing, ok).issues).toEqual([]);
	expect(
		select([row], { ...existing, "other@1": existing["syracuse-hall@1"] }, ok)
			.issues.length,
	).toBeGreaterThan(0);
	expect(select([], existing, ok).issues).toHaveLength(1);
	for (const change of [
		{ item: "crownscale" },
		{ source: "props/wreathscale@2" },
		{ position: [1.31, 0.6] },
		{ at: "table-middle" },
		{ still: "moving" },
		{ room: { ...layout.room, table: "round" } },
	]) {
		const altered = { ...row, layout: { ...layout, ...change } };
		expect(select([altered], {}, ok).decisions[0]?.action).toBe("hold");
		const reviewed = {
			...ok[0]!,
			layout: layoutDigest(altered.layout),
			template: "another-hall@1",
		};
		expect(select([altered], existing, [reviewed]).additions).toEqual({});
	}
});
test("同じ位置のモーターも設定で区別し、配役名、作品名は配置へ渡さない", async () => {
	const work = await Bun.file("scripts/play/tales/tesla-at-sunset.json").json();
	const old = extract("old", work).find((r) => r.id === "old#lab")!;
	work.title = "DO_NOT_PUBLISH";
	work.props.reverse();
	work.props.find((p: { id: string }) => p.id === "trial").values.looks =
		"steel";
	const now = extract("new", work).find((r) => r.id === "new#lab")!;
	expect(now.items).toEqual(old.items);
	expect(now.signature).not.toBe(old.signature);
	expect(canonical(now)).not.toContain("DO_NOT_PUBLISH");
}, 30000);

test("固定配置に人や別の部品を入れず、視点だけを変更できる", () => {
	for (const key of [
		"chess-hall@1",
		"syracuse-hall@1",
		"london-lecture-hall@1",
	] as const) {
		const scene = expand(key);
		expect(scene.nodes.map((n) => n.key)).toEqual([
			"interior",
			roomPlan(key).item,
		]);
		expect(scene.motion).toBeUndefined();
		expect(() => expand(key, { seats: "full" })).toThrow();
		const edit = (change: object) =>
			propose(
				JSON.stringify({
					kind: "edit",
					version: 1,
					base: 1,
					changes: [change],
				}),
				{ base: 1, choices: [], sources: {} },
				{ scene },
			);
		const close = edit({ target: "item", view: "close" });
		expect("doc" in close && close.doc.scene.selected).toBe("item");
		for (const change of [
			{ target: "item", remove: true },
			{ target: "item", set: { seats: "full" } },
			{ target: "item", view: "side" },
		])
			expect(() => edit(change)).toThrow();
		expect(() => validateScene({ ...scene, template: undefined })).toThrow();
		expect(() => validateScene({ ...scene, motion: ["pose"] })).toThrow();
		expect(() =>
			validateScene({ ...scene, nodes: scene.nodes.toReversed() }),
		).toThrow();
	}
	expect(searchNames("part").has("props/wreathscale")).toBeFalse();
});
test("席と天びんを実際のGLBから読み、動き、人物の骨格、壁との交差を調べる", async () => {
	const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
	for (const id of Object.keys(rooms) as Hall[]) {
		const { room, position, item, yaw } = roomPlan(id);
		const bytes = await Bun.file(
			"src/props/modelled/assets/" + hallItems[item].asset + ".glb",
		).arrayBuffer();
		const { scene, animations } = await loader.parseAsync(bytes, "");
		const benches = item === "tierseats" ? tierBenches() : undefined;
		if (benches) scene.add(benches);
		expect(animations).toHaveLength(0);
		scene.traverse((o) => expect(o instanceof SkinnedMesh).toBeFalse());
		scene.position.set(position[0]!, 0, position[1]!);
		const { min, max } = new Box3().setFromObject(scene, true);
		if (item === "stoa") {
			expect(yaw).not.toBe(0);
			expect(
				scene.children.filter(({ name }) => name.startsWith("column-")),
			).toHaveLength(44);
			expect(scene.getObjectByName("hall")).toBeDefined();
			continue;
		}
		const dimensions = effectiveRoom(room);
		expect(min.y).toBeCloseTo(0, 3);
		expect(max.y).toBeLessThan(Number(dimensions.high));
		expect(Math.max(-min.x, max.x)).toBeLessThan(Number(dimensions.wide) / 2);
		expect(Math.max(-min.z, max.z)).toBeLessThan(Number(dimensions.deep) / 2);
		if (item === "wreathscale") {
			expect(scene.children.map((n) => n.name).sort()).toEqual([
				"arm",
				"gold",
				"leaf",
				"pillar",
			]);
			for (const [name, end] of [
				["gold", -0.76],
				["leaf", 0.76],
			] as const) {
				const hung = scene.getObjectByName(name)!;
				const bounds = new Box3().setFromObject(hung, true);
				expect(bounds.max.y).toBeCloseTo(1.15, 3);
				expect(bounds.min.y).toBeGreaterThan(0.3);
				expect(bounds.min.x).toBeLessThan(position[0]! + end);
				expect(bounds.max.x).toBeGreaterThan(position[0]! + end);
			}
		} else if (item === "tierseats") {
			expect(scene.children.map((n) => n.name)).toEqual([
				"rows",
				"tier-benches",
			]);
			expect(benches!.count).toBe(32);
			benches!.dispose();
			benches!.geometry.dispose();
			benches!.material.dispose();
			expect(min.x).toBeGreaterThan(-Number(dimensions.wide) / 2 + 0.24);
			expect(max.x).toBeLessThan(Number(dimensions.wide) / 2 - 0.24);
		} else if (item === "wardrows") {
			expect(
				scene.children.filter(({ name }) => name.startsWith("bed-")),
			).toHaveLength(11);
			expect(scene.getObjectByName("still")).toBeDefined();
		} else if (item === "fieldmotor") {
			expect(scene.children.map(({ name }) => name)).toEqual(["lid", "still"]);
		} else {
			expect(scene.children.map((n) => n.name)).toEqual(
				Array.from({ length: 10 }, (_, i) => "tables-" + i),
			);
			const centre = position[0]!;
			for (const table of scene.children) {
				const bounds = new Box3().setFromObject(table, true);
				expect(
					bounds.max.x < centre - 0.5 || bounds.min.x > centre + 0.5,
				).toBeTrue();
			}
		}
	}
});
const ruri: Ruri = {
	space: {
		contractVersion: "v1",
		workload: "embedding",
		model: { id: "cl-nagoya/ruri-test", revision: "a", artifactDigest: "mock" },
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
	},
	embed: async (texts) =>
		texts.map((t) => new Float32Array(t.includes("王の間") ? [1, 0] : [0, 1])),
};
async function note(key: string) {
	const name = "scenes/" + key;
	return fromNote(name, await Bun.file("catalog/" + name + ".md").text());
}
test("埋め込み失敗と反映直前の競合で既存の全文・ベクトルを保ち、再実行で変換しない", async () => {
	using writer = openWriter(":memory:");
	const db = writer.db;
	const tea = await note("tea-service"),
		hall = await note("syracuse-hall");
	indexText(db, [tea]);
	await indexVectors(db, ruri);
	const fail = () => {
		throw Error("変更中");
	};
	for (const during of [true, false]) {
		await expect(
			publish(db, [hall], during ? { ...ruri, embed: fail } : ruri, fail),
		).rejects.toThrow("変更中");
		expect(pendingVectors(db, ruri, "all")).toHaveLength(0);
		expect(textSearch(db, "王の間", 1)).toHaveLength(0);
		expect((await vectorSearch(db, ruri, tea.title, 1))[0]?.name).toBe(
			tea.name,
		);
	}
	expect(await publish(db, [hall], ruri, () => {})).toEqual({
		indexed: 1,
		embedded: 1,
	});
	expect(await publish(db, [hall], { ...ruri, embed: fail }, () => {})).toEqual(
		{ indexed: 0, embedded: 0 },
	);
	expect((await vectorSearch(db, ruri, "王の間", 1))[0]?.name).toBe(hall.name);
	expect(textSearch(db, tea.title, 1)[0]?.name).toBe(tea.name);
});
test("場面名で説明文を検索し、返った候補だけで3種類の室内を開く", async () => {
	using writer = openWriter(":memory:");
	const docs = await Promise.all(
		[...templateNames.keys()].map((k) => note(k.split("/")[1]!)),
	);
	indexText(writer.db, docs);
	for (const [name, terms] of [
		["syracuse-hall", ["王の間", "シラクサ"]],
		["chess-hall", ["チェス大会", "対局場"]],
		["london-lecture-hall", ["ロンドンの講堂", "階段席の講堂"]],
	] as const) {
		for (const term of terms) {
			const req = { base: 0, question: term + "を見せて" };
			let calls = 0;
			const packet = await negotiate(
				encodeInquiry(req),
				async (_, input) => {
					const { candidates } = JSON.parse(input.split("\n")[1]!);
					if (!calls++)
						return JSON.stringify({
							scope: "template",
							find: [term],
							scene: { range: [0, term.length] },
							destination: { topic: "free", start: "initial" },
							intent: { mode: "observe", effects: [] },
						});
					return JSON.stringify({
						proposal: {
							kind: "compose",
							version: 1,
							template: candidates[0].choice,
							args: {},
						},
					});
				},
				async (terms, _, scope) => {
					expect(scope).toBe("template");
					const hits = textSearch(writer.db, terms[0]!, 12);
					expect(hits.map((h) => h.name)).toEqual(["scenes/" + name]);
					return {
						mode: "text",
						notes: new Map(),
						templates: new Map(
							hits.map((h) => [
								templateNames.get(h.name)!,
								docs.find((d) => d.name === h.name)!.about,
							]),
						),
					};
				},
			);
			const result = resolvePacket(packet, req);
			expect("doc" in result && result.doc.scene.template).toBe(name + "@1");
		}
	}
});
