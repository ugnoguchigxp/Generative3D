import type { MadeAnimal } from "./animal";
import { BONE_INDEX as B } from "./rig";

function ramp(lo: number, hi: number, x: number) {
	const t = Math.min(1, Math.max(0, (x - lo) / (hi - lo)));
	return t * t * (3 - 2 * t);
}
function bell(x: number) {
	const r = Math.max(0, 1 - x * x);
	return r * r;
}

/** Shape the pad above the planted sole. Work in shoulder units so the
 * same toe profile survives scaling and preserves the ground plane. */
export function shapeCatBody(a: MadeAnimal, same: Uint32Array) {
	const { at, anat, rest, normal, shoulderHeight: h, settled: s } = a;
	const blend = 1 - s.mixAmount;
	const stocky =
		s.cat?.breed === "americanShorthair" || s.cat?.breed === "britishShorthair";
	const shoulder = rest.head[3 * B.upper_arm_l + 2]!;
	const hip = rest.head[3 * B.thigh_l + 2]!;
	for (let i = 0; i < same.length; i++) {
		const j = i * 3,
			k = i * 5,
			part = anat[k + 3]!;
		if (same[i] !== i) {
			for (let c = 0; c < 3; c++) at[j + c] = at[3 * same[i]! + c]!;
			continue;
		}
		if (part === 2 || part === 3 || part === 8) continue;
		const x = at[j]! / h,
			y = at[j + 1]! / h,
			z = at[j + 2]!,
			w = Math.abs(x);
		const ds = (z - shoulder) / h,
			dh = (z - hip) / h;
		if (stocky) {
			const shoulderCap =
				bell((ds + 0.15 - 0.28 * (y - 0.79)) / 0.244) *
				bell((y - 0.74) / 0.353);
			const haunch =
				bell((dh + 0.014 + 0.42 * (y - 0.8)) / 0.254) *
				bell((y - 0.72) / 0.367);
			const bib = bell((ds - 0.047) / 0.184) * bell((y - 0.72) / 0.22);
			const bulge =
				h * blend * (0.039 * shoulderCap + 0.047 * haunch + 0.038 * bib);
			at[j]! += normal[j]! * bulge;
			at[j + 1]! += normal[j + 1]! * bulge * 0.28;
			at[j + 2]! += normal[j + 2]! * bulge * 0.68;
		}
		if (part === 0 && stocky) {
			const tuck = bell((dh - 0.345) / 0.41) * ramp(0.83, 0.47, y);
			at[j + 1]! -= h * blend * tuck * 0.052;
			at[j]! += h * blend * Math.sign(x) * tuck * 0.014;
		}
		if (part < 4) continue;
		const foot = part < 6 ? B.front_foot_l : B.hind_foot_l;
		const lateral = w - rest.head[3 * foot]! / h;
		const front = (z - rest.head[3 * foot + 2]!) / h;
		const paw = ramp(0.159, 0.072, y),
			wrist = bell((y - 0.162) / 0.097);
		const length = bell((front - 0.051) / 0.137);
		const toes = ramp(0.044, 0.107, front) * paw;
		const groove =
			bell(lateral / 0.012) + bell((Math.abs(lateral) - 0.036) / 0.011);
		// Pull in the perimeter below the ball and arch the knuckles. Points
		// on the actual contact patch do not move vertically.
		const bevel = ramp(0.049, 0.002, y);
		const digit = bell((y - 0.042) / 0.038) * toes;
		const dome = (0.012 - 0.014 * groove) * length * paw * ramp(0, 0.053, y);
		at[j]! +=
			h *
			blend *
			Math.sign(x) *
			lateral *
			(0.08 * paw - 0.146 * bevel - 0.048 * wrist);
		at[j + 1]! += h * blend * (dome - 0.004 * paw * ramp(0, 0.034, y));
		at[j + 2]! +=
			h *
			blend *
			(toes * (0.003 - 0.014 * groove) +
				digit * (0.011 - 0.005 * groove) -
				bevel * 0.138 * (front - 0.043) -
				0.012 * wrist +
				0.013 * bell((y - 0.38) / 0.107));
	}
}

// Smooth union in shoulder units. The zero level is the skin surface.
function join(a: number, b: number, r: number) {
	const overlap = Math.max(0, r - Math.abs(a - b));
	return Math.min(a, b) - (overlap * overlap) / (4 * r);
}
function oval(
	x: number,
	y: number,
	z: number,
	rx: number,
	ry: number,
	rz: number,
) {
	return (
		(Math.sqrt((x / rx) ** 2 + (y / ry) ** 2 + (z / rz) ** 2) - 1) *
		Math.min(rx, ry, rz)
	);
}

/** Project the front of the existing skull onto a continuous volume.
 * The same rays move both copies of seam vertices, keeping the original
 * topology, atlas, weights and ear attachment. */
