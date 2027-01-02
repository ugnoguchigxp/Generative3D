import type { MadeAnimal } from "./animal";
import { surfaceOf } from "./face";
import { smooth } from "./paint-math";
import { BONE_INDEX as B } from "./rig";

const bell = (x: number) => Math.exp(-x * x);

/** Give the shared family mesh its species profile in shoulder-height
 * units. Move the ear pivots, jaw and nose with the same skull as the skin. */
export function shapeWildlife(a: MadeAnimal, same: Uint32Array) {
	const { settled: s, at, normal, anat, rest, shoulderHeight: h } = a;
	const weight = (name: string) =>
		(s.species === name ? 1 - s.mixAmount : 0) +
		(s.mixWith === name ? s.mixAmount : 0);
	const tiger = weight("tiger"),
		lion = weight("lion"),
		deer = weight("deer"),
		sheep = weight("sheep"),
		goat = weight("goat");
	const strength = tiger + lion + goat + sheep + deer;
	if (!strength) return false;
	const hoof = goat + sheep + deer > 0;
	const male = lion * smooth(0.08, 1, s.sex) * smooth(0.43, 0.92, s.age);
	const tip = B.head * 3;
	const y0 = rest.tail[tip + 1]!,
		z0 = rest.tail[tip + 2]!;
	const ear = 3 * B.ear_l_1;
	const earX = rest.head[ear]! / h,
		earY = (rest.head[ear + 1]! - y0) / h;
	const eye = 3 * a.eye[0]!;
	const ex = at[eye]! / h,
		ey = (at[eye + 1]! - y0) / h,
		ez = (at[eye + 2]! - z0) / h;
	const noseRise =
		deer * 0.055 + goat * 0.047 + sheep * 0.042 + tiger * 0.101 + lion * 0.092;
	const pitch =
		deer * 0.308 + goat * 0.429 + sheep * 0.47 + lion * 0.105 + tiger * 0.069;
	const shorten =
		lion * 0.217 + tiger * 0.201 + deer * 0.107 + sheep * 0.243 + goat * 0.176;
	function lift(data: Float32Array, i: number, isEar: boolean) {
		const x = data[i]! / h,
			y = (data[i + 1]! - y0) / h,
			z = (data[i + 2]! - z0) / h;
		const hinge = smooth(-0.65, -0.295, z);
		const rear = Math.min(0.283, -z);
		data[i + 1]! += h * hinge * (noseRise + pitch * rear);
		data[i + 2]! -= h * shorten * Math.max(0, 0.32 + z);
		if (!isEar) return;
		const side = Math.sign(x),
			dx = Math.abs(x) - earX,
			dy = y - earY;
		// Rotate the blades outwards about their roots. Rams' ears sit below
		// the horns, while goats carry the tips above the eyes.
		const angle =
			deer * 0.274 +
			sheep * 0.959 +
			goat * 0.554 +
			lion * 0.436 +
			tiger * 0.427;
		data[i]! += h * side * (dx * (Math.cos(angle) - 1) + dy * Math.sin(angle));
		data[i + 1]! += h * (dy * (Math.cos(angle) - 1) - dx * Math.sin(angle));
		const blade = smooth(0, 0.094, Math.hypot(dx, dy));
		if (hoof) {
			// Leave room above the ear canal for the horn base.
			const span = Math.abs(data[i]! / h) - earX;
			data[i]! +=
				side * h * blade * (deer * 0.012 + goat * 0.051 + sheep * 0.047);
			data[i + 1]! +=
				h *
				blade *
				(goat * (0.015 - 0.029 * smooth(0.078, 0.143, span)) -
					deer * 0.008 -
					sheep * (0.061 + 0.012 * smooth(0.068, 0.124, span)));
			const base = smooth(0.014, 0.072, Math.hypot(dx, dy));
			data[i + 2]! +=
				h *
				(blade * (sheep * 0.03 + goat * 0.042) -
					base * (deer * 0.034 + goat * 0.024 + sheep * 0.061));
		} else {
			data[i]! += h * side * strength * blade * (0.022 + 0.212 * dx);
			data[i + 1]! += h * strength * blade * (-0.021 + dy * 0.137);
		}
	}
	for (let v = 0; v < same.length; v++) {
		const i = 3 * v,
			k = 5 * v;
		if (same[v] !== v) {
			for (let j = 0; j < 3; j++) at[i + j] = at[3 * same[v]! + j]!;
			continue;
		}
		const part = anat[k + 3]!,
			u = anat[k]!,
			t = anat[k + 2]!;
		if (part === 8 || part === 3) continue;
		const x = at[i]! / h,
			y = (at[i + 1]! - y0) / h,
			z = (at[i + 2]! - z0) / h;
		const side = Math.sign(x),
			ax = Math.abs(x);
		if (part <= 2) lift(at, i, part === 2);
		if (part === 2) continue;
		if (part >= 4) {
			const foot = smooth(0.78, 0.94, t);
			const back = part >= 6;
			const joint = bell((t - (back ? 0.612 : 0.501)) / 0.049);
			const girth = hoof
				? 0.002 +
					0.008 * joint +
					(back ? 0.036 : 0.022) * bell((t - 0.221) / 0.171) +
					0.006 * bell((t - 0.732) / 0.033) +
					0.004 * foot
				: 0.008 + 0.02 * bell((t - 0.24) / 0.17) + 0.019 * foot;
			const bulge =
				h *
				strength *
				(smooth(0, 0.19, t) * girth +
					(hoof ? 0.017 : 0.029) * smooth(0.15, 0, t));
			at[i]! += normal[i]! * bulge;
			at[i + 2]! += normal[i + 2]! * bulge;
			// The anterior meridian runs between the two claws (or the inner
			// toes). Keep the sole at the original ground-contact height.
			const angle = Math.PI - anat[k + 1]!;
			if (hoof) {
				// The thigh widens behind the stifle and narrows at the hock.
				if (back)
					at[i + 2]! -=
						h *
						(deer + goat + 0.53 * sheep) *
						0.053 *
						bell((t - 0.213) / 0.128) *
						smooth(0.785, -0.316, normal[i + 2]!);
				at[i + 2]! +=
					h *
					strength *
					((back ? -0.024 : 0.006) * joint -
						0.013 * bell((t - 0.741) / 0.046) +
						0.012 * foot * bell(angle / 0.93) +
						0.013 * smooth(0.842, 0.98, t));
			}
			const groove = hoof
				? bell(angle / 0.209)
				: bell(angle / 0.148) + 0.76 * bell((angle - 0.618) / 0.116);
			at[i + 2]! +=
				h *
				strength *
				foot *
				(0.014 * bell(angle / 1.06) - (hoof ? 0.025 : 0.019) * groove);
			at[i + 1]! +=
				h *
				strength *
				foot *
				smooth(0, 0.054, at[i + 1]! / h) *
				0.018 *
				bell((angle - 0.47) / 0.79);
			continue;
		}
		const chest = bell((u - 0.57) / 0.19);
		const torso = smooth(0.812, 0.64, u);
		const fill =
			strength *
			torso *
			smooth(0.14, 0.03, t) *
			(hoof
				? 0.021 + 0.022 * chest + 0.028 * bell((u - 0.3) / 0.266)
				: 0.055 + 0.033 * chest);
		at[i]! += h * fill * normal[i]!;
		at[i + 1]! += h * fill * Math.min(0.27, normal[i + 1]!);
		at[i + 1]! -=
			h *
			strength *
			(hoof ? 0.033 + 0.069 * deer + 0.049 * goat : 0.102) *
			bell((u - 0.284) / 0.263) *
			smooth(0.891, 0.594, at[i + 1]! / h);
		at[i + 2]! += h * fill * normal[i + 2]!;
		if (hoof) {
			// Tuck the underside of the rump up between the thighs.
			const tuck =
				(deer + goat + 0.66 * sheep) *
				smooth(0.207, 0.031, u) *
				smooth(0.894, 0.668, at[i + 1]! / h);
			at[i + 1]! += h * tuck * 0.022;
			at[i + 2]! += h * tuck * 0.039;
			const high = smooth(0.738, 0.995, at[i + 1]! / h);
			at[i + 1]! +=
				h *
				((deer * 0.041 + goat * 0.021) * high * bell((u - 0.571) / 0.114) -
					(deer * 0.036 + goat * 0.019) *
						smooth(0.89, 0.636, at[i + 1]! / h) *
						bell((u - 0.452) / 0.213));
			const throat = smooth(0.691, 0.762, u) * smooth(0.871, 0.803, u);
			at[i + 2]! +=
				h *
				throat *
				(deer * 0.03 + goat * 0.014) *
				smooth(0.15, -0.15, normal[i + 1]!);
		}
		if (part !== 1) continue;
		const skull = smooth(0.75, 0.868, u);
		const bridge = bell((z + 0.105) / 0.079) * smooth(-0.029, 0.039, y);

		const pad = bell((u - 0.977) / 0.032);
		if (hoof) {
			// The orbit sits above a broad masseter. Narrow the bridge under
			// the inner corner, then flare the nose again at the nostrils.
			const cheek = bell((u - 0.889) / 0.053) * bell((y - 0.003) / 0.122);
			const brow =
				bell((ax - ex * 0.953) / 0.041) *
				bell((y - ey - 0.025) / 0.027) *
				bell((z - ez) / 0.054);
			const socket =
				bell((ax - ex) / 0.037) *
				bell((y - ey) / 0.021) *
				bell((z - ez) / 0.043);
			const arch = bell((u - 0.947) / 0.034);
			const jaw = smooth(-0.001, -0.046, y) * skull;
			const poll = bell((u - 0.876) / 0.048) * smooth(0.063, 0.113, y);
			at[i]! +=
				h *
				(x *
					((0.212 * deer + 0.208 * goat + 0.234 * sheep) * cheek +
						(0.301 * deer + 0.282 * goat + 0.223 * sheep) * pad +
						0.082 * strength * poll -
						(0.107 * deer + 0.081 * goat + 0.069 * sheep) * arch) +
					side * strength * (0.014 * brow - 0.007 * socket));
			at[i + 1]! +=
				h *
				((0.025 * deer + 0.024 * goat + 0.045 * sheep) * bridge +
					(0.009 * deer + 0.012 * goat + 0.017 * sheep) *
						pad *
						smooth(-0.021, 0.019, y) -
					(0.03 * deer + 0.037 * goat + 0.045 * sheep) * jaw -
					strength * (0.028 * cheek * jaw - 0.009 * brow - 0.015 * poll));
			at[i + 2]! +=
				h *
				(0.011 * strength * brow +
					(0.011 * deer + 0.006 * goat + 0.015 * sheep) * bridge +
					strength * pad * (0.003 + 0.019 * jaw));
		} else {
			// Shape the zygomatic arch high on the side of the skull. The
			// masseter tapers into the mandible below it. Use the original
			// eye spacing as the ruler, independent of the muzzle length.
			const level = (y - ey + 0.009) / ex;
			const lower = smooth(-0.015, -1.73, level);
			const crown = smooth(-0.42, 0.63, level);
			const cranium = smooth(0.788, 0.873, u) * smooth(0.969, 0.916, u);
			const jaw = smooth(0.839, 0.949, u) * smooth(0.997, 0.956, u);
			const chin = smooth(-0.004, -0.074, y) * smooth(0.789, 0.874, u);
			const brow =
				bell((ax - ex * 0.91) / 0.059) *
				bell((y - ey - 0.026) / 0.038) *
				bell((z - ez) / 0.079);
			const orbital =
				bell((ax - ex * 0.91) / 0.049) *
				bell((y - ey + 0.003) / 0.029) *
				bell((z - ez) / 0.07);
			const whisker =
				bell((ax - 0.059) / 0.043) * bell((y + 0.017) / 0.043) * pad;
			const arch =
				cranium *
				(0.166 * crown -
					0.026 -
					0.053 * lower -
					0.057 * bell((level + 0.47) / 0.631));
			const muzzle =
				-0.053 * pad -
				0.049 * jaw * lower -
				0.057 * chin +
				(0.071 * male + 0.046 * tiger) * jaw * lower;
			const neck = 0.066 * bell((u - 0.804) / 0.047) * smooth(0.138, 0.006, y);
			at[i]! +=
				h * strength * (x * (arch + muzzle + neck) + side * 0.009 * whisker);
			at[i + 1]! +=
				h *
				strength *
				(0.025 * bridge * bell(ax / 0.071) +
					0.01 * skull * smooth(0.126, 0.225, y) * bell(ax / 0.103) -
					(0.061 - 0.017 * smooth(0.868, 0.961, u)) * chin -
					0.014 * jaw * lower -
					0.002 * pad +
					0.01 * brow);
			at[i + 2]! +=
				h *
				strength *
				((0.024 + 0.007 * male) * brow -
					0.011 * orbital +
					0.027 * whisker +
					0.008 * bridge +
					0.014 * chin);
		}
	}
	blendJunctions(a, same, strength, hoof);
	for (let b = B.head; b <= B.ear_r_3; b++) {
		for (const data of [rest.head, rest.tail])
			lift(data, b * 3, b >= B.ear_l_1);
	}
	rest.tail.set(rest.head.subarray(tip, tip + 3), 3 * B.neck2);
	const ray = surfaceOf(a);
	const midY =
		y0 + h * (ey + noseRise - pitch * ez - (hoof ? 0.003 : 0.008) * strength);
	const midZ = z0 + h * (ez - shorten * Math.max(0, 0.32 + ez));
	const midX = ex * h * (hoof ? 0.768 : 0.861);
	// Project an almond-shaped aperture onto each orbit along the local
	// viewing axis. This avoids stretching a frontal eye across a side face.
	const angle = hoof ? 1.005 - 0.092 * deer : 0.265;
	const dx = Math.sin(angle),
		dz = Math.cos(angle);
	// Preserve the fitted aperture dial while limiting lateral run-off
	// at extreme combinations of eye spacing and skull width.
	const aperture = 1 + 0.155 * Math.max(-1, Math.min(1, s.dials.eye_size ?? 0));
	const width = ex * h * (hoof ? 0.36 + 0.017 * deer : 0.305) * aperture;
	const height = width * (hoof ? 0.593 + 0.047 * deer : 0.714);
	for (const b of [B.eye_l, B.eye_r]) {
		const delta = midY - rest.head[3 * b + 1]!;
		rest.head[3 * b + 1]! += delta * strength;
		rest.tail[3 * b + 1]! += delta * strength;
	}
	for (const v of new Set(a.eye)) {
		const i = 3 * v,
			k = 5 * v;
		const side = anat[k + 4]!,
			u = anat[k]!,
			r = anat[k + 2]!;
		const arc = Math.sign(anat[k + 1]!) * Math.sqrt(Math.max(0, r * r - u * u));
		const y =
			midY +
			height *
				(arc * ((arc > 0 ? 0.83 : 1) - 0.28 * u * u) +
					u * (hoof ? 0.08 : 0.175));
		const x = midX + width * u * dz,
			z = midZ - width * u * dx;
		const p = ray(
			z - 0.078 * h * dz,
			y,
			side * angle,
			side * (x - 0.078 * h * dx),
		);
		const dome = 0.0014 * h + (hoof ? 0.157 : 0.218) * width * (1 - r * r);
		p[0] += dx * side * dome;
		p[2] += dz * dome;
		for (let j = 0; j < 3; j++) at[i + j]! += (p[j]! - at[i + j]!) * strength;
	}
	a.joints.set(rest.head);
	return strength >= 0.5;
}

