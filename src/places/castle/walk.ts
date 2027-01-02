/** The way up to a castle, for an eye that goes along it: where it is after so many metres, and what it looks at. */
import type { Castle } from "../../algorithms/castle";

export type At = readonly [x: number, y: number, z: number];
/** How high an eye is over the ground, and how far ahead it looks. */
const EYE = 1.62;
const AHEAD = 11;

export function wayUp(c: Castle) {
	const step = 0.5;
	const line: At[] = [];
	for (const [i, p] of c.route.entries()) {
		const next = c.route[i + 1];
		if (!next) {
			line.push([p[0], c.floor(...p), p[1]]);
			break;
		}
		const long = Math.hypot(next[0] - p[0], next[1] - p[1]);
		for (let d = 0; d < long; d += step) {
			const [x, z] = [
				p[0] + ((next[0] - p[0]) * d) / long,
				p[1] + ((next[1] - p[1]) * d) / long,
			];
			line.push([x, c.floor(x, z), z]);
		}
	}
	// Corners are cut a little, and steps are not felt one by one. (Never through a post: it is less than half a gate.)
	const smoothed = (own: At[], reach: number) =>
		own.map((_, i): At => {
			const near = own.slice(Math.max(0, i - reach), i + reach + 1);
			return [0, 1, 2].map(
				(k) => near.reduce((s, p) => s + p[k]!, 0) / near.length,
			) as unknown as At;
		});
	const eyes = smoothed(smoothed(line, 2), 2);
	const total: number[] = [0];
	for (let i = 1; i < eyes.length; i++)
		total.push(
			total[i - 1]! +
				Math.hypot(
					eyes[i]![0] - eyes[i - 1]![0],
					eyes[i]![2] - eyes[i - 1]![2],
				),
		);
	const length = total.at(-1) ?? 0;
	const on = (d: number): At => {
		const at = Math.min(length, Math.max(0, d));
		let [low, high] = [0, total.length - 1];
		while (high - low > 1) {
			const mid = (low + high) >> 1;
			if (total[mid]! <= at) low = mid;
			else high = mid;
		}
		const t =
			high > low ? (at - total[low]!) / (total[high]! - total[low]! || 1) : 0;
		const [a, b] = [eyes[low]!, eyes[high] ?? eyes[low]!];
		return [
			a[0] + (b[0] - a[0]) * t,
			a[1] + (b[1] - a[1]) * t,
			a[2] + (b[2] - a[2]) * t,
		];
	};
	return {
		length,
		/** Where one stands after `d` metres, and what lies ahead: at the end, the keep. */
		at(d: number): { eye: At; ahead: At } {
			const here = on(d);
			const eye: At = [here[0], here[1] + EYE, here[2]];
			const left = length - d;
			const next = on(d + AHEAD);
			const end = c.keep?.at ?? c.wards[0]!.rim[0]!;
			const t = Math.max(0, 1 - left / AHEAD);
			return {
				eye,
				ahead: [
					next[0] + (end[0] - next[0]) * t,
					next[1] + EYE + 0.35 + t * 3,
					next[2] + (end[1] - next[2]) * t,
				],
			};
		},
	};
}