export function shapeCatFace(a: MadeAnimal) {
	const { settled: s, at, rest, shoulderHeight: h, anat } = a;
	const cat = s.cat;
	if (!cat) return;
	const amount = 1 - s.mixAmount;
	const nose = 3 * B.head,
		eye = 3 * B.eye_l;
	const y0 = rest.tail[nose + 1]!,
		z0 = rest.tail[nose + 2]!;
	const eyeY = (rest.head[eye + 1]! - y0) / h;
	const ash = cat.breed === "americanShorthair" || cat.breed === "domestic";
	// Measure from the actual eye joint after skull and age corrections.
	// A short British muzzle has less room to retreat than a wedge has.
	const length = (z0 - rest.head[eye + 2]!) / h;
	const neutral = Math.min(
		0.219,
		Math.max(0.19, 0.206 + 0.5 * (length - 0.164)),
	);
	const stop =
		neutral +
		cat.nose * Math.min(0.026, cat.nose < 0 ? neutral - 0.176 : 0.24 - neutral);
	const forward = stop - length;
	const jaw = cat.chin * 0.017 + 0.91 * forward;
	const chin = Math.min(jaw, forward + 0.008);
	let breadth = 0;
	for (let i = 0; i < at.length / 3; i++) {
		if (anat[5 * i + 3] === 1 && anat[5 * i]! > 0.86)
			breadth = Math.max(breadth, Math.abs(at[3 * i]!) / h);
	}
	// Ease the widest heads into the cheek limit without freezing the width control.
	const excess = Math.max(0, breadth / 0.245 - 1);
	const span = Math.max(
		0.835,
		Math.min(1, breadth / 0.245) + excess / (1 + 8 * excess),
	);
	const rise = Math.max(0.87, Math.min(1.15, eyeY / 0.092));
	const pivotY = 0.07 * rise,
		pivotZ = -length - 0.098;
	const padSize = 0.073 + 0.006 * cat.pads;
	const brow = 0.227 + 0.009 * cat.forehead;
	const cheek = 0.133 + 0.012 * cat.cheeks;
	const jawWidth = 0.172 + 0.022 * (s.dials.jaw_wide ?? 0);
	const slope = 0.707 + 1.7 * (stop - 0.2);
	const padDepth = 0.069 + 0.004 * cat.pads;
	// X and Y follow the breed's skull. Z follows the eye joint for the
	// cranium and the nose for the lips. Blend between them across the bridge.
	const volume = (x: number, y: number, z: number) => {
		const skull = oval(
			x,
			y - 0.091,
			z + length + 0.135 - 0.026 * ramp(0.05, 0.166, y),
			0.246,
			0.233,
			brow,
		);
		const cheekbone = oval(
			Math.abs(x) - 0.112,
			y - 0.045,
			z + length + 0.051 - 0.018 * ramp(0.116, -0.021, y),
			cheek,
			0.15,
			0.145 + 0.004 * cat.cheeks,
		);
		const head = join(skull, cheekbone, 0.056);
		const jawbone = oval(
			x,
			y + 0.009,
			z + length - 0.022,
			jawWidth,
			0.118,
			0.139,
		);
		const face = join(head, jawbone, 0.052);
		const root = ramp(0.008, 0.068, y);
		const bend = 0.5 * (y - 0.012 + Math.sqrt((y - 0.012) ** 2 + 0.00033));
		const bridge = oval(
			x,
			y - 0.048,
			z -
				forward +
				0.064 +
				bend * slope -
				0.008 * root * cat.bridge +
				0.014 * ramp(0, -0.039, y),
			0.053,
			0.097,
			0.073,
		);
		const upper = join(face, bridge, 0.038);
		const lip = y + 0.019,
			setback = z - forward + 0.065 - 0.14 * lip;
		const pads = join(
			oval(x - 0.055, lip, setback, padSize, 0.056, padDepth),
			oval(x + 0.055, lip, setback, padSize, 0.056, padDepth),
			0.014,
		);
		const lower = oval(x, y + 0.074, z - chin + 0.094, 0.088, 0.05, 0.077);
		return join(join(upper, pads, 0.036), lower, 0.028);
	};
	const wedge = cat.breed === "siamese" || cat.breed === "abyssinian";
	const longEar =
		wedge || cat.breed === "norwegian" || cat.breed === "maineCoon";
	for (let i = 0; i < at.length / 3; i++) {
		const j = i * 3,
			k = i * 5;
		const part = anat[k + 3];
		if ((part !== 1 && part !== 2) || anat[k]! < 0.833) continue;
		const x = at[j]! / h,
			w = Math.abs(x),
			y = (at[j + 1]! - y0) / h,
			z = (at[j + 2]! - z0) / h;
		const front = ramp(0.846, 0.903, anat[k]!);
		const skin = front * (part === 2 ? ramp(0.29, 0, anat[k + 2]!) : 1);
		if (skin > 0) {
			const dy = y - pivotY,
				dz = z - pivotZ;
			let lo = 0,
				hi = 1.8;
			for (let n = 0; n < 14; n++) {
				const t = (lo + hi) / 2;
				if (
					volume((w * t) / span, (pivotY + dy * t) / rise, pivotZ + dz * t) < 0
				)
					lo = t;
				else hi = t;
			}
			const move = (0.5 * (lo + hi) - 1) * h * amount * skin;
			at[j]! += x * move;
			at[j + 1]! += dy * move;
			at[j + 2]! += dz * move;
		}
		if (part === 2) {
			const top = anat[k + 2]!;
			const rotate = top * cat.earSet * 0.56;
			const fold = bell((top - 0.289) / 0.273) * ramp(0.22, 0.133, w);
			const offset = (ash ? 0.012 : 0.008) * fold;
			// A sloping inside edge replaces the notch above the skull.
			const rim = bell((top - 0.484) / 0.402) * ramp(0.231, 0.147, w);
			// Keep the opening tapered. The wide bases already flare at
			// mid-height and need less spread than a domestic shorthair.
			const flare = (w - 0.17 - 0.035 * top) * ramp(0, 0.32, top);
			at[j]! +=
				amount *
				h *
				Math.sign(x) *
				(0.054 * rotate +
					offset +
					0.009 * rim +
					(ash ? 0.19 : -0.15) * flare -
					(wedge ? 0.042 * top : 0) -
					0.002 * bell((top - 0.78) / 0.22));
			at[j + 1]! -=
				h *
				amount *
				(0.027 * rotate +
					0.019 * fold +
					0.014 * rim +
					(longEar ? 0.026 * top : 0));
			at[j + 2]! +=
				h *
				amount *
				(0.19 * flare - 0.012 * rotate - 0.012 * fold + 0.008 * top);
		}
		if (ash) {
			const ear =
				ramp(0.161, 0.36, y) * ramp(0.051, 0.126, w) * ramp(-0.498, -0.338, z);
			at[j]! +=
				Math.sign(x) *
				h *
				amount *
				front *
				(ear * (0.024 + 0.125 * (y - 0.31) - 0.164 * (w - 0.17)));
			at[j + 1]! += h * amount * ear * (y - 0.23) * 0.15;
		}
	}
	rest.tail[nose + 2]! += h * amount * forward;
	rest.tail[3 * B.jaw + 2]! += h * amount * jaw;
}

