/** What stands on the desk of an office: a telephone, in two, that a cord holds together (./cord.ts). */
import type { Model } from "./plans";

/** How high the one lies on the other, and where the cord goes into each. */
const REST = 0.052;

export const desk = {
	deskphone: {
		version: 1,
		label: "事務所の電話機",
		means:
			"The body of an office telephone, for a table that is built into its stage: twelve keys, a small screen and lamps, which whoever sits there has before them. It is what `receiver` lies on: put that at the same mark. Nobody can carry it",
		can: [],
		size: [0.21, 0.062, 0.2],
		bears: { high: REST, wide: 0.21, deep: 0.06, aside: 0.105, small: true },
		cord: { at: [-0.107, 0.022, -0.008], out: [-1, 0, 0] },
		bulks: [
			{ from: [-0.06, 0.02, -0.055], to: [0.06, 0.02, -0.055], round: 0.1 },
		],
	},
	receiver: {
		version: 1,
		label: "受話器",
		means:
			"The receiver of an office telephone, held in one hand to talk into. It lies on a `deskphone` at the same mark, and a cord goes from there to it wherever it is taken; there is none without one",
		can: ["pickUp", "putDown"],
		size: [0.206, 0.042, 0.046],
		held: { palm: [-0.014, 0.042, 0], about: 0.054 },
		talks: [0.078, 0, 0],
		plug: { at: [-0.103, 0.013, 0], out: [-1, 0, 0] },
	},
} as const satisfies Record<string, Model>;
