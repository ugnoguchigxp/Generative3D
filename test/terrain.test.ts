import { expect, test } from "bun:test";
import { wideKinds } from "../src/algorithms/terrain/wide";
import {
	type Terrain,
	terrain,
	terrainKinds,
	type TerrainKind,
} from "../src/algorithms/terrain";
import { aloneOf } from "./alone";

const shoreKinds = ["fjord-farm", "strand", "skerry"] as const;
/** Each place of a grid, so many metres apart. */
function* grid(half: number, each: number) {
	for (let z = -half; z <= half; z += each)
		for (let x = -half; x <= half; x += each) yield [x, z] as const;
}
const heights = (it: Terrain, half = 24, each = 1.7) =>
	[...grid(half, each)].map(([x, z]) => it.height(x, z));

test("the land under the castles is what it was before it had this name", () => {
	const known: Record<(typeof wideKinds)[number], string> = {
		flat: "24230bf92c0613c6",
		hill: "e310c5824ff14a5e",
		spur: "86536751f11630ce",
		crag: "38d80a8835beb0ed",
		lake: "7e4f01801bff4e93",
		ridge: "56d13cf550d5e6ca",
	};
	for (const kind of wideKinds) {
		const out: number[] = [];
		for (const seed of [1, 7, 41])
			for (const relief of [0.7, 1.2]) {
				const { height } = terrain({ kind, relief }, seed);
				for (let j = -20; j <= 20; j++)
					for (let i = -20; i <= 20; i++)
						out.push(Math.round(height(i * 17.3, j * 17.3) * 1e6) / 1e6);
			}
		const bytes = Buffer.from(Float64Array.from(out).buffer);
		expect([kind, Bun.hash(bytes).toString(16)]).toEqual([kind, known[kind]]);
	}
});

test("the river behind a crag has water in it all the way, and the rock stands on dry ground", () => {
	for (const seed of [1, 7, 23, 41]) {
		const { height, water } = terrain({ kind: "crag" }, seed);
		for (let x = -170; x <= 170; x += 10) {
			const across = Array.from({ length: 90 }, (_, i) => height(x, -175 + i));
			expect(Math.min(...across)).toBeLessThan(water - 2);
		}
		expect(height(0, 0)).toBeGreaterThan(water + 20);
	}
});

test("the same values and seed make the same ground, also where there is nothing but the language", async () => {
	const alone = await aloneOf<{ terrain: typeof terrain }>("terrain");
	for (const kind of shoreKinds) {
		const here = terrain({ kind }, 11);
		const there = alone.terrain({ kind }, 11);
		expect(heights(there)).toEqual(heights(here));
		expect(heights(terrain({ kind }, 12))).not.toEqual(heights(here));
		const area = { wide: 12, deep: 12 };
		expect(there.plants(area, 0.4)).toEqual(here.plants(area, 0.4));
		expect(there.boulders(area)).toEqual(here.boulders(area));
	}
});

test("what covers the ground comes to one, and the sea bed has no grass", () => {
	for (const kind of terrainKinds) {
		const it = terrain({ kind }, 5);
		for (const [x, z] of grid(22, 3.1)) {
			const cover = it.cover(x, z);
			const shares = Object.values(cover);
			expect(shares.reduce((a, b) => a + b)).toBeCloseTo(1, 6);
			expect(Math.min(...shares)).toBeGreaterThanOrEqual(0);
			if (it.height(x, z) < it.water - 0.6)
				expect(cover.turf).toBeLessThan(0.1);
		}
	}
});

test("a shore has land and water, as far off as is asked for", () => {
	/** How far to the back the land goes on. */
	const edge = (it: Terrain) => {
		for (let z = 0; z > -80; z -= 0.2)
			if (it.height(0, z) < it.water) return -z;
		throw new Error("no water at the back");
	};
	for (const kind of ["fjord-farm", "strand"] as const) {
		const [near, far] = [14, 26].map((away) =>
			edge(terrain({ kind, away }, 5)),
		) as [number, number];
		expect(far - near).toBeGreaterThan(9);
		expect(far - near).toBeLessThan(15);
	}
	const isle = terrain({ kind: "skerry", across: 24 }, 5);
	expect(isle.height(0, 0)).toBeGreaterThan(isle.water + 0.5);
	for (let k = 0; k < 24; k++) {
		const a = (k / 24) * 2 * Math.PI;
		const [x, z] = [22 * Math.cos(a), 22 * Math.sin(a)];
		expect(isle.height(x, z)).toBeLessThan(isle.water);
	}
});

test("a level place is level, nothing grows where that is asked for, and a way is worn into the turf", () => {
	const keep = [{ at: [2, 1], long: 8, wide: 5, clear: true }] as const;
	const ways = [
		{
			points: [
				[-9, 6],
				[-3, 6],
			],
			wide: 0.9,
		},
	] as const;
	const it = terrain({ kind: "fjord-farm", hummocks: 1, keep, ways }, 9);
	const on: number[] = [];
	for (let x = -1.5; x <= 5.5; x += 0.5)
		for (let z = -1; z <= 3; z += 0.5) on.push(it.height(x, z));
	expect(Math.max(...on) - Math.min(...on)).toBeLessThan(0.12);
	const inside = it
		.plants({ at: [2, 1], wide: 14, deep: 10 }, 0.2)
		.filter(
			({ at: [x, , z] }) => Math.abs(x - 2) < 3.9 && Math.abs(z - 1) < 2.4,
		);
	expect(inside).toHaveLength(0);
	const trodden = [-8, -7, -6, -5, -4].map((x) => it.cover(x, 6).trodden);
	expect(Math.max(...trodden)).toBeGreaterThan(0.4);
	expect(it.cover(-6, 9).trodden).toBeLessThan(0.05);
});

test("what cannot be is told of", () => {
	const wrong: [object, RegExp][] = [
		[{ kind: "moor" }, /kind is one of/],
		[{ kind: "strand", relief: 9 }, /relief/],
		[{ kind: "strand", hummocks: -1 }, /hummocks/],
		[{ kind: "strand", across: 20 }, /skerry/],
		[{ kind: "skerry", away: 20 }, /farm or a strand/],
		[{ kind: "strand", away: 2 }, /away/],
		[{ kind: "strand", keep: [{ at: [0, 0], long: 0, wide: 1 }] }, /length/],
		[{ kind: "strand", ways: [{ points: [[0, 0]], wide: 1 }] }, /places along/],
	];
	for (const [values, why] of wrong)
		expect(() => terrain(values as { kind: TerrainKind }, 1)).toThrow(why);
	expect(() => terrain({ kind: "strand" }, 0.5)).toThrow(RangeError);
	const it = terrain({ kind: "strand" }, 1);
	expect(() => it.plants({ wide: 100, deep: 100 }, 0.02)).toThrow(RangeError);
});
