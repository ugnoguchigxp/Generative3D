import { expect, test } from "bun:test";
import { Box3, Triangle, Vector3 } from "three";
import {
	castleLayout,
	castleStyles,
	onApproach,
	riser,
	tread,
} from "../src/algorithms/edo/castle-layout";
import { landform, trails } from "../src/algorithms/edo/relief";
import { distanceOf } from "../src/algorithms/edo/castle-terrain";
import { odawaraDitches } from "../src/algorithms/edo/odawara";
import type { Built, P } from "../src/algorithms/house/pieces";
import type { V } from "../src/algorithms/vector";
import { bailey } from "../src/algorithms/edo/bailey";
import { stuffs } from "../src/algorithms/house/stuffs";
import { landmark, valuesOf } from "../src/algorithms/landmark";
import { keepPlan } from "../src/algorithms/landmark/japanese-castle";
import { understood } from "../src/algorithms/values";

const values = valuesOf("japanese-castle");
const styles = values.style.of;
test("eight plans fit their common platforms and connect facing walls at any span", () => {
	for (const [style, floors, count] of [
		["edo", [5], 0],
		["hirajiro", [5], 0],
		["late-edo", [3], 0],
		["himeji", [5, 3, 3, 3], 4],
		["osaka", [5], 0],
		["azuchi", [3], 0],
		["kumamoto", [3, 2], 1],
		["gifu", [3], 0],
	] as const)
		for (const span of [0.85, 1, 1.2]) {
			const plan = keepPlan(understood(values, { style, span }));
			expect(plan.keeps.map((t) => t.floors)).toEqual([...floors]);
			expect(plan.galleries.length).toBe(count);
			expect(!!plan.empty).toBe(style === "late-edo");
			if (plan.empty) {
				const { at, wide, deep, high } = plan.empty;
				const tower = plan.keeps[0]!;
				expect(tower.at[0] + tower.low[0] / 2).toBeLessThan(
					at[0] - wide / 2 - 0.42 * high,
				);
				expect(
					Math.abs(at[0] - plan.at[0]) + wide / 2 + 0.42 * high,
				).toBeLessThan(plan.wide / 2);
				expect(
					Math.abs(at[1] - plan.at[1]) + deep / 2 + 0.42 * high,
				).toBeLessThan(plan.deep / 2);
			}
			for (const tower of plan.keeps) {
				expect(
					Math.abs(tower.at[0] - plan.at[0]) + tower.low[0] / 2,
				).toBeLessThan(plan.wide / 2);
				expect(
					Math.abs(tower.at[1] - plan.at[1]) + tower.low[1] / 2,
				).toBeLessThan(plan.deep / 2);
			}
			for (const gallery of plan.galleries) {
				const axis = gallery.turn === 0 ? 0 : 1,
					cross = axis === 0 ? 1 : 0;
				expect(gallery.long).toBeGreaterThan(3);
				for (const side of [-1, 1]) {
					const end = gallery.at[axis] + (side * gallery.long) / 2;
					const joined = plan.keeps.filter(
						(t) =>
							Math.abs(t.at[axis] - (side * t.low[axis]) / 2 - end) < 1e-6 &&
							t.at[cross] === gallery.at[cross],
					);
					expect(joined.length).toBe(1);
				}
			}
		}
});

