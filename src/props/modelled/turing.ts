/** What the tale of the machine that takes itself for a person has. Metres of scripts/stage-props/turing.py, Y up. */
import type { V } from "../../algorithms/vector";
import { choices, from, hidden, till } from "./darwin";
import type { Model } from "./plans";
import type { Key, Played, Plays } from "./playing";

const moves = { version: 1, can: ["comeOpen"], straight: 0 } as const;
const board = { ...moves, size: [3.6, 2, 0.046] } as const;
const there: Played = { keys: [{ at: 0 }] };
/** Seen from the first to the second of each. */
const during = (...times: readonly (readonly [number, number])[]): Played => ({
	keys: [
		{ at: 0, seen: false },
		...times.flatMap(([start, end]): Key[] => [
			{ at: start, seen: true },
			{ at: end, seen: false },
		]),
	],
});
/** The same for all of these parts. */
const all = (names: readonly string[], played: Played): Plays =>
	Object.fromEntries(names.map((name) => [name, played]));
const row = (name: string, many: number) =>
	Array.from({ length: many }, (_, i) => `${name}-${i}`);
/** One after the other, every so many seconds. */
const inTurn = (
	names: readonly string[],
	since: number,
	every: number,
	till = Infinity,
) =>
	Object.fromEntries(
		names.map((name, i) => [
			name,
			till < Infinity
				? during([since + every * i, till])
				: from(since + every * i),
		]),
	);

const asked = row("q", 12);
const dots = row("dot", 3);
const slip: Record<string, Plays> = {
	asks: {
		...inTurn(asked, 2.6, 0.13),
		...inTurn(dots, 10.6, 0.8),
		...all(["answer", "proper", "marks"], hidden),
	},
	"off-by": {
		...all(dots, hidden),
		proper: from(4.6),
		marks: from(6),
	},
};

const played = row("mark", 5);
const game: Record<string, Plays> = {
	"plays-on": { squares: hidden, ...inTurn(played, 0.8, 1.3) },
	stops: { ...all(["squares", "mark-3", "mark-4"], hidden) },
	blank: all(["grid", ...played], hidden),
};

const SIDE = 0.37;
const rounds = ["round-2", "round-3", "round-4", "round-5"];
const figures = ["seven", "two", "four", "one"];
const byHand = ["here", "eye", "pencil"];
/** Along the squares: at `at` it goes on to the next. */
const along = (steps: readonly number[], first: Partial<Key> = {}): Played => ({
	keys: [
		{ at: 0, ...first },
		...steps.flatMap((at, i): Key[] => [
			{ at },
			{ at: at + 0.4, to: [SIDE * (i + 1), 0, 0], way: "soft" },
		]),
	],
});
const WRITES = [0.35, 1.75, 3.15];
const CLEARS = [8.8, 10, 11.2, 12.4];
const tape: Record<string, Plays> = {
	"by-hand": {
		...all([...rounds, "head", "stop", "card-a", "card-b"], hidden),
		here: along([10.6, 12.6]),
		eye: during([3.6, 6.6]),
		pencil: {
			keys: [
				{ at: 0, seen: false },
				{ at: 6.6, seen: true },
				...along([10.6, 12.6]).keys.slice(1),
			],
		},
		seven: till(8.6),
		two: from(9),
		four: from(11.8),
		one: from(13.8),
	},
	marks: {
		...all([...byHand, ...figures, "card-b"], hidden),
		...Object.fromEntries(
			rounds.slice(0, 3).map((name, i) => [name, from(WRITES[i]!)]),
		),
		head: along(WRITES.map((at) => at + 0.5)),
		stop: { with: "head", keys: from(5).keys },
	},
	swaps: {
		...all([...byHand, ...figures], hidden),
		"card-a": till(0.9),
		"card-b": {
			keys: [
				{ at: 0, seen: false, to: [0, 0.16, 0] },
				{ at: 1.3, seen: true },
				{ at: 1.8, to: [0, 0, 0], way: "out" },
			],
		},
		...Object.fromEntries(rounds.map((name, i) => [name, till(CLEARS[i]!)])),
		head: along(CLEARS.map((at) => at + 0.35)),
		stop: { with: "head", keys: from(13.6).keys },
	},
};

