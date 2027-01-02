import type { FamilyModel } from "./model";
import type { SettledAnimal } from "./asked";
import { mixRgb, noise2, smooth } from "./paint-math";

type RGB = [number, number, number];
const band = (d: number, w: number) => smooth(w, w * 0.37, Math.abs(d));
const ivory: RGB = [247, 236, 214],
	ink: RGB = [37, 29, 27],
	umber: RGB = [90, 58, 40];

// The lip and the shadow along it share a curve from the eyes (0)
// to the underside of the jaw (1), irrespective of shoulder height.
export const bigCatLip = (t: number) =>
	0.718 + 0.094 * t + 0.016 * Math.sin(Math.PI * t);
export const lipSpan = 0.772;

interface WildlifePalette {
	base: RGB;
	acc: RGB;
	cream: RGB;
	tigerCoat: RGB;
	black: RGB;
	mane: number;
	seed: number;
	jawDepth: number;
	jawWidth: number;
	deer: boolean;
	tiger: boolean;
	lion: boolean;
	goat: boolean;
	sheep: boolean;
}

function paintTigerBody(
	pal: WildlifePalette,
	u: number,
	a: number,
	t: number,
	side: number,
	grain: number,
	leg: boolean,
	tail: boolean,
	belly: number,
): RGB {
	let c = mixRgb(pal.tigerCoat, pal.cream, leg ? smooth(0.71, 0.92, t) : belly);
	let stripe = 0;
	if (tail)
		stripe = Math.max(
			smooth(0.04, 0.46, Math.cos(65 * t + 0.58 * Math.sin(a * 2) + grain)),
			smooth(0.91, 0.96, t),
		);
	else if (leg) {
		const phase =
			t * 33 +
			1.54 * Math.sin(a * 1.73 + 0.81) +
			0.77 * Math.sin(t * 19 + a) +
			grain * 0.52;
		stripe =
			smooth(0.36, 0.76, Math.cos(phase)) *
			smooth(0.79, 0.46, t) *
			smooth(0.03, 0.19, t);
	} else {
		// Broken, forked stripes vary in length and spacing down the ribs.
		const flank = smooth(0, 0.9, a);
		const course =
			16.1 * u +
			0.191 * Math.sin(2.95 * a + 24 * u) +
			0.105 * Math.cos(52 * u - 3.14 * a) +
			0.062 * grain +
			flank * (noise2(u * 15 + side, 2.4 * a, pal.seed) - 0.5) * 0.26;
		const n = Math.round(course),
			off = course - n;
		const taper = smooth(2.85, 0.7, a + 0.4 * Math.cos(13.72 * n));
		const width = 0.104 + 0.187 * taper + 0.044 * Math.sin(5.5 * n + a * 2);
		const edge = 2.09 + 0.53 * Math.sin(8.19 * n + side * 0.29);
		const fork =
			smooth(0, 0.61, a - 0.17) *
			smooth(2.28, 1.36, a) *
			smooth(-0.57, 0.44, Math.sin(n * 9.7));
		stripe = Math.max(
			band(off, width) * smooth(edge + 0.32, edge - 0.05, a),
			band(off - 0.315 + 0.26 * Math.cos(a * 3.42 + n), 0.139) * fork,
			0.78 * band(a, 0.19),
		);
	}
	return mixRgb(c, pal.black, stripe);
}

