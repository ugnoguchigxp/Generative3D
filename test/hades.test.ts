/** The town of Hades: that it is the same for the same seed, that one can walk from the boat to the thrones, and that its rivers run down and into each other. */
import { describe, expect, test } from "bun:test";
import { views, viewNames } from "../src/algorithms/hades/views";
import { hades, hadesValues, type HadesValues } from "../src/algorithms/hades";
import { ferry, mooring } from "../src/algorithms/hades/ferry";
import { field, lampPicture } from "../src/algorithms/hades/lamps";
import {
	edgeOf,
	fireAt,
	landAt,
	outlet,
	river,
	spout,
	step,
	styx,
	styxAt,
	tartarus,
	terrace,
	town,
} from "../src/algorithms/hades/plan";
import { entering, onWay, procession } from "../src/algorithms/hades/walk";
import type { Built } from "../src/algorithms/house/pieces";
import { merged, skinOf } from "../src/algorithms/skin";

const usual = hades();
const hashOf = ({ position, tint, index }: Built) =>
	[position, tint, index].map((list) => Bun.hash(Float64Array.from(list)));
const marks = (it: ReturnType<typeof hades>) => ({
	pieces: it.pieces.map(({ shape }) => hashOf(shape)),
	rock: [it.cave.roof, it.cave.drips, it.cave.land, it.dog].map(
		({ position }) => Bun.hash(position),
	),
	trees: it.trees,
	flowers: it.flowers,
	souls: it.souls,
	lit: Bun.hash(it.lit.data),
});
const LONG = 30_000;

describe("what it is made from", () => {
	test(
		"is the same for the same seed, and another for another",
		() => {
			const own = marks(usual);
			// (Another one between them: the rock is made anew too.)
			const other = marks(hades({}, 42));
			expect(marks(hades())).toEqual(own);
			expect(other.pieces).not.toEqual(own.pieces);
			expect(other.rock).not.toEqual(own.rock);
			expect(other.trees).not.toEqual(own.trees);
		},
		LONG,
	);
	test(
		"takes no value that it cannot build with, and any whole number as its seed",
		() => {
			for (const [name, { least, most }] of Object.entries(hadesValues))
				for (const v of [least - 0.01, most + 0.01, NaN])
					expect(() => hades({ [name]: v })).toThrow();
			expect(() => hades({}, 0.5)).toThrow();
			expect(hades({}, -10).pieces.length).toBe(usual.pieces.length);
		},
		LONG,
	);
	test(
		"every number is finite, and every corner is one that there is",
		() => {
			const { roof, drips, land } = usual.cave;
			const shapes = [
				...usual.pieces.flatMap(({ shape, fine }) => [
					shape,
					...(fine ? [fine()] : []),
				]),
				usual.boat,
				roof,
				drips,
				land,
				usual.dog,
			];
			for (const { position, normal, index } of shapes) {
				expect(position.length).toBeGreaterThan(0);
				expect(
					position.every(Number.isFinite) && normal.every(Number.isFinite),
				).toBe(true);
				const many = position.length / 3;
				expect(index.every((i) => i >= 0 && i < many)).toBe(true);
			}
			expect(usual.lit.data.every(Number.isFinite)).toBe(true);
		},
		LONG,
	);
	test(
		"its values change what they are named after",
		() => {
			const least = (name: keyof HadesValues) =>
				hades({ [name]: hadesValues[name].least });
			const [asleep, bare, alone] = [
				least("lamps"),
				least("green"),
				least("souls"),
			];
			expect([asleep.lamps.length, asleep.fires.length]).toEqual([0, 0]);
			expect(asleep.lit.data.every((v) => v === 0)).toBe(true);
			expect(bare.trees.length).toBeLessThan(usual.trees.length);
			expect(bare.flowers.length).toBeLessThan(usual.flowers.length);
			expect(alone.souls).toHaveLength(0);
			expect(usual.lamps.length).toBeGreaterThan(200);
		},
		LONG,
	);
});

