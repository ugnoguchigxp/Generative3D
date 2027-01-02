import { test, expect } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { openWriter } from "../scripts/sqlite";
import { spec, type Key } from "../src/explain/core/catalog";
import {
	comparisonMode,
	findNode,
	propose,
	Timeline,
	validateScene,
	type DocumentState,
	type Scene,
} from "../src/explain/core/scenario";
import {
	expand,
	registered,
	type Template,
} from "../src/explain/core/templates";
import { recipe, restore } from "../src/explain/core/templates/desk";
import {
	negotiate,
	resolvePacket,
	type Inquiry,
	type Search,
} from "../scripts/explain/discovery";
import {
	encodeInquiry,
	decodeInquiry,
} from "../scripts/explain/scene-requests";
import { library } from "../scripts/explain/library";
import { searchNames } from "../scripts/explain/search";
import { build } from "../scripts/explain/space/court";
import { galleryRows } from "../scripts/explain/space/court-room";
import { fixedVisitors } from "../src/explain/core/templates/court";
import { courtSummary, evidence, evidenceAt } from "../src/explain/views/court";
import { duration } from "../src/explain/views/scenario";
import { demonstration, directScene } from "../scripts/explain/direction";
import { recorded } from "../scripts/explain/direction-example";
import { schedule, shotAt, type Staging } from "../src/explain/core/staging";
import { free } from "../scripts/explain/space/shapes";
import { fromNote } from "../scripts/notes/documents";
import { Bone, Box3, Mesh, SkinnedMesh, Vector3 } from "three";
import leads from "../scripts/explain/space/court-cast.json";
import { misasked } from "../scripts/play/asked";

