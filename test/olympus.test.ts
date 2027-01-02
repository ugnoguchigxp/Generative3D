/** The city of the gods: that it is the same for the same seed, that nothing in it lies through something else, and that one can walk to all of it. */
import { describe, expect, test } from "bun:test";
import { viewNames, views } from "../src/algorithms/olympus/views";
import type { Built } from "../src/algorithms/house/pieces";
import {
	type HouseName,
	houseNames,
	olympus,
	olympusValues,
	type OlympusValues,
} from "../src/algorithms/olympus";
import { hallFrame } from "../src/algorithms/olympus/houses";
import { dyes } from "../src/algorithms/olympus/yard";
import { planOf } from "../src/algorithms/olympus/plan";
import { heightOn, inside, outsideOf } from "../src/algorithms/olympus/tracts";
import { EYES, onWay, procession } from "../src/algorithms/olympus/walk";
import { point } from "../src/algorithms/house/pieces";

const usual = olympus();
const ruined = olympus(
	{ ruin: olympusValues.ruin.most, stair: olympusValues.stair.least },
	7,
);
const hashOf = ({ position, tint, index }: Built) =>
	[position, tint, index].map((list) => Bun.hash(Float64Array.from(list)));

/** Every place, by squares of 40 cm, to which one gets on foot from where the way begins. */
function reached(city: ReturnType<typeof olympus>) {
	const EACH = 0.4;
	const key = (i: number, k: number) => i * 4096 + k;
	const [x0, z0] = onWay(procession, 0).at;
	const height = (i: number, k: number) =>
		city.free(x0 + i * EACH, z0 + k * EACH)
			? city.floorAt(x0 + i * EACH, z0 + k * EACH)
			: undefined;
	const seen = new Map<number, number | undefined>([[key(0, 0), height(0, 0)]]);
	const next: [number, number][] = [[0, 0]];
	for (let it = next.pop(); it; it = next.pop()) {
		const [i, k] = it;
		const y = seen.get(key(i, k))!;
		for (const [a, b] of [
			[1, 0],
			[-1, 0],
			[0, 1],
			[0, -1],
		] as const) {
			const own = key(i + a, k + b);
			if (seen.get(own) !== undefined) continue;
			const there = height(i + a, k + b);
			// (Two steps lie within so much, and a wall does not.)
			if (there === undefined || Math.abs(there - y) > 0.45) continue;
			seen.set(own, there);
			next.push([i + a, k + b]);
		}
	}
	return (x: number, z: number) => {
		const [i, k] = [Math.round((x - x0) / EACH), Math.round((z - z0) / EACH)];
		return [-1, 0, 1].some((a) =>
			[-1, 0, 1].some((b) => seen.get(key(i + a, k + b)) !== undefined),
		);
	};
}

