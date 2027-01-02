/**
 * Fingers at work on what goes by itself on the table: their tips are where the thing says that they are, and so go with
 * a grain, a card or a pair of tweezers (`handle` in ../../../src/play/gestures.ts). Metres in their own frame.
 */
import { Vector3 } from "three";
import type { Handled } from "../player";
import { arm, between, handAt, laid, type Touch } from "./arms";
import type { Built } from "./built";
import type { Gesturing } from "./gestures";
import type { Side } from "../people";
import {
	about,
	all,
	type Bones,
	clamp,
	eased,
	mix,
	span,
	X,
	Y,
	Z,
} from "./turns";
import { pinch } from "./writing";

/** From the wrist to between the tips of thumb and forefinger as they meet: along the fingers, out of the palm, and across it, of a hand as long as this. */
const TIPS = { along: 0.093, out: 0.0485, across: 0.004, of: 0.077 };
/** Degrees that a hand comes in from the side, points down, and has its thumb up. */
const COMES = { round: 26, down: 40, rolls: 42 };
/** How straight an arm is at the most; and degrees that they bend and turn for more than that, and bend at the least. */
const STRAIGHT = 0.95;
const BENDS = { most: 40, least: 6, turns: 34 };
/** Of the bend, how much is at the hips. */
const HIPS = 0.55;
/** Metres that a hand is higher, and nearer to them, halfway from their lap: it comes round the edge of the table. */
const CLEARS = { up: 0.15, back: 0.09 };

/** Where the palm is and how it is turned with the tips there. */
function touching(
	bones: Bones,
	built: Built,
	side: Side,
	tips: Vector3,
): Touch & { along: Vector3 } {
	const g = side === "right" ? 1 : -1;
	const { palm, fingers, faces, across } = built.hands[side];
	const from = bones.at(`${side}_arm`);
	const facing =
		(Math.atan2(tips.x - from.x, Math.max(0.12, tips.z - from.z)) * 180) /
		Math.PI;
	const lean = all(
		about(Y, 0.6 * clamp(facing, -50, 50) + COMES.round * g),
		about(X, COMES.down),
		about(Z, COMES.rolls * g),
	);
	const along = Z.clone().applyQuaternion(lean);
	const into = Y.clone().negate().applyQuaternion(lean);
	// (Along the fingers and out of the palm it is as the hand has it; across, its own thumb's side.)
	const name = `${side}_hand`;
	const scale =
		bones.rest(name).distanceTo(bones.rest(`${name}_middle_1`)) / TIPS.of;
	const sideways = along.clone().cross(into);
	const own = (it: Vector3) =>
		along
			.clone()
			.multiplyScalar(it.dot(fingers))
			.addScaledVector(into, it.dot(faces))
			.addScaledVector(sideways, it.dot(across));
	const grip = fingers
		.clone()
		.multiplyScalar(TIPS.along * scale)
		.addScaledVector(faces, TIPS.out * scale)
		.addScaledVector(across, g * TIPS.across * scale);
	return {
		palm: tips.clone().add(own(palm.clone().sub(grip))),
		into,
		along,
	};
}

function bend(bones: Bones, side: Side, much: number) {
	const g = side === "right" ? 1 : -1;
	const pitch = mix(BENDS.least, BENDS.most, much);
	bones.add("hips", about(X, HIPS * pitch));
	for (const name of ["spine_1", "spine_2", "spine_3"])
		bones.add(
			name,
			all(
				about(Y, (g * BENDS.turns * much) / 3),
				about(X, ((1 - HIPS) * pitch) / 3),
			),
		);
	return HIPS * pitch;
}

/** Bends them as far as the arm needs it, and no further; says how far they are bent at the hips. */
export function bentOver(
	bones: Bones,
	built: Built,
	shows: Gesturing,
	sits?: boolean,
) {
	const { works, hand } = shows;
	if (!works) return { deep: 0, open: 0, pitch: 0 };
	const names = ["hips", "spine_1", "spine_2", "spine_3"];
	const kept = names.map((name) => [name, bones.own(name).clone()] as const);
	const back = () => {
		for (const [name, turn] of kept) bones.turns.set(name, turn.clone());
	};
	const far = (much: number) => {
		bend(bones, hand, much);
		const palm = touching(bones, built, hand, works.at).palm;
		const off = palm.distanceTo(bones.at(`${hand}_arm`));
		back();
		return off;
	};
	let [least, most] = [0, 1];
	if (far(0) <= STRAIGHT * built.arm) most = 0;
	for (let i = 0; i < 10 && most > 0; i++) {
		const half = (least + most) / 2;
		if (far(half) > STRAIGHT * built.arm) least = half;
		else most = half;
	}
	const much = works.much * shows.much;
	const pitch = bend(bones, hand, most);
	const bent = names.map((name) => bones.own(name).clone());
	for (const [i, [name, turn]] of kept.entries())
		bones.turns.set(name, turn.clone().slerp(bent[i]!, much));
	// (Whoever stands has their weight over their feet all the same.)
	if (!sits)
		bones.hips.z -= 0.2 * Math.sin((pitch * much * Math.PI) / 180) * 0.6;
	shows.sees = works.at.clone();
	return { deep: 0, open: 0, pitch: pitch * much };
}

/** Has their hand at it, or on its way there or back. */
export function atIt(
	bones: Bones,
	built: Built,
	side: Side,
	works: Handled,
	shown: number,
) {
	const much = works.much * shown;
	if (much <= 0) return;
	const goal = touching(bones, built, side, works.at);
	const part = span(much, 0, 1, 0.3);
	const way = between(handAt(bones, built, side), goal, part);
	const clear = Math.sin(Math.PI * part);
	way.palm.y += CLEARS.up * clear;
	way.palm.z -= CLEARS.back * clear;
	const { turns } = arm(bones, built, side, way, {
		along: goal.along,
		firm: 1,
		aside: 50,
		low: -0.05,
		curl: 0.3,
	});
	laid(bones, turns, eased(much, 0, 0.2));
	pinch(bones, built, side, eased(much, 0.2, 0.8) * mix(0.62, 1, works.grips));
}
