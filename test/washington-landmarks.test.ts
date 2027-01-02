import { expect, test } from "bun:test";
import { landmark, type Landmark } from "../src/algorithms/landmark";
import { grounds } from "../src/algorithms/landmark/grounds";
import {
	halfAngle,
	pentagonPlan as plan,
	residence,
} from "../src/algorithms/landmark/washington";

/** All corners on a given level, expressed relative to the architectural centre. */
function section(
	{ shape: { position }, size }: Landmark,
	y: number,
	front: number,
) {
	const corners: [number, number][] = [];
	for (let i = 0; i < position.length; i += 3)
		if (Math.abs(position[i + 1]! - y) < 1e-6)
			corners.push([position[i]!, position[i + 2]! + front - size[2] / 2]);
	return (x: number, z: number) =>
		corners.some(([u, v]) => Math.abs(u - x) < 1e-6 && Math.abs(v - z) < 1e-6);
}
test("the north steps meet the raised lawn and both south flights finish on the lower one", () => {
	const { north, extent, deep } = residence;
	const { groundAt } = grounds({}, 41);
	const model = landmark("white-house", {}, 41, 1);
	expect(model.size[2]).toBeCloseTo(46.3296, 5);
	expect(groundAt(0, extent / 2)).toBeCloseTo(north, 5);
	const high = section(model, north, extent / 2);
	const low = section(model, 0, extent / 2);
	for (const side of [-1, 1]) {
		expect(high(side * 8.4, extent / 2)).toBe(true);
		const x = side * (8.94 + 6.17 * (1 - Math.cos(1.16))),
			z = -(deep / 2 + 4.28 + 6.17 * Math.sin(1.16));
		expect(groundAt(x, z)).toBe(0);
		expect(low(x, z)).toBe(true);
	}
});

/** Downward ray against the actual triangles. No reliance on the roof generator's list of faces. */
function covered(
	{ shape: { position: p, index }, size }: Landmark,
	x: number,
	z: number,
) {
	z += size[2] / 2 - plan.front;
	const edge = (i: number, j: number) =>
		(p[j]! - p[i]!) * (z - p[i + 2]!) - (p[j + 2]! - p[i + 2]!) * (x - p[i]!);
	for (let i = 0; i < index.length; i += 3) {
		const a = index[i]! * 3,
			b = index[i + 1]! * 3,
			c = index[i + 2]! * 3;
		const ab = edge(a, b),
			bc = edge(b, c),
			ca = edge(c, a);
		if (Math.abs(ab + bc + ca) < 1e-9) continue;
		if (Math.min(ab, bc, ca) >= -1e-7 || Math.max(ab, bc, ca) <= 1e-7)
			return true;
	}
	return false;
}

test("each pentagon joins at all five corners and leaves the lawn and four light courts open", () => {
	for (const detail of [0, 2] as const) {
		const model = landmark("pentagon", {}, 41, detail);
		const eaves = section(model, plan.roof, plan.front);
		expect(covered(model, 0.3, 0.5)).toBe(false);
		for (let j = 0; j < 5; j++) {
			const a = 2 * halfAngle * j;
			const testAt = (d: number) =>
				covered(model, Math.sin(a) * d, Math.cos(a) * d);
			for (let i = 0; i < 5; i++) {
				const d = plan.apothem - i * (plan.ring + plan.gap);
				for (const offset of [0, plan.ring]) {
					const radius = (d - offset) / Math.cos(halfAngle);
					expect(
						eaves(
							Math.sin(a + halfAngle) * radius,
							Math.cos(a + halfAngle) * radius,
						),
					).toBe(true);
				}
				expect(testAt(d - plan.ring * 0.4)).toBe(true);
				expect(testAt(d - plan.ring - plan.gap / 2)).toBe(false);
			}
		}
	}
});

test("resizing either set preserves the building proportions, ground and fixture locations", () => {
	for (const building of ["white-house", "pentagon"] as const) {
		const model = landmark(building, {}, 38, 0);
		const small = landmark(building, { scale: 0.5 }, 38, 0);
		model.size.forEach((v, i) =>
			expect(small.size[i]!).toBeCloseTo(0.5 * v, 5),
		);
		const { lamps, groundAt, grove } = grounds(
			{ building, scale: 0.5, trees: 0, garden: 1.3 },
			38,
		);
		expect(grove).toHaveLength(0);
		expect(lamps.length).toBeGreaterThanOrEqual(8);
		for (const {
			at: [x, y, z],
		} of lamps)
			expect(groundAt(x, z)).toBeCloseTo(y, 6);
		const trees = () => grounds({ building, trees: 0.5 }, 38).grove;
		const a = trees();
		expect(a).toEqual(trees());
		expect(a.length).toBeGreaterThan(0);
		expect(a.length).toBeLessThan(grounds({ building }, 38).grove.length);
	}
});
