import { connection } from "../scripts/explain/material";
import { expect, test } from "bun:test";
import { Box3, Vector3 } from "three";
import { build as lift } from "../scripts/explain/space/lift";
import { free } from "../scripts/explain/space/shapes";
import { keys, spec, type Key } from "../src/explain/core/catalog";
import {
	differences,
	sources,
	rotation,
	trail,
} from "../src/explain/core/evidence";
import {
	Timeline,
	parse,
	propose,
	validateScene,
	visible,
	type DocumentState,
} from "../src/explain/core/scenario";
import { conclusion } from "../src/explain/views/scenario";
import { bundle } from "../scripts/explain/build";
import {
	discover,
	negotiate,
	requestScope,
	resolvePacket,
} from "../scripts/explain/discovery";
import { inventory } from "../scripts/explain/inventory";
import { resources } from "../scripts/explain/space/resources";
import { offline } from "../scripts/explain/offline";
import { lessonRequest } from "../scripts/explain/lesson-request";
import { questions } from "./explain-questions";

test("chat routes complete requests for existing calculations and keeps scene requests in the writer", () => {
	for (const question of [
		"12枚と24枚の歯車の回転比は？",
		"一筆書きできる？ 辺はA-B B-C C-A B-D。",
		"価格の差を棒グラフにして。りんご 100円 120円",
	])
		expect(lessonRequest(question)).toEqual({ topic: "data" });
	expect(lessonRequest("中央の橋を外したら一筆書きできますか？")).toEqual({
		topic: "town",
		ops: [{ op: "remove", value: "e" }],
	});
	expect(lessonRequest("地軸を0度にすると、昼の長さはどうなる？")).toEqual({
		topic: "sky",
		ops: [{ op: "tilt", value: 0 }],
	});
	expect(lessonRequest("999に1を足すとどうなる？")).toEqual({
		topic: "gears",
		ops: [{ op: "number", value: 999 }],
	});
	for (const question of [
		"七つの橋の街で二人が話す場面を作って",
		"地軸が0度の模型の横に先生を立たせて",
		"歯車の横にアルキメデスを立たせて",
		"中央の橋を外さないで一筆書きできる？",
		"太陽系の模型だけを見せて",
	])
		expect(lessonRequest(question)).toBeUndefined();
});
import { gearing } from "../src/algorithms/gear/gearing";
function ask(question: string, current?: DocumentState) {
	const req = { question, base: 1, current };
	const result = resolvePacket(offline(req), req);
	if (!("doc" in result)) throw new Error(question + JSON.stringify(result));
	return result.doc;
}
function edit(
	doc: DocumentState,
	changes: unknown[],
	choices: Key[] = [],
	question = "",
) {
	const scope = {
		base: 7,
		choices,
		sources: {},
		connection: question
			? connection(
					question,
					["理科室", "教室", "図書室"].map((text) => ({
						text,
						start: question.indexOf(text),
						end: question.indexOf(text) + text.length,
					})),
					doc.scene.sources,
				)
			: undefined,
	};
	const result = propose(
		JSON.stringify({ kind: "edit", version: 1, base: 7, changes }),
		scope,
		doc,
	);
	if (!("doc" in result)) throw new Error("edit");
	return result.doc;
}
test("台本の全登録を調べ、実行できる版と未検証を区別する", () => {
	const rows = inventory();
	expect(rows.length).toBeGreaterThan(590);
	expect(rows.filter((x) => x.adapter)).toHaveLength(
		keys.filter((k) => spec(k).source).length,
	);
	expect(new Set(rows.map((x) => x.ref)).size).toBe(rows.length);
	expect(rows.find((x) => x.ref.startsWith("props/mug@"))?.adapter).toBe("mug");
	expect(rows.some((x) => x.reason && !x.adapter)).toBe(true);
});
test("初見120問を重複なく固定、提示する候補の実際の件数・入力長で採点", async () => {
	expect(questions.map((g) => g.length)).toEqual([20, 20, 20, 20, 20, 20]);
	expect(new Set(questions.flat().map((v) => v.question)).size).toBe(120);
	let found = 0;
	for (const [i, { question, expected }] of questions.flat().entries()) {
		const req = JSON.stringify({ question, base: i });
		const choices = discover(question);
		expect(choices.length).toBeLessThanOrEqual(12);
		for (const role of ["calc", "display", "stage", "prop", "lesson"])
			expect(
				choices.filter((k) => spec(k).role === role).length,
			).toBeLessThanOrEqual(role === "calc" || role === "display" ? 3 : 5);
		// Supply only the first-pass offline matches. Live CLI coverage is measured separately.
		const matches = choices.filter((k) => spec(k).source);
		const packet = await negotiate(
			req,
			async (system, prompt) => {
				expect(
					Buffer.byteLength(system) + Buffer.byteLength(prompt),
				).toBeLessThanOrEqual(16384);
				const { candidates } = JSON.parse(prompt.split("\n")[1]!);
				if (JSON.parse(prompt.split("\n")[0]!).mustFind) {
					expect(candidates).toEqual([]);
					const text = question.match(
						/(?:[A-Z玄関教室図書館]+-[A-Z玄関教室図書館]+(?: [A-Z玄関教室図書館]+-[A-Z玄関教室図書館]+)*|[芋米瓜] \d+ \d+ 円)/u,
					)?.[0];
					const evidence = text
						? [
								{
									text,
									start: question.indexOf(text),
									end: question.indexOf(text) + text.length,
								},
							]
						: [];
					return JSON.stringify({
						find: ["対象"],
						destination: { topic: "free", start: "initial" },
						intent: { mode: "observe", effects: [] },
						evidence,
					});
				}
				expect(candidates.map((x: { key: string }) => x.key)).toEqual(
					discover(question, undefined, "対象", matches),
				);
				return JSON.stringify({
					kind: "unsupported",
					version: 1,
					reason: "unavailable",
					capability: "other",
				});
			},
			async () => ({
				mode: "text",
				notes: new Map(matches.map((k) => [k, spec(k).example])),
			}),
		);
		expect(packet.choices.length).toBeLessThanOrEqual(12);
		if (
			i < 60 &&
			expected
				.split(",")
				.every(
					(k) =>
						choices.includes(k as Key) && packet.choices.includes(k as Key),
				)
		)
			found++;
	}
	expect(found).toBeGreaterThanOrEqual(54);
});
test("追加検索は一回、無効な変更の修正は一回まで。候補を引き継がない", async () => {
	const request = { question: "身近な道具", base: 0 };
	const search = async () => ({
		mode: "text" as const,
		notes: new Map<Key, string>([["mug", "カップ"]]),
	});
	let calls = 0;
	const packet = await negotiate(
		JSON.stringify(request),
		async (_, data) => {
			calls++;
			if (calls === 1)
				return JSON.stringify({
					find: "カップ",
					inspect: [],
					destination: { topic: "free", start: "initial" },
					intent: {
						mode: "observe",
						effects: [],
						nodes: [{ id: "cup", key: "mug" }],
					},
				});
			if (calls === 2)
				return '{"proposal":{"kind":"compose","version":1,"nodes":[{"id":"cup","choice":"c12"}],"steps":[{"show":["cup"],"focus":"steps"}]}}';
			expect(data).toContain("correction");
			return '{"proposal":{"kind":"compose","version":1,"nodes":[{"id":"cup","choice":"c1"}],"steps":[{"show":["cup"],"focus":"steps"}]}}';
		},
		search,
	);
	expect(calls).toBe(3);
	expect(packet.choices[0]).toBe("mug");
	expect(resolvePacket(packet, request)).toHaveProperty("doc");
	calls = 0;
	await expect(
		negotiate(
			JSON.stringify(request),
			async () => {
				calls++;
				return "{}";
			},
			search,
		),
	).rejects.toThrow();
	expect(calls).toBe(2);
});
test("入力由来の多重辺と欠損・単位・分母ゼロ", () => {
	const graph = sources(
		"玄関-教室 教室-図書室 図書室-玄関 玄関-別館 別館-校庭 玄関-教室 教室-玄関",
	);
	const a = trail(graph.links!);
	expect(a.valid).toBe(true);
	expect(a.nodes.length).toBe(5);
	expect(new Set(a.order).size).toBe(7);
	expect(
		trail([
			["A", "B"],
			["C", "D"],
		]).connected,
	).toBe(false);
	expect(
		trail([
			["A", "B"],
			["A", "C"],
			["A", "D"],
		]).valid,
	).toBe(false);
	const blank = sources("米 - 20 円、葱 -10 15 円");
	expect(blank.links).toBeUndefined();
	expect(blank.rows?.[0]?.before).toBeNull();
	const data = sources("芋 0 4 円、米 欠損 20 円、麦 2kg 500g、葱 50 40 円");
	const diff = differences(data.rows!);
	expect(diff.map((r) => r.change)).toEqual([4, null, null, -10]);
	expect(diff.map((r) => r.percent)).toEqual([null, null, null, -20]);
	expect(diff.map((r) => r.issue)).toEqual(["", "欠損", "単位不一致", ""]);
	const school = ask("玄関-教室 教室-図書室");
	const added = edit(
		school,
		[
			{
				target: "route",
				invoke: { op: "addPlace", name: "理科室", via: ["教室", "図書室"] },
			},
		],
		[],
		"理科室を教室と図書室につないで",
	);
	expect(added.scene.sources.links).toHaveLength(4);
	expect(school.scene.sources.links).toHaveLength(2);
});
test("回転比・立体との一致、60枚を丸めない、比較を含む履歴の復元", () => {
	for (const others of [10, 24, 36, 48, 60])
		expect(rotation(12, others)).toBe(
			gearing("pair", { teeth: 12, others }).wheels[1]!.ratio,
		);
	const large = ask("歯車は36枚と12枚");
	expect(ask("大きい方を24枚にして", large).scene.nodes[0]?.values.teeth).toBe(
		24,
	);
	expect(ask("1900年の駅を見せて", large).scene.nodes[0]?.key).toBe(
		"station-platform",
	);
	const start = ask("歯車は12枚と24枚"),
		clock = new Timeline();
	clock.commit(start, 0);
	const next = ask("大きい方を36枚にして前と比べて", start);
	clock.commit(next, 1);
	const third = ask("大きい方を48枚にして", next);
	clock.commit(third, 2);
	expect(clock.current?.comparison).toBeUndefined();
	clock.commit(clock.before!, 3, "undo");
	expect(clock.current?.comparison?.nodes[0]?.values.others).toBe(24);
	expect(clock.current?.scene.nodes[0]?.values.others).toBe(36);
	expect(() => clock.commit(start, 2)).toThrow();
	expect(() => edit(next, [{ target: "drive", set: { others: 60 } }])).toThrow(
		"10〜48",
	);
	expect(ask("歯車は12枚と60枚").scene.nodes).toHaveLength(2);
	for (let i = 0; i < 65; i++) clock.commit(third, clock.revision);
	clock.commit(next, clock.revision);
	expect(clock.current?.comparison?.nodes[0]?.values.others).toBe(24);
	const bad = structuredClone(start.scene);
	bad.nodes[0]!.version += "x";
	expect(() => validateScene(bad)).toThrow("当時の記録");
});
test("同じ資料の配置・視点・削除・差し替え。失敗は全操作を破棄", () => {
	const doc = ask("マグカップを見せて"),
		original = structuredClone(doc);
	const changes = [
		{ target: "mug", set: { ear: "none" } },
		{ target: "mug", view: "above" },
		{
			add: {
				id: "pot",
				choice: "c1",
				place: { on: "desk.top", nextTo: "mug", side: "right" },
			},
		},
	];
	const placed = edit(doc, changes, ["kettle"]);
	expect(visible(placed.scene).map((x) => x.key)).toEqual(["mug", "kettle"]);
	expect(() => edit(placed, [{ target: "mug", remove: true }])).toThrow();
	expect(() =>
		edit(placed, [
			{ target: "mug", place: { on: "desk.top", nextTo: "pot", side: "left" } },
		]),
	).toThrow();
	const single = edit(
		placed,
		[
			{ target: "pot", remove: true },
			{ target: "mug", replace: { choice: "c1" } },
		],
		["chest"],
	);
	expect(single.scene.nodes[0]!.key).toBe("chest");
	expect(() =>
		edit(doc, [changes[0], { target: "mug", set: { high: 12 } }]),
	).toThrow();
	expect(doc).toEqual(original);
	expect(() => edit(doc, changes, [])).toThrow();
	expect(() => edit(doc, [...changes, ...changes])).toThrow();
	expect(() =>
		edit(
			doc,
			[{ target: "mug", remove: true }, { add: { id: "mug", choice: "c1" } }],
			["chest"],
		),
	).toThrow("新しい ID");
	expect(doc).toEqual(original);
});
test("既に開いた木箱の視点を変えても、開閉を再演せず比較元を保つ", () => {
	const closed = ask("木箱");
	const open = { target: "chest", invoke: { op: "open" } };
	const current = edit(closed, [open, { compare: "previous" }]);
	current.scene.progress = 0.65;
	const before = structuredClone(current);
	const request = (changes: object[]) =>
		propose(
			JSON.stringify({ kind: "edit", version: 1, base: 2, changes }),
			{ choices: [], base: 2, sources: {} },
			current,
		);
	const view = { target: "chest", view: "above" };
	for (const changes of [
		[open, view],
		[view, open],
	]) {
		const result = request(changes);
		if (!("doc" in result)) throw new Error("view");
		expect(result.animate).toBe(false);
		expect(result.presentation).toBe(true);
		expect(result.doc.scene.progress).toBe(0.65);
		expect(result.doc.scene.nodes[0]!.view).toBe("above");
		expect(result.doc.previous).toBe(closed.scene);
		expect(result.doc.comparison).toBe(closed.scene);
	}
	expect(request([open, { compare: "previous" }])).toHaveProperty("message");
	expect(
		request([open, { target: "chest", set: { wide: 0.7 } }]),
	).toMatchObject({
		animate: false,
		doc: { scene: { progress: 1 } },
	});
	expect(current).toEqual(before);
});
test("両岸の遮断機が下りてから、鋼橋の桁が左右対称に上がる", async () => {
	const { scene } = ask("鋼の跳ね橋を開けて");
	const { body, tick } = await lift(
		visible(scene),
		scene,
		new AbortController().signal,
	);
	try {
		const left = body.getObjectByName("west-leaf")!,
			right = body.getObjectByName("east-leaf")!;
		const gates = body.children.filter((o) => o.name === "barrier");
		expect(gates).toHaveLength(2);
		for (const p of [0, 0.1, 0.25, 0.5, 0.75, 1, 0.5, 0]) {
			tick!(p);
			expect(left.rotation.z).toBeCloseTo(-right.rotation.z, 8);
			if (p <= 0.1) expect(left.rotation.z).toBe(0);
			else expect(left.rotation.z).toBeGreaterThan(0);
			for (const gate of gates) {
				if (p === 0) expect(gate.rotation.x).toBeCloseTo(-Math.PI / 2);
				else if (p === 0.1) expect(gate.rotation.x).toBeLessThan(0);
				else expect(gate.rotation.x).toBeCloseTo(0);
			}
		}
	} finally {
		free(body);
	}
});
test("木橋の吊り材の両端がシークの前後で橋桁と腕の取付位置から離れない", async () => {
	const { scene } = ask("木製の跳ね橋を開けて");
	const { body, tick } = await lift(
		visible(scene),
		scene,
		new AbortController().signal,
	);
	try {
		const leaf = body.getObjectByName("timber-leaf")!,
			beam = body.getObjectByName("balance")!;
		const rods = body.getObjectByName("hangers")!;
		// Locate the centre of the 176 mm eye on the generated hanger, in the closed pose.
		const reach =
			leaf.position.x - (new Box3().setFromObject(rods).min.x + 0.088);
		for (const p of [0, 0.25, 0.5, 0.75, 1, 0.15, 0]) {
			tick!(p);
			body.updateMatrixWorld();
			for (const joint of [leaf, beam]) {
				const pin = new Vector3(-reach, 0, 2.285);
				const eye = pin.clone().add(joint.position);
				expect(
					joint.localToWorld(pin).distanceTo(rods.localToWorld(eye)),
				).toBeLessThan(1e-6);
			}
			if (p === 1) expect(rods.position.y).toBeGreaterThan(9);
			if (!p) expect(rods.position.length()).toBe(0);
		}
	} finally {
		free(body);
	}
});
test("模式図から鋼橋、上からの視点、開閉、木の橋との比較、接続の聞き返し", () => {
	const initial = ask("船が通るとき、なぜ道路を上げるの？");
	expect(conclusion(initial.scene).text).toContain("模式図");
	const steel = ask("鋼の跳ね橋を立体で見たい", initial);
	const up = ask("上から見たい", steel);
	expect(visible(up.scene)[0]?.view).toBe("above");
	const occupied = edit(up, [{ target: "river", set: { occupied: "yes" } }]);
	expect(() => ask("橋を開いて", occupied)).toThrow("通路");
	const raised = ask("橋を開いて", up);
	const pair = ask("木の橋と比べて", raised);
	expect(pair.comparison?.nodes[0]?.key).toBe("bascule-bridge");
	for (const v of [0, 0.5, 1])
		expect(conclusion(pair.scene, v).summary).toContain(v * 100 + "%");
	const req = {
		question: "この川の橋を一度ずつ渡れる？",
		base: 6,
		current: pair,
	};
	expect(resolvePacket(offline(req), req)).toHaveProperty("message");
	expect(() =>
		edit(steel, [{ target: "river", invoke: { op: "open" } }]),
	).toThrow();
});
test("JSONの権限外の入力、重複、古い版、深さとUTF-8サイズを拒否", () => {
	for (const raw of [
		'{"a":1,"\\u0061":2}',
		'{"__proto__":{}}',
		'{"a":[[[[[[1]]]]]]}',
		JSON.stringify({ k: "あ".repeat(1400) }),
	])
		expect(() => parse(raw)).toThrow();
	const doc = ask("木箱"),
		scope = requestScope({ question: "開いて", base: 2, current: doc });
	expect(() =>
		propose(
			'{"kind":"edit","version":1,"base":1,"changes":[{"target":"chest","remove":true}]}',
			scope,
			doc,
		),
	).toThrow();
	expect(() =>
		edit(doc, [{ target: "chest", set: { open: "yes" }, path: "x" }]),
	).toThrow();
});
test("静的依存をたどり、初期表示・個別の形状・共通3Dを分けて計測", async () => {
	const out = (await bundle(true)).metafile!.outputs;
	function closure(file: string) {
		const root = Object.entries(out).find(([, m]) =>
			m.entryPoint?.endsWith(file),
		)![0];
		const all = new Set<string>();
		function visit(k: string) {
			if (all.has(k)) return;
			all.add(k);
			for (const dep of out[k]!.imports)
				if (dep.kind !== "dynamic-import") visit(dep.path);
		}
		visit(root);
		return all;
	}
	const size = (set: Set<string>) =>
		[...set].reduce((n, k) => n + out[k]!.bytes, 0);
	const inputs = (set: Set<string>) =>
		[...set].flatMap((k) => Object.keys(out[k]!.inputs)).join(" ");
	const start = closure("explain/page.ts");
	expect(size(start)).toBeLessThanOrEqual(96 * 1024);
	expect(inputs(start)).not.toMatch(
		/three\/build|src\/(things|stages|algorithms|props)\/|space\//,
	);
	const common = new Set(
		[...closure("space/render.ts")].filter((k) => !start.has(k)),
	);
	expect(
		size(new Set([...common, ...closure("space/models.ts")])),
	).toBeLessThanOrEqual(768 * 1024);
	for (const [file, limit] of Object.entries({
		"things/mug": 48,
		"things/kettle": 48,
		"things/chest": 48,
		"space/desk": 128,
		"space/lift": 1024,
		"space/pair": 128,
		"space/falls": 1024,
		"space/cockpit": 1024,
		"space/station": 1024,
		"space/models": 128,
	})) {
		const set = new Set(
			[...closure(file + ".ts")].filter((k) => !start.has(k) && !common.has(k)),
		);
		expect(size(set)).toBeLessThanOrEqual(limit * 1024);
		expect(inputs(set)).not.toMatch(/props\/modelled\/index|play\/makers/);
		for (const entry of [
			"mug",
			"kettle",
			"chest",
			"station",
			"lift",
			"pair",
			"falls",
			"cockpit",
			"models",
		])
			if (!file.endsWith("/" + entry))
				expect(inputs(set)).not.toContain(
					(["mug", "kettle", "chest"].includes(entry)
						? "src/things/"
						: "scripts/explain/space/") +
						entry +
						".ts",
				);
	}
});
test("強調は一つまたは複数の既知の部位に限定する", () => {
	const scope = { base: 0, choices: ["chest"] as Key[], sources: {} };
	const marked = (highlight: unknown) =>
		propose(
			JSON.stringify({
				kind: "compose",
				version: 1,
				nodes: [
					{ id: "box", choice: "c1", values: { open: "yes" }, view: "wide" },
				],
				steps: [{ show: ["box"], focus: "reason", highlight }],
			}),
			scope,
		);
	expect(marked(["box.hinge"])).toEqual(marked("box.hinge"));
	expect(marked(["box.hinge", "box.lid"])).toHaveProperty("doc");
	for (const invalid of [
		["box.hinge", "box.fake"],
		["box.hinge", "box.hinge"],
		[],
		["unknown.lid"],
		["box.lid", 3],
	])
		expect(() => marked(invalid)).toThrow();
});
test("同じファイルへの同時要求を共有し、最後の待ち手の取消と展開失敗で再取得", async () => {
	const reads: AbortSignal[] = [];
	const use = resources(async (_, signal) => {
		reads.push(signal);
		return Uint8Array.from([3, 2, 1]).buffer;
	});
	const decode = async (bytes: ArrayBuffer) => {
		const view = new Uint8Array(bytes);
		const value = view[0];
		view[0] = 0;
		return value;
	};
	const a = new AbortController(),
		b = new AbortController();
	const one = use("lines", a.signal, decode);
	const two = use("lines", b.signal, decode);
	a.abort();
	const both = await Promise.allSettled([one, two]);
	expect(both[0].status).toBe("rejected");
	expect(both[1]).toEqual({ status: "fulfilled", value: 3 });
	expect(reads).toHaveLength(1);
	expect(reads[0]?.aborted).toBe(false);
	expect(await use("lines", b.signal, decode)).toBe(3);
	expect(reads).toHaveLength(1);
	const canceled = use("town", b.signal, decode);
	b.abort();
	await expect(canceled).rejects.toThrow();
	expect(reads[1]?.aborted).toBe(true);
	const c = new AbortController();
	await expect(
		use("town", c.signal, async () => {
			throw new Error("format");
		}),
	).rejects.toThrow("format");
	expect(await use("town", c.signal, decode)).toBe(3);
	expect(reads).toHaveLength(4);
});
test("カメラの手動調整は条件変更で保ち、登録視点と新しい題材で解除する", () => {
	const doc = ask("マグカップを見せて");
	const camera = { yaw: 0.5, pitch: 0.25, zoom: 1.5, x: 0.2, y: -0.1 };
	const current = { ...doc, camera };
	const previous = structuredClone(current);
	const full = edit(current, [
		{ target: "mug", set: { full: "yes" } },
		{ compare: "previous" },
	]);
	expect(full.camera).toEqual(camera);
	expect(full.comparison?.nodes[0]?.values.full).toBe("no");
	expect(edit(full, [{ target: "mug", view: "above" }]).camera).toBeUndefined();
	expect(ask("旅客機を見せて", full).camera).toBeUndefined();
	expect(() => edit(full, [{ target: "mug", camera }])).toThrow();
	expect(current).toEqual(previous);
});

