/** Wide land, hundreds of metres across, as castles and walls are built on: heights that a kind, a seed and a place alone decide, as far out as one likes. */
import { mix, smooth } from "../vector";
import { randomOf } from "../random";
import { fbm2 } from "../value-noise";

export const wideKinds = [
	"flat",
	"hill",
	"spur",
	"crag",
	"lake",
	"ridge",
] as const;
export type WideKind = (typeof wideKinds)[number];

export type Ground = {
	height(x: number, z: number): number;
	/** How high the water stands, if there is any. */
	water: number;
	/** How high the hills go that shut the view. */
	far: number;
};
const DRY = -99;
/** Hills as they shut the view, from some way off on. */
const beyond = (x: number, z: number, seed: number, high: number) => {
	const d = Math.hypot(x, z);
	const n = fbm2(x / 310 + 80, z / 310 + 80, seed + 31);
	return (
		high * smooth(330, 980, d) * (0.3 + 1.5 * Math.max(0, n - 0.24)) +
		5 * smooth(230, 420, d) * (n - 0.3)
	);
};

export function landOf(land: WideKind, relief: number, seed: number): Ground {
	const r = randomOf(seed, 11, wideKinds.indexOf(land));
	const turn = (r() - 0.5) * 1.1;
	const big = (0.88 + r() * 0.3) * relief;
	const long = 0.85 + r() * 0.4;
	const bend = (r() - 0.5) * 60;
	const [c, s] = [Math.cos(turn), Math.sin(turn)];
	const broad = (x: number, z: number) =>
		fbm2(x / 70 + 40, z / 70 + 40, seed) - 0.5;
	const fine = (x: number, z: number) =>
		fbm2(x / 24 + 9, z / 24 + 9, seed + 5) - 0.5;
	const far = { flat: 34, hill: 70, spur: 62, crag: 90, lake: 190, ridge: 290 }[
		land
	];
	const over = (x: number, z: number) => beyond(x, z, seed, far);
	switch (land) {
		case "flat":
			return {
				water: DRY,
				far,
				// (Nowhere as low as the water in the ditch would stand.)
				height: (x, z) =>
					Math.max(-1.2, broad(x, z) * 1.7 + fine(x, z) * 0.5 + over(x, z)),
			};
		case "hill": {
			// Now and then a second, lower top beside the first.
			const [bx, bz] = [(r() - 0.5) * 230, -90 - r() * 60];
			const second = r() < 0.6 ? 0.45 + r() * 0.3 : 0;
			return {
				water: DRY,
				far,
				height(x0, z0) {
					const [x, z] = [x0 * c - z0 * s, x0 * s + z0 * c];
					const [n, m] = [broad(x0, z0), fine(x0, z0)];
					const top = (px: number, pz: number, wide: number) =>
						Math.exp(
							-(((Math.hypot(px / long, pz) * (1 + n * 0.5)) / wide) ** 2.4),
						);
					return (
						40 *
							big *
							Math.max(top(x, z, 92), second * top(x - bx, z - bz, 105)) +
						n * 6 +
						m * 2 +
						over(x0, z0)
					);
				},
			};
		}
		case "spur":
			// A tongue of high ground, joined to the plateau behind it, in the bend of a river.
			return {
				water: -0.4,
				far,
				height(x0, z0) {
					const [x, z] = [x0 * c - z0 * s, x0 * s + z0 * c];
					const [n, m] = [broad(x0, z0), fine(x0, z0)];
					const wide = mix(27, 66, smooth(60, -150, z)) * (0.9 + big * 0.12);
					const side = Math.abs(x - bend * smooth(-120, 90, z)) + n * 24 - wide;
					const tip = z + n * 26 - 78;
					const off = Math.hypot(Math.max(0, side), Math.max(0, tip));
					const high = 46 * big * (1 - smooth(0, 44, off));
					const river = smooth(19, 9, Math.abs(off - 76 + n * 26));
					const beyond_ = 26 * big * smooth(112, 250, off);
					return (
						Math.max(high, beyond_) +
						mix(2.6, -3.4, river) * (1 - smooth(6, 26, high)) +
						n * 5 * smooth(0.6, 0, river) +
						m * 2.4 * smooth(0.6, 0, river) +
						over(x0, z0)
					);
				},
			};
		case "crag": {
			const wave = r() * 6.28;
			return {
				water: -0.6,
				far,
				height(x0, z0) {
					const [n, m] = [broad(x0, z0), fine(x0, z0)];
					const a = Math.atan2(z0, x0);
					const edge =
						60 *
							(0.9 + big * 0.12) *
							(1 +
								0.26 * Math.sin(a * 2 + wave) +
								0.13 * Math.sin(a * 3 + wave * 1.7)) +
						n * 28;
					// One side of it can be climbed: that towards the visitor.
					const way = smooth(
						0.8,
						0.2,
						Math.abs(Math.atan2(x0 + 0.25 * bend, z0)),
					);
					const d = Math.hypot(x0, z0);
					const rock = 50 * big * smooth(edge + mix(15, 122, way), edge - 3, d);
					const line = -(
						128 +
						17 * Math.sin(x0 / 71 + wave) +
						9 * Math.sin(x0 / 33)
					);
					const river = smooth(17, 8, Math.abs(z0 - line));
					return (
						// (The rock stands on that ground, and leaves the bed of the river as deep as it is.)
						mix(3.2, -3.2, river) +
						Math.max(0, rock - 3.2) +
						(n * 5 + m * (rock > 6 ? 4.4 : 1.6)) *
							(1 - river * (rock > 4 ? 0 : 1)) +
						over(x0, z0)
					);
				},
			};
		}
		case "lake":
			return {
				water: 0,
				far,
				height(x0, z0) {
					const [x, z] = [x0 * c - z0 * s, x0 * s + z0 * c];
					const [n, m] = [broad(x0, z0), fine(x0, z0)];
					const isle = smooth(79, 58, Math.hypot(x / (1.2 * long), z) + n * 34);
					const shore = smooth(104, 124, z0 + n * 34 + 0.0009 * x0 * x0);
					// The other shores lie far off.
					const round = smooth(430, 640, Math.hypot(x0 * 0.62, z0) + n * 90);
					return (
						Math.max(
							(4.6 + 2.6 * (relief - 1)) * isle,
							4.6 * shore,
							6 * round,
						) -
						2.6 +
						m * 1.1 * Math.max(isle, shore, round) +
						over(x0, z0) * Math.max(round, shore * 0.35)
					);
				},
			};
		case "ridge":
			return {
				water: DRY,
				far,
				height(x0, z0) {
					const [n, m] = [broad(x0, z0), fine(x0, z0)];
					const [x, z] = [x0 * c - z0 * s, x0 * s + z0 * c];
					const crest = Math.abs(z - bend * Math.sin(x / 90)) + n * 26;
					const along = mix(0.68, 1, smooth(170, 20, Math.abs(x + 10)));
					// (It runs on both ways, and rises again into the mountains.)
					const high = 88 * big * smooth(108, 9, crest) * along;
					return high + n * 9 + m * 5 + over(x0, z0);
				},
			};
	}
}