/** (Every house is built anew for it, while others may be at work beside it.) */
const LONG = 20_000;
test(
	"is the same for the same seed",
	() => {
		const again = olympus();
		expect(again.pieces.map((piece) => hashOf(piece.made(1)))).toEqual(
			usual.pieces.map((piece) => hashOf(piece.made(1))),
		);
		expect(again.puts).toEqual(usual.puts);
		expect(hashOf(again.ways.made(2))).toEqual(hashOf(usual.ways.made(2)));
	},
	LONG,
);
test(
	"and another for another",
	() => {
		const other = olympus({}, 42);
		expect(other.pieces.map((piece) => hashOf(piece.made(1)))).not.toEqual(
			usual.pieces.map((piece) => hashOf(piece.made(1))),
		);
		expect(hashOf(other.ways.made(2))).not.toEqual(hashOf(usual.ways.made(2)));
	},
	LONG,
);
test(
	"takes no value that it cannot build with",
	() => {
		for (const [name, { least, most }] of Object.entries(olympusValues))
			for (const v of [least - 0.01, most + 0.01, NaN])
				expect(() => olympus({ [name]: v })).toThrow();
		expect(() => olympus({}, 0.5)).toThrow();
		// (Of whole numbers any will do.)
		for (const seed of [-1, Number.MAX_SAFE_INTEGER])
			expect(olympus({}, seed).pieces.length).toBe(usual.pieces.length);
	},
	LONG,
);
test("no floor, stair or bridge lies through another", () => {
	for (const stair of [
		olympusValues.stair.least,
		olympusValues.stair.usual,
		olympusValues.stair.most,
	]) {
		const { tracts } = planOf({ stair });
		for (const own of tracts)
			for (let i = 0; i <= 8; i++)
				for (let k = 0; k <= 40; k++) {
					const [x, z] = outsideOf(
						own,
						(i / 4 - 1) * own.half * 0.98,
						own.from + ((own.to - own.from) * k) / 40,
					);
					for (const other of tracts) {
						const [a, b] = inside(other, x, z);
						if (
							other === own ||
							Math.abs(a) > other.half ||
							b < other.from ||
							b > other.to
						)
							continue;
						expect({
							at: [own.name, other.name],
							off:
								Math.abs(heightOn(own, x, z) - heightOn(other, x, z)) < 0.145,
						}).toEqual({ at: [own.name, other.name], off: true });
					}
				}
	}
});
test("the rock stays under every floor", () => {
	for (const city of [usual, ruined]) {
		let through = 0;
		for (let x = -150; x < 150; x += 0.9)
			for (let z = -150; z < 200; z += 0.9) {
				const y = city.plan.floorAt(x, z);
				if (
					y !== undefined &&
					city.plan.nearest(x, z).tract.kind !== "span" &&
					city.land.at(x, z) > y - 0.15
				)
					through++;
			}
		for (const { position } of [city.land.tops, ...city.land.crags])
			for (let i = 0; i < position.length; i += 3) {
				const y = city.plan.floorAt(position[i]!, position[i + 2]!);
				// (Nor does it stand up through a floor or a bridge as high as one who goes there.)
				const over = position[i + 1]! - (y ?? Infinity);
				if (over > -0.1 && over < 3) through++;
			}
		expect(through).toBe(0);
	}
});

test("water falls clear of the rock, down into the clouds", () => {
	expect(usual.puts.falls).toHaveLength(3);
	for (const { at, out, half } of usual.puts.falls)
		// (As far as it can still be seen.)
		for (const { position } of usual.land.crags)
			for (let i = 0; i < position.length; i += 3) {
				const [dx, down, dz] = [
					position[i]! - at[0],
					at[1] - position[i + 1]!,
					position[i + 2]! - at[2],
				];
				if (down < 1 || position[i + 1]! < usual.values.cloud) continue;
				const aside = Math.abs(dx * out[2] - dz * out[0]);
				const before = dx * out[0] + dz * out[2];
				if (aside < half * 0.8 && before > 0 && before < 4)
					// (It leaves the lip at a metre a second, at least.)
					expect(before).toBeLessThan(0.35 + Math.sqrt(down / 4.9));
			}
});