test("the four controls rebuild geometry, keeping the foot level and the coarser views lighter", () => {
	for (const style of styles) {
		const full = landmark("japanese-castle", { style }, 7);
		const medium = landmark("japanese-castle", { style }, 7, 1);
		const far = landmark("japanese-castle", { style }, 7, 0);
		expect(far.shape.index.length).toBeLessThan(medium.shape.index.length);
		expect(medium.shape.index.length).toBeLessThan(full.shape.index.length);
		for (const v of [full, medium, far]) {
			expect(v.shape.position.every(Number.isFinite)).toBe(true);
			expect(v.shape.normal.every(Number.isFinite)).toBe(true);
			expect(v.size[1]).toBeCloseTo(full.size[1], 1);
		}
		const build = (changes: Record<string, number>) =>
			landmark("japanese-castle", { style, ...changes }, 7, 0);
		expect(build({}).shape.position).toEqual(far.shape.position);
		expect(build({ base: 16 }).size[1]).toBeCloseTo(far.size[1] + 6, 4);
		expect(build({ height: 1.2 }).size[1]).toBeGreaterThan(far.size[1]);
		expect(build({ span: 1.2 }).size[0]).toBeGreaterThan(far.size[0]);
		expect(build({ pitch: 0.44 }).shape.position).not.toEqual(
			far.shape.position,
		);
		for (const span of [0.85, 1.2])
			for (const pitch of [0.44, 0.68]) {
				const { shape } = build({ span, pitch, height: 0.9, base: 6 });
				expect(
					shape.grain.every(Number.isFinite) &&
						shape.normal.every(Number.isFinite),
				).toBe(true);
				expect(
					shape.position.reduce(
						(low, p, i) => (i % 3 === 1 ? Math.min(low, p) : low),
						Infinity,
					),
				).toBe(0);
			}
	}
});
test("the Edo keep, empty plinth and fictional keep are separate models", () => {
	expect(values.style.usual).toBe("edo");
	expect(styles.length).toBe(8);
	const { shape, size } = landmark("japanese-castle", { style: "edo" }, 7);
	const older = landmark("japanese-castle", { style: "hirajiro" }, 7, 0);
	const later = landmark("japanese-castle", { style: "late-edo" }, 7, 1);
	expect(size[1]).toBeGreaterThan(older.size[1]);
	expect(older.size[1]).toBeGreaterThan(later.size[1]);
	const seeds = new Set<number>();
	let highest = -Infinity;
	for (let i = 0; i < shape.position.length; i += 3) {
		if (
			shape.look[i] === stuffs.indexOf("concrete") &&
			shape.position[i + 1]! < 10
		)
			seeds.add(shape.look[i + 1]!);
	}
	for (let i = 0; i < later.shape.position.length; i += 3) {
		const [x, y, z] = later.shape.position.slice(i, i + 3);
		if (x! > 0 && x! < 17 && z! > -12 && z! < 3)
			highest = Math.max(highest, y!);
	}
	expect(seeds.size).toBeGreaterThan(125);
	expect(highest).toBeCloseTo(15, 3);
});
test("the court leaves space outside the keep and meets both ends of the bridge", () => {
	const site = bailey({ width: 47, depth: 43 }, 7);
	if (site.kind !== "edo") throw new Error("missing Edo core");
	expect(site.water).toBeLessThan(0);
	expect(site.front).toBeGreaterThan(43 / 2 + 6);
	expect(site.shore - site.front).toBe(28);
	expect(site.shape.normal.every(Number.isFinite)).toBe(true);
	const deck = new Set<number>();
	const p = site.surroundings.position;
	for (let i = 0; i < p.length; i += 3) {
		if (
			Math.abs(p[i]! - (site.entrance + 3.05)) < 1e-5 &&
			Math.abs(p[i + 1]! - 0.025) < 1e-5
		)
			deck.add(p[i + 2]!);
	}
	expect(Math.min(...deck)).toBeCloseTo(site.front, 2);
	expect(Math.max(...deck)).toBeCloseTo(site.shore, 2);
});
function contains(ring: readonly P[], [x, z]: P) {
	let inside = false;
	for (let i = 0; i < ring.length; i++) {
		const [a, b] = ring[i]!,
			[u, v] = ring[(i + 1) % ring.length]!;
		if (b > z !== v > z && x < a + ((z - b) * (u - a)) / (v - b))
			inside = !inside;
	}
	return inside;
}

