/** The way that is made for whoever is let in: from the clouds through the gate, over the square, up to the empty throne. */
import { gateAt, lower, onLower, SQUARE, TERRACE } from "./plan";
import type { Point } from "./tracts";

/** So high are the eyes of one who walks there, and so many metres does one go in a second. */
export const EYES = 1.6;
export const PACE = 2.3;
export const procession: readonly Point[] = [
	onLower(gateAt + 17),
	onLower(gateAt),
	onLower(lower.head),
	[5.5, TERRACE.to - 5],
	[0, 78],
	[0, SQUARE.deep - 4],
	[-6, 7.5],
	[-6, -7.5],
	[0, -17],
	[0, -43.6],
	[3.8, -45],
	[3.8, -49.4],
	[0, -54],
	[0, -79.4],
];
/** Where one is after so many metres of a way, and how long all of it is. */
export function onWay(
	way: readonly Point[],
	metres: number,
): { at: Point; whole: number } {
	let whole = 0;
	let at = way.at(-1)!;
	let there = false;
	for (let i = 1; i < way.length; i++) {
		const [[x, z], [u, v]] = [way[i - 1]!, way[i]!];
		const long = Math.hypot(u - x, v - z);
		if (!there && metres <= whole + long) {
			const t = Math.max(0, metres - whole) / long;
			at = [x + (u - x) * t, z + (v - z) * t];
			there = true;
		}
		whole += long;
	}
	return { at, whole };
}
