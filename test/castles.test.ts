import { expect, test } from "bun:test";
import {
	castle,
	castleValues,
	type CastleValues,
	known,
	knownSeeds,
	type KnownName,
} from "../src/algorithms/castle";
import { gap, isInside } from "../src/algorithms/castle/ground";
import { clutterOf, things } from "../src/algorithms/castle/clutter";
import { castleShape, fittings } from "../src/algorithms/castle/shape";
import { strewnOf } from "../src/algorithms/castle/strewn";
import { woodsOf } from "../src/algorithms/castle/woods";
import { stuffs } from "../src/algorithms/house/stuffs";
import { randomOf } from "../src/algorithms/random";
import { endsOf } from "../src/algorithms/values";
import { wayUp } from "../src/places/castle/walk";
import { faultsOfPropFile } from "../scripts/models/check";
import { aloneOf } from "./alone";

/** Values that chance alone has chosen. */
function drawn(seed: number): Partial<CastleValues> {
	const r = randomOf(seed, 57);
	return Object.fromEntries(
		Object.entries(castleValues).map(([key, v]) => [
			key,
			"of" in v
				? v.of[Math.floor(r() * v.of.length)]
				: v.least + (v.most - v.least) * r(),
		]),
	);
}
const told = (v: object, seed: number) => `${JSON.stringify(v)} ${seed}`;

