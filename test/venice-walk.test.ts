import { expect, test } from "bun:test";
import {
	canalShift,
	inside,
	paving,
	riser,
	sectionHalf,
	under,
	valuesFor,
} from "../src/algorithms/venice";
import {
	advance,
	alongSection,
	around,
	districtAt,
	floorIn,
	kindAt,
	kinds,
	nearest,
	sectionLength,
	stageValues,
	sectionOf,
	shifted,
	type Section,
} from "../src/algorithms/venice/sections";
import { venicePlan, veniceRoute, veniceSite } from "../src/stages/venice/plan";
import { registered } from "../scripts/play/registered";

test("同じ六区画の中に六つの構成。境界の両側に同じ構成が続かない", () => {
	for (const seed of [-17, 0, 41, 253])
		for (let i = -80; i < 80; i++) {
			const names = kinds.map((_, k) => kindAt(seed, i * 6 + k));
			expect(new Set(names).size).toBe(6);
			expect(names[5]).not.toBe(kindAt(seed, i * 6 + 6));
		}
});
test("前後の区画は固定した舞台に依存せず、どこから来ても同じ岸線につながる", () => {
	for (const n of [-4294967297, -1, 0, 1, 2 ** 37 + 13]) {
		const route = { seed: 41, values: valuesFor({ canal: 14 }) };
		const before = sectionOf(route, n - 1),
			after = sectionOf(route, n + 1);
		for (const kind of kinds) {
			const fixed = { ...route, fixed: { number: n, kind } };
			const t = sectionOf(fixed, n);
			expect(t.kind).toBe(kind);
			expect(sectionOf(fixed, n - 1)).toEqual(before);
			expect(sectionOf(fixed, n + 1)).toEqual(after);
			expect(t.walk[0]![0]).toBe(before.walk.at(-1)![0]);
			expect(t.walk.at(-1)![0]).toBe(after.walk[0]![0]);
			expect(canalShift(t, -44)).toBe(canalShift(after, 44));
			expect(canalShift(t, 44)).toBe(canalShift(before, -44));
			expect(shifted(n, -44.25)).toEqual({ number: n + 1, z: 43.75 });
			expect(shifted(n + 1, 44.25)).toEqual({ number: n, z: -43.75 });
		}
	}
	expect(() => districtAt({}, 2, 0.5)).toThrow(RangeError);
	expect(() => districtAt({}, 0.5, 2)).toThrow(RangeError);
});

function check(t: Section) {
	for (const [i, a] of t.lots.entries()) {
		if (
			!t.islands.some(
				(b) => inside(b, a.x0, a.z0, 1e-6) && inside(b, a.x1, a.z1, 1e-6),
			)
		)
			throw Error("敷地が運河にかかる");
		for (const b of t.lots.slice(i + 1)) {
			if (
				Math.min(a.x1, b.x1) > Math.max(a.x0, b.x0) + 1e-6 &&
				Math.min(a.z1, b.z1) > Math.max(a.z0, b.z0) + 1e-6
			)
				throw Error("家の重なり " + JSON.stringify({ a, b }));
		}
	}
	let last = paving;
	const total = sectionLength(t);
	for (let i = 0; i <= Math.ceil(total / 0.085); i++) {
		const at = alongSection(t, Math.min(total, i * 0.085)).at;
		const h = floorIn(t, ...at);
		if (h === undefined || Math.abs(h - last) > riser + 1e-6)
			throw Error(
				"歩けない " +
					JSON.stringify({ at, last, h, kind: t.kind, seed: t.seed }),
			);
		last = h;
	}
	for (const s of t.bridges) {
		if (
			s.end + Math.abs(s.z) >= sectionHalf ||
			under(s, 1.15) - t.values.tide <= 2
		)
			throw Error("橋の長さか桁下が不足");
	}
	for (const m of t.moorings)
		if (Math.abs(m.x) - 0.74 - 1.15 < 0.14) throw Error("係留した舟に当たる");
}
test("広場・脇運河・橋・市場・通り抜け・中庭の敷地、歩道の段差と航路", () => {
	for (const kind of kinds)
		for (let seed = 0; seed < 25; seed++)
			for (const values of [
				{},
				{
					district: "grand",
					canal: 14,
					lane: 1.8,
					quay: 5,
					mansions: 1,
					tide: -0.2,
				},
				{ canal: 8, lane: 3.6, quay: 0, mansions: 0, tide: 0.25 },
			] as const) {
				const t = districtAt(values, seed, seed - 12, kind);
				check(t);
				expect(t.bridges.length).toBe(
					kind === "branch" ? 1 : kind === "twin" ? 2 : 0,
				);
				expect(
					t.lots.filter((a) => a.use === "glass" || a.use === "fruit").length,
				).toBe(kind === "market" ? 2 : 0);
				expect(!!t.well).toBe(kind === "campo" || kind === "court");
			}
});
test("シアターの立ち位置、持ち物の置き場と歩行路が散歩の地面に一致する", () => {
	expect(registered.stages.venice).toBe(venicePlan);
	for (const layout of kinds)
		for (const seed of [0, 41, 91]) {
			const values = { layout, block: -16, canal: 8, lane: 1.8, tide: 0.25 };
			const route = veniceRoute(seed, values);
			const { t, groundAt } = veniceSite(route);
			expect(t).toEqual(districtAt(route.values, seed, -16, layout));
			expect(veniceSite(veniceRoute(seed, stageValues(t))).t).toEqual(t);
			const {
				at: [ox, oz],
				turn,
			} = t.stage;
			const testSpot = ([x, z]: readonly [number, number]) => {
				expect(groundAt(x, z)).toBe(0);
				expect(
					floorIn(
						t,
						ox + Math.cos(turn) * x + Math.sin(turn) * z,
						oz - Math.sin(turn) * x + Math.cos(turn) * z,
					),
				).toBe(paving);
			};
			const plan = venicePlan.as!(values);
			for (const mark of Object.values(plan.marks)) {
				testSpot(mark.at);
				testSpot(mark.spot);
			}
			for (const path of plan.ways) for (const p of path.by ?? []) testSpot(p);
		}
});
test("一区画ずつ千回進んで戻る。距離の余り、区画の再生成、保持数", () => {
	const at = (n: number) => districtAt({}, 37, n);
	const start = at(-499);
	let t = start,
		metres = 0;
	for (let i = 0; i < 1000; i++) {
		const length = sectionLength(t);
		const advanced = advance(t, length + 0.67, at);
		expect(advanced.distance).toBeCloseTo(0.67, 8);
		expect(nearest(advanced.t, ...advanced.at)).toBeCloseTo(0.67, 8);
		for (const z of [44, 2, -44])
			expect(around(t.number, z).length).toBeLessThanOrEqual(4);
		t = advanced.t;
		metres += length;
	}
	expect(metres).toBeGreaterThan(88000);
	expect(t.number).toBe(501);
	const back = advance(t, 0.67 - metres, at);
	expect(back.distance).toBeCloseTo(0.67, 6);
	expect(back.t).toEqual(start);
});
