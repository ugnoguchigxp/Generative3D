/** How the parts of the things of the tale of the two ounces go that have to do with air: charcoal, mint and candles, leaves under water, plants shut in, and three jars. (What is weighed, and what burns, is in ./weighed.ts.) What they are comes last. Numbers and names alone; the parts are made in scripts/stage-props/weighed.py. */
import type { V } from "../../algorithms/vector";
import type { Model } from "./plans";
import type { Key, Played, Plays } from "./playing";
import { aside, each, fire, from, none, sized, stays } from "./weighed";

// --- charcoal, and what goes out of it ---
const BED: V[] = [
	[-0.72, 0.76, 0.04],
	[-0.55, 0.76, 0.1],
	[-0.38, 0.76, 0.02],
	[-0.5, 0.76, -0.04],
];
const coal = (i: number): Played => ({
	about: [-0.55, 0.75, 0.02],
	keys: [
		{ at: 1.6 + i * 2.1, size: 1 },
		{ at: 3.6 + i * 2.1, size: [0.8, 0.25, 0.8] },
		{ at: 3.601 + i * 2.1, seen: false, way: "jump" },
	],
});
const glowing: Plays = {
	still: stays,
	wall: stays,
	...each("coal", 3, coal),
	...each("fire", 4, (i) => fire(BED[i]!, i, [1.4, 6.4, 8.8])),
	ember: from(0.8, 11),
	ash: {
		about: [-0.55, 0.742, 0.04],
		keys: [
			{ at: 3.4, size: 0 },
			{ at: 8, size: 1, way: "out" },
		],
	},
};
const DRIFTS = 8;
/** The fire on it, or the window, is near the middle of it as it is put. */
const [TO_FIRE, TO_WINDOW] = [0.4, -0.6];
const heapBurns = aside(
	{ ...glowing, ...each("air", DRIFTS, () => none) },
	TO_FIRE,
);
const drifts = aside(
	{
		...glowing,
		...each("air", DRIFTS, (i) => {
			const up = 0.07 * Math.sin(i * 2.1);
			const go = (at: number): Key[] => [
				{ at, to: [0, -0.1, 0], size: 0.4, seen: true, way: "jump" },
				{ at: at + 0.9, to: [0.08, 0.42 + up, 0.02], size: 1 },
				{ at: at + 2.1, to: [0.7, 0.6 + up, 0], size: 1.05 },
				{ at: at + 3, to: [1.16, 0.5 + up, -0.12], size: 0.75 },
				{
					at: at + 3.7,
					to: [1.33, 0.42 + up * 2, -0.24],
					size: 0.1,
					way: "in",
				},
				{ at: at + 3.701, seen: false, way: "jump" },
			];
			return {
				about: [-0.55, 0.95, 0.06],
				keys: [
					{ at: 0, seen: false },
					...go(0.9 + i * 0.52),
					...go(0.9 + (i + DRIFTS) * 0.52),
				],
			};
		}),
	},
	TO_WINDOW,
);

// --- mint, and two candles ---
const WICKS: V[] = [
	[-0.165, 0.186, 0.045],
	[0.275, 0.186, 0.045],
];
/** It burns from a second on (if not from the beginning), and goes out at another (if at all). */
const candle = (i: number, lit?: number, out?: number): Played => ({
	about: WICKS[i]!,
	keys: [
		...(lit === undefined
			? [{ at: 0, size: 1 }]
			: [
					{ at: 0, seen: false },
					{ at: lit, size: 0.3, seen: true, way: "jump" as const },
					{ at: lit + 0.4, size: 1, way: "out" as const },
				]),
		...(out === undefined
			? []
			: [
					{ at: out - 1.4 },
					{ at: out, size: [0.45, 0.25, 0.45] as V },
					{ at: out + 0.001, seen: false, way: "jump" as const },
				]),
	],
	breathes: { every: 1.3 + 0.2 * i, by: 0.05 },
});
const smoke = (i: number, at: number): Played => ({
	about: WICKS[i]!,
	keys: [
		{ at: 0, seen: false },
		{ at, size: 0.4, seen: true, way: "jump" },
		{ at: at + 1.2, to: [0.01, 0.07, 0], size: 1.1, way: "out" },
		{ at: at + 1.9, to: [0.01, 0.1, 0], size: [0.4, 0.8, 0.4] },
		{ at: at + 1.901, seen: false, way: "jump" },
	],
});
const goesOut: Plays = {
	mint: none,
	"fire-0": candle(0, undefined, 3.4),
	"fire-1": candle(1, undefined, 3.7),
	"smoke-0": smoke(0, 3.4),
	"smoke-1": smoke(1, 3.7),
};
const daysLater: Plays = {
	mint: stays,
	"fire-0": candle(0, 0.3),
	"fire-1": candle(1, 0.3, 2.6),
	"smoke-0": none,
	"smoke-1": smoke(1, 2.6),
};

