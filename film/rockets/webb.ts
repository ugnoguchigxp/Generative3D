import { webbStrut } from "../../src/algorithms/rocket/webb";
import { smooth, sub } from "../../src/algorithms/vector";
import type { controlRocket } from "../../src/parts/rockets/three";

// Times in seconds for the model viewer. The unposed GLB is fully deployed.
export const webbDuration = 20;
const phases = [
	[0.25, "収納状態"],
	[2.8, "太陽電池パネルを開く"],
	[4.4, "前の台座を下ろす"],
	[5.9, "後ろの台座を下ろす"],
	[7.3, "望遠鏡を持ち上げる"],
	[9.5, "左の遮熱膜を引き出す"],
	[11.5, "右の遮熱膜を引き出す"],
	[13.5, "遮熱膜を5層に張る"],
	[16, "副鏡を起こす"],
	[17.9, "主鏡の左翼を開く"],
	[19.8, "主鏡の右翼を開く"],
] as const;
export function webbPhase(t: number) {
	return phases.find(([end]) => t < end)?.[1] ?? "展開完了";
}

const alongX = (angle: number) =>
	[Math.sin(angle / 2), 0, 0, Math.cos(angle / 2)] as const;
const extended = webbStrut(0);
type Pose = Parameters<ReturnType<typeof controlRocket>["pose"]>[0];

export function webbPose(t: number) {
	const folded = (a: number, b: number) => 1 - smooth(a, b, t);
	const fore = alongX((-Math.PI / 2) * folded(2.8, 4.4)),
		aft = alongX((Math.PI / 2) * folded(4.4, 5.9));
	const angle = -1.04 * folded(13.5, 16);
	const pose: NonNullable<Pose> = {
		"jwst-fore": { rotation: fore },
		"jwst-aft": { rotation: aft },
		"jwst-tower": { offset: [0, -folded(5.9, 7.3), 0] },
		"jwst-secondary": { rotation: alongX(angle) },
		"jwst-wing-left": folded(16, 17.9),
		"jwst-wing-right": folded(17.9, 19.8),
	};
	const brace = webbStrut(angle);
	for (const [i, start] of brace.starts.entries()) {
		pose["jwst-strut-" + i] = {
			rotation: alongX(brace.angle - extended.angle),
			offset: sub(start, extended.starts[i]!),
		};
	}
	const fold = Math.PI * folded(0.25, 2.8);
	for (let i = 0; i < 5; i++)
		pose["jwst-solar-" + (i + 1)] = {
			rotation: alongX(i === 0 ? fold / 2 : i % 2 ? -fold : fold),
		};

	for (const side of ["left", "right"]) {
		const spread = side === "left" ? smooth(7.3, 9.5, t) : smooth(9.5, 11.5, t);
		const width = 0.15 + 0.85 * spread;
		pose["jwst-boom-" + side] = { scale: [width, 1, 1] };
		for (let layer = 1; layer <= 5; layer++) {
			// Pull the outermost surface clear before tensioning the layer below.
			const delay = (5 - layer) * 0.26;
			const height = 0.055 + 0.945 * smooth(11.5 + delay, 12.46 + delay, t);
			const scale = [width, height, 1] as const;
			const prefix = "jwst-film-" + layer + "-" + side + "-";
			pose[prefix + "fore"] = { scale, rotation: fore };
			pose[prefix + "middle"] = { scale };
			pose[prefix + "aft"] = { scale, rotation: aft };
		}
	}
	return pose;
}
