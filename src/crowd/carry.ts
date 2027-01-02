/** Weapon and shield grips in the chest's rest frame. Shapes and arm poses share the marks. */
import { Vector3 } from "three";
import type { Built } from "../acting/built";
import type { Bones } from "../acting/turns";
import { arm, laid } from "../acting/arms";
import type { Extra } from "./people";

const holds = {
	greek: "shield",
	bronze: "shield",
	woven: "shield",
	roman: "shield",
	medieval: "shield",
	napoleonic: "musket",
	ww1: "rifle",
	modern: "modern",
	"ancient-china": "pole",
	mongol: "bow",
	qing: "pole",
	islamic: "shield",
	scythian: "bow",
	ashigaru: "pole",
	"line-infantry": "musket",
	russian: "rifle",
	viking: "shield",
	continental: "musket",
	"ww1-german": "rifle",
} as const satisfies Record<NonNullable<Extra["equipment"]>, string>;
export function carryOf(equipment: Extra["equipment"]) {
	return equipment && holds[equipment];
}
type Carry = NonNullable<ReturnType<typeof carryOf>>;
export function gripsAt(hips: number, carry: Carry, mounted = false) {
	const hand = (x: number, y: number, z: number) => new Vector3(x, hips + y, z);
	// Keep the lower ends outside the rider's knees and the horse's shoulders.
	if (mounted) {
		if (carry === "shield")
			return {
				left: hand(0.409, 0.305, 0.222),
				right: hand(-0.408, 0.253, 0.228),
			};
		if (carry === "pole")
			return {
				left: hand(-0.255, 0.482, 0.303),
				right: hand(-0.303, 0.17, 0.244),
			};
		if (carry === "bow")
			return {
				left: hand(0.465, 0.329, 0.266),
				right: hand(-0.315, 0.238, 0.277),
			};
		hips += 0.095;
	}
	switch (carry) {
		case "pole":
			return {
				left: hand(-0.18, 0.45, 0.307),
				right: hand(-0.199, 0.085, 0.225),
			};
		case "bow":
			return {
				left: hand(0.272, 0.225, 0.365),
				right: hand(-0.211, 0.124, 0.252),
			};
		case "musket":
			return {
				left: hand(-0.044, 0.412, 0.24),
				right: hand(-0.215, 0.098, 0.228),
			};
		case "rifle":
			return {
				left: hand(0.132, 0.385, 0.275),
				right: hand(-0.176, 0.134, 0.246),
			};
		case "modern":
			return {
				left: hand(0.168, 0.222, 0.297),
				right: hand(-0.123, 0.316, 0.264),
			};
		case "shield":
			return { left: hand(0.18, 0.21, 0.32), right: hand(-0.29, 0.17, 0.235) };
	}
}
export function carryArms(
	built: Built,
	bones: Bones,
	carry: Carry,
	mounted = false,
) {
	const grips = gripsAt(bones.rest("hips").y, carry, mounted);
	for (const side of ["left", "right"] as const) {
		const palm = bones.carried("spine_3", grips[side]);
		// The upper hand reaches across the chest. Bring the elbow forward
		// with it so that the sleeve clears the breastplate.
		const across = side === "left" && carry === "pole";
		const along = across ? new Vector3(-1, 0, 0) : new Vector3(0, 0, 1);
		const into = across
			? new Vector3(0, 0, -1)
			: side === "left" &&
				  (carry === "musket" || carry === "rifle" || carry === "modern")
				? new Vector3(0, 1, 0)
				: new Vector3(side === "left" ? -1 : 1, 0, 0);
		laid(
			bones,
			arm(
				bones,
				built,
				side,
				{ palm, into, along },
				{
					aside: across ? 105 : 30,
					low: across ? 0.88 : undefined,
					protract: across ? 20 : 0,
					curl: 0.72,
					along,
					firm: 1,
				},
			).turns,
			1,
		);
	}
}