test("末尾の記号で経路や表の最後の項目を落とさない。読めない項目が残るときは聞き返す", () => {
	for (const end of ["", "。", "、", "，", "?", "？", "!", "！", "."]) {
		const graph = ask("一筆書きできる？ A-B B-C B-D" + end).scene;
		expect(graph.sources.links).toEqual([
			["A", "B"],
			["B", "C"],
			["B", "D"],
		]);
		expect(conclusion(graph).text).toContain("全部を一度ずつ通れません");
		const table = ask(
			"値段の差を表にして。米 120 180 円、麦 60 90 円" + end,
		).scene;
		expect(differences(table.sources.rows!).map((r) => r.change)).toEqual([
			60, 30,
		]);
		expect(conclusion(table).text).toContain("麦　30円");
	}
	const loop = ask(
		"廊下は玄関-教室 教室-図書室 図書室-玄関。全部一回ずつ歩ける？",
	).scene;
	expect(trail(loop.sources.links!)).toMatchObject({
		path: ["玄関", "教室", "図書室", "玄関"],
		odd: [],
	});
	const small = ask("米 0.000001 0.000002 kg.").scene;
	expect(conclusion(small).text).toContain("0.000001kg");
	for (const question of ["A-B B-C B-？", "米 120 180 円、麦 60 90 枚？"]) {
		const req = { question, base: 0 };
		expect(resolvePacket(offline(req), req)).toHaveProperty("message");
		const change = offline({ ...req, question: "木箱を見せて" });
		expect(resolvePacket(change, req)).toHaveProperty("message");
	}
});

