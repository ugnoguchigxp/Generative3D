/**
 * Whoever weighs nothing: they are off the floor, their knees drawn up a little and their arms before them, as limbs come
 * to rest that nothing pulls down; and all of them goes slowly to and fro.
 */
import { Matrix4, Vector3 } from "three";
import type { PersonNow } from "../play";
import { laid } from "./arms";
import type { Built } from "./built";
import { type Side, sides } from "../people";
import { put } from "./poses";
import type { FootNow } from "./steps";
import { about, both, type Bones, eased, mix, X } from "./turns";

type Afloat = NonNullable<PersonNow["afloat"]>;

/** Metres and degrees that they go to either side of where they hang. */
const SWAY = { up: 0.035, side: 0.02, pitch: 3.2, roll: 3.6 };
/** Degrees that they lean forward. */
const LEANS = 7;
/** Never two alike: each has a time of their own. */
const slow = (since: number, seed: number, pace: number) =>
	Math.sin(since * pace + ((seed * 0.37 * pace) % 6.28));

/** From where they would stand to where they hang, about the middle of their body. */
export function adrift(
	{ much, high, since }: Afloat,
	{ seed, leg }: Built,
): Matrix4 {
	const rad = (much * Math.PI) / 180;
	const pitch = (LEANS + SWAY.pitch * slow(since, seed, 0.47)) * rad;
	const roll = SWAY.roll * slow(since, seed + 3, 0.36) * rad;
	const middle = 1.12 * leg;
	return new Matrix4()
		.makeTranslation(
			much * SWAY.side * slow(since, seed + 1, 0.31),
			high + much * SWAY.up * slow(since, seed, 0.62) + middle,
			0,
		)
		.multiply(new Matrix4().makeRotationX(pitch))
		.multiply(new Matrix4().makeRotationZ(roll))
		.multiply(new Matrix4().makeTranslation(0, -middle, 0));
}

/** Their feet, off the floor: one a little higher than the other, the toes hanging. */
export const dangling = (
	feet: Record<Side, FootNow>,
	built: Built,
	{ much, since }: Afloat,
): Record<Side, FootNow> =>
	both((side, g) => {
		const foot = feet[side];
		const swings = 0.03 * slow(since, built.seed + g, 0.7);
		const up = 0.24 + (g > 0 ? 0.05 : 0) + swings;
		const back = 0.1 + (g > 0 ? 0.07 : 0) - swings;
		const to = new Vector3(
			g * (built.feet[side].hip + 0.03 * built.leg),
			built.feet[side].high + up * built.leg,
			-back * built.leg,
		);
		// (The floor leaves the heel first.)
		const part = eased(much, 0, 1);
		return {
			...foot,
			ankle: new Vector3(
				mix(foot.ankle.x, to.x, part),
				mix(foot.ankle.y, to.y, part),
				mix(foot.ankle.z, to.z, part),
			),
			turn: about(X, 38 * part).multiply(foot.turn),
			toes: foot.toes * (1 - part),
			down: foot.down && !much,
			loose: part,
		};
	});

/** Arms that nothing pulls down: bent, before them and a little to the side. `free`: whose hand has nothing in it. */
export function drifting(
	bones: Bones,
	built: Built,
	{ much, since }: Afloat,
	free: readonly Side[],
) {
	for (const { side, g } of sides) {
		if (!free.includes(side)) continue;
		const goes = 0.05 * slow(since, built.seed + 5 * g, 0.53);
		laid(
			bones,
			put(bones, built, side, {
				at: [0.2, -0.36 + goes, 0.6],
				into: [-0.25, -1, 0.1],
				along: [0.05, 0.12, 1],
				aside: 60,
				curl: 0.35,
				low: 0.8,
			}),
			much,
		);
	}
}
