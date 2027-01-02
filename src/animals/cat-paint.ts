import type { Cat } from "./cats";
import { mixRgb, noise2, smooth } from "./paint-math";
type RGB = [number, number, number];
const white: RGB = [238, 231, 214];
const charcoal: RGB = [53, 44, 40];
const ginger: RGB = [182, 119, 72];
const line = (x: number, w: number) => smooth(w, w * 0.44, Math.abs(x));
// All positions are in half the eye spacing. Use exactly the same
// follicles for the painted dots and the roots of the long whiskers.
export const follicles = Array.from({ length: 7 }, (_, i) => {
	const row = i < 2 ? 1 : i < 5 ? 0 : -1;
	const col = i < 2 ? i : i < 5 ? i - 3 : i - 5;
	const x = 0.51 + (col - 0.31 * row) / 5.85;
	return [x, -1.06 + 0.26 * (x - 0.51) ** 2 + row / 7.2] as const;
});

/** The eye texture is independent of the coat. Shape the pupil in the
 * plane of the opening, leaving only a fine rim below the iris. */
export function catIris(
	eye: RGB,
	x: number,
	y: number,
	r: number,
	side: number,
	pupil: number,
	seed: number,
): RGB {
	const lid: RGB = [49, 40, 36],
		pupilColour: RGB = [26, 27, 26];
	const fy = y + 0.126 * x,
		fx = x + 0.073;
	const iris = Math.hypot(fx, 0.78 * fy);
	const a = Math.atan2(0.78 * fy, fx);
	const ray = noise2(Math.cos(a) * 19, Math.sin(a) * 19, seed) - 0.5;
	const fibre = noise2(34 * a, iris * 5, seed + 5) - 0.5;
	const golden = smooth(0.78, 0.36, iris);
	let c = mixRgb(eye, [218, 190, 106], golden * 0.39);
	c = mixRgb(c, [222, 227, 177], 0.43 * smooth(0.32, -0.62, fy));
	const fleck = ray * 0.87 + fibre;
	c = mixRgb(
		c,
		fleck > 0 ? [253, 239, 174] : [59, 77, 57],
		0.53 * Math.abs(fleck),
	);
	// The upper lid casts a soft shadow and the lower lid catches light.
	c = mixRgb(
		c,
		[42, 49, 37],
		Math.max(0.76 * smooth(-0.16, 0.79, y), 0.88 * smooth(0.63, 0.97, iris)),
	);
	const width = 0.365 + pupil * (pupil > 0 ? 0.33 : 0.284);
	const radius = Math.hypot(fx / width, fy / (0.768 + 0.061 * pupil));
	c = mixRgb(c, pupilColour, smooth(1.08, 0.94, radius));
	// Broken streaks of reflected light low on the iris.
	const glint = Math.hypot((x + side * 0.29) * 1.28, y - 0.31);
	c = mixRgb(c, [177, 205, 211], 0.32 * smooth(0.54, 0.06, glint));
	c = mixRgb(
		c,
		[255, 252, 243],
		Math.max(
			smooth(0.155, 0.084, glint),
			0.65 * smooth(0.064, 0.023, Math.hypot(x + side * 0.135, y - 0.375)),
		),
	);
	const reflection =
		line(fy + 0.61 - 0.19 * fx * fx, 0.078) *
		smooth(0.69, 0.14, Math.abs(fx + side * 0.24));
	c = mixRgb(
		c,
		[162, 194, 182],
		reflection * 0.18 * smooth(0.97, 1.07, radius),
	);
	const waterline = line(r - 0.847, 0.058) * smooth(-0.49, -0.87, y);
	c = mixRgb(c, [222, 225, 183], 0.34 * waterline);
	const rim = smooth(0.821, 0.974, r + y * 0.076);
	return mixRgb(c, lid, rim);
}

function rosettes(u: number, v: number, seed: number) {
	let d = 2;
	const i = Math.floor(u),
		j = Math.floor(v);
	for (let x = i - 1; x <= i + 1; x++)
		for (let y = j - 1; y <= j + 1; y++) {
			const dx = u - x - 0.18 - 0.64 * noise2(x, y, seed),
				dy = v - y - 0.18 - 0.64 * noise2(y, x, seed + 1);
			d = Math.min(d, dx * dx + dy * dy);
		}
	return Math.sqrt(d);
}

/** Face coordinates use the fitted eyes as a ruler. Body coordinates
 * survive bends and changes of texture resolution. */