function paintDeerBody(
	pal: WildlifePalette,
	u: number,
	a: number,
	t: number,
	grain: number,
	fuzz: number,
	leg: boolean,
	tail: boolean,
): RGB {
	// Broken rows of summer spots follow the ribs. Fade across the
	// haunch and leave a pale rump with a dark rim beneath the tail.
	const fawn = mixRgb(pal.base, [190, 104, 47], 0.404);
	const dark = mixRgb(ink, umber, 0.65);
	const throat = smooth(0.628, 0.819, u);
	let c = mixRgb(fawn, umber, 0.361 * throat + 0.24 * band(a - 0.61, 0.72));
	if (leg) {
		c = mixRgb(fawn, umber, 0.298 * smooth(0.21, 0.51, t));
		const inner = smooth(1.98, 2.638, a + fuzz) * smooth(0.165, 0, t);
		c = mixRgb(c, pal.cream, inner * 0.91);
		c = mixRgb(
			c,
			pal.cream,
			smooth(0.13, 0.64, t) * (0.245 + 0.346 * band(a + fuzz, 1.393)),
		);
		c = mixRgb(
			c,
			umber,
			0.452 * band(a - 2.52 + fuzz, 0.343) * smooth(0.314, 0.69, t),
		);
	} else if (tail)
		c = mixRgb(pal.cream, dark, 0.94 * band(a, 1.47) * smooth(0.91, 0.66, t));
	else {
		const row =
			4.037 * a +
			0.28 * Math.cos(u * 12.5) +
			0.171 * grain +
			0.143 * Math.sin(34 * u + a * 9);
		const r = Math.round(row);
		const count = 20.7 + 2.49 * Math.cos(r * 4.14);
		const col = count * u + 0.47 * r + 0.057 * grain;
		const k = Math.round(col);
		const spot = noise2(k, r, pal.seed + 73);
		const radius = Math.hypot(
			(col - k + 0.463 * (spot - 0.5)) * 1.311,
			row - r + 0.652 * (noise2(r, k, pal.seed) - 0.5),
		);
		const mask =
			smooth(0.019, 0.084, u) *
			smooth(0.619, 0.469, u) *
			smooth(0.098, 0.356, a) *
			smooth(1.753, 1.403, a);
		const dots =
			smooth(0.414, 0.119, radius - 0.267 * (spot - 0.51)) *
			smooth(0.062, 0.214, spot);
		c = mixRgb(c, pal.cream, 0.89 * mask * dots);
		c = mixRgb(
			c,
			pal.cream,
			smooth(2.06 - 0.147 * throat, 2.531, a + fuzz * 1.5),
		);
		c = mixRgb(
			c,
			dark,
			0.758 * band(a + fuzz, 0.211) * smooth(0.801, 0.573, u),
		);
		const rump = Math.hypot(u * 10.09, (a - 1.628) * 0.784) + 0.66 * fuzz;
		c = mixRgb(
			c,
			dark,
			0.863 * band(rump - 0.968, 0.187) * smooth(2.73, 1.67, a),
		);
		c = mixRgb(c, ivory, smooth(0.967, 0.668, rump) * smooth(1.971, 1.637, a));
	}
	return c;
}

function paintGoatBody(
	c: RGB,
	pal: WildlifePalette,
	u: number,
	a: number,
	t: number,
	fuzz: number,
	leg: boolean,
	belly: number,
): RGB {
	const saddle = smooth(1.19, 0.24, a + fuzz) * smooth(0.85, 0.66, u);
	c = mixRgb(c, pal.acc, leg ? 0.47 * smooth(0.3, 0.67, t) : saddle * 0.58);
	c = mixRgb(c, pal.cream, leg ? smooth(0.68, 0.74, t + fuzz) : belly);
	if (!leg) {
		c = mixRgb(c, pal.cream, 0.61 * smooth(1.578, 2.507, a + fuzz));
		c = mixRgb(c, umber, 0.666 * band(a + fuzz, 0.184));
		const cape =
			smooth(0.538, 0.186, u + 0.052 * Math.cos(4.11 * a) + fuzz) *
			smooth(2.137, 1.086, a);
		c = mixRgb(c, ink, 0.398 * cape);
		c = mixRgb(
			c,
			pal.cream,
			0.476 * smooth(0.226, 0.127, u + fuzz) * smooth(1.338, 2.017, a),
		);
	} else {
		c = mixRgb(c, pal.cream, smooth(1.74, 2.49, a) * smooth(0.163, 0, t));
		c = mixRgb(
			c,
			ink,
			0.693 * smooth(0.453, 0.637, t + fuzz) * smooth(0.905, 0.752, t + fuzz),
		);
		c = mixRgb(
			c,
			pal.cream,
			0.79 * band(a - 0.538 + fuzz, 0.387) * smooth(0.145, 0.361, t),
		);
	}
	return c;
}

