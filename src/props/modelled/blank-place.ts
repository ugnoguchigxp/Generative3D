/** Cards, a calendar and two rooms: what else goes with ./mendeleev.ts. Metres of scripts/stage-props/blank_place.py, Y up. */
import type { V } from "../../algorithms/vector";
import { atHand } from "./at-hand";
import { choices, from } from "./darwin";
import type { Model } from "./plans";
import type { Played, Plays } from "./playing";

const moves = { version: 1, can: ["comeOpen"], straight: 0 } as const;
/** Seen with the floor before it: what is said is written there, and not over the lowest row. */
const board = {
	...moves,
	size: [3.6, 2, 0.046],
	pages: { any: { from: -0.3, to: 2, wide: 3.6 } },
} as const;
const gone: Played = { keys: [{ at: 0, seen: false }] };
const until = (at: number): Played => ({
	keys: [{ at: 0 }, { at, seen: false }],
});
/** It comes from before its place, larger, and goes in. */
const seats = (about: V, at: number): Played => ({
	about,
	keys: [
		{ at: 0, seen: false, to: [0, 0.2, 0.25], size: 1.28 },
		{ at, seen: true },
		{ at: at + 0.55 },
		{ at: at + 1, to: [0, 0, 0], size: 1, way: "in" },
	],
});

/** The cards by their files' names, the lightest first; they lie there as they do once they are folded. */
const ROW = "Li Be B C N O F Na Mg Al Si P S Cl K".split(" ");
const [STEP, COLUMN, LINE] = [0.236, 0.46, 0.61];
const folded = (i: number): V => [
	-1.38 + COLUMN * (i % 7),
	1.61 - LINE * Math.floor(i / 7),
	0,
];
/** From there to where it lies in one line. */
const inLine = (i: number): V => {
	const [x, y] = folded(i);
	return [-1.652 + STEP * i - x, 1 - y, 0];
};
/** Laid out one after the other; then the three that are alike get up as they are named. */
const SAME = { 0: 7.2, 7: 18.5, 14: 37.4 } as Readonly<Record<number, number>>;
const line: Plays = {
	bands: gone,
	"hop-0": from(17.4),
	"hop-1": from(36.8),
	...Object.fromEntries(
		ROW.map((name, i) => {
			const at = 0.7 + i * 0.26;
			const up = SAME[i];
			const own = inLine(i);
			return [
				name,
				{
					about: folded(i),
					keys: [
						{ at: 0, seen: false, to: [own[0], own[1] + 0.12, 0] },
						{ at, seen: true },
						{ at: at + 0.22, to: own, way: "out" },
						...(up === undefined
							? []
							: [
									{ at: up },
									{ at: up + 0.35, size: 1.16, way: "out" } as const,
								]),
					],
				} satisfies Played,
			];
		}),
	),
};
const folds: Plays = {
	bands: from(5),
	"hop-0": gone,
	"hop-1": gone,
	...Object.fromEntries(
		ROW.map((name, i) => {
			const at = 1.6 + Math.floor(i / 7) * 0.8 + (i % 7) * 0.05;
			return [
				name,
				{
					keys: [
						{ at, to: inLine(i) },
						{ at: at + 0.9, to: [0, 0, 0], way: "out" },
					],
				} satisfies Played,
			];
		}),
	),
};

/** Two places further to the left: under those that they are not like. */
const packed: V = [-1.14, 0, 0];
const known = { gallium: gone, germanium: gone };
const closed = { "empty-al": gone, "empty-si": gone, ask: gone };
const comes = (at: number, wait: number): Played => ({
	keys: [
		{ at: 0, seen: false, to: [-0.5, 0, 0] },
		{ at, seen: true },
		...(wait ? [{ at: at + wait }] : []),
		{ at: at + wait + 0.6, to: packed, way: "out" },
	],
});

/** All three go two places on together, and stay a little low until each is named and goes in. */
const slides = (at: number): Played => ({
	keys: [
		{ at: 0.5, to: packed },
		{ at: 1.3, to: [0, -0.07, 0], way: "out" },
		{ at },
		{ at: at + 0.3, to: [0, 0, 0], way: "in" },
	],
});

