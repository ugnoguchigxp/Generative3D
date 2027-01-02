import type { StagePlan } from "../../play";
import { waysOf } from "../ways";
import { plansByName } from "../plans";

export const islandNames = ["twin-islands", "atoll", "lagoon-island"] as const;
export type IslandName = (typeof islandNames)[number];
const description = {
	"twin-islands":
		"A broad, sandy clearing among coconut palms, looking across the channel at the other mountain island",
	atoll:
		"A low island of white sand and coconut palms on a reef, looking over the lagoon towards a string of little islands",
	"lagoon-island":
		"A beach on the inside of a mountainous ring island. The sheltered lagoon opens to the ocean through one pass",
};
// Each clearing has the same open floor, so actors can go directly between any two
// marks, allowing room to pass other people even on the walk inland.
const marks = {
	"beach-middle": {
		means: "The middle of the clearing, facing the audience",
		at: [0, 0],
		open: true,
		spot: [0, 0.62],
	},
	"beach-beside": {
		means: "At the right hand of the one in the middle, within reach",
		at: [-0.97, 0],
		open: true,
		spot: [-0.97, 0.62],
	},
	palms: {
		means: "Where the path comes out of the grove",
		at: [-7, 3],
		open: true,
		spot: [-7, 3.6],
	},
	sand: {
		means: "The open sand on the other side",
		at: [6, 1],
		open: true,
		spot: [6, 1.6],
	},
	lookout: {
		means: "Overlooking the water, on the seaward edge of the clearing",
		at: [1, -6],
		open: true,
		spot: [1, -5.4],
	},
	inland: {
		means: "Far back on the level path from inland",
		at: [-3, 21],
		open: true,
		spot: [-3, 21.6],
	},
} satisfies StagePlan["marks"];
const walls = [
	[-13, -10],
	[11, -10],
	[11, 30],
	[-13, 30],
] as const;
// Compute the shared routes only when the first island is used.
let ways: StagePlan["ways"] | undefined;
export const islandPlans = plansByName(islandNames, (name): StagePlan => ({
	version: 1,
	means: description[name],
	around: true,
	marks,
	ways: (ways ??= waysOf(
		marks,
		walls,
		([x, z]) => Math.min(x + 13, 11 - x, z + 10, 30 - z),
		{ wide: true },
	)!),
	reach: [["beach-middle", "beach-beside"]],
	streams: {},
	roam: { walls, stands: [] },
	shots: {
		wide: {
			means: "Across the clearing to the water, with the palms either side",
			eye: [name === "twin-islands" ? 4.15 : 0.8, 3.75, 12],
			to: [0, 1.48, 0],
			fov: 42,
		},
		medium: {
			means: "The pair in the middle against the sea",
			eye: [-0.1, 1.48, 4.6],
			to: [-0.45, 1.15, 0],
			fov: 28,
		},
		above: {
			means: "The paths through the clearing from above",
			eye: [4, 10, 15],
			to: [0, 0.4, -5.5],
			fov: 50,
		},
		shore: {
			means: "Looking past the pair across the water",
			eye: [-3, 3.7, 7.5],
			to: [0, 1.73, -1],
			fov: 45,
		},
		grove: {
			means: "From the water side towards the grove",
			eye: [5, 1.49, -8],
			to: [-1, 1.14, 1],
			fov: 39,
		},
		island: {
			means: "All the islands and the reef from the air",
			eye:
				name === "twin-islands"
					? [1540, 2200, 70]
					: [-430, 2150, name === "atoll" ? 650 : 1010],
			to:
				name === "twin-islands"
					? [-125, 0, -335]
					: [-40, 0, name === "atoll" ? -970 : -640],
			fov: 53,
			alone: true,
		},
	},
	opening: "wide",
}));