const tea = () => expand("tea-service@1");
const court = () => expand("courtroom@1");
const start = { topic: "free", start: "initial" };
const current = { topic: "free", start: "current" };
const mug = { id: "cup", key: "mug" };
const kettle = {
	id: "pot",
	key: "kettle",
	place: { on: "desk.top", nextTo: "cup", side: "right" },
};
const request = {
	question: "お茶の支度を見せて。マグの右にやかんを置いて",
	base: 0,
};
const plan = {
	scope: "template",
	find: ["お茶の支度"],
	scene: { range: [0, 5] },
	destination: start,
	intent: { mode: "observe", effects: [], nodes: [mug, kettle] },
};
const noSearch: Search = async () => {
	throw new Error("unexpected search");
};
const change = (doc: DocumentState, ...changes: object[]) => {
	const result = propose(
		JSON.stringify({ kind: "edit", version: 1, base: 1, changes }),
		{ base: 1, choices: [], sources: {} },
		doc,
	);
	if (!("doc" in result)) throw new Error(result.message);
	return result.doc;
};
type Candidate = { key: string; choice: string };
function template(choice: string) {
	return {
		roles: { cup: "a", pot: "b" },
		proposal: { kind: "compose", version: 1, template: choice, args: {} },
	};
}
const catalog: Search = async (_, __, scope) => ({
	mode: "hybrid",
	notes:
		scope === "template"
			? new Map()
			: new Map<Key, string>([
					["mug", "カップ"],
					["kettle", "やかん"],
				]),
	templates: new Map<Template, string>([["tea-service@1", "お茶"]]),
});
function docOf(result: ReturnType<typeof resolvePacket>) {
	if (!("doc" in result)) throw Error("scene");
	return result.doc;
}
test("正式な版は検索用の説明と組にし、部品と場面を分離する", async () => {
	expect(registered().sort()).toEqual([
		"athens-palaestra@1",
		"chess-hall@1",
		"courtroom@1",
		"london-lecture-hall@1",
		"strasbourg-motor-workshop@1",
		"syracuse-hall@1",
		"tea-service@1",
		"vienna-maternity-ward@1",
	]);
	for (const id of registered()) {
		const name = "scenes/" + id.split("@")[0];
		const doc = fromNote(
			name,
			await Bun.file("catalog/" + name + ".md").text(),
		);
		expect(doc.about).toContain(id);
		expect(searchNames("template").has(name)).toBeTrue();
		expect(searchNames("part").has(name)).toBeFalse();
	}
	expect(searchNames("template").has("props/mug")).toBeFalse();
	expect(searchNames("part").has("props/mug")).toBeTrue();
	expect(
		expand("tea-service@1", { drink: "coffee" }).nodes[0]!.values.drink,
	).toBe("coffee");
	expect(() => expand("tea-service@1", { drink: "ink" })).toThrow();
	expect(() => expand("courtroom@1", { guests: 3 })).toThrow();
	expect(() => expand("courtroom@1", { url: "x" })).toThrow();
});
test("正式版の選択は1検索。明示した左右や役を変えたり別の回の候補を使えない", async () => {
	const req = { ...request, current: { scene: tea() } };
	const run = async () => {
		let calls = 0;
		const p = await negotiate(
			encodeInquiry(req),
			async (_, input) => {
				const { candidates } = JSON.parse(input.split("\n")[1]!);
				return JSON.stringify(
					++calls === 1 ? plan : template(candidates[0].choice),
				);
			},
			catalog,
		);
		expect(calls).toBe(2);
		expect(p.choices).toEqual([]);
		expect(p.searches?.map((n) => n.scope)).toEqual(["template"]);
		return p;
	};
	const first = await run(),
		p = await run();
	const doc = docOf(resolvePacket(p, req));
	expect(doc.scene).toEqual(tea());
	expect(() => resolvePacket({ ...p, raw: first.raw }, req)).toThrow();
	expect(() =>
		resolvePacket(
			{ ...p, plan: JSON.stringify(plan).replace("right", "left") },
			req,
		),
	).toThrow();
	expect(() =>
		resolvePacket({ ...p, raw: p.raw.replace('"pot":"b"', '"pot":"a"') }, req),
	).toThrow();
	expect(() =>
		resolvePacket(
			{ ...p, raw: p.raw.replace('"args":{}', '"args":{"drink":"coffee"}') },
			req,
		),
	).toThrow();
});
test("一致する場面がなければ一括で部品を検索し、同じ定義を再現する", async () => {
	let calls = 0;
	const phases: string[] = [];
	const packet = await negotiate(
		encodeInquiry(request),
		async (_, data) => {
			const { candidates } = JSON.parse(data.split("\n")[1]!);
			calls++;
			if (calls === 1) return JSON.stringify(plan);
			if (calls === 2)
				return JSON.stringify({
					scope: "part",
					find: ["マグ", "やかん"],
					reason: "incompatible",
				});
			const nodes = [mug, kettle].map(({ key, ...n }) => ({
				...n,
				choice: candidates.find((v: Candidate) => v.key === key).choice,
			}));
			return JSON.stringify({
				proposal: {
					version: 1,
					kind: "compose",
					nodes,
					steps: [{ show: ["cup", "pot"], focus: "reason" }],
				},
			});
		},
		async (...args) => {
			phases.push(args[2]!);
			return args[2] === "template"
				? { mode: "text", notes: new Map() }
				: catalog(...args);
		},
	);
	expect(calls).toBe(3);
	expect(phases).toEqual(["template", "part"]);
	expect(recipe(docOf(resolvePacket(packet, request)).scene)).toEqual(
		recipe(tea()),
	);
	let failed = 0;
	await expect(
		negotiate(
			encodeInquiry(request),
			async () => JSON.stringify(plan),
			async () => {
				failed++;
				throw Error("索引なし");
			},
		),
	).rejects.toThrow("索引なし");
	expect(failed).toBe(1);
});
test("明示のない構成は確認後に部品だけを探す。候補を追加できない", async () => {
	const q = { question: "朝の準備", base: 0 };
	let calls = 0;
	const p = await negotiate(
		encodeInquiry(q),
		async () =>
			JSON.stringify(
				++calls === 1
					? {
							...plan,
							find: ["朝の準備"],
							scene: { range: [0, 4] },
							intent: { mode: "observe", effects: [] },
						}
					: { kind: "suggest", version: 1, parts: ["マグ", "やかん"] },
			),
		catalog,
	);
	const result = resolvePacket(p, q);
	if (!("confirmed" in result) || !Array.isArray(result.confirmed))
		throw Error("missing confirmation");
	const next = {
		question: "マグとやかんを並べて",
		base: 0,
		confirmed: result.confirmed,
	};
	const packet = await negotiate(
		encodeInquiry(next),
		async (_, data) => {
			const { candidates } = JSON.parse(data.split("\n")[1]!);
			const nodes = ["mug", "kettle"].map((key, i) => ({
				id: i ? "b" : "a",
				choice: candidates.find((v: Candidate) => v.key === key).choice,
			}));
			return JSON.stringify({
				bindings: { "1": "mug", "2": "kettle" },
				proposal: {
					kind: "compose",
					version: 1,
					nodes,
					steps: [{ show: ["a", "b"], focus: "reason" }],
				},
			});
		},
		catalog,
	);
	expect(packet.searches?.map((s) => s.scope)).toEqual(["part"]);
	expect(docOf(resolvePacket(packet, next)).scene.nodes).toHaveLength(2);
});
test("現場の説明と複合操作は検索なしの1回。仮定は確定しない", async () => {
	const inquiry: Inquiry = {
		question: "証人を立たせて寄って",
		base: 7,
		current: { scene: court() },
	};
	const original = structuredClone(inquiry);
	const stand = {
		op: "set",
		target: { via: "id", id: "witness" },
		field: "pose",
		value: "standing",
	};
	const pose = { target: "witness", set: { pose: "standing" } };
	const view = {
		op: "view",
		target: { via: "id", id: "room" },
		value: "to-witness",
	};
	const raw = (mode: string, effects: object[], proposal: object) =>
		JSON.stringify({
			destination: current,
			intent: { mode, effects },
			proposal,
		});
	const edit = (...changes: object[]) => ({
		version: 1,
		kind: "edit",
		base: 7,
		changes,
	});
	for (const [text, key] of [
		[
			raw("observe", [], { kind: "explain", target: "room.witnessSeat" }),
			"法壇の正面",
		],
		[
			raw("observe", [], { kind: "explain", target: "room.guardSeat" }),
			"法廷警備員席は傍聴席の後列左側",
		],
		[
			raw("observe", [], { kind: "explain", target: "room.gallery" }),
			"傍聴人が9人",
		],
		[raw("simulate", [stand], edit(pose)), "仮定した場合"],
		[
			raw(
				"change",
				[stand, view],
				edit(pose, { target: "room", view: "to-witness" }),
			),
			"",
		],
	] as const) {
		let calls = 0;
		const packet = await negotiate(
			encodeInquiry(inquiry),
			async (_, input) => {
				calls++;
				const [state, data] = input.split("\n").map((x) => JSON.parse(x));
				expect(state.mustFind).toBeFalse();
				expect(data.candidates).toEqual([]);
				expect(data.operations.set.witness.pose).toBe("standing");
				expect(data.operations.seats.guardSeat).toBe("法廷警備員席");
				expect(data.operations.views).toContain("from-guardSeat");
				expect(data.operations.views).toContain("to-guardSeat");
				expect(data.operations.views).toContain("gallery");
				expect(data.operations.gallery).toEqual({ fixed: 8, total: 9 });
				return text;
			},
			noSearch,
		);
		expect(calls).toBe(1);
		expect(packet.searches).toEqual([]);
		const result = resolvePacket(packet, inquiry);
		if (key)
			expect(result).toMatchObject({ message: expect.stringContaining(key) });
		else {
			const doc = docOf(result);
			expect(findNode(doc.scene, "room").view).toBe("to-witness");
			expect(findNode(doc.scene, "witness").values.pose).toBe("standing");
			expect(doc.previous).toEqual(inquiry.current!.scene);
		}
	}
	expect(inquiry).toEqual(original);
	await expect(
		negotiate(
			encodeInquiry(inquiry),
			async () =>
				raw(
					"change",
					[stand],
					edit(pose, { target: "room", view: "to-witness" }),
				),
			noSearch,
		),
	).rejects.toThrow();
	await expect(
		negotiate(
			encodeInquiry(inquiry),
			async () =>
				raw("change", [stand], edit(pose)).replace('"base":7', '"base":5'),
			noSearch,
		),
	).rejects.toThrow();
});
test("空き枠・配役・手渡し・元に戻す。12対象の比較中も質問400文字が上限に収まる", () => {
	const a = { scene: court() };
	const fill = {
		target: "room",
		invoke: { op: "fill", slot: "guest2", seat: "C" },
	};
	const b = change(a, fill);
	expect(b.scene.nodes).toHaveLength(12);
	const c = change(
		b,
		{ target: "guest2", set: { seat: "B" } },
		{ target: "paper", invoke: { op: "give", to: "defendant" } },
		{ compare: "previous" },
	);
	expect(findNode(c.scene, "guest2").values.seat).toBe("B");
	expect(findNode(c.scene, "paper").values.owner).toBe("defendant");
	for (const invalid of [
		fill,
		{ target: "guest2", set: { seat: "A" } },
		{ target: "guest2", set: { seat: "guardSeat" } },
		{ target: "room", set: { speaker: "guard" } },
		{ target: "witness", set: { seat: "B" } },
		{ target: "judge", remove: true },
		{ target: "paper", set: { owner: "defendant" } },
		{ target: "paper", invoke: { op: "give", to: "counsel" } },
		{ target: "lay", set: { pose: "standing" } },
	])
		expect(() => change(b, invalid)).toThrow();
	const timeline = new Timeline();
	timeline.commit(b, 0);
	timeline.commit(c, 1);
	timeline.commit(timeline.before!, 2, "undo");
	expect(timeline.current).toEqual(b);
	const input = { base: 2, question: "質".repeat(400), current: c };
	const raw = encodeInquiry(input);
	expect(Buffer.byteLength(raw)).toBeLessThanOrEqual(4096);
	expect(decodeInquiry(raw)).toEqual(input);
	expect(() =>
		decodeInquiry(raw.replace("courtroom@1", "courtroom@2")),
	).toThrow();
});
const present = { target: "paper", invoke: { op: "present" } };
test("固定の全景は再生時刻を保ち、AIへの問い合わせにも変更前との比較にも混ざらない", () => {
	const initial = { scene: court() };
	expect(comparisonMode(initial)).toBeUndefined();
	const camera = { zoom: 1, x: 0, y: 0, yaw: 0, pitch: 0 };
	expect(comparisonMode({ ...initial, camera })).toBeUndefined();
	expect(comparisonMode({ ...initial, camera: { ...camera, x: 0.1 } })).toBe(
		"overview",
	);
	const following = change(initial, present);
	following.scene.progress = 0.36;
	expect(comparisonMode(following)).toBe("overview");
	const paired = { ...following, overview: true };
	expect(encodeInquiry({ ...request, current: paired })).toBe(
		encodeInquiry({ ...request, current: following }),
	);
	const above = change(paired, { target: "room", view: "above" });
	expect(above.overview).toBeTrue();
	expect(above.scene).toMatchObject({ motion: ["evidence"], progress: 0.36 });
	const wide = change(above, { target: "room", view: "wide" });
	expect(wide.overview).toBeUndefined();
	expect(comparisonMode(wide)).toBeUndefined();
	const previous = change(paired, { compare: "previous" });
	expect(previous.overview).toBeUndefined();
	expect(comparisonMode(previous)).toBe("previous");
	expect(previous.comparison).toEqual(initial.scene);
});
test("王の間と対局場は品物に寄ると全景と比較できる", () => {
	for (const id of ["syracuse-hall@1", "chess-hall@1"] as const) {
		const hall = { scene: expand(id) };
		expect(comparisonMode(hall)).toBeUndefined();
		const close = change(hall, { target: "item", view: "close" });
		expect(comparisonMode(close)).toBe("overview");
	}
});
test("法廷での証拠提示は検索前に指定した操作だけを実行し、再生中も視点を選べる", async () => {
	const inquiry = {
		question: "法廷で書類を示し証人が動揺する様子を見せて",
		base: 5,
	};
	const effect = { op: "present", target: { via: "id", id: "paper" } };
	let count = 0;
	const packet = await negotiate(
		encodeInquiry(inquiry),
		async (_, input) => {
			const { candidates, guide } = JSON.parse(input.split("\n")[1]!);
			if (++count === 1) {
				expect(guide).toContain("present");
				return JSON.stringify({
					...plan,
					find: ["法廷"],
					scene: { range: [0, 2] },
					intent: { mode: "change", effects: [effect] },
				});
			}
			expect(candidates[0].operations.invoke.paper).toContainEqual(
				present.invoke,
			);
			return JSON.stringify({
				setup: { kind: "compose", version: 1, template: candidates[0].choice },
				proposal: { kind: "edit", version: 1, base: 0, changes: [present] },
			});
		},
		async () => ({
			mode: "hybrid",
			notes: new Map(),
			templates: new Map([["courtroom@1", "法廷"]]),
		}),
	);
	expect(count).toBe(2);
	const result = resolvePacket(packet, inquiry);
	expect(result).toMatchObject({ animate: true });
	const doc = docOf(result);
	expect(doc.scene).toMatchObject({ motion: ["evidence"], progress: 0 });
	expect(doc.scene.nodes[0]!.view).toBe("follow");
	expect(duration(doc.scene)).toBe(7);
	doc.scene.progress = 0.4;
	const wide = change(doc, { target: "room", view: "wide" });
	expect(wide.scene.motion).toEqual(["evidence"]);
	expect(wide.scene.progress).toBe(0.4);
	const give = { target: "paper", invoke: { op: "give", to: "defendant" } };
	const handed = change(doc, give);
	expect(handed.scene.motion).toEqual(["give"]);
	expect(handed.scene.nodes[0]!.view).toBe("wide");
	expect(() => change(handed, present)).toThrow();
	expect(() => change({ scene: court() }, present, give)).toThrow();
	expect(() =>
		change({ scene: court() }, { target: "room", view: "follow" }),
	).toThrow();
	expect(() =>
		change(
			{ scene: court() },
			{ target: "paper", invoke: { op: "present", delay: 0 } },
		),
	).toThrow();
	expect(() =>
		validateScene({ ...doc.scene, motion: ["evidence", "give"] }),
	).toThrow();
});
test("演出案は事前に宣言した操作と一致し、舞台と撮影の変更は演技時刻を変えない", async () => {
	const input = {
		base: 0,
		question: "法廷で証拠を示す。1秒後に証人がのけぞる。全員が驚く",
	};
	const intent = {
		mode: "change",
		effects: [{ op: "perform", parts: ["events", "shots"], react: "all" }],
	};
	const packet = await negotiate(
		encodeInquiry(input),
		async (_, data) => {
			const { candidates } = JSON.parse(data.split("\n")[1]!);
			if (!candidates.length)
				return JSON.stringify({
					scope: "template",
					find: ["法廷"],
					scene: { range: [0, 2] },
					destination: start,
					intent,
				});
			return JSON.stringify({
				setup: { kind: "compose", version: 1, template: candidates[0].choice },
				proposal: { kind: "perform", version: 1, base: 0, ...recorded },
			});
		},
		async () => ({
			mode: "hybrid",
			notes: new Map(),
			templates: new Map([["courtroom@1", "法廷"]]),
		}),
	);
	const doc = docOf(resolvePacket(packet, input));
	const take = doc.scene.staging!;
	const first = schedule(take);
	expect(first.frames).toBe(190);
	expect(first.cuts).toEqual([0, 51, 81, 131]);
	expect(courtSummary(doc.scene).text).toContain("被告人が驚く");
	expect(first.times[3]! - first.times[1]!).toBe(24);
	expect(shotAt(take, 0).shot[0]).toBe("counsel");
	expect(shotAt(take, 55 / first.frames).shot[0]).toBe("witness");
	for (const i of [6, 7, 8]) {
		const partial = JSON.parse(packet.raw);
		const [who] = partial.proposal.events[i];
		partial.proposal.events[i] = ["witness", "look", 3, 8, "judge"];
		expect(() =>
			resolvePacket({ ...packet, raw: JSON.stringify(partial) }, input),
		).toThrow("反応が不足しています。対象 " + who);
	}
	const res = JSON.parse(packet.raw);
	res.proposal.stage = "frontier";
	expect(() =>
		resolvePacket({ ...packet, raw: JSON.stringify(res) }, input),
	).toThrow();
	doc.scene.progress = 0.42;
	const follow = {
		base: 3,
		question: "芝居を変えずにカメラを証人に固定して",
		current: doc,
	};
	const raw = JSON.stringify({
		destination: current,
		intent: { mode: "change", effects: [{ op: "perform", parts: ["shots"] }] },
		proposal: {
			kind: "perform",
			version: 1,
			base: 3,
			shots: [["witness", "close", 0, 0]],
		},
	});
	const reply = resolvePacket({ raw, route: "current", choices: [] }, follow);
	expect("reply" in reply && reply.reply).toBe(
		"証人の顔を映すワンカットにしました。",
	);
	const close = docOf(reply);
	expect(schedule(close.scene.staging!).times).toEqual(first.times);
	expect(duration(close.scene)).toBe(duration(doc.scene));
	expect(close.scene.progress).toBe(0.42);
	expect(() =>
		resolvePacket(
			{ raw, route: "current", choices: [] },
			{ ...follow, base: 4 },
		),
	).toThrow();
	const west = directScene(close, { stage: "frontier" }).doc;
	const swapped = directScene(west, {
		cast: { counsel: "defendant", defendant: "counsel" },
	}).doc;
	const inquiry = {
		base: 5,
		question: "質".repeat(400),
		current: { ...swapped, comparison: doc.scene },
	};
	const wire = encodeInquiry(inquiry);
	expect(Buffer.byteLength(wire)).toBeLessThanOrEqual(4096);
	expect(decodeInquiry(wire).current?.scene.staging).toEqual(
		swapped.scene.staging,
	);
	expect(swapped.scene.staging?.events).toEqual(take.events);
	expect(doc.scene.staging?.stage).toBe("court");
});
test("未登録の役、重複配役、動作の競合、未来の参照、過大な尺と未申告の欄を拒む", () => {
	const doc = directScene({ scene: court() }, demonstration).doc;
	const saved = structuredClone(doc);
	for (const patch of [
		{ cast: { counsel: "defendant" } },
		{ cast: { counsel: "unknown" } },
		{ stage: "unknown" },
		{ events: [["witness", "show", 0, 27]] },
		{ events: [["counsel", "show", 0, 26]] },
		{
			events: [
				["counsel", "show", 0, 27],
				["counsel", "cover", 1, 4],
			],
		},
		{ events: [["witness", "back", 2, 24]] },
		{ events: [["extras", "shake", 0, 0]] },
		{ events: [["witness", "look", 0, 3, "witness"]] },
		{ events: [["judge", "back", 0, 480]] },
		{
			shots: [
				["room", "wide", 0, 0],
				["judge", "push", 1, -21],
			],
		},
		{ shots: [["unknown", "close", 0, 0]] },
		{ shots: [], script: "anything" },
		{
			events: Array.from({ length: 13 }, (_, i) => [
				"judge",
				"surprised",
				0,
				i * 10,
			]),
		},
	])
		expect(() => directScene(doc, patch as Partial<Staging>)).toThrow();
	expect(doc).toEqual(saved);
});
// jsdom doesn't paint. Use the actual body data, clothing, skeleton and poses.
async function drawCourt(s: Scene) {
	const data = document.createElement("script");
	data.type = "application/octet-stream";
	data.id = "court-people";
	data.textContent = Bun.gzipSync(
		await Bun.file("src/people/assets/people.bin").bytes(),
	).toBase64();
	document.body.append(data);
	const original = HTMLCanvasElement.prototype.getContext;
	HTMLCanvasElement.prototype.getContext = (() =>
		new Proxy({}, { get: () => () => ({}), set: () => true })) as never;
	try {
		return await build(s.nodes, s, new AbortController().signal);
	} finally {
		HTMLCanvasElement.prototype.getContext = original;
		data.remove();
	}
}
test("演出を変えた法廷で実際の紙と骨格を巻き戻し、同じ芝居の別カットと照合する", async () => {
	const doc = directScene({ scene: court() }, demonstration).doc;
	const other = directScene(doc, { shots: [["judge", "close", 0, 0]] }).doc;
	const sample = async (s: Scene) => {
		const world = await drawCourt(s);
		try {
			const frame = (f: number) => {
				const p = f / schedule(s.staging!).frames;
				world.tick!(p);
				const head = (id: string) =>
					world.body
						.getObjectByName("court-" + id)!
						.getObjectByName("left_eye")!
						.getWorldPosition(new Vector3());
				return {
					pose: [
						head("witness"),
						head("counsel"),
						head("prosecutor"),
						head("judge"),
					],
					paper: world.body.getObjectByName("court-paper")!.matrix.clone(),
					camera: world.shot!("follow"),
				};
			};
			const a = frame(76);
			const opening = frame(0),
				shown = frame(41),
				still = frame(64);
			expect(
				shown.paper.elements[13] - opening.paper.elements[13],
			).toBeGreaterThan(0.1);
			expect(a.pose[0]!.z - still.pose[0]!.z).toBeGreaterThan(0.06);
			expect(frame(76)).toEqual(a);
			return a;
		} finally {
			free(world.body);
		}
	};
	const first = await sample(doc.scene);
	const second = await sample(other.scene);
	expect(second.pose).toEqual(first.pose);
	expect(second.paper).toEqual(first.paper);
	expect(second.camera).not.toEqual(first.camera);
});
test("書類が上がった1秒後に証人がのけぞり、検察官と裁判長が続く。巻き戻しても同じ姿勢", async () => {
	const { scene } = change({ scene: court() }, present);
	expect(evidence.witness - evidence.reveal).toBeCloseTo(1);
	const built = await drawCourt(scene);
	try {
		const at = (t: number) => {
			const p = t / duration(scene);
			built.tick!(p);
			const eyes = (role: string) =>
				built.body
					.getObjectByName("court-" + role)!
					.getObjectByName("left_eye")!
					.getWorldPosition(new Vector3());
			return {
				role: evidenceAt(p).role,
				shot: built.shot!("follow"),
				witness: eyes("witness"),
				prosecutor: eyes("prosecutor"),
				judge: eyes("judge"),
				paper: built.body.getObjectByName("court-paper")!.matrix.clone(),
			};
		};
		const shock = at(2.55);
		const start = at(0);
		const revealed = at(1.1);
		expect(revealed.role).toBe("counsel");
		expect(
			revealed.paper.elements[13] - start.paper.elements[13],
		).toBeGreaterThan(0.1);
		const before = at(2.09);
		expect(before.witness.distanceTo(revealed.witness)).toBeLessThan(0.01);
		expect(shock.role).toBe("witness");
		expect(shock.witness.z - before.witness.z).toBeGreaterThan(0.06);
		expect(at(2.55)).toEqual(shock);
		const prosecutor = at(3.35);
		expect(prosecutor.role).toBe("prosecutor");
		expect(prosecutor.prosecutor.distanceTo(shock.prosecutor)).toBeGreaterThan(
			0.02,
		);
		const judge = at(4.55);
		expect(judge.role).toBe("judge");
		expect(prosecutor.judge.z - judge.judge.z).toBeGreaterThan(0.06);
		const end = at(7);
		expect(end.role).toBe("witness");
		expect(end.witness.distanceTo(before.witness)).toBeGreaterThan(0.02);
		expect(at(0)).toEqual(start);
		expect(at(4.55)).toEqual(judge);
	} finally {
		free(built.body);
	}
});
test("法廷の演者は主要5役。傍聴人の追加と席替えの後もほかの全員は一つの群衆", async () => {
	const roles = ["judge", "prosecutor", "counsel", "defendant", "witness"];
	expect(Object.keys(leads).sort()).toEqual(roles.toSorted());
	for (const actor of Object.values(leads)) {
		expect(misasked(actor)).toEqual([]);
		expect(actor.portrait).toBeTrue();
	}
	const both = change(
		{ scene: court() },
		{ target: "room", invoke: { op: "fill", slot: "guest2", seat: "C" } },
	);
	const moved = change(both, { target: "guest2", set: { seat: "B" } });
	const a = await drawCourt(court());
	const b = await drawCourt(moved.scene);
	try {
		const rest = [
			"associates",
			"associates",
			...Array(6).fill("lay"),
			"clerk",
			"guard",
			...Array(8).fill("audience"),
			"guest1",
		];
		for (const [built, expected] of [
			[a, rest],
			[b, [...rest, "guest2"]],
		] as const) {
			const crowd = built.body.getObjectByName("court-crowd")!;
			expect(crowd).toBeInstanceOf(SkinnedMesh);
			expect(crowd.userData.roles.toSorted()).toEqual(expected.toSorted());
			for (const role of roles) {
				expect(crowd.userData.roles).not.toContain(role);
				const actor = built.body.getObjectByName("court-" + role)!;
				for (const eye of ["left_eye", "right_eye"])
					expect(actor.getObjectByName(eye)).toBeInstanceOf(Bone);
				const face = actor.children.find(
					(m) =>
						m instanceof SkinnedMesh &&
						(m.morphTargetInfluences?.length ?? 0) > 2,
				);
				expect(face).toBeInstanceOf(SkinnedMesh);
				for (const view of [
					"wide",
					"above",
					"gallery",
					"to-" + role,
					"from-guardSeat",
				]) {
					built.shot!(view);
					expect(built.body.getObjectByName("court-" + role)).toBe(actor);
					expect(actor.visible && face!.visible).toBeTrue();
				}
			}
		}
		for (const role of roles) {
			const name = "court-" + role;
			expect(
				a.body.getObjectByName(name)!.getObjectByName("left_eye"),
			).not.toBe(b.body.getObjectByName(name)!.getObjectByName("left_eye"));
			expect(a.shot!("to-" + role)).toEqual(b.shot!("to-" + role));
		}
		expect(b.shot!("from-guest2")).toEqual(b.shot!("from-B"));
		expect(b.shot!("from-guardSeat")).toEqual(a.shot!("from-guardSeat"));
		const [x, , z] = b.shot!("from-guardSeat").eye;
		expect(x).toBeLessThan(b.shot!("from-A").eye[0]);
		expect(z).toEqual(b.shot!("from-C").eye[2]);
		expect(b.body.getObjectByName("guard-chair")).toBeUndefined();
		expect(b.body.getObjectByName("audience-chair")).toBeUndefined();
		expect(courtSummary(court()).summary).toContain("傍聴人9人");
		expect(courtSummary(moved.scene).summary).toContain("傍聴人10人");
		expect(galleryRows.flatMap((row) => row.fixed)).toHaveLength(fixedVisitors);
		for (const [i, { z, fixed }] of galleryRows.entries()) {
			const assigned = (i === 0 ? ["A", "B"] : ["C", "guardSeat"]).map(
				(id) => b.shot!("from-" + id).eye[0],
			);
			const xs = [...fixed, ...assigned].sort((x, y) => x - y);
			const benches = b.body
				.getObjectsByProperty("name", "gallery-bench")
				.filter((o) => o.position.z === z);
			for (const [j, x] of xs.entries()) {
				if (j) expect(x - xs[j - 1]!).toBeGreaterThan(0.6);
				expect(
					benches.some((o) => Math.abs(o.position.x - x) < 0.68),
				).toBeTrue();
			}
		}
	} finally {
		free(a.body);
		free(b.body);
	}
});
test("弧状の法壇と証言台に機器が並び、証言中は証人のマイクが点灯する", async () => {
	const { scene } = change(
		{ scene: court() },
		{ target: "room", set: { speaker: "witness" } },
	);
	const { body, shot } = await drawCourt(scene);
	try {
		const all = (name: string) => body.getObjectsByProperty("name", name);
		const centre = body.getObjectByName("judge-chair")!;
		expect(centre.position.y).toBeCloseTo(0.35);
		const wings = all("lay-chair");
		expect(wings).toHaveLength(6);
		for (const side of wings) {
			expect(side.position.y).toBeCloseTo(centre.position.y);
			expect(side.position.z).toBeGreaterThan(centre.position.z);
			expect(side.rotation.y * side.position.x).toBeLessThan(0);
		}
		expect(all("bench-monitor")).toHaveLength(9);
		expect(all("wall-display")).toHaveLength(2);
		expect(all("laptop")).toHaveLength(3);
		expect(all("gallery-bench")).toHaveLength(8);
		const stand = body.getObjectByName("witness-stand")!;
		body.updateMatrixWorld(true);
		const pad = new Box3().setFromObject(stand.getObjectByName("pen-display")!);
		expect(pad.min.y).toBeCloseTo(0.76);
		expect(pad.max.y - pad.min.y).toBeLessThan(0.04);
		const mics = all("microphone");
		expect(mics).toHaveLength(14);
		for (const mic of mics) {
			const lamp = mic.getObjectByName("indicator");
			expect(lamp).toBeInstanceOf(Mesh);
			expect(lamp instanceof Mesh && lamp.material.emissive.r > 0).toBe(
				mic === stand.getObjectByName("microphone"),
			);
		}
		const ceiling = body.getObjectByName("ceiling")!;
		for (const view of ["wide", "from-judge", "above", "from-witnessSeat"]) {
			shot!(view);
			expect(ceiling.parent!.visible).toBe(view.startsWith("from-"));
		}
	} finally {
		free(body);
	}
});
test("全登録視点と姿勢を再生。人物の目は上がり、席の位置は変わらない", async () => {
	const s = change(
		{ scene: court() },
		{ target: "witness", set: { pose: "standing" } },
	).scene;
	const built = await drawCourt(s);
	try {
		const shot = built.shot!;
		built.tick!(0);
		const sitting = shot("from-witness"),
			fixed = shot("from-witnessSeat");
		for (const t of [0, 0.25, 0.5, 0.75, 1]) {
			built.tick!(t);
			const size = new Box3().setFromObject(built.body).getSize(new Vector3());
			expect(size.y).toBeLessThan(4.6);
			for (const view of spec("courtroom").views!.filter(
				(v) => !v.endsWith("guest2"),
			)) {
				const { eye, to } = shot(view);
				expect([...eye, ...to].every(Number.isFinite)).toBeTrue();
			}
		}
		expect(shot("from-witness").eye[1]).toBeGreaterThan(sitting.eye[1] + 0.35);
		expect(shot("from-witnessSeat")).toEqual(fixed);
	} finally {
		free(built.body);
	}
});
test("証人の口の動きと書類の手渡しは、同じ時刻に戻すと同じ状態になる", async () => {
	const give = (to: string) => ({
		target: "paper",
		invoke: { op: "give", to },
	});
	const first = change({ scene: court() }, give("defendant"), {
		target: "room",
		set: { speaker: "witness" },
	});
	const second = change(first, give("counsel"));
	for (const { scene } of [first, second]) {
		const built = await drawCourt(scene);
		try {
			const paper = built.body.getObjectByName("court-paper")!;
			const face = built.body
				.getObjectByName("court-witness")!
				.children.find(
					(m) =>
						m instanceof SkinnedMesh &&
						(m.morphTargetInfluences?.length ?? 0) > 2,
				) as SkinnedMesh;
			const mouth = () => face.morphTargetInfluences!.slice(-2);
			const at = (p: number) => {
				built.tick!(p);
				return paper.matrix.clone();
			};
			const start = at(0);
			expect(mouth()).toEqual([0, 0]);
			const before = at(0.49),
				mid = at(0.5);
			const speaking = mouth();
			if (scene === first.scene) expect(speaking[0]).toBeGreaterThan(0.5);
			const after = at(0.51);
			for (const m of [before, after])
				m.elements.forEach((n, k) =>
					expect(n).toBeCloseTo(mid.elements[k]!, 4),
				);
			const end = at(1);
			const distance = end.elements[14] - start.elements[14];
			expect(scene === first.scene ? distance : -distance).toBeGreaterThan(0.9);
			expect(mouth()).toEqual([0, 0]);
			expect(at(0.5).elements).toEqual(mid.elements);
			expect(mouth()).toEqual(speaking);
		} finally {
			free(built.body);
		}
	}
});
test("卓上の版、位置、視点を正規化。私的情報・余分なキー・未登録の版を拒否", () => {
	const scene = tea();
	scene.selected = "b";
	scene.nodes[1]!.view = "side";
	const data = recipe(scene);
	const next = restore(JSON.stringify(data));
	expect(next.viewTarget).toBe("b");
	expect(next.selected).toBeUndefined();
	expect(JSON.stringify(data)).not.toContain("selected");
	for (const raw of [
		JSON.stringify({ ...data, question: "secret" }),
		JSON.stringify(data).replace("mug@2", "mug@0"),
		JSON.stringify(data).replace("desk.top", "file:///x"),
		JSON.stringify(data).replace('"format":1', '"format":1,"format":1'),
	])
		expect(() => restore(raw)).toThrow();
	expect(() =>
		recipe({ ...scene, sources: { links: [["A", "B"]] } }),
	).toThrow();
	const bad: Scene = { ...scene, template: "tea-service@0" };
	expect(() => validateScene(bad)).toThrow();
});
test("初回の一覧・取得・削除で DB を作らず、順番待ち中に閉じた画面から削除しない", async () => {
	const root = "verification-reports/explain-scenes-2026-12-31";
	mkdirSync(root, { recursive: true });
	const dir = join(mkdtempSync(join(root, "store-")), "new");
	const store = library(dir);
	const list = '{"op":"list"}';
	const remove = '{"op":"delete","id":1}';
	expect(await store.request(list)).toEqual([]);
	await expect(store.request('{"op":"open","id":1}')).rejects.toThrow(
		"ありません",
	);
	await expect(store.request(remove)).rejects.toThrow("ありません");
	expect(existsSync(dir)).toBe(false);
	const file = join(dir, "scenes.sqlite");
	{
		using initial = openWriter(file);
		expect(initial.db.inTransaction).toBe(false);
		expect(await store.request(list)).toEqual([]);
	}
	await expect(store.request(remove)).rejects.toThrow("ありません");
	await store.request(JSON.stringify({ op: "save", recipe: recipe(tea()) }));
	using owner = openWriter(file);
	expect(await store.request(list)).toHaveLength(1);
	const pending = store.request(remove);
	store.close();
	owner.close();
	await expect(pending).rejects.toThrow();
	const again = library(dir);
	expect(await again.request(list)).toHaveLength(1);
	again.close();
});

