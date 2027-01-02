import { expect, test } from "bun:test";
import { diagram, type Plan, type Values } from "../src/algorithms/diagram";
import { aloneOf } from "./alone";
import { checkPlacement } from "./diagram-layout";
import {
	aspects,
	placements,
	review,
	schedule,
	steps,
} from "./diagram-samples";

for (const sample of placements)
	test(sample.title, () => checkPlacement(diagram(sample, 7), sample));

test("a note may touch the right and top edges, but not extend past them", () => {
	const frame = (w: number, h: number): Values => ({
		kind: "text",
		label: "例",
		notes: [{ kind: "frame", box: [0.8, 0.8, w, h] }],
	});
	draw(frame(0.2, 0.2));
	expect(() => diagram(frame(0.20001, 0.2), 0)).toThrow(RangeError);
	expect(() => diagram(frame(0.2, 0.20001), 0)).toThrow(RangeError);
});

function draw(values: Values) {
	const plan = diagram(values, 7);
	expect(plan.issues).toEqual([]);
	return plan;
}
const labels = (plan: Plan) => plan.marks.filter((m) => m.kind === "text");
const paths = (plan: Plan) => plan.marks.filter((m) => m.kind === "path");
const heads = (plan: Plan) =>
	paths(plan).filter((m) => m.closed && m.points.length === 3);
const at = (plan: Plan, text: string) =>
	labels(plan).find((m) => m.value === text)!.at;

test("manual vertical placement also moves the return path to the side", () => {
	const f = placements[0];
	const p = draw({
		...f,
		nodes: [
			{ ...f.nodes[0], at: [0.5, 0.25] },
			{ ...f.nodes[1], at: [0.5, 0.75] },
		],
		edges: [...f.edges, { from: "review", to: "draft" }],
	});
	const [a, z] = p.marks
		.flatMap((m) => (m.kind === "rect" ? [m.box] : []))
		.slice(-2);
	const route = paths(p)
		.filter((m) => !m.closed)
		.slice(-2);
	expect(route[0]!.points[0]![1]).toBeCloseTo(a!.y + a!.h / 2, 8);
	expect(heads(p)[0]!.points[0]![1]).toBeCloseTo(z!.y - z!.h / 2, 8);
	expect(route[1]!.points[1]![0]).toBeGreaterThan(a!.x + a!.w / 2);
});

test("unplaced labels and obstructed edges identify the affected connection", () => {
	const f = placements[1];
	const label = "必要書類がすべて揃った場合";
	const p = diagram(
		{ ...f, edges: [f.edges[0], { from: "b", to: "c", label, size: 0.4 }] },
		7,
	);
	expect(p.issues[0]!.where).toBe("b → c");
	expect(p.issues[0]!.reason).toContain(label);
	expect(heads(p)).toHaveLength(2);
	const pair = placements[0];
	const blocked = diagram(
		{
			...pair,
			nodes: [
				...pair.nodes,
				{ id: "extra", shape: "circle", label: "中間", at: [0.5, 0.5] },
			],
		},
		7,
	);
	expect(
		blocked.issues.some(
			(i) => i.where === "draft → review" && i.reason.includes("中間"),
		),
	).toBe(true);
});

test("a full-width obstruction leaves a route, including upwards", () => {
	const g = placements[2];
	const p = draw({
		...g,
		rows: [g.rows[2], { ...g.rows[1], bar: [1, 6] }, g.rows[0]],
	});
	checkPlacement(p, g);
	const m = placements[4];
	const reversed = draw({ ...m, rows: m.rows.toReversed() });
	const [top, right, low] = paths(reversed).find(
		(x) => x.closed && x.points.length === 4,
	)!.points;
	for (const h of heads(reversed)) {
		const [x, y] = h.points[0]!;
		expect(y).toBeLessThan(right![1]);
		expect(y - low![1]).toBeCloseTo(Math.abs(x - top![0]), 8);
	}
});

test("縦長の紙面では矢羽根の右で説明が折り返す", () => {
	const c = placements[3];
	const p = diagram({ ...c, wide: 0.9, high: 1.6 }, 7);
	expect(
		p.marks.some(
			(m) => m.kind === "text" && m.value === "現場で課題を聞き取る",
		),
	).toBe(false);
	checkPlacement(p, c);
});

