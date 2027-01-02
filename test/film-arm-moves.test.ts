/** 手の動きは秒だけで決まり、触っている間は点から離れず、始まる前と終わった後は止まっている。 */
import { expect, test } from "bun:test";
import { Vector3 } from "three";
import {
	beckons,
	counts,
	lifts,
	moved,
	pulse,
	type Step,
	strokes,
	taps,
	turnsOver,
} from "../film/arm/moves";
import type { Place } from "../film/arm/place";
import { shapes } from "../film/arm/shapes";

const how: Place = {
	side: "right",
	at: new Vector3(-0.1, 1, 0.3),
	by: "index",
	fingers: new Vector3(0.2, -0.3, 1),
	palm: new Vector3(0, -1, 0),
};
const kinds: Record<string, (t: number) => Step> = {
	pulse,
	taps,
	strokes,
	lifts,
	turnsOver,
	counts,
	beckons,
};
const names = [...Object.keys(shapes), "pen"];

test("every move gives finite numbers and known shapes at any second, before it starts too", () => {
	for (const [name, move] of Object.entries(kinds))
		for (let t = -2; t < 8; t += 0.07) {
			const { shape, ...numbers } = move(t);
			for (const n of Object.values(numbers))
				expect([name, t, Number.isFinite(n)]).toEqual([name, t, true]);
			if (Array.isArray(shape)) {
				expect(names).toContain(shape[0]);
				expect(names).toContain(shape[1]);
				expect(shape[2]).toBeGreaterThanOrEqual(0);
				expect(shape[2]).toBeLessThanOrEqual(1);
			} else expect(names).toContain(shape as string);
			const out = moved(how, move(t));
			expect(out.fingers.length()).toBeCloseTo(1, 9);
			expect(out.fingers.dot(out.palm)).toBeCloseTo(0, 9);
		}
});

test("a move does not jump between two frames", () => {
	for (const [name, move] of Object.entries(kinds))
		for (let t = -1; t < 7; t += 1 / 24) {
			const [a, b] = [moved(how, move(t)), moved(how, move(t + 1 / 24))];
			expect([name, t, a.at.distanceTo(b.at) < 0.03]).toEqual([name, t, true]);
			expect(a.palm.angleTo(b.palm)).toBeLessThan(0.4);
		}
});

test("taps touch the point between lifts, and only lift away from it", () => {
	for (let t = 0; t < 3; t += 0.01) {
		const { into = 0 } = taps(t);
		expect(into).toBeLessThanOrEqual(0);
	}
	expect(taps(-1).into).toBeCloseTo(0, 9);
	expect(taps(0.42).into).toBeCloseTo(0, 9);
	expect(taps(9).into).toBeCloseTo(0, 9);
});

test("a left hand moves as the mirror of a right one", () => {
	const mirror = (it: Vector3) => it.clone().setX(-it.x);
	const left: Place = {
		...how,
		side: "left",
		at: mirror(how.at),
		fingers: mirror(how.fingers),
		palm: mirror(how.palm),
	};
	for (const move of Object.values(kinds))
		for (const t of [0.3, 0.8, 1.7]) {
			const [r, l] = [moved(how, move(t)), moved(left, move(t))];
			for (const key of ["at", "fingers", "palm"] as const)
				expect(mirror(l[key]).distanceTo(r[key])).toBeLessThan(1e-9);
		}
});
