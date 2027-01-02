import { smooth } from "../../src/algorithms/vector";
import type { controlRocket } from "../../src/parts/rockets/three";

export const curiosityDuration = 18;
export const observation = 12.4;
const phases = [
	[0.25, "走行前"],
	[3.6, "6輪で前進する"],
	[6.3, "地面を見回す"],
	[9.5, "アームを伸ばす"],
	[10.8, "先端のカメラを下に向ける"],
	[12.2, "観測機器を下ろす"],
	[13.6, "地表を観察する"],
	[15, "観測機器を持ち上げる"],
	[17.8, "アームを格納する"],
] as const;
export function curiosityPhase(t: number) {
	return phases.find(([end]) => t < end)?.[1] ?? "動作完了";
}
type Pose = NonNullable<
	Parameters<ReturnType<typeof controlRocket>["pose"]>[0]
>;
export function curiosityPose(t: number): Pose {
	const step = (start: number, end: number) => smooth(start, end, t);
	const travel = 1.2 * step(0.25, 3.6);
	const turn = travel / (2 * Math.PI * 0.25);
	const extend = step(6.3, 9.5) - step(15, 17.8);
	// Survey from side to side, then keep the mast trained on the work area.
	const yaw =
		-0.54 * step(3.2, 4.2) +
		1.17 * step(4.2, 5.5) -
		0.3 * step(5.5, 6.3) -
		0.33 * step(15.4, 17.8);
	const pose: Pose = {
		curiosity: { offset: [0, 0, travel] },
		"curiosity-head": {
			rotation: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)],
		},
		"curiosity-camera": 0.78 * (step(3.5, 6.3) - step(15.4, 17.8)),
		"curiosity-shoulder": extend,
		"curiosity-elevation": step(10.8, 12.2) - step(13.6, 15),
		"curiosity-turret": step(9.5, 10.8) - step(14.6, 15.9),
	};
	for (const side of ["left", "right"])
		for (const position of ["front", "middle", "rear"])
			pose["curiosity-wheel-" + side + "-" + position] = turn;
	return pose;
}