test("upward chevrons align each explanation with its label", () => {
	const c = placements[3];
	const p = draw({ ...c, direction: "BT" });
	checkPlacement(p, c);
	for (const item of c.items)
		expect(at(p, item.detail)[1]).toBe(at(p, item.label)[1]);
});

test("polygon labels stay inside a concave outline and report an insufficient area", () => {
	const shape = placements[5];
	const p = draw({
		...shape,
		padding: 0,
		title: "",
		points: [
			[0, 0],
			[1, 0],
			[1, 0.3],
			[0.27, 0.3],
			[0.27, 1],
			[0, 1],
		],
	});
	const t = labels(p)[0]!;
	expect(
		t.at[0] + t.width / 2 <= (-0.5 + 0.27) * p.wide ||
			t.at[1] + t.size / 2 <= (-0.5 + 0.3) * p.high,
	).toBe(true);
	const tiny = diagram(
		{
			...shape,
			points: [
				[0, 0],
				[0.01, 0],
				[0.01, 0.01],
			],
		},
		7,
	);
	expect(tiny.issues[0]!.where).toBe("注記");
	expect(labels(tiny).some((m) => m.value === "注記")).toBe(false);
});

test("the examples work in the language alone and repeat without changing the input", async () => {
	const bare = await aloneOf<{ diagram: typeof diagram }>("diagram");
	for (const input of [schedule, steps, aspects, review]) {
		const before = JSON.stringify(input);
		const actual = draw(input);
		expect(JSON.stringify(bare.diagram(input, 7))).toBe(JSON.stringify(actual));
		expect(JSON.stringify(input)).toBe(before);
		for (const mark of actual.marks) {
			const points =
				mark.kind === "path"
					? mark.points
					: mark.kind === "text"
						? [mark.at]
						: [[mark.box.x, mark.box.y] as const];
			for (const [x, y] of points) {
				expect(Math.abs(x)).toBeLessThanOrEqual(actual.wide / 2);
				expect(Math.abs(y)).toBeLessThanOrEqual(actual.high / 2);
			}
		}
	}
});

test("gantt draws inclusive cells, two separate heads, a literal percentage and a milestone", () => {
	const plan = draw(schedule);
	const first = at(plan, "3/1")[0],
		cell = at(plan, "3/2")[0] - first;
	const bars = (p: Plan) =>
		p.marks.flatMap((m) =>
			m.kind === "rect" && m.radius && m.box.h < cell * 0.75 && m.box.w > cell
				? [m.box]
				: [],
		);
	const positions = bars(plan);
	expect(positions).toHaveLength(4);
	for (const [i, r] of schedule.rows.entries()) {
		if (!("bar" in r)) continue;
		const b = positions[i]!;
		expect(b.w).toBeCloseTo(cell * (r.bar[1] - r.bar[0] + 1), 8);
		expect(b.x - b.w / 2).toBeCloseTo(first + (r.bar[0] - 1.5) * cell, 8);
		expect(b.y).toBeCloseTo(at(plan, r.label)[1], 8);
	}
	expect(at(plan, "50%")).toEqual([positions[1]!.x, positions[1]!.y]);
	const milestone = (p: Plan) =>
		paths(p).find((m) => m.closed && m.points.length === 4)!.points;
	expect(milestone(plan)[0]![0]).toBeCloseTo(at(plan, "3/9")[0], 8);
	expect(heads(plan)).toHaveLength(2);
	const target = positions[3]!;
	const tips = heads(plan).map((m) => m.points[0]!);
	expect(tips[0]![0]).toBeGreaterThan(tips[1]![0]);
	for (const [x, y] of tips) {
		expect(y).toBeCloseTo(target.y + target.h / 2, 8);
		expect(Math.abs(x - target.x)).toBeLessThan(target.w / 2);
	}
	const moved = draw({
		...schedule,
		columns: ["朝", "昼", "夕", "夜", "翌朝", "昼", "夕", "夜", "開幕"],
		rows: schedule.rows.map((r) =>
			r.id === "stand" ? { ...r, bar: [3, 7] as const } : r,
		),
	});
	expect(bars(moved)[1]!.w).toBeCloseTo(5 * cell, 8);
	expect(bars(moved).slice(2)).toEqual(positions.slice(2));
	expect(milestone(moved)).toEqual(milestone(plan));
});

