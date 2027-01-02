import { expect, test } from "bun:test";
import {
	houseStyles,
	type HouseStyle,
	type HouseValues,
	meshOf,
	norseHouse,
} from "../src/algorithms/norse-house";
import { add, cross, dot, sub, type V } from "../src/algorithms/vector";
import { randomOf } from "../src/algorithms/random";
import { stuffs, type Works, works } from "../src/algorithms/works";
import { aloneOf } from "./alone";

const styles = Object.keys(houseStyles) as HouseStyle[];
const corners = ({ position }: Works) =>
	Array.from(
		{ length: position.length / 3 },
		(_, i) => position.slice(i * 3, i * 3 + 3) as [number, number, number],
	);
const top = (box: Works) =>
	corners(box).reduce((most, [, y]) => Math.max(most, y), -Infinity);

test("each house stands within what it says that it takes up", () => {
	for (const style of styles)
		for (const seed of [1, 5, 40]) {
			const it = norseHouse({ style }, seed);
			const [x0, x1, z0, z1] = it.reach;
			for (const box of [it.frame, it.walls, it.roof, it.door, it.inside()]) {
				expect(meshOf(box).index.length).toBeGreaterThan(0);
				// (The box over a smoke hole stands on the ridge.)
				const outside = corners(box).filter(
					([x, y, z]) =>
						x < x0 - 0.01 ||
						x > x1 + 0.01 ||
						z < z0 - 0.01 ||
						z > z1 + 0.01 ||
						y > it.high + 0.9,
				);
				expect(outside).toEqual([]);
			}
			expect(it.high).toBeWithin(1.5, 6);
		}
});

/** The first thing in the way between two places: how far along it is, 0 to 1, and which way it looks. */
function met({ position, normal, index }: Works, from: V, to: V) {
	const way = sub(to, from);
	const three = (list: readonly number[], k: number): V => [
		list[index[k]! * 3]!,
		list[index[k]! * 3 + 1]!,
		list[index[k]! * 3 + 2]!,
	];
	let first: { t: number; looks: V } | undefined;
	for (let i = 0; i < index.length; i += 3) {
		const a = three(position, i);
		const e = sub(three(position, i + 1), a);
		const f = sub(three(position, i + 2), a);
		const p = cross(way, f);
		const flat = dot(e, p);
		if (Math.abs(flat) < 1e-9) continue;
		const s = sub(from, a);
		const u = dot(s, p) / flat;
		const q = cross(s, e);
		const v = dot(way, q) / flat;
		const t = dot(f, q) / flat;
		if (u < 0 || v < 0 || u + v > 1 || t <= 0 || t >= 1) continue;
		if (first && first.t < t) continue;
		first = {
			t,
			looks: add(
				three(normal, i),
				add(three(normal, i + 1), three(normal, i + 2)),
			),
		};
	}
	return first;
}
const shut = (box: Works, from: V, to: V) => met(box, from, to) !== undefined;
/** All of several boxes as one. */
function together(...boxes: Works[]) {
	const out = works();
	for (const own of boxes) {
		const first = out.position.length / 3;
		for (const v of own.position) out.position.push(v);
		for (const v of own.normal) out.normal.push(v);
		for (const v of own.look) out.look.push(v);
		for (const v of own.index) out.index.push(first + v);
	}
	return out;
}

test("walls and roofs look outward, and those of the room look into it", () => {
	for (const style of styles) {
		const it = norseHouse({ style }, 5);
		const middle = it.keep[0]!.at;
		const away: [unknown, number][] = [];
		const faces = (box: Works, from: V, to: V) => {
			const hit = met(box, from, to);
			if (hit && dot(hit.looks, sub(to, from)) > 0) away.push([from, hit.t]);
		};
		const outside = together(it.walls, it.roof);
		const room = it.inside();
		for (let k = 0; k < 28; k++) {
			const a = ((k + 0.3) / 28) * 2 * Math.PI;
			const [x, z] = [
				middle[0] + 14 * Math.cos(a),
				middle[1] + 14 * Math.sin(a),
			];
			for (const up of [0.6, 1.2])
				faces(outside, [x, up + 0.4, z], [middle[0], up, middle[1]]);
			faces(outside, [x, 9, z], [middle[0], it.high - 0.6, middle[1]]);
			for (const up of [-0.6, 0, 1.4, 6])
				faces(room, [middle[0], 1, middle[1] + 0.07], [x, 1 + up * 3, z]);
		}
		expect([style, away]).toEqual([style, []]);
	}
});