export function catColour(
	cat: Cat,
	base: RGB,
	sub: RGB,
	ink: RGB,
	seed: number,
	part: number,
	s: number,
	theta: number,
	t: number,
	side: number,
	grain: number,
	face: Float32Array,
	i: number,
): RGB {
	const { marking: m } = cat;
	const head = (part === 1 && s > 0.82) || (part === 2 && t < 0.27),
		ear = part === 2,
		tail = part === 3,
		leg = part >= 4;
	const x = head ? face[i]! : 0,
		y = head ? face[i + 1]! : 0,
		z = head ? face[i + 2]! : 0;
	const sign = side < 0 ? -1 : 1;
	const lateral = sign * Math.sin(theta);
	const centred = head ? smooth(-1.9, -0.6, z) : 0;
	// Perturb the edge *along* the short strokes, then shade those same
	// strokes. The silhouette of a stripe follows the local direction.
	const tuft = head
		? noise2(x * 42 + y * 21, y * 9 - x * 8, seed + 41) - 0.5
		: grain;
	const warp = grain * 0.063 + tuft * 0.047;
	const across = theta + warp;
	const neck = part < 2 ? smooth(1.34, 2.68, across) : 0;
	const faceWeight = head ? smooth(0.821, 0.898, s + warp * 0.16) : 0;
	const pale =
		neck + (smooth(-0.24, -1.04, y + warp) * centred - neck) * faceWeight;
	const orbit = head
		? Math.hypot(x - 1, (y - 0.13 * (x - 1)) * 1.22, z * 0.28)
		: 4;
	const stripes =
		m === "mackerel" || m === "classic" || m === "rosette" || m === "ticked";
	let c = mixRgb(base, sub, pale * (m === "plain" ? 0.35 : 0.88));
	if (stripes) {
		let dark = 0;
		if (head) {
			const furrow = (noise2(2 * y, sign, seed + 13) - 0.5) * 0.11;
			const q = x + 0.046 * Math.sin(5 * y) + warp + furrow;
			const width = 1 + 0.3 * cat.browStripes;
			const centre =
				0.06 + 0.251 * smooth(0.48, 1.26, y) + 0.045 * Math.sin(6 * y);
			const crown = Math.max(
				line(q - centre, 0.086 * width) * smooth(0.44, 0.61, y),
				line(q - 0.29 - 0.17 * y + 0.07 * Math.sin(4 * y), 0.162 * width) *
					smooth(0.25, 0.82, y),
				line(q - 0.5 - 0.41 * y + 0.062 * Math.cos(7 * y), 0.174 * width) *
					smooth(0.41, 0.93, y),
				line(q - 0.992 - 0.39 * y, 0.114 * width) * smooth(0.45, 0.8, y),
			);
			const sweep = (0.22 + 0.25 * cat.cheekStripes) * (x - 1);
			const trail =
				y - sweep + warp + 0.044 * Math.sin(6 * x + 3 * y) + 0.45 * furrow;
			const temple = smooth(1.26, 1.51, x) * smooth(-2.34, -1.35, z);
			const cheekWidth = 0.084 + 0.099 * smooth(1.31, 2, x);
			const outer = Math.max(
				line(trail + z * 0.082, 0.136),
				0.6 * line(trail - 0.265 + 0.13 * z, 0.086),
			);
			const cheekY =
				trail - 0.245 * (side > 0 ? cat.leftStripe : cat.rightStripe);
			const bars = Math.max(
				line(
					cheekY + 0.52 - 0.21 * z + 0.183 * Math.sin(2.3 * x - 0.21),
					cheekWidth,
				),
				line(
					cheekY + 0.89 - 0.12 * z + 0.09 * Math.cos(5 * x),
					cheekWidth * 0.9,
				),
			);
			const brow = y - 0.12 * (x - 1) + warp;
			const streak =
				line(brow - 0.5 + 0.57 * (x - 1.05) ** 2, 0.106) *
				smooth(0.34, 0.72, x) *
				smooth(1.72, 1.27, x);
			const tear =
				line(x - 0.498 + 0.24 * y + warp, 0.083) *
				smooth(0.02, -0.17, y) *
				smooth(-0.68, -0.32, y);
			dark = Math.max(
				crown * smooth(-2.51, -0.45, z),
				temple * Math.max(outer, bars),
				tear * 0.81,
				0.46 * streak,
			);
			const rim = Math.hypot(x - 1, brow * 1.24);
			c = mixRgb(c, white, 0.95 * line(rim - 0.54, 0.166) * centred);
			c = mixRgb(c, ink, 0.28 * smooth(0.613, 0.42, orbit));
		} else if (tail) {
			dark = Math.max(
				smooth(
					0.21,
					0.62,
					Math.cos(t * 39 + 0.62 * Math.sin(t * 18) + grain * 0.69),
				),
				smooth(0.86, 0.92, t),
			);
		} else if (leg) {
			dark =
				smooth(
					0.04,
					0.54,
					Math.cos(
						t * 31 +
							theta * 0.49 +
							grain +
							0.63 * Math.sin(theta * 2.4 + 12 * t) +
							0.8 * Math.cos(15 * t),
					),
				) * smooth(0.88, 0.59, t);
		} else if (!ear) {
			const spine = smooth(0.32, 0.1, across);
			const waves = Math.sin(
				s * 95 +
					1.04 * Math.cos(theta * 2.8) +
					grain * 0.51 +
					1.37 * Math.sin(14 * s + theta * 1.78) +
					0.31 * Math.cos(8 * theta + 20 * s),
			);
			dark = smooth(0.24, 0.65, waves);
			if (m === "classic" && s < 0.64) {
				const u =
					(s - 0.363 - 0.068 * cat.whorl) * 5.24 +
					0.19 * Math.sin(3.27 * theta) +
					warp;
				const v = (theta - 1.23) * 1.16 + 0.27 * Math.sin(s * 14) + warp;
				const r = Math.hypot(u, v);
				const angle = Math.atan2(v, u);
				const whorl =
					r +
					0.11 * Math.sin(2 * angle + r * 4.5) +
					0.07 * Math.sin(3 * angle + v * 1.76);
				const shoulder = line(
					s -
						0.555 -
						0.046 * Math.cos(4 * theta) -
						0.09 * Math.sin(1.42 * theta),
					0.055,
				);
				dark = Math.max(
					smooth(0.45, 0.24, whorl),
					line(whorl - 0.81, 0.26),
					line(whorl - 1.32, 0.18),
					shoulder,
					0.88 * line(theta - 0.44 + 0.084 * Math.cos(27 * s) + warp, 0.16),
				);
			} else if (m === "rosette" && s < 0.64) {
				const d = rosettes(
					s * 14 + 0.19 * Math.sin(5 * theta),
					theta * 3.4,
					seed + sign,
				);
				dark = Math.max(
					line(d + warp - 0.265, 0.118),
					smooth(0.3, 0.15, d) * 0.35,
				);
			}
			dark =
				Math.max(spine, dark * smooth(2.55, 1.79, across)) *
				smooth(0.822, 0.777, s);
		}
		if (m === "ticked" && !head)
			dark = 0.21 * smooth(2.2, 0.23, theta) + 0.28 * grain;
		if (ear) dark *= smooth(0.252, 0.015, t);
		c = mixRgb(c, ink, dark * 0.96);
	} else if (m === "point") {
		const mask = head
			? smooth(2.27, 1.08, Math.hypot(x, 1.18 * (y + 0.27), z * 0.46) + warp)
			: 0;
		const tip = ear
			? 0.95 * smooth(0, 0.34, t)
			: tail
				? 0.92
				: leg
					? smooth(0.24, 0.86, t)
					: 0;
		c = mixRgb(c, ink, Math.max(mask, tip, 0.11 * smooth(1.38, 0.32, theta)));
	} else if (m === "calico" || m === "tortie") {
		const scale = m === "calico" ? 1 : 2.65;
		const u = head ? x * sign * 0.84 : leg || tail ? t * 3.5 : s * 9;
		const v = head
			? y * 0.73
			: leg || tail
				? theta * 0.7 + part
				: 2.4 * lateral;
		const patch = noise2(u * scale, v * scale, seed + 57) + warp;
		const paper = noise2(u * 0.73, v * 0.82, seed + 19) + warp;
		const orange = mixRgb(ginger, sub, 0.25);
		c = mixRgb(orange, mixRgb(ink, charcoal, 0.63), smooth(0.428, 0.5, patch));
		if (m === "calico" && !ear)
			c = mixRgb(c, white, Math.max(smooth(0.52, 0.39, paper), pale * 0.87));
	} else if (m === "tuxedo") c = mixRgb(ink, charcoal, 0.55);

	const { blaze, bib } = cat;
	if (blaze > 0 && head) {
		const triangle = (blaze * 1.33 - 0.48 - y) * 0.83 + 0.08 + warp;
		c = mixRgb(
			c,
			white,
			centred *
				smooth(
					triangle + 0.055,
					triangle - 0.025,
					Math.abs(sign * x - 0.49 * cat.blazeOffset),
				),
		);
	} else if (bib > 0 && !head && part < 2) {
		c = mixRgb(
			c,
			white,
			smooth(2.62 - bib, 2.78 - bib, across) * smooth(0.28, 0.76, s),
		);
	}
	if (tail && cat.tailTip > 0) {
		const start = 1 - 0.52 * cat.tailTip;
		c = mixRgb(c, white, smooth(start - 0.018, start + 0.018, t + warp));
	}
	if (leg) {
		const delta =
			part === 4
				? cat.frontLeft
				: part === 5
					? cat.frontRight
					: part === 6
						? cat.hindLeft
						: cat.hindRight;
		const socks = Math.min(1, cat.socks + delta);
		if (socks > 0) {
			const ankle = 1 - 0.78 * socks + 0.08 * (noise2(part, 0, seed) - 0.5);
			c = mixRgb(
				c,
				white,
				smooth(ankle - 0.028, ankle + 0.024, t + 0.6 * warp),
			);
		}
	}

	// The jaw casts a broad shadow onto the ruff. Fade on both sides
	// of the head/neck boundary to avoid a band around the throat.
	if (part < 2) {
		const throat =
			smooth(0.776, 0.857, s) *
			smooth(0.934, 0.86, s) *
			smooth(1.47, 2.6, theta);
		c = mixRgb(c, charcoal, 0.35 * throat);
	}
	if (head) {
		const cheek = Math.hypot((x - 0.51) * 1.61, (y + 1.043) * 2.24);
		const underBrow = Math.hypot(x - 1, (y - 0.16 * (x - 1)) * 1.23);
		const eyeShadow = line(underBrow - 0.43, 0.138) * smooth(-0.39, 0.38, y);
		const bridge =
			line(x - 0.37 + 0.08 * Math.sin(4 * y) + warp, 0.21) *
			smooth(0.72, 0.06, y) *
			smooth(-1, -0.56, y);
		const chin =
			line(y + 1.48 - 0.052 * Math.cos(6 * x), 0.166) * smooth(1.04, 0.31, x);
		c = mixRgb(
			c,
			charcoal,
			(0.63 * eyeShadow + 0.18 * bridge + 0.12 * chin) * centred,
		);
		c = mixRgb(
			c,
			white,
			0.21 * centred * line(x, 0.24) * smooth(-0.83, 0.03, y),
		);
		// Let the two light pads fall into shadow at the lower lip.
		// A single pale band across both sides flattens the muzzle.
		const muzzle = centred * smooth(1, 0.33, cheek);
		c = mixRgb(c, white, muzzle * (stripes ? 0.89 : 0.15));
		const noseShadow = Math.hypot(x, 1.44 * (y + 0.8));
		c = mixRgb(c, charcoal, centred * 0.41 * smooth(0.37, 0.21, noseShadow));
		const groove =
			line(x, 0.095) *
			smooth(-0.81, -1.16, y) *
			smooth(-1.4, -1.19, y) *
			centred;
		c = mixRgb(
			c,
			charcoal,
			0.34 * groove +
				0.23 *
					line(y + 1.246 - 0.072 * Math.cos(5 * x), 0.119) *
					centred *
					smooth(0.93, 0.37, x) +
				0.18 * line(cheek - 0.83, 0.32) * centred * smooth(-0.67, -1.39, y),
		);
		if (muzzle > 0) {
			let nearest = 1;
			for (const [u, v] of follicles)
				nearest = Math.min(nearest, (u - x) ** 2 + (v - y) ** 2);
			c = mixRgb(c, charcoal, smooth(0.0024, 0.00006, nearest) * muzzle * 0.61);
		}
	}
	if (leg) {
		// Soft transition between the shank, toes and planted pads.
		const cuff = smooth(0.63, 0.914, t);
		const toes =
			line(theta - 0.63 + 0.08 * Math.sin(t * 17), 0.068) + line(theta, 0.047);
		c = mixRgb(c, sub, cuff * 0.29);
		c = mixRgb(
			c,
			charcoal,
			0.41 * smooth(0.881, 0.991, t) + 0.49 * toes * smooth(0.77, 0.909, t),
		);
	} else if (!ear && !tail && part < 2) {
		const belly = smooth(2.04, 3.05, theta) * smooth(0.809, 0.701, s);
		c = mixRgb(c, charcoal, 0.17 * belly);
	}
	const flow = head
		? x * 19 + y * 13
		: leg || ear || tail
			? theta * 17
			: theta * 38 + s * 27;
	const along = head ? (y - x) * 5 : leg || ear || tail ? t * 15 : s * 72;
	const nap = noise2(flow, along, seed + 3) - 0.5 + 0.45 * tuft;
	return mixRgb(
		c,
		nap < 0 ? charcoal : white,
		Math.abs(nap) * (m === "ticked" ? 0.37 : 0.153),
	);
}
