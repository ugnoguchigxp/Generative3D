import { expect, test } from "bun:test";
import {
	landmark,
	landmarkNames,
	valuesOf,
	type LandmarkName,
} from "../src/algorithms/landmark";
import { stuffs } from "../src/algorithms/house/stuffs";
import { randomOf } from "../src/algorithms/random";
import { endsOf, type Values } from "../src/algorithms/values";

type Changes = Record<string, string | number>;
const make = (
	name: LandmarkName,
	changes: Changes = {},
	seed = 1,
	detail: 0 | 1 | 2 = 1,
) => landmark(name, changes as object, seed, detail);

/** What is wrong with its shape, in words. */
function flaws({ shape }: ReturnType<typeof landmark>) {
	const { position: P, normal: N, index: I, look, tint, grain } = shape;
	const many = P.length / 3;
	const bad: string[] = [];
	if (
		N.length !== P.length ||
		tint.length !== P.length ||
		look.length !== P.length ||
		grain.length !== many * 2
	)
		bad.push("not as much is known of each corner");
	let low = Infinity;
	for (let i = 0; i < P.length; i++) {
		if (!Number.isFinite(P[i]!) || !Number.isFinite(N[i]!))
			return [...bad, "a corner is nowhere"];
		if (i % 3 === 1) low = Math.min(low, P[i]!);
	}
	// (What has fallen lies a little in the ground.)
	if (low > 0.001 || low < -0.12) bad.push(`its foot is at ${low.toFixed(2)}`);
	for (let i = 0; i < look.length; i += 3)
		if (!stuffs[look[i]!]) return [...bad, "it is of no stuff"];
	let [area, against] = [0, 0];
	for (let t = 0; t < I.length; t += 3) {
		const [i, j, k] = [I[t]! * 3, I[t + 1]! * 3, I[t + 2]! * 3];
		if (Math.max(i, j, k) >= P.length)
			return [...bad, "a triangle has no corner"];
		const [ax, ay, az] = [
			P[j]! - P[i]!,
			P[j + 1]! - P[i + 1]!,
			P[j + 2]! - P[i + 2]!,
		];
		const [bx, by, bz] = [
			P[k]! - P[i]!,
			P[k + 1]! - P[i + 1]!,
			P[k + 2]! - P[i + 2]!,
		];
		const [x, y, z] = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
		const own = Math.hypot(x, y, z);
		area += own;
		if (
			x * (N[i]! + N[j]! + N[k]!) +
				y * (N[i + 1]! + N[j + 1]! + N[k + 1]!) +
				z * (N[i + 2]! + N[j + 2]! + N[k + 2]!) <
			0
		)
			against += own;
	}
	if (against > area * 0.001)
		bad.push(`${(against / area).toFixed(4)} of it looks the wrong way`);
	return bad;
}

