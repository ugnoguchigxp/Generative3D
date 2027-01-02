import { expect, test } from "bun:test";
import { Session, type Domain } from "../src/explain/core/session";
import { readProposal, type Op } from "../src/explain/core/protocol";
import { readLesson } from "../scripts/explain/intent";
import { local, type Model } from "../scripts/explain/requests";
import { observe, sky } from "../src/explain/models/seasons";
import {
	paths,
	places,
	original,
	town,
	type Link,
} from "../src/explain/models/bridges";
import { display, wheels, gears } from "../src/explain/models/gears";
// This oracle tries every walk without using degrees or testing connectivity.
function exists(here: string, remaining: Link[]): boolean {
	return (
		!remaining.length ||
		remaining.some(({ between }, i) => {
			const [a, b] = between;
			const there = here === a ? b : here === b ? a : null;
			return (
				!!there &&
				exists(
					there,
					remaining.filter((_, j) => i !== j),
				)
			);
		})
	);
}
test("橋の配置と出発点532組を総当たりで検算する", () => {
	const cases = Array.from({ length: 127 }, (_, i) =>
		original.filter((_, j) => ((i + 1) & (1 << j)) !== 0),
	);
	for (const between of ["AB", "AC", "AD", "BC", "BD", "CD"])
		cases.push([...original, { id: "h", name: "追加", between }]);
	expect(cases.length * places.length).toBe(532);
	for (const links of cases)
		for (const start of places) {
			const { route, starts } = paths({ topic: "town", links, start });
			const possible = exists(start, links);
			expect(starts.includes(start)).toBe(possible);
			expect(route.length).toBe(possible ? links.length : 0);
			if (!possible) continue;
			let at: string = start;
			const remaining = new Set(links);
			for (const edge of route) {
				expect(remaining.delete(edge)).toBe(true);
				expect(edge.between.includes(at)).toBe(true);
				at = edge.between.replace(at, "");
			}
			expect(remaining.size).toBe(0);
		}
});
test("教室・図書室・玄関の廊下四本にも橋と同じ計算を使える", () => {
	const rooms = { A: "教室", B: "図書室", C: "玄関", D: "未使用" };
	const links = ["AB", "AB", "BC", "AC"].map((between, i) => ({
		between,
		id: String(i),
		name: "廊下",
	}));
	const { starts, degree, route } = paths({
		topic: "town",
		links,
		start: null,
	});
	expect(places.map(degree)).toEqual([3, 3, 2, 0]);
	expect(starts.map((v) => rooms[v])).toEqual(["教室", "図書室"]);
	expect(new Set(route)).toEqual(new Set(links));
});
test("黄道面での太陽と地面の法線の内積と960条件で一致する", () => {
	const { sin, cos, atan2, asin, PI, min, max } = Math;
	const r = PI / 180;
	let total = 0;
	for (const tilt of [0, 23.44])
		for (const lat of [-60, -35, 0, 35, 60])
			for (const phase of [0, 90, 180, 270])
				for (let hour = 0; hour < 24; hour++) {
					const p = lat * r,
						e = tilt * r,
						l = phase * r;
					const a = atan2(sin(l) * cos(e), cos(l)) + (hour - 12) * 15 * r;
					const dot =
						cos(p) * cos(a) * cos(l) +
						(cos(p) * sin(a) * cos(e) + sin(p) * sin(e)) * sin(l);
					const expected = asin(min(1, max(-1, dot))) / r;
					const sky = observe({ topic: "sky", lat, tilt, phase, hour });
					expect(sky.altitude).toBeCloseTo(expected, 6);
					if (hour === 12) expect(sky.noon).toBeCloseTo(expected, 6);
					if (!tilt) expect(sky.daylight).toBeCloseTo(12, 8);
					total++;
				}
	expect(total).toBe(960);
});

