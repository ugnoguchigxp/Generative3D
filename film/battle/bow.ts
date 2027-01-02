/** Keep the entire plane of the drawn string outside the archer's cheek.
 * Work in the actor's frame, regardless of whether the pose is shared. */
import { Matrix4, Matrix3, Quaternion, Vector3 } from "three";
import { DRAWS, LOOSED, bowAt } from "../../src/play/archery";
import { smooth } from "../../src/algorithms/vector";
import { arm, handAt, laid } from "../../src/acting/arms";
import type { Built } from "../../src/acting/built";
import type { Bones } from "../../src/acting/turns";
import type { PropDrawn } from "../../src/player";

import { bow } from "../../src/things/bow";
import { heldOf, onStage } from "../../src/props/made";
import { drawnBy } from "../../src/props/made-drawn";
import { arrowAt } from "./drill";

export const bowShape = { long: 1.4, like: "recurved" } as const;
export function archeryKit() {
	const staged = onStage(bow, { hand: "one" });
	const held = heldOf(staged, bowShape);
	const { rest, nock, far, arrow } = held.thing.strung!;
	// The shaft passes over the thumb, slightly to the side of the string.
	const tail = new Vector3(...held.placed(nock)).addScaledVector(
		new Vector3(...held.turned([0, 0, 1])),
		far,
	);
	const axis = new Vector3(...held.placed(rest)).sub(tail).normalize();
	const before = new Vector3(...nock),
		forward = new Vector3(...rest).sub(before).normalize();
	const head = arrow.find((p) => p.name === "head")!.shape.position;
	let length = 0;
	for (let i = 0; i < head.length; i += 3)
		length = Math.max(
			length,
			new Vector3().fromArray(head, i).sub(before).dot(forward),
		);
	const tip = tail.clone().addScaledVector(axis, length);
	return {
		make: () => drawnBy(staged)(bowShape),
		point: (m: Matrix4) => tip.clone().applyMatrix4(m),
		direction: (m: Matrix4) => axis.clone().transformDirection(m),
	};
}

// Tilting the torso also moves the release point. Solve from the displaced
// arrowhead to the actual shield pin, using the same gravity as the flight.
export function sight(
	kit: ReturnType<typeof archeryKit>,
	held: Matrix4,
	pivot: Vector3,
	target: Vector3,
	flight: number,
) {
	const radius = kit.point(held).sub(pivot);
	const shaft = kit.direction(held);
	const angle = new Quaternion();
	const start = new Vector3();
	for (let i = 0; i < 8; i++) {
		start.copy(radius).applyQuaternion(angle).add(pivot);
		angle.setFromUnitVectors(shaft, arrowAt(start, target, 0, flight).axis);
	}
	start.copy(radius).applyQuaternion(angle).add(pivot);
	return { angle, start };
}

/** Keep the hands, string, head and shoulders together, with the feet planted. */
export function elevation(angle: Quaternion, since: number, pivot: Vector3) {
	const lift =
		smooth(DRAWS[1] + 0.055, LOOSED - 0.165, since) *
		(1 - smooth(LOOSED + 0.26, LOOSED + 1.11, since));
	const turn = new Quaternion().slerp(angle, lift);
	const matrix = new Matrix4().makeRotationFromQuaternion(turn);
	matrix.setPosition(pivot.clone().sub(pivot.clone().applyQuaternion(turn)));
	return { turn, matrix };
}

export function clearString(
	bones: Bones,
	built: Built,
	root: Matrix4,
	held: Matrix4,
	draws: NonNullable<PropDrawn["draws"]>,
	since: number,
	facing: number,
) {
	const ready =
		smooth(DRAWS[0] - 0.48, DRAWS[0] + 0.18, since) *
		(1 - smooth(LOOSED + 0.38, LOOSED + 1.52, since));
	if (!ready) return;
	const local = root.clone().invert().multiply(held);
	// Keep the anchor as the reference through release. The fingers stay put as the cord snaps forward.
	const pull = bowAt("shoot", Math.min(since, LOOSED)).pulled;
	const nock = new Vector3(...draws.string(pull)).applyMatrix4(local);
	const normal = new Vector3(
		-facing * Math.sin(Math.PI / 15),
		0,
		Math.cos(Math.PI / 15),
	);
	const gap = nock.sub(bones.at("head")).dot(normal);
	const shift = normal.multiplyScalar(ready * Math.max(0, 0.151 - gap));
	if (!shift.lengthSq()) return;
	for (const side of ["left", "right"] as const) {
		const holding = (side === "left") === (facing === 1);
		const hand = handAt(bones, built, side);
		hand.palm.add(shift);
		if (holding) hand.about = 0.03;
		const turns = arm(bones, built, side, hand, {
			aside: holding ? 36 : 86,
			curl: holding ? 1.04 : 1.55 - 1.25 * smooth(LOOSED, LOOSED + 0.22, since),
			along: hand.along!,
			firm: 1,
			protract: holding ? 9 : 2,
		}).turns;
		// Preserve the original closed fingers and their timed release.
		for (const name of turns.keys())
			if (
				!/_(shoulder|arm|arm_twist|elbow|forearm_twist|forearm_wrist|hand)$/.test(
					name,
				)
			)
				turns.delete(name);
		laid(bones, turns, ready);
	}
	held.premultiply(
		new Matrix4().makeTranslation(
			shift.applyMatrix3(new Matrix3().setFromMatrix4(root)),
		),
	);
}
