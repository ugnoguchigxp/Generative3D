import { MathUtils } from "three";
import type { Skeleton } from "../../src/algorithms/horse";
import type { V } from "../../src/algorithms/vector";

// Side elevation, in the pixel coordinates of the 1903 × 826 model sheet.
// Each pair is a correspondence from the unmounted mesh to a traced edge
// or anatomical landmark. +Z points right, ground row 786. Both views use
// one scale, including the two end elevations below.
const ppm = 365,
	ground = 786,
	origin = 565;
const landmarks: [number, number, number, number][] = [
	// Tail set, croup, back, withers and crest under the mane
	[235, 264, 238, 308],
	[241, 240, 250, 262],
	[268, 220, 273, 230],
	[305, 209, 305, 206],
	[350, 204, 359, 189],
	[402, 205, 402, 184],
	[450, 211, 451, 191],
	[520, 221, 519, 207],
	[580, 224, 585, 217],
	[615, 221, 618, 217],
	[650, 208, 653, 207],
	[704, 190, 709, 188],
	[752, 181, 758, 166],
	[790, 162, 793, 145],
	[840, 127, 834, 115],
	[880, 91, 872, 85],
	[919, 60, 906, 65],
	[960, 31, 938, 54],
	[993, 11, 964, 48],
	[1011, 7, 983, 45],
	// Poll, ears, eye, bridge and muzzle
	[1044, 16, 998, 53],
	[1054, -27, 1013, 11],
	[1070, 40, 1028, 63],
	[1093, 60, 1047, 76],
	[1107, 78, 1059, 89],
	[1117, 90, 1065, 101],
	[1145, 130, 1087, 143],
	[1178, 170, 1108, 175],
	[1192, 200, 1119, 198],
	[1180, 216, 1110, 225],
	[1168, 222, 1092, 232],
	[1151, 216, 1073, 229],
	[1132, 198, 1064, 211],
	[1169, 188, 1100, 200],
	[1082, 77, 1022, 104],
	[1068, 77, 1010, 102],
	[1095, 77, 1033, 106],
	[1082, 90, 1020, 114],
	// Lips, jaw, throatlatch and the leading edge of the neck
	[1110, 175, 1037, 198],
	[1080, 157, 1012, 184],
	[1050, 143, 987, 179],
	[1022, 120, 971, 168],
	[1006, 104, 961, 168],
	[991, 120, 941, 176],
	[972, 150, 923, 202],
	[953, 180, 906, 235],
	[935, 210, 886, 268],
	[916, 240, 870, 294],
	[899, 270, 862, 315],
	[884, 300, 859, 339],
	// Breast, elbow and foreleg
	[869, 330, 856, 378],
	[854, 370, 845, 404],
	[833, 410, 826, 422],
	[809, 423, 807, 434],
	[773, 440, 804, 458],
	[762, 480, 790, 501],
	[756, 540, 774, 547],
	[761, 580, 770, 582],
	[754, 620, 761, 619],
	[751, 660, 759, 661],
	[754, 700, 762, 702],
	[756, 710, 763, 712],
	[716, 700, 726, 701],
	[721, 670, 728, 667],
	[723, 620, 732, 618],
	[719, 580, 727, 579],
	[718, 540, 730, 541],
	[710, 490, 729, 493],
	[705, 470, 723, 453],
	[691, 468, 704, 452],
	// Sternum, belly, flank, stifle and front of the hind leg
	[632, 459, 635, 451],
	[585, 455, 585, 449],
	[540, 449, 539, 441],
	[500, 443, 494, 426],
	[471, 439, 453, 405],
	[459, 438, 417, 392],
	[440, 449, 404, 406],
	[403, 478, 368, 451],
	[377, 500, 337, 492],
	[340, 529, 290, 535],
	[332, 558, 276, 567],
	[332, 589, 257, 593],
	[332, 620, 244, 620],
	[333, 655, 237, 655],
	[338, 695, 231, 694],
	// Rear edge of the same leg (near side), hamstring and buttock
	[300, 695, 193, 694],
	[304, 650, 202, 650],
	[303, 610, 209, 610],
	[297, 563, 216, 564],
	[288, 530, 222, 535],
	[289, 520, 230, 522],
	[311, 510, 239, 509],
	[337, 470, 257, 473],
	[353, 430, 264, 446],
	[350, 416, 262, 428],
	[323, 409, 259, 408],
	[294, 381, 250, 380],
	[272, 361, 243, 356],
	[251, 320, 238, 333],
	// Interior landmarks stop the saddle, scapula and femur drifting with the outline.
	[368, 291, 369, 291],
	[453, 399, 395, 387],
	[495, 280, 490, 272],
	[580, 288, 580, 281],
	[718, 292, 717, 292],
	[814, 371, 803, 376],
	[742, 390, 757, 393],
	[922, 130, 893, 161],
];

