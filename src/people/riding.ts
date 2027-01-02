import { Vector3 } from "three";
import type { Side } from "./rig";

/** Shared targets for a live performer and an exported riding loop.
 * All distances are in metres in the horse's frame. The phase runs from 0 to 1. */
export function ridingTargets(
	leg: number,
	span: number,
	saddle: Vector3,
	width: number,
	phase: number,
	pace: number,
	pull: {
		left?: number;
		right?: number;
		gait?: "walk" | "trot" | "canter" | "gallop";
	} = {},
) {
	const w = phase * 2 * Math.PI;
	const take = Math.max(pull.left ?? 0, pull.right ?? 0);
	// For the seated trot absorb both diagonal beats. Walking moves each hip in
	// turn, canter rocks the trunk once, gallop lifts the seat above the saddle.
	let lift: number,
		advance: number,
		tilt: number,
		sway: number,
		reach: number,
		follow: number;
	switch (pull.gait) {
		case "walk":
			lift = 0.006 * (1 - Math.cos(2 * w + 0.8));
			advance = 0.009 * Math.sin(2 * w - 0.1);
			tilt = 2.2 + 1.4 * Math.sin(2 * w + 0.8);
			sway = 2.7 * Math.sin(w + 0.45);
			reach = 0.028;
			follow = 0.63 * Math.sin(2 * w + 0.9);
			break;
		case "trot":
			lift = 0.021 * (1 - Math.cos(2 * w + 1.45));
			advance = 0.008 * Math.sin(2 * w + 0.86);
			tilt = 6 - 2.6 * Math.cos(2 * w + 0.42);
			sway = 1.25 * Math.sin(w);
			reach = 0.064;
			follow = -0.45 * Math.cos(2 * w + 1.2);
			break;
		case "canter":
			lift = 0.02 * (1 - Math.cos(w + 0.75));
			advance = 0.028 * Math.sin(w + 1.1);
			tilt = 11 + 5.6 * Math.sin(w + 2.1);
			sway = 1.6 * Math.sin(w - 0.45);
			reach = 0.12;
			follow = Math.sin(w + 0.6);
			break;
		default:
			lift = 0.055 * (0.5 + 0.5 * Math.cos(w - 1.48));
			advance = 0.013 * Math.sin(w);
			tilt = 21 - 4.2 * Math.cos(w - 0.6);
			sway = 1.3 * Math.sin(w - 0.4);
			reach = 0.18;
			follow = Math.cos(w + 0.32);
	}
	const lean = pace * tilt + 5 * take;
	const roll = pace * sway;
	const rise = pace * lift;
	const swing = pace * follow;
	const hips = saddle
		.clone()
		.add(new Vector3(0, leg * (0.121 + rise), -leg * (0.042 + pace * advance)));
	const tip = -6 - (3 * rise) / 0.055;
	const tread = (g: number) =>
		saddle
			.clone()
			.add(new Vector3(g * (width + leg * 0.104), -leg * 0.644, leg * 0.215));
	const palm = (side: Side, g: number) => {
		const effort = pull[side] ?? 0;

		return hips
			.clone()
			.add(
				new Vector3(
					g * span * (0.219 + effort * 0.043),
					span * (0.337 - 0.063 * pace + 0.045 * swing + 0.155 * effort),
					span * (0.658 + reach * pace + 0.069 * swing - 0.121 * effort),
				),
			);
	};
	return { hips, lean, roll, tip, tread, palm };
}
