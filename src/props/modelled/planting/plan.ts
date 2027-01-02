import { planned } from "../planned";
import type { Model } from "../plans";
export const vessel = {
	version: 2,
	label: "鉢の柳",
	means:
		"A willow in a pot that is let into the ground, with a lid of tin with holes in it, for level ground out of doors; nobody can carry it, nor stand where it is",
	can: ["comeOpen"],
	of: {
		name: "does",
		means:
			"whether it is but a stem as high as a child (planted); grows through five summers and four autumns once it has come open, in ten seconds, water falling on it (grows); is grown, twice as high as people (grown); or grows the same way while grains of air go into its leaves, and it is seen to be of those and of water in the end (of-air)",
		usual: "grown",
		of: ["planted", "grows", "grown", "of-air"],
	},
	size: [2.3, 3.5, 1.35],
	pages: { planted: { from: 0, to: 0.95, wide: 1.3 } },
} as const satisfies Model;
export const potwillow = planned(vessel);