// --- leaves under water ---
const BUBBLES = 7;
const RISES = 1.9;
const EVERY = 0.55;
const BEFORE = 60;
/** They leave the leaves one lot after the other, from long before till a second at which the light goes. */
const bubble =
	(till: number) =>
	(i: number): Played => {
		const aside = 0.035 * Math.sin(i * 2.7);
		const round = BUBBLES * EVERY;
		const starts = Array.from(
			{ length: Math.ceil((till + BEFORE) / round) + 1 },
			(_, k) => i * EVERY - BEFORE + k * round,
		).filter((at) => at < till);
		const low = 0.03 * (i % 4);
		return {
			about: [0, 0.86, 0],
			keys: [
				{ at: -BEFORE - 1, seen: false },
				...starts.flatMap((at): Key[] => [
					{ at, to: [aside, low, 0], size: 0.4, seen: true, way: "jump" },
					{ at: at + 0.5, to: [aside, low + 0.01, 0], size: 0.9 },
					{
						at: at + RISES,
						to: [aside * 0.5, 0.29, 0],
						size: 1.1,
						way: "in",
					},
					{ at: at + RISES + 0.001, seen: false, way: "jump" },
				]),
			],
		};
	};
const TOP: V = [0, 1.234, 0];
const inSun: Plays = {
	bright: stays,
	dim: none,
	sun: stays,
	screen: none,
	gathered: {
		about: TOP,
		keys: [
			{ at: 0, size: [0.6, 0.15, 0.6] },
			{ at: 14, size: 1 },
		],
	},
	...each("bubble", BUBBLES, bubble(40)),
};
const SHUT = 1.1;
const inShade: Plays = {
	bright: from(0, SHUT),
	dim: from(SHUT),
	sun: from(0, SHUT),
	screen: {
		keys: [
			{ at: 0, seen: false },
			{ at: 0.2, to: [0, 0.25, 0], seen: true, way: "jump" },
			{ at: SHUT, to: [0, 0, 0], way: "out" },
		],
	},
	gathered: { about: TOP, keys: [{ at: 0, size: 1 }] },
	...each("bubble", BUBBLES, bubble(SHUT)),
};

// --- shut in with air that was measured: six days ---
const DAYS = 6;
const DAY = 0.8;
const sixDays: Plays = {
	day: {
		keys: [
			{ at: 0, seen: false },
			...Array.from({ length: DAYS }, (_, i): Key[] =>
				[0, 0.25, 0.5, 0.75, 1].map((part, k) => ({
					at: 0.3 + (i + part * 0.9) * DAY,
					to: [
						-0.52 * Math.cos(Math.PI * part),
						0.13 * Math.sin(Math.PI * part),
						-0.12,
					],
					seen: true,
					...(k ? {} : { way: "jump" as const }),
				})),
			).flat(),
			{ at: 0.3 + DAYS * DAY, seen: false, way: "jump" },
		],
	},
	...each("air", DAYS, (i) => {
		const [x, up] = [0.075 * Math.sin(i * 2.2), 0.07 * Math.cos(i * 1.7)];
		return {
			about: [-0.27, 0.27, 0.03],
			keys: [
				{ at: 0, to: [x, up, 0], size: 1 },
				{ at: 0.6 + i * DAY, to: [x * 0.8, up + 0.02, 0.01] },
				{
					at: 1.35 + i * DAY,
					to: [x * 0.5, -0.1, 0.03],
					size: 0.12,
					way: "in",
				},
				{ at: 1.351 + i * DAY, seen: false, way: "jump" },
			],
		};
	}),
	"plants-0": stays,
	"plants-1": stays,
	more: {
		about: [-0.27, 0.06, 0],
		keys: [
			{ at: 0, seen: false },
			{ at: 1.6, size: [0.6, 0.35, 0.6], seen: true, way: "jump" },
			{ at: 0.3 + DAYS * DAY, size: 1 },
		],
	},
	post: none,
	arm: none,
	...each("dish", 2, () => none),
};
/** A dish of the balance: the left one goes down, where the coal is of the plants that had the gas, and the other goes up; both stay level. */
const tips = (side: number): Played => ({
	keys: [
		{ at: 0.6, to: [0, 0, 0] },
		{ at: 1.8, to: [0, side * 0.072, 0], way: "out" },
		{ at: 2.5, to: [0, side * 0.061, 0] },
	],
});
const coalOfPlants: Plays = {
	day: none,
	// (What the left one has more of shows over it once it is down.)
	...each("air", DAYS, (i) =>
		i
			? none
			: {
					about: [-0.27, 0.27, 0.03],
					keys: [
						{ at: 0, seen: false },
						{
							at: 2.6,
							to: [-0.05, 0.13, 0.02],
							seen: true,
							way: "jump",
						},
					],
				},
	),
	...each("bell", 2, () => none),
	"plants-0": none,
	"plants-1": none,
	more: none,
	post: stays,
	arm: {
		about: [0, 0.342, 0],
		keys: [
			{ at: 0.6, turn: 0 },
			{ at: 1.8, turn: -13, way: "out" },
			{ at: 2.5, turn: -11 },
		],
	},
	"dish-0": tips(-1),
	"dish-1": tips(1),
};

