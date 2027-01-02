import type { Asked, Values } from "../values";

/** What may be asked of the city of the gods. */
export const olympusValues = {
	cloud: {
		means: "how high the clouds reach, in metres from the square's floor",
		usual: -30,
		least: -36,
		most: -16,
	},
	stair: {
		means: "how wide the great stairs are",
		usual: 8,
		least: 6,
		most: 10,
	},
	gilding: {
		means: "how much of what may be gold and bronze is: 0 none, 1 all of it",
		usual: 0.4,
		least: 0,
		most: 1,
	},
	green: {
		means: "how much grows there: 1 as it is planned",
		usual: 1,
		least: 0.5,
		most: 1.5,
	},
	ruin: {
		means: "how much has fallen since the gods left: 0 nothing",
		usual: 0,
		least: 0,
		most: 0.6,
	},
} as const satisfies Values;
export type OlympusValues = Asked<typeof olympusValues>;
