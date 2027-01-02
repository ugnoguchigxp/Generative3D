import { block, post, type Solid } from "../../algorithms/solid";
import { clamp, mix, type V } from "../../algorithms/vector";
import { leant, put } from "./soft";

/** An easel leans back by so many radians, and its third leg stands out behind by so much of its height. */
const LEANS = 0.17;
const BEHIND = 0.34;

export const easelTilt = (low: number) => leant(LEANS, [0, low, 0]);
export function easel(
	legs: Solid,
	feet: Solid,
	rails: Solid,
	x: number,
	tall: number,
	low: number,
	edge: number,
	back: number,
	far: number,
) {
	const to = easelTilt(low);
	const top = low + tall;
	const laid = (out: Solid, make: () => void) => put(out, make, to);
	const beam = clamp(0.02 + 0.012 * tall, 0.022, 0.04);
	const inner = x * 0.62;
	/** The line of its legs behind the board, from the floor up to over it. */
	const plane = -back - beam / 2;
	const high = top + edge + Math.min(0.09, 0.12 * tall);
	const at = (px: number, y: number, z = plane) => to([px, y, z]);
	/** So high along the board, a leg would be on the floor. */
	const ends = low - (low + Math.sin(LEANS) * plane) / Math.cos(LEANS);
	/** Leant over without being tilted: so its foot lies flat on the floor. */
	const leg = (a: V, b: V) =>
		put(
			legs,
			() => post(legs, [0, 0, 0], [0, b[1], 0], [beam, beam], { sides: 10 }),
			([px, y, pz]) => [
				px + mix(a[0], b[0], y / b[1]),
				y,
				pz + mix(a[2], b[2], y / b[1]),
			],
		);
	for (const g of [-1, 1])
		leg(at(g * inner * 1.22, ends), at(g * inner * 0.5, high));
	const over = at(0, high - 0.06);
	leg(
		[0, 0, over[2] - BEHIND * (over[1] + 0.2)],
		[0, over[1], over[2] - beam * 0.6],
	);
	const bar = at(0, high - 0.05);
	block(
		feet,
		[-inner * 0.62, bar[1] - beam * 0.7, bar[2] - beam * 0.9],
		[inner * 0.62, bar[1] + beam * 0.7, bar[2] - beam * 0.05],
		0.002,
	);
	const under = low - edge - 0.008 - beam * 0.4;
	laid(rails, () =>
		block(
			rails,
			[-inner * 1.2, under - beam * 0.4, plane - beam * 0.4],
			[inner * 1.2, under + beam * 0.4, far],
			0.002,
		),
	);
}
