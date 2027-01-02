import type { SettledAnimal } from "./asked";
import { mixRgb as mix, smooth, noise2 } from "./paint-math";
import { speciesOf } from "./species";
type Colour = [number, number, number];
const band = (x: number, w: number) => smooth(w, w * 0.34, Math.abs(x));

// Body stations run from rump to nose. Coordinates on the face are in
// half eye spacings, so the mask and eyeliner follow the skull dials.
export function woodlandPaint(
	s: SettledAnimal,
	base: Colour,
	sub: Colour,
	acc: Colour,
) {
	const species = s.mixWith && s.mixAmount >= 0.5 ? s.mixWith : s.species;
	const profile = speciesOf(species);
	if (!profile.base || s.coat.pattern !== profile.pattern) return;
	const fox = species === "fox",
		tanuki = species === "tanuki",
		boar = species === "boar",
		rabbit = species === "rabbit",
		mouse = species === "mouse",
		squirrel = species === "squirrel";
	const ink: Colour = [33, 26, 24],
		cream = mix(sub, [250, 237, 210], 0.185),
		pink: Colour = [196, 137, 123];
	const dark = mix(acc, ink, 0.38);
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
	): Colour => {
		// The entire back of the ear has the same anatomical angle. Vary
		// flecks across its width as well as along it to avoid horizontal bands.
		if (p === 2)
			grain = noise2(43 * x + 12 * z, 21 * y + 7 * z, s.seed + 82) - 0.5;
		const fuzz = grain * 0.141;
		const bib = smooth(0.572, 0.828, u) * smooth(0.91, 0.833, u);
		const belly =
			smooth(0.016, 0.223, u) *
			smooth(1.937 - 0.303 * bib, 2.523 - 0.518 * bib, a + fuzz * 1.72);
		// The armholes on the texture atlas cut across the chest. Use the
		// same spatial mask and falloff on the breastbone and the upper arms.
		const width = fox
			? 0.208
			: tanuki
				? 0.358
				: boar
					? 0.33
					: rabbit
						? 0.364
						: mouse
							? 0.437
							: 0.297;
		const chestZ = rabbit ? 0.791 : mouse ? 1.174 : boar ? 0.935 : 0.885;
		const chestWeight =
			smooth(0.412, 0.839, z / chestZ) * smooth(1.274, 1.078, z / chestZ);
		const underside = smooth(
			0.791,
			0.456,
			y + (fox ? -0.081 : mouse ? 0.147 : 0.047),
		);
		const breast = smooth(0.98, 0.516, x / width + fuzz) * underside;
		const patch = tanuki ? 0.022 : boar ? 0.219 : 0.977;
		const shade = band(a, 0.67) * smooth(0.86, 0.705, u);
		let c = mix(base, acc, shade * (tanuki ? 0.59 : boar ? 0.51 : 0.237));
		if (p === 3) {
			if (fox) {
				c = mix(
					base,
					acc,
					0.552 * band(t - 0.113 + fuzz * 0.23, 0.146) * smooth(1.7, 0.3, a),
				);
				c = mix(
					c,
					cream,
					smooth(0.714, 0.847, t + fuzz * 0.485 + 0.047 * Math.cos(4 * a)),
				);
			} else if (tanuki)
				c = mix(
					base,
					dark,
					0.216 + 0.743 * smooth(0.618, 0.931, t + fuzz * 0.683),
				);
			else if (rabbit) c = mix(base, cream, smooth(0.47, 1.736, a + fuzz));
			else if (mouse)
				c = mix(
					mix(base, pink, 0.69 * smooth(0.028, 0.183, t)),
					dark,
					0.123 * band(Math.sin(t * 240), 0.47) + 0.215 * smooth(2.5, 0, a),
				);
			else if (squirrel)
				c = mix(
					mix(acc, base, 0.408 + 0.421 * t),
					cream,
					0.252 * band(a - 1.61 + fuzz, 0.728) + 0.351 * smooth(0.705, 1, t),
				);
			else c = mix(base, dark, 0.677 * t);
		} else if (p >= 4) {
			const sock = smooth(
				fox ? 0.288 : 0.183,
				fox ? 0.567 : 0.432,
				t + fuzz * 0.835,
			);
			c = mix(base, cream, 0.418 * smooth(2.21, 0.716, a + fuzz));
			if (fox || tanuki || boar)
				c = mix(base, dark, sock * (boar ? 0.699 : 0.922));
			else if (mouse) c = mix(c, pink, smooth(0.482, 0.873, t + fuzz));
			else if (squirrel) c = mix(base, acc, 0.541 * smooth(0.651, 0.839, t));
			else c = mix(c, cream, smooth(0.516, 0.92, t + fuzz));
			if (p < 6) {
				const root = smooth(0.391, 0.033, t);
				c = mix(c, mix(base, cream, breast * patch), root);
				if (tanuki) c = mix(c, dark, 0.526 * root * smooth(0.977, 0.348, y));
			}
			// Darken the inside of the thighs where the body shades the coat.
			c = mix(
				c,
				ink,
				0.172 *
					smooth(0.817, 0.402, x / width) *
					smooth(0.07, 0.271, t) *
					smooth(0.817, 0.408, t),
			);
			// Three short toe grooves, or the split between the two hooves.
			const toes = boar
				? band(a - Math.PI, 0.257)
				: Math.max(band(a - Math.PI, 0.107), band(a - 2.472, 0.081));
			c = mix(c, ink, (boar ? 0.82 : 0.49) * smooth(0.847, 0.936, t) * toes);
		} else if (p === 2) {
			c = mix(
				base,
				dark,
				(fox ? 0.884 : tanuki ? 0.861 : rabbit ? 0.643 : 0.491) *
					smooth(fox ? 0.04 : 0.593, 0.93, t + fuzz),
			);
			if (mouse) c = mix(base, pink, 0.477);
		} else {
			c = mix(
				c,
				cream,
				patch * (p === 0 ? belly + (breast - belly) * chestWeight : belly),
			);
			if (boar) {
				const stripe = Math.sin(
					17 * a + 1.091 * Math.sin(u * 14 + side) + fuzz * 6,
				);
				const piglet = smooth(0.826, 0.161, s.age);
				c = mix(c, [158, 96, 59], 0.635 * piglet);
				c = mix(
					c,
					cream,
					0.861 *
						piglet *
						smooth(0.187, 0.847, stripe) *
						smooth(0.03, 0.105, u) *
						smooth(0.706, 0.535, u) *
						smooth(2.064, 1.394, a),
				);
			}
			if (tanuki) {
				// Mottled dark bib continues behind the forelegs.
				const bib =
					smooth(0.842, 0.692, u) *
					smooth(0.364, 0.655, u) *
					smooth(0.591, 1.954, a + fuzz);
				const mantle =
					band(u - 0.593 - 0.038 * Math.cos(3 * a) + fuzz * 0.49, 0.204) *
					smooth(0.221, 1.013, a);
				c = mix(c, dark, Math.max(0.916 * bib, 0.382 * mantle));
			}
			if (u > 0.811) {
				const j = y + fuzz * 0.742;
				const orbit = Math.hypot((x - 1) * 0.766, 1.239 * j, z * 0.913);

				const brow =
					band(j - 0.323 + 0.164 * z, 0.211) *
					band(z, 0.745) *
					smooth(0.479, 0.829, x);
				const cheek =
					smooth(0.312, 0.944, x) * smooth(0.225, -0.373, j + 0.236 * z);
				let face = base;
				if (fox) {
					const white = Math.max(
						smooth(-1.449, -1.813, j),
						cheek,
						smooth(0.323, 0.864, x + fuzz) * smooth(-0.11, -0.613, j),
					);
					face = mix(base, cream, 0.988 * white);
					face = mix(face, cream, 0.566 * brow);
					face = mix(
						face,
						dark,
						0.36 * band(x - 0.502 + 0.167 * j, 0.174) * band(j + 0.572, 0.696),
					);
					face = mix(
						face,
						acc,
						0.618 * smooth(1.219, 1.747, z) * smooth(-1.76, -1.207, j),
					);
					face = mix(
						face,
						acc,
						0.436 *
							band(x - 0.624 + 0.116 * j, 0.331) *
							smooth(0.35, 0.86, z) *
							smooth(-1.419, -0.761, j),
					);
					const tear =
						band(j + 0.371 * z + 0.039, 0.126) *
						band(z - 0.131, 0.566) *
						smooth(0.372, 0.747, x);
					face = mix(face, ink, 0.915 * tear);
				} else if (tanuki) {
					// Carry the dark patch down the jaw and let the pale guard hairs
					// frame it on the outside. The bridge stays light between the eyes.
					const mask = Math.hypot(
						(j + 0.723 - 0.077 * z) / 1.253,
						(z + 0.256) / 1.254,
					);
					const ruff = smooth(-0.125, -1.63, z) * smooth(0.628, 1.949, x);
					const pads =
						smooth(0.414, 1.404, z) *
						smooth(-0.017, -0.726, j) *
						smooth(-2.266, -1.694, j);
					const bridge =
						smooth(0.806, 0.143, x + fuzz) * smooth(1.631, 0.278, j);
					face = mix(
						base,
						cream,
						Math.max(
							0.612 * ruff,
							0.694 * bridge,
							0.982 * pads,
							0.91 * brow,
							0.493 *
								band(j - 0.394 + 0.275 * z, 0.54) *
								smooth(0.411, 1.055, x),
						),
					);
					face = mix(
						face,
						dark,
						Math.max(
							0.976 *
								smooth(1.236, 0.487, mask) *
								smooth(0.205, 0.841, x + fuzz) *
								smooth(1.387, 0.406, z),
							0.701 * smooth(-1.386, -2.094, j) * smooth(-1.585, -0.008, z),
							0.796 * smooth(0.656, 0.309, orbit),
						),
					);
					face = mix(
						face,
						ink,
						0.137 *
							band(j + 0.482, 0.786) *
							band(z + 0.281, 1.157) *
							smooth(0.311, 0.887, x),
					);
				} else if (boar) {
					face = mix(base, acc, 0.376 * band(x, 0.471));
					face = mix(face, sub, 0.43 * brow + 0.35 * cheek);
					face = mix(face, dark, 0.498 * smooth(0.731, 1.54, z));
					face = mix(
						face,
						cream,
						0.339 * band(j + 0.52 + 0.426 * z, 0.211) * band(z - 0.21, 0.782),
					);
				} else {
					face = mix(
						base,
						cream,
						Math.max(
							smooth(-0.903, -1.51, j + 0.11 * z),
							(squirrel ? 0.222 : mouse ? 0.444 : 0.35) * cheek,
							(rabbit ? 0.616 : 0.738) *
								smooth(0.751, 1.218, z) *
								smooth(-0.292, -0.816, j),
						),
					);
					face = mix(
						face,
						acc,
						0.271 * band(x - 0.669 - 0.239 * j, 0.203) * band(z - 0.436, 0.495),
					);
					face = mix(
						face,
						cream,
						Math.max(
							0.374 * brow,
							(mouse ? 0.227 : 0.684) * smooth(0.612, 0.394, orbit),
						),
					);
					if (rabbit)
						face = mix(
							face,
							cream,
							Math.max(
								0.158 * band(x + fuzz, 0.219 + 0.104 * Math.sin(4 * j)),
								0.56 *
									band(j + 0.326 + 0.234 * z, 0.194) *
									band(z + 0.126, 0.621),
								0.437 * band(j + 1.395, 0.197),
							),
						);
					if (squirrel)
						face = mix(
							face,
							acc,
							0.374 *
								band(j + 0.269 * z + 0.238, 0.121) *
								band(z - 0.124, 0.464),
						);
				}
				face = mix(
					face,
					ink,
					0.916 *
						smooth(
							fox ? 0.39 : mouse ? 0.366 : rabbit ? 0.307 : 0.392,
							0.224,
							orbit,
						),
				);
				c = mix(c, face, smooth(0.812, 0.871, u));
			}
		}
		const fleck =
			p === 2
				? noise2(57 * x, 13 * y - 5 * x, s.seed + 51) - 0.5
				: noise2(u * 132 + 4 * side + 27 * t, a * 85 - 109 * u, s.seed + 53) -
					0.5;
		const salt =
			grain * (tanuki || boar || rabbit ? 0.476 : fox ? 0.159 : 0.211) +
			fleck * (boar || tanuki || rabbit ? 0.345 : fox ? 0.097 : 0.129);
		if ((tanuki || rabbit) && p !== 2) {
			const agouti =
				noise2(33 * u + 14 * t + 3 * side, 32 * a - 16 * u, s.seed + 73) - 0.5;
			const tick = agouti * (tanuki ? 0.588 : 0.418) + salt * 1.214;
			const length =
				p === 1
					? smooth(0.989, 0.824, u)
					: p >= 4
						? smooth(0.57, 0.019, t) * 0.46
						: 1;
			return mix(
				c,
				tick > 0 ? cream : ink,
				Math.min(0.77, Math.abs(tick) * (0.436 + 0.576 * length)),
			);
		}
		return mix(c, salt > 0 ? cream : ink, Math.abs(salt));
	};
}
