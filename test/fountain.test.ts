import { expect, test } from "bun:test";
import { Ray, Vector3 } from "three";
import { sculptures } from "../src/parts/fountains/sculptures";
import { NodeIO } from "@gltf-transform/core";
import { validateBytes } from "gltf-validator";
import {
	fountainPlan,
	styles,
	fountainValues,
	type Fountain,
} from "../src/algorithms/fountain";
import { room, flowWidth } from "../src/algorithms/fountain/water";
import { add, sub, length } from "../src/algorithms/vector";
import { levels, running, spray } from "../src/stages/fountain-water";

// Bound the candidates by each stream first, then test the stone triangles on both faces.
function clearance(plan: Fountain) {
	const { position, index } = plan.body;
	const points = Array.from({ length: position.length / 3 }, (_, i) =>
		new Vector3().fromArray(position, 3 * i),
	);
	const faces = [];
	for (let i = 0; i < index.length; i += 3) {
		const a = points[index[i]!]!,
			b = points[index[i + 1]!]!,
			c = points[index[i + 2]!]!;
		faces.push({
			a,
			b,
			c,
			low: a.clone().min(b).min(c),
			high: a.clone().max(b).max(c),
		});
	}
	const hit = new Vector3(),
		ray = new Ray();
	for (const s of plan.streams) {
		const from = new Vector3(...s.from),
			to = new Vector3(...s.to);
		const min = from.clone().min(to).addScalar(-s.width),
			max = from.clone().max(to).addScalar(s.width);
		max.y += s.apex;
		const possible = faces.filter(
			({ low, high }) =>
				!(
					low.x > max.x ||
					high.x < min.x ||
					low.z > max.z ||
					high.z < min.z ||
					low.y > max.y ||
					high.y < min.y
				),
		);
		const path = s.samples ?? Array.from({ length: 33 }, (_, i) => i / 32);
		for (const edge of s.kind === "spill" ? [0, 0.5, -0.5] : [0]) {
			const point = (t: number) =>
				add(s.path(t), s.side, edge * flowWidth(s, t));
			for (let k = 1; k < path.length; k++) {
				ray.origin.set(...point(path[k - 1]!));
				ray.direction.set(...point(path[k]!)).sub(ray.origin);
				const distance = ray.direction.length();
				ray.direction.normalize();
				for (const { a, b, c } of possible) {
					if (
						ray.intersectTriangle(a, b, c, false, hit) &&
						hit.distanceTo(ray.origin) < distance &&
						hit.distanceTo(from) > 0.0001 &&
						hit.distanceTo(to) > 0.001
					)
						throw new Error(
							plan.values.style +
								" " +
								s.kind +
								" crosses stone at " +
								hit.toArray().join(","),
						);
				}
			}
		}
	}
}

function check(plan: Fountain) {
	expect(plan.streams.length).toBeGreaterThan(0);
	expect(plan.body.position.every(Number.isFinite)).toBe(true);
	for (const s of plan.streams) {
		expect(plan.pools).toContain(s.into);
		expect(s.rate).toBeGreaterThan(0);
		expect(s.seconds).toBeGreaterThan(0);
		expect(length(sub(s.path(0), s.from))).toBeLessThan(1e-7);
		expect(length(sub(s.path(1), s.to))).toBeLessThan(1e-7);
		expect(s.to[1]).toBeCloseTo(s.into.at[1], 6);
		expect(room(s.into, s.to)).toBeGreaterThanOrEqual(0);
		for (const t of [0, 0.25, 0.5, 0.75, 1]) {
			expect(s.path(t).every(Number.isFinite)).toBe(true);
			expect(flowWidth(s, t)).toBeGreaterThan(0);
		}
	}
	clearance(plan);
}
for (const style of styles)
	test(
		style + " lands within its receivers at both size limits",
		() => {
			const original = fountainPlan({ style }, 41);
			check(original);
			for (const make of [levels, running, spray]) {
				const g = make(original);
				for (const a of Object.values(g.attributes))
					expect(a.array.every(Number.isFinite)).toBe(true);
				g.dispose();
			}
			for (const k of ["least", "most"] as const) {
				const width = fountainValues({ style }).width[k];
				const schema = fountainValues({ style, width });
				for (const other of ["least", "most"] as const) {
					check(
						fountainPlan(
							{
								style,
								width,
								height: schema.height[other],
								tiers: schema.tiers[k],
								count: schema.count[other],
								flow: other === "least" ? 0.12 : 1.8,
								outline: schema.outline.of.at(-1),
								wind: schema.wind[k],
							},
							k === "least" ? 0 : 777,
						),
					);
				}
			}
			const dry = fountainPlan({ style, flow: 0 });
			expect(dry.streams).toHaveLength(0);
			expect(dry.body.position.length).toBe(original.body.position.length);
			expect(dry.figures).toEqual(original.figures);
		},
		15000,
	);