test("単体版とAI提案の確定時の両方で、否定の12例を止めて肯定だけ実行する", () => {
	for (const [initial, positive, field, value, ...negative] of [
		[
			"木箱を見せて",
			"ふたを開けて",
			"open",
			"yes",
			"ふたを開けないで",
			"ふたを開けるな",
			"ふたを開ける必要はない",
			"ふたを開けなくていい",
			"ふたを開けてはいけません",
		],
		[
			"マグカップを見せて",
			"取っ手は外して",
			"ear",
			"none",
			"取っ手は外さないで",
			"取っ手を外してはいけません",
			"取っ手は外すな",
			"取っ手は外す必要はない",
			"取っ手は外さなくていい",
		],
		[
			"鋼の跳ね橋を立体で",
			"橋を開けて",
			"open",
			"yes",
			"橋を開けないで",
			"橋を開けるな",
			"橋を開ける必要はない",
			"橋を開けなくていい",
			"橋を開けてはいけません",
		],
	] as const) {
		const current = ask(initial);
		const before = structuredClone(current);
		const edit = offline({ base: 1, current, question: positive });
		expect(visible(ask(positive, current).scene)[0]!.values[field]).toBe(value);
		for (const question of negative) {
			const input = { base: 1, current, question };
			const switchTopic = {
				raw: '{"topic":"town","ops":[{"op":"remove","value":"e"}]}',
				choices: ["town"] as Key[],
			};
			for (const proposal of [
				JSON.parse(edit.raw),
				JSON.parse(switchTopic.raw),
			]) {
				expect(() =>
					resolvePacket(
						{
							choices: switchTopic.choices,
							raw: JSON.stringify({
								destination: { topic: "free", start: "current" },
								intent: { mode: "observe", effects: [] },
								proposal,
							}),
						},
						input,
					),
				).toThrow();
			}
			for (const packet of [offline(input), edit, switchTopic])
				expect(resolvePacket(packet, input)).toMatchObject({
					message: "変更せずに残しました。",
				});
		}
		expect(current).toEqual(before);
	}
});

