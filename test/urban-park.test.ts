import { expect, test } from "bun:test";
import { urbanPark, type Park } from "../src/algorithms/urban-park";
import {
	junction,
	level,
	walk,
	street,
	terrace,
	roadHeight,
} from "../src/algorithms/urban-park/land";
import { HALF } from "../src/algorithms/bridge";
import { DROP } from "../src/algorithms/american-city/street";
import { field } from "../src/stages/urban-park/meshes";
import {
	masonry,
	neighbourhood,
} from "../src/algorithms/urban-park/architecture";

function follow(p: Park) {
	const { links, loop } = p.system;
	// Reach every gate, clearing and shore from the street, in either direction along each edge.
	const reached = new Set<string>(["gate"]);
	for (let j = 0; j < links.length; j++)
		for (const { from, to } of links) {
			if (reached.has(from)) reached.add(to);
			if (reached.has(to)) reached.add(from);
		}
	expect([...reached].sort()).toEqual(Object.keys(p.pins).sort());
	expect(loop.points.at(-1)).toEqual(loop.points[0]!);
	let steepest = 0,
		wet = 0;
	for (const path of links) {
		expect(path.points[0]).toEqual(p.pins[path.from]);
		const end = path.at(path.length);
		expect(end.x).toBeCloseTo(p.pins[path.to][0], 6);
		expect(end.z).toBeCloseTo(p.pins[path.to][1], 6);
		const steps = Math.ceil(path.length / 0.25),
			step = path.length / steps;
		let previous = 0;
		for (let i = 0; i <= steps; i++) {
			const { x, z, dx, dz } = path.at(i * step);
			const y = p.groundAt(x, z);
			if (i) steepest = Math.max(steepest, Math.abs(y - previous) / step);
			previous = y;
			for (const d of [-0.5, 0, 0.5]) {
				const u = x + dz * path.width * d,
					v = z - dx * path.width * d;
				if (p.groundAt(u, v) <= p.waterAt(u, v)) wet++;
			}
		}
	}
	expect(steepest).toBeLessThanOrEqual(0.05);
	expect(wet).toBe(0);
	const { deck } = p.crossingBridge;
	expect(p.waterAt(p.bx, p.bz)).toBe(level);
	expect(p.bedAt(p.bx, p.bz)).toBeLessThan(level);
	for (const x of [p.bx - HALF, p.bx, p.bx + HALF]) {
		expect(p.groundAt(x, p.bz)).toBeCloseTo(deck.at(0), 6);
		for (const side of [-1, 1]) {
			const z = p.bz + side * deck.long;
			expect(p.groundAt(x, z + side * 0.001)).toBeCloseTo(
				deck.at(deck.long),
				3,
			);
		}
	}
}

