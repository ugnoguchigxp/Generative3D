import { expect, test } from "bun:test";
import { join } from "node:path";
import {
	americanCity,
	cityValues,
	DEPTH,
	WIDTH,
	type City,
} from "../src/algorithms/american-city";
import {
	carriageway,
	HALF,
	CROSS,
	DROP,
	RAMP,
	heightAt,
	subway,
	pole,
} from "../src/algorithms/american-city/street";
import { pavement } from "../src/algorithms/american-city/pavement";
import { streetscape } from "../src/algorithms/american-city/sidewalk";
import { cityShape } from "../src/algorithms/american-city/fronts";
import { under } from "../src/algorithms/american-city/sheds";
import { sidewalkSheds } from "../src/algorithms/american-city/scaffold";
import type { Worded } from "../src/algorithms/station";
import { built, point } from "../src/algorithms/house/pieces";
import { cornerPlan } from "../src/stages/american-city/plan";
import { readProp } from "../src/parts/models/read";
import { faultsOfProp } from "../scripts/models/check";
import { levelOf, stuffs, type Placed } from "../src/algorithms/nyc";
import { skins } from "../src/algorithms/nyc/kinds";
import { backOf } from "../src/algorithms/nyc/front";

const least = {
	avenue: 26,
	street: 20,
	door: 3,
	cornerFloors: 3,
	shopName: "",
};
const most = {
	avenue: 40,
	street: 30,
	door: 9,
	cornerFloors: 6,
	shopName: "W".repeat(28),
};
const bounds = ({ x, z, quarter, building: b }: Placed) => {
	const dx = (quarter % 2 ? b.depth : b.width) / 2,
		dz = (quarter % 2 ? b.width : b.depth) / 2;
	return { l: x - dx, r: x + dx, back: z - dz, front: z + dz };
};
function overlaps({ lots, shops, anchor, roads }: City) {
	const all = [
		...shops,
		...lots,
		{ building: anchor, quarter: 0, x: -WIDTH / 2, z: -DEPTH / 2 },
	];
	const boxes = all.map(bounds).sort((a, b) => a.l - b.l);
	for (const { x, z, building: b } of all) {
		if (
			b.width < 6 - 1e-6 ||
			b.depth < 12 - 1e-6 ||
			heightAt(roads, x, z) !== 0
		)
			return { x, z, b };
	}
	for (const [i, a] of boxes.entries()) {
		for (let j = i + 1; j < boxes.length; j++) {
			const b = boxes[j]!;
			if (b.l >= a.r - 1e-6) break;
			if (b.front > a.back + 1e-6 && b.back < a.front - 1e-6) return { a, b };
		}
	}
}

