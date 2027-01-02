/** Where each rider of the ranks (./ranks.ts) is, second by second: numbers alone, for whoever draws them and for
 * whoever films them. More room between ranks for the horses. Positions are on the same field as the infantry, in
 * metres relative to the mark. */
import { measuresOf } from "../algorithms/horse/build";
import { paced, type GaitName, type Way } from "../algorithms/horse/motion";
import { horseValues } from "../algorithms/horse/values";
import { understood } from "../algorithms/values";
import type { marches, Side } from "./marches";
import { TARGET } from "./volley";

type Action = keyof typeof marches;
export type Soldier = { side: Side; i: number; phase: number; delay: number };

/** The common horse that all of them ride. */
export const measures = measuresOf(
	understood(horseValues, { breed: "warmblood", size: 0.94 }),
);
const right = Math.PI / 2;
const radius = 1.55;
const turn: Way = (gone) => {
	const angle = gone / radius;
	return {
		x: radius * Math.sin(angle),
		z: radius * (Math.cos(angle) - 1),
		yaw: right + angle,
	};
};
/** A whole way from one halt to the next, including the short steps at either end; `pace`: at so many parts of the gait's own. */
function pass(gait: GaitName, total: number, way?: Way, pace = 1) {
	return {
		gait,
		total,
		way,
		...paced(gait, total, measures.high, pace),
	};
}
export type Journey = ReturnType<typeof pass>;
/** Metres that a troop by itself gallops on, for some 45 seconds, and how much faster that is than the canter of one horse. */
const ON = { total: 320, pace: 1.3 };

export type Riding = {
	x: number;
	z: number;
	yaw: number;
	/** What they ride, and for how many seconds by now; without, they halt. */
	on?: { journey: Journey; since: number };
};
/** Has every rider of a formation be where they are at any second. */
export function formation(does: Action) {
	const wheel = pass("walk", Math.PI * radius, turn);
	const walk = pass("walk", 8);
	const trot = pass("trot", does === "past" ? 56 : 40);
	const charge =
		does === "gallop" || does === "shoot"
			? pass("canter", ON.total, undefined, ON.pace)
			: pass("canter", does === "past" ? 72 : 48);
	return ({ side, i, phase, delay }: Soldier, time: number): Riding => {
		const red = side === "red";
		const retreat = does === "rout" || does === "past";
		const turning = does === "turns-round";
		const files = turning || side === "pale" ? 4 : 7;
		const row = Math.floor(i / files),
			file = i % files;
		const gap = turning ? 4.3 : 4.05;
		// Keep the rear rank clear of the view from the start of the road.
		const centre = turning
			? 15
			: does === "meet"
				? 6
				: does === "chase"
					? 4
					: 0;
		let x = centre + (red ? 1 + gap * row : -5.5 - gap * row);
		let z = -1.8 - file * (turning ? 3.32 : 1.48);
		let yaw = red ? -right : right;
		const halts = (): Riding => ({ x, z, yaw });
		if (does === "meet" || does === "helped") return halts();
		if (does === "under-fire") {
			x = TARGET.x + 1.7 * (i % 7) - 5.1 + 0.3 * phase;
			z = TARGET.z + 5 - 3.6 * Math.floor(i / 7);
			yaw = -0.38 + 0.2 * (phase - 0.5);
			return halts();
		}

		let journey = charge;
		let t = time - 0.55 * delay;
		if (does === "alone") {
			x += 9;
			journey = walk;
		} else if (does === "gallop" || does === "shoot") {
			// Three lanes between the road and the stones behind it on the plain: whoever
			// is in the middle one rides level with the gaps, and none is in step.
			const [rank, lane] = [Math.floor(i / 3), i % 3];
			x = 8.8 - 3.9 * rank - 1.95 * (lane % 2) + 0.7 * (phase - 0.5);
			// (Whoever holds a bow out to their left has that much room there.)
			z = -2.5 - lane * (does === "shoot" ? 1.9 : 1);
			yaw = right;
			t = time - 0.24 * phase;
		} else if (turning) {
			// Both formations wheel away from the cast. Each file keeps
			// its own lane. The pursuers break away before the countercharge.
			t -= red ? 0.12 : 1.58;
			yaw = right;
			if (t <= 0) return halts();
			const arc = turn(wheel.gone(t));
			x += arc.x;
			z += arc.z;
			yaw = arc.yaw;
			if (t < wheel.seconds)
				return { x, z, yaw, on: { journey: wheel, since: t } };
			t -= wheel.seconds + (red ? 2.2 : 0.1);
		} else if (retreat) {
			yaw = right;
			const from = does === "past" ? -27 : -10;
			x = from - (red ? 19 : 0) - row * gap;
			if (red) journey = trot;
			else {
				z -= file * 0.36 + phase * 0.31;
				t -= file * 0.19 + phase * 0.07;
			}
		} else {
			yaw = right;
			if (!red) {
				t -= 0.85 + file * 0.16;
				z -= phase * 0.18;
			}
		}
		if (t <= 0) return halts();
		x += Math.sin(yaw) * journey.gone(t);
		if (t >= journey.seconds) return halts();
		return { x, z, yaw, on: { journey, since: t } };
	};
}
