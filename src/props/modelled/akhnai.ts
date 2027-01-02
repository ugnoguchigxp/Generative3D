/** The things shown in the argument over the oven. Their meshes are in scripts/stage-props/akhnai.py. */
import type { Model } from "./plans";
import type { Played } from "./playing";

const moves = { can: ["comeOpen"] } as const;
const hidden: Played = { keys: [{ at: 0, seen: false }] };
// Set the breaker off the bow. The prayer can be any length before the cut to the falling wave.
const crest = { spin: 85, to: [3.32, 0, -0.8], size: [1.8, 1, 1] } as const;
const spray: Played = {
	with: "swell",
	keys: [{ at: 0 }],
	breathes: { every: 1.34, by: 0.065 },
	sways: { every: 1.83, by: 2.5 },
};

export const akhnai = {
	breaker: {
		...moves,
		version: 1,
		label: "小舟に迫る高波",
		means: "A breaking wave beyond the forward thwart, facing the stern",
		size: [16.247, 3.889, 5.402],
		looksBack: true,
		aloft: true,
		of: {
			name: "does",
			means: "Whether the swell rises or breaks and subsides",
			of: ["rises", "subsides"],
			usual: "rises",
		},
		files: { rises: "breaker", subsides: "breaker" },
		plays: {
			rises: {
				swell: {
					about: [0, 0, 0],
					keys: [
						{ at: 0, spin: 85, to: [7.8, 0, -1.2], size: [1.8, 0.001, 1] },
						{ at: 1.1, to: [5.2, 0, -1], size: [1.8, 0.43, 1], way: "in" },
						{ at: 2.95, ...crest, way: "out" },
					],
					breathes: { every: 3.6, by: 0.042 },
				},
				spray,
			},
			subsides: {
				swell: {
					about: [0, 0, 0],
					keys: [
						{ at: 0, ...crest },
						{ at: 0.87, to: [3.05, 0, -0.74], size: [1.8, 0.42, 1], way: "in" },
						{ at: 2.1, size: [1.8, 0.001, 1], way: "out" },
					],
				},
				spray: {
					with: "swell",
					keys: [
						{ at: 0 },
						{ at: 1, to: [0, -1.4, 1.2], way: "in" },
						{ at: 1.2, seen: false },
					],
				},
			},
		},
	},
	ringoven: {
		version: 1,
		can: [],
		label: "砂をはさんだ土のかまど",
		means:
			"An upright clay oven assembled from rings with pale sand between them",
		size: [0.92, 0.872, 0.92],
	},
	ovenloaves: {
		...moves,
		version: 2,
		label: "かまどで作った平焼きパン",
		means: "Three flat loaves on a clay dish, whole or consumed by a low fire",
		size: [0.6, 0.5, 0.6],
		of: {
			name: "does",
			means: "Whether the loaves are being looked at or burned",
			of: ["on-the-dish", "in-the-fire"],
			usual: "on-the-dish",
		},
		files: { "on-the-dish": "ovenloaves", "in-the-fire": "ovenloaves" },
		plays: {
			"on-the-dish": { fuel: hidden, flames: hidden, ash: hidden },
			"in-the-fire": {
				dish: hidden,
				// (They lie on the wood from the first: nothing holds them up before it begins.)
				loaves: {
					keys: [
						{ at: 0, to: [0, 0.045, 0] },
						{ at: 3.4 },
						{ at: 5.2, size: [0.74, 0.33, 0.74], way: "in" },
						{ at: 5.3, seen: false },
					],
				},
				flames: {
					about: [0, 0.09, 0],
					keys: [
						{ at: 0, seen: false, size: [1, 0.36, 1] },
						{ at: 0.58, seen: true },
						{ at: 1.75, size: [1, 1.35, 1], way: "out" },
						{ at: 4.9, size: [1, 0.39, 1], way: "soft" },
						{ at: 7.4, size: [1, 0.21, 1], way: "out" },
					],
					breathes: { every: 0.61, by: 0.18 },
					sways: { every: 0.84, by: 6 },
				},
				ash: {
					keys: [
						{ at: 0, seen: false },
						{ at: 4.6, seen: true },
					],
				},
			},
		},
	},
	studywall: {
		...moves,
		version: 2,
		label: "学びの家の石壁",
		means: "A stone wall that leans inward, shudders, and holds at an angle",
		full: true,
		size: [1.9, 2.1, 0.289],
		looksBack: true,
		plays: {
			"": {
				masonry: {
					about: [0, 0, 0.08],
					keys: [
						{ at: 0 },
						{ at: 0.3, tip: 1.5 },
						{ at: 1.62, tip: 24, way: "in" },
						{ at: 2.24, tip: 21, way: "out" },
						{ at: 2.76, tip: 22, way: "soft" },
					],
				},
			},
		},
	},
	carobtree: {
		...moves,
		version: 1,
		label: "いなご豆の木",
		means:
			"An evergreen by a river that tears loose with its roots and flies out of the frame",
		size: [3.547, 4.065, 3.293],
		aloft: true,
		plays: {
			"": {
				tree: {
					about: [0, 0.4, 0],
					keys: [
						{ at: 0, to: [0, -0.24, 0] },
						{ at: 0.39, to: [-0.07, -0.19, 0], turn: -3 },
						{ at: 0.99, to: [0.12, 0.83, 0], turn: 8, way: "in" },
						{ at: 1.59, to: [1.83, 2.07, 0.44], turn: 29 },
						{ at: 2.67, to: [9.5, 3.34, 1.05], turn: 76, way: "in" },
						{ at: 2.68, seen: false },
					],
				},
			},
		},
	},
	backwater: {
		...moves,
		version: 1,
		label: "逆流する水",
		means:
			"A fixed stone and a twig in the flow, swept first downstream and then in reverse",
		size: [3.2, 0.17, 2.4],
		plays: {
			"": {
				drift: {
					keys: [
						{ at: 0 },
						{ at: 0.85, to: [1.12, 0, 0.08], spin: 15, way: "out" },
						{ at: 1.1, to: [1.18, 0, 0.09], spin: 29 },
						// (It is gone while all of it is still on the water, which ends 1.6 m to the side.)
						{ at: 2.34, to: [0.4, 0, 0.052], spin: 8, way: "in" },
						{ at: 2.92, to: [-0.55, 0, 0.04], spin: -13 },
						{ at: 2.93, seen: false },
					],
				},
			},
		},
	},
} as const satisfies Readonly<Record<string, Model>>;