describe("on foot", () => {
	for (const [name, way] of [
		["from the pier to the terrace", procession],
		["and on to the thrones", entering],
	] as const)
		test(`${name}, no step is higher than 15 cm and nothing is in the way`, () => {
			const { whole } = onWay(way, 0);
			let last: number | undefined;
			for (let s = 0; s <= whole; s += 0.05) {
				const [x, z] = onWay(way, s).at;
				const y = usual.floorAt(x, z);
				if (y === undefined || !usual.free(x, z))
					throw new Error(`shut at ${x.toFixed(2)}, ${z.toFixed(2)}`);
				if (last !== undefined && Math.abs(y - last) > 0.1501)
					throw new Error(
						`a step of ${(y - last).toFixed(2)} m at ${x.toFixed(2)}, ${z.toFixed(2)}`,
					);
				last = y;
			}
		});
	test("it is 312 steps up", () =>
		expect(terrace.y / step.rise).toBeCloseTo(312, 6));
	test("walls, water, fire and rock let nobody in", () => {
		const { x, z } = tartarus;
		const wall = usual.blocks.find(
			({ low, high }) => low === town.rise && high > 3,
		)!;
		for (const [u, v] of [
			[-30, 200],
			[x, z],
			[x + (tartarus.island + tartarus.bank) / 2, z],
			[styx.way[2][0], styx.way[2][1]],
			[-320, 60],
			[wall.x + wall.wide / 2, wall.z + wall.deep / 2],
			// The rock on either side of the hall, the walls of the great stair, bowls of fire, a column and a door of the gate, a
			// door of the hall, and stones that stand on the meadow.
			[30, -60],
			[40, -99],
			[4.76, 137],
			[-4.76, 95],
			[13.6, -5],
			[85.3, 165.8],
			[82.52, 166.95],
			[81.83, 163],
			[2.8, -27],
			[-84, 336],
		] as const)
			expect([u, v, usual.free(u, v)]).toEqual([u, v, false]);
	});
	test("no wall of the town goes through anybody who may stand there", () => {
		const through: string[] = [];
		for (const { name, shape } of usual.pieces) {
			const { position: p, index } = shape;
			for (let t = 0; t < index.length; t += 3) {
				const [a, b, c] = [0, 1, 2].map((k) => {
					const i = index[t + k]! * 3;
					return [p[i]!, p[i + 1]!, p[i + 2]!];
				}) as [number[], number[], number[]];
				const [u, v] = [b, c].map((q) => q.map((n, k) => n - a[k]!)) as [
					number[],
					number[],
				];
				const up = u[2]! * v[0]! - u[0]! * v[2]!;
				const wide = Math.hypot(
					u[1]! * v[2]! - u[2]! * v[1]!,
					up,
					u[0]! * v[1]! - u[1]! * v[0]!,
				);
				if (!wide || Math.abs(up / wide) > 0.5) continue;
				const many = Math.min(30, Math.ceil(Math.sqrt(wide / 2) / 0.4) + 1);
				for (let i = 0; i <= many; i++)
					for (let k = 0; k <= many - i; k++) {
						const [x, y, z] = a.map(
							(n, j) => n + (u[j]! * i + v[j]! * k) / many,
						) as [number, number, number];
						// (Between the knee and the breast; and he does not stand on it.)
						const over = y - usual.groundAt(x, z);
						if (over > 0.7 && over < 1.5 && usual.free(x, z))
							through.push(`${name} ${x.toFixed(1)}, ${z.toFixed(1)}`);
					}
			}
		}
		expect(through).toEqual([]);
	});
	test("each view has room for whoever looks from it", () => {
		for (const name of viewNames) {
			const own = views[name];
			const [x, y, z] = own.seen.eye;
			expect([
				name,
				"air" in own ? usual.airAt(x, y, z) : usual.free(x, z),
			]).toEqual([name, true]);
		}
	});
});

test("the rows of houses stand clear of the walls before and behind them", () => {
	for (let row = 1; row <= town.rows; row++)
		for (const side of ["west", "east"]) {
			const { shape } = usual.pieces.find(
				({ name }) => name === `row ${row} ${side}`,
			)!;
			let [near, far, low, beside] = [-Infinity, Infinity, Infinity, Infinity];
			for (let i = 0; i < shape.position.length; i += 3) {
				const [x, y, z] = shape.position.slice(i, i + 3) as [
					number,
					number,
					number,
				];
				[near, far, low, beside] = [
					Math.max(near, z),
					Math.min(far, z),
					Math.min(low, y),
					Math.min(beside, Math.abs(x)),
				];
			}
			// The street before them is open for at least 1.5 m, and the wall of the next one is not in their backs.
			expect(near).toBeLessThan(edgeOf(row) - 0.36 - 1.5);
			expect(far).toBeGreaterThan(
				row === town.rows ? 8.3 : edgeOf(row + 1) + 0.42,
			);
			expect(beside).toBeGreaterThan(town.stair + 0.57);
			expect(low).toBeGreaterThan(row * town.rise - 0.6);
		}
});