test("independent moats enclose the Edo wards before any tower is placed", () => {
	for (const style of ["edo", "late-edo"] as const) {
		const fixed = castleLayout({ style, width: 29, depth: 28 });
		if (fixed.kind !== "edo") throw new Error("missing Edo layout");
		const d = fixed.district;
		for (const ring of [d.core, d.west, d.grove, d.third, d.north]) {
			expect(
				ring.every((p) => contains(d.inner, p)),
				style,
			).toBe(true);
			for (const other of [d.core, d.west, d.grove, d.third, d.north])
				if (other !== ring)
					expect(
						ring.some((p) => contains(other, p)),
						style,
					).toBe(false);
		}
		expect(d.inner.every((p) => contains(d.outer, p))).toBe(true);
		expect(d.outer.every((p) => contains(d.field, p))).toBe(true);
		expect(contains(d.core, [0, fixed.keepZ])).toBe(true);
		expect(fixed.keepZ).toBeLessThan(0);
		expect(d.fromTown.at(-1)).toEqual(fixed.route[0]!);
		expect(onApproach(d.fromTown, d.toBridge)).toEqual(fixed.route[0]!);
		const longer = castleLayout({
			style,
			width: 29,
			depth: 28,
			streetLength: 96,
		});
		if (longer.kind !== "edo") throw new Error("missing Edo layout");
		expect(longer.district.toBridge - d.toBridge).toBe(36);
		expect(longer.district.outer).toEqual(d.outer);
	}
	const edo = castleLayout({ style: "edo", width: 47, depth: 43 });
	expect(edo.district).toEqual(
		castleLayout({ style: "late-edo", width: 48, depth: 39 }).district,
	);
	expect(edo.keepZ).toBeLessThan(-20);
	expect(edo.district.toBridge).toBe(451);
});

test("the two Edo gate openings, stair and porch stay on the path as the keep changes size", () => {
	for (const style of ["edo", "late-edo"] as const)
		for (const [span, base] of [
			[0.85, 6],
			[1, 10],
			[1.2, 16],
		] as const) {
			const { size } = landmark("japanese-castle", { style, span, base }, 7, 0);
			const c = castleLayout({
				style,
				width: Math.ceil(size[0]),
				depth: Math.ceil(size[2]),
			});
			if (c.kind !== "edo") throw new Error("missing Edo layout");
			expect(castleLayout({ style, width: 30, depth: 31 }).district).toEqual(
				c.district,
			);
			expect(c.keepZ - size[2] / 2).toBeGreaterThanOrEqual(-c.lip + 9);
			expect(c.side - size[0] / 2).toBeGreaterThanOrEqual(10);
			expect(c.lip - size[2] / 2).toBeGreaterThanOrEqual(10);
			expect(c.rise / riser).toBeCloseTo(1 + c.run / tread);
			expect(c.turn - c.lip - c.run).toBeGreaterThan(10);
			expect(onApproach(c.route, 28)).toEqual([c.entrance, 0, c.front]);
			expect(onApproach(c.route, 39)).toEqual([c.entrance, 0, c.turn]);
			expect(onApproach(c.route, 49)).toEqual([c.portal, 0, c.turn]);
			expect(onApproach(c.route, c.distance + 1)).toEqual([
				c.hallX,
				c.rise,
				c.hallZ + 11,
			]);
		}
});

