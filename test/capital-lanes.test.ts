import { expect, test } from "bun:test";
import {
	capital,
	cities,
	walkOn,
	type Capital,
} from "../src/algorithms/grounds/capitals";
import {
	blockAt,
	blockLength,
	streetFloor,
	streetPlan,
} from "../src/algorithms/grounds/capitals/street";
import {
	choices,
	nextFork,
	promenade,
} from "../src/algorithms/grounds/capitals/promenade";
import { lanesOf } from "../src/algorithms/grounds/capitals/lanes";
import { capitalSetting } from "../src/stages/capitals";
import { sceneFrom } from "../scripts/capitals/scene";

function follow(town: Capital, route: ReturnType<typeof promenade>, n: number) {
	let prev = route.at(0);
	const steps = Math.ceil(route.total / 0.098);
	let min = prev[0],
		max = prev[0];
	for (let j = 0; j <= steps; j++) {
		const point = route.at((route.total * j) / steps);
		const [x, z] = point;
		const gap = Math.hypot(x - prev[0], z - prev[1]);
		if (!(gap <= 0.1) || streetFloor(town, x, z) !== 0)
			throw Error(
				[town.values.city, town.values.street, town.seed, n, j, x, z, gap].join(
					"/",
				),
			);
		min = Math.min(min, x);
		max = Math.max(max, x);
		prev = point;
	}
	expect(prev[0]).toBe(0);
	expect(blockAt(prev[1])).toBe(n + 1);
	expect(prev[1]).toBe(-(n + 0.5) * blockLength);
	return { min, max };
}

test("五都の東西の分岐・角・合流まで10 cmごとに通れる。遠方・負の街区でも案内は同じ", () => {
	for (const city of cities)
		for (const street of [9, 13])
			for (const seed of [0, 41, 73]) {
				const town = capital({ city, street }, seed);
				const signs = new Set<number>();
				for (const n of [-10001, -3, -1, 1, 3, 10001]) {
					const j = lanesOf(town, n)!;
					expect(j).toEqual(streetPlan(town, n).junction!);
					expect(j.lanes.some((l) => l.first !== l.last)).toBe(true);
					const start = nextFork(town, -(n - 1) * blockLength);
					expect(start).toBe(n * blockLength - j.entry - 3);
					expect(nextFork(town, -start)).toBeGreaterThan(start);
					for (const via of choices) {
						const route = promenade(town, [0, -start], via);
						const { min, max } = follow(town, route, n);
						if (via === "main") expect([min, max]).toEqual([0, 0]);
						if (via === "west") expect(min).toBeLessThan(-j.setback - 11);
						if (via === "east") expect(max).toBeGreaterThan(j.setback + 11);
						if (via === "auto") signs.add(max > j.setback ? 1 : -1);
					}
				}
				expect(signs.size).toBe(2);
			}
});

test("横道の端や路地の途中から歩き直せる。手動で家を突き抜けない", () => {
	for (const city of cities) {
		const town = capital({ city });
		const tiny = promenade(town, [0, -31.999999]);
		expect(tiny.total).toBeCloseTo(0.000001, 9);
		expect(tiny.at(tiny.total)).toEqual([0, -32]);
		for (const n of [-1, 1, 3]) {
			const j = lanesOf(town, n)!;
			const z = -n * blockLength;
			const height = (u: number, v: number) => streetFloor(town, u, v);
			for (const lane of j.lanes) {
				const x = lane.side * lane.first;
				const centre = walkOn(height, [0, z + j.entry], x, 0);
				expect(centre[0]).toBeCloseTo(x, 5);
				const mid = walkOn(height, centre, 0, -j.entry / 2);
				expect(mid[1]).toBeCloseTo(z + j.entry / 2, 5);
				expect(Math.abs(walkOn(height, mid, -x, 0)[0])).toBeGreaterThan(
					Math.abs(x) - 1.4,
				);
				for (const {
					road: [w, a, e, b],
				} of [...lane.legs, lane.shortcut]) {
					for (const [u, v] of [
						[w + 0.01, a + 0.01],
						[e - 0.01, b - 0.01],
						[(w + e) / 2, (a + b) / 2],
					] as const) {
						const route = promenade(town, [u, v + z], "main");
						expect(route.at(0)).toEqual([u, v + z]);
						follow(town, route, n);
					}
				}
			}
		}
	}
});

test("路地の舞台は通りに沿って向き、保存した立ち位置、道順、視線を復元する", () => {
	for (const city of cities) {
		const town = capital({ city });
		const j = lanesOf(town, 1)!;
		for (const lane of j.lanes)
			for (const { from, to } of lane.legs) {
				const x = (from[0] + to[0]) / 2,
					distance = blockLength - (from[1] + to[1]) / 2;
				const data = {
					version: 2,
					values: town.values,
					seed: town.seed,
					via: "west",
					x,
				} as const;
				const { site, plan } = capitalSetting(town, distance, x);
				expect(plan.means).toBe("路地裏");
				const [ox, oz] = site.at!;
				for (const m of Object.values(plan.marks))
					for (const [a, b] of [m.at, m.spot])
						expect(streetFloor(town, a + ox, b + oz)).toBe(0);
				for (const shot of Object.values(plan.shots))
					expect(streetFloor(town, ox + shot.eye[0], oz + shot.eye[2])).toBe(0);
				const save = {
					mode: "path",
					distance,
					via: data.via,
					x,
					yaw: 0.71,
				} as const;
				expect(sceneFrom({ ...data, ...save }).select).toEqual(save);
				const stage = {
					mode: "stage",
					setting: distance,
					via: data.via,
					x,
					shot: "above",
				} as const;
				expect(sceneFrom({ ...data, ...stage }).select).toEqual(stage);
			}
		const path = {
			version: 2,
			values: town.values,
			seed: town.seed,
			mode: "path",
			distance: 55,
		};
		for (const invalid of [{ via: "bad" }, { x: 999 }, { yaw: Infinity }])
			expect(() => sceneFrom({ ...path, ...invalid })).toThrow(RangeError);
	}
});
