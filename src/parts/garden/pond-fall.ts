import type { WaterfallForm } from "../../algorithms/waterfall";
import { fall, WATER } from "./pond-shape";
import type { Pond } from "./standing";

/** The water that comes down into a pond (../waterfalls), between the stones that are set for it (./pond-side.ts). */

/** From the edge of the land: how far in the stone's lip is that it leaves, and how far in the one ends that it breaks on. */
const [LIP, BREAKS] = [0.9, 0.3] as const;
export const pondFall: WaterfallForm = {
	lip: [
		[-0.27, 0],
		[0.27, 0],
	],
	banks: [
		[
			[-0.6, 0.2],
			[-3, 0.8],
		],
		[
			[0.6, 0.2],
			[3, 0.8],
		],
	],
	high: 2,
	rise: 0.1,
	flow: 0.065,
	ragged: [0.02, 0.2],
	notches: [],
	ledges: [[1.42, LIP - BREAKS]],
	uneven: 0.6,
	lean: 0.02,
	fan: 0.12,
	rock: { cap: 2, under: 0, block: [0.6, 0.4], push: 0.05 },
	talus: 0,
	river: [0.55, 0.02, 0.1],
	holds: 1,
	deep: 1,
	mist: [0.5, 0.5],
	pool: 1.25,
	fine: 0.03,
};
/** Where the middle of its lip lies, from the piece's own origin; which way it falls there; and how high its water stands. */
export function fallIn({ place }: Pond) {
	const [c, s] = fall.out;
	const at = (to: number) => place(fall.l + c * to, fall.v + s * to, WATER);
	const [x, , z] = at(LIP);
	const [ahead, , beside] = at(LIP - 1);
	return { x, z, turn: Math.atan2(ahead - x, beside - z) };
}