test("質問から検索語を決めて説明で選ぶ。追加検索は指定した候補を保持し、システム指示は固定", async () => {
	const input = {
		question: "一人分の煎茶を飲む器と、注ぐ道具を並べて",
		base: 0,
	};
	const systems = new Set<string>();
	const queries: string[][] = [];
	const packet = await negotiate(
		JSON.stringify(input),
		async (system, data) => {
			systems.add(system);
			expect(system).not.toMatch(
				/マグ|木箱|airliner|歯車|やかん|橋|sky|mug|kettle/,
			);
			const [state, details] = data.split("\n").map((line) => JSON.parse(line));
			const { candidates } = details;
			if (state.mustFind) {
				expect(candidates).toEqual([]);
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
			}
			const cup = candidates.find((v: { key: string }) => v.key === "mug");
			expect(cup.note).toContain("取っ手がない湯のみ");
			expect(cup.values.ear).toContain("none");
			if (state.canFind)
				return JSON.stringify({ find: "やかん", inspect: [cup.choice] });
			const pot = candidates.find((v: { key: string }) => v.key === "kettle");
			expect(pot.note).toContain("お湯を注ぐ");
			return JSON.stringify({
				proposal: {
					kind: "compose",
					version: 1,
					nodes: [
						{ id: "cup", choice: cup.choice, values: { ear: "none" } },
						{ id: "pot", choice: pot.choice },
					],
					steps: [{ show: ["cup", "pot"], focus: "reason" }],
				},
			});
		},
		async (terms) => {
			queries.push(terms);
			return {
				mode: "hybrid",
				notes: new Map<Key, string>(
					queries.length === 1
						? [["mug", "取っ手がない湯のみ" + "説明".repeat(2000)]]
						: [["kettle", "お湯を注ぐ"]],
				),
			};
		},
	);
	expect(queries).toEqual([["湯呑", "マグカップ"], ["やかん"]]);
	expect(systems.size).toBe(1);
	const result = resolvePacket(packet, input);
	if (!("doc" in result)) throw new Error("compose");
	expect(visible(result.doc.scene).map((n) => n.key)).toEqual([
		"mug",
		"kettle",
	]);
	expect(visible(result.doc.scene)[0]!.values.ear).toBe("none");
});