function walking(city: City) {
	const { roads, props, trees, door, walk } = city;
	const blocksLane = (obj: {
		x0: number;
		x1: number;
		z0: number;
		z1: number;
	}) =>
		walk.some(
			(lane) =>
				obj.x0 < lane.x1 &&
				obj.x1 > lane.x0 &&
				obj.z0 < lane.z1 &&
				obj.z1 > lane.z0,
		);
	const { marks, ways } = cornerPlan(city);
	for (const s of city.sheds) {
		if (s.outer - s.rear - 0.34 < 1.8 || s.ceiling < 3.2) return { s };
		for (const x of s.posts) {
			if (s.doors.some((d) => Math.abs(x - d) < 1.3))
				return { x, doors: s.doors };
			for (const z of [s.rear, s.outer]) {
				const [a, , b] = point(s.f, [x, 0, z]);
				if (
					heightAt(roads, a, b) !== 0 ||
					blocksLane({ x0: a - 0.17, x1: a + 0.17, z0: b - 0.17, z1: b + 0.17 })
				)
					return { a, b };
			}
		}
		for (const { x, z } of trees) if (under(s, x, z, 3.39)) return { x, z };
		for (const p of props)
			if (p.at[1] === 0 && under(s, p.at[0], p.at[2], 0.3)) return p;
	}
	const onGround = props.filter((p) => p.at[1] === 0);
	for (const [i, { occupied: p }] of onGround.entries()) {
		for (let j = 0; j < i; j++) {
			const q = onGround[j]!.occupied;
			if (q.x0 < p.x1 && p.x0 < q.x1 && q.z0 < p.z1 && p.z0 < q.z1)
				return { p, q };
		}
	}
	for (const {
		at: [x, y, z],
		name,
		occupied,
	} of props) {
		if (y < 2.1 && blocksLane(occupied)) return { name, occupied };
		if (y === 0 && heightAt(roads, x, z) !== 0) return { x, y, z, name };
		if (name === "crate" && (Math.abs(x - door) < 1.45 || z + 0.36 > 0.8))
			return { x, z, name };
	}
	for (const { x, z } of trees)
		if (
			heightAt(roads, x, z) !== 0 ||
			blocksLane({ x0: x - 0.51, x1: x + 0.51, z0: z - 0.51, z1: z + 0.51 })
		)
			return { x, z };
	// Sample each route and leave enough room for the second person at any other mark.
	for (const {
		between: [a, b],
		by = [],
	} of ways) {
		const path = [marks[a]!.at, ...by, marks[b]!.at];
		const others = Object.entries(marks).filter(
			([name]) => name !== a && name !== b,
		);
		for (let k = 1; k < path.length; k++) {
			const [x0, z0] = path[k - 1]!,
				[x1, z1] = path[k]!;
			const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) * 5);
			for (let j = 0; j <= n; j++) {
				const x = x0 + ((x1 - x0) * j) / n,
					z = z0 + ((z1 - z0) * j) / n;
				const onStreet = z >= 1.1 && z <= 2.9 && x <= 2.9;
				const onAvenue = x >= 1.1 && x <= 2.9 && z <= 2.9;
				if (!(onStreet || onAvenue) || heightAt(roads, x, z) !== 0)
					return { x, z, a, b };
				for (const [
					who,
					{
						at: [u, v],
					},
				] of others)
					if (Math.hypot(u - x, v - z) < 0.64) return { x, z, a, b, who };
			}
		}
	}
}
test.each([{}, least, most])(
	"the building sites, door and route stay clear for 100 seeds, %o",
	(values) => {
		for (let seed = 0; seed < 100; seed++) {
			const city = americanCity(
				{ ...values, district: cityValues.district.of[seed % 3] },
				seed,
			);
			expect(overlaps(city)).toBeUndefined();
			expect(walking(city)).toBeUndefined();
			expect(new Set(city.stores.map((s) => s.side)).size).toBe(4);
			expect(city.stores.every((s) => s.width > 5.5)).toBe(true);
			expect(city.anchor.floors).toBe(city.asked.cornerFloors);
			expect(city.anchor.ground).toBeGreaterThanOrEqual(3.55);
			expect(city.lots.filter((l) => l.lobby)).toHaveLength(1);
		}
	},
);
test("sidewalk sheds leave the pedestrian corridor open beneath the roof", () => {
	const city = americanCity({}, 41);
	expect(city.sheds).toHaveLength(2);
	expect(americanCity({ sheds: 1 }, 41).sheds).toEqual(city.sheds.slice(0, 1));
	const clear = americanCity({ sheds: 0 }, 41);
	expect(clear.sheds).toHaveLength(0);
	expect(clear.lots).toEqual(city.lots);
	expect(
		clear.trees.filter(
			({ x, z }) => !city.sheds.some((s) => under(s, x, z, 3.4)),
		),
	).toEqual(city.trees);
	expect(cityShape(clear).net.index).toHaveLength(0);
	for (const s of city.sheds) {
		const out = built(),
			net = built();
		sidewalkSheds(out, net, [], [s], "LINDEN ST");
		expect(net.index.length > 0).toBe(!s.avenue);
		for (const data of [...Object.values(out), ...Object.values(net)])
			expect(data.every(Number.isFinite)).toBe(true);
		// Even a diagonal crossing the lane would have one end either side of it.
		for (let k = 0; k < out.index.length; k += 3) {
			let low = Infinity,
				near = Infinity,
				far = -Infinity;
			for (let j = 0; j < 3; j++) {
				const i = 3 * out.index[k + j]!;
				const z =
					(out.position[i]! - s.f.at[0]) * s.f.z[0] +
					(out.position[i + 2]! - s.f.at[2]) * s.f.z[2];
				low = Math.min(low, out.position[i + 1]!);
				near = Math.min(near, z);
				far = Math.max(far, z);
			}
			if (low < 2.3 && far > s.rear + 0.18 && near < s.outer - 0.18)
				throw new Error("shed crosses the walking lane at triangle " + k / 3);
		}
	}
});
test("the stair opening reaches every tread, while the cart and kerb fixtures leave the turn clear", () => {
	for (const values of [least, {}, most, { avenue: 33.95 }]) {
		const city = americanCity({ ...values, streetName: "FULTON ST" }, 41);
		const { roads } = city;
		const { x0, x1, z0, z1, run, rise, steps } = subway(roads);
		const middle = (x0 + x1) / 2;
		const street = built();
		const lines: Worded[] = [];
		streetscape(street, lines, roads, city.asked.streetName);
		expect(lines.some((l) => l.words === "FULTON ST")).toBe(true);
		for (let i = 0; i < street.position.length; i += 3) {
			const x = street.position[i]!,
				y = street.position[i + 1]!,
				z = street.position[i + 2]!;
			if (
				y > 0.03 &&
				y < 2.1 &&
				city.walk.some((l) => x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1)
			)
				throw new Error(
					"street furniture intrudes into the walk at " + [x, y, z],
				);
		}
		const ground = built();
		pavement(ground, [], city);
		// A vertical line through each step must first hit its tread, not a slab stretched over the hole.
		const tops: number[] = Array(steps).fill(-Infinity);
		for (let i = 0; i < ground.index.length; i += 3) {
			const at = (j: number) => 3 * ground.index[i + j]!;
			const p = ground.position,
				a = at(0),
				b = at(1),
				c = at(2);
			const y = p[a + 1]!;
			if (y > 0 || ground.normal[a + 1]! < 0.999) continue;
			const x = [p[a]!, p[b]!, p[c]!],
				z = [p[a + 2]!, p[b + 2]!, p[c + 2]!];
			if (Math.min(...x) >= middle || Math.max(...x) <= middle) continue;
			for (let j = 0; j < steps; j++) {
				const v = z1 - (j + 0.5) * run;
				if (v <= Math.min(...z) || v >= Math.max(...z)) continue;
				const inside = (u: number, w: number) =>
					(p[w]! - p[u]!) * (v - p[u + 2]!) -
						(p[w + 2]! - p[u + 2]!) * (middle - p[u]!) <=
					1e-9;
				if (inside(a, b) && inside(b, c) && inside(c, a))
					tops[j] = Math.max(y, tops[j]!);
			}
		}
		for (let j = 0; j < steps; j++) {
			const z = z1 - (j + 0.5) * run;
			expect(tops[j]).toBeCloseTo(-(j + 1) * rise);
			expect(heightAt(roads, middle, z)).toBeCloseTo(tops[j]!);
			expect(heightAt(roads, x0 - 0.32, z)).toBe(0);
			expect(heightAt(roads, x1 + 0.32, z)).toBe(0);
		}
		expect(heightAt(roads, middle, z0 - 0.2)).toBe(0);
		expect(heightAt(roads, middle, z1 + 0.2)).toBe(0);
	}
});
test("each crossing spans the full road between opposed ramps and stays clear of the stop line", () => {
	for (const values of [{}, least, most, { avenue: 33.95, street: 24.25 }]) {
		const { roads, props } = americanCity(values, 41);
		for (const avenue of [true, false]) {
			const section = carriageway(roads, avenue);
			const along = avenue ? roads.street : roads.avenue;
			const across = avenue ? roads.avenue : roads.street;
			const bars = ((section.half - 0.32) * 2) / section.stripe;
			expect(bars).toBeCloseTo(Math.round(bars), 7);
			expect(section.stop - section.centre - HALF).toBeGreaterThan(0.21);
			const lights = props.filter(
				(p) => p.name === (avenue ? "walk" : "crossing-go"),
			);
			expect(lights).toHaveLength(4);
			for (const sign of [-1, 1])
				for (const edge of [-1, 1]) {
					const a = along * 0.5 + section.centre * sign,
						b = across * 0.5 + section.half * edge;
					const floor = (v: number) =>
						avenue ? heightAt(roads, v, a) : heightAt(roads, a, v);
					expect(floor(b)).toBeCloseTo(-DROP, 6);
					expect(floor(b - edge * section.half)).toBeCloseTo(-DROP, 6);
					expect(floor(b + RAMP * edge)).toBeCloseTo(0, 6);
				}
		}
	}
});
test("the ramps meet the road in both directions at all four corners", () => {
	for (const values of [{}, least, most]) {
		const { roads, props } = americanCity(values, 41);
		const { walkX, walkZ } = roads;
		for (const c of roads.corners) {
			const at = (x: number, z: number) =>
				heightAt(roads, c.x + c.sx * x, c.z + c.sz * z);
			for (const t of [0, 0.25, 0.5, 0.75, 1]) {
				expect(at(CROSS, walkZ - RAMP * t)).toBeCloseTo(-DROP * (1 - t), 6);
				expect(at(walkX - RAMP * t, CROSS)).toBeCloseTo(-DROP * (1 - t), 6);
			}
			const p = pole(roads, c);
			expect(
				props.some(
					({ name, at: [x, , z] }) =>
						name === "signal" &&
						Math.abs(x - p.x + p.arm * Math.cos(p.turn)) < 1e-6 &&
						Math.abs(z - p.z - p.arm * Math.sin(p.turn)) < 1e-6,
				),
			).toBe(true);
		}
		expect(heightAt(roads, roads.avenue / 2, roads.street / 2)).toBe(-DROP);
	}
});

