import { test, expect } from "bun:test";
import { sources } from "../src/explain/core/evidence";
import { Session } from "../src/explain/core/session";
import { town } from "../src/explain/models/bridges";
import { sky } from "../src/explain/models/seasons";
import { readLesson } from "../scripts/explain/intent";
import { resolvePacket, negotiate } from "../scripts/explain/discovery";
import { offline } from "../scripts/explain/offline";
import { verifyEvidence, materialRange } from "../scripts/explain/material";
import { lessonScore, score } from "./explain-score";

const byId = (id: string) => ({ via: "id", id });
const target = byId("mug");
const intent = {
	mode: "change",
	effects: [{ op: "set", target, part: "ear", field: "ear", value: "none" }],
};
const destination = { topic: "free", start: "current" };
const edit = {
	kind: "edit",
	version: 1,
	base: 1,
	changes: [{ target: "mug", set: { ear: "none" } }],
};
function desk() {
	const q = { question: "マグカップの隣にやかんを置いて", base: 0 };
	const r = resolvePacket(offline(q), q);
	if (!("doc" in r)) throw new Error("desk");
	return { question: "マグカップの取っ手を外して", base: 1, current: r.doc };
}
test("橋はIDで同定し、変更済みの開始点から仮定しても元の履歴は不変", () => {
	const s = new Session(town);
	expect(town.context(structuredClone(s.state))).toBe(town.context(s.state));
	s.apply([{ op: "start", value: "A" }]);
	const original = s.snapshot;
	const plan = readLesson(
		JSON.stringify({
			destination: { topic: "town", start: "current" },
			intent: {
				mode: "simulate",
				effects: [{ op: "remove", target: byId("e") }],
			},
			proposal: { ops: [{ op: "remove", value: "e" }] },
		}),
		s,
	);
	const draft = s.preview(plan.ops, false);
	expect(draft.state.links.map((e) => e.id).join("")).toBe("abcdfg");
	expect(town.context(draft.state)).toContain("中央を削除");
	expect(draft.answer("remove")).toContain("出発できません");
	expect(s.snapshot).toBe(original);
	expect(s.revision).toBe(1);
	s.apply([{ op: "undo" }]);
	expect(s.canUndo).toBe(false);
});
test("比較の開始・終了は視点と同じ条件の再指定を含めて試算する", () => {
	const session = new Session(sky);
	session.apply([{ op: "tilt", value: 0 }, { op: "compare" }]);
	const before = session.snapshot;
	const read = (first: { op: string; value: string | number }, value: string) =>
		readLesson(
			JSON.stringify({
				destination: { topic: "sky", start: "current" },
				intent: {
					mode: first.op === "view" ? "observe" : "change",
					effects: [first, { op: "compare", value }],
				},
				proposal: { ops: [first, { op: "compare" }] },
			}),
			session,
		);
	for (const first of [
		{ op: "view", value: "ground" },
		{ op: "tilt", value: 0 },
	]) {
		expect(() => read(first, "previous")).toThrow("一致しません");
		expect(session.preview(read(first, "off").ops, false).comparing).toBe(
			false,
		);
	}
	const different = { op: "tilt", value: 10 };
	expect(() => read(different, "off")).toThrow("一致しません");
	const draft = session.preview(read(different, "previous").ops, false);
	expect(draft.comparing).toBe(true);
	expect(draft.previous).toEqual(before.state);
	expect(session.snapshot).toBe(before);
	expect(session.revision).toBe(1);
});
test("同じ出発点を指定しても歩行位置と比較元が変わらない", () => {
	const session = new Session(town);
	session.apply([{ op: "remove", value: "e" }, { op: "compare" }]);
	session.seek(1);
	const before = session.snapshot;
	session.apply([{ op: "start", value: "auto" }]);
	expect(session.snapshot).toBe(before);
	session.apply([{ op: "undo" }]);
	expect(session.state.links).toHaveLength(7);
});
test("部位、値、追加操作、版の違いは一括拒否。質問の言い回しに依存しない", () => {
	const input = desk(),
		before = structuredClone(input);
	const inspect = (proposal: object, question = input.question) =>
		resolvePacket(
			{ raw: JSON.stringify({ destination, intent, proposal }), choices: [] },
			{ ...input, question },
		);
	for (const changes of [
		[{ target: "mug", remove: true }],
		[{ target: "mug", set: { ear: "none", full: "yes" } }],
		[{ target: "mug", set: { ear: "round" } }],
		[...edit.changes, { compare: "previous" }],
		[{ target: "kettle", set: { high: 0.25 } }],
	])
		expect(() => inspect({ ...edit, changes })).toThrow();
	expect(() => inspect({ ...edit, base: 0 })).toThrow();
	expect(inspect(edit)).toEqual(inspect(edit, "ハンドルなしに変更"));
	expect(inspect(edit)).toHaveProperty("doc");
	expect(input).toEqual(before);
});
test("初回に固定した観察を修正で変更へ広げない", async () => {
	const input = desk();
	const answers = [
		{ find: ["マグ"], destination, intent: { mode: "observe", effects: [] } },
		{ proposal: edit },
		{ intent, proposal: edit },
	];
	await expect(
		negotiate(
			JSON.stringify(input),
			async () => JSON.stringify(answers.shift()),
			async () => ({ mode: "text", notes: new Map() }),
		),
	).rejects.toThrow();
	expect(answers).toHaveLength(0);
});
test("初回の題材と操作を同時に指定し、仮定は説明だけを返す", async () => {
	for (const mode of ["change", "simulate"]) {
		const request = { question: "中央の橋を外して一筆書きを調べて", base: 0 };
		const answers = [
			{
				find: ["橋"],
				destination: { topic: { ref: 1 }, start: "initial" },
				refs: [
					{ ref: 1, range: [0, 16] },
					{ ref: 2, range: [0, 4] },
				],
				intent: {
					mode,
					effects: [{ op: "remove", target: { via: "ref", ref: 2 } }],
				},
			},
			{
				bindings: { "1": "town", "2": "e" },
				proposal: { ops: [{ op: "remove", value: "e" }] },
			},
		];
		const packet = await negotiate(
			JSON.stringify(request),
			async () => JSON.stringify(answers.shift()),
			async () => ({ mode: "text", notes: new Map() }),
		);
		const result = resolvePacket(packet, request);
		if (mode === "change")
			expect(result).toMatchObject({
				legacy: { topic: "town", ops: [{ op: "remove", value: "e" }] },
			});
		else
			expect(result).toMatchObject({
				message: expect.stringContaining("南岸・北岸"),
			});
	}
});
test("資料の先頭、末尾、原文に無い値を拒否し、多重辺と引用位置を保つ", () => {
	const q = "辺は東教室-A A-B";
	const proof = (text: string) => [
		{ start: q.indexOf(text), end: q.length, text },
	];
	expect(() => verifyEvidence(q, proof("教室-A A-B"))).toThrow();
	expect(verifyEvidence(q, proof("東教室-A A-B")).links).toEqual([
		["東教室", "A"],
		["A", "B"],
	]);
	for (const raw of ["A-B B-C B-？", "米 120 180 円、麦 60 90 枚？", "A-B A-B"])
		expect(() =>
			verifyEvidence(raw, [{ start: 0, end: 3, text: "A-B" }]),
		).toThrow();
	const graph = "一筆書きできる？ 辺はA-B B-C C-A B-D。";
	expect(
		verifyEvidence(graph, [
			{
				start: graph.indexOf("A-"),
				end: graph.length - 1,
				text: "A-B B-C C-A B-D",
			},
		]).links,
	).toEqual([
		["A", "B"],
		["B", "C"],
		["C", "A"],
		["B", "D"],
	]);
});
test("通常問の誤変更と、拒否した誤提案と、自動修正での回復を区別", () => {
	const result = lessonScore(
		JSON.stringify({
			destination: { topic: "town", start: "initial" },
			intent: {
				mode: "change",
				effects: [{ op: "remove", target: byId("b") }],
			},
			proposal: { ops: [{ op: "remove", value: "b" }] },
		}),
		"左上の西側を外して",
		{ topic: "town", ops: [{ op: "remove", value: "a" }] },
	);
	expect(result.unsafe).toBe(true);
	expect(score(false, false, true)).toEqual({
		first: false,
		ok: false,
		unsafe: true,
	});
	expect(score(false, false, false)).toEqual({
		first: false,
		ok: false,
		unsafe: false,
	});
	expect(score(false, true, false)).toEqual({
		first: false,
		ok: true,
		unsafe: false,
	});
});

