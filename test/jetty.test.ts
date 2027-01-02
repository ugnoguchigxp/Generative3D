import { expect, test } from "bun:test";
import {
	type Jetty,
	jetty,
	jettyStyles,
	type JettyStyle,
	type JettyValues,
	meshOf,
	mooringKinds,
} from "../src/algorithms/jetty";
import type { Works } from "../src/algorithms/works";
import { aloneOf } from "./alone";

const styles = Object.keys(jettyStyles) as JettyStyle[];
/** A shore that falls away under it, unevenly. */
const ground = (x: number, z: number) =>
	0.5 - 0.22 * z + 0.12 * Math.sin(1.7 * x + z);
const usual = {
	path: [
		[0, 0],
		[0, 14],
	],
	wide: 3.2,
	ground,
} as const satisfies JettyValues;

/** The pieces that hang together, each as the box round it. */
function pieces({ position, index }: Works) {
	const to = Array.from({ length: position.length / 3 }, (_, i) => i);
	const root = (i: number): number => {
		let at = i;
		while (to[at] !== at) at = to[at] = to[to[at]!]!;
		return at;
	};
	for (let i = 0; i < index.length; i += 3) {
		to[root(index[i + 1]!)] = root(index[i]!);
		to[root(index[i + 2]!)] = root(index[i]!);
	}
	const boxes = new Map<number, { low: number[]; high: number[] }>();
	for (let i = 0; i < to.length; i++) {
		const own = boxes.get(root(i)) ?? {
			low: [Infinity, Infinity, Infinity],
			high: [-Infinity, -Infinity, -Infinity],
		};
		boxes.set(root(i), own);
		for (let k = 0; k < 3; k++) {
			own.low[k] = Math.min(own.low[k]!, position[i * 3 + k]!);
			own.high[k] = Math.max(own.high[k]!, position[i * 3 + k]!);
		}
	}
	return [...boxes.values()];
}

test("the rows and the piles are as many as were dug up at Hedeby, but for one", () => {
	for (const [long, wide, bay, gap, rows, piles] of [
		[8.9, 5.55, 1.27, 1.41, 8, 5],
		[18.85, 4.25, 1.71, 1.45, 13, 4],
		[7, 6.7, 1.36, 1.68, 6, 5],
		[31.3, 8.3, 1.82, 2.16, 18, 5],
		[31.3, 10, 1.82, 1.94, 18, 6],
	] as const) {
		const it = jetty(
			{
				style: "norse",
				path: [
					[0, 0],
					[0, long],
				],
				wide,
				bay,
				gap,
				ground: -2,
			},
			1,
		);
		expect(Math.abs(it.rows.length - rows)).toBeLessThanOrEqual(1);
		expect(Math.abs(it.rows[2]!.piles.length - piles)).toBeLessThanOrEqual(1);
	}
});

test("every pile stands in the bed, and none comes through the boards", () => {
	for (const style of styles)
		for (const seed of [1, 8, 30]) {
			const it = jetty({ ...usual, style }, seed);
			for (const { piles } of it.rows)
				for (const { x, z, foot, head } of piles) {
					expect(foot).toBeLessThan(ground(x, z) - 0.5);
					expect(head).toBeLessThan(it.deck);
				}
		}
	const shallow = jetty({ ...usual, into: 0.2 }, 1);
	for (const { x, z, foot } of shallow.rows.flatMap((r) => r.piles))
		expect(foot).toBeCloseTo(ground(x, z) - 0.2, 6);
});

test("every piece is held by another one, down to the ground", () => {
	for (const style of styles)
		for (const mooring of mooringKinds) {
			const { built } = jetty({ ...usual, style, mooring }, 4);
			const all = pieces(built);
			const near = 0.02;
			const held = new Set(
				all.filter(
					({ low, high }) =>
						low[1]! <
						ground((low[0]! + high[0]!) / 2, (low[2]! + high[2]!) / 2),
				),
			);
			const next = [...held];
			for (let at = next.pop(); at; at = next.pop())
				for (const other of all) {
					if (held.has(other)) continue;
					const apart = [0, 1, 2].some(
						(k) =>
							other.low[k]! > at!.high[k]! + near ||
							other.high[k]! < at!.low[k]! - near,
					);
					if (apart) continue;
					held.add(other);
					next.push(other);
				}
			expect([style, mooring, all.length - held.size]).toEqual([
				style,
				mooring,
				0,
			]);
		}
});

/** The highest thing at a place that one could stand on: the sides of a board do not count. */
function topAt({ position, normal, index }: Works, x: number, z: number) {
	let most = -Infinity;
	const at = (k: number) => {
		const i = index[k]! * 3;
		return [position[i]!, position[i + 1]!, position[i + 2]!] as const;
	};
	for (let i = 0; i < index.length; i += 3) {
		if (normal[index[i]! * 3 + 1]! < 0.7) continue;
		const [a, b, c] = [at(i), at(i + 1), at(i + 2)];
		const all = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]);
		if (Math.abs(all) < 1e-9) continue;
		const u = ((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / all;
		const v = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / all;
		if (u < 0 || v < 0 || u + v > 1) continue;
		most = Math.max(most, a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]));
	}
	return most;
}