test("only the signs change with the name, and both marks, the way and the camera follow the entrance", () => {
	const a = americanCity({}, 41),
		b = americanCity({ shopName: "WESTSIDE" }, 41);
	expect(a).toEqual(americanCity({}, 41));
	expect(a.lots).toEqual(b.lots);
	expect(a.props).toEqual(b.props);
	expect(
		cityShape(b).lines.filter((line) => line.words === "WESTSIDE"),
	).toHaveLength(2);
	const empty = cityShape(
		americanCity({ shopName: "", streetName: "", avenueName: "" }, 41),
	);
	expect(
		empty.lines.some(
			(l) => l.words === "" || l.words === "LINDEN ST" || l.words === "7 AVE",
		),
	).toBe(false);
	const plan = cornerPlan(a),
		other = plan.as!({ door: 8 });
	expect(plan.marks).toEqual(cornerPlan(americanCity({}, 72)).marks);
	expect(plan.ways).not.toEqual(other.ways);
	for (const name of ["shop-door", "shop-window"])
		expect(other.marks[name]!.at[0]).toBeCloseTo(plan.marks[name]!.at[0] - 2);
	expect(other.shots.medium.eye[0]).toBeCloseTo(plan.shots.medium.eye[0] - 2);
	expect(plan.ways).toHaveLength(10);
	expect(plan.marks.corner!.at[0] - plan.marks.approach!.at[0]).toBeCloseTo(24);
	expect(plan.marks.corner!.at[1] - plan.marks.avenue!.at[1]).toBeCloseTo(8);
	for (const bad of [
		{ sheds: -1 },
		{ sheds: 1.5 },
		{ sheds: 3 },
		{ door: 10 },
		{ street: 19 },
		{ avenue: 25 },
		{ cornerFloors: 3.5 },
		{ shopName: "x".repeat(29) },
		{ district: "missing" },
	])
		expect(() => americanCity(bad, 41)).toThrow();
});