// Smooth displacement between traces. A radial basis and three affine terms
// give a continuous tangent across the neck, cheek and upper leg junctions.
function coefficients() {
	const n = landmarks.length,
		size = n + 3;
	const m = Array.from({ length: size }, () => new Float64Array(size + 2));
	for (const [i, [u, v, x, y]] of landmarks.entries()) {
		const row = m[i]!;
		for (const [j, [a, b]] of landmarks.entries())
			row[j] = Math.sqrt((u - a) ** 2 + (v - b) ** 2 + 81);
		row[n] = m[n]![i] = 1;
		row[n + 1] = m[n + 1]![i] = u;
		row[n + 2] = m[n + 2]![i] = v;
		row[size] = x - u;
		row[size + 1] = y - v;
	}
	for (let k = 0; k < size; k++) {
		let p = k;
		for (let i = k + 1; i < size; i++)
			if (Math.abs(m[i]![k]!) > Math.abs(m[p]![k]!)) p = i;
		const r = m[p]!;
		m[p] = m[k]!;
		m[k] = r;
		const pivot = r[k]!;
		if (Math.abs(pivot) < 1e-9) throw Error("重複した輪郭の座標");
		for (let j = k; j < size + 2; j++) r[j]! /= pivot;
		for (let i = 0; i < size; i++) {
			if (i === k) continue;
			const s = m[i]!,
				factor = s[k]!;
			for (let j = k; j < size + 2; j++) s[j]! -= factor * r[j]!;
		}
	}
	return m.map((row) => [row[size]!, row[size + 1]!] as const);
}
const weights = coefficients();
const ease = MathUtils.smoothstep;
// Height in pixels, half breadth of the existing mesh and of the trace.
// Widths taken about x=1342 in front and x=1699 behind. Body and limbs
// overlap in end view, so restrict each correction to its anatomical region.
function breadth(row: number, sections: [number, number, number][]) {
	let j = 1;
	while (j < sections.length - 1 && row > sections[j]![0]) j++;
	const [a, b, c] = sections[j - 1]!,
		[d, e, f] = sections[j]!;
	return MathUtils.lerp(c / b, f / e, ease(row, a, d));
}
export function reshape(x: number, y: number, z: number, tail = false): V {
	const u = origin + z * ppm,
		v = ground - y * ppm;
	if (tail) {
		const down = ease(v, 213, 670);
		return [
			x * 1.38,
			y + 0.013 + 0.005 * ease(v, 245, 376),
			z - (-1 + 84 * down + 20 * ease(v, 237, 366)) / ppm,
		];
	}
	const n = landmarks.length;
	let a = u + weights[n]![0] + u * weights[n + 1]![0] + v * weights[n + 2]![0],
		b = v + weights[n]![1] + u * weights[n + 1]![1] + v * weights[n + 2]![1];
	for (let i = 0; i < n; i++) {
		const [s, t] = landmarks[i]!,
			d = Math.sqrt((u - s) ** 2 + (v - t) ** 2 + 81);
		a += d * weights[i]![0];
		b += d * weights[i]![1];
	}
	const hind = u < 530;
	const toe = ease(v, 670, 728);
	a = MathUtils.lerp(a, u + (hind ? -116 : 6), toe);
	b = MathUtils.lerp(b, v, toe);
	// Keep the midline inside the brisket. The near leg overlaps it in side view.
	b -=
		ease(u, 728, 790) *
		(1 - ease(u, 823, 879)) *
		ease(v, 382, 441) *
		(1 - ease(v, 451, 495)) *
		(1 - ease(Math.abs(x), 0.047, 0.132)) *
		40;
	if (hind)
		b +=
			7 *
			ease(u, 360, 418) *
			(1 - ease(u, 430, 495)) *
			ease(v, 315, 411) *
			(1 - ease(v, 427, 500)) *
			(1 - ease(Math.abs(x), 0, 0.15));
	let width = 1;
	if (hind)
		width = breadth(v, [
			[205, 91, 79],
			[295, 111, 108],
			[366, 102, 109],
			[431, 90, 96],
			[540, 72, 74],
			[650, 66, 69],
			[760, 72, 74],
		]);
	else
		width = breadth(v, [
			[60, 30, 35],
			[122, 36, 44],
			[211, 64, 58],
			[299, 110, 105],
			[381, 106, 109],
			[454, 85, 92],
			[515, 73, 76],
			[620, 65, 69],
			[707, 67, 69],
			[770, 1, 1],
		]);
	const emphasis = 1 - ease(u, 430, 517) + ease(u, 660, 767);
	width = 1 + (width - 1) * emphasis;
	if (u > 970)
		width = MathUtils.lerp(
			width,
			1.1 - 0.13 * ease(u, 1130, 1190),
			ease(u, 970, 1040),
		);
	if (u > 985 && v < 46)
		a += x * ppm * 0.64 * (1 - ease(v, 0, 43)) * ease(u, 985, 1036);
	return [x * width, (ground - b) / ppm, (a - origin) / ppm];
}
// Preserve the lengths used by the gallop solver. Place the elbow/stifle at
// the intersection of the circles about the shoulder/hip and the carpus/hock.
function flex(a: V, b: V, c: V, last: V, sign: number): V {
	const dist = (p: V, q: V) => Math.hypot(p[1] - q[1], p[2] - q[2]);
	const m = dist(a, b),
		n = dist(b, c),
		d = dist(a, last);
	const theta =
		Math.atan2(last[2] - a[2], a[1] - last[1]) +
		sign * Math.acos((m * m + d * d - n * n) / (2 * m * d));
	return [b[0], a[1] - m * Math.cos(theta), a[2] + m * Math.sin(theta)];
}
export function skeleton(s: Skeleton) {
	const t = s.spots,
		next = { ...t };
	for (const name of [
		"neck1",
		"neck2",
		"neck3",
		"neck4",
		"head",
		"mane1",
		"mane2",
		"mane3",
		"mane4",
		"tail1",
		"tail2",
		"tail3",
		"tail4",
		"tail5",
		"tail6",
	] as const)
		next[name] = reshape(...t[name], name.startsWith("tail"));
	for (const fore of [false, true]) {
		const top = fore ? "humerus" : "femur",
			elbow = fore ? "forearm" : "tibia",
			joint = fore ? "cannon" : "shank",
			end = fore ? "pastern" : "ankle",
			foot = fore ? "hoof" : "heel";
		const dz = (fore ? 6 : -116) / ppm,
			tilt = (fore ? 5 : 41) / ppm;
		const [x, y, z] = t[end];
		next[end] = [x, y, z + dz];
		next[foot] = [x, t[foot][1], t[foot][2] + dz];
		const length = Math.hypot(t[joint][1] - y, t[joint][2] - z);
		next[joint] = [
			x,
			y + Math.sqrt(length * length - tilt * tilt),
			z + dz + tilt,
		];
		next[elbow] = flex(t[top], t[elbow], t[joint], next[joint], fore ? -1 : 1);
	}
	s.spots = next;
}
// Place the far feet as on the sheet for the standing shot. The virtual
// pins on the ground are removed as soon as the gallop takes over.
export function standing(
	s: Skeleton,
	rotate: (name: string, angle: number) => void,
	foreInset: number,
) {
	const t = s.spots;
	for (const fore of [true, false]) {
		const names = fore
			? (["humerus", "forearm", "cannon", "pastern", "hoof"] as const)
			: (["femur", "tibia", "shank", "ankle", "heel"] as const);
		const [top, mid, joint, end, foot] = names;
		const [x, y, z] = t[end];
		for (const side of ["L", "R"]) {
			if (fore && side === "R") continue;
			const far = side === "L";
			// Trace the fetlock, hock and coronet independently. Keep the hoof
			// flat on the ground while solving upwards through the pastern.
			const heelZ = ((fore ? 720 - foreInset : far ? 309 : 207) - origin) / ppm;
			const ankleZ =
				((fore ? 710 - foreInset : far ? 293 : 205) - origin) / ppm;
			const tilt = (fore ? 21 : far ? -22 : 41) / ppm;
			const footY = t[foot][1];
			const pastern = Math.hypot(y - footY, z - t[foot][2]);
			const ankle: V = [
				x,
				footY + Math.sqrt(pastern ** 2 - (heelZ - ankleZ) ** 2),
				ankleZ,
			];
			const length = Math.hypot(t[joint][1] - y, t[joint][2] - z);
			const pivot: V = [
				x,
				ankle[1] + Math.sqrt(length * length - tilt * tilt),
				ankle[2] + tilt,
			];
			const elbow = flex(t[top], t[mid], t[joint], pivot, fore ? -1 : 1);
			const leg: V[] = [t[top], elbow, pivot, ankle, [x, footY, heelZ]];
			const angle = (a: V, b: V) => Math.atan2(b[2] - a[2], a[1] - b[1]);
			let parent = 0;
			for (const [i, name] of names.entries()) {
				const abs =
					i === 4
						? 0
						: angle(t[name], t[names[i + 1]!]) - angle(leg[i]!, leg[i + 1]!);
				rotate(name + side, abs - parent);
				parent = abs;
			}
		}
	}
}
