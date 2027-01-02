import { expect, test } from "bun:test";
import { hubs, over, sideOn } from "../film/rover";
import { ventifact } from "../src/algorithms/rock/ventifact";
import { marks, wheelForm } from "../src/algorithms/rocket/rover-wheel";
import { rockGlsl } from "../src/parts/rocks/glsl";
import { rockKinds, rockPaints } from "../src/parts/rocks/kinds";

const stone = ventifact({ metres: 0.46, high: 0.16, faces: 4 }, 3);
const ground = (z: number) => Math.max(0, stone.heightAt(0, z));

test("石のどこにいても、探査車の三つの車輪は地面に付き、腕の長さは変わらない", () => {
	const level = sideOn(() => 0, 0);
	const long = (a: readonly number[], b: readonly number[]) =>
		Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!);
	const { joint } = level;
	expect(level.hubs.front[1]).toBeCloseTo(hubs.front[1], 6);
	let swung = 0;
	for (let z = -1.7; z < 1.7; z += 0.05) {
		const now = sideOn(ground, z);
		for (const place of ["front", "middle", "rear"] as const) {
			const [at, high] = now.hubs[place];
			expect(Math.abs(high - over(ground, at))).toBeLessThan(0.002);
		}
		for (const place of ["middle", "rear"] as const)
			expect(long(now.joint, now.hubs[place])).toBeCloseTo(
				long(joint, level.hubs[place]),
				6,
			);
		swung = Math.max(swung, Math.abs(now.rocker), Math.abs(now.bogie));
	}
	expect(swung).toBeGreaterThan(0.08);
});

test("風が削った石は、高さの式と描く形が一致し、先は一つ", () => {
	for (const seed of [1, 2, 3, 4])
		for (const faces of [3, 4, 5, 6]) {
			const it = ventifact({ metres: 0.5, high: 0.2, faces }, seed);
			const { position, normal, index } = it.shape();
			let top = 0;
			for (let i = 0; i < position.length; i += 3) {
				const [x, y, z] = [position[i]!, position[i + 1]!, position[i + 2]!];
				expect(Math.abs(it.heightAt(x, z) - y)).toBeLessThan(1e-5);
				expect(normal[i + 1]).toBeGreaterThan(0);
				top = Math.max(top, y);
			}
			expect(top).toBeCloseTo(0.2, 3);
			// 三角の角を入れても、頼んだ幅の1.3倍より先には出ない。
			for (let k = 0; k < 24; k++) {
				const way = (k / 24) * 2 * Math.PI;
				expect(
					it.heightAt(0.65 * Math.cos(way), 0.65 * Math.sin(way)),
				).toBeLessThan(0);
			}
			for (let i = 0; i < index.length; i += 3) {
				const [a, b, c] = [0, 1, 2].map((k) => index[i + k]! * 3) as [
					number,
					number,
					number,
				];
				// 上から見て、裏返った面が無い。
				const flat =
					(position[b + 2]! - position[a + 2]!) *
						(position[c]! - position[a]!) -
					(position[b]! - position[a]!) * (position[c + 2]! - position[a + 2]!);
				expect(flat).toBeGreaterThan(-1e-9);
			}
		}
	expect(() => ventifact({ metres: 1, high: 1, faces: 2 }, 1)).toThrow();
});

test("車輪が砂に残す点と線は、作った研究所の頭文字", () => {
	const rows = Map.groupBy(marks, ({ angle }) => angle[0]);
	const code = Array.from(rows.values(), (row) =>
		row
			.toSorted((a, b) => a.x[0] - b.x[0])
			.map(({ x }) => (x[1] - x[0] > 0.04 ? "-" : "."))
			.join(""),
	);
	expect(code).toEqual([".---", ".--.", ".-.."]);
	expect(wheelForm.ribs).toBe(19);
});

test("岩の色を変えても、色を渡さない岩の描き方は変わらない", () => {
	for (const kind of ["granite", "basalt"] as const) {
		const own = rockGlsl(kind);
		expect(rockGlsl(kind, {})).toBe(own);
		const { colour } = rockKinds[kind];
		expect(rockGlsl(kind, { colour })).toBe(own);
		for (const paint of Object.values(rockPaints))
			expect(rockGlsl(kind, paint)).not.toBe(own);
	}
});