test("glass is recessed to the NYC reveal depth, and the sky split doesn't restart the window pattern", () => {
	const city = americanCity({}, 41);
	const { blocks } = cityShape(city);
	const glass = new Set(["smoked", "grey", "blue", "pale"]);
	let split = false;
	const checked = new Set<string>();
	for (const [i, { building: b, near }] of city.lots.entries()) {
		const { mesh } = blocks[i]!;
		const { position, normal, extra, uv } = mesh;
		const wall = extra.look!.data,
			opening = extra.window!.data;
		const depth = backOf(skins[b.skin]);
		for (let j = 0; j < position.length / 3; j++) {
			if (!glass.has(stuffs[wall[4 * j]!]!)) continue;
			if (!near)
				throw new Error("distant geometry has individual window panes");
			const y = position[3 * j + 1]!,
				nx = normal[3 * j]!,
				nz = normal[3 * j + 2]!;
			const t = b.tiers.find((t) => levelOf(b, t.to) > y)!;
			const offset = nx
				? (nx > 0 ? t.x1 : t.x0) - position[3 * j]!
				: (nz > 0 ? t.z1 : t.z0) - position[3 * j + 2]!;
			const floor = uv![2 * j + 1]!;
			if (
				Math.abs(Math.abs(offset) - depth) > 1e-4 ||
				Math.abs(floor - (1 + (y - b.ground) / b.storey)) > 1e-4 ||
				!(opening[4 * j + 1]! > 0)
			)
				throw new Error(
					"reveal or window coordinates disagree with the wall at " + b.seed,
				);
			if (y === 26) split = true;
			checked.add(b.skin);
		}
	}
	expect(split).toBe(true);
	expect(checked.has("curtain") && checked.has("brick")).toBe(true);
});