describe("on foot", () => {
	const wide = olympus({ stair: olympusValues.stair.most });
	test.each([
		["usual", usual],
		["ruined", ruined],
		["with wide stairs", wide],
	] as const)("one comes from the clouds to the throne: %s", (_, city) => {
		const { whole } = onWay(procession, 0);
		expect(whole).toBeGreaterThan(200);
		let last = city.floorAt(...procession[0]!)!;
		for (let s = 0; s <= whole; s += 0.1) {
			const [x, z] = onWay(procession, s).at;
			expect({ s, free: city.free(x, z) }).toEqual({ s, free: true });
			const y = city.floorAt(x, z)!;
			expect(Math.abs(y - last)).toBeLessThan(0.151);
			last = y;
		}
	});
	test("and to each of the twelve houses, and into the open halls", () => {
		for (const city of [usual, ruined]) {
			const there = reached(city);
			for (const name of houseNames) {
				const { half, from, to } = city.plan.grounds.get(name)!;
				const f = hallFrame(city.plan, name);
				let [many, all] = [0, 0];
				for (let x = -half + 1; x < half; x += 1.5)
					for (let z = from + 1; z < to; z += 1.5) {
						const at = point(f, [x, 0, z]);
						if (!city.free(at[0], at[2])) continue;
						all++;
						if (there(at[0], at[2])) many++;
					}
				expect({ name, most: many / all > 0.8 }).toEqual({ name, most: true });
			}
		}
	});
	test("every view stands where one can stand and walk on", () => {
		const there = reached(usual);
		for (const name of viewNames) {
			const seen = views[name].seen(usual);
			if ("round" in seen) continue;
			const [x, y, z] = seen.eye;
			expect({
				name,
				free: usual.free(x, z),
				there: there(x, z),
				high: Math.abs(y - EYES - usual.floorAt(x, z)!) < 1e-9,
			}).toEqual({ name, free: true, there: true, high: true });
		}
	});
});

const all = (end: "least" | "most") =>
	Object.fromEntries(
		Object.entries(olympusValues).map(([name, own]) => [name, own[end]]),
	) as Partial<OlympusValues>;
/** How many of them are no numbers, or lie outside of what they may be. */
const amiss = (list: readonly number[], low = -1e6, high = 1e6) => {
	let many = 0;
	for (const v of list) if (!(v >= low && v <= high)) many++;
	return many;
};
test.each([
	["usual", {}],
	["least", all("least")],
	["most", all("most")],
] as const)(
	"whatever is asked for can be drawn, and is not too much: %s",
	(name, values) => {
		const city = name === "usual" ? usual : olympus(values, 43);
		let total = 0;
		for (const piece of [...city.pieces, city.ways]) {
			const { position, normal, grain, tint, look, index } = piece.made(2);
			const many = position.length / 3;
			expect([normal.length, grain.length, tint.length, look.length]).toEqual([
				many * 3,
				many * 2,
				many * 3,
				many * 3,
			]);
			expect([
				amiss(position),
				amiss(normal, -1.01, 1.01),
				amiss(grain),
				amiss(tint, 0, 1),
				amiss(look, 0, 255),
				amiss(index, 0, many - 1),
			]).toEqual([0, 0, 0, 0, 0, 0]);
			expect(index.length / 3).toBeLessThan(260_000);
			total += index.length / 3;
		}
		expect(total).toBeLessThan(1_500_000);
	},
);
test("what comes with the houses stands on something", () => {
	for (const city of [usual, ruined]) {
		const { puts, land } = city;
		expect(puts.trees.length).toBeGreaterThan(100);
		for (const { x, y, z } of puts.trees)
			expect(
				Math.abs(y - (city.plan.floorAt(x, z) ?? land.at(x, z))),
			).toBeLessThan(0.9);
		for (const {
			name,
			at: [x, y, z],
		} of puts.figures) {
			expect(name).toBeDefined();
			expect(y).toBeGreaterThanOrEqual(city.plan.floorAt(x, z)! - 0.01);
		}
		for (const {
			at: [x, y, z],
		} of puts.fires)
			expect(y).toBeGreaterThan(city.plan.floorAt(x, z)!);
		for (const {
			at: [, y],
		} of puts.falls)
			expect(y).toBeGreaterThan(olympusValues.cloud.most);
	}
});
test("each god has colours of their own, none of them a pure one", () => {
	const told = houseNames.map((name: HouseName) =>
		JSON.stringify(dyes[name].main),
	);
	expect(new Set(told).size).toBe(houseNames.length);
	for (const { main, second, roof } of Object.values(dyes))
		for (const colour of [main, second, roof]) {
			const [low, high] = [Math.min(...colour), Math.max(...colour)];
			expect((high - low) / high).toBeLessThan(0.62);
		}
});