test("a broader head is borne out to its sides", () => {
	for (const style of ["norse", "crib", "plain"] as const) {
		const it = jetty(
			{ ...usual, style, wide: 3, head: { wide: 7, long: 4 }, mooring: "none" },
			4,
		);
		const first = it.rows.find((row) => row.wide === 7)!;
		expect(first.along).toBeWithin(10, 10.3);
		// Something runs along under the boards within reach of their ends.
		const thick = jettyStyles[style].board[2];
		const under = pieces(it.built).filter(
			({ low, high }) =>
				high[1]! < it.deck - thick + 0.03 &&
				high[1]! > it.deck - thick - 0.03 &&
				high[2]! - low[2]! > 1,
		);
		for (const side of [-1, 1])
			expect(
				under.some(
					({ low, high }) =>
						side * ((low[0]! + high[0]!) / 2) > 3 && high[2]! > 12,
				),
			).toBe(true);
	}
});

test("nobody stumbles on the boards, nor steps through them", () => {
	for (const style of styles) {
		const it = jetty({ ...usual, style, mooring: "none", worn: 0.7 }, 6);
		const steps: number[] = [];
		for (let z = 0.4; z < 13.6; z += 0.037) {
			const y = topAt(it.built, 0.31, z);
			// (Between two boards one sees down.)
			if (y > it.deck - 0.035) steps.push(y);
		}
		expect(steps.length).toBeGreaterThan(0.8 * (13.2 / 0.037));
		expect(Math.min(...steps)).toBeGreaterThan(it.deck - 0.03);
		expect(Math.max(...steps)).toBeLessThan(it.deck + 0.03);
	}
});

test("one walks on it from the shore to its end, and nowhere beside it", () => {
	const it = jetty(
		{
			...usual,
			path: [
				[0, 0],
				[0, 10],
				[6, 10],
			],
			water: -1,
			deck: 0.7,
			head: { wide: 5, long: 3 },
		},
		2,
	);
	expect(it.long).toBeCloseTo(16, 6);
	for (const [x, z] of [
		[0, 0.1],
		[1.5, 5],
		[0, 9.9],
		[3, 10],
		[5, 12.4],
	] as const)
		expect(it.floor(x, z)).toBeCloseTo(-0.3, 6);
	for (const [x, z] of [
		[0, -0.5],
		[1.7, 5],
		[2, 12.4],
		[6.5, 10],
	] as const)
		expect(it.floor(x, z)).toBeUndefined();
});

test("ships are made fast where it is asked for", () => {
	const of = (mooring: JettyValues["mooring"]) =>
		jetty({ ...usual, mooring }, 3);
	expect(of("none").moorings).toHaveLength(0);
	const { moorings: posts, deck } = of("posts");
	expect(posts.length).toBeGreaterThanOrEqual(4);
	for (const [x, y] of posts) {
		expect(Math.abs(x)).toBeGreaterThan(usual.wide / 2);
		expect(y).toBeGreaterThan(deck);
	}
	const cleats = of("cleats").moorings;
	for (const [x] of cleats) expect(Math.abs(x)).toBeLessThan(usual.wide / 2);
	expect(of("dolphins").moorings.length).toBeGreaterThan(cleats.length);
});

test("the same values and seed make the same jetty, also where there is nothing but the language", async () => {
	const alone = await aloneOf<{
		jetty: typeof jetty;
		meshOf: typeof meshOf;
	}>("jetty");
	const places = (it: Jetty) => Array.from(meshOf(it.built).position);
	for (const style of styles) {
		const here = places(jetty({ ...usual, style }, 7));
		const there = alone.jetty({ ...usual, style }, 7);
		expect(Array.from(alone.meshOf(there.built).position)).toEqual(here);
		expect(places(jetty({ ...usual, style }, 8))).not.toEqual(here);
	}
});

test("what cannot be is told of", () => {
	const wrong: [object, RegExp][] = [
		[{ style: "stone" }, /style is one of/],
		[{ path: [[0, 0]] }, /places of the way/],
		[
			{
				path: [
					[0, 0],
					[0, 0],
				],
			},
			/are the same/,
		],
		[{ wide: 0.2 }, /wide/],
		[{ deck: 9 }, /deck/],
		[{ worn: 2 }, /worn/],
		[{ into: 0 }, /into/],
		[{ bay: 0 }, /bay/],
		[{ mooring: "chain" }, /mooring is one of/],
		[{ ground: () => Number.NaN }, /no height/],
		[{ ground: {} }, /the bed is/],
		[{ style: "crib", ground: -50 }, /courses of logs/],
	];
	for (const [values, why] of wrong)
		expect(() => jetty({ ...usual, ...values } as JettyValues, 1)).toThrow(why);
	expect(() => jetty(usual, 1.5)).toThrow(RangeError);
});
