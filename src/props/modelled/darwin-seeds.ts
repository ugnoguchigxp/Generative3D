/**
 * How a seed may cross the sea, a letter from the other side of the world and a book with what does not fit in it. Shapes
 * and places in scripts/stage-props/darwin_seeds.py.
 */
import type { V } from "../../algorithms/vector";
import {
	choices,
	each,
	from,
	hidden,
	moves,
	none,
	sampled,
	till,
} from "./darwin";
import type { Model } from "./plans";
import type { Played, Plays } from "./playing";

// --- the island ---
/** What grows on the island in the end: grass first, then bushes, and a few trees last. */
const GROWING = [
	["grass", 8],
	["bush", 9],
	["tree", 4],
].flatMap(([name, many]) =>
	Array.from({ length: Number(many) }, (_, i) => `${name}-${i}`),
);
const greens = (at: number): Plays =>
	Object.fromEntries(
		GROWING.map((name, i) => {
			const since = at + (3 * i) / GROWING.length;
			return [
				name,
				{
					keys: [
						{ at: 0, to: [0, -0.2, 0], seen: false },
						{ at: since, seen: true },
						{ at: since + 0.7, to: [0, 0, 0], way: "out" },
					],
				},
			];
		}),
	);
const barren = none(...GROWING);
/** The bird comes, lets a crumb of earth fall and goes on. */
const COMES: V = [-0.75, 0.42, 0];
/** An island on which some of all that has grown long ago. */
const grown = (...missing: string[]): Plays => ({
	...none("bird", "lump", "sprout"),
	...none(...GROWING.filter((name) => missing.includes(name.split("-")[0]!))),
});
const isle = {
	bare: { ...barren, ...none("bird", "lump", "sprout") },
	"turns-green": { ...greens(0.7), ...none("bird", "lump", "sprout") },
	grassy: grown("bush", "tree"),
	bushy: grown("grass", "tree"),
	wooded: grown("bush"),
	"bird-comes": {
		...greens(4.4),
		bird: {
			about: [-0.46, 0.75, 0.52],
			keys: [
				{ at: 0, to: COMES },
				{ at: 1.6, to: [0, 0, 0], way: "out" },
				{ at: 2.3, to: [0.05, 0.03, 0] },
				{ at: 4.1, to: [1.1, 0.5, 0], way: "in" },
				{ at: 4.12, seen: false },
			],
			sways: { every: 0.6, by: 5 },
		},
		lump: {
			keys: [
				{ at: 0, to: COMES },
				{ at: 1.6, to: [0, 0, 0], way: "out" },
				{ at: 1.9 },
				{ at: 2.8, to: [0, -0.42, 0.06], way: "in" },
				{ at: 3.6, to: [0, -0.43, 0.06] },
				{ at: 3.7, seen: false },
			],
		},
		sprout: {
			about: [-0.49, 0.2, 0.6],
			keys: [
				{ at: 3.2, size: 0.01 },
				{ at: 4.4, size: 1, way: "out" },
				// (Now there is more than this one.)
				{ at: 5.8, size: 1 },
				{ at: 6.4, size: 0.01 },
				{ at: 6.41, seen: false },
			],
		},
	},
} as const satisfies Record<string, Plays>;

// --- the three ways ---
const goes: Plays = {
	"goes-0": {
		about: [-1.17, 0.6, 0],
		keys: sampled(0, 12, 36, (t) => ({
			to: [
				0.28 * Math.sin(t * 4 * Math.PI),
				0.04 * Math.cos(t * 12 * Math.PI),
				0,
			],
		})),
		sways: { every: 1.7, by: 14 },
	},
	"goes-1": {
		about: [0, 0.8, 0],
		keys: sampled(0, 12, 36, (t) => ({
			to: [
				0.1 * Math.sin(t * 6 * Math.PI),
				0.08 * Math.sin(t * 10 * Math.PI),
				0,
			],
		})),
		sways: { every: 2.3, by: 7 },
	},
	"goes-2": {
		about: [1.14, 0.9, 0],
		keys: sampled(0, 12, 36, (t) => ({
			to: [
				0.1 * Math.sin(t * 4 * Math.PI),
				0.09 * Math.sin(t * 16 * Math.PI),
				0,
			],
		})),
		sways: { every: 0.9, by: 5 },
	},
};
const ways = {
	three: { ...goes, ...none("lit-0", "lit-1", "lit-2") },
	sea: { ...goes, "lit-0": from(0.4), ...none("lit-1", "lit-2") },
	"wind-and-bird": {
		...goes,
		"lit-0": hidden,
		"lit-1": from(0.6),
		"lit-2": from(3.6),
	},
	"all-three": { ...goes, ...each("lit", 3, (i) => from(0.8 + 1.5 * i)) },
} as const satisfies Record<string, Plays>;