test("no hole is left in the roof over the door, nor under the eaves there", () => {
	const asked: HouseValues[] = [
		...styles.map((style) => ({ style })),
		{ style: "turf-hall", porch: false },
		{ style: "daub-house", porch: true, doorAt: 0.2 },
	];
	for (const values of asked) {
		const it = norseHouse(values, 3);
		const { door, wall, porch } = it.values;
		const out = together(it.walls, it.roof, it.door);
		// (Only what is near the door: there are many thousand triangles.)
		const near = (i: number) => {
			const at = out.index[i]! * 3;
			return Math.abs(out.position[at]!) < 4 && out.position[at + 2]! > -3;
		};
		out.index = out.index.filter((_, i) => near(i - (i % 3)));
		const open: V[] = [];
		// Straight down on it, wherever there is a wall or a room below; and level, over the lintel and beside it.
		for (let x = -1.437; x < 1.5; x += 0.13) {
			for (let z = -wall.thick - 1; z < 0.2; z += 0.11) {
				const hit = met(out, [x, 9, z], [x, 0.3, z]);
				const least = Math.abs(x) < door.wide / 2 ? door.high : wall.high - 0.1;
				if (!hit || 9 - 8.7 * hit.t < least) open.push([x, 0, z]);
			}
			// (One may look through a crack between two boards, but not a finger's breadth beside it too.)
			for (let y = door.high + 0.12; y < door.high + 0.4; y += 0.05)
				if (
					[x, x + 0.02].every(
						(at) => !shut(out, [at, y, 3], [at, y, -wall.thick - 0.6]),
					)
				)
					open.push([x, y, 0]);
		}
		// From the side, between the great roof and the small one's eaves.
		for (const side of porch ? [-1, 1] : [])
			for (let z = 0; z > -0.25; z -= 0.06) {
				const y = door.high + 0.12;
				if (!shut(out, [side * 3, y, z], [0, y, z])) open.push([side, y, z]);
			}
		expect([values, open]).toEqual([values, []]);
	}
});

test("a wall that goes round has no cleft where it closes", () => {
	const it = norseHouse({ style: "turf-hall" }, 23);
	const sod = stuffs.indexOf("sod");
	const { position, look, index } = it.walls;
	const name = (i: number) =>
		[0, 1, 2].map((k) => Math.round(position[i * 3 + k]! * 1e4)).join();
	const edges = new Map<string, number[]>();
	for (let i = 0; i < index.length; i++) {
		const [a, b] = [index[i]!, index[i % 3 === 2 ? i - 2 : i + 1]!];
		if (look[a * 4] !== sod) continue;
		const key = [name(a), name(b)].toSorted().join(" ");
		edges.set(key, [...(edges.get(key) ?? []), a]);
	}
	const { door, wall } = it.values;
	const open = [...edges.values()].filter(([a, ...more]) => {
		const [x, y] = [position[a! * 3]!, position[a! * 3 + 1]!];
		return (
			!more.length &&
			y > 0.2 &&
			y < wall.high - 0.3 &&
			Math.abs(x) > door.wide / 2 + 0.4
		);
	});
	expect(edges.size).toBeGreaterThan(1000);
	expect(open).toEqual([]);
});

test("every house that may be asked for can be drawn", () => {
	const chance = randomOf(17);
	const from = (a: number, b: number) => a + (b - a) * chance();
	for (let k = 0; k < 120; k++) {
		const long = from(2.4, 24);
		const door = { wide: from(0.5, 1.2), high: from(0.9, 2.4) };
		const aside = (door.wide / 2 + 0.71) / long;
		if (aside > 0.5) continue;
		const values: HouseValues = {
			style: styles[k % styles.length]!,
			long,
			wide: from(1.8, 9),
			bow: chance(),
			wall: { thick: from(0.08, 2.4), high: from(0.4, 3), lean: from(0, 25) },
			round: chance(),
			door,
			doorAt: from(aside, 1 - aside),
			pitch: from(15, 60),
			hip: chance(),
			bay: from(1, 6),
			porch: chance() < 0.5,
		};
		const it = norseHouse(values, k);
		for (const box of [it.frame, it.walls, it.roof, it.door, it.inside()])
			expect(() => meshOf(box)).not.toThrow();
		for (const { at } of [...it.plants.walls, ...it.plants.roof])
			if (!at.every(Number.isFinite)) throw new Error(JSON.stringify(values));
	}
});

test("one sees out of the room through a doorway as wide and as high as is asked for, and nowhere beside it", () => {
	for (const style of styles)
		for (const doorAt of [0.35, 0.5]) {
			const it = norseHouse({ style, doorAt }, 3);
			const { door, wall } = it.values;
			const [z0, z1] = [-wall.thick - 0.25, 0.6];
			const room = it.inside();
			const through = (x: number, y: number) =>
				!shut(room, [x, y, z0], [x, y, z1]);
			for (const across of [-0.4, 0, 0.4])
				for (const up of [0.2, 0.5, 0.88])
					expect([
						style,
						across,
						up,
						through(across * door.wide, up * door.high),
					]).toEqual([style, across, up, true]);
			for (const side of [-1, 1])
				expect(through(side * (door.wide / 2 + 0.3), 0.4)).toBe(false);
		}
});