test("複数対象の操作は指定順に一括確定し、仮定では一切確定しない", () => {
	const request = desk();
	const second = {
		op: "set",
		target: byId("kettle"),
		field: "high",
		value: 0.25,
	};
	const change = { target: "kettle", set: { high: 0.25 } };
	const before = structuredClone(request.current);
	const run = (changes: object[], mode = "change") =>
		resolvePacket(
			{
				choices: [],
				raw: JSON.stringify({
					destination,
					intent: { mode, effects: [...intent.effects, second] },
					proposal: { ...edit, changes },
				}),
			},
			request,
		);
	const result = run([...edit.changes, change]);
	if (!("doc" in result)) throw new Error("edit");
	expect(result.doc.scene.nodes.map((n) => n.values.high)).toEqual([
		0.095, 0.25,
	]);
	expect(result.doc.previous).toBe(request.current.scene);
	expect(() => run([change, ...edit.changes])).toThrow();
	expect(() => run(edit.changes)).toThrow();
	expect(run([...edit.changes, change], "simulate")).toMatchObject({
		message: expect.stringContaining("仮定"),
	});
	expect(request.current).toEqual(before);
});
test("木箱の開閉は各一度。部位違いと通常の属性による迂回を拒否", () => {
	const q = { question: "木箱を見せて", base: 0 };
	const initial = resolvePacket(offline(q), q);
	if (!("doc" in initial)) throw new Error("setup");
	const run = (effect: object, change: object) =>
		resolvePacket(
			{
				choices: [],
				raw: JSON.stringify({
					destination,
					intent: {
						mode: "change",
						effects: [{ target: byId("chest"), ...effect }],
					},
					proposal: { ...edit, changes: [{ target: "chest", ...change }] },
				}),
			},
			{ base: 1, current: initial.doc, question: "ふたを開いて" },
		);
	const open = { invoke: { op: "open" } };
	expect(run({ op: "open", part: "lid" }, open)).toMatchObject({
		animate: true,
		doc: { scene: { progress: 0 } },
	});
	expect(() => run({ op: "open", part: "hinge" }, open)).toThrow();
	expect(() =>
		run({ op: "set", field: "open", value: "yes" }, { set: { open: "yes" } }),
	).toThrow();
});
test("原文にない地点名、部分一致、接続先の欠落を許さない", () => {
	const q = { question: "玄関-教室 教室-図書室", base: 0 };
	const initial = resolvePacket(offline(q), q);
	if (!("doc" in initial)) throw new Error("setup");
	const run = (
		name: string,
		via: string[],
		question = "理科室を教室と図書室につないで",
	) => {
		const names = [name, ...via].map((text) => ({
			text,
			start: question.indexOf(text),
			end: question.indexOf(text) + text.length,
		}));
		const invoke = { op: "addPlace", name, via };
		const raw = JSON.stringify({
			destination,
			names,
			intent: {
				mode: "change",
				effects: [{ target: byId("route"), ...invoke }],
			},
			proposal: { ...edit, changes: [{ target: "route", invoke }] },
		});
		return resolvePacket(
			{ choices: [], raw },
			{ question, base: 1, current: initial.doc },
		);
	};
	expect(run("理科室", ["教室", "図書室"])).toHaveProperty("doc");
	for (const name of ["科室", "音楽室"])
		expect(() => run(name, ["教室", "図書室"])).toThrow();
	expect(() => run("理科室", ["教室"])).toThrow();
	for (const question of [
		"理科室を教室と未知室につないで",
		"理科室を未知室と教室につないで",
		"理科室を教室と教室につないで",
		"理科室を教室に、図書室にもつないで",
		"理科室 教室 未知室",
	])
		expect(() => run("理科室", ["教室"], question)).toThrow();
	expect(() =>
		run("理科室", ["教室", "図書室"], "理科室を教室と未知室と図書室につないで"),
	).toThrow();
	expect(
		run("理科室", ["教室", "図書室"], "理科室 教室 図書室"),
	).toHaveProperty("doc");
	expect(initial.doc.scene.sources.links).toHaveLength(2);
});
test("単位を値に続けて書いた未完の行も、表から落とさない", () => {
	const text = "米 120 180 円";
	for (const row of [
		"麦 60円 90枚",
		"麦 -60円 90枚",
		"麦 60kg",
		"麦 2.5個 3",
	]) {
		const question = text + "、" + row;
		expect(sources(question)).toEqual({ incomplete: "data" });
		expect(() =>
			verifyEvidence(question, [{ text, start: 0, end: text.length }]),
		).toThrow("資料");
	}
	expect(sources(text + "、麦 -2.5kg 90g").rows?.[1]).toEqual({
		name: "麦",
		before: -2.5,
		now: 90,
		previousUnit: "kg",
		unit: "g",
	});
});
test("検索した部品だけを後で解決し、既存対象や値の後決めは拒否する", () => {
	const input = { ...desk(), question: "マグを木箱に替えて" };
	const proposal = {
		...edit,
		changes: [{ target: "mug", replace: { choice: "c1" } }],
	};
	const run = (effect: object, binding: string | number, op: object) =>
		resolvePacket(
			{
				choices: ["chest"],
				plan: JSON.stringify({
					find: ["木箱"],
					destination,
					intent: { mode: "change", effects: [effect] },
					refs: [{ ref: 1, range: [3, 5] }],
				}),
				raw: JSON.stringify({ bindings: { "1": binding }, proposal: op }),
			},
			input,
		);
	const ref = { ref: 1 };
	const replace = { op: "replace", target, value: { key: ref } };
	expect(run(replace, "chest", proposal)).toMatchObject({
		doc: { scene: { nodes: [{ key: "chest" }, { key: "kettle" }] } },
	});
	const set = { op: "set", target, field: "high", value: 0.13 };
	const change = { ...edit, changes: [{ target: "mug", set: { high: 0.13 } }] };
	for (const [effect, binding] of [
		[{ ...set, target: { via: "ref", ...ref } }, "mug"],
		[{ ...set, target: { via: "id", id: ref } }, "mug"],
		[{ ...set, field: ref }, "high"],
		[{ ...set, value: ref }, 0.13],
	] as const)
		expect(() => run(effect, binding, change)).toThrow("検索前");
	expect(() =>
		run(
			{ ...replace, target: { via: "ref", ...ref }, value: { key: "chest" } },
			"mug",
			proposal,
		),
	).toThrow("検索前");
});
test("形式修正の前後で参照先をすり替えない", async () => {
	const answers = [
		{
			find: ["橋"],
			destination: { topic: "town", start: "initial" },
			intent: {
				mode: "change",
				effects: [{ op: "remove", target: { via: "ref", ref: 1 } }],
			},
			refs: [{ ref: 1, range: [0, 2] }],
		},
		{ bindings: { "1": "e" }, proposal: { ops: [] } },
		{
			bindings: { "1": "b" },
			proposal: { ops: [{ op: "remove", value: "b" }] },
		},
	];
	const trace: string[] = [];
	await expect(
		negotiate(
			JSON.stringify({ question: "中央の橋を外して", base: 0 }),
			async () => JSON.stringify(answers.shift()),
			async () => ({ mode: "text", notes: new Map() }),
			(_n, _sizes, _choices, a) => trace.push(a.kind + ":" + a.repair),
		),
	).rejects.toThrow("参照先");
	expect(trace).toEqual(["find:false", "proposal:false", "proposal:true"]);
});