describe("water and fire", () => {
	test("the Styx runs down from its fall to the river, always in its bed", () => {
		expect(
			Math.hypot(styx.fall.x - styx.way[0][0], styx.fall.z - styx.way[0][1]),
		).toBeLessThan(6);
		expect(styx.fall.foot).toBe(styx.way[0][2]);
		let last = Infinity;
		for (let t = 0; t <= styx.way.length - 1; t += 0.05) {
			const i = Math.min(styx.way.length - 2, Math.floor(t));
			const [a, b] = [styx.way[i]!, styx.way[i + 1]!];
			const y = styxAt(t);
			expect(y).toBeLessThan(last);
			expect(
				landAt(a[0] + (b[0] - a[0]) * (t - i), a[1] + (b[1] - a[1]) * (t - i)),
			).toBeLessThan(y - 0.3);
			last = y;
		}
		const [x, z] = styx.way.at(-1)!;
		expect(z).toBeLessThan(river.from);
		expect(landAt(x, river.from + 8)).toBeLessThan(river.y);
	});
	test("the fire goes round Tartarus and into the river, over its bed", () => {
		const middle = (tartarus.island + tartarus.bank) / 2;
		for (let a = 0; a < 6.28; a += 0.05)
			expect(
				landAt(
					tartarus.x + Math.sin(a) * middle,
					tartarus.z + Math.cos(a) * middle,
				),
			).toBeLessThan(tartarus.fire);
		let last = tartarus.fire + 0.001;
		for (let t = 0; t <= 1; t += 0.02) {
			const [x, z] = [
				tartarus.x + (outlet.x - tartarus.x) * t,
				tartarus.z + (outlet.z - tartarus.z) * t,
			];
			if (Math.hypot(x - tartarus.x, z - tartarus.z) < tartarus.island + 4)
				continue;
			expect(fireAt(x, z)).toBeLessThanOrEqual(last);
			expect(landAt(x, z)).toBeLessThan(fireAt(x, z));
			last = fireAt(x, z);
		}
		expect(last).toBeLessThan(river.y + 0.1);
	});
	test("what falls out of the wall falls into the ring of fire, over its bank", () => {
		const whole = Math.sqrt((2 * (spout.top - tartarus.fire)) / 9.8);
		for (let i = 4; i <= 40; i++) {
			const t = (i / 40) * whole;
			const [x, y] = [spout.x + 3 - spout.speed * t, spout.top - 4.9 * t * t];
			expect(y + 0.01).toBeGreaterThan(landAt(x, spout.z));
			if (i < 40) continue;
			const ring = Math.hypot(x - tartarus.x, spout.z - tartarus.z);
			expect(ring).toBeGreaterThan(tartarus.island + 4);
			expect(ring).toBeLessThan(tartarus.bank - 3);
		}
	});
	test("the boat floats beside the pier", () => {
		const { position } = ferry();
		const y = position.filter((_, i) => i % 3 === 1);
		const x = position.filter((_, i) => i % 3 === 0);
		expect(Math.min(...y)).toBeCloseTo(0, 1);
		expect(mooring.y).toBeLessThan(river.y);
		expect(mooring.y + 0.6).toBeGreaterThan(river.y);
		expect(mooring.x + Math.min(...x)).toBeGreaterThan(81.8);
	});
});

test("a lamp lights what is before a wall, and not what is behind it", () => {
	// (On the shore, where the ground is level.)
	const lamp = { at: [-50, 2, 160], much: 1, reach: 12 } as const;
	const wall = { x: -60, z: 156, wide: 20, deep: 1, low: 0, high: 4 };
	const read = (
		blocks: Parameters<typeof lampPicture>[1],
		x: number,
		z: number,
	) => {
		const { wide, data } = lampPicture([lamp], blocks);
		return data[
			(Math.floor((z - field.z) / field.each) * wide +
				Math.floor((x - field.x) / field.each)) *
				4
		]!;
	};
	expect(read([], -50, 153)).toBeGreaterThan(0.01);
	expect(read([wall], -50, 153)).toBe(0);
	expect(read([wall], -50, 164)).toBe(read([], -50, 164));
});

describe("the skin of a field", () => {
	const ball =
		(r: number, x0 = 0) =>
		(x: number, y: number, z: number) =>
			r - Math.hypot(x - x0, y, z);
	test("lies where the field is 0, looks outward, and is closed", () => {
		const { position, normal, index } = skinOf(ball(3), {
			from: [-4, -4, -4],
			to: [4, 4, 4],
			each: 0.5,
		});
		const sides = new Map<string, number>();
		for (let i = 0; i < position.length; i += 3) {
			const at = (of: Float32Array) => [of[i]!, of[i + 1]!, of[i + 2]!];
			const [p, n] = [at(position), at(normal)];
			expect(Math.abs(Math.hypot(...p) - 3)).toBeLessThan(0.05);
			expect(p.reduce((sum, v, k) => sum + v * n[k]!, 0)).toBeGreaterThan(2.9);
		}
		for (let i = 0; i < index.length; i += 3)
			for (const [a, b] of [
				[0, 1],
				[1, 2],
				[2, 0],
			] as const)
				sides.set(
					`${index[i + a]} ${index[i + b]}`,
					(sides.get(`${index[i + a]} ${index[i + b]}`) ?? 0) + 1,
				);
		for (const [side, many] of sides)
			expect([many, sides.get(side.split(" ").reverse().join(" "))]).toEqual([
				1, 1,
			]);
	});
	test("two that are merged are filled where they meet", () => {
		expect(merged(-0.2, -0.2, 1)).toBeGreaterThan(0);
		expect(merged(-3, 1, 1)).toBe(1);
	});
});
