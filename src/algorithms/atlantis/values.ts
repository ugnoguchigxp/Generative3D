import type { Asked, Values } from "../values";

/** What may be asked of the city on the rings of water. */
export const atlantisValues = {
	stadion: {
		means:
			"how long a stadion is drawn: the rings are 1, 2, 2, 3, 4 and 4 of them",
		usual: 20,
		least: 16,
		most: 24,
	},
	flow: {
		means: "how much water runs: 0 dry channels, 1 as it is planned",
		usual: 1,
		least: 0,
		most: 1.5,
	},
	sea: {
		means:
			"how high the sea stands over where it was when the quays were built",
		usual: 0,
		least: 0,
		most: 12,
	},
	metal: {
		means:
			"how much is of metal: 0 nothing, up to 0.5 the edges of more and more houses, from there on the rings' walls too, 1 all of them",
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
} as const satisfies Values;
export type AtlantisValues = Asked<typeof atlantisValues>;