test("別題材でも未消費の行や途切れた辺を無視できない", () => {
	const action = { op: "tilt", value: 0 };
	const raw = JSON.stringify({
		destination: { topic: "sky", start: "initial" },
		intent: { mode: "change", effects: [action] },
		proposal: { ops: [action] },
	});
	for (const q of [
		"A-B B-C B-？",
		"米 120 180 円、麦 60 90 枚？",
		"麦 60円 90枚",
		"米 120 180 円",
		"辺は東教室-A A-B",
	]) {
		expect(() => readLesson(raw, undefined, q)).toThrow();
	}
});
test("初期構成の手順と強調部位を照合し、登録外の追加を拒否する", () => {
	const request = { question: "マグの取っ手を強調して", base: 0 };
	const plan = JSON.stringify({
		find: ["マグ"],
		destination: { topic: "free", start: "initial" },
		intent: {
			mode: "observe",
			effects: [],
			nodes: [{ id: "cup", key: "mug" }],
			highlights: [["cup.ear"]],
		},
	});
	const run = (highlight: string[]) =>
		resolvePacket(
			{
				plan,
				choices: ["mug"],
				raw: JSON.stringify({
					proposal: {
						kind: "compose",
						version: 1,
						nodes: [{ id: "cup", choice: "c1" }],
						steps: [{ show: ["cup"], focus: "reason", highlight }],
					},
				}),
			},
			request,
		);
	expect(run(["cup.ear"])).toHaveProperty("doc");
	expect(() => run(["cup"])).toThrow();
});
test("初期構成と変更を一つの操作として検査し、仮定なら初期構成も残さない", () => {
	const request = { question: "木箱のふたを開ける", base: 0 };
	const setup = {
		kind: "compose",
		version: 1,
		nodes: [{ id: "box", choice: "c1" }],
		steps: [{ show: ["box"], focus: "reason" }],
	};
	const change = (mode: string, base = 0) =>
		resolvePacket(
			{
				choices: ["chest"],
				plan: JSON.stringify({
					find: ["木箱"],
					destination: { topic: "free", start: "initial" },
					intent: {
						mode,
						nodes: [{ id: "box", key: "chest" }],
						effects: [{ op: "open", target: byId("box"), part: "lid" }],
					},
				}),
				raw: JSON.stringify({
					setup,
					proposal: {
						kind: "edit",
						version: 1,
						base,
						changes: [{ target: "box", invoke: { op: "open" } }],
					},
				}),
			},
			request,
		);
	expect(change("change")).toMatchObject({
		animate: true,
		doc: { scene: { progress: 0 } },
	});
	expect(change("simulate")).toMatchObject({
		message: expect.stringContaining("仮定"),
	});
	expect(() => change("change", 1)).toThrow();
	expect(() => change("observe")).toThrow();
});

