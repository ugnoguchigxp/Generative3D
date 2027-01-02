/** 切って見せる大地を、暗い所に浮かべた場所。 */
import * as T from "three";
import { skeleton } from "../iguanodon/skeleton";
import { earth } from "./earth";
import type { View } from "./kit";
import { airs, setOf } from "./set";

export function floating() {
	const place = setOf(airs.void);
	const model = earth();
	// 恐竜の地面の、すぐ下に出る骨。
	const bones = new T.Group();
	for (const [x, y, turn, size] of [
		[1.6, 0, 0.12, 0.27],
		[6.4, -0.2, -0.2, 0.2],
		[-5.6, -0.1, -0.1, 0.22],
	] as const) {
		const one = new T.Group();
		skeleton(one);
		one.scale.set(size, size, size * 0.12);
		one.rotation.z = turn - 0.1;
		one.position.set(x, y - 0.36, 0.05);
		bones.add(one);
	}
	bones.visible = false;
	place.scene.add(model.root, bones);
	return { ...place, model, bones };
}
/** 大地の全体。上に、図や目盛りの入る所をあける。 */
export const WHOLE: View = { eye: [0, 7.4, 23.5], to: [0, 1.15, -2], fov: 35 };