test("the room is closed all round, but for the way in", () => {
	for (const style of styles) {
		const it = norseHouse({ style }, 3);
		const { door } = it.values;
		const room = it.inside();
		const from: V = [0.1, 0.9, it.keep[0]!.at[1] + 0.07];
		for (let up = 0.02; up < 1; up += 0.14)
			for (let k = 0; k < 40; k++) {
				const a = (k / 40) * 2 * Math.PI;
				const flat = Math.sqrt(1 - up * up);
				const way: V = [flat * Math.cos(a), up, flat * Math.sin(a)];
				if (shut(room, from, add(from, way, 30))) continue;
				// Where it goes out through the front of the wall.
				const t = -from[2] / way[2];
				expect(t).toBeGreaterThan(0);
				expect(Math.abs(from[0] + t * way[0])).toBeLessThan(door.wide / 2);
				expect(from[1] + t * way[1]).toBeLessThan(door.high + 0.05);
			}
	}
});

test("the walls grow from the ground to their full height", () => {
	const it = norseHouse({ style: "turf-hall" }, 5);
	const heights = [0.15, 0.4, 0.7, 1].map((share) => top(it.wallsUpTo(share)));
	expect(heights).toEqual(heights.toSorted((a, b) => a - b));
	expect(heights[0]!).toBeLessThan(0.6);
	expect(heights[3]!).toBeCloseTo(top(it.walls), 1);
	// (The posts of a house of clay stand before it is daubed.)
	const daubed = norseHouse({ style: "daub-house" }, 5);
	const loam = stuffs.indexOf("loam");
	const clay = [0.2, 0.6, 1].map((share) => {
		const { position, look } = daubed.wallsUpTo(share);
		return position.reduce(
			(most, y, i) =>
				i % 3 === 1 && look[((i - 1) / 3) * 4] === loam
					? Math.max(most, y)
					: most,
			0,
		);
	});
	expect(clay[0]!).toBeWithin(0.2, 0.5);
	expect(clay[1]!).toBeWithin(0.9, 1.2);
	expect(clay[2]!).toBeGreaterThan(daubed.values.wall.high);
});

test("after a thousand years there is a low bank where the walls were, and a gap where the door was", () => {
	const it = norseHouse({ style: "turf-hall" }, 5);
	const { long, wall } = it.values;
	const [x0, x1, z0] = it.reach;
	expect(it.remains(x0 - 5, z0 - 5)).toBe(0);
	const middle = it.keep[0]!.at[1];
	expect(it.remains(0, middle)).toBe(0);
	const front = [-long / 4, long / 4].map((x) => {
		let most = 0;
		for (let z = middle; z < 1; z += 0.1)
			most = Math.max(most, it.remains(x, z));
		return most;
	});
	for (const high of front) {
		expect(high).toBeGreaterThan(0.25);
		expect(high).toBeLessThan(wall.high / 2);
	}
	for (let z = -wall.thick; z < 0.5; z += 0.1)
		expect(it.remains(0, z)).toBeLessThan(0.02);
	expect(x1 - x0).toBeGreaterThan(long);
});

test("the same values and seed make the same house, also where there is nothing but the language", async () => {
	const alone = await aloneOf<{ norseHouse: typeof norseHouse }>("norse-house");
	for (const style of styles) {
		const here = norseHouse({ style }, 9);
		const there = alone.norseHouse({ style }, 9);
		for (const part of ["frame", "walls", "roof", "door"] as const)
			expect(there[part].position).toEqual(here[part].position);
		expect(there.plants).toEqual(here.plants);
		expect(norseHouse({ style }, 10).walls.position).not.toEqual(
			here.walls.position,
		);
	}
});

test("what cannot be is told of", () => {
	const wrong: [object, RegExp][] = [
		[{ style: "castle" }, /style is one of/],
		[{ long: 1 }, /long/],
		[{ wide: 20 }, /wide/],
		[{ pitch: 80 }, /pitch/],
		[{ doorAt: 0.02 }, /too near the corner/],
		[{ cover: "tin" }, /cover is/],
		[{ vents: [2] }, /vent/],
		[{ wall: { thick: 5, high: 1, lean: 0 } }, /thickness/],
	];
	for (const [values, why] of wrong)
		expect(() => norseHouse(values as HouseValues, 1)).toThrow(why);
	expect(() => norseHouse({}, Number.NaN)).toThrow(RangeError);
	expect(() => norseHouse({}, 1).wallsUpTo(2)).toThrow(RangeError);
});