// Shear the triangles into the local grade of the walk. Allow for the
// stair nosings, then test a continuous 1.3 m wide passage up to head height.
function obstruction(
	{ position, index }: Built,
	a: V,
	b: V,
	floor?: Uint8Array,
) {
	const run = Math.hypot(b[0] - a[0], b[2] - a[2]);
	const slope = (b[1] - a[1]) / run,
		dx = (b[0] - a[0]) / run,
		dz = (b[2] - a[2]) / run;
	const passage = new Box3(
		new Vector3(0, 0.23, -0.65),
		new Vector3(run, 2.05, 0.65),
	);
	const tri = new Triangle();
	const left = Math.min(a[0], b[0]) - 0.65,
		right = Math.max(a[0], b[0]) + 0.65;
	function corner(v: Vector3, i: number) {
		const k = index[i]! * 3,
			x = position[k]! - a[0],
			z = position[k + 2]! - a[2],
			t = x * dx + z * dz;
		v.set(t, position[k + 1]! - a[1] - slope * t, z * dx - x * dz);
	}
	for (let i = 0; i < index.length; i += 3) {
		// Most faces belong to distant defences. Reject those outside
		// the x interval before computing the full triangle intersection.
		const x0 = position[index[i]! * 3]!,
			x1 = position[index[i + 1]! * 3]!,
			x2 = position[index[i + 2]! * 3]!;
		if (Math.max(x0, x1, x2) < left || Math.min(x0, x1, x2) > right) continue;
		corner(tri.a, i);
		corner(tri.b, i + 1);
		corner(tri.c, i + 2);
		if (passage.intersectsTriangle(tri)) return tri;
		if (
			!floor ||
			Math.min(tri.a.y, tri.b.y, tri.c.y) > 0.22 ||
			Math.max(tri.a.y, tri.b.y, tri.c.y) < -0.22
		)
			continue;
		// Intersect the face with the centre plane. Mark every 10 cm bin
		// touched by the resulting tread or deck, allowing for plank joints.
		let lo = Infinity,
			hi = -Infinity;
		for (const [u, v] of [
			[tri.a, tri.b],
			[tri.b, tri.c],
			[tri.c, tri.a],
		] as const) {
			if (u.z > 0 === v.z > 0) continue;
			const t = u.z / (u.z - v.z),
				h = u.y + t * (v.y - u.y);
			if (Math.abs(h) > 0.22) continue;
			const x = u.x + t * (v.x - u.x);
			lo = Math.min(lo, x);
			hi = Math.max(hi, x);
		}
		if (hi > lo && hi > 0 && lo < run)
			floor.fill(1, Math.max(0, Math.floor(lo * 10)), Math.floor(hi * 10) + 1);
	}
}
test("open gates and planted courts leave the Edo approaches clear", () => {
	for (const style of ["edo", "late-edo"] as const) {
		const { size } = landmark("japanese-castle", { style }, 7, 0);
		const { shape, surroundings, route, district } = bailey(
			{ style, width: Math.ceil(size[0]), depth: Math.ceil(size[2]) },
			7,
		);
		expect(surroundings.position.every(Number.isFinite)).toBe(true);
		const path = district.fromTown;
		for (let i = 1; i < path.length; i++)
			expect(
				obstruction(surroundings, path[i - 1]!, path[i]!),
				style + " town " + i,
			).toBeUndefined();
		for (let i = 1; i < route.length; i++) {
			const a = route[i - 1]!,
				b = route[i]!;
			expect(
				obstruction(shape, a, b),
				style + " approach " + i,
			).toBeUndefined();
			if (i === 1)
				expect(
					obstruction(surroundings, a, b),
					style + " bridge",
				).toBeUndefined();
		}
	}
}, 60000);

test("the octagon in the Azuchi interpretation has eight wall directions", () => {
	const { shape: s } = landmark("japanese-castle", { style: "azuchi" }, 7);
	const sides = new Set<number>();
	for (let k = 0; k < s.position.length; k += 3) {
		if (s.tint[k] !== 0.69 || Math.abs(s.normal[k + 1]!) > 0.01) continue;
		const a = Math.atan2(s.normal[k]!, s.normal[k + 2]!);
		sides.add((Math.round((4 * a) / Math.PI) + 8) % 8);
	}
	expect(sides.size).toBe(8);
	expect(() => understood(values, { style: "unknown" })).toThrow(/style/);
	expect(() => landmark("japanese-castle", { pitch: Infinity })).toThrow(
		/pitch/,
	);
});

