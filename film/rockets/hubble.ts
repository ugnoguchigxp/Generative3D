import { smooth } from "../../src/algorithms/vector";

// A condensed demonstration of the rigid wings fitted during servicing,
// followed by the two high-gain antennas and finally the aperture door.
export const hubbleDuration = 12;
const phases = [
	[0.25, "収納状態"],
	[3, "左の太陽電池翼を開く"],
	[5.75, "右の太陽電池翼を開く"],
	[7.2, "両翼の向きをそろえる"],
	[9.5, "通信アンテナを展開する"],
	[11.8, "開口扉を開く"],
] as const;
export function hubblePhase(t: number) {
	return phases.find(([end]) => t < end)?.[1] ?? "展開完了";
}
export function hubblePose(t: number): Record<string, number> {
	const folded = (start: number, end: number) => 1 - smooth(start, end, t);
	const left = folded(0.25, 3),
		right = folded(3, 5.75);
	const tilt = 0.21 * folded(5.75, 7.2);
	return {
		"hubble-solar-left": tilt,
		"hubble-solar-left-upper": left,
		"hubble-solar-left-lower": left,
		"hubble-solar-right": tilt,
		"hubble-solar-right-upper": right,
		"hubble-solar-right-lower": right,
		"hubble-boom-front": folded(7.2, 9.1),
		"hubble-boom-back": folded(7.6, 9.5),
		"hubble-door": folded(9.5, 11.8),
	};
}