// --- salt water and pots ---
const bottles = {
	fresh: none("murky", "stink"),
	"only-water": none("murky", "stink", "seeds"),
	"seeds-go-in": {
		...none("murky", "stink"),
		// (From the necks down to the bottom, more slowly in the water.)
		seeds: {
			keys: [
				{ at: 0, to: [0, 0.32, 0], seen: false },
				{ at: 0.1, seen: true },
				{ at: 0.35, to: [0, 0.2, 0], way: "in" },
				{ at: 1.5, to: [0, 0, 0], way: "out" },
			],
		},
	},
	"goes-bad": {
		// (Of radishes and of cabbage; the others stay as they are.)
		clear: till(1.8),
		murky: from(1.8),
		stink: {
			keys: [
				{ at: 0, to: [0, -0.12, 0], seen: false },
				{ at: 2.4, seen: true },
				{ at: 3.4, to: [0, 0, 0], way: "out" },
			],
			breathes: { every: 1.8, by: 0.012 },
		},
	},
} as const satisfies Record<string, Plays>;
const pots = {
	sown: { ...each("comes", 8, () => hidden), first: hidden },
	"first-one": {
		...each("comes", 8, () => hidden),
		first: {
			keys: [
				{ at: 0, to: [0, -0.1, 0], seen: false },
				{ at: 0.8, seen: true },
				{ at: 2, to: [0, 0, 0], way: "out" },
			],
		},
	},
	"come-up": {
		...each("comes", 8, (i) => ({
			keys: [
				{ at: 0, to: [0, -0.1, 0], seen: false },
				{ at: 0.6 + 0.4 * i, seen: true },
				{ at: 1.2 + 0.4 * i, to: [0, 0, 0], way: "out" },
			],
		})),
		// (Till its own row has come up, and it with that.)
		first: till(4),
	},
} as const satisfies Record<string, Plays>;

// --- what sinks and what floats ---
const falls = (at: number, high: number, long: number): Played => ({
	keys: [
		{ at: 0, to: [0, high, 0], seen: false },
		{ at, seen: true },
		{ at: at + long, to: [0, 0, 0] },
	],
});
const bobs = (keys: Played["keys"]): Played => ({
	about: [0.55, 1.22, 0.1],
	keys,
	sways: { every: 2.4, by: 1.5 },
});
const water = {
	"seeds-sink": {
		...each("small", 4, (i) => falls(0.4 + 0.55 * i, 1.25, 2.2 + 0.25 * i)),
		...none("fresh", "dry", "pot", "up"),
	},
	"dry-floats": {
		...each("small", 4, () => ({ keys: [{ at: 0 }] })),
		fresh: falls(0.4, 1.2, 1.5),
		dry: bobs([
			{ at: 0, to: [0, 0.5, 0], seen: false },
			{ at: 2.4, seen: true },
			{ at: 2.8, to: [0, -0.1, 0], way: "in" },
			{ at: 3.3, to: [0, 0.02, 0], way: "out" },
			{ at: 3.8, to: [0, 0, 0] },
		]),
		pot: from(5.2),
		up: {
			about: [1.66, 0.31, 0.05],
			keys: [
				{ at: 5.6, size: 0.01 },
				{ at: 7, size: 1, way: "out" },
			],
		},
	},
} as const satisfies Record<string, Plays>;

// --- the cup ---
/** Twenty-four to a row, and nine more: five hundred and thirty-seven. */
const ROWS = 22;
const laidOut = (at: (i: number) => number): Plays => ({
	...each("strip", ROWS, (i) => from(at(i))),
	"strip-last": from(at(ROWS)),
});
const cup = {
	"only-mud": {
		...each("strip", ROWS, () => hidden),
		...none("strip-last", "up"),
	},
	counted: {
		// (The plants are laid out where it lay.)
		spoon: hidden,
		up: {
			about: [0, 0.34, -0.68],
			keys: [
				{ at: 0, size: [1, 0.01, 1], seen: false },
				{ at: 0.3, seen: true },
				{ at: 1.2, size: 1, way: "out" },
				// (All of them have been pulled out by then.)
				{ at: 1.6 + 0.2 * ROWS, seen: false },
			],
		},
		...laidOut((i) => 1.6 + 0.2 * i),
	},
} as const satisfies Record<string, Plays>;