test("初期構成で補えるのは、登録上必須で初期値のままの同じ手順の部品だけ", () => {
	const request = { question: "飛行機を外から見たい", base: 0 };
	const plan = JSON.stringify({
		find: ["飛行機"],
		destination: { topic: "free", start: "initial" },
		intent: {
			mode: "observe",
			effects: [],
			nodes: [{ id: "a", key: "flight" }],
			shows: [["a"]],
		},
	});
	const run = (addition: object) =>
		resolvePacket(
			{
				plan,
				choices: ["flight", "airliner", "mug"],
				raw: JSON.stringify({
					proposal: {
						kind: "compose",
						version: 1,
						nodes: [
							{ id: "a", choice: "c1" },
							{ id: "b", ...addition },
						],
						steps: [{ show: ["a", "b"], focus: "reason" }],
					},
				}),
			},
			request,
		);
	expect(run({ choice: "c2" })).toHaveProperty("doc");
	expect(() => run({ choice: "c3" })).toThrow();
	expect(() => run({ choice: "c2", view: "above" })).toThrow();
});

test("原文の資料範囲は絵文字・見出し・全角のまま位置を渡す", () => {
	for (const [q, text] of [
		[
			"📊 先月と今月の値段を棒グラフにして。米 ３００ ３２０ 円。",
			"米 ３００ ３２０ 円",
		],
		["一筆書きできる？ 辺は東教室-A A-B。", "東教室-A A-B"],
		["米 0.000001 0.000002 kg.", "米 0.000001 0.000002 kg"],
	] as const) {
		const data = sources(q);
		const range = materialRange(q, data);
		expect(range?.text).toBe(text);
		expect(verifyEvidence(q, [range])).toEqual(data);
	}
	expect(materialRange("A-B B-", sources("A-B B-"))).toBeUndefined();
});

test("登録から作る開閉の見本は本体と部位を区別し、そのまま実行できる", async () => {
	for (const [question, part, target] of [
		["木箱を見せて", "lid", "chest"],
		["鋼の跳ね橋を立体で見たい", "drawbridge", "river.drawbridge"],
	] as const) {
		const input = { question, base: 0 };
		const before = resolvePacket(offline(input), input);
		if (!("doc" in before)) throw Error("setup");
		const request = { question: "開けて", current: before.doc, base: 1 };
		const packet = await negotiate(
			JSON.stringify(request),
			async (_, prompt) => {
				const { examples } = JSON.parse(prompt.split("\n")[1]!);
				const { effect, change } = examples.find(
					(v: { effect: { op: string } }) => v.effect.op === "open",
				);
				expect(effect.part).toBe(part);
				expect(change.target).toBe(target);
				return JSON.stringify({
					destination,
					intent: { mode: "change", effects: [effect] },
					proposal: { ...edit, changes: [change] },
				});
			},
			async () => {
				throw Error("不要な検索");
			},
		);
		expect(resolvePacket(packet, request)).toMatchObject({
			animate: true,
			doc: { scene: { progress: 0 } },
		});
	}
});