test("a one-cell bar stays short even with a long label", () => {
	const p = draw({
		...schedule,
		rows: [
			{ id: "a", label: "原稿", bar: [3, 3], text: "1日遅れ", fill: "#435761" },
		],
		edges: [],
	});
	const bar = p.marks.flatMap((m) =>
		m.kind === "rect" && m.fill === "#435761" ? [m.box] : [],
	)[0]!;
	expect(bar.w).toBeCloseTo(at(p, "3/4")[0] - at(p, "3/3")[0], 8);
	expect(at(p, "1日遅れ")[0]).toBeGreaterThan(bar.x + bar.w / 2);
	expect(heads(p)).toHaveLength(0);
});

test("layers read top down also when inverted, vertices keep their three roles", () => {
	const plan = draw(steps);
	expect(labels(plan).map((t) => t.value)).toEqual([
		"目的",
		"方針",
		"作業",
		"試作",
		"検証",
		"改善",
	]);
	expect(at(plan, "作業")[1]).toBeGreaterThan(at(plan, "試作")[1]);
	for (const inverted of [true, false]) {
		const p = draw({ ...steps.items[0], inverted });
		expect(at(p, "目的")[1]).toBeGreaterThan(at(p, "方針")[1]);
		expect(at(p, "方針")[1]).toBeGreaterThan(at(p, "作業")[1]);
		const [a, b] = paths(p)[0]!.points;
		expect(a![0] === b![0]).toBe(!inverted);
	}
	const triangle = draw(aspects);
	expect(at(triangle, "見やすさ")[1]).toBeGreaterThan(
		at(triangle, "展示台")[1],
	);
	expect(at(triangle, "強度")[1]).toBeLessThan(at(triangle, "展示台")[1]);
	expect(at(triangle, "強度")[0]).toBeLessThan(at(triangle, "費用")[0]);
	expect(at(triangle, "強度")[1]).toBe(at(triangle, "費用")[1]);
});

test("chevrons keep the gap at the tips and corners, and put details below", () => {
	const p = draw({
		kind: "chevrons",
		items: [{ label: "試作", detail: "紙で作る" }, "検証", "改善"],
	});
	const [a, b, c] = paths(p).map((m) => m.points);
	const gap = b![5]![0] - a![2]![0];
	expect(gap).toBeGreaterThan(0);
	expect(b![0]![0] - a![1]![0]).toBeCloseTo(gap, 8);
	expect(c![5]![0] - b![2]![0]).toBeCloseTo(gap, 8);
	expect(at(p, "紙で作る")[1]).toBeLessThan(a![3]![1]);
	const flat = paths(
		draw({
			kind: "chevrons",
			items: ["単独"],
			flatStart: false,
			flatEnd: true,
		}),
	)[0]!.points;
	expect(flat[5]![0]).toBeGreaterThan(flat[0]![0]);
	expect(flat[2]![0]).toBe(flat[1]![0]);
});

test("all four directions keep the sequence and the return arrow", () => {
	for (const [direction, axis, sign] of [
		["LR", 0, 1],
		["RL", 0, -1],
		["TB", 1, -1],
		["BT", 1, 1],
	] as const) {
		const f = draw({
			...review,
			direction,
			edges: review.edges.map(({ from, to }) => ({ from, to })),
		});
		const c = draw({ ...steps.items[1], direction });
		expect((at(f, "採用")[axis] - at(f, "試作")[axis]) * sign).toBeGreaterThan(
			0,
		);
		expect((at(c, "改善")[axis] - at(c, "試作")[axis]) * sign).toBeGreaterThan(
			0,
		);
		expect(heads(f)).toHaveLength(3);
		expect(heads(f)[2]!.points[0]![axis]).toBeCloseTo(at(f, "試作")[axis], 8);
	}
	const p = draw(review);
	const [x, y] = heads(p)[2]!.points[0]!;
	expect(x).toBe(at(p, "試作")[0]);
	expect(y).toBeLessThan(at(p, "試作")[1]);
	expect(at(p, "いいえ")[1]).toBeLessThan(y);
	expect(at(p, "はい")[0]).toBeGreaterThan(0);
	expect(
		labels(p)
			.map((m) => m.value)
			.join(""),
	).toContain("条件を満たす？");
});