// --- the letter ---
/** Degrees to the east and to the north; the same as the dots in the file. */
const WAY = [
	[127.4, 0.8],
	[118, -2],
	[106, -4],
	[104, 1],
	[96, 6],
	[80, 5],
	[62, 11],
	[50, 12.5],
	[43, 12.5],
	[37, 21],
	[32.6, 29.5],
	[32, 32],
	[24, 34],
	[12, 37],
	[0, 37],
	[-7, 36],
	[-10, 42],
	[-7, 48],
	[0, 51.3],
].map(([east, north]) => [(3.24 * east!) / 176, 0.0188 * north!] as const);
const lengths = WAY.map(([x, y], i) => {
	const [wasX, wasY] = WAY[Math.max(0, i - 1)]!;
	return Math.hypot(x - wasX, y - wasY);
});
const whole = lengths.reduce((a, b) => a + b, 0);
const JOURNEY = { at: 0.6, long: 5 } as const;
let gone = 0;
const travels: Played = {
	keys: WAY.map(([x, y], i) => {
		gone += lengths[i]!;
		return {
			at: JOURNEY.at + (JOURNEY.long * gone) / whole,
			to: [x - WAY[0]![0], y - WAY[0]![1], 0],
		};
	}),
};
const letter: Plays = {
	letter: travels,
	...each("dots", 6, (i) => from(JOURNEY.at + (JOURNEY.long * (i + 0.6)) / 6)),
};

const LINES = 5;
const papers: Plays = {
	...each("lit", LINES, (i) => from(1.4 + 0.6 * i)),
};

// --- the book ---
const turnsOver = (at: number): Played => ({
	about: [0, 0, 0.004],
	keys: [{ at }, { at: at + 1.2, spin: 176, way: "out" }],
});
const book: Plays = {
	cover: turnsOver(0.7),
	leaf: turnsOver(1.6),
	// (Till the leaf before them goes, they are behind it.)
	notes: from(1.75),
	pins: from(1.75),
};

const climbs: Plays = each("eye", 3, (i) => from(0.5 + 2.2 * i));

// --- what was on the foot of a woodcock ---
const foot = {
	crumb: none("pot", "rush", ...Object.keys(each("bloom", 5, () => hidden))),
	flowers: {
		// (It is in the pot now.)
		crumb: hidden,
		rush: {
			about: [1.12, 0.36, 0.08],
			keys: [
				{ at: 1, size: 0.01 },
				{ at: 2.8, size: 1, way: "out" },
			],
		},
		...each("bloom", 5, (i) => from(3.2 + 0.25 * i)),
	},
} as const satisfies Record<string, Plays>;

/** Not in the tale any more: plants that came up from the earth on the leg of a partridge. */
const underGlass = ["dish", "few", "many-0", "many-1", "many-2"] as const;
const ofTheOther = ["pot", "rush", "bloom-0", "bloom-1", "bloom-2"] as const;
const rises = (at: number): Played => ({
	about: [0, 0.18, 0.02],
	keys: [
		{ at: 0, size: [1, 0.01, 1], seen: false },
		{ at, seen: true },
		{ at: at + 0.9, size: 1, way: "out" },
	],
});
const glasses = {
	"comes-up": {
		...none(...ofTheOther),
		few: rises(0.6),
		"many-0": rises(1.1),
		"many-1": rises(3),
		"many-2": rises(4),
	},
	"one-flowers": {
		...none(...underGlass),
		rush: {
			about: [1.22, 0.32, 0.22],
			keys: [
				{ at: 1, size: 0.01 },
				{ at: 2.6, size: 1, way: "out" },
			],
		},
		...each("bloom", 3, (i) => from(2.8 + 0.35 * i)),
	},
} as const satisfies Record<string, Plays>;

/** Where the can is held: its spout is over the edge of the cup, not through its side. */
const OVER: V = [-0.24, 0.86, 0];
const ownCup = {
	"on-the-sole": none("earth"),
	"in-the-cup": {
		clods: till(0.8),
		earth: from(1.2),
		water: {
			about: [1.25, 0.25, 0],
			keys: [
				{ at: 1.8 },
				{ at: 2.6, to: OVER, turn: -38, way: "out" },
				{ at: 4.2, to: OVER, turn: -38 },
				{ at: 5, to: [0, 0, 0], turn: 0, way: "out" },
			],
		},
	},
} as const satisfies Record<string, Plays>;

