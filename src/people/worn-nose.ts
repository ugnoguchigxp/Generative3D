/**
 * Has a mask to breathe from (scripts/stage-props/asking.py) on somebody's nose: it was made round the end of one, with
 * the face behind it, and keeps its shape as it goes with their head.
 */
import { Matrix4, Vector3 } from "three";
import type { Dressed } from "./dress";
import type { Model } from "./model";
import type { Rig } from "./rig";
import type { Laid } from "./worn-neck";

export function masks({ marks }: Model, rig: Rig) {
	const bone = rig.names.indexOf("head");
	return (
		{ made }: Dressed,
		flat: Float32Array,
		_all?: readonly Float32Array[],
		/** Where the end of the nose is in it, from its middle. */
		nose: readonly [number, number, number] = [0, 0, 0],
	): Laid => {
		const middle = new Vector3()
			.fromArray(made.at, marks.nosetip! * 3)
			.sub(new Vector3(...nose));
		const at = flat.slice() as Float32Array<ArrayBuffer>;
		const many = flat.length / 3;
		const of = new Uint8Array(many * 4);
		const hold = new Uint8Array(many * 4);
		for (let v = 0; v < many; v++) {
			at[v * 3]! += middle.x;
			at[v * 3 + 1]! += middle.y;
			at[v * 3 + 2]! += middle.z;
			of[v * 4] = bone;
			hold[v * 4] = 255;
		}
		return {
			at,
			of,
			hold,
			comes: { bone: "head", at: new Matrix4().setPosition(middle) },
		};
	};
}
