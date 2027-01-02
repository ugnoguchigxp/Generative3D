import { keyaki, oak } from "./broadleaves";
import { hinoki } from "./conifers";
import { furrowed, Kind, type Species } from "./kinds";

/** The evergreens of the Mediterranean's hills, groves and sacred precincts, for places that lie there. */

/** Italian cypress: a dark, close column that begins at the ground and ends in a point. */
export const cypress: Species = {
	...hinoki,
	kind: Kind.cypress,
	seed: 101,
	habit: {
		...hinoki.habit,
		height: 13,
		crown: {
			base: 0.05,
			wide: 0.072,
			outline: [0.8, 1, 1, 0.94, 0.76, 0.24],
			skin: 0.1,
		},
		leader: { until: 1, forks: 0, spread: 0, wander: 0.01 },
		internode: { long: 0.27 },
		buds: { per: 3, turn: 137.5, sprout: 0.95 },
		limbs: [
			{ angle: [20, 74], rise: 0.16, level: 0, light: 0.05, wander: 0.05 },
			{ angle: [22, 40], rise: 0.12, level: 0, light: 0.08, wander: 0.06 },
		],
		girth: 0.013,
		tip: 0.007,
	},
	// (Its sprigs are a hinoki's, smaller: they show the same pictures, on cards of the same shape.)
	foliage: {
		long: 0.84,
		wide: 0.84,
		within: 5,
		per: 1.1,
		angle: 26,
		hang: -0.6,
		level: 0,
		droop: 0,
		crossed: true,
		placement: "crown",
	},
	year: { bronze: 0.08 },
	look: {
		...hinoki.look,
		fresh: [0.25, 0.325, 0.21],
		leaf: [0.185, 0.25, 0.165],
		through: 0.12,
		bark: {
			...hinoki.look.bark,
			dark: [0.25, 0.225, 0.2],
			pale: [0.44, 0.405, 0.36],
			foot: 0.16,
		},
	},
};

/** Olive: a short, thick, twisted trunk under a loose silver-grey head. */
export const olive: Species = {
	...oak,
	kind: Kind.olive,
	seed: 113,
	habit: {
		...oak.habit,
		height: 6,
		crown: {
			base: 0.27,
			wide: 0.46,
			outline: [0.56, 0.94, 1, 0.92, 0.7, 0.3],
			skin: 0.62,
		},
		leader: { until: 0.3, forks: 4, spread: 38, wander: 0.24 },
		internode: { long: 0.28 },
		limbs: [
			{ angle: [38, 62], rise: 0.03, level: 0, light: 0.28, wander: 0.3 },
			{ angle: [44, 54], rise: 0.01, level: 0, light: 0.36, wander: 0.28 },
			{ angle: [46, 54], rise: -0.02, level: 0, light: 0.4, wander: 0.24 },
		],
		girth: 0.034,
		tip: 0.007,
	},
	foliage: {
		...oak.foliage,
		long: 0.94,
		wide: 0.94,
		per: 0.42,
		hang: 0.16,
		level: 0.2,
		droop: 0.2,
	},
	year: { flush: [0.4, 0.9] },
	look: {
		fresh: [0.45, 0.49, 0.36],
		leaf: [0.35, 0.395, 0.295],
		// (It keeps its leaves; what is let go of them now and then is of these colours.)
		turn: [
			[0.45, 0.44, 0.3],
			[0.49, 0.44, 0.28],
			[0.42, 0.36, 0.26],
		],
		through: 0.4,
		glows: 25,
		bark: {
			...furrowed,
			dark: [0.255, 0.24, 0.215],
			pale: [0.5, 0.475, 0.43],
			grain: [15, 3.4],
			foot: 0.24,
		},
	},
	spray: {
		leaves: 760,
		leaf: [0.045, 0.078],
		wide: 0.24,
		shape: "ovate",
		stalk: [0.002, 0.006],
		together: 2,
		far: { cover: 0.37, light: 0.66 },
	},
};

/** Bay laurel: a dense dark cone on a few stems, in leaf to near the ground. */
export const laurel: Species = {
	...keyaki,
	kind: Kind.laurel,
	seed: 127,
	habit: {
		...keyaki.habit,
		height: 5.5,
		stems: { count: 3, apart: 0.22, lean: 5 },
		crown: {
			base: 0.19,
			wide: 0.3,
			outline: [0.72, 1, 0.98, 0.82, 0.56, 0.2],
			skin: 0.5,
		},
		leader: { until: 0.86, forks: 2, spread: 22, wander: 0.05 },
		internode: { long: 0.26 },
		limbs: [
			{ angle: [34, 56], rise: 0.05, level: 0, light: 0.2, wander: 0.12 },
			{ angle: [38, 48], rise: 0.03, level: 0, light: 0.3, wander: 0.14 },
			{ angle: [40, 48], rise: 0.02, level: 0, light: 0.36, wander: 0.14 },
		],
		girth: 0.0125,
		tip: 0.007,
	},
	foliage: {
		...keyaki.foliage,
		long: 0.86,
		wide: 0.86,
		per: 0.6,
		level: 0.26,
	},
	year: { flush: [0.45, 0.9] },
	look: {
		fresh: [0.285, 0.365, 0.215],
		leaf: [0.2, 0.285, 0.165],
		turn: [
			[0.36, 0.34, 0.2],
			[0.4, 0.33, 0.2],
			[0.34, 0.28, 0.2],
		],
		through: 0.3,
		glows: 25,
		bark: {
			...furrowed,
			kind: "beech",
			dark: [0.255, 0.25, 0.225],
			pale: [0.43, 0.415, 0.375],
			foot: 0.14,
		},
	},
	spray: {
		leaves: 460,
		leaf: [0.065, 0.105],
		wide: 0.4,
		shape: "ovate",
		stalk: [0.005, 0.011],
		far: { cover: 0.38, light: 0.6 },
	},
};