test("検索前の選択・候補外・任意のCLI引数を受け付けず、検索失敗は選択に進まない", async () => {
	const req = JSON.stringify({ question: "マグカップ", base: 0 });
	const selection =
		'{"kind":"compose","version":1,"nodes":[{"id":"cup","choice":"c1"}],"steps":[{"show":["cup"],"focus":"reason"}]}';
	for (const invalid of [
		selection,
		'{"find":"マグ","from":"a.txt"}',
		'{"find":["1","2","3","4","5"]}',
		'{"find":[""]}',
		'{"find":["温かいお茶を飲む"]}',
		'{"find":["マグカップでお茶を飲むための部品"]}',
		'{"find":["--from"]}',
	]) {
		let calls = 0;
		await expect(
			negotiate(
				req,
				async () => invalid,
				async () => {
					calls++;
					throw new Error("CLI");
				},
			),
		).rejects.toThrow();
		expect(calls).toBe(0);
	}
	let calls = 0;
	await expect(
		negotiate(
			req,
			async () =>
				++calls === 1
					? '{"find":"器","destination":{"topic":"free","start":"initial"},"intent":{"mode":"observe","effects":[]}}'
					: selection,
			async () => ({ mode: "text", notes: new Map() }),
		),
	).rejects.toThrow();
	expect(calls).toBe(3);
	calls = 0;
	await expect(
		negotiate(
			req,
			async () => {
				calls++;
				return '{"find":"マグ","destination":{"topic":"free","start":"initial"},"intent":{"mode":"observe","effects":[]}}';
			},
			async () => {
				throw new Error("索引なし");
			},
		),
	).rejects.toThrow("索引なし");
	expect(calls).toBe(1);
});
