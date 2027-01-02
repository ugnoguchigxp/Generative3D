import { type Solid, type V } from "../../src/algorithms/solid";
import { corner, face } from "../../src/algorithms/solid/pieces";
import { add, sub, cross } from "../../src/algorithms/vector";
export const tau = 2 * Math.PI;
// One alloy. Only the amount of wear changes from a recess to a polished ridge.
export const bronze = 0x817963,
	age = 0x726c58,
	light = 0x837c66,
	relief = 0x86806a,
	edge = 0x8b826e;
export type Paint = (rgb: number, make: (s: Solid) => void) => void;
export type Surface = (a: number, t: number) => V;
export function skin(s: Solid, n: number, rows: number, p: Surface) {
	const e = 0.0001;
	for (let j = 0; j <= rows; j++)
		for (let i = 0; i <= n; i++) {
			const a = (tau * i) / n,
				t = j / rows;
			const du = sub(p(a + e, t), p(a - e, t));
			const dv = sub(p(a, Math.min(1, t + e)), p(a, Math.max(0, t - e)));
			const k = corner(s, p(a, t), cross(du, dv));
			if (i && j) {
				face(s, k - n - 2, k - n - 1, k);
				face(s, k - n - 2, k, k - 1);
			}
		}
}

export function oval(s: Solid, at: V, w: number, h: number, d: number, n = 12) {
	skin(s, n, Math.ceil(n * 0.6), (a, t) => {
		const b = (t - 0.5) * 3.14;
		return add(at, [
			Math.sin(a) * w * Math.cos(b),
			Math.sin(b) * h,
			Math.cos(a) * d * Math.cos(b),
		]);
	});
}