// --- three jars ---
const asSeen: Plays = { air: none };
const airShows: Plays = {
	air: {
		about: [0.18, 0.09, 0],
		keys: [
			{ at: 0.6, size: 0 },
			{ at: 2.2, size: 1, way: "out" },
		],
		breathes: { every: 3.4, by: 0.03 },
	},
};

/**
 * So many times as large as they are written here and in weighed.py: whoever stands behind the table has their arms over
 * the near half of it, and what is wider or deeper than this is where those are.
 */
const GLASSES = 0.66;
const PLANTS = 0.62;

// --- what they are ---
export const breathed = {
	coalfurnace: {
		version: 1,
		label: "炭の炉と、窓の柳",
		means:
			"A furnace of bricks with charcoal on it, before a wall with a window, and a twig of a willow in that; nobody can carry it, nor stand where it is",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"whether the charcoal burns down to a little ash in nine seconds once it has come open, and one sees nothing else (burns); or grains of air go out of it, over to the window and into the leaves (drifts)",
			usual: "burns",
			of: ["burns", "drifts"],
		},
		files: { burns: "coalfurnace", drifts: "coalfurnace" },
		plays: { burns: heapBurns, drifts },
		looksBack: true,
		size: [2.5, 2.1, 0.58],
		pages: {
			burns: { from: 0.3, to: 1.3, wide: 1.2 },
			drifts: { from: 0.75, to: 1.85, wide: 1.4 },
		},
		straight: 0.2,
	},
	mintglasses: {
		version: 2,
		label: "ミントとろうそく",
		means:
			"Two glasses turned over in a trough with water, a candle under each, for a table; nobody can carry it",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"what goes on once it has come open: both candles go out, by the fourth second (goes-out); or some days later, with a sprig of mint under the left one, both are lit again, and only that one goes on burning (days-later)",
			usual: "goes-out",
			of: ["goes-out", "days-later"],
		},
		files: {
			"goes-out": "mintglasses",
			"days-later": "mintglasses",
		},
		plays: {
			"goes-out": sized(goesOut, GLASSES),
			"days-later": sized(daysLater, GLASSES),
		},
		size: [0.607, 0.337, 0.264],
		straight: 0.08,
	},
	leafwater: {
		version: 1,
		label: "水の中の柳の葉",
		means:
			"A glass full of water, turned over in a bowl, with a twig of a willow in it, on a table of its own; nobody can carry it, nor stand where it is",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"whether the sun is on it, and bubbles rise from the leaves (in-sun); or a board is put before the sun in the first second, and they stop (in-shade)",
			usual: "in-sun",
			of: ["in-sun", "in-shade"],
		},
		files: { "in-sun": "leafwater", "in-shade": "leafwater" },
		plays: { "in-sun": inSun, "in-shade": inShade },
		size: [1.16, 1.34, 0.62],
		pages: { any: { from: 0.7, to: 1.34, wide: 0.9 } },
		straight: 0.5,
	},
	periwinkles: {
		version: 2,
		label: "閉じこめたツルニチニチソウ",
		means:
			"Two glasses that stand shut on a tray, for a table: with seven small plants in each; or the tray with a balance in place of them; nobody can carry it",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"what is seen once it has come open: the sun going over the plants six times in five seconds, the grains of air in the left glass going into its plants, which grow, while in the right one nothing changes (days); or the glasses put away, the coal of the plants from the left one on the left dish of a balance and that from the right one on the right, and the balance going down to the left, where grains of the air then show in the coal (coal)",
			usual: "days",
			of: ["days", "coal"],
		},
		files: { days: "periwinkles", coal: "periwinkles" },
		plays: { days: sized(sixDays, PLANTS), coal: sized(coalOfPlants, PLANTS) },
		size: [0.682, 0.409, 0.273],
		pages: { coal: { from: 0.06, to: 0.35, wide: 0.62 } },
		straight: 0.09,
	},
	threejars: {
		version: 1,
		label: "三つのびん",
		means:
			"Three jars on a small board, for a table: one with earth, one with water, and one that looks empty; nobody can carry it",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"whether the third is seen as everybody sees it (as-seen), or grains of air come to be seen in it once it has come open (air-shows)",
			usual: "as-seen",
			of: ["as-seen", "air-shows"],
		},
		files: { "as-seen": "threejars", "air-shows": "threejars" },
		plays: { "as-seen": asSeen, "air-shows": airShows },
		size: [0.56, 0.195, 0.2],
		straight: 0.12,
	},
} as const satisfies Record<string, Model>;