/** How long it goes on in the water, from the second that it is let go. */
const FIZZES = 12;
/** Each bubble comes up beside the metal, once in so many seconds. */
const bubble = (
	i: number,
	drops: number,
	every: number,
	high: number,
): Played => {
	const first = drops + 0.4 + (every * ((i * 3) % 7)) / 7;
	const turn = (2 * Math.PI * i) / 7;
	return {
		with: "metal",
		about: [0.026 * Math.cos(turn), 0.886, -0.026 * Math.sin(turn)],
		keys: [
			{ at: 0, seen: false, size: 0.2 },
			...Array.from({ length: Math.floor(FIZZES / every) }, (_, n) => {
				const at = first + n * every;
				return [
					{ at, seen: true, size: 0.2, to: [0, 0, 0], way: "jump" },
					{ at: at + every * 0.55, size: 1, way: "out" },
					{ at: at + every * 0.92, size: 0.5, to: [0, high, 0], way: "in" },
				] as const;
			}).flat(),
			{ at: drops + 0.5 + FIZZES + every, seen: false },
		],
	};
};
/** Tongs let it go into the water; the softer it is, the more it is driven about by what comes off it. */
const fizzing = (
	name: "lithium" | "sodium" | "potassium",
	every: number,
	{ about, step, drops }: { about: number; step: number; drops: number },
): Plays => {
	const names = { lithium: gone, sodium: gone, potassium: gone };
	const { [name]: _own, ...others } = names;
	return {
		...others,
		metal: {
			keys: [
				{ at: 0, to: [0, 0.075, 0] },
				{ at: drops },
				{ at: drops + 0.16, to: [0, 0, 0], way: "in" },
				...Array.from({ length: Math.ceil(FIZZES / step) }, (_, n) => ({
					at: drops + 0.16 + (n + 1) * step,
					to: [
						about * Math.sin(n * 2.4),
						0,
						about * 0.7 * Math.cos(n * 1.7),
					] as const satisfies V,
					spin: n * 47,
				})),
			],
		},
		ripple: { ...from(drops + 0.16), with: "metal" },
		tongs: {
			keys: [
				{ at: drops },
				{ at: drops + 0.3, to: [0.03, 0.03, 0], way: "out" },
				{ at: drops + 0.9, to: [0.3, 0.2, 0], way: "in" },
				{ at: drops + 0.95, seen: false },
			],
		},
		...Object.fromEntries(
			[0, 1, 2, 3, 4, 5, 6].map((i) => [
				`bubble-${i}`,
				bubble(i, drops, every, 0.03 + about * 0.3),
			]),
		),
		flame:
			name === "potassium"
				? {
						with: "metal",
						about: [0, 0.89, 0],
						keys: [
							{ at: 0, seen: false, size: 0.2 },
							{ at: drops + 3.5, seen: true, size: 0.2 },
							{ at: drops + 3.9, size: 1, way: "out" },
						],
						breathes: { every: 0.31, by: 0.16 },
					}
				: gone,
	};
};

