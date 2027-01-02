/** Whoever bends over what stands before them, until an eye is right at it: into a microscope, say. */
import { Vector3 } from "three";
import type { Built } from "./built";
import type { Gesturing } from "./gestures";
import { about, type Bones, clamp, X } from "./turns";

/** The most degrees that a back is bent for it, and its share at the hips. */
const MOST = 66;
const HIPS = 0.62;
/** Degrees below level that they look then, and the most of these that their neck adds. */
const STEEP = 58;
const NODS = 30;
/** Metres that they come nearer or stay further off, standing and on a seat; and that an eye is short of the glass. */
const SHIFTS = { stands: 0.16, sits: 0.07 };
const SHORT = 0.02;
/** Metres to where their eyes go then: through the glass, and so far off that it is all one from where. */
const FAR = 50;
/** Of their head's way down their eyes go before, and the head after them by so much (./gaze.ts); the rest is a nod. */
const FOLLOWS = 0.7;

/** Degrees below level that the head of a back that is bent by so much is. */
const down = (pitch: number) => Math.min(STEEP, pitch + NODS);
/** Bent by so much from how they are, or straight again by as much less than 0. */
function bend(bones: Bones, pitch: number) {
	bones.add("hips", about(X, HIPS * pitch));
	for (const name of ["spine_1", "spine_2", "spine_3"])
		bones.add(name, about(X, ((1 - HIPS) * pitch) / 3));
}

/** Bends them for it, and has their head go down with it; says how far they are bent at the hips. */
export function looksIn(
	bones: Bones,
	{ eyes, irises, lift, lips }: Built,
	shows: Gesturing,
	sits?: boolean,
) {
	const { lens, much, nod } = shows;
	const eye = new Vector3(0, eyes - lift, lips.z).sub(bones.rest("head"));
	/** Where their eyes are, bent by so much. */
	const at = (pitch: number) => {
		bend(bones, pitch);
		const place = eye
			.clone()
			.applyQuaternion(about(X, down(pitch)))
			.add(bones.at("head"));
		bend(bones, -pitch);
		return place;
	};
	const far = sits ? SHIFTS.sits : SHIFTS.stands;
	const to = lens
		? { y: lens.y + SHORT, z: lens.z - SHORT }
		: { y: 0.8 * eyes, z: at(0).z };
	const shift = (z: number) => clamp(to.z - z, -far, far);
	/** Metres that the eye is off it, with as much as they come nearer. */
	const off = (pitch: number) => {
		const { y, z } = at(pitch);
		return Math.hypot(y - to.y, to.z - z - shift(z));
	};
	let [least, most] = [0, MOST];
	for (let i = 0; i < 14; i++) {
		const [a, b] = [(2 * least + most) / 3, (least + 2 * most) / 3];
		if (off(a) < off(b)) most = b;
		else least = a;
	}
	const now = at(least);
	const ahead = shift(now.z);
	// (It is their right eye that is over the glass, and not their nose.)
	const beside = (lens?.x ?? 0) - now.x - irises.right.x;
	const pitch = least * much;
	bend(bones, pitch);
	bones.hips.z += ahead * much;
	bones.hips.x += clamp(beside, -far, far) * much;
	const steep = (down(least) * Math.PI) / 180;
	shows.sees = new Vector3(0, -Math.sin(steep), Math.cos(steep));
	shows.sees.multiplyScalar(FAR);
	nod.copy(about(X, (1 - FOLLOWS) * down(least) * much));
	return { deep: 0, open: 0, pitch: HIPS * pitch };
}
