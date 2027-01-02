import { corner, quad, type Built, type Frame, type P } from "../house/pieces";
import { randomOf } from "../random";
import type { V } from "../vector";
import { tint, finish } from "./craft";

/** Each stone shares its sloping joint with its neighbour. Clip the four corners, then pull out a worn face. */
export function block(
	out: Built,
	f: Frame,
	bounds: P[],
	depth: number,
	r: () => number,
) {
	const shade = tint(
		"earth",
		[0.522, 0.484, 0.41],
		0.785 + 0.355 * r(),
		finish.stone,
	);
	const x = bounds.reduce((v, p) => v + p[0], 0) / 4,
		y = bounds.reduce((v, p) => v + p[1], 0) / 4;
	const back: V[] = [],
		front: V[] = [];
	for (const [j, p] of bounds.entries()) {
		const chip = 0.014 + 0.061 * r() ** 2;
		for (const k of [3, 1]) {
			const q = bounds[(j + k) % 4]!,
				dx = q[0] - p[0],
				dy = q[1] - p[1];
			const a = Math.min(0.31, (chip + 0.025 * r()) / Math.hypot(dx, dy));
			const u = p[0] + dx * a,
				v = p[1] + dy * a;
			back.push([u + 0.007 * (x - u), v + 0.012 * (y - v), -0.005]);
			front.push([
				u + 0.047 * (x - u),
				v + (0.075 + 0.035 * r()) * (y - v),
				depth * (0.79 + 0.2 * r()),
			]);
		}
	}
	const mid = corner(out, f, [x, y, depth + 0.009], [0, 0, 1], shade, [x, y]);
	const rim = front.map((p) =>
		corner(out, f, p, [0, 0, 1], shade, [p[0], p[1]], 0.91),
	);
	for (let j = 0; j < 8; j++) {
		const k = (j + 1) % 8;
		out.index.push(mid, rim[j]!, rim[k]!);
		quad(out, f, [back[j]!, back[k]!, front[k]!, front[j]!], shade, {
			open: [0.32, 0.32, 0.93, 0.93],
		});
	}
}

export function dressed(
	out: Built,
	f: Frame,
	left: number,
	right: number,
	start: number,
	end: number,
	seed: number,
	depth: number,
) {
	const r = randomOf(
		seed,
		Math.round(f.at[0] * 10),
		Math.round(f.at[2] * 10),
		Math.round(left * 100),
	);
	let y = start;
	while (y < end - 0.001) {
		const dy = (y < 0.52 ? 0.364 : 0.233) + r() * 0.207;
		const h = y + dy > end - 0.188 ? end : y + dy;
		const course = (x: number, v: number) =>
			v === start || v === end
				? v
				: v +
					0.036 * Math.sin(x * 2.85 + v * 8.21 + seed) +
					0.018 * Math.sin(x * 5.54 + v * 4.8);
		let a = left,
			b = left;
		while (a < right - 0.001) {
			const dx = 0.27 + r() * 0.53 + (y < 0.52 ? 0.17 : 0);
			const c = a + dx > right - 0.262 ? right : a + dx,
				k = c === right ? c : c + 0.19 * (r() - 0.5);
			block(
				out,
				f,
				[
					[a, course(a, y)],
					[c, course(c, y)],
					[k, course(k, h)],
					[b, course(b, h)],
				],
				depth * (0.58 + 0.42 * r()),
				r,
			);
			a = c;
			b = k;
		}
		y = h;
	}
}
