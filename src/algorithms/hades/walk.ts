/** The way of those who come: from the boat through the gate, up the great stair, and out to where all of it is seen; and where one can go besides. */
import { mix } from "../vector";
import type { Field } from "../skin";
import {
	floorAt,
	groundAt,
	hall,
	landAt,
	nearest,
	pier,
	ramp,
	rampLong,
	rimAt,
	river,
	styx,
	tartarus,
	terrace,
	upper,
} from "./plan";
import type { Foot } from "./cave";
import type { Tree } from "./planted";
import type { Block } from "./stone";

/** So high are the eyes of one who walks there, and so many metres does one go in a second. */
export const EYES = 1.6;
export const PACE = 2.3;
type Point = readonly [x: number, z: number];
const [out, back] = ramp.lanes.map(([a, b]) => (a + b) / 2) as [number, number];
const turning = ramp.from + rampLong + 1.5;
export const procession: readonly Point[] = [
	[pier.x, pier.to - 0.6],
	[pier.x, 161.5],
	[pier.x - 4, 157.5],
	[13, 157.5],
	[8.4, river.from - 2.2],
	[0, river.from - 2.2],
	[0, 14],
	[1, out],
	[turning, out],
	[turning, back],
	[ramp.middle, back],
	[0, back + 0.4],
];
/** And from there to the thrones. */
export const entering: readonly Point[] = [
	[0, back],
	[0, hall.front + 6],
	[0, hall.front - 2],
	[0, hall.back + 9],
];
/** Where one is after so many metres of a way, and how long all of it is. */
export function onWay(
	way: readonly Point[],
	metres: number,
): { at: Point; whole: number } {
	let whole = 0;
	let at: Point | undefined;
	for (let i = 1; i < way.length; i++) {
		const [[x, z], [u, v]] = [way[i - 1]!, way[i]!];
		const long = Math.hypot(u - x, v - z);
		if (!at && metres <= whole + long) {
			const t = Math.max(0, metres - whole) / long;
			at = [mix(x, u, t), mix(z, v, t)];
		}
		whole += long;
	}
	return { at: at ?? way.at(-1)!, whole };
}

/** So wide is whoever walks, to either side. */
const BODY = 0.28;
/** Whether there is room for somebody to stand: not in a wall, a column or a trunk, nor in water, fire or rock. */
export const roomAt =
	(
		blocks: readonly Block[],
		trees: readonly Tree[],
		feet: readonly Foot[],
		rock: Field,
	) =>
	(x: number, z: number) => {
		const on = groundAt(x, z);
		for (const { x: a, z: b, wide, deep, low, high } of blocks)
			if (
				x > a - BODY &&
				x < a + wide + BODY &&
				z > b - BODY &&
				z < b + deep + BODY &&
				low + high > on + 0.5 &&
				low < on + EYES
			)
				return false;
		if (trees.some((it) => Math.hypot(it.x - x, it.z - z) < BODY + 0.22))
			return false;
		if (feet.some((it) => Math.hypot(it.x - x, it.z - z) < BODY + it.wide))
			return false;
		if (rock(x, on + EYES, z) > -0.6) return false;
		if (floorAt(x, z) !== undefined)
			return (
				Math.abs(on - terrace.y) > 0.01 ||
				z < 0 ||
				z < ramp.lanes[1]![1] - BODY - 0.36
			);
		if (
			landAt(x, z) < river.y + 0.25 ||
			(z > river.from - 6 && z < river.to - 2 && on < 0.6)
		)
			return false;
		if (nearest(styx.way, x, z).far < 5 || rimAt(x, z) > 0.99) return false;
		const ring = Math.hypot(x - tartarus.x, z - tartarus.z);
		return ring > tartarus.bank + 2 && on < upper;
	};