export const blankPlace = {
	...atHand,
	elementrows: {
		...board,
		size: [3.6, 2, 0.03],
		label: "軽い順の元素の札十五枚",
		means:
			"The fifteen lightest elements known in 1869 but hydrogen, as cards, each family in its own colour, in one line or folded by sevens",
		...choices(
			"elementrows",
			"lay them in one line and count seven twice, or fold the line so that like stands under like",
			{ seven: line, folds },
		),
	},
	elementgap: {
		...board,
		size: [3.6, 2, 0.028],
		label: "空いたマスが二つある表",
		means:
			"Two rows of the table: zinc, arsenic and those after it under the light ones, with two empty places once like is under like",
		...choices(
			"elementgap",
			"put them close, move three of them two places on, wait, or fill one place and then the other",
			{
				packed: {
					...known,
					...closed,
					arsenic: comes(3.2, 2.7),
					selenium: comes(10, 0),
					bromine: comes(10.4, 0),
				},
				shifts: {
					...known,
					ask: gone,
					arsenic: slides(1.7),
					selenium: slides(4),
					bromine: slides(7.2),
					"empty-al": from(1.3),
					"empty-si": from(1.3),
				},
				waits: { ...known, ask: { keys: [{ at: 0 }] } },
				"seat-ga": { germanium: gone, gallium: seats([-0.855, 0.525, 0], 1.2) },
				"seat-ge": { germanium: seats([-0.285, 0.525, 0], 1.8) },
			},
		),
	},
	elementcross: {
		...board,
		size: [3.6, 2, 0.036],
		label: "空いたマスの、上下と左右",
		means:
			"An empty place with aluminium above, indium below, zinc to the left and arsenic beyond another empty one to the right",
		...choices(
			"elementcross",
			"look at it from all four sides, or see what the middle of two says and what all four say",
			{
				around: {
					middle: gone,
					whole: gone,
					weighed: gone,
					down: from(3.7),
					up: from(5.4),
					right: from(7.2),
					left: from(10.9),
				},
				middle: {
					ask: until(7.3),
					down: from(3.5),
					up: from(4.2),
					middle: {
						keys: [
							{ at: 0, seen: false },
							{ at: 7.3, seen: true },
							{ at: 11.7, seen: false },
						],
					},
					right: from(8.9),
					left: from(9.5),
					whole: from(11.7),
					weighed: from(0.4),
				},
			},
		),
	},
	atomroom: {
		...board,
		size: [3.6, 2, 0.026],
		label: "原子の重さと、場所の広さ",
		means:
			"The weight of an atom and the room that as many of them take up, for zinc, arsenic and what is between them",
		plays: {
			"": {
				"zinc-weight": from(4.6),
				"arsenic-weight": from(5.3),
				"wanted-weight": from(6.4),
				"zinc-room": from(12.2),
				"arsenic-room": from(13.8),
				"wanted-room": from(16.1),
			},
		},
	},
	tornmonth: {
		...board,
		size: [3.6, 2, 0.03],
		label: "十五日のところが破れたカレンダー",
		means:
			"A month that begins on a Wednesday, whole or with the fifteenth torn out",
		...choices(
			"tornmonth",
			"the whole month, or one with a day torn out and rings about its four neighbours, which is there again once it comes open",
			{
				whole: { hole: gone, marks: gone, answer: gone },
				guess: { answer: from(1.2), fifteen: gone },
			},
		),
	},
	monthstand: {
		...moves,
		label: "机に立てるカレンダー",
		means:
			"A month on two feet for a table; a slip of paper with a question mark goes over the fifteenth",
		size: [0.488, 0.31, 0.15],
		straight: 0.05,
		plays: {
			"": {
				slip: {
					keys: [
						{ at: 0, seen: false, to: [0.02, 0.03, 0.12] },
						{ at: 0.4, seen: true },
						{ at: 1.1, to: [0, 0, 0], way: "in" },
					],
				},
			},
		},
	},
	cheeseshelf: {
		version: 1,
		can: [],
		straight: 0.1,
		label: "大きなチーズの棚",
		means:
			"A rack in the snow with a dozen large round cheeses, one of them cut",
		size: [2.16, 1.9, 0.9],
	},
	wantedsheet: {
		...board,
		size: [3.6, 2, 0.026],
		label: "エカアルミニウムの人相書き",
		means:
			"What is known of a metal that nobody has seen: a lump with a question mark, its name and three signs",
		...choices(
			"wantedsheet",
			"write down its name and the three signs one after the other, or tick off the two that are so",
			{
				written: {
					named: from(4.4),
					melts: from(12.5),
					rusts: from(14.2),
					"about-six": from(19.6),
					exactly: gone,
					"mark-0": gone,
					"mark-1": gone,
				},
				checks: {
					"about-six": gone,
					"mark-0": from(0.2),
					"mark-1": from(2.7),
				},
			},
		),
	},
	oreheap: {
		version: 1,
		can: [],
		straight: 0.9,
		label: "二箱の鉱石と、小皿の一つぶ",
		means:
			"Fifty-two kilograms of blende in two crates on a bench, and before them a dish with next to nothing in it",
		size: [1.7, 0.92, 0.98],
	},
	bookcase: {
		version: 2,
		can: [],
		label: "書斎の本棚",
		means:
			"Shelves full of old books and papers, for the wall of a study; open to the side of whoever it is turned to (`begins.faces`); nobody can carry it",
		size: [1.72, 2.1, 0.37],
		// (Away from the wall that is behind its mark, as in scripts/stage-props/blank_place.py.)
		ahead: -0.28,
		bulks: [
			{ from: [-0.675, 0.185, -0.28], to: [0.675, 0.185, -0.28], round: 0.185 },
		],
	},
	fourstuffs: {
		version: 1,
		can: [],
		straight: 0.9,
		label: "鉄、銅、金と、空気の入ったびん",
		means:
			"Iron nails, a coil of copper wire, a gold ring and a corked flask with nothing but air in it, on a cloth, for a table",
		size: [0.48, 0.12, 0.208],
	},
	tablescope: {
		...moves,
		label: "机の上の分光器",
		means:
			"A cup of what came of the ore, a spark over it and a spectroscope, for a table, its eyepiece toward whoever is behind it (`look-into`): the spark is there once it comes open",
		size: [0.82, 0.48, 0.52],
		peeps: [0, 0.4, -0.2],
		plays: { "": { spark: from(0.5) } },
	},
	atomweights: {
		...moves,
		size: [1.872, 1.04, 0.012],
		straight: 0,
		pages: { any: { from: 0, to: 1.04, wide: 2.35 } },
		label: "水素一つを一とした、原子の重さ",
		means:
			"How heavy an atom of hydrogen, of carbon and of iron is, as one block, twelve and fifty-six of them",
		plays: {
			"": { hydrogen: from(0.9), carbon: from(3.6), iron: from(4.9) },
		},
	},
	waterscale: {
		...board,
		size: [3.6, 2, 0.03],
		straight: 0,
		pages: {
			any: { from: -0.3, to: 2, wide: 3.6 },
			agree: { from: 0, to: 1.92, wide: 2.3 },
		},
		label: "水の何倍かの物差し",
		means:
			"A rule from four to seven times as heavy as water: what was weighed, 4.7, and what was written without a look at it, 5.9; or, besides, 5.5 and 6.2; or the last two, 5.90 and 5.97",
		...choices(
			"waterscale",
			"mark the two numbers one after the other, or show how the next ones are scattered, or that the last two agree",
			{
				two: {
					weighed: from(1.6),
					foretold: from(4.6),
					low: gone,
					high: gone,
					once: gone,
					twice: gone,
				},
				scattered: {
					low: from(0.6),
					high: from(1.8),
					once: gone,
					twice: gone,
				},
				agree: {
					weighed: gone,
					low: gone,
					high: gone,
					once: from(0.2),
					twice: from(2.2),
				},
			},
		),
	},
	fizzbowl: {
		...moves,
		label: "やわらかい金属を入れた水の鉢",
		means:
			"A bowl of water on a bench with its name on it, over which tongs hold a soft metal; let go, it fizzes: lithium quietly, sodium faster and all about, potassium with a violet flame",
		size: [0.74, 1.23, 0.56],
		straight: 0.42,
		pages: { any: { from: 0.74, to: 1.02, wide: 0.52 } },
		...choices("fizzbowl", "which of the three metals is in it", {
			lithium: fizzing("lithium", 1.1, {
				about: 0.012,
				step: 1.2,
				drops: 4.9,
			}),
			sodium: fizzing("sodium", 0.6, {
				about: 0.06,
				step: 0.55,
				drops: 3.1,
			}),
			potassium: fizzing("potassium", 0.5, {
				about: 0.07,
				step: 0.5,
				drops: 2.8,
			}),
		}),
	},
	foilandlump: {
		version: 1,
		can: [],
		label: "紙のようなアルミと、くだけたヒ素",
		means:
			"On a bench with their names on it, aluminium foil as thin as paper and a grey lump of arsenic that a hammer has broken",
		size: [1.64, 0.931, 0.572],
		straight: 0.75,
		pages: { any: { from: 0.44, to: 1, wide: 1.6 } },
	},
	everless: {
		...moves,
		label: "分けるたびに減っていく、四つの入れ物",
		means:
			"A large flask, a smaller one, a small one and a dish with a drop in it, on a bench, one after the other: what is left of the ore each time it is parted",
		size: [2.36, 1.1, 0.52],
		pages: { any: { from: 0.55, to: 1.12, wide: 2.2 } },
		plays: {
			"": {
				"part-1": from(1.4),
				"part-2": from(2.4),
				"part-3": from(3.9),
			},
		},
	},
	raycompare: {
		...board,
		size: [3.6, 2, 0.036],
		label: "前にかいた線の絵と、見えた光",
		means:
			"The lines of light that he had drawn before and, below, those that he sees now: one more is there, a violet one; its name comes last",
		plays: {
			"": { seen: from(5.5), violet: from(8.3), name: from(19.9) },
		},
	},
	graindish: {
		version: 1,
		can: [],
		straight: 1,
		label: "時計皿の上の、小さな銀色のかけら",
		means:
			"A grain of silver metal on a watch-glass with a pair of tweezers beside it, for a table",
		size: [0.2, 0.021, 0.13],
	},
	photoboard: {
		...moves,
		label: "四枚の写真をはった黒い台紙",
		means:
			"Four photographs of chemists on a black mount for a table; a frame goes round the small one above in the middle",
		size: [0.52, 0.34, 0.21],
		straight: 0.1,
		plays: { "": { ring: from(1.3) } },
	},
} as const satisfies Record<string, Model>;
