/** A pen supported by three fingers. All lengths are in metres in the writer's frame. */
import { Matrix4, Quaternion, Vector3 } from "three";
import type { Used } from "../player";
import { arm, between, handAt, laid, type How } from "./arms";
import type { Built, Hand } from "./built";
import type { Side } from "../people";
import {
	about,
	all,
	type Bones,
	eased,
	frame,
	inverse,
	mix,
	span,
	X,
	Y,
	Z,
} from "./turns";
import type { Using } from "./using";

/** Bend at each knuckle, and splay across the back of the hand, in degrees. */
const curls = {
	index: [33, 54, 22, 3],
	middle: [50, 50, 36, -10],
	ring: [46, 78, 43, 1],
	pinky: [52, 80, 40, -1],
} as const;

/** The turns of all five fingers. The thumb is opposed to the index pad, and the middle finger lies under the shaft. */
export function pinched(
	{ fingers, faces, across }: Hand,
	side: Side,
): Map<string, Quaternion> {
	const g = side === "right" ? 1 : -1;
	const bend = (degree: number) => about(across, degree);
	const out = new Map<string, Quaternion>();
	const pose = (digit: string, base: Quaternion, mid: number, end: number) => {
		for (const [i, q] of [base, bend(mid), bend(end)].entries())
			out.set(`${side}_hand_${digit}_${i + 1}`, q);
	};
	for (const [digit, [start, mid, end, spread]] of Object.entries(curls))
		pose(digit, all(about(faces, g * spread), bend(start)), mid, end);
	pose(
		"thumb",
		all(about(fingers, -38.5 * g), about(faces, 13.5 * g), bend(-9)),
		3,
		22.5,
	);
	return out;
}
export const pinch = (bones: Bones, built: Built, side: Side, much: number) =>
	laid(bones, pinched(built.hands[side], side), much);

/** How long a line is, how far one is below another, and how far the first is above the middle of the sheet. */
export const LINES = { long: 0.1, below: 0.021, first: 0.021 } as const;
/** Which of the four lines the pen is on, and how much of that is written: for whoever has the words come after the nib. */
export function lineAt(goes: number) {
	const row = Math.min(3, Math.floor(goes * 4));
	const t = goes * 4 - row;
	return { row, t, along: span(t, 0, row === 3 ? 1 : 0.76, 0.12) };
}
/** Four passes along the paper, lifting at line breaks and stopping at the end of the last line. */
function ink(goes: number, leftward = false) {
	const { row, t, along } = lineAt(goes);
	const back = row < 3 ? eased(t, 0.76, 1) : 0;
	const line = along - back;
	const stroke = Math.sin(36 * along) * Math.sin(Math.PI * along);
	return new Vector3(
		(leftward ? line - 0.5 : 0.5 - line) * LINES.long,
		0.0006 + 0.009 * Math.sin(Math.PI * back),
		LINES.first - (row + back) * LINES.below + 0.0024 * stroke,
	);
}

type Writing = {
	use: Using;
	manner: How;
	sheet: Matrix4;
	on: Vector3;
	leftward?: boolean;
	mark?: readonly [number, number, number];
};

/** Lift the free hand over the desk, then rest two fingertips on the flat part of the margin. */
export function steadyPage(
	bones: Bones,
	built: Built,
	side: Side,
	sheet: Matrix4,
	margin: number,
	much: number,
) {
	const g = side === "left" ? 1 : -1;
	const hand = built.hands[side];
	const size = hand.palm.length();
	const tilt = all(about(Y, -36 * g), about(X, 10));
	const along = Z.clone().applyQuaternion(tilt).transformDirection(sheet);
	const into = Y.clone()
		.negate()
		.applyQuaternion(tilt)
		.transformDirection(sheet);
	// The pads are below the wrist by about three fifths of a palm length.
	const height = 0.6 * size - hand.palm.dot(hand.faces) + 0.0006;
	const palm = new Vector3(
		g * (margin + size),
		height,
		-1.1 * size,
	).applyMatrix4(sheet);
	const from = handAt(bones, built, side);
	const part = span(much, 0, 0.9, 0.32);
	const way = between(from, { palm, along, into }, part);
	// Clear the near edge before reaching across the desk from the lap.
	way.palm.y += 0.13 * Math.sin(Math.PI * part);
	const pull = Math.sin(Math.PI * span(much, 0, 0.55, 0.12));
	way.palm.addScaledVector(Z.clone().transformDirection(sheet), -0.09 * pull);
	const { turns } = arm(bones, built, side, way, {
		along,
		firm: 1,
		aside: 55,
		low: -0.1,
		curl: 0.22,
		spread: 1.2,
	});
	turns.set(`${side}_hand_thumb_1`, about(hand.across, -40));
	laid(bones, turns, eased(much, 0, 0.16));
}