function paintBigCatFace(
	pal: WildlifePalette,
	u: number,
	grain: number,
	fuzz: number,
	x: number,
	y: number,
	z: number,
): RGB {
	const eye = Math.hypot(x - 1, 1.32 * y, 0.76 * z);
	const j = y + 1.34 * fuzz;
	const {
		tiger,
		lion,
		jawDepth,
		jawWidth,
		tigerCoat,
		base,
		cream,
		black,
		mane,
	} = pal;
	let face = tiger ? tigerCoat : mixRgb(base, [214, 167, 102], 0.33);
	const bridge = band(x, 0.74) * smooth(-1.28, -0.43, j);
	face = mixRgb(face, umber, 0.19 * bridge);
	const jaw = -j / jawDepth;
	const pad = Math.hypot(x - 0.551, (jaw - 0.63) * 3.72);
	// Each side of the nasal bridge turns into the inner canthus.
	const plane =
		band(x - 0.804 - 0.106 * j, 0.419) *
		smooth(0.25, -0.15, j) *
		smooth(-1.31, -0.88, j);
	const orbit = smooth(0.866, 0.34, eye);
	face = mixRgb(face, umber, Math.max(0.51 * plane, 0.7 * orbit));
	const white = Math.max(
		smooth(0.839, 0.422, pad) * smooth(-0.32, 0.22, z),
		smooth(0.59, 0.771, jaw),
		smooth(0.003, -0.882, j) * smooth(0.75, 1.313, x) * (tiger ? 1 : 0.21),
	);
	face = mixRgb(face, tiger ? ivory : cream, white * (tiger ? 1 : 0.854));
	const chin = band(jaw - 0.806, 0.115) * smooth(1.11, 0.14, x);
	const along = x / (jawWidth * lipSpan);
	const lip =
		band(-y / jawDepth - bigCatLip(Math.min(1, along)) - 0.015, 0.079) *
		smooth(1.22, 0.743, along) *
		smooth(-0.412, 0.06, z);
	face = mixRgb(face, ink, lip * 0.79);
	const seam = band(x, 0.236) * band(jaw - 0.622, 0.194);
	face = mixRgb(face, umber, 0.355 * seam);
	const fold =
		band(pad - 0.714, 0.285) * smooth(0.56, 1.05, x) * smooth(-0.93, -1.411, j);
	face = mixRgb(face, umber, Math.max(0.374 * chin, 0.425 * fold));
	const bib =
		smooth(0.065, -0.19, j) * smooth(0.804, 0.392, eye) * smooth(0.47, 0.74, x);
	const brow =
		band(j - 0.445 + 0.26 * (x - 1) ** 2, 0.37) *
		band(x - 1.08, 0.735) *
		smooth(-0.71, -0.16, z);
	face = mixRgb(
		face,
		ivory,
		Math.max(bib * (tiger ? 1 : 0.64), brow * (tiger ? 1 : 0.406)),
	);
	if (tiger) {
		// Stripes on the crown converge into bars at the bridge. Continue
		// the cheek marks back along the jaw, wrapping around the temple.
		const high = j - 0.314 * z;
		const top =
			high +
			0.159 * x +
			0.089 * Math.sin(6 * x + high * 4) +
			0.034 * grain +
			0.038 * Math.cos(10 * x - 2 * high);
		const bars = Math.max(
			band(top - 0.69, 0.13) * smooth(0.833, 0.463, x),
			band(top - 1.11, 0.193) * smooth(1.376, 0.74, x),
			band(top - 1.56, 0.222) * smooth(1.58, 1, x),
			band(top - 2.04, 0.194),
		);
		const fork =
			band(x - 0.63 * high - 0.071 * Math.sin(6.9 * high), 0.104) *
			smooth(0.25, 0.94, high);
		const stem =
			band(x + 0.071 * Math.cos(6 * high), 0.085) * smooth(0.26, 0.7, high);
		const temple =
			band(x + 0.82 * z - 1.19 - 0.093 * Math.cos(6 * j), 0.196) *
			smooth(0.22, 0.8, j);
		const sweep =
			j - 0.701 * (x - 1.29) + 0.161 * z + 0.118 * Math.cos(3.2 * x - 1.7 * z);
		const stripes = Math.max(
			band(sweep - 0.056, 0.148) * smooth(1.21, 1.61, x),
			band(sweep + 0.58, 0.198) * smooth(1.02, 1.71, x),
			band(sweep + 1.186, 0.188) * smooth(1.17, 1.84, x),
			band(sweep + 1.654, 0.155) * smooth(0.99, 1.52, x),
			band(sweep + 2.196, 0.185) * smooth(0.902, 1.38, x),
			band(x - 1.255 - 0.451 * (j + 0.875) + 0.032 * Math.cos(9 * j), 0.107) *
				band(j + 1.018, 0.453),
			band(x - 1.337 + 0.196 * j - 0.271 * z, 0.114) * band(j - 0.373, 0.291),
			band(x - 1.62 - 0.231 * j + 0.091 * z + 0.061 * Math.sin(7 * j), 0.151) *
				smooth(-0.21, -0.59, j) *
				smooth(-1.31, -0.72, j) *
				smooth(1.02, 1.24, x),
			band(x - 1.78 + 0.56 * z, 0.139) *
				smooth(0.78, 0.36, j) *
				smooth(-1.63, -0.92, j),
		);
		face = mixRgb(face, black, Math.max(bars, fork, stem, temple, stripes));
	}
	const tear =
		band(x - 0.764 + 0.062 * j + 0.042 * Math.cos(7 * j) + fuzz, 0.117) *
		smooth(0.065, -0.13, j) *
		smooth(tiger ? -0.66 : -0.694, -0.25, j) *
		smooth(-0.31, 0.03, z);
	const kohl =
		band(j - 0.318 * (x - 1), 0.093) *
		smooth(1.17, 1.31, x) *
		smooth(1.641, 1.349, x);
	face = mixRgb(face, black, Math.max(tear, kohl, smooth(0.432, 0.289, eye)));
	const row =
		(y +
			jawDepth * 0.611 -
			0.41 * (x - 0.58) ** 2 -
			0.037 * Math.sin(9.2 * x) -
			0.019 * grain) *
		7.2;
	const column = x * 5.85 + 0.49 * Math.round(row) + 0.163 * Math.sin(y * 21);
	const pore = Math.hypot(row - Math.round(row), column - Math.round(column));
	if (z > 0.12 && x > 0.311 && x < 1.01 && Math.abs(row) < 1.32)
		face = mixRgb(
			face,
			ink,
			smooth(0.994, 0.988, u) * 0.825 * smooth(0.347, 0.076, pore),
		);
	const ridge = band(x - 0.702 + 0.46 * j, 0.152) * band(j - 0.406, 0.295);
	face = mixRgb(face, black, (tiger ? 0.71 : 0.14) * ridge);
	const hollow = band(x - 1.383 + fuzz, 0.59) * band(j + 0.707, 0.585);
	face = mixRgb(face, umber, (lion ? 0.334 : 0.073) * hollow);
	const border = Math.max(
		smooth(1.22, 1.89, x),
		smooth(0.937, 1.47, j),
		smooth(-1.94, -2.49, j),
	);
	const collar = Math.max(
		smooth(-0.092, -0.96, z),
		border * smooth(0.22, -0.16, z),
	);
	return mixRgb(face, umber, mane * collar);
}

