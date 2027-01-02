import { expect, test } from "bun:test";
import { InstancedMesh } from "three";
import { dnaModel, genomePanel } from "../film/dna";
import { dna, genome, mate } from "../src/algorithms/dna";

test("a close-up uses exactly the letters marked on a wider genome view", () => {
	const start = 2 ** 32 - 26;
	const wall = genome({ start, count: 160 }, 7);
	const close = dna({ start: start + 17, count: 28 }, 7);
	expect(close.bases).toEqual(wall.slice(17, 45));
	expect(close.bases).not.toEqual(genome({ start: start + 17, count: 28 }, 3));
	expect(genome({ start: 2 ** 32 }, 7)).not.toEqual(genome({}, 7));
	expect(genome({ sequence: "GAGTCT", start: 1, count: 4 }, 13).join("")).toBe(
		"AGTC",
	);
	expect(genome({ sequence: "GAGTCT", start: 2 }, 0).join("")).toBe("GTCT");
});

test("the right-handed helix unrolls to a ladder and opens between opposite bases", () => {
	const model = dna(
		{ sequence: "AGTCAGTCA", radius: 1, span: 4, pairsPerTurn: 8 },
		1,
	);
	const [first, second] = model.at();
	expect(first![0]!.rail[0]).toBe(-2);
	expect(first!.at(-1)!.rail[0]).toBe(2);
	expect(first![4]!.rail).toEqual([0, 1, 0]);
	expect(first![6]!.rail[2]).toBeCloseTo(1);
	expect(first![8]!.rail[1]).toBeCloseTo(-1);
	for (const [i, part] of first!.entries()) {
		const other = second![i]!;
		expect(other.base).toBe(mate[part.base]);
		expect(other.rail[1]).toBeCloseTo(-part.rail[1], 10);
		expect(other.rail[2]).toBeCloseTo(-part.rail[2], 10);
		expect(other.tip[0]).toEqual(part.tip[0]);
		expect(Math.hypot(...other.tip.slice(1))).toBe(0);
	}
	const ladder = model.at({ twist: 0, open: 0.5 });
	for (const side of [0, 1]) {
		for (const pair of ladder[side]!) {
			expect(pair.tip[1]).toBeCloseTo(side ? -0.25 : 0.25);
			expect(pair.rail[1] - pair.tip[1]).toBeCloseTo(side ? -1 : 1);
			expect(pair.rail[2]).toBeCloseTo(0);
		}
	}
});

test("seeking restores both mesh batches, keeping every joint and letter colour", () => {
	const model = dnaModel({ count: 25 }, 5);
	const batches = model.object.children.map((it) => {
		if (!(it instanceof InstancedMesh)) throw new Error("expected instances");
		return it;
	});
	expect(batches.map((it) => it.count)).toEqual([100, 98]);
	const snapshot = () => batches.map((it) => [...it.instanceMatrix.array]);
	const first = snapshot();
	expect(first.flat().every(Number.isFinite)).toBe(true);
	for (const it of batches) {
		it.computeBoundingSphere();
		expect(it.instanceColor!.count).toEqual(it.count);
	}
	model.pose({ angle: 0.7, twist: 0, open: 0.6 });
	expect(snapshot()).not.toEqual(first);
	expect(batches.every((it) => it.boundingSphere === null)).toBe(true);
	model.pose();
	expect(snapshot()).toEqual(first);
	model.dispose();
});

test("bad windows, geometry and marks fail before allocation of any canvas", () => {
	for (const values of [
		{ count: 1 },
		{ count: 513 },
		{ count: 2.5 },
		{ start: -1 },
		{ start: Number.MAX_SAFE_INTEGER, count: 2 },
		{ sequence: "AXC" },
		{ sequence: "AC", start: 1, count: 2 },
		{ radius: 0 },
		{ span: NaN },
		{ pairsPerTurn: Infinity },
	])
		expect(() => dna(values, 0)).toThrow(RangeError);
	expect(() => genome({}, 0.5)).toThrow(RangeError);
	expect(() => genome({ count: 16385 }, 2)).toThrow(RangeError);
	const model = dna({}, 1);
	for (const pose of [{ twist: 2 }, { open: -1 }, { angle: NaN }])
		expect(() => model.at(pose)).toThrow(RangeError);
	expect(() => genomePanel({ columns: 0 })).toThrow(RangeError);
	expect(() =>
		genomePanel({ start: 30, count: 12, mark: { start: 39, count: 4 } }),
	).toThrow(RangeError);
});