test("land, town and routes are independent of the tower, with eight distinct layouts", () => {
	const layouts = new Set<string>();
	for (const style of castleStyles) {
		const c = castleLayout({ style, width: 30, depth: 32 });
		layouts.add(JSON.stringify([...c.district.fromTown, ...c.route.slice(1)]));
		if (c.kind === "edo") continue;
		expect(castleLayout({ style, width: 39, depth: 37 })).toEqual(c);
		if (style !== "odawara") {
			for (const [span, base] of [
				[0.85, 6],
				[1.2, 16],
			] as const) {
				const { size } = landmark(
					"japanese-castle",
					{ style, span, base },
					7,
					0,
				);
				expect(
					castleLayout({
						style,
						width: Math.ceil(size[0]),
						depth: Math.ceil(size[2]),
					}),
				).toEqual(c);
			}
		}
		expect(c.primary.points).toEqual([
			...c.district.fromTown,
			...c.route.slice(1),
		]);
		expect(distanceOf(c.primary.points)).toBeCloseTo(
			c.district.toBridge + c.distance,
		);
		for (const relief of [0.9, 1, 1.1]) {
			const plan = castleLayout({
				style,
				width: 30,
				depth: 32,
				streetLength: 96,
				relief,
			});
			if (plan.kind !== "terrain") throw new Error(style);
			for (const { a, b, run } of trails(plan).legs) {
				expect(run, style).toBeGreaterThan(0);
				expect((b[1] - a[1]) / run, style).toBeLessThanOrEqual(0.56);
			}
			expect(plan.primary.points.at(-1)![1]).toBeCloseTo(plan.rise);
			if (style === "gifu") {
				expect(plan.moat).toHaveLength(0);
				expect(plan.branch?.points.at(-1)).toEqual(plan.primary.points.at(-1)!);
				expect(plan.branch?.names).toContain("谷道");
				expect(plan.primary.names).toContain("尾根の砦");
				expect(plan.rise).toBeCloseTo(125 * relief);
				expect(plan.keepZ + 37 / 2).toBeLessThan(
					plan.primary.points.at(-1)![2],
				);
			} else if (style === "odawara") {
				expect(
					contains(plan.perimeter, [92, plan.district.marketEnd + 96]),
				).toBe(true);
				expect(contains(plan.perimeter, [92, plan.primary.points[0]![2]])).toBe(
					false,
				);
				expect(plan.moat).toHaveLength(0);
				expect(plan.primary.names).toContain("馬出");
				expect(plan.branch?.names).toContain("障子堀の土橋");
				expect(plan.branch?.points.at(-1)![1]).toBe(51);
				expect(plan.wards).toHaveLength(17);
				for (const w of plan.wards)
					for (const point of w.rim) {
						expect(contains(plan.perimeter, point), w.name).toBe(true);
						for (const other of plan.wards)
							if (other !== w)
								expect(
									contains(other.rim, point),
									w.name + " / " + other.name,
								).toBe(false);
					}
			} else if (style === "azuchi") {
				const { cut } = landform(plan, trails(plan));
				for (const [x, z] of [
					[-285, 181],
					[231, 12],
					[87, -301],
					[0, 296],
				] as const)
					expect(cut(x, z)).toBeLessThan(plan.water);
				expect(cut(0, 330)).toBeGreaterThan(plan.water);
				expect(plan.bridges).toEqual([[0, 281, 30]]);
				for (const side of [-1, 1]) {
					const levels = plan.wards
						.filter(
							(w) =>
								w.name === "屋敷曲輪" && w.rim.every(([x]) => x * side > 0),
						)
						.map((w) => w.level);
					expect(new Set(levels).size).toBe(5);
				}
			}
		}
	}
	expect(castleStyles).toHaveLength(9);
	expect(layouts.size).toBe(8);
});

test("the three ridge cuts, the cells of the dry moat and the causeway are modelled in relief", () => {
	const site = castleLayout({ style: "odawara", width: 0, depth: 0 });
	if (site.kind !== "terrain") throw new Error("missing Odawara terrain");
	const { cut } = landform(site, trails(site));
	expect(odawaraDitches).toHaveLength(3);
	for (const line of odawaraDitches) {
		const [x, z] = line[2]!;
		const banks = (cut(x - 14, z) + cut(x + 14, z)) / 2;
		expect(banks - cut(x, z)).toBeGreaterThan(8);
	}
	const bottom = cut(-206, -24);
	expect(cut(-212, -24) - bottom).toBeGreaterThan(4);
	expect(cut(-206, -32) - bottom).toBeGreaterThan(4);
	expect(cut(-212, -55)).toBeCloseTo((43 + 32) / 2 - 0.52);
});

test("three-dimensional passages through the seven new sites including both routes at Gifu and Odawara", () => {
	const failures: string[] = [];
	for (const style of castleStyles) {
		if (style === "edo" || style === "late-edo") continue;
		const site = bailey({ style, width: 30, depth: 32 }, 7);
		if (site.kind !== "terrain") throw new Error(style);
		for (const part of ["shape", "surroundings"] as const) {
			const mesh = site[part];
			expect(
				mesh.position.every(Number.isFinite) &&
					mesh.normal.every(Number.isFinite),
				style,
			).toBe(true);
			for (const { a, b, name, run } of trails(site).legs) {
				const floor =
					part === "shape" && name !== "表通り"
						? new Uint8Array(Math.floor(run * 10))
						: undefined;
				const tri = obstruction(mesh, a, b, floor);
				if (!tri && floor?.includes(0))
					failures.push(
						[style, name, "missing floor", a, b, floor.indexOf(0) / 10].join(
							" ",
						),
					);
				if (tri)
					failures.push(
						[
							style,
							part,
							name,
							a,
							b,
							tri.a.toArray().map((x) => x.toFixed(2)),
						].join(" "),
					);
			}
		}
	}
	expect(failures).toEqual([]);
}, 120000);