function paintOtherFace(
	pal: WildlifePalette,
	fuzz: number,
	x: number,
	y: number,
	z: number,
): RGB {
	const j = y + 1.34 * fuzz;
	const { deer, goat, base, acc, cream } = pal;
	// Local coordinates along the cheek run down and forward.
	const brow =
		band(j - 0.332 + 0.195 * z, 0.213) *
		band(z, 0.553) *
		smooth(0.339, 0.875, x);
	const rim = Math.hypot((x - 1) * 0.783, j * 1.315, z * 0.928);
	const muzzle = smooth(-1.013, -1.611, j) * smooth(0.37, 1.035, z);
	const jaw = smooth(-0.377, -1.125, j) * smooth(1.465, 0.052, z);
	const streak =
		band(x - 0.843 - 0.203 * j + fuzz, 0.235) * smooth(0.13, 0.57, z);
	let face: RGB;
	if (deer) {
		face = mixRgb(base, umber, 0.159 + 0.162 * band(x, 0.504));
		const tear =
			band(j + 0.403 * z + 0.017 + fuzz * 0.44, 0.091) *
			band(z - 0.298, 0.274) *
			smooth(0.47, 0.802, x);
		face = mixRgb(
			face,
			ivory,
			Math.max(
				0.693 * jaw,
				0.962 * muzzle,
				0.649 * smooth(0.667, 0.359, rim),
				brow * 0.372,
			),
		);
		face = mixRgb(
			face,
			ink,
			Math.max(
				0.813 * tear,
				0.313 * streak,
				0.314 *
					band(x, 0.481) *
					smooth(0.793, 1.396, z) *
					smooth(-1.695, -1.087, j),
			),
		);
	} else if (goat) {
		const dark = mixRgb(acc, ink, 0.481);
		const blaze = band(x + fuzz, 0.314 + 0.117 * Math.cos(2.97 * j));
		const mask =
			band(x - 0.899 - 0.237 * j + fuzz, 0.376) * smooth(-0.855, 0.782, z);
		face = mixRgb(
			base,
			dark,
			Math.max(0.889 * mask, 0.645 * smooth(1.163, 0.348, rim)),
		);
		face = mixRgb(
			face,
			ivory,
			Math.max(0.976 * blaze, 0.814 * jaw, 0.674 * brow, 0.891 * muzzle),
		);
		face = mixRgb(face, dark, 0.622 * streak * smooth(-1.72, -1.12, j));
	} else {
		face = mixRgb(base, acc, 0.421 + 0.338 * band(x - 0.719, 0.337));
		face = mixRgb(
			face,
			cream,
			Math.max(
				0.831 * muzzle,
				0.372 * jaw,
				0.452 * brow,
				0.731 *
					band(
						x + fuzz + 0.034 * Math.cos(12 * j),
						0.298 + 0.057 * Math.sin(4 * j),
					),
			),
		);
		face = mixRgb(face, base, 0.71 * smooth(0.223, 0.657, j));
	}
	const nasal =
		band(x, 0.428) * smooth(0.948, 1.492, z) * smooth(-1.989, -1.551, j);
	const corner = band(j + 1.898 + 0.061 * x, 0.222) * smooth(0.539, 1.097, z);
	const lids =
		band(j + 0.135 * z - 0.146, 0.138) *
		band(z, 0.457) *
		smooth(0.529, 0.867, x);
	face = mixRgb(
		face,
		umber,
		Math.max(0.318 * nasal, 0.444 * corner, 0.366 * lids),
	);
	const socket = smooth(0.4, 0.239, rim);
	face = mixRgb(face, ink, 0.89 * socket);
	face = mixRgb(
		face,
		umber,
		0.312 *
			band(j + 0.244 + 0.253 * z, 0.093) *
			band(z, 0.396) *
			smooth(0.485, 0.87, x),
	);
	const chin = smooth(-1.716, -2.016, j) * smooth(0.412, 0.995, z);
	face = mixRgb(face, ivory, chin * (deer ? 0.842 : 0.491));
	const temple =
		smooth(0.798, 1.135, x) * band(j + 0.365, 0.584) * band(z + 0.355, 0.497);
	return mixRgb(face, umber, 0.253 * temple);
}

