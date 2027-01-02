import { Vector3 } from "three";
import type { Built } from "../../src/acting/built";
import { stood } from "../../src/acting/legs";
import { setApart } from "../../src/acting/footwork";
import { about, both, type Bones, X, Y, Z } from "../../src/acting/turns";
import { lastStep } from "./charge";
import type { Action } from "./drill";

/** Each foot has its own footprint. Only the unloaded foot lifts to reach the next one. */
export function weight(
	bones: Bones,
	built: Built,
	amount: number,
	action: Action["ground"],
	sway: number,
	charge?: Action["charge"],
) {
	if (amount <= 0) return;
	const { front, back, drive, load, yielding, brace, stamp } = action;
	const spread = both((side, g) => {
		const foot = built.feet[side],
			lead = side === "left";
		const rest = new Vector3(
			foot.stands.x + g * 0.063,
			foot.high,
			foot.stands.z + (lead ? 0.166 : -0.194),
		);
		const turn = about(Y, lead ? 4 : -26);
		return {
			ankle: bones.at(side + "_foot").lerp(rest, amount),
			turn: bones.turn(side + "_foot").slerp(turn, amount),
			toes: 0,
			down: true,
		};
	});
	const feet = setApart(
		spread,
		built,
		{
			left: { out: 0.032, ahead: 0.35 },
			right: { out: 0.045, ahead: -0.266, round: 7 },
		},
		{ left: amount * front, right: amount * back },
		() => 0,
	);
	const stride = charge && lastStep(charge);
	if (stride && stride.swing < 1) {
		const foot = feet.left;
		foot.ankle.z -= 0.81 * (1 - stride.swing);
		foot.ankle.y +=
			0.214 * (1 - stride.swing) + 0.064 * Math.sin(Math.PI * stride.swing);
		foot.turn.multiply(about(X, 30 * (1 - stride.swing)));
		foot.down = false;
	}
	const compression =
		0.065 +
		(stride ? 0.007 : 0.051) * load +
		0.054 * drive +
		0.037 * stamp +
		0.031 * brace +
		0.083 * yielding;
	let forward = 0.167 * drive - 0.092 * load - 0.141 * yielding + 0.024 * brace;
	if (stride) forward += (stride.forward - forward) * stride.amount;
	bones.hips.lerp(
		new Vector3(
			0.047 * drive - 0.05 * load - 0.043 * yielding + sway,
			-compression,
			forward,
		),
		amount,
	);
	bones.add("hips", about(Y, amount * (8 * drive - 7 * load - 3 * brace)));
	bones.add(
		"spine_1",
		about(X, amount * (8 + 4 * load + 5 * drive - 7 * yielding)),
	);
	bones.add(
		"spine_2",
		about(Z, amount * (6 * load - 4 * drive + 5 * yielding)),
	);
	bones.add("neck", about(X, -amount * (6 + 5 * drive)));
	stood(bones, built, feet, { deep: compression * 1.8, open: 9, pitch: 9 });
}
