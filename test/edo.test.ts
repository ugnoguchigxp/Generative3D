import { expect, test } from "bun:test";
import { join } from "node:path";
import {
	counter,
	edoStreet,
	first,
	home,
	lanePoint,
	room,
	shelves,
	walkable,
	type EdoValues,
	type Holding,
} from "../src/algorithms/edo";
import { shapeOfLot } from "../src/algorithms/edo/shape";
import { edoBlock } from "../src/algorithms/japan-streets";
import { distances, readProp } from "../src/parts/models/read";

test("the worked dimensions select whole rooms, with fixed-size goods", () => {
	for (const [frontage, deep, rows, doors] of [
		[10, 36, 2, 7],
		[10, 30, 2, 5],
		[8, 36, 1, 7],
	] as const) {
		const { focus } = edoStreet({ frontage, deep }, 7);
		expect(focus.rows).toHaveLength(rows);
		for (const row of focus.rows) expect(row.doors).toHaveLength(doors);
		expect(focus.shops.map((s) => s.trade)).toEqual(["paper", "silk"]);
		expect(new Set(focus.props.map((p) => p.name)).size).toBe(5);
	}
	expect(() => edoStreet({ lane: 1.399 }, 7)).toThrow(/lane/);
	expect(() => edoStreet({ frontage: NaN }, 7)).toThrow(/frontage/);
	expect(() => edoStreet({}, 0.5)).toThrow(/seed/);
});

test("a change of trade leaves the adjoining shop, gates and all other lots alone", () => {
	for (let seed = 0; seed < 100; seed++) {
		const plan = edoStreet({}, seed);
		expect(edoStreet(plan.values, seed)).toEqual(plan);
		const closed = edoStreet({ focus: "closed" }, seed);
		expect(closed.lots.slice(1)).toEqual(plan.lots.slice(1));
		expect(closed.focus.shops[1]).toEqual(plan.focus.shops[1]);
		expect(closed.focus.gate).toBe(plan.focus.gate);
		expect(closed.focus.rows).toEqual(plan.focus.rows);
		expect(closed.focus.props).toEqual(
			plan.focus.props.filter((p) => p.at[0] > plan.focus.gate || p.at[2] < -9),
		);
	}
});

test("both street edges are filled exactly and every door has a way out", () => {
	for (let seed = 0; seed < 100; seed++) {
		const plan = edoStreet(
			{
				long: 36 + ((seed * 17) % 61),
				road: 5 + (seed % 10),
				deep: 24 + (seed % 19),
				opposite: 42 - (seed % 19),
				lane: seed % 2 ? 1.818 : 1.4,
				frontage: 8 + (seed % 5),
				district: seed % 3 ? "market" : "craft",
			},
			seed,
		);
		for (const face of [1, -1]) {
			let end = -plan.values.long / 2;
			for (const lot of plan.lots
				.filter((l) => l.face === face)
				.sort((a, b) => a.centre - b.centre)) {
				expect(lot.centre - lot.wide / 2).toBeCloseTo(end, 9);
				end = lot.centre + lot.wide / 2;
				const half = lot.wide / 2;
				expect(lot.well - 1.08).toBeGreaterThan(-half);
				expect(lot.well + 1.08).toBeLessThan(lot.gate - lot.lane / 2);
				expect(lot.gate + lot.lane / 2 + 2.082).toBeLessThan(half);
				for (const shop of lot.shops) {
					expect(Math.abs(shop.x - lot.gate) - shop.wide / 2).toBeGreaterThan(
						lot.lane / 2,
					);
					expect(Math.abs(shop.x) + shop.wide / 2).toBeLessThan(half);
				}
				for (const row of lot.rows) {
					expect(half - lot.gate * row.side - lot.lane / 2).toBeGreaterThan(
						room + 0.21,
					);
					expect(first + row.doors.length * home).toBeLessThanOrEqual(
						lot.deep - 1.5,
					);
					expect(lot.lane - 2 * row.over).toBeGreaterThan(0.68);
					for (const z of row.doors) {
						const [x, , w] = lanePoint(
							lot,
							z,
							row.side * (lot.lane / 2 - 0.41),
						);
						expect(walkable(plan, x, w)).toBe(true);
					}
				}
				for (let d = -plan.values.road / 2; d < lot.deep - 0.55; d += 0.25) {
					const [x, , z] = lanePoint(lot, -d);
					expect(walkable(plan, x, z)).toBe(true);
				}
				for (const [d, u] of [
					[-1.1, lot.lane / 2 + 0.23],
					[2, 1.1],
					[lot.deep, 0],
				] as const) {
					const [x, , z] = lanePoint(lot, -d, u);
					expect(walkable(plan, x, z)).toBe(false);
				}
			}
			expect(end).toBeCloseTo(plan.values.long / 2, 9);
		}
	}
});

/** Check the actual triangles as well as the plan. No bounding box may cross the
 * clear central strip between a 9 cm threshold and a 1.97 m high lintel. */