test("branches follow the positions of their targets even when the edges come in reverse order", () => {
	const p = draw({
		kind: "flow",
		nodes: [
			{ id: "ask", label: "審査", shape: "diamond" },
			{ id: "ok", label: "採用" },
			{ id: "no", label: "保留" },
			{ id: "end", label: "記録" },
		],
		edges: [
			{ from: "ask", to: "no", label: "いいえ" },
			{ from: "ask", to: "ok", label: "はい" },
			{ from: "no", to: "end" },
			{ from: "ok", to: "end" },
		],
	});
	const links = paths(p).filter((m) => !m.closed);
	expect(links[0]!.points[0]![1]).toBeLessThan(links[1]!.points[0]![1]);
	expect(at(p, "いいえ")[1]).toBeLessThan(at(p, "はい")[1]);
	expect(heads(p)[2]!.points[0]![1]).toBeLessThan(heads(p)[3]!.points[0]![1]);
	const turned = diagram({ ...review, direction: "TB" }, 0);
	expect(turned.issues.map((i) => i.where)).toEqual(["check → try"]);
	expect(heads(turned)[2]!.points[0]![0]).toBeGreaterThan(
		at(turned, "試作")[0],
	);
});

test("IDs are local to each panel, with independent arrowheads and positions", () => {
	const nodes = [
		{ id: "a", label: "入口", at: [0.2, 0.5] },
		{ id: "b", label: "出口", at: [0.8, 0.5] },
	] as const;
	const p = draw({
		kind: "column",
		items: (["none", "both"] as const).map((arrow) => ({
			kind: "flow",
			nodes,
			edges: [{ from: "a", to: "b", arrow, dash: [0.01, 0.02] }],
		})),
	});
	expect(heads(p)).toHaveLength(2);
	expect(heads(p).every((m) => m.points[0]![1] < 0)).toBe(true);
	expect(paths(p).filter((m) => m.dash)).toHaveLength(2);
});

test("basic shapes and annotations compose with text", () => {
	for (const shape of [
		"rect",
		"round",
		"circle",
		"ellipse",
		"diamond",
		"arrow",
		"doubleArrow",
		"trapezoid",
		"parallelogram",
	] as const)
		expect(labels(draw({ kind: "shape", shape, label: "例" }))[0]!.value).toBe(
			"例",
		);
	const p = draw({
		kind: "row",
		items: [
			{
				kind: "shape",
				shape: "polygon",
				points: [
					[0, 0],
					[1, 0],
					[0.6, 1],
				],
			},
			{ kind: "text", label: "説明" },
		],
		notes: [
			{ kind: "frame", box: [0, 0, 0.5, 1] },
			{ kind: "bracket", box: [0, 0, 0.5, 0.1] },
			{
				kind: "leader",
				box: [0.6, 0.1, 0.3, 0.2],
				target: [0.3, 0.3],
				label: "底辺",
			},
			{
				kind: "callout",
				box: [0.6, 0.7, 0.3, 0.2],
				target: [0.3, 1],
				label: "頂点",
			},
		],
	});
	expect(labels(p).map((m) => m.value)).toEqual(["説明", "底辺", "頂点"]);
});

test("wrap preserves punctuation and reports unplaceable text", () => {
	const p = draw({
		kind: "text",
		label: "展覧会、開幕",
		size: 0.1,
		wide: 0.3,
		padding: 0,
		measure: (s, size) => s.length * size * 0.99,
	});
	expect(labels(p).map((m) => m.value)).toEqual(["展覧", "会、", "開幕"]);
	const tooLong = diagram({ kind: "text", label: "長い説明", size: 1 }, 0);
	expect(tooLong.issues[0]!.where).toBe("長い説明");
});

test("invalid geometry and broken references stop with the offending field", () => {
	for (const [values, name] of [
		[{ ...schedule, rows: [] }, "rows"],
		[{ ...schedule, columns: [] }, "columns"],
		[
			{ ...schedule, rows: [{ id: "a", label: "", bar: [0, 2] }], edges: [] },
			"a.bar",
		],
		[
			{ ...schedule, rows: [{ id: "b", label: "", bar: [4, 2] }], edges: [] },
			"b.bar",
		],
		[
			{ ...schedule, rows: [{ id: "c", label: "", mark: 10 }], edges: [] },
			"c.mark",
		],
		[{ ...review, nodes: [...review.nodes, review.nodes[0]] }, "try"],
		[{ ...review, edges: [{ from: "try", to: "missing" }] }, "missing"],
		[{ ...review, wide: NaN }, "wide"],
		[{ ...steps, gap: -1 }, "gap"],
		[{ ...steps, measure: () => Infinity }, "text width"],
	] as const)
		expect(() => diagram(values, 1)).toThrow(name);
	expect(() => diagram(steps, 0.1)).toThrow("seed");
});
