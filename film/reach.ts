/** 手のひらを、狙った所へ運ぶ。指先やつまんだ所で触る時は、film/arm/place.ts を直接使う。姿勢を付けた後に呼ぶ。 */
import { type Object3D, Vector3 } from "three";
import { about } from "../src/acting/turns";
import { handOf, place } from "./arm/place";

export type Reach = {
	side: "left" | "right";
	/** 手のひらのまん中が来る所。 */
	to: Vector3;
	/** 指の向く方と、手のひらの向く方。 */
	fingers: Vector3;
	palm: Vector3;
	/** 指の曲げ。0 で伸び、1 で握る。 */
	curl?: number;
	/** ひじの出る方。書かなければ下。 */
	elbow?: Vector3;
	/** 元の姿勢から、どれだけ手を移すか。0〜1。 */
	power?: number;
};
export function reach(root: Object3D, how: Reach) {
	const { side, to, curl = 0.25, elbow = new Vector3(0, -1, 0) } = how;
	if ((how.power ?? 1) <= 0) return;
	const { faces, across } = handOf(root, side);
	const bent = (k: number) =>
		about(across, (curl * (k === 1 ? 1 : 1.35) * 180) / Math.PI);
	place(root, {
		...how,
		at: to,
		elbow,
		by: root
			.getObjectByName(`${side}_hand_middle_1`)!
			.position.clone()
			.multiplyScalar(0.62)
			.addScaledVector(faces, 0.018),
		shape: new Map(
			["index", "middle", "ring", "pinky"].flatMap((name) =>
				[1, 2, 3].map((k) => [`${side}_hand_${name}_${k}`, bent(k)] as const),
			),
		),
	});
}