/** Fit the lid rim after reshaping the bridge. Move the cornea inside
 * that rim. Its highlight and iris belong to the individual eye. */
export function fitCatEyes(
	a: MadeAnimal,
	ray: (
		z: number,
		y: number,
		angle: number,
		x?: number,
	) => [number, number, number],
) {
	const { anat, at, shoulderHeight: h, rest } = a;
	const cat = a.settled.cat!;
	const origin = rest.tail[3 * B.head + 2]! - h * 0.32;
	// The shared atlas stores an almond aperture. Recover the original
	// circle before fitting the two different curves of the cat's lids.
	const lids = new Set(a.eye);
	let width = 0,
		height = 0,
		cx = 0,
		cy = 0,
		slant = 0;
	for (const i of lids) {
		const u = anat[5 * i]!,
			v = anat[5 * i + 1]!,
			r = anat[5 * i + 2]!,
			side = anat[5 * i + 4]!;
		if (side < 0 || r < 0.99) continue;
		if (Math.abs(u) > 0.999) {
			cx += at[3 * i]! / 2;
			cy += at[3 * i + 1]! / 2;
			width += (u * at[3 * i]!) / 2;
			slant += (u * at[3 * i + 1]!) / 2;
		}
		if (Math.abs(v) > 0.999) height += (v * at[3 * i + 1]!) / 2;
	}
	const ash = cat.breed === "americanShorthair";
	const center = 0.76 * cx + 0.24 * rest.head[B.eye_l * 3]!;
	const t = 1 - a.settled.mixAmount;
	width = Math.min(width * (ash ? 1.12 : 1.08), center * 0.53);
	const midY = cy + 0.002 * h;
	const tilt = slant * 0.66 + 0.0055 * h * cat.eyeTilt;
	const lidHeight = (side: number) =>
		Math.min(
			width * 0.92,
			height *
				((ash ? 0.956 : 0.931) +
					0.172 * cat.aperture +
					0.093 * side * cat.eyeBalance),
		);
	// Keep the volume of the temple and cheek. Only the narrow band
	// around the eyelid rises above the orbital surface.
	const seat = ray(origin, midY, 0, center)[2];
	for (let j = 0; j < at.length; j += 3) {
		const k = 5 * (j / 3);
		if (anat[k + 3] !== 1 || at[j + 2]! < seat - h * 0.151) continue;
		const x = at[j]!,
			y = at[j + 1]!;
		const u = (Math.abs(x) - center) / width;
		const v = (y - midY - tilt * u) / lidHeight(Math.sign(x));
		const r = Math.hypot(u, v * (v > 0 ? 1.19 : 1.04));
		const mix = ramp(-0.15, -0.074, (at[j + 2]! - seat) / h);
		const lid =
			0.0065 * bell((r - 1.16) / 0.64) * (0.58 + 0.42 * ramp(-0.9, 0.7, v));
		at[j + 2]! +=
			h * t * mix * (lid + (0.006 * cat.eyeDepth - 0.005) * bell(r / 1.36));
	}
	const slope =
		(ray(origin, midY + tilt, 0, center + width)[2] -
			ray(origin, midY - tilt, 0, center - width)[2]) /
		(2 * width);
	for (const i of lids) {
		const j = 3 * i,
			k = 5 * i;
		const u = anat[k]!,
			v = anat[k + 1]!,
			r = anat[k + 2]!,
			side = anat[k + 4]!;
		const arc = Math.sign(v) * Math.sqrt(Math.max(0, r * r - u * u));
		const x = side * (center + u * width);
		const rim = arc > 0 ? 0.84 - 0.23 * u * u : 0.986 - 0.118 * u * u;
		const y =
			midY + u * tilt + lidHeight(side) * (arc * rim - 0.038 * u * u * u * u);
		const depth = ray(origin, y, 0, x)[2];
		if (depth <= origin) continue;
		const base =
			seat + h * (0.006 * cat.eyeDepth - 0.002) + slope * u * width * 0.82;
		const dome = width * (0.355 + 0.04 * cat.eyeDepth) * (1 - r * r);
		const z =
			Math.max(depth, base + (depth - base) * ramp(0.58, 1, r) + dome) +
			h * 0.0017;
		at[j]! += (x - at[j]!) * t;
		at[j + 1]! += (y - at[j + 1]!) * t;
		at[j + 2]! += (z - at[j + 2]!) * t;
	}
}

