import type { Group } from "three";
import { disc, hinge, joint, shell, type Paints } from "./parts";
import type { RobotValues } from "./values";

// The rigid sole rocks on the back and front edges used by people/motion.ts.
export function legs(
	hips: Group,
	v: RobotValues,
	m: Paints,
	hip: number,
	span: number,
) {
	const t = v.thickness,
		ankle = 0.034 + 0.023 * t;
	const length = (hip - ankle) / 2;
	const r = Math.min(0.033 * t, length * 0.41);
	const slim = v.arms === "フレーム";
	for (const [side, s] of [
		["left", 1],
		["right", -1],
	] as const) {
		const leg = joint(hips, side + "_leg", s * span);
		const knee = joint(leg, side + "_knee", 0, -length, 0);
		const foot = joint(knee, side + "_foot", 0, -length, 0);
		const width = 0.092 * t,
			heel = 0.045 / v.height,
			front = 0.073 + 0.03 * t;
		joint(foot, side + "_toe_base", 0, -ankle, front);
		const z = (front - heel) / 2,
			d = front + heel;
		shell(foot, m.rubber, 0, 0.011 - ankle, z, width * 1.05, 0.022, d, 0.3);
		shell(
			foot,
			m.base,
			0,
			0.033 - ankle,
			z,
			width,
			0.034,
			d * 0.965,
			0.42,
			-0.11,
		);
		shell(
			foot,
			m.dark,
			0,
			-ankle * 0.18,
			0.012,
			width * 0.67,
			ankle * 0.77,
			0.07,
			0.4,
		);
		hinge(foot, m, r * 0.8);
		for (const part of [leg, knee]) {
			hinge(part, m, r, part === leg ? m.dark : m.trim);
			const wide = r * (slim ? 1.48 : 2.5);
			shell(part, m.dark, 0, -length / 2, 0, r * 1.3, length, r * 1.36);
			shell(
				part,
				part === leg ? m.base : m.second,
				0,
				-length * 0.49,
				0,
				wide,
				length - r * 1.43,
				wide * 1.06,
				slim ? 0.27 : 0.51,
				part === leg ? 0.09 : 0.17,
			);
			if (!slim) disc(part, m.rubber, 0, -length + r * 0.9, 0, r, 0.013);
		}
	}
}