test("each is whole, stands on the ground and has its middle over the origin", () => {
	for (const name of landmarkNames)
		for (const detail of [0, 1, 2] as const) {
			const made = make(name, {}, 1, detail);
			expect([name, detail, ...flaws(made), ...made.told]).toEqual([
				name,
				detail,
			]);
			const { position } = made.shape;
			let [x, z] = [0, 0];
			for (let i = 0; i < position.length; i += 3) {
				x = Math.max(x, position[i]!);
				z = Math.max(z, position[i + 2]!);
			}
			expect(x).toBeCloseTo(made.size[0] / 2, 6);
			expect(z).toBeCloseTo(made.size[2] / 2, 6);
		}
});
test("the farther off it stands, the fewer triangles it has", () => {
	for (const name of landmarkNames) {
		const [far, middle, near] = ([0, 1, 2] as const).map(
			(detail) => make(name, {}, 1, detail).shape.index.length / 3,
		) as [number, number, number];
		expect(far).toBeLessThan(middle);
		expect(middle).toBeLessThan(near);
		expect(far).toBeLessThan(26_000);
		expect(near).toBeLessThan(130_000);
	}
});
test("the same is made of the same, and something else of another seed", () => {
	for (const name of landmarkNames) {
		const own = JSON.stringify(make(name, {}, 5, 0).shape);
		expect(JSON.stringify(make(name, {}, 5, 0).shape)).toBe(own);
		expect(JSON.stringify(make(name, {}, 6, 0).shape)).not.toBe(own);
	}
});
test("it is as high as is asked", () => {
	for (const high of [26, 34, 48])
		expect(make("tenshu", { high, floors: 4 }).size[1]).toBeCloseTo(high, 0);
	for (const spire of [8, 20]) {
		// (On the tip stands a cross.)
		const { size } = make("village-church", { tower: 18, spire });
		expect(size[1] - 18 - spire).toBeWithin(1, 1.6);
	}
	expect(
		Math.abs(make("boarded-church", { steeple: 30 }).size[1] - 30),
	).toBeLessThan(0.5);
	// (Lower ones do not reach as high as the spire over the crossing.)
	const [low, tall] = [60, 85].map(
		(towers) => make("cathedral", { towers }).size[1],
	) as [number, number];
	expect(tall - low).toBeCloseTo(25, 5);
	const [short, long] = [6, 9].map(
		(podium) => make("roman-temple", { podium: podium - 4 }).size[1],
	) as [number, number];
	expect(long - short).toBeCloseTo(3, 5);
	expect(make("castle", { keep: "none", towers: 20 }).size[1]).toBeCloseTo(
		21.65,
		1,
	);
	expect(make("egyptian-temple", { masts: 0 }).size[1]).toBeCloseTo(24, 0);
	// (With a roof or without, the keep is as high as it is asked to be.)
	for (const roofs of ["open", "pointed"])
		expect(
			make("castle", { keep: "round", roofs, wide: 90, deep: 90, high: 40 })
				.size[1],
		).toBeCloseTo(40, 0);
});
test("a temple grows by its columns", () => {
	const wide = (columns: number) =>
		make("greek-temple", { columns, flank: 12, high: 9, apart: 2.5 }).size[0];
	const apart = (9 / 5.6) * 2.5;
	expect(wide(8) - wide(6)).toBeCloseTo(2 * apart, 5);
	const long = (flank: number) => make("greek-temple", { flank }).size[2];
	expect(long(0)).toBeCloseTo(long(13), 5);
	expect(long(14) - long(13)).toBeCloseTo(apart, 5);
});
test("the more of a temple has fallen, the less stands high up", () => {
	for (const name of ["greek-temple", "roman-temple"] as const) {
		const over = (ruin: number) => {
			const { position } = make(name, { ruin }, 3).shape;
			let n = 0;
			for (let i = 1; i < position.length; i += 3) if (position[i]! > 7) n++;
			return n;
		};
		const [whole, half, gone] = [over(0), over(0.5), over(1)];
		expect(half).toBeLessThan(whole * 0.8);
		expect(gone).toBeLessThan(half * 0.6);
	}
});
test("what cannot be had gives way, and it says so", () => {
	expect(
		make("tenshu", { floors: 6, high: 14, base: 9 }).told.join(),
	).toContain("high is");
	expect(make("village-church", { tower: 8, eaves: 9 }).told.join()).toContain(
		"tower is",
	);
	expect(make("cathedral", { towers: 28, high: 40 }).told.join()).toContain(
		"towers are",
	);
	expect(
		make("castle", { wide: 30, deep: 26, between: 4 }).told.join(),
	).toContain("no room");
	for (const [name, asked, what] of [
		["castle", { deep: 26, thick: 14 }, "keep"],
		["village-church", { long: 9 }, "porch"],
		["egyptian-temple", { lean: 0.18 }, "lean"],
		["greek-temple", { ruin: 0.05 }, "ruin"],
		["roman-temple", { ruin: 0.05 }, "ruin"],
	] as const)
		expect(make(name, asked).told.join()).toContain(what);
	expect(make("greek-temple", { columns: 8, flank: 5 }).told.join()).toContain(
		"flank is 8",
	);
});
test("what is not to be had is told of by its name", () => {
	expect(() => make("pagoda" as LandmarkName)).toThrow(
		"no landmark is called pagoda",
	);
	expect(() => make("castle", { wide: 1000 })).toThrow("wide");
	expect(() => make("tenshu", { floors: 2.5 })).toThrow("floors");
	expect(() => make("greek-temple", { order: "tuscan" })).toThrow(
		"order is one of",
	);
	expect(() => make("castle", { moat: "yes" })).toThrow(
		"no value is called moat",
	);
	expect(() => make("castle", {}, 0.5)).toThrow("seed");
});
for (const name of landmarkNames) {
	const values: Values = valuesOf(name);
	test(`${name} holds together with every value at its ends, and with any of them together`, () => {
		for (const [key, own] of Object.entries(values))
			for (const end of endsOf(own))
				expect([key, end, ...flaws(make(name, { [key]: end }, 2, 0))]).toEqual([
					key,
					end,
				]);
		for (let seed = 0; seed < 14; seed++) {
			const chance = randomOf(seed, 77);
			const changes = Object.fromEntries(
				Object.entries(values).map(([key, own]) => [
					key,
					"of" in own
						? own.of[Math.floor(chance() * own.of.length)]!
						: own.whole
							? own.least + Math.floor(chance() * (own.most - own.least + 1))
							: own.least + chance() * (own.most - own.least),
				]),
			);
			expect([seed, ...flaws(make(name, changes, seed))]).toEqual([seed]);
		}
	});
}