/** Round the ear roots and blend the upper legs into the barrel across
 * welded UV seams. Keep the ear rims, eyes, knees and hooves fixed. */
export function blendJunctions(
	a: MadeAnimal,
	same: Uint32Array,
	strength: number,
	hoof: boolean,
) {
	const { at, anat, skin } = a;
	const mask = new Float32Array(same.length);
	const root = a.rest.tail[B.head * 3 + 1]!;
	const roundPinna = ["mouse", "tanuki", "rabbit"].includes(a.settled.species);
	for (let v = 0; v < same.length; v++) {
		const p = anat[5 * v + 3]!,
			u = anat[5 * v]!,
			t = anat[5 * v + 2]!;
		if (hoof && p >= 4 && p <= 7) {
			mask[same[v]!] = Math.max(
				mask[same[v]!]!,
				strength * smooth(0.37, 0.056, t),
			);
		}
		if (p !== 1 && p !== 2) continue;
		const edge =
			p === 2
				? roundPinna
					? 1
					: smooth(0.58, 0.04, t)
				: smooth(0.782, 0.85, u) * smooth(0.931, 0.898, u);
		mask[same[v]!] = Math.max(
			mask[same[v]!]!,
			strength *
				edge *
				smooth(
					hoof ? 0.133 : 0.11,
					0.218,
					(at[3 * v + 1]! - root) / a.shoulderHeight,
				),
		);
	}
	const links = new Map<number, number[]>();
	for (let j = 0; j < skin.length; j += 3) {
		for (let q = 0; q < 3; q++) {
			const v = same[skin[j + q]!]!;
			if (!mask[v]) continue;
			let ring = links.get(v);
			if (!ring) {
				ring = [];
				links.set(v, ring);
			}
			ring.push(3 * same[skin[j + ((q + 1) % 3)]!]!);
		}
	}
	const next = at.slice();
	for (let pass = 0; pass < (hoof ? 6 : 10); pass++) {
		for (const [v, ring] of links) {
			for (let q = 0; q < 3; q++) {
				let total = 0;
				for (const j of ring) total += at[j + q]!;
				const i = 3 * v + q;
				next[i] = at[i]! + 0.57 * mask[v]! * (total / ring.length - at[i]!);
			}
		}
		at.set(next);
	}
	for (let v = 0; v < same.length; v++)
		if (v !== same[v])
			for (let q = 0; q < 3; q++) at[3 * v + q] = at[3 * same[v]! + q]!;
}