test.each([...castleValues.land.of])(
	"%s: one walks from the town through every ward to the keep, past every gate, whatever the age",
	(land) => {
		for (const age of castleValues.age.of) {
			const c = castle({ land, age }, 21);
			expect([told({ land, age }, 21), ...c.faults]).toHaveLength(1);
			const end = c.route.at(-1)!;
			expect(isInside(c.wards[0]!.rim, end)).toBe(true);
			expect(gap(c.route[0]!, c.town.at)).toBeLessThan(4);
			// Never a step that cannot be climbed.
			const way = wayUp(c);
			const under = (d: number) => {
				const [x, , z] = way.at(d).eye;
				return c.floor(x, z);
			};
			for (let d = 0; d < way.length; d += 0.5)
				expect(Math.abs(under(d + 0.5) - under(d))).toBeLessThan(0.9);
		}
	},
);
test("the eye on its way goes into no tower and under no water, on bridges and before barbicans as well", () => {
	const asked = [
		[
			{
				land: "spur",
				age: "concentric",
				added: "walls",
				region: "baltic",
				rank: "royal",
				state: "ruin",
				relief: 0.8537430010270327,
			},
			5274,
		],
		[
			{
				land: "lake",
				age: "keep",
				added: "both",
				rank: "small",
				relief: 0.8958179961889983,
			},
			5131,
		],
		[
			{
				land: "crag",
				age: "romantic",
				added: "both",
				region: "loire",
				state: "old",
				relief: 0.8817060992587358,
				free: "yes",
			},
			5208,
		],
		[{ land: "lake", age: "concentric" }, 9200],
	] as const;
	for (const [values, seed] of asked) {
		const c = castle(values, seed);
		expect([told(values, seed), ...c.faults]).toHaveLength(1);
		const way = wayUp(c);
		for (let d = 0; d < way.length; d += 0.25) {
			const [x, , z] = way.at(d).eye;
			for (const { at, r } of c.towers)
				expect(gap(at, [x, z])).toBeGreaterThan(r);
			expect(c.floor(x, z)).toBeGreaterThan(c.water);
		}
	}
});
test("at the ends of the values a castle stands as well", () => {
	const ends = Object.entries(castleValues).flatMap(([key, own]) =>
		endsOf(own).map((v) => ({ [key]: v })),
	);
	for (const [i, one] of ends.entries())
		expect([told(one, i), ...castle(one, i).faults]).toHaveLength(1);
}, 15_000);
test("where chance has chosen all the values, a castle stands as well", () => {
	for (let seed = 0; seed < 20; seed++) {
		const v = drawn(seed);
		expect([told(v, seed), ...castle(v, seed).faults]).toHaveLength(1);
	}
}, 15_000);
test("the same values and seed give the same castle; another seed or a wrong value does not", () => {
	const plain = (seed: number) => {
		const { ground: _, floor: __, ...c } = castle({ land: "spur" }, seed);
		return JSON.stringify(c);
	};
	expect(plain(3)).toBe(plain(3));
	expect(plain(3)).not.toBe(plain(4));
	expect(() => castle({ land: "moon" as "hill" }, 1)).toThrow(RangeError);
	expect(() => castle({ relief: 9 }, 1)).toThrow(RangeError);
	expect(() => castle({}, 0.5)).toThrow(RangeError);
});
test("what never was is put right and told, unless it is asked for", () => {
	const late = { region: "levant", age: "palace" } as const;
	expect(castle(late, 1).values.region).toBe("loire");
	expect(castle(late, 1).told.length).toBeGreaterThan(0);
	expect(castle({ ...late, free: "yes" }, 1).values.region).toBe("levant");
});
test("castles differ by their seed as much as by their land", () => {
	const all = castleValues.land.of.flatMap((land) =>
		(["timber", "keep", "romantic"] as const).flatMap((age) =>
			[31, 32, 33].map((seed) => ({
				land,
				age,
				seed,
				of: Object.values(castle({ land, age }, seed).features),
			})),
		),
	);
	const spread = all[0]!.of.map((_, k) => {
		const own = all.map(({ of }) => of[k]!);
		const mean = own.reduce((a, b) => a + b) / own.length;
		return Math.sqrt(own.reduce((s, v) => s + (v - mean) ** 2, 0) / own.length);
	});
	const pairs = all.flatMap((a, i) =>
		all
			.slice(i + 1)
			.filter((b) => a.land === b.land && a.age === b.age)
			.map((b) =>
				Math.sqrt(
					a.of.reduce(
						(s, v, k) => s + ((v - b.of[k]!) / (spread[k]! || 1)) ** 2,
						0,
					) / a.of.length,
				),
			),
	);
	expect(pairs.reduce((a, b) => a + b) / pairs.length).toBeGreaterThan(0.85);
}, 15_000);
test("its shape is whole at every detail, and what is fastened to it has its place", () => {
	const asked = [
		...(Object.keys(known) as KnownName[]).map(
			(name) => [known[name], knownSeeds[name]] as const,
		),
		[{ land: "hill", age: "keep", state: "ruin" }, 5] as const,
		[{ land: "spur", age: "timber", region: "baltic" }, 5] as const,
		[{ land: "crag", age: "timber", added: "both" }, 6] as const,
	];
	const met = new Set<string>();
	for (const [values, seed] of asked) {
		const c = castle(values, seed);
		expect([told(values, seed), ...c.faults]).toHaveLength(1);
		let before = 0;
		for (const detail of [0, 1, 2] as const) {
			const { parts, mounts } = castleShape(c, detail);
			let faces = 0;
			for (const { position, normal, index, look } of parts) {
				expect([...position, ...normal].every(Number.isFinite)).toBe(true);
				expect(index.every((i) => i < position.length / 3)).toBe(true);
				expect(look.every((v, i) => i % 3 !== 0 || stuffs[v])).toBeTruthy();
				faces += index.length / 3;
			}
			expect(faces).toBeGreaterThanOrEqual(before);
			before = faces;
			for (const { name, at } of mounts) {
				met.add(name);
				expect(at.every(Number.isFinite)).toBe(true);
			}
		}
		expect(before).toBeLessThan(260_000);
	}
	expect([...met].sort()).toEqual([...fittings].sort());
}, 15_000);
test("no tree stands in a ward, on the road or in the water", () => {
	for (const land of ["lake", "ridge"] as const) {
		const c = castle({ land, age: "keep" }, 4);
		const trees = woodsOf(c);
		expect(trees.length).toBeGreaterThan(200);
		for (const { at } of trees) {
			const p = [at[0], at[2]] as const;
			expect(at[1]).toBeGreaterThan(c.water);
			expect(c.wards.some(({ rim }) => isInside(rim, [...p]))).toBe(false);
			expect(c.road.some((r) => gap(r.at, [...p]) < 5)).toBe(false);
		}
	}
});
test("what stands about in a yard is in nobody's way, and nothing grows where one walks", () => {
	const names = new Set<string>();
	for (const [land, age, seed] of [
		["flat", "concentric", 6],
		["spur", "keep", 11],
		["ridge", "concentric", 4],
		["flat", "palace", 3],
		["lake", "timber", 2],
	] as const) {
		const c = castle({ land, age }, seed);
		const about = clutterOf(c);
		for (const { name, at } of about) {
			names.add(name);
			const p = [at[0], at[2]] as const;
			expect(c.wards.some(({ rim }) => isInside(rim, [...p]))).toBe(true);
			expect(c.route.some((r) => gap(r, p) < 1.7)).toBe(false);
			expect(c.gates.some((g) => gap(g.at, p) < g.half + 3)).toBe(false);
			expect(c.towers.some((t) => gap(t.at, p) < t.r)).toBe(false);
		}
		// (Timber leaves no ruin.)
		if (age !== "timber")
			expect(clutterOf(castle({ land, age, state: "ruin" }, seed))).toEqual([]);
		const { plants, rocks } = strewnOf(c);
		for (const { at } of plants)
			expect(c.route.some((r) => gap(r, [at[0], at[2]]) < 2.5)).toBe(false);
		for (const { at } of rocks)
			expect(c.wards.some(({ rim }) => isInside(rim, at))).toBe(false);
	}
	expect([...names].sort()).toEqual([...things].sort());
});
test("it needs neither a page nor any other library", async () => {
	const alone = await aloneOf<{ castle: typeof castle }>("castle");
	const { ground: _, floor: __, ...own } = castle({ age: "concentric" }, 9);
	const {
		ground: ___,
		floor: ____,
		...other
	} = alone.castle({ age: "concentric" }, 9);
	expect(JSON.stringify(other)).toBe(JSON.stringify(own));
});
test("its ironwork, shields and engines are sound files", async () => {
	const folder = new URL("../src/parts/castle/assets/", import.meta.url);
	const files = [...new Bun.Glob("*.glb").scanSync(folder.pathname)];
	expect(files).toHaveLength(19);
	for (const file of files) {
		const bytes = await Bun.file(new URL(file, folder)).bytes();
		expect(bytes.length).toBeLessThan(32_000);
		const faults = await faultsOfPropFile(file.replace(".glb", ""), bytes);
		expect([file, ...faults]).toHaveLength(1);
	}
});
