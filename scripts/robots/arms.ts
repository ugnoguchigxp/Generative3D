import type { Group } from "three";
import { ball, disc, hinge, joint, shell, type Paints } from "./parts";
import type { RobotValues } from "./values";

function gripper(hand: Group, v: RobotValues, m: Paints) {
	const parallel = v.hand === "平行二指",
		thumb = v.hand === "四本指";
	const count = thumb ? 4 : v.hand === "三本爪" ? 3 : 2;
	hand.scale.setScalar(v.size);
	ball(hand, m.dark, 0, 0, 0, 0.026);
	shell(
		hand,
		m.dark,
		0,
		-0.018,
		0,
		thumb ? 0.048 : 0.06,
		0.036,
		thumb ? 0.068 : 0.046,
		0.55,
	);
	const fingers = Array.from({ length: count }, (_, i) => {
		const mount = joint(hand, "mount", 0, -0.027, 0);
		mount.rotation.y = thumb ? (i ? 0 : Math.PI) : (i * 2 * Math.PI) / count;
		const finger = joint(
			mount,
			"finger",
			thumb ? 0.017 : 0.02,
			0,
			thumb ? (i ? 0.021 * (i - 2) : 0.012) : 0,
		);
		const width = thumb ? 0.016 : 0.021;
		const material = parallel ? m.steel : m.dark;
		if (parallel) {
			shell(finger, material, 0, -0.038, 0, width, 0.078, 0.026, 0.24);
			shell(finger, m.rubber, -0.01, -0.05, 0, 0.005, 0.047, 0.023);
		} else {
			disc(finger, m.rubber, 0, 0, 0, width * 0.6, width, "z");
			const length = thumb && !i ? 0.028 : 0.039;
			shell(finger, material, 0, -length / 2, 0, width, length, width, 0.37);
			const tip = joint(finger, "tip", 0, -length, 0);
			tip.rotation.z = thumb ? -0.42 : -0.74;
			shell(
				tip,
				material,
				0,
				-0.016,
				0,
				width * 0.86,
				0.038,
				width * 0.97,
				0.55,
				0.24,
			);
		}
		return finger;
	});
	return (open: number) => {
		for (const finger of fingers) {
			if (parallel) finger.position.x = 0.014 + 0.026 * open;
			else
				finger.rotation.z =
					(thumb ? 0.07 : 0.19) + open * (thumb ? 0.34 : 0.64);
		}
	};
}

export function arm(
	root: Group,
	v: RobotValues,
	m: Paints,
	s: number,
	shoulder: number,
	half: number,
) {
	const name = s > 0 ? "left" : "right";
	const t = v.thickness,
		r = 0.035 * t;
	const length = Math.min(v.armLength, shoulder - 0.15 * v.size);
	const upper = length * 0.48,
		lower = length - upper;
	const pivot = joint(
		root,
		name + "_shoulder",
		s * (half + r * 0.89),
		shoulder,
		0,
	);
	const arm = joint(pivot, name + "_arm");
	disc(pivot, m.rubber, -s * r, 0, 0, r * 0.76, r * 1.64, "x");
	const elbow = joint(arm, name + "_elbow", 0, -upper, 0);
	const hand = joint(elbow, name + "_hand", 0, -lower, 0);
	const setGrip = gripper(hand, v, m);
	for (const [i, part] of [arm, elbow].entries()) {
		const l = i ? lower : upper;
		const radius = Math.min(r * (i ? 0.76 : 1.12), l * 0.37);
		hinge(part, m, radius, m.trim);

		const thin = v.arms === "フレーム";
		const reach = v.arms === "伸縮";
		const mat = i ? m.second : m.base;
		const wide = r * (thin ? 1.32 : i ? 1.98 : 1.76);
		disc(part, m.dark, 0, -l * 0.49, 0, r * 0.58, l * 0.96);
		if (reach) {
			disc(part, m.steel, 0, -l * 0.5, 0, r * 0.73, l * 0.75);
			disc(part, mat, 0, -l * 0.31, 0, r * 0.88, l * 0.34);
			disc(part, m.rubber, 0, -l * 0.49, 0, r * 0.93, l * 0.09);
		} else {
			shell(
				part,
				mat,
				0,
				-l * 0.52,
				0,
				wide,
				l - radius * 1.21,
				wide,
				thin ? 0.24 : 0.56,
				i ? 0.23 : 0,
			);
			if (!i && !thin) {
				shell(part, m.base, 0, 0, 0, r * 2.46, r * 2.52, r * 2.76, 0.7);
				disc(part, m.rubber, s * r * 1.21, 0, 0, r * 0.91, r * 0.26, "x");
				disc(part, m.trim, s * r * 1.36, 0, 0, r * 0.74, r * 0.18, "x");
				disc(part, m.dark, s * r * 1.46, 0, 0, r * 0.42, r * 0.07, "x");
			}
		}
		if (i) disc(part, m.rubber, 0, -l * 0.91, 0, wide * 0.397, l * 0.054);
	}
	return setGrip;
}
