/** The dog with three heads, of black stone, sitting on its base: it lets everybody in, and nobody out (Hesiod, Theogony 767-773). */
import type { Mesh } from "../mesh";
import { merged, skinOf } from "../skin";
import { fbm2 } from "../value-noise";
import type { V } from "../vector";

/** Round pieces from one place to another, each as thick at its ends as is said, in heights of the beast. */
type Limb = readonly [from: V, to: V, thick: number, thin: number];
function off([x, y, z]: V, [a, b, r, s]: Limb) {
	const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
	const p = [x - a[0], y - a[1], z - a[2]] as const;
	const t = Math.min(
		1,
		Math.max(
			0,
			(p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) /
				(d[0] ** 2 + d[1] ** 2 + d[2] ** 2),
		),
	);
	return (
		r +
		(s - r) * t -
		Math.hypot(p[0] - d[0] * t, p[1] - d[1] * t, p[2] - d[2] * t)
	);
}
const both = (limbs: readonly Limb[]): Limb[] =>
	limbs.flatMap((it) => [
		it,
		[
			[-it[0][0], it[0][1], it[0][2]],
			[-it[1][0], it[1][1], it[1][2]],
			it[2],
			it[3],
		] as const,
	]);
/** It sits: its chest upright over its forelegs, its haunches on the ground behind them. */
const body: readonly Limb[] = [
	[[0, 0.2, -0.3], [0, 0.42, -0.02], 0.165, 0.165],
	[[0, 0.4, -0.04], [0, 0.56, 0.1], 0.17, 0.16],
	[[0, 0.36, 0.14], [0, 0.52, 0.16], 0.1, 0.13],
	...both([
		[[0.13, 0.17, -0.27], [0.18, 0.14, -0.08], 0.135, 0.1],
		[[0.18, 0.14, -0.08], [0.18, 0.05, 0.02], 0.075, 0.05],
		[[0.18, 0.035, -0.06], [0.185, 0.032, 0.13], 0.04, 0.045],
		[[0.12, 0.5, 0.12], [0.135, 0.3, 0.19], 0.085, 0.058],
		[[0.135, 0.3, 0.19], [0.135, 0.06, 0.2], 0.052, 0.042],
		[[0.135, 0.04, 0.2], [0.14, 0.035, 0.28], 0.047, 0.042],
	]),
	[[0, 0.09, -0.4], [0.16, 0.04, -0.52], 0.045, 0.036],
	[[0.16, 0.04, -0.52], [0.31, 0.04, -0.36], 0.036, 0.022],
];
/** A head on its neck, turned by so much and held so high. */
function head(turn: number, up: number, reach: number): Limb[] {
	const [c, s] = [Math.cos(turn), Math.sin(turn)];
	const at = ([x, y, z]: V): V => [
		x * c + (z + reach) * s,
		y + up,
		-x * s + (z + reach) * c + 0.06,
	];
	const limb = (a: V, b: V, r: number, t: number): Limb => [at(a), at(b), r, t];
	return [
		[[0.07 * Math.sign(turn), 0.55, 0.08], at([0, 0.02, -0.03]), 0.115, 0.088],
		limb([0, 0.03, 0], [0, 0.035, 0.05], 0.088, 0.075),
		limb([0, 0.015, 0.08], [0, -0.005, 0.18], 0.055, 0.04),
		limb([0, -0.045, 0.05], [0, -0.055, 0.155], 0.035, 0.026),
		limb([0.05, 0.07, 0.045], [0.032, 0.062, 0.095], 0.026, 0.02),
		limb([-0.05, 0.07, 0.045], [-0.032, 0.062, 0.095], 0.026, 0.02),
		limb([0.055, 0.09, -0.005], [0.082, 0.18, -0.02], 0.034, 0.008),
		limb([-0.055, 0.09, -0.005], [-0.082, 0.18, -0.02], 0.034, 0.008),
	];
}
const heads = [
	head(0, 0.85, 0.09),
	head(0.72, 0.76, 0.17),
	head(-0.72, 0.78, 0.17),
];

/** So many metres high, its feet at y = 0, looking along +z. */
export function beast(high: number): Mesh {
	const solid = (x: number, y: number, z: number) => {
		const at: V = [x, y, z];
		let all = -1;
		for (const limb of body) all = merged(all, off(at, limb), 0.05);
		// (Its coat lies in long locks over neck and chest.)
		for (const own of heads) {
			let one = -1;
			for (const [i, limb] of own.entries())
				one = merged(one, off(at, limb), i ? 0.022 : 0.05);
			all = merged(all, one, 0.035);
		}
		return Math.max(
			all +
				0.012 *
					(fbm2(x * 34 + z * 9, y * 9, 3) - 0.5) *
					(y > 0.3 && y < 0.82 ? 1 : 0.3),
			-1,
		);
	};
	const { position, ...rest } = skinOf(
		solid,
		{ from: [-0.42, -0.01, -0.64], to: [0.42, 1.14, 0.52], each: 0.0135 },
		0.12,
	);
	return { position: position.map((v) => v * high), ...rest };
}
