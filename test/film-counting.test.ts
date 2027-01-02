import { expect, test } from "bun:test";
import type { BufferGeometry, Mesh, MeshStandardMaterial } from "three";
import { leaf } from "../film/counting/doors";
import { groundAt, spots } from "../film/counting/hills";
import { reckoning, turnsOf, wheels } from "../film/counting/reckoning";
import { spilt } from "../film/counting/spill";
import { spreading, starsOf } from "../film/counting/sky";
import { along, tipAt, traced } from "../film/counting/dust";
import { baked, built } from "../film/counting/kit";
import { computer } from "../src/things/computer";
import { floor } from "../src/things/floor";

test("six by two takes three turns, shows what is left after each and stops", () => {
	const after = (turns: number) => {
		const { left, times, stopped } = reckoning(6, 2, turns);
		return [left, times, stopped];
	};
	expect([0, 1, 2, 3, 60].map(after)).toEqual([
		[6, 0, false],
		[4, 1, false],
		[2, 2, false],
		[0, 3, true],
		[0, 3, true],
	]);
	expect([5, 2].map((whole) => turnsOf(whole, 2))).toEqual([2, 1]);
});
test("by nought it never stops by itself and nothing is ever taken away", () => {
	for (const t of [0.5, 1, 7.4, 28_800]) {
		const { left, stopped, clanks } = reckoning(5, 0, t);
		expect([left, stopped]).toEqual([5, false]);
		expect(clanks).toBeGreaterThanOrEqual(Math.floor(t));
	}
	// Its button works at the end of the turn that it is in.
	const held = reckoning(5, 0, 100, { every: 1.2, until: 6.1 });
	expect([held.times, held.stopped]).toEqual([6, true]);
});
test("the wheels show each digit and a higher one turns only as the lower goes over nine", () => {
	expect(wheels(1000, 5)).toEqual([0, 0, 0, 1, 0]);
	const [units, tens] = wheels(9.5, 3);
	expect(units).toBeCloseTo(9.5);
	expect(tens).toBeCloseTo(0.5);
	expect(wheels(4.5, 2)[1]).toBe(0);
});
test("every number asked for has one star, far enough from the others to be read", () => {
	const stars = starsOf();
	expect(stars).toEqual(starsOf());
	for (const n of [...Array(24).keys(), 1000])
		expect(stars.filter((it) => it.n === n)).toHaveLength(1);
	expect(new Set(stars.map(({ n }) => n)).size).toBe(stars.length);
	const more = starsOf({ also: [5, 1000, 1000] });
	expect(more.filter(({ n }) => n === 5 || n === 1000)).toHaveLength(2);
	const read = stars.filter(({ size }) => size >= 0.6);
	for (const [i, a] of read.entries())
		for (const b of read.slice(i + 1))
			expect(Math.hypot(a.yaw - b.yaw, a.up - b.up)).toBeGreaterThan(1.2);
});
test("what spreads over the sky has begun nowhere before and is done everywhere after", () => {
	const stars = starsOf({ many: 300 });
	const all = (t: number) => stars.map((it) => spreading(it, t, [2, 4]));
	expect(new Set(all(2))).toEqual(new Set([0]));
	expect(new Set(all(4))).toEqual(new Set([1]));
	// However little time there is.
	expect(Math.max(...stars.map((it) => spreading(it, 2, [2, 2.1])))).toBe(0);
});
test("the yard is flat and the baskets go from the near ones out over the hills", () => {
	expect([groundAt(0, 0), groundAt(3, -5)]).toEqual([0, 0]);
	expect(groundAt(0, -56)).toBeGreaterThan(3);
	const all = spots();
	expect(all.length).toBeGreaterThan(5000);
	const far = all.map(([, z]) => -z);
	for (const [i, z] of far.slice(1).entries())
		expect(z).toBeGreaterThan(far[i]! - 0.12);
	expect(far.at(-1)!).toBeGreaterThan(200);
});
test("the same baskets pour out, none sinks into the floor or another's middle, and all come to rest", () => {
	const look = { many: 60, long: 7 };
	const { frames, stops, many, rests } = spilt(look);
	expect(rests).toBe(true);
	expect(spilt(look).frames).toEqual(frames);
	expect(frames.every(Number.isFinite)).toBe(true);
	expect(stops.at).toBeLessThan(6.5);
	// At no time does the middle of one go through the door that stands open.
	const [dx, dz] = [leaf.to[0] - leaf.from[0], leaf.to[1] - leaf.from[1]];
	for (let i = 0; i < frames.length; i += 7) {
		const [x, y, z] = [frames[i]!, frames[i + 1]!, frames[i + 2]!];
		if (z < 0.1 || z > leaf.to[1] || y > leaf.high) continue;
		const off = (x - leaf.from[0]) * dz - (z - leaf.from[1]) * dx;
		expect(Math.abs(off / Math.hypot(dx, dz))).toBeGreaterThan(0.07);
	}
	const last = frames.length - many * 7;
	const at = (i: number) => frames.subarray(last + i * 7, last + i * 7 + 3);
	for (let i = 0; i < many; i++) {
		expect(at(i)[1]!).toBeGreaterThan(0.06);
		for (let k = i + 1; k < many; k++) {
			const [a, b] = [at(i), at(k)];
			expect(
				Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!),
			).toBeGreaterThan(0.12);
		}
	}
	expect(
		[...Array(many).keys()].filter((i) => at(i)[2]! > 0.1).length,
	).toBeGreaterThan(many * 0.7);
});
test("a spill that is given too little time says so, and the smallest one is still there", () => {
	expect(spilt({ many: 40, long: 1 }).rests).toBe(false);
	const low = spilt({ many: 1, long: 0.5, mouth: { wide: 0.2, high: 0.1 } });
	expect(low.frames.every(Number.isFinite)).toBe(true);
});
test("a finger writes stroke after stroke and lies on the line that is written so far", () => {
	const all = traced([
		{ text: "5÷0", at: [0, 0], size: 0.1 },
		{ text: "0÷0", at: [0, -0.2], size: 0.1 },
	]);
	expect(all.at(-1)!.to).toBeCloseTo(1);
	for (const [i, { from, to }] of all.entries()) {
		expect(to).toBeGreaterThan(from);
		if (i) expect(from).toBeGreaterThanOrEqual(all[i - 1]!.to);
		const middle = (from + to) / 2;
		const tip = tipAt(all, middle);
		expect(tip.down).toBe(true);
		const [x, y] = along(all[i]!.points, 0.5).at(-1)!;
		expect(tip.at[0]).toBeCloseTo(x, 9);
		expect(tip.at[1]).toBeCloseTo(y, 9);
	}
	const between = tipAt(all, (all[0]!.to + all[1]!.from) / 2);
	expect(between.down).toBe(false);
	expect(() => traced([{ text: "x", at: [0, 0], size: 1 }])).toThrow();
});
test("a thing that is built or baked keeps the colours laid over it and the face of a floor", () => {
	const tonesOf = (geometry: BufferGeometry) => {
		const { array } = geometry.getAttribute("color");
		return new Set(
			Array.from({ length: array.length / 3 }, (_, i) =>
				Array.from(array.slice(i * 3, i * 3 + 3), (v) => v.toFixed(2)).join(),
			),
		);
	};
	const lit = computer();
	const { name } = lit.parts.find((part) => part.washes)!;
	const { geometry, material } = built(lit).getObjectByName(name) as Mesh<
		BufferGeometry,
		MeshStandardMaterial
	>;
	expect(material.vertexColors).toBe(true);
	expect(tonesOf(geometry).size).toBeGreaterThan(2);
	const plain = lit.parts.map((part) => ({ ...part, washes: undefined }));
	expect(tonesOf(baked(lit)).size).toBeGreaterThan(
		tonesOf(baked({ ...lit, parts: plain as typeof lit.parts })).size,
	);
	const mat = floor({ kind: "tatami" });
	const face = mat.parts.find((part) => part.laid)!;
	const top = built(mat).getObjectByName(face.name) as Mesh;
	expect(top.geometry.hasAttribute("floorOn")).toBe(true);
	// (Without it a mat is made as it was.)
	expect(built(mat, [face.name]).getObjectByName(face.name)).toBeUndefined();
});