/** In the order of their parts. */
const LAMPS = [..."BDZGOWETR"];
const KEYS = [..."AYORIGB"];
/** Where the wheel that goes on at each key turns about. */
const WHEEL: V = [0.06, 0.913, -0.222];
/** Keys of the cipher machine and the lamps that answer, every so many seconds. */
function typing(
	keys: string,
	lamps: string,
	since: number,
	every: number,
): Plays {
	const at = (i: number) => since + every * i;
	return {
		...all(
			LAMPS.flatMap((it, i) => (lamps.includes(it) ? [] : [`lamp-${i}`])),
			hidden,
		),
		...Object.fromEntries(
			KEYS.filter((it) => keys.includes(it)).map((key) => [
				`key-${key}`,
				{
					keys: [
						{ at: 0 },
						...[...keys].flatMap((it, i): Key[] =>
							it === key
								? [
										{ at: at(i) - 0.12, to: [0, 0, 0] },
										{ at: at(i), to: [0, -0.012, 0] },
										{ at: at(i) + every * 0.6 },
										{ at: at(i) + every * 0.75, to: [0, 0, 0] },
									]
								: [],
						),
					],
				},
			]),
		),
		...Object.fromEntries(
			[...new Set(lamps)].map((lamp) => [
				`lamp-${LAMPS.indexOf(lamp)}`,
				{
					keys: [
						{ at: 0, seen: false },
						...[...lamps].flatMap((it, i): Key[] =>
							it === lamp
								? [
										{ at: at(i), seen: true },
										{ at: at(i) + every * 0.68, seen: false },
									]
								: [],
						),
					],
				},
			]),
		),
		"wheel-2": {
			about: WHEEL,
			keys: [
				{ at: 0, tip: 0 },
				...[...keys].flatMap((_, i): Key[] => [
					{ at: at(i) - 0.12, tip: (i * 360) / 26 },
					{ at: at(i), tip: ((i + 1) * 360) / 26 },
				]),
			],
		},
	};
}

const PITCH = 0.272;
const tries = row("hit", 3);
/** The word goes on by one after each of these seconds. */
const ON = [4.5, 6.7, 8.6];

/** Where the drums of the bombe that go round fastest are: the middle of each. */
const drums = Array.from({ length: 36 }, (_, i): V => [
	((i % 12) - 5.5) * 0.1625,
	1.835 - 0.6 * Math.floor(i / 12),
	0.383,
]);
const goRound = (seconds: number): Plays =>
	Object.fromEntries(
		drums.map((about, i) => [
			`mark-${i}`,
			{
				about,
				keys: [
					{ at: 0, turn: i * 47 },
					{ at: seconds, turn: i * 47 + seconds * 300 },
				],
			},
		]),
	);

const batches = row("batch", 11);
const lamps = row("count", 8);
const CRANK: V = [-0.62, 0.72, 0];
const pedals = (turns: number, till: number): Played => ({
	about: CRANK,
	keys: [{ at: 0 }, { at: till, turn: 360 * turns }],
});

/** Seen and not seen by turns, for as long as the machine is looked at. */
const blinks = (every: number, since: number): Played => ({
	keys: [
		{ at: 0 },
		...Array.from({ length: Math.floor(36 / every) }, (_, i) => ({
			at: since + every * i,
			seen: i % 2 === 1,
		})),
	],
});

/** A slip goes from where it lies to `to`, and is gone. */
const goes = (at: number, to: V, again = 0): Played => ({
	keys: [
		{ at: 0, seen: false },
		...(again ? [at, at + again, at + 2 * again] : [at]).flatMap(
			(begins): Key[] => [
				{ at: begins, seen: true, to: [0, 0, 0], way: "jump" },
				{ at: begins + 1.1, to, way: "soft" },
				{ at: begins + 1.3, seen: false },
			],
		),
	],
});
const letters = (since: number, again?: number): Plays => ({
	"ask-x": goes(since, [-0.5, 0.34, 0], again),
	"ask-y": goes(since, [0.5, 0.34, 0], again),
	"say-x": goes(since + 1.8, [0.48, -0.36, 0], again),
	"say-y": goes(since + 1.8, [-0.48, -0.36, 0], again),
});

const thirty = row("row", 3);
const thirtySix = [...thirty, "row-3"];
const seventyThree = [
	...thirtySix,
	"row-3-more",
	"row-4",
	"row-5",
	"row-6",
	"row-7",
];
const totals = ["many-30", "many-36", "many-73"];
const hundred = (rows: readonly string[], total: string): Plays =>
	all(
		[...seventyThree, ...totals].filter(
			(part) => part !== total && !rows.includes(part),
		),
		hidden,
	);

const talk = [...row("left", 4), ...row("right", 4)];

