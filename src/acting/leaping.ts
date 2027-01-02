/** A small leap where they stand: down on their knees a little, off the floor, and caught again. Nobody is off it longer than anybody who falls so far. */
import { laid } from "./arms";
import type { Built } from "./built";
import { type Bent, crouched } from "./lifting";
import type { Side } from "../people";
import { put } from "./poses";
import type { FootNow } from "./steps";
import { about, type Bones, both, eased, mix, X } from "./turns";

/** Seconds at which they leave the floor and are back on it: ../../../src/props/modelled/falling.ts has the needle go by the same. */
const OFF = 0.72;
const ON = 1.2;
/** Metres a second for each second that they fall. */
const FALLS = 9.8;

/** How far they are down on their knees, 0 to 1. */
const down = (t: number) =>
	eased(t, 0.02, 0.44) * (1 - eased(t, 0.46, OFF)) +
	0.8 * eased(t, ON, ON + 0.17) * (1 - eased(t, ON + 0.2, ON + 0.85));
/** Metres that they are over the floor. */
const high = (t: number) =>
	t <= OFF || t >= ON ? 0 : (FALLS / 2) * (t - OFF) * (ON - t);
/** How far they are drawn up in the air. */
const drawn = (t: number) =>
	eased(t, OFF, OFF + 0.2) * (1 - eased(t, ON - 0.2, ON));

/** Bends them for it, and has them up in the air. */
export function leapt(bones: Bones, built: Built, since: number): Bent {
	const bent = crouched(
		bones,
		built,
		{ knees: 1, back: 0.42 },
		0.42 * down(since),
		0,
	);
	bones.hips.y += high(since) - 0.02 * drawn(since);
	return bent;
}
/** Both feet go with them, and their toes hang. */
export const leaptFeet = (
	feet: Record<Side, FootNow>,
	since: number,
): Record<Side, FootNow> =>
	both((side) => {
		const foot = feet[side];
		const up = high(since);
		if (!up) return foot;
		const ankle = foot.ankle.clone();
		ankle.y += up + 0.05 * drawn(since);
		ankle.z -= 0.03 * drawn(since);
		return {
			...foot,
			ankle,
			turn: about(X, 24 * drawn(since)).multiply(foot.turn),
			down: false,
		};
	});
/** Their arms swing back as they go down, and up before them as they leap. */
export function flung(
	bones: Bones,
	built: Built,
	free: readonly Side[],
	{ much, since }: { much: number; since: number },
) {
	const up =
		eased(since, 0.4, OFF + 0.12) * (1 - eased(since, ON - 0.12, ON + 0.5));
	for (const side of free)
		laid(
			bones,
			put(bones, built, side, {
				at: [0.42, mix(-0.74, -0.22, up), mix(-0.12, 0.6, up)],
				into: [-0.6, -0.4 * up, 0.3],
				along: [0.1, mix(-1, 0.35, up), mix(0.1, 1, up)],
				aside: 50,
				curl: 0.35,
				low: 0.7,
			}),
			much,
		);
}
