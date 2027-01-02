/** The support hand carries the musket while the other hand is free. Use the
 * same normalised clock for the arms, the paper and the visible part of the rod. */
import { Matrix4, Quaternion, Vector3 } from "three";
import { smooth } from "../../src/algorithms/vector";
import { Y, Z } from "../../src/acting/turns";

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
export function loading(u: number) {
	const work = smooth(0, 0.1, u) * (1 - smooth(0.89, 1, u));
	const upright = smooth(0.287, 0.445, u) * (1 - smooth(0.85, 0.965, u));
	const press =
		smooth(0.58, 0.64, u) -
		smooth(0.64, 0.695, u) +
		smooth(0.7, 0.746, u) -
		smooth(0.746, 0.795, u);
	const rod =
		0.383 * press +
		0.077 * smooth(0.548, 0.587, u) * (1 - smooth(0.81, 0.846, u));
	const grip = 0.308 + 0.371 * upright;
	const pitch = 1.26 - 0.64 * work + 0.946 * upright;
	const axis = v(
		(0.36 - 0.16 * work) * (1 - upright),
		Math.sin(pitch),
		Math.cos(pitch),
	).normalize();
	const stock = v(-0.177, 1.095, 0.304)
		.lerp(v(-0.122, 1.029, 0.321), work)
		.lerp(v(-0.04, 0.333, 0.307), upright);
	const rot = new Quaternion().setFromUnitVectors(Z, axis);
	const tip = v(0, 0.038, 1.087).applyQuaternion(rot).add(stock);
	const right = stock
		.clone()
		.lerp(v(-0.277, 0.91, -0.016), smooth(0.045, 0.117, u))
		.lerp(v(-0.06, 1.52, 0.212), smooth(0.14, 0.205, u))
		.lerp(stock.clone().add(v(-0.028, 0.09, 0.006)), smooth(0.229, 0.277, u))
		.lerp(v(-0.23, 1.38, 0.355), smooth(0.288, 0.374, u))
		.lerp(tip.clone().add(v(-0.038, 0.049, 0)), smooth(0.391, 0.46, u))
		.lerp(
			tip
				.clone()
				.addScaledVector(axis, rod + 0.006)
				.add(v(-0.016, 0, 0)),
			smooth(0.51, 0.562, u),
		)
		.lerp(v(-0.218, 1.34, 0.284), smooth(0.813, 0.858, u))
		.lerp(stock, smooth(0.858, 0.968, u));
	return { axis, stock, grip, right, rod, work, upright, press };
}

export function supported(yaw: number, u: number, left: Vector3) {
	const { axis, grip } = loading(u);
	const turn = new Quaternion().setFromAxisAngle(Y, yaw);
	const rotation = turn
		.clone()
		.multiply(new Quaternion().setFromUnitVectors(Z, axis));
	return new Matrix4()
		.makeRotationFromQuaternion(rotation)
		.setPosition(
			left.clone().addScaledVector(axis.applyQuaternion(turn), -grip),
		);
}