export const turing = {
	typedslip: {
		...board,
		size: [3.6, 2, 0.024],
		label: "文字だけの、足し算の質問と答え",
		means:
			"A strip of paper on which a sum is asked in type, and an answer that is a hundred too low",
		...choices(
			"typedslip",
			"the sum is asked and nobody answers, or the answer is held against the right one",
			slip,
		),
		pages: { "off-by": { from: 0, to: 1.2, wide: 2.8 } },
	},
	gridgame: {
		...moves,
		label: "学校の机の、本とまるばつゲーム",
		means:
			"A desk at a school with a French book on it and beside it a game of noughts and crosses",
		size: [1.16, 0.81, 0.62],
		straight: 0.75,
		...choices(
			"gridgame",
			"marks are put into it by turns, it stays as it was left, or the paper has squares and nothing on it",
			game,
		),
	},
	squaretape: {
		...board,
		size: [3.6, 2, 0.032],
		label: "ますめの紙と、その上を動く機械",
		means:
			"Squares in a row: somebody looks, writes and goes on by one, or a machine does so by what is on its card",
		...choices(
			"squaretape",
			"a person's eye and pencil do it, the machine writes three rounds and stops at the fourth, or it has another card and clears them",
			tape,
		),
		pages: { any: { from: 0, to: 1.5, wide: 3.4 } },
	},
	enigmabox: {
		...moves,
		label: "暗号機エニグマ",
		means:
			"The cipher machine Enigma, twice as large as it was, on a table: keys, a lamp for each letter, wheels",
		size: [0.86, 1.2, 0.74],
		straight: 0.55,
		pages: { any: { from: 0.8, to: 1.02, wide: 0.9 } },
		...choices(
			"enigmabox",
			"one key is pressed five times and five lamps answer, or six keys give a word",
			{
				"same-key": typing("AAAAA", "BDZGO", 3, 1.2),
				reads: typing("YORIGB", "WETTER", 1.6, 1),
			},
		),
	},
	cribslide: {
		...board,
		size: [3.6, 2, 0.03],
		label: "暗号と、その下でずらす言葉",
		means:
			"Twelve letters of a cipher, and a word that is moved along under them until no letter is over the same",
		plays: {
			"": {
				word: {
					keys: [
						{ at: 0 },
						...ON.flatMap((at, i): Key[] => [
							{ at },
							{ at: at + 0.5, to: [PITCH * (i + 1), 0, 0], way: "soft" },
						]),
					],
				},
				[tries[0]!]: during([0.3, 4.4]),
				[tries[1]!]: during([5.4, 6.6]),
				[tries[2]!]: during([7.5, 8.5]),
				fits: from(9.6),
			},
		},
	},
	bombewall: {
		...moves,
		label: "暗号を調べる機械、ボンブ",
		means:
			"The bombe of 1940, as large as it was: a hundred and eight drums in three banks, of which the uppermost go round",
		size: [2.107, 1.99, 0.689],
		straight: 0.1,
		...choices(
			"bombewall",
			"it runs, or it comes to a stop and its lamp is lit",
			{
				runs: { ...goRound(40), lamp: hidden },
				stops: { ...goRound(1.1), lamp: from(1.2) },
			},
		),
	},
	sievegrid: {
		...board,
		size: [3.6, 2, 0.022],
		label: "消していくます",
		means:
			"Hundreds of squares, of which one lot after another goes out until three are left",
		plays: {
			"": {
				...Object.fromEntries(
					batches.map((name, i) => [name, till(0.8 + 0.8 * i)]),
				),
				found: from(9.6),
			},
		},
	},
	chaincount: {
		...board,
		size: [3.6, 2, 0.038],
		label: "自転車の鎖と、回った数",
		means:
			"The pedals, the chain and the back wheel of a bicycle, and a lamp for each turn",
		...choices(
			"chaincount",
			"at the last lamp the chain comes off, or one stops before it",
			{
				"comes-off": {
					cog: pedals(8, 7.6),
					...inTurn(lamps, 0.95, 0.95),
					tight: till(7.6),
					loose: from(7.6),
					held: hidden,
				},
				"stops-before": {
					cog: pedals(2, 1.9),
					...all(lamps.slice(0, 5), there),
					"count-5": from(0.95),
					"count-6": from(1.9),
					"count-7": hidden,
					loose: hidden,
					held: from(3.4),
				},
			},
		),
	},
	tubemachine: {
		...moves,
		label: "マンチェスターの、始めの計算機",
		means:
			"The machine of Manchester of 1948: racks of valves, and a round tube on which points of light stand in rows",
		size: [4.463, 2.148, 0.492],
		straight: 0.1,
		pages: { any: { from: 1, to: 1.68, wide: 0.9 } },
		plays: {
			"": {
				"dots-1": blinks(0.9, 0.5),
				"dots-2": blinks(1.3, 0.8),
				"dots-3": blinks(0.7, 1.1),
			},
		},
	},
	newssheet: {
		...moves,
		label: "返事ののった新聞",
		means:
			"A page of a newspaper of June 11, 1949, with a picture of the machine and what was said about it; it bears no paper's name",
		size: [1.434, 1.92, 0.026],
		pages: {
			headline: { from: 1.08, to: 1.92, wide: 1.4 },
			quote: { from: 0.32, to: 1.16, wide: 1.4 },
		},
		...choices("newssheet", "its top, or what was said, set off", {
			headline: { said: hidden },
			quote: { said: from(0.7) },
		}),
	},
	gamerooms: {
		...board,
		version: 2,
		label: "三人で遊ぶ、当てっこのゲーム",
		means:
			"Two rooms cut open: in one two are asked, X and Y, and in the other sits whoever asks them, by typed slips",
		// (From near: the room of those who answer.)
		pages: { any: { from: 0.75, to: 2.3, wide: 5 } },
		...choices(
			"gamerooms",
			"a man and a woman, a machine taking the man's place beside the woman, or a machine and a person",
			{
				people: {
					...all(["one", "engine", "likeness"], hidden),
					mask: from(7.6),
					...letters(1, 4.4),
				},
				"machine-in": {
					man: hidden,
					woman: till(0),
					mask: till(0),
					one: from(0),
					likeness: from(0),
					...letters(0.6, 4.4),
				},
			},
		),
	},
	fairrace: {
		...board,
		label: "美人コンテストと、かけっこ",
		means:
			"A machine that has not won a contest of beauty, or a man who runs against an aeroplane",
		...choices("fairrace", "the contest, or the race", {
			contest: {
				...all(["field", "runner", "plane"], hidden),
				out: from(3),
			},
			race: {
				...all(["show", "first", "machine", "out"], hidden),
				runner: {
					keys: [{ at: 0.4 }, { at: 8, to: [0.5, 0, 0] }],
					breathes: { every: 0.42, by: 0.015 },
				},
				plane: { keys: [{ at: 0.4 }, { at: 4, to: [0.9, 0, 0], way: "soft" }] },
			},
		}),
	},
	hundredsquares: {
		...board,
		version: 2,
		size: [3.6, 2, 0.024],
		label: "百回のうちの、見まちがえた数",
		means:
			"A hundred squares, of which as many are lit as took the machine for a person",
		...choices(
			"hundredsquares",
			"thirty as a predicted minimum, or seventy-three and thirty-six as results in separate conditions",
			{
				"thirty-wrong": hundred(thirty, "many-30"),
				"seventy-three-then-thirty-six": {
					...all([...seventyThree.slice(thirtySix.length), "many-73"], till(0)),
					"many-30": hidden,
					"many-36": from(0),
				},
			},
		),
	},
	chatpair: {
		...board,
		size: [3.6, 2, 0.053],
		label: "二つの相手との、文字の会話",
		means:
			"Two talks in type side by side, of which one is with a machine and one with a person",
		...choices(
			"chatpair",
			"both go on, or the left one is taken and it is seen who was who",
			{
				both: {
					...Object.fromEntries(
						talk.map((name, i) => [
							name,
							from(0.6 + 1.5 * (i % 4) + (i > 3 ? 0.5 : 0)),
						]),
					),
					...all(["machine", "one", "pick"], hidden),
				},
				chosen: {
					pick: from(1.2),
					"hidden-left": till(3.8),
					"hidden-right": till(4.6),
					machine: from(3.8),
					one: from(4.6),
				},
			},
		),
	},
	foretold: {
		...board,
		size: [3.6, 2, 0.032],
		label: "予言する機械と、反対のことをする機械",
		means:
			"One machine says whether the other will stop (a red square) or go on (an arrow); the other hears it and does the opposite, twice",
		plays: {
			"": {
				unsaid: till(0.6),
				"says-stop": during([0.8, 5]),
				"does-go": during([3, 5]),
				"says-go": from(5.4),
				"does-stop": from(6.8),
				told: during([1.8, 5], [6, 60]),
				wrong: during([3.8, 5], [7.6, 60]),
			},
		},
	},
	seachart: {
		...board,
		label: "船のならぶ、海の地図",
		means:
			"Papers go from a German ship to a British one; after that, on a chart, six ships that carry goods go round three submarines",
		size: [3.6, 2, 0.05],
		plays: {
			"": {
				taken: till(0.2),
				straight: till(2.4),
				round: from(1.6),
				convoy: {
					keys: [
						{ at: 0 },
						{ at: 2.4 },
						{ at: 3.2, to: [0.34, 0.6, 0], way: "in" },
						{ at: 4, to: [0.86, 0.87, 0] },
						{ at: 5, to: [1.46, 0.86, 0] },
						{ at: 6, to: [1.94, 0.64, 0], way: "out" },
					],
				},
			},
		},
	},
	tablemic: {
		version: 1,
		label: "放送のマイク",
		means:
			"A microphone of the wireless of about 1950, on its foot, for a table",
		can: [],
		size: [0.16, 0.332, 0.16],
	},
} as const satisfies Record<string, Model>;