test("the two glass faces meet at the corner and every drawn triangle has coordinates", () => {
	for (const values of [
		{},
		{ ...least, district: "loft" },
		{ ...most, district: "office" },
	]) {
		const { shape, panes, blocks } = cityShape(americanCity(values, 41));
		const surfaces = new Set<number>();
		for (const {
			mesh: { extra, uv, index },
		} of blocks) {
			const panes = extra.window!.data;
			expect(uv!.every(Number.isFinite) && panes.every(Number.isFinite)).toBe(
				true,
			);
			for (let i = 0; i < index.length; i += 3) {
				const width = panes[4 * index[i]! + 1]!;
				if (
					width !== panes[4 * index[i + 1]! + 1] ||
					width !== panes[4 * index[i + 2]! + 1]
				)
					throw new Error("inconsistent surface within a triangle");
				if (width < 0) surfaces.add(width);
			}
		}
		expect(surfaces).toEqual(new Set([-1, -2, -3]));
		for (const mesh of [shape, panes]) {
			const n = mesh.position.length / 3;
			expect(n).toBeGreaterThan(0);
			expect(mesh.index.every((i) => i >= 0 && i < n)).toBe(true);
			for (const data of Object.values(mesh))
				expect(data.every(Number.isFinite)).toBe(true);
		}
		expect(panes.normal.some((v, i) => i % 3 === 2 && v > 0.99)).toBe(true);
		expect(panes.normal.some((v, i) => i % 3 === 0 && v > 0.99)).toBe(true);
	}
});

test("the actual drawn models stay within their reserved space at every rotation", async () => {
	const { props } = americanCity({}, 41);
	for (const name of new Set(props.map((p) => p.name))) {
		const part = ["fireplug", "signal", "walk", "crossing-go"].includes(name)
			? "american-city"
			: "town";
		const bytes = await Bun.file(
			join(import.meta.dir, "../src/parts", part, "assets", name + ".glb"),
		).arrayBuffer();
		const model = await readProp(name, bytes);
		for (const item of props.filter((p) => p.name === name)) {
			const mesh = model.near
				.clone()
				.rotateY(item.turn)
				.translate(...item.at);
			mesh.computeBoundingBox();
			const { min, max } = mesh.boundingBox!;
			const { x0, x1, z0, z1, top } = item.occupied;
			expect(
				min.x >= x0 - 1e-5 &&
					max.x <= x1 + 1e-5 &&
					min.z >= z0 - 1e-5 &&
					max.z <= z1 + 1e-5 &&
					max.y <= top + 1e-5,
			).toBe(true);
			expect(min.y).toBeCloseTo(item.at[1], 2);
			mesh.dispose();
		}
		for (const mesh of Object.values(model)) mesh.dispose();
	}
});
test.each(["fireplug", "signal", "walk", "crossing-go"])(
	"%s carries three nearby to distant shapes and an attachment point at ground or back",
	async (name) => {
		const bytes = await Bun.file(
			join(import.meta.dir, "../src/parts/american-city/assets", name + ".glb"),
		).bytes();
		const model = await readProp(name, bytes.slice().buffer);
		expect(await faultsOfProp(bytes, model)).toEqual([]);
		for (const mesh of Object.values(model)) {
			mesh.computeBoundingBox();
			const { min, max } = mesh.boundingBox!;
			expect(min.y).toBeCloseTo(0, 2);
			if (name !== "fireplug") expect(min.z).toBeCloseTo(0, 2);
			expect(max.y).toBeGreaterThan(0.5);
			expect(max.y).toBeLessThan(1.1);
			mesh.dispose();
		}
	},
);
