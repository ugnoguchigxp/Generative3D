import { keyaki, oak } from "./broadleaves";
import { furrowed, Kind, type Species } from "./kinds";

/** Trees that stand by rivers, on wet ground. */

/** Black poplar: one stem goes up nearly to the top, with steep branches close about it. */
export const poplar: Species = {
	...keyaki,
	kind: Kind.poplar,
	seed: 211,
	habit: {
		...keyaki.habit,
		height: 21,
		crown: {
			base: 0.16,
			wide: 0.17,
			outline: [0.6, 0.95, 1, 0.94, 0.74, 0.26],
			skin: 0.42,
		},
		leader: { until: 0.94, forks: 2, spread: 16, wander: 0.035 },
		internode: { long: 0.56 },
		apical: 0.53,
		limbs: [
			{ angle: [24, 46], rise: 0.09, level: 0, light: 0.16, wander: 0.1 },
			{ angle: [34, 42], rise: 0.05, level: 0, light: 0.3, wander: 0.15 },
			{ angle: [40, 46], rise: 0.02, level: 0, light: 0.34, wander: 0.16 },
		],
		girth: 0.0145,
		tip: 0.0105,
	},
	foliage: { ...keyaki.foliage, per: 0.7 },
	look: {
		...keyaki.look,
		fresh: [0.42, 0.5, 0.29],
		leaf: [0.275, 0.365, 0.215],
		turn: [
			[0.55, 0.53, 0.28],
			[0.64, 0.55, 0.28],
			[0.46, 0.38, 0.24],
		],
		bark: {
			...furrowed,
			dark: [0.2, 0.19, 0.18],
			pale: [0.42, 0.405, 0.38],
			grain: [13, 1.7],
			foot: 0.32,
		},
	},
	spray: {
		leaves: 560,
		leaf: [0.075, 0.115],
		wide: 0.86,
		shape: "ovate",
		stalk: [0.024, 0.046],
		far: { cover: 0.36, light: 0.62 },
	},
};

/** White willow: a few stems go up and apart, and only the ends of its branches hang. */
export const willow: Species = {
	...oak,
	kind: Kind.willow,
	seed: 223,
	habit: {
		...oak.habit,
		height: 13,
		crown: {
			base: 0.2,
			wide: 0.36,
			outline: [0.62, 0.94, 1, 0.92, 0.72, 0.32],
			skin: 0.56,
		},
		leader: { until: 0.3, forks: 4, spread: 30, wander: 0.13 },
		internode: { long: 0.42 },
		limbs: [
			{ angle: [30, 48], rise: 0.05, level: 0, light: 0.22, wander: 0.18 },
			{ angle: [40, 52], rise: -0.03, level: 0, light: 0.28, wander: 0.18 },
			{ angle: [40, 50], rise: -0.13, level: 0, light: 0.24, wander: 0.14 },
		],
		girth: 0.022,
		tip: 0.006,
	},
	foliage: {
		...oak.foliage,
		long: 1.1,
		wide: 0.62,
		per: 0.7,
		hang: 0.5,
		level: 0.1,
		droop: 0.4,
		placement: "branch",
	},
	year: { flush: [0.1, 0.5], turn: [2.3, 2.95], fall: [2.6, 3.25] },
	look: {
		...oak.look,
		fresh: [0.46, 0.53, 0.35],
		leaf: [0.35, 0.415, 0.3],
		turn: [
			[0.55, 0.54, 0.33],
			[0.6, 0.53, 0.3],
			[0.44, 0.38, 0.26],
		],
		bark: {
			...furrowed,
			dark: [0.215, 0.2, 0.18],
			pale: [0.45, 0.425, 0.385],
			grain: [16, 2],
			foot: 0.3,
		},
	},
	spray: {
		leaves: 420,
		leaf: [0.085, 0.125],
		wide: 0.17,
		shape: "lance",
		stalk: [0.004, 0.01],
		far: { cover: 0.34, light: 0.64 },
	},
};