/** Draw the brow and cheek towards the lid, or lower the chin. The
 * falloff is evaluated in bind space once, including both sides of seams. */
export function catFacialMotion(
	a: MadeAnimal,
	positions: Float32Array,
	hairs?: Float32Array,
) {
	const { anat, rest, shoulderHeight: h } = a;
	// Each tapered hair has two root corners and one tip. Translate
	// all three together with the skin at the root as the jaw drops.
	const at = hairs ?? a.at;
	const stride = hairs ? 9 : 3;
	const tissue: { q: number; left: boolean; dy: number; dz: number }[] = [];
	const chin: { q: number; drop: number }[] = [];
	const tip = B.head * 3;
	for (let q = 0; q < at.length; q += stride) {
		if (!hairs && anat[5 * (q / 3) + 3] !== 1) continue;
		if (hairs && at[q + 2]! < rest.tail[tip + 2]! - 0.32 * h) continue;
		const jaw =
			ramp(-0.041, -0.091, (at[q + 1]! - rest.tail[tip + 1]!) / h) *
			ramp(-0.217, -0.042, (at[q + 2]! - rest.tail[tip + 2]!) / h) *
			bell(at[q]! / (h * 0.149));
		if (jaw > 0) {
			chin.push({ q, drop: h * jaw * 0.028 });
			continue;
		}
		const left = at[q]! > 0;
		const j = 3 * (left ? B.eye_l : B.eye_r);
		const x = (at[q]! - rest.head[j]!) / h,
			y = (at[q + 1]! - rest.head[j + 1]!) / h,
			z = (at[q + 2]! - rest.head[j + 2]!) / h;
		const weight =
			bell(x / 0.114) * bell((Math.abs(y) - 0.064) / 0.081) * ramp(-0.09, 0, z);
		if (!weight) continue;
		tissue.push({
			q,
			left,
			dy: h * weight * (y > 0 ? -0.009 : 0.007),
			dz: h * weight * 0.0031,
		});
	}
	return (leftLid: number, rightLid: number, opening: number) => {
		for (const { q, left, dy, dz } of tissue) {
			const t = left ? leftLid : rightLid;
			for (let j = q; j < q + stride; j += 3) {
				positions[j + 1] = at[j + 1]! + dy * t;
				positions[j + 2] = at[j + 2]! + dz * t;
			}
		}
		for (const { q, drop } of chin) {
			for (let j = q; j < q + stride; j += 3) {
				positions[j + 1] = at[j + 1]! - opening * drop;
				positions[j + 2] = at[j + 2]! - opening * drop * 0.36;
			}
		}
	};
}
