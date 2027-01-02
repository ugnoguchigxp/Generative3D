/** 切り石を積んだ壁と、敷石の床。石は一つずつ大きさと色が違い、窓と戸口をあけられる。 */
import type * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { beam, randomFrom } from "./look";

/** 左下から測った開口。x は壁のまん中から。 */
export type Hole = { x: number; low: number; wide: number; high: number };
export type WallLook = {
	wide: number;
	high: number;
	deep: number;
	holes?: readonly Hole[];
	/** 一段の高さ。 */
	course?: number;
	seed?: number;
};
/** 足もとの真ん中が原点、+z が表。段ごとに継ぎ目をずらし、開口のふちで石を切る。 */
export function wall({
	wide,
	high,
	deep,
	holes = [],
	course = 0.34,
	seed = 1,
}: WallLook): T.BufferGeometry {
	const rnd = randomFrom(seed * 7919);
	const levels = new Set([
		0,
		high,
		...holes.flatMap((h) => [h.low, h.low + h.high]),
	]);
	const marks = [...levels]
		.filter((y) => y >= 0 && y <= high)
		.toSorted((a, b) => a - b);
	const rows: number[] = [];
	for (let i = 1; i < marks.length; i++) {
		const [a, b] = [marks[i - 1]!, marks[i]!];
		const many = Math.max(1, Math.round((b - a) / course));
		for (let k = 0; k < many; k++) rows.push(a + ((b - a) * k) / many);
	}
	rows.push(high);
	const blocks: T.BufferGeometry[] = [];
	const gap = 0.007;
	for (let r = 1; r < rows.length; r++) {
		const [y0, y1] = [rows[r - 1]!, rows[r]!];
		const cut = holes
			.filter((h) => h.low < y1 - 1e-4 && h.low + h.high > y0 + 1e-4)
			.map((h) => [h.x - h.wide / 2, h.x + h.wide / 2] as const)
			.toSorted((a, b) => a[0] - b[0]);
		let from = -wide / 2;
		for (const [a, b] of [...cut, [wide / 2, wide / 2] as const]) {
			let x = from;
			// すき間から向こうが見えないように、芯を通す。
			if (a - x > 1e-3)
				blocks.push(
					beam(
						[a - x - 0.002, y1 - y0 + 0.004, deep * 0.95],
						0.02,
						0.001,
					).translate((x + a) / 2, (y0 + y1) / 2, 0),
				);
			while (x < a - 1e-4) {
				let to = x + course * (1.35 + 1.25 * rnd());
				if (a - to < course * 0.8) to = a;
				const out = 0.018 * rnd();
				blocks.push(
					beam(
						[to - x - gap, y1 - y0 - gap, deep + out],
						rnd(),
						0.013,
					).translate((x + to) / 2, (y0 + y1) / 2, 0),
				);
				x = to;
			}
			from = b;
		}
	}
	return joined(blocks);
}
/** 敷石。上の面が y = 0。 */
export function floor(wide: number, deep: number, slab = 0.72, seed = 3) {
	const rnd = randomFrom(seed * 104729);
	const blocks: T.BufferGeometry[] = [];
	const rows = Math.max(1, Math.round(deep / slab));
	for (let r = 0; r < rows; r++) {
		let x = -wide / 2;
		while (x < wide / 2 - 1e-4) {
			let to = x + slab * (0.8 + 0.9 * rnd());
			if (wide / 2 - to < slab * 0.5) to = wide / 2;
			blocks.push(
				beam([to - x - 0.01, 0.12, deep / rows - 0.01], rnd(), 0.009).translate(
					(x + to) / 2,
					-0.06 - 0.007 * rnd(),
					-deep / 2 + ((r + 0.5) * deep) / rows,
				),
			);
			x = to;
		}
	}
	return joined(blocks);
}
export function joined(parts: T.BufferGeometry[]) {
	const one = mergeGeometries(parts);
	if (!one) throw new Error("形をまとめられません");
	for (const p of parts) p.dispose();
	return one;
}
