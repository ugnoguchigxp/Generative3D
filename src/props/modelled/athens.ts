/** The buildings and objects of the tale of the courage that ran away. Its parts are made in scripts/stage-props/athens.py. */
import type { Model } from "./plans";
import type { Played, Plays } from "./playing";

const none: Played = { keys: [{ at: 0, seen: false }] };
const quarters = (all: boolean): Plays => {
	const comes = (at: number): Played => ({
		about: [0, 0.013, 0],
		keys: [
			{ at: 0, size: [0.01, 1, 0.01], seen: false },
			{ at, size: [0.01, 1, 0.01], seen: true },
			{ at: at + 0.7, size: 1, way: "out" },
		],
	});
	return {
		courage: all ? { keys: [{ at: 0 }] } : comes(0.3),
		justice: all ? comes(0.5) : none,
		measure: all ? comes(1.3) : none,
		others: all ? comes(2.1) : none,
	};
};

export const athens = {
	stoa: {
		version: 1,
		label: "柱廊に囲まれたけいこ場",
		means:
			"Colonnades on all four sides of a place to train in, twenty-two metres by twenty-seven, with a rock and its temple far behind; for `bench-beside` of a `stone-town` without houses, steps or trees of its own. `with`: a crowd that looks on from all sides (crowd), some who stand and talk under the roof (few), or nobody at all (nobody)",
		can: [],
		of: {
			name: "with",
			means: "who is there besides those who play",
			usual: "few",
			of: ["crowd", "few", "nobody"],
		},
		files: { crowd: "stoa", few: "stoa", nobody: "stoa" },
		size: [86.295, 31.115, 131.216],
		aloft: true,
	},
	paintedpot: {
		version: 1,
		label: "絵の描かれた大きな壺",
		means:
			"A large pot on a stone, black pictures on red clay all the way across it, to be looked at from straight before it. `painted`: a ship in a storm (sea), somebody ill with one who sits by them (sick), somebody with an empty purse and an empty jar (poor), a boar (boar), a lion (lion), somebody who heals and one man three times: he lay ill, he sits up, he will walk (heals), or a hunter and a dog after tracks (hunter)",
		can: [],
		of: {
			name: "painted",
			means: "what its picture is of",
			usual: "sea",
			of: ["sea", "sick", "poor", "boar", "lion", "heals", "hunter"],
		},
		straight: 0.27,
		size: [1, 1.85, 0.92],
	},
	goodring: {
		version: 1,
		label: "地面に描いた、よい所の輪",
		means:
			"A ring on the ground, as wide as somebody lies long, of what is good in a person: justice, measure, courage and all the rest, each a quarter of it, in words. Once it has come open courage is filled with its colour (one-part), or it is so from the first and the others are filled one by one (all-parts); people walk over it",
		can: ["comeOpen"],
		of: {
			name: "does",
			means: "whether one quarter of it is filled, or all of them come to be",
			usual: "one-part",
			of: ["one-part", "all-parts"],
		},
		files: { "one-part": "goodring", "all-parts": "goodring" },
		plays: { "one-part": quarters(false), "all-parts": quarters(true) },
		straight: 2.6,
		size: [2.92, 0.02, 2.92],
		aloft: true,
	},
} as const satisfies Record<string, Model>;