/** Station and meridian describe the large markings. On the face, use
 * half the fitted eye spacing so the eyelids, muzzle and stripes agree. */
export function wildlifePaint(
	s: SettledAnimal,
	base: RGB,
	sub: RGB,
	acc: RGB,
	family: FamilyModel,
	portrait: Float32Array,
) {
	const species = s.mixAmount >= 0.5 ? s.mixWith : s.species;
	const deer = species === "deer",
		tiger = species === "tiger",
		lion = species === "lion",
		goat = species === "goat",
		sheep = species === "sheep";
	if (!deer && !tiger && !lion && !goat && !sheep) return;
	if (
		s.coat.pattern !==
		(deer ? "spotted" : tiger ? "tiger" : goat ? "urajiro" : "solid")
	)
		return;
	const cream = mixRgb(sub, ivory, sheep ? 0.29 : 0.71);
	// Keep the white tiger palette neutral when the base loses its warmth.
	const tigerCoat = mixRgb(
		base,
		[221, 126, 49],
		0.31 * smooth(14, 91, base[0] - base[2]),
	);
	const black = mixRgb(acc, ink, 0.64);
	const mane = lion ? smooth(0.35, 0.94, s.age) * s.coat.mane : 0;
	const seed = s.seed;
	// Follow the underside of the actual jaw, including the skull-width
	// and muzzle-length dials. All portrait coordinates use the same eye.
	let jawDepth = 0,
		jawWidth = 0;
	if (tiger || lion) {
		const eye = 3 * family.parts.eye[0]!;
		for (let v = 0; v < portrait.length / 3; v++) {
			if (family.anat[5 * v + 3] !== 1 || family.anat[5 * v]! < 0.962) continue;
			if (family.anat[5 * v]! > 0.975)
				jawWidth = Math.max(
					jawWidth,
					Math.abs(portrait[3 * v]!) / portrait[eye]!,
				);
			jawDepth = Math.max(
				jawDepth,
				(portrait[eye + 1]! - portrait[3 * v + 1]!) / portrait[eye]!,
			);
		}
	}
	const pal: WildlifePalette = {
		base,
		acc,
		cream,
		tigerCoat,
		black,
		mane,
		seed,
		jawDepth,
		jawWidth,
		deer,
		tiger,
		lion,
		goat,
		sheep,
	};
	return (
		p: number,
		u: number,
		a: number,
		t: number,
		side: number,
		grain: number,
		x: number,
		y: number,
		z: number,
	): RGB => {
		const leg = p >= 4,
			tail = p === 3,
			head = (p === 1 && u > 0.81) || (p === 2 && tiger && t < 0.269);
		const fuzz = 0.069 * grain;
		const belly = smooth(1.78, 2.45, a + fuzz * 2);
		let c = mixRgb(base, cream, leg ? 0.12 : belly * (lion ? 0.68 : 0.93));
		if (tiger) c = paintTigerBody(pal, u, a, t, side, grain, leg, tail, belly);
		else if (deer) c = paintDeerBody(pal, u, a, t, grain, fuzz, leg, tail);
		else if (goat) c = paintGoatBody(c, pal, u, a, t, fuzz, leg, belly);
		else if (sheep)
			c = leg ? mixRgb(base, acc, smooth(0.22, 0.77, t) * 0.77) : base;
		if (lion && p < 2)
			c = mixRgb(c, umber, smooth(0.5, 0.67, u) * smooth(0.93, 0.87, u) * mane);
		if (head) {
			const face =
				tiger || lion
					? paintBigCatFace(pal, u, grain, fuzz, x, y, z)
					: paintOtherFace(pal, fuzz, x, y, z);
			c = mixRgb(
				c,
				face,
				p === 2 ? smooth(0.269, 0, t) : smooth(0.813, 0.868, u),
			);
		}
		return mixRgb(c, grain > 0 ? ivory : ink, Math.abs(grain) * 0.132);
	};
}