function checkBuilt(lot: Holding, back: boolean) {
	const { index, position: p, normal, grain } = shapeOfLot(lot, back);
	expect(index.length).toBeGreaterThan(0);
	expect(index.length % 3).toBe(0);
	expect(normal.every(Number.isFinite) && grain.every(Number.isFinite)).toBe(
		true,
	);
	const width = lot.lane / 2 - 0.25;
	for (let i = 0; i < index.length; i += 3) {
		let left = true,
			right = true,
			low = true,
			high = true,
			behind = true;
		for (let k = i; k < i + 3; k++) {
			const j = index[k]! * 3;
			const x = (p[j]! - lot.centre) * lot.face;
			const y = p[j + 1]!;
			const z = (p[j + 2]! - lot.f.at[2]) * lot.face;
			if (!(
				Math.abs(x) <= lot.wide / 2 + 1e-6 &&
				z >= -lot.deep - 1e-6 &&
				z < 1.46 &&
				Number.isFinite(y)
			))
				throw new Error("outside lot " + lot.seed + " at " + [x, y, z]);
			left &&= x <= lot.gate - width;
			right &&= x >= lot.gate + width;
			low &&= y <= 0.09;
			high &&= y >= 1.97;
			behind &&= z <= -lot.deep + 0.55;
		}
		if (!(left || right || low || high || behind))
			throw new Error(
				"obstructed lane in " + lot.seed + " at triangle " + i / 3,
			);
	}
}
test("finished eaves and fixtures fit inside each parcel and leave headroom", () => {
	const samples: Partial<EdoValues>[] = [
		{},
		{ frontage: 8, lane: 1.4, long: 36, deep: 24, opposite: 42 },
		{ frontage: 12, long: 96, road: 14, district: "craft" },
	];
	for (const values of samples)
		for (const lot of edoStreet(values, 7).lots) {
			checkBuilt(lot, false);
			checkBuilt(lot, true);
		}
});

test("the stalls, watch tower, storehouse and shrine fit their lots and leave the passage clear", () => {
	for (const i of [-1n, 0n, 1n]) {
		for (const lot of edoBlock(i, 7).lots) checkBuilt(lot, false);
		for (const seed of [0, 1, 8, 24, 42]) {
			checkBuilt(
				edoBlock(i, seed).lots.find((l) => l.landmark)!,
				false,
			);
		}
	}
});

test("the three distance versions of each GLB fit their assigned sites", async () => {
	const lots = edoStreet({}, 7).lots;
	const files = new Set(lots.flatMap((l) => l.props.map((p) => p.name)));
	expect(files.size).toBe(5);
	for (const name of files) {
		const path = join(
			import.meta.dir,
			"../src/parts/edo/assets",
			name + ".glb",
		);
		const model = await readProp(name, await Bun.file(path).arrayBuffer());
		let previous = Infinity;
		for (const d of distances) {
			const geometry = model[d];
			const count = geometry.index!.count;
			expect(count).toBeGreaterThan(0);
			expect(count).toBeLessThan(previous);
			previous = count;
			geometry.computeBoundingBox();
			const { min, max } = geometry.boundingBox!;
			expect(Math.abs(min.y)).toBeLessThan(0.005);
			for (const lot of lots)
				for (const item of lot.props) {
					if (item.name !== name) continue;
					const [x, y, z] = item.at;
					expect(x + min.x).toBeGreaterThan(-lot.wide / 2);
					expect(x + max.x).toBeLessThan(lot.wide / 2);
					expect(
						x + max.x < lot.gate - lot.lane / 2 ||
							x + min.x > lot.gate + lot.lane / 2,
					).toBe(true);
					if (name === "edo-paper" || name === "edo-silk") {
						const shop = lot.shops.find((s) => Math.abs(s.x - x) < s.wide / 2)!;
						expect(shop.trade).toBe(name === "edo-paper" ? "paper" : "silk");
						if (name === "edo-paper" && y !== counter && !shelves.includes(y)) {
							// The upper bundle rests on the lower one, even at the coarsest LOD.
							const base = lot.props.find(
								(p) =>
									p.name === name &&
									p.at[1] < y &&
									Math.abs(p.at[0] - x) < 0.02 &&
									Math.abs(p.at[2] - z) < 0.02 &&
									Math.abs(p.at[1] + max.y - y) < 0.005,
							);
							expect(base).toBeDefined();
							const next = shelves.find((h) => h > y);
							if (next && z < -1) expect(y + max.y).toBeLessThan(next - 0.06);
						}
						expect(y + max.y).toBeLessThan(1.95);
						expect(z + max.z).toBeLessThan(z < -1 ? -1.25 : 0.22);
						expect(x + min.x).toBeGreaterThan(
							shop.x - shop.wide / 2 + (z < -1 ? 0.212 : 0.1),
						);
						expect(x + max.x).toBeLessThan(shop.x + shop.wide / 2 - 0.98);
					}
				}
			geometry.dispose();
		}
	}
});