function clear(p: Park) {
	const off = (it: { x: number; z: number }) => p.pathAt(it.x, it.z);
	expect(Math.min(...p.trees.map(off))).toBeGreaterThan(2);
	expect(
		p.trees.some((it) => p.clearing(it.x, it.z) < 0.87 || p.sight(it.x, it.z)),
	).toBe(false);
	expect(p.rocks.some((it) => off(it) < 0.77 * it.size + 1.25)).toBe(false);
	for (const [i, a] of p.fittings.entries()) {
		expect(off(a)).toBeGreaterThanOrEqual(a.kind === "bench" ? 0.48 : 0.26);
		expect(
			p.fittings
				.slice(i + 1)
				.some((b) => Math.hypot(a.x - b.x, a.z - b.z) < 1.53),
		).toBe(false);
	}
	const [x, z] = p.view.water;
	let space = Infinity;
	for (let i = 0; i <= 100; i++) {
		const t = i / 100;
		space = Math.min(
			space,
			1.6 * (1 - t) +
				0.5 * t -
				p.bedAt(x + (p.bx - x) * t, z - 2 + (p.bz - z + 2) * t),
		);
	}
	expect(space).toBeGreaterThan(0.1);
}
for (const layout of ["balanced", "meadow", "woodland"] as const) {
	test(
		layout +
			" keeps a dry walking width at both size limits and on a fractional grid",
		() => {
			for (const [seed, width, length, lake, bridge] of [
				[41, 320, 480, 1, "iron"],
				[6, 420, 640, 0.8, "stone"],
				[23, 280, 420, 1.2, "iron"],
				[9, 325.63, 486.23, 0.8, "stone"],
			] as const) {
				const p = urbanPark(
					{ layout, width, length, lake, bridge, trees: 1.5, benches: 1.5 },
					seed,
				);
				follow(p);
				clear(p);
			}
		},
	);
}
test("seats and bridge style leave the route, skyline and planting intact", () => {
	const a = urbanPark({ benches: 0.5 }),
		b = urbanPark({ benches: 1.5, bridge: "stone" }),
		c = urbanPark({ benches: 0.5 });
	expect(a.fittings).toEqual(c.fittings);
	expect(a.fittings.length).toBeLessThan(b.fittings.length);
	expect(a.crossingBridge.shape.index.length).not.toBe(
		b.crossingBridge.shape.index.length,
	);
	expect(a.trees).toEqual(b.trees);
	expect(a.plots).toEqual(b.plots);
	expect(a.system.links.map((e) => e.points)).toEqual(
		b.system.links.map((e) => e.points),
	);
	expect(a.grid.heights).toEqual(b.grid.heights);
	expect(urbanPark({}, 42).system.forest.points).not.toEqual(
		a.system.forest.points,
	);
});
test("ground heights follow the drawn triangle, kerb ramps and steps", () => {
	const p = urbanPark();
	const { ground, lake } = field(p);
	const positions = ground.getAttribute("position"),
		indices = ground.getIndex()!;
	let error = 0;
	for (let j = 0; j < indices.count; j += 291) {
		let x = 0,
			y = 0,
			z = 0;
		for (let k = j; k < j + 3; k++) {
			const i = indices.getX(k);
			x += positions.getX(i) / 3;
			y += positions.getY(i) / 3;
			z += positions.getZ(i) / 3;
		}
		error = Math.max(error, Math.abs(y - p.bedAt(x, z)));
	}
	expect(error).toBeLessThan(1e-5);
	expect(lake.getIndex()!.count).toBeGreaterThan(1000);
	ground.dispose();
	lake.dispose();
	expect(roadHeight(0, walk)).toBe(-DROP);
	expect(roadHeight(0, street - walk)).toBeCloseTo(-DROP, 6);
	expect(p.groundAt(0, p.h)).toBe(0);
	expect(p.groundAt(4, terrace.z)).toBeCloseTo(terrace.n * terrace.rise);
	const built = masonry(p);
	expect(built.out.position.every(Number.isFinite)).toBe(true);
	expect(built.lines.map((l) => l.words)).toContain("LINDEN  PARK");
});
test("only the far side of the crossing has storefronts and a sidewalk shed", () => {
	const p = urbanPark();
	const corner = neighbourhood(p);
	expect(corner.net.index.length).toBeGreaterThan(0);
	expect(corner.panes.index.length).toBeGreaterThan(0);
	expect(corner.displays.some((d) => d.name === "produce")).toBe(true);
	expect(
		corner.displays.every(
			(d) => corner.home.at[2] - d.at[2] >= p.h + street - walk,
		),
	).toBe(true);
	expect(
		corner.groups.some((g) => Math.abs(g.x) < p.w && Math.abs(g.z) < p.h),
	).toBe(false);
	expect(p.groundAt(junction, p.h + street + 4)).toBe(-DROP);
});
test("invalid dimensions, styles and unrecognised options fail early", () => {
	for (const bad of [
		{ lake: 1.21 },
		{ trees: 0 },
		{ width: NaN },
		{ layout: "central" },
		{ bridge: "draw" },
		{ size: 160 },
	]) {
		expect(() => urbanPark(bad)).toThrow(RangeError);
	}
});
