/** What may be asked of the town of Hades. */
import type { Asked, Values } from "../values";

export const hadesValues = {
	lamps: {
		means: "how many of its lamps burn: 0 none, 1 as in a town in the evening",
		usual: 1,
		least: 0,
		most: 1.5,
	},
	fire: {
		means: "how much the river of fire glows",
		usual: 1,
		least: 0,
		most: 1.5,
	},
	mist: {
		means: "mist over the river and the meadow",
		usual: 1,
		least: 0,
		most: 2,
	},
	green: {
		means: "how many trees and flowers there are",
		usual: 1,
		least: 0.5,
		most: 1.5,
	},
	souls: {
		means:
			"pale lights that drift over the meadow: how many of all there may be",
		usual: 0.5,
		least: 0,
		most: 1,
	},
} as const satisfies Values;
export type HadesValues = Asked<typeof hadesValues>;