function ask<M extends Model>(s: Session<M>, q: string) {
	return s.apply(local(q, s.state, s.comparing));
}
function ai<M extends Model>(s: Session<M>, effects: object[], ops: Op[]) {
	const result = readLesson(
		JSON.stringify({
			destination: { topic: s.state.topic, start: "current" },
			intent: { mode: "change", effects },
			proposal: { ops },
		}),
		s,
	);
	return s.apply(result.ops);
}
test("生の JSON と AI の文章を区別し、不正なキーや重複、任意の説明を通さない", () => {
	for (const raw of [
		'{"ops":[{"op":"tilt","value":0,"value":1}]}',
		'{"ops":[{"op":"tilt","value":0,"\\u0076alue":1}]}',
		'{"ops":[{"op":"tilt","value":0,"script":1}]}',
		'{"ops":[]}',
		'{"ops":[{"op":"lat","value":{}}]}',
		'{"ops":[{"op":"reset"},{"op":"reset"},{"op":"reset"},{"op":"reset"}]}',
		'{"ops":[{"op":"explain"}],"lead":"中央を外しても一筆書きはできません"}',
		'{"ops":[{"op":"explain"}],"focus":"<img>"}',
		'{"ops":[{"op":"explain"}],"focus":null}',
		'{"ops":[{"op":"lat","value":1e999}]}',
		" ".repeat(4096) + "{}",
	])
		expect(() => readProposal(raw)).toThrow();
	expect(readProposal('{"ops":[{"op":"explain"}]}').focus).toBe("reason");
});
test("不正な組み合わせは一部も適用しない。単独命令の説明と実行を照合", () => {
	const s = new Session(sky);
	const before = s.snapshot;
	const invalid: Op[][] = [
		[
			{ op: "tilt", value: 0 },
			{ op: "lat", value: 80 },
		],
		[{ op: "phase", value: 30 }],
		[{ op: "hour", value: 25 }],
		[{ op: "view", value: "ground" }, { op: "compare" }],
		[{ op: "reset", value: 1 }],
		[{ op: "add", value: "AB" }],
		[{ op: "remove", value: "e" }],
		[{ op: "tilt", value: -1 }],
		[{ op: "view", value: "moon" }],
		[{ op: "run" }],
		[{ op: "toString" }],
		[{ op: "__proto__" }],
		[
			{ op: "lat", value: 10 },
			{ op: "lat", value: 20 },
		],
		[{ op: "compare" }, { op: "lat", value: 20 }],
	];
	const alone = s.instructions
		.split("\n")
		.filter((x) => x.endsWith("単独"))
		.map((x) => x.split(" ")[0]!);
	expect(alone).toContain("reset");
	for (const op of alone)
		for (const other of [{ op: "tilt", value: 0 }, { op: "play" }])
			invalid.push([{ op }, other], [other, { op }]);
	for (const group of invalid) {
		expect(() => s.apply(group)).toThrow();
		expect(s.snapshot).toBe(before);
		expect(s.revision).toBe(0);
	}
});
test("比較の再生、シーク、視点、履歴の再分岐、古い版と他の資料の拒否", () => {
	const s = new Session(sky);
	expect(s.answer("explain")).toContain("78.44°");
	ask(s, "地軸をまっすぐにして");
	const north = s.state;
	ask(s, "南緯３５度では？");
	ask(s, "地上から見たい");
	ask(s, "さっきと比べて");
	ask(s, "前と比べて");
	expect(s.frames.map((v) => v.ground)).toEqual([true, true]);
	expect(north.ground).toBe(false);
	expect(s.previous).toBe(north);
	expect(s.answer("compare")).toContain("南緯35°での正午の太陽高度は55°");
	s.advance(1.25);
	expect(s.frames.map((v) => v.hour)).toEqual([14, 14]);
	expect(observe(s.comparison!).altitude).toBeCloseTo(
		observe(s.state).altitude,
		9,
	);
	expect(north.hour).toBe(12);
	s.seek(23.9);
	s.advance(0.25);
	expect(s.frames.map((v) => v.hour)[0]).toBeCloseTo(0.3);
	const checkpoint = s.snapshot,
		version = s.revision;
	ask(s, "半年後は？");
	s.restore(checkpoint);
	expect(s.comparing).toBe(true);
	expect(s.previous).toBe(north);
	expect(s.state.ground).toBe(true);
	expect(() => s.apply([{ op: "lat", value: 20 }], version)).toThrow();
	expect(() => new Session(sky).restore(checkpoint)).toThrow();
	s.apply([{ op: "lat", value: 50 }]);
	s.apply([{ op: "undo" }]);
	expect(s.snapshot).toBe(checkpoint);
});
test("複合条件とドラッグはそれぞれ一操作で戻せる", () => {
	const s = new Session(sky);
	const original = s.snapshot;
	s.apply(
		readProposal(
			'{"ops":[{"op":"lat","value":-35},{"op":"tilt","value":0},{"op":"compare"}]}',
		).ops,
	);
	expect(s.comparing).toBe(true);
	expect(s.previous).toBe(original.state);
	s.apply([{ op: "undo" }]);
	expect(s.snapshot).toBe(original);
	const g = Symbol();
	for (const n of [10, 20, 30])
		s.apply([{ op: "tilt", value: n }], s.revision, g);
	expect(s.previous).toBe(original.state);
	s.apply([{ op: "undo" }]);
	expect(s.snapshot).toBe(original);
});
test("橋の選択・指定の食い違いと否定・二択では模型を変えない", () => {
	const s = new Session(town);
	expect(s.answer("explain")).toContain("一筆書きできません");
	const start = s.snapshot;
	for (const q of [
		"左上を外して",
		"中央と右上、どちらの橋を外すとよい？",
		"中央の橋は外さないで",
		"中央の橋を外すな",
		"この橋を外して",
	]) {
		expect(["unsupported", "clarify"]).toContain(ask(s, q));
		expect(s.snapshot).toBe(start);
	}
	s.apply([{ op: "select", value: "a" }]);
	const selected = s.snapshot;
	expect(() =>
		ai(
			s,
			[{ op: "remove", target: { via: "selected" } }],
			[{ op: "remove", value: "e" }],
		),
	).toThrow();
	expect(s.snapshot).toBe(selected);
	ask(s, "この橋を外して");
	expect(s.state.links.some((l) => l.id === "a")).toBe(false);
	ask(s, "元に戻して");
	expect(s.state.selected).toBe("a");
	ask(s, "右上の橋を外して");
	expect(s.state.links.some((l) => l.id === "f")).toBe(false);
});
test("橋の歩行位置の復元、途中の失敗とリセットの混在", () => {
	const s = new Session(town);
	const start = s.snapshot;
	expect(() =>
		s.apply([
			{ op: "remove", value: "e" },
			{ op: "start", value: "A" },
			{ op: "play" },
		]),
	).toThrow();
	expect(s.snapshot).toBe(start);
	ask(s, "中央の橋を外して");
	expect(s.answer("remove")).toContain("南岸・北岸");
	const six = s.snapshot;
	expect(() =>
		s.apply([{ op: "reset" }, { op: "start", value: "C" }]),
	).toThrow();
	expect(() => ask(s, "右上を外して")).toThrow();
	expect(s.snapshot).toBe(six);
	ask(s, "北岸から出発");
	ask(s, "歩いてみて");
	s.seek(3.25);
	const paused = s.snapshot;
	ask(s, "元の七本に戻す");
	const before = s.snapshot;
	expect(() =>
		ai(s, [{ op: "add", via: ["B", "C"] }], [{ op: "add", value: "AB" }]),
	).toThrow();
	expect(s.snapshot).toBe(before);
	ask(s, "北岸と南岸をつないで");
	expect(s.answer("add")).toContain("左島・右島");
	expect(() => ask(s, "北岸と南岸をつなぐ")).toThrow();
	s.restore(paused);
	expect(s.state.progress).toBe(3.25);
	expect(s.state.start).toBe("C");
});
test("AIの余計な視点変更と再生を防ぐ。明示した複合操作を維持", () => {
	const s = new Session(sky);
	const lat = { op: "lat", value: 0 },
		view = { op: "view", value: "ground" };
	expect(() => ai(s, [lat], [lat, view])).toThrow();
	expect(s.state.lat).toBe(35);
	expect(s.state.ground).toBe(false);
	ai(s, [lat], [lat]);
	expect(s.state.lat).toBe(0);
	ask(s, "リセット");
	const ops = [{ op: "lat", value: 45 }, view];
	expect(() => ai(s, [ops[0]!], ops)).toThrow();
	expect(s.state.ground).toBe(false);
	ai(s, ops, ops);
	expect(s.state.ground).toBe(true);
	const t = new Session(town),
		remove = { op: "remove", value: "c" },
		effect = { op: "remove", target: { via: "id", id: "c" } };
	expect(() => ai(t, [effect], [remove, { op: "play" }])).toThrow();
	expect(t.state.links).toHaveLength(7);
	expect(ai(t, [effect], [remove])).toBe("remove");
});
test("独立した質問には初期条件を使い、無効な提案は前の実験を壊さない", () => {
	const s = new Session(town);
	ask(s, "中央の橋を外して");
	const before = s.snapshot;
	expect(() => s.startNew([{ op: "undo" }])).toThrow();
	expect(() => s.startNew([{ op: "remove", value: "f" }], 0)).toThrow();
	s.startNew([{ op: "clarify" }]);
	expect(s.snapshot).toBe(before);
	s.startNew([{ op: "remove", value: "g" }, { op: "compare" }]);
	expect(s.frames.map((m) => m.links.length)).toEqual([7, 6]);
	expect(s.state.links.some((l) => l.id === "e")).toBe(true);
	s.apply([{ op: "undo" }]);
	expect(s.snapshot).toBe(before);
});
test("十進の歯車の爪ありと爪なしを全2000組で検算", () => {
	for (const claw of [true, false])
		for (let n = 0; n < 1000; n++) {
			const m = { ...gears.initial(), number: n, claw };
			expect(Number(display(m))).toBe(n);
			const want = claw ? n + 1 : n - (n % 10) + ((n + 1) % 10);
			expect(Number(display(m, true))).toBe(want);
			expect(Number(display({ ...m, time: gears.timeline(m).end }))).toBe(want);
		}
	const s = new Session(gears);
	ask(s, "爪を外して");
	ask(s, "前と比べて");
	s.seek(s.timeline.end);
	expect(s.frames.map((m) => display(m))).toEqual(["1000", "0990"]);
	expect(wheels(s.state).map((w) => w.active)).toEqual([
		true,
		false,
		false,
		false,
	]);
});
function roundTrips<M extends Model>(domain: Domain<M>, choices: Op[][]) {
	let seed = 9173;
	const next = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0);
	for (let i = 0; i < 100; i++) {
		const a = new Session(domain),
			b = new Session(domain);
		for (let step = 0; step < 32; step++) {
			const ops = choices[next() % choices.length]!;
			const frac = next() / 2 ** 32;
			for (const s of [a, b]) {
				const checkpoint = s.snapshot;
				try {
					s.apply(ops);
				} catch {
					expect(s.snapshot).toBe(checkpoint);
				}
				s.seek(s.timeline.end * frac);
			}
			if (step % 5 === 0) {
				const saved = b.snapshot;
				b.apply([{ op: "reset" }]);
				b.restore(saved);
			}
			expect(a.frames).toEqual(b.frames);
			expect(a.answer("explain")).toBe(b.answer("explain"));
		}
	}
}
test("各題材100列×32操作の途中復帰と連続実行を照合", () => {
	const common = [
		[{ op: "reset" }],
		[{ op: "compare" }],
		[{ op: "play" }],
		[{ op: "unknown" }],
	];
	roundTrips(sky, [
		...common,
		[{ op: "lat", value: -35 }],
		[{ op: "tilt", value: 0 }],
		[{ op: "phase", value: 0 }],
		[{ op: "view", value: "ground" }],
	]);
	roundTrips(town, [
		...common,
		[{ op: "remove", value: "e" }],
		[{ op: "add", value: "BD" }],
		[{ op: "select", value: "a" }],
		[{ op: "start", value: "C" }],
	]);
	roundTrips(gears, [
		...common,
		[{ op: "number", value: 199 }],
		[{ op: "claw", value: "off" }],
		[{ op: "claw", value: "on" }],
	]);
});
