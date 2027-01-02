/** The flattened crown of a soft cap and the two cuts worn round the ears. */
import type { Puff } from "../hair-curls";
import type { Cut } from "../hair-cuts";
import type { Shape } from "../hat-shapes";

export const renaissanceHats = {
	berretta: {
		label: "ルネサンスの平帽（ベレッタ）",
		weave: "felt",
		sits: [60, 74, 92],
		crown: [
			[0.009, 1.02],
			[0.014, 1.14],
			[0.023, 1.32],
			[0.039, 1.36],
			[0.06, 1.19],
			[0.076, 0.86],
			[0.087, 0.48],
			[0.09, 0],
		],
		pleats: 8,
		lean: 0.015,
		tilt: 0.19,
		corners: [0.048, 0.006],
	},
} satisfies Record<string, Shape>;

export const renaissanceCuts = {
	/** Smooth under the cap, with the ends turning back in just above the collar. */
	pageboy: {
		lift: [14, 11, 18, 24],
		parted: true,
		past: [-3, 0, 0],
		hem: ["neck", "neck"],
		frame: [62, 80],
		flare: 19,
		under: 20,
		tuft: [14, 6],
		wave: [5, 112],
		sheet: "long",
		peak: true,
	},
} satisfies Record<string, Cut>;

export const renaissancePuffs = {
	/** An open brow, with fuller curls wrapped round the ears and nape. */
	florentineCurls: {
		lift: [17, 12, 29, 29],
		past: [0, 22, 36],
		bump: [18, 11],
		curls: [105, 19],
		swept: true,
		round: 24,
	},
} satisfies Record<string, Puff>;