test("並行保存、再起動、未対応版と破損データ、幅違反、削除", async () => {
	const folder = "verification-reports/explain-scenes-2026-12-31";
	mkdirSync(folder, { recursive: true });
	const dir = mkdtempSync(join(folder, "store-"));
	const store = library(dir),
		second = library(dir);
	const data = recipe(tea());
	const save = JSON.stringify({ op: "save", recipe: data });
	const [id, duplicate] = await Promise.all([
		store.request(save),
		second.request(save),
	]);
	expect(id).toBe(duplicate);
	const other = await second.request(save.replace("right", "left"));
	expect(other).not.toBe(id);
	const tooLarge = structuredClone(data);
	for (const n of tooLarge.nodes) {
		n.key = "chest";
		n.version = "props/chest@4/ops1/calc1/view1";
		n.values = { open: "no", wide: 1.1 };
	}
	await expect(
		store.request(JSON.stringify({ op: "save", recipe: tooLarge })),
	).rejects.toThrow("机の幅");
	store.close();
	second.close();
	const reopened = library(dir);
	const read = async () =>
		restore(
			(await reopened.request(JSON.stringify({ op: "open", id }))) as string,
		);
	const saved = await read();
	saved.nodes[0]!.values.full = "yes";
	expect((await read()).nodes[0]!.values.full).toBe("no");
	expect(await reopened.request('{"op":"list"}')).toHaveLength(2);
	{
		using writer = openWriter(join(dir, "scenes.sqlite"));
		writer.db.run("UPDATE scenes SET body='{}' WHERE id=?", [id as number]);
	}
	await expect(read()).rejects.toThrow();
	await reopened.request(JSON.stringify({ op: "delete", id }));
	expect(await reopened.request('{"op":"list"}')).toHaveLength(1);
	reopened.close();
});
test("単品は部品だけで開き、不足分の追加は元の ID と変更済みの条件を保つ", async () => {
	const question = "マグカップを見せて";
	const cup = { id: "cup", values: { ear: "none" } };
	const req = { question, base: 0 };
	const lookedUp: string[][] = [];
	const onlyPart: Search = async (terms, _, scope) => {
		expect(scope).toBe("part");
		lookedUp.push(terms);
		return {
			mode: "text",
			notes: new Map([
				[terms[0] === "マグカップ" ? "mug" : "kettle", terms[0]!],
			]),
		};
	};
	const first = await negotiate(
		encodeInquiry(req),
		async (_, raw) => {
			const { candidates } = JSON.parse(raw.split("\n")[1]!);
			return JSON.stringify(
				!candidates.length
					? {
							scope: "part",
							find: ["マグカップ"],
							destination: start,
							intent: {
								mode: "observe",
								effects: [],
								nodes: [{ ...cup, key: "mug" }],
							},
						}
					: {
							proposal: {
								kind: "compose",
								version: 1,
								nodes: [{ ...cup, choice: candidates[0].choice }],
								steps: [{ show: ["cup"], focus: "reason" }],
							},
						},
			);
		},
		onlyPart,
	);
	const doc = docOf(resolvePacket(first, req));
	expect(doc.scene.nodes).toHaveLength(1);
	const next = { question: "右隣にやかんも", base: 1, current: doc };
	const second = await negotiate(
		encodeInquiry(next),
		async (_, raw) => {
			const { candidates } = JSON.parse(raw.split("\n")[1]!);
			if (!candidates.length)
				return JSON.stringify({
					scope: "part",
					find: ["やかん"],
					destination: current,
					intent: { mode: "change", effects: [{ op: "add", value: kettle }] },
				});
			expect(candidates.map((v: Candidate) => v.key)).toEqual(["kettle"]);
			const { id, place } = kettle;
			return JSON.stringify({
				proposal: {
					kind: "edit",
					version: 1,
					base: 1,
					changes: [{ add: { id, place, choice: candidates[0].choice } }],
				},
			});
		},
		onlyPart,
	);
	const both = docOf(resolvePacket(second, next));
	expect(both.scene.nodes).toHaveLength(2);
	expect(both.scene.nodes[0]).toEqual(doc.scene.nodes[0]);
	expect(lookedUp).toEqual([["マグカップ"], ["やかん"]]);
});