/**
 * How a writing hand lies on a level sheet, whose far edge is on +Z: rolled on to its outer edge, the fingers going away
 * from whoever writes. `round`: degrees that it turns on the sheet; `inward` and `steep`: 0 at a desk, 1 from high above.
 */
export const leanOf = (side: Side, inward = 0, steep = 0, round = 0) => {
	const g = side === "right" ? 1 : -1;
	return all(
		about(Y, mix(14, 44, inward) * g + round),
		about(X, mix(-4, 24, steep)),
		about(Z, mix(46, 24, steep) * g),
	);
};

/** Solve the wrist from the nib instead of aiming the palm at the paper. */
function reach(
	bones: Bones,
	built: Built,
	side: Side,
	nib: Vector3,
	{ use: { goes, much }, manner, sheet, on, leftward, mark: own }: Writing,
) {
	const g = side === "right" ? 1 : -1;
	const hand = built.hands[side];
	const facing = Math.atan2(on.x, on.z);
	const mark = own ? new Vector3(...own) : ink(goes, leftward);
	// A standing writer reaches down and across the sheet. Follow the forearm
	// with the hand as the shoulder rises above the desk.
	const drop = (bones.at(`${side}_arm`).y - sheet.elements[13]) / built.arm;
	// With the page close to the chest the forearm already angles inwards
	// while the wrist is still almost level with the elbow.
	const inward = eased(drop, 0.3, 0.7);
	const steep = eased(drop, 0.3, 0.85);
	const lean = leanOf(
		side,
		inward,
		steep,
		mark.x * 52 * g + (facing * 180) / Math.PI,
	);
	const fingers = Z.clone().applyQuaternion(lean);
	const into = Y.clone().negate().applyQuaternion(lean);
	const aim = frame(fingers, into, fingers.clone().cross(into)).multiply(
		inverse(frame(hand.fingers, hand.faces, hand.across)),
	);
	const tip = mark.applyMatrix4(sheet);
	tip.y += 0.075 * (1 - eased(much, 0.52, 1));
	const target = tip.add(hand.palm.clone().sub(nib).applyQuaternion(aim));
	const part = eased(much, 0.02, 0.86);
	const { turns } = arm(
		bones,
		built,
		side,
		{ palm: target, into, along: fingers },
		{ ...manner, firm: 1, aside: 55, low: -0.12 },
	);
	laid(bones, turns, part);
}

/**
 * Where a pen lies in a hand that pinches it: from the wrist to the point where the three fingers meet and to the nib,
 * and which way the shaft goes from the nib up. `long`: from the wrist to the first joint of the middle finger.
 */
export function heldPen(hand: Hand, side: Side, long: number) {
	const g = side === "right" ? 1 : -1;
	const palm = (forward: number, inward: number, across: number) =>
		hand.fingers
			.clone()
			.multiplyScalar(forward)
			.addScaledVector(hand.faces, inward)
			.addScaledVector(hand.across, g * across);
	const grip = palm(0.093, 0.0485, 0.004).multiplyScalar(long / 0.077);
	const shaft = palm(-0.53, -0.43, 0.67).normalize();
	return { grip, shaft, nib: grip.clone().addScaledVector(shaft, -0.042) };
}

/** How a pen whose nib points to +Z is turned there: a feather stays in one plane relative to the fingers. */
export function heldTurn(shaft: Vector3, faces: Vector3) {
	const down = shaft.clone().negate();
	const edge = down.clone().cross(faces).normalize();
	return frame(edge, down.clone().cross(edge), down);
}

/** The same three points support the shaft at rest and throughout the stroke. */
export function written(
	bones: Bones,
	built: Built,
	side: Side,
	used: Used,
	writing?: Writing,
	carried?: Matrix4,
) {
	const hand = built.hands[side];
	const name = `${side}_hand`;
	const { nib, shaft } = heldPen(
		hand,
		side,
		bones.rest(name).distanceTo(bones.rest(name + "_middle_1")),
	);
	if (writing) reach(bones, built, side, nib, writing);
	const clasp = carried && writing ? eased(writing.use.much, 0, 0.18) : 1;
	pinch(bones, built, side, clasp);
	const wrist = bones.turn(name);
	const penTip = nib.applyQuaternion(wrist).add(bones.at(name));
	const turn = wrist.clone().multiply(heldTurn(shaft, hand.faces));
	const shift = penTip.sub(new Vector3(...used.at).applyQuaternion(turn));
	if (carried && clasp < 1) {
		shift.lerp(new Vector3().setFromMatrixPosition(carried), 1 - clasp);
		turn.slerp(new Quaternion().setFromRotationMatrix(carried), 1 - clasp);
	}
	return new Matrix4().compose(shift, turn, new Vector3(1, 1, 1));
}
