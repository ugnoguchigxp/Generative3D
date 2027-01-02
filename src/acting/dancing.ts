/** A merry dance of somebody alone, for joy: both arms up, from one foot to the other; on their way somewhere but their arms and their back do it. */
import { laid } from "./arms";
import type { Built } from "./built";
import type { Side } from "../people";
import { put, sideOf } from "./poses";
import type { FootNow } from "./steps";
import { about, type Bones, both, X, Z } from "./turns";

/** How often they sway to one side and back in a second. */
const OFTEN = 0.95;
/** How high a foot goes as the weight is on the other: metres, of a leg as long as `LEG`. */
const HIGH = 0.12;
const LEG = 0.8;
type Dancing = { much: number; since: number };
/** To the left at 1, to the right at -1. */
export const sway = (since: number) => Math.sin(2 * Math.PI * OFTEN * since);
/** How far a foot is up: while they are over the other. */
const lifted = (since: number, side: Side) =>
	Math.max(0, -sideOf(side) * sway(since)) ** 2;

/** Their back goes over to one side and the other. */
export const swayed = (bones: Bones, { much, since }: Dancing) =>
	bones.add("spine_1", about(Z, -11 * much * sway(since)));
/** Their weight goes to the foot that stands. */
export function hops(bones: Bones, { much, since }: Dancing) {
	bones.hips.x += 0.04 * much * sway(since);
	bones.hips.y -= 0.014 * much * (1 - Math.abs(sway(since)));
}
/** Feet that go up by turns, each where it stands. */
export function hopped(
	feet: Record<Side, FootNow>,
	{ leg }: Built,
	{ much, since }: Dancing,
): Record<Side, FootNow> {
	return both((side) => {
		const foot = feet[side];
		const high = much * lifted(since, side);
		if (high < 1e-3) return foot;
		const ankle = foot.ankle.clone();
		ankle.y += (HIGH * leg * high) / LEG;
		return {
			...foot,
			ankle,
			turn: about(X, 10 * high).multiply(foot.turn),
			down: false,
		};
	});
}
/** Both hands over the head, that go over to the side to which they sway. */
export function danced(
	bones: Bones,
	built: Built,
	free: readonly Side[],
	{ much, since }: Dancing,
) {
	const goes = sway(since);
	for (const side of free) {
		const g = sideOf(side);
		const pose = put(bones, built, side, {
			at: [0.35 + 0.16 * g * goes, 0.83 - 0.07 * g * goes, 0.24],
			into: [-0.5, 0, 1],
			along: [0.1 + 0.3 * g * goes, 1, 0],
			aside: 80,
			curl: 0.2,
			low: 0.6,
		});
		laid(bones, pose, much);
	}
}