export const darwinSeeds = {
	bareisle: {
		...moves,
		label: "岩だけの島",
		means:
			"An island of black rock in the sea on which nothing grows; it turns green, or a bird comes by first and lets a crumb of earth fall",
		size: [3.53, 1, 2.12],
		straight: 0.4,
		...choices(
			"bareisle",
			"bare, turning green, with grass, bushes or trees, or a bird comes to it first",
			isle,
		),
	},
	threeways: {
		...moves,
		label: "海と風と鳥の三つの道",
		means:
			"Three pictures of how a seed may come over the sea: on the waves, on the wind and with a bird; frames light up about those that are spoken of",
		size: [3.5, 1.61, 0.18],
		straight: 0,
		...choices("threeways", "which of the frames light up", ways),
	},
	saltbottles: {
		...moves,
		label: "塩水のびん",
		means:
			"Fifteen small bottles of salt water on shelves with seeds in them; that in two of them may go bad and smell",
		size: [3.32, 1.61, 0.66],
		straight: 0.2,
		...choices(
			"saltbottles",
			"the water is clear, with seeds in it or without or as they go in, or it goes bad in two of them",
			bottles,
		),
	},
	seedpots: {
		...moves,
		label: "八十七の植木鉢",
		means:
			"Eighty-seven small pots on eight steps; something comes up in one of them, and then in sixty-four",
		size: [3.53, 0.95, 2.25],
		straight: 0.6,
		...choices("seedpots", "sown, the first one, or all that come up", pots),
	},
	sinkfloat: {
		...moves,
		label: "しずむ種と、うかぶ実",
		means:
			"A tank of salt water: seeds sink to its floor; or a ripe nut sinks, dry ones float, and one of these comes up in a pot",
		size: [3.29, 1.44, 0.75],
		straight: 0.25,
		...choices("sinkfloat", "seeds sink, or what is dry floats", water),
	},
	mudcup: {
		...moves,
		label: "どろのカップと五百三十七本",
		means:
			"A breakfast cup of mud on a cloth, or that with all five hundred and thirty-seven plants that came up out of it laid out in rows",
		size: [3.63, 0.53, 2.31],
		straight: 1.5,
		...choices("mudcup", "only the mud, or what came up, counted", cup),
	},
	lettermap: {
		...moves,
		label: "手紙の来た道",
		means:
			"A chart of the world from England to Australia over which a letter goes from the islands east of Asia to England, and leaves dots behind",
		size: [3.45, 1.91, 0.05],
		straight: 0,
		plays: { "": letter },
	},
	samepages: {
		...moves,
		label: "同じ考えの二枚",
		means:
			"Two papers by two people, one with beaks and one with a beetle and a palm on it; line after line, what is in the one is found in the other",
		size: [3.3, 1.81, 0.05],
		straight: 0,
		plays: { "": papers },
	},
	hardbook: {
		...moves,
		label: "こまった所の章",
		means:
			"A thick green book opens at a chapter in which cards of what is hard to explain are pinned: a grass, a bottle of seeds in salt water, a cup of mud with seedlings and one with words only",
		size: [1.2, 1.71, 0.22],
		straight: 0.1,
		plays: { "": book },
	},
	eyesteps: {
		...moves,
		label: "三つの見え方",
		means:
			"A limpet, a nautilus and an octopus side by side, and over each a fish as it may look to it: only light and dark, a dim shape, or clear",
		size: [3.37, 1.15, 0.02],
		straight: 0,
		plays: { "": climbs },
	},
	footrush: {
		...moves,
		label: "ヤマシギの足の土と、花のさいた草",
		means:
			"The foot of a woodcock with a crumb of dry earth on its shank; or a pot beside it as well, in which the one thin rush out of that crumb comes up and flowers",
		size: [3.32, 1.3, 1.22],
		straight: 0.35,
		...choices(
			"footrush",
			"the foot with its crumb, or what came up out of that",
			foot,
		),
	},
	mudleg: {
		version: 1,
		can: [],
		label: "鳥の足の、土の玉",
		means:
			"The red leg of a bird with a ball of hard earth on it, larger than itself, beside three eggs that weigh as much",
		size: [3.31, 0.63, 1.21],
		straight: 0.35,
	},
	mudglass: {
		...moves,
		label: "ガラスの中の芽",
		means:
			"Eighty-two plants that come up from a dish of earth under a bell of glass; or a crumb of earth and a pot in which one thin rush from it flowers",
		size: [3.32, 1.5, 1.5],
		straight: 0.35,
		...choices(
			"mudglass",
			"eighty-two come up, or one flowers from a crumb",
			glasses,
		),
	},
	solecup: {
		...moves,
		version: 2,
		label: "くつのうらの土と、とうめいなカップ",
		means:
			"Two short boots, one of them on its side with earth on its sole, beside a clear cup and a small can; or the earth is in the cup and gets water, and nothing has come up yet",
		size: [3.3, 0.91, 1.11],
		straight: 0.3,
		...choices("solecup", "on the sole, or in the cup", ownCup),
	},
} as const satisfies Record<string, Model>;