test("the park has a two-stage fall, four side spouts and a bronze angel", () => {
	const p = fountainPlan();
	expect(p.values.width).toBe(8.4);
	expect(p.pools).toHaveLength(3);
	expect(p.figures[0]?.name).toBe("angel");
	expect(p.streams.filter((f) => f.kind === "jet")).toHaveLength(4);
	for (const style of ["bethesda", "buckingham"])
		check(fountainPlan({ style, overflow: "veil", flow: 1.8, count: 24 }));
	const discharge = p.pools
		.slice(0, 2)
		.map((pool) =>
			p.streams.reduce(
				(q, f) => q + (f.into === pool && f.kind === "spill" ? f.rate : 0),
				0,
			),
		);
	expect(discharge[1]).toBeCloseTo(discharge[0]!, 8);
	const stone = fountainPlan({ material: "slate" });
	expect(stone.streams.map((s) => s.path(0.5))).toEqual(
		p.streams.map((s) => s.path(0.5)),
	);
	expect(stone.body.tint).not.toEqual(p.body.tint);
});
test("a garden can have an unbroken veil, different crowns and different nozzles", () => {
	for (const ornament of ["leaves", "bud", "angel"])
		check(fountainPlan({ style: "tiered", ornament, overflow: "veil" }));
	for (const ornament of ["rock", "urn"])
		check(fountainPlan({ style: "spring", ornament }));
	const spout = fountainPlan({ style: "wall", count: 1, ornament: "spout" });
	expect(spout.figures).toHaveLength(0);
	expect(spout.streams).toHaveLength(1);
	expect(fountainPlan({ style: "floor", count: 5 }).streams).toHaveLength(25);
	expect(fountainPlan({ style: "bellagio", count: 18 }).streams).toHaveLength(
		72,
	);
	expect(
		fountainPlan({ style: "geneva", wind: -1 }).streams[0]!.to[0],
	).toBeLessThan(0);
});
test("incompatible shapes, unsupported values and extreme proportions are rejected", () => {
	for (const values of [
		{ tiers: 4 },
		{ flow: NaN },
		{ style: "wall", ornament: "angel" },
		{ style: "ring", count: 7.5 },
		{ style: "steps", outline: "petal" },
		{ width: 1 },
		{ height: 20 },
		{ mystery: 1 },
	]) {
		expect(() => fountainPlan(values)).toThrow(RangeError);
	}
});
test("Trevi has one Oceanus and distinct poses in the niches, on the rocks and along the roof", () => {
	const plan = fountainPlan({ style: "trevi" });
	const names = plan.figures.map((it) => it.name);
	expect(names.filter((name) => name === "ocean")).toHaveLength(1);
	expect(new Set(names)).toEqual(
		new Set([
			"ocean",
			"abundance",
			"health",
			"laurel",
			"sheaf",
			"reins",
			"conch",
			"charger",
			"river",
		]),
	);
	const high = plan.values.height;
	const roof = plan.figures.filter((it) => it.foot[1] > 0.9 * high);
	expect(new Set(roof.map((it) => it.name)).size).toBe(4);
	expect(plan.streams.filter((it) => it.into === plan.pools[0])).toHaveLength(
		200,
	);
	expect(
		fountainPlan({ style: "buckingham" }).figures.every(
			(it) => it.name === "horse",
		),
	).toBe(true);
});
test("statuary is indexed, finite and normalized to the size of each mount", async () => {
	const trevi = fountainPlan({ style: "trevi" });
	for (const name of Object.keys(sculptures)) {
		const bytes = await Bun.file(
			new URL(
				"../src/parts/fountains/assets/fountain-" + name + ".glb",
				import.meta.url,
			),
		).bytes();
		const report = await validateBytes(bytes);
		expect(report.issues.messages.filter((m) => m.severity === 0)).toEqual([]);
		const model = await new NodeIO().readBinary(bytes);
		const prim = model.getRoot().listMeshes()[0]!.listPrimitives()[0]!;
		const v = prim.getAttribute("POSITION")!;
		if (trevi.figures.some((it) => it.name === name)) {
			const colour = prim.getAttribute("COLOR_0")!;
			expect(colour.getCount()).toBe(v.getCount());
			expect(colour.getMin([])[0]!).toBeLessThan(colour.getMax([])[0]!);
			expect(v.getMin([])[1]).toBeCloseTo(0, 2);
		}
		expect(v.getMax([])[1]!).toBeLessThan(1.08);
		expect(v.getMin([])[1]!).toBeGreaterThan(-0.03);
		expect(v.getMax([])[1]!).toBeGreaterThan(0.97);
		expect(prim.getIndices()?.getCount()).toBeGreaterThan(1000);
	}
});
