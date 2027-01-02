/** What the tale of the ring with a cross in it has (scripts/stage-props/kaitai.py), and what of it is seen when: a book that nobody could read, and what those who read it wrote and saw before them. Numbers and names alone, by the second (./playing.ts). */
import type { V } from "../../algorithms/vector";
import type { Model } from "./plans";
import type { Key, Played, Plays } from "./playing";

const gone: Played = { keys: [{ at: 0, seen: false }] };
const there: Played = { keys: [{ at: 0 }] };
const from = (at: number, till?: number): Played => ({
	keys: [
		{ at: 0, seen: false },
		{ at, seen: true, way: "jump" },
		...(till === undefined
			? []
			: [{ at: till, seen: false, way: "jump" } satisfies Key]),
	],
});
const till = (at: number): Played => ({
	keys: [{ at: 0 }, { at, seen: false, way: "jump" }],
});
const row = (name: string, many: number, each: (i: number) => Played): Plays =>
	Object.fromEntries(
		Array.from({ length: many }, (_, i) => [`${name}-${i}`, each(i)]),
	);

// --- the open book: its left page is one of three ---
const closed: Plays = {
	left: gone,
	line: there,
	"line-lit": gone,
	lines: gone,
	figure: gone,
	...row("organ", 4, () => gone),
	...row("pair", 3, () => gone),
};
const still: Plays = { ...closed, left: there };
const oneLine: Plays = { ...still, "line-lit": from(0.5) };
const organs: Plays = {
	...closed,
	lines: there,
	...row("organ", 4, (i) => from(0.6 + i * 0.7)),
};
const letters: Plays = {
	...closed,
	figure: there,
	...row("pair", 3, (i) => from(0.8 + i * 1.3)),
};

// --- two pictures of the same: which is right ---
const both = (leaf: (i: number) => Played, lobe: (i: number) => Played) => ({
	...row("leaf", 6, leaf),
	...row("lobe", 7, lobe),
});
const whichOne: Plays = {
	frame: gone,
	crossed: gone,
	...both(
		(i) => from(1.9 + i * 0.32, 4.6),
		(i) => from(i < 3 ? 5.8 + i * 0.27 : 7.05 + (i - 3) * 0.2, 9),
	),
};
const rightOne: Plays = {
	...both(
		() => gone,
		() => gone,
	),
	crossed: from(4.2),
	frame: from(1.9),
};

// --- the paper with its marks ---
const MARKS = 24;
/** They come slowly at first, and then faster and faster. */
const comes = (i: number) => 0.3 + 4.6 * (1 - (1 - i / (MARKS - 1)) ** 1.9);
const marks = (each: (i: number) => Played): Plays =>
	Object.fromEntries(
		Array.from({ length: MARKS - 1 }, (_, i) => [`mark-${i + 1}`, each(i + 1)]),
	);
/** Drawn large, so that all see what it is, and then it lies on its word. */
const drawn = (at: number, turn: number): Played => ({
	about: [0.115, 1.054, 0],
	keys: [
		{ at: 0, seen: false, size: 4.2, turn },
		{ at, seen: true, size: 4.2, turn, way: "jump" },
		{ at: at + 0.4, size: 4.2, turn: 0, way: "out" },
		{ at: 5.4, size: 4.2 },
		{ at: 6.3, size: 1, way: "out" },
	],
});
const noSign: Plays = { slip: gone, moon: gone, spring: gone };
const firstMark: Plays = {
	"first-ring": drawn(0.9, -60),
	"first-cross": drawn(1.95, 45),
	...marks(() => gone),
	found: gone,
	...noSign,
};
/** After the first there is time to say what it is called. Then one comes each time that somebody says it, and then all. */
const CALLED = [16.9, 20.3, 22.6, 24.5];
const LATER = 26.7;
const manyMarks: Plays = {
	...firstMark,
	...marks((i) => from(CALLED[i - 1] ?? LATER + comes(i - CALLED.length))),
};
const fewerMarks: Plays = {
	...manyMarks,
	"first-ring": there,
	"first-cross": there,
	found: from(5.9),
	// (Those that came last go first: one or two, and then many.)
	...marks((i) => till(0.4 + 5.1 * ((MARKS - i) / MARKS) ** 0.7)),
};
const lastMark: Plays = {
	...firstMark,
	"first-ring": till(0.6),
	"first-cross": till(0.6),
	found: there,
	slip: from(0.6),
	moon: from(2.9),
	spring: from(6.1),
};

// --- a boat on the sea, with nothing to steer it by ---
const rides = (by: number, every: number, about: V = [0, -2.4, 0]): Played => ({
	about,
	keys: [{ at: 0 }],
	sways: { every, by },
});
const adrift: Plays = {
	"wave-0": rides(1.3, 5.2),
	"wave-1": rides(-1.6, 4.4),
	"wave-2": rides(1.9, 3.7),
	"wave-3": rides(-2.2, 3.1),
	boat: { ...rides(7, 3.3, [0.05, 0.42, 0]), with: "wave-1" },
};

// --- three things that have one thing in common ---
const CUT = 1.3;
/** When the leaves are swept together, after the branch was cut. */
const SWEPT = 4.2;
/** Where each of them lies before that: to the side, and towards those who watch (BITS in the script that builds it). */
const bits = [
	[-0.4, 0.2],
	[-0.16, 0.23],
	[0.04, 0.1],
	[0.2, 0.22],
	[0.36, 0.06],
	[0.46, 0.21],
] as const;
const unlit = row("lit", 3, () => gone);
const clues: Plays = {
	...unlit,
	branch: {
		about: [-0.86, 1.03, 0.2],
		keys: [
			{ at: 0 },
			{ at: CUT },
			{ at: CUT + 0.75, to: [-0.05, -0.42, 0.05], turn: -58, way: "in" },
			{ at: CUT + 1.3, to: [-0.05, -0.42, 0.05], turn: -58 },
			{ at: CUT + 1.32, seen: false, way: "jump" },
		],
	},
	// (It heals: what is about the cut gets to stand out.)
	lip: {
		about: [-0.76, 0.95, 0.055],
		keys: [
			{ at: 0, seen: false, size: [0.7, 0.7, 0.2] },
			{ at: CUT + 0.4, seen: true, size: [0.7, 0.7, 0.2], way: "jump" },
			{ at: CUT + 2.6, size: 1, way: "out" },
		],
	},
	mound: {
		about: [0, 0.48, 0],
		keys: [
			{ at: 0, seen: false, size: 0.2 },
			{ at: SWEPT + 0.5, seen: true, size: 0.2, way: "jump" },
			{ at: SWEPT + 3, size: 1, way: "out" },
		],
	},
	broom: {
		about: [0.16, 0.5, -0.2],
		keys: [
			{ at: 0, to: [0.3, 0, 0], turn: 6 },
			{ at: SWEPT, to: [0.3, 0, 0], turn: 6 },
			...[0.02, 0.24, 0, 0.18, 0].map((x, i) => ({
				at: SWEPT + 0.6 * (i + 1),
				to: [x, 0, 0] as V,
				turn: i % 2 ? 6 : -8,
				way: "out" as const,
			})),
			{ at: SWEPT + 3.4, to: [0, 0, 0], turn: 0 },
		],
	},
	...row("bit", bits.length, (i) => {
		const [x, z] = bits[i]!;
		const at = SWEPT + 0.3 + i * 0.28;
		return {
			keys: [
				{ at: 0 },
				{ at },
				{ at: at + 0.55, to: [-0.8 * x, 0.03, -0.7 * z], way: "in" },
				{ at: at + 0.57, seen: false, way: "jump" },
			],
		};
	}),
};
const tellsNose: Plays = {
	branch: gone,
	...row("bit", bits.length, () => gone),
	"lit-0": from(0.4),
	"lit-1": from(1.2),
	"lit-2": from(2.4),
};
// --- the first letters, one after the other, for as long as one writes ---
const letterByLetter: Plays = row("abc", 8, (i) => from(0.9 + i * 0.78));
// --- a line of which only two words are known ---
const UNCOVERS = [0.4, 1.2, 2];
const uncovered: Plays = {
	...row("hide", 3, (i) => till(UNCOVERS[i]!)),
	...row("lit", 3, (i) => from(UNCOVERS[i]!)),
};
const gnaws: Plays = {
	head: {
		about: [0.096, 0.1, 0],
		keys: [{ at: 0 }],
		sways: { every: 0.3, by: 5 },
	},
};

// --- what words became ---
const became: Plays = {
	...row("word", 4, (i) => from([3.5, 14.7, 35.95, 46.7][i]!)),
	...row("became", 4, (i) => from([9.5, 33.8, 36.5, 47.6][i]!)),
};
const fourWords: Plays = {
	...row("word", 4, () => there),
	...row("became", 4, () => there),
};

// --- written over and over ---
const lands = (at: number, high = 0.16): Played => ({
	keys: [
		{ at: 0, seen: false, to: [0, high, 0] },
		{ at, seen: true, to: [0, high, 0], way: "jump" },
		{ at: at + 0.16, to: [0, 0, 0], way: "in" },
	],
});
const piles: Plays = row("sheaf", 11, (i) =>
	i ? lands(0.2 + i * 0.2) : there,
);
const books: Plays = row("book", 5, (i) => lands(0.3 + i * 0.45, 0.24));

/** A thin skin, that goes as far as there is water. */
const wide = 8.5;
const spreads: Plays = {
	drop: {
		keys: [
			{ at: 0 },
			{ at: 0.5 },
			{ at: 0.9, to: [0, -0.7, 0], way: "in" },
			{ at: 0.92, seen: false, way: "jump" },
		],
	},
	"film-0": {
		about: [0, 0.078, 0],
		keys: [
			{ at: 0, seen: false, size: 0.03 },
			{ at: 0.92, seen: true, size: 0.03, way: "jump" },
			{ at: wide, size: 1, way: "out" },
		],
	},
	...row("ring", 4, (i) => ({
		about: [0, 0.08, 0],
		keys: [
			{ at: 0, seen: false, size: 0.03 },
			{ at: 0.92 + i * 1.3, seen: true, size: 0.03, way: "jump" },
			{ at: wide + i * 1.1, size: 1 - i * 0.22, way: "out" },
		],
	})),
};

const billows: Plays = {
	cloth: {
		about: [0, 2.05, 0],
		keys: [{ at: 0 }],
		breathes: { every: 4.6, by: 0.012 },
	},
};

export const kaitai = {
	bookpage: {
		version: 1,
		label: "開いた蘭書",
		means:
			"An old book from Holland that lies open on a table, its writing not to be read, to be looked at from above and near",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"what is on its left page, and what lights once it has come open: writing, and nothing lights (still); writing, and one line on the right (one-line); a drawing of what is in a body, its parts one after the other (organs); or a body from outside with the letters A, B and C, each with the same one on the right (letters-match)",
			usual: "still",
			of: ["still", "one-line", "organs", "letters-match"],
		},
		files: {
			still: "bookpage",
			"one-line": "bookpage",
			organs: "bookpage",
			"letters-match": "bookpage",
		},
		plays: {
			still,
			"one-line": oneLine,
			organs,
			"letters-match": letters,
		},
		size: [0.494, 0.041, 0.352],
		straight: 0.5,
	},
	dutchbook: {
		version: 1,
		label: "閉じた蘭書",
		means:
			"A small book bound in leather, with a figure in gold on its cover, that is held upright in both hands or kept in one's clothes",
		can: ["pickUp", "putDown"],
		size: [0.179, 0.211, 0.036],
		pocket: true,
		grip: { palm: [0.083, 0.08, 0], into: [-1, 0, 0] },
	},
	twocharts: {
		version: 1,
		label: "二つの体の絵",
		means:
			"Two hanging pictures of what is in a body on one stand: on the left as it was taught since old times, with six leaves of lungs and seven of liver, on the right as a book from Holland has it; nobody can carry it",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"what is told once it has come open: the six leaves on the left light one after the other, and then three and four (which-one); or the right one is framed in light and the left one crossed out (right-one)",
			usual: "which-one",
			of: ["which-one", "right-one"],
		},
		files: { "which-one": "twocharts", "right-one": "twocharts" },
		plays: { "which-one": whichOne, "right-one": rightOne },
		size: [2.66, 2.01, 0.44],
		straight: 0.2,
		pages: { any: { from: 0.3, to: 1.9, wide: 2.3 } },
	},
	marksheet: {
		version: 1,
		label: "丸に十文字の紙",
		means:
			"A screen of paper with five lines of words that nobody can read, on which a red ring with a cross in it stands for each word that is not known; it stands on the floor; nobody can carry it",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"what comes of the marks once it has come open: the first is drawn large and goes to its word (first-mark); the same, and 17 seconds later four more come one by one, and from 27 seconds on ever more till there are 24 (many-marks); all of them go but one, and what they were on lights (fewer-marks); or the last goes, and the sign 腺 is written there, first its left half and then its right (last-mark)",
			usual: "first-mark",
			of: ["first-mark", "many-marks", "fewer-marks", "last-mark"],
		},
		files: {
			"first-mark": "marksheet",
			"many-marks": "marksheet",
			"fewer-marks": "marksheet",
			"last-mark": "marksheet",
		},
		plays: {
			"first-mark": firstMark,
			"many-marks": manyMarks,
			"fewer-marks": fewerMarks,
			"last-mark": lastMark,
		},
		size: [2.43, 1.765, 0.42],
		straight: 0.25,
		pages: { any: { from: 0.42, to: 1.72, wide: 2.3 } },
	},
	seaboat: {
		version: 1,
		label: "かじの無い小舟",
		means:
			"The sea in boards one behind the other, that go to and fro once it has come open, and among them a boat with four of wood in it and neither rudder nor oar; nobody can carry it",
		can: ["comeOpen"],
		plays: { "": adrift },
		size: [2.62, 1.67, 0.86],
		straight: 0.3,
		pages: { any: { from: 0.1, to: 1.6, wide: 2.4 } },
	},
	heapclue: {
		version: 2,
		label: "三つの盛り上がり",
		means:
			"On a low bench a tree with a branch or the scar of it, leaves that are swept together with a broom, and a head of wood with its nose; nobody can carry it",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"what comes of it once it has come open: the branch falls, and leaves are swept together (clues); or, where both have been done, what stands out of each lights (tells)",
			usual: "tells",
			of: ["clues", "tells"],
		},
		files: { clues: "heapclue", tells: "heapclue" },
		plays: { clues, tells: tellsNose },
		size: [2.3, 1.52, 0.6],
		straight: 0.35,
		pages: { any: { from: 0.42, to: 1.4, wide: 2.2 } },
	},
	gnawmouse: {
		version: 1,
		label: "器をかじるネズミ",
		means:
			"A mouse that gnaws at the edge of a red bowl once it has come open, for a table",
		can: ["comeOpen"],
		plays: { "": gnaws },
		size: [0.49, 0.17, 0.232],
		straight: 0.12,
	},
	wordstrips: {
		version: 1,
		label: "言葉の訳し方",
		means:
			"A screen of paper with four Dutch words, one under the other, and beside each what it became in Japanese: BEENDEREN 骨, KRAAKBEEN 軟骨, ZENUW 神経, and KLIER by its sound alone; it stands on the floor; nobody can carry it",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"whether they come one after the other as they are told of (one-by-one), or are all there (all)",
			usual: "one-by-one",
			of: ["one-by-one", "all"],
		},
		files: { "one-by-one": "wordstrips", all: "wordstrips" },
		plays: { "one-by-one": became, all: fourWords },
		size: [2.43, 1.825, 0.42],
		straight: 0.25,
		pages: { any: { from: 0.36, to: 1.78, wide: 2.3 } },
	},
	draftpile: {
		version: 1,
		label: "書き直した紙の山",
		means:
			"A pile of written sheets for a table, that grows from one bundle to eleven once it has come open",
		can: ["comeOpen"],
		plays: { "": piles },
		size: [0.3, 0.194, 0.24],
	},
	kaitaibooks: {
		version: 1,
		label: "解体新書の五冊",
		means:
			"The five books of Kaitai Shinsho in blue covers, for a table: they come one after the other once it has come open, and the last leans on the others and shows its name",
		can: ["comeOpen"],
		plays: { "": books },
		size: [0.23, 0.224, 0.42],
		// (No shade under them where there is none of them yet.)
		bulks: [],
	},
	oilpond: {
		version: 1,
		label: "一滴の油と池",
		means:
			"A small round pond with stones about it, on which a drop of oil falls once it has come open and spreads till all of the water shines; nobody can carry it",
		can: ["comeOpen"],
		plays: { "": spreads },
		size: [2.2, 0.86, 2.1],
	},
	clothscreen: {
		version: 2,
		label: "白い幕",
		means:
			"A curtain of white cloth between poles of bamboo, higher than one is, behind which one sees nothing; nobody can carry it",
		can: ["comeOpen"],
		plays: { "": billows },
		size: [4.44, 2.22, 0.16],
		straight: 0.2,
	},
	abcsheet: {
		version: 1,
		label: "ＡＢＣを習う紙",
		means:
			"A sheet of paper for a table, on which the letters A to H come to be written one after the other once it has come open, for as long as somebody writes; they stand upright for whoever it faces (begins.faces), and are best seen over the shoulder of that one",
		can: ["comeOpen"],
		plays: { "": letterByLetter },
		size: [0.42, 0.0042, 0.28],
	},
	hiddenline: {
		version: 1,
		label: "かくした一行",
		means:
			"A screen of paper with one sentence on it in Japanese, 「まゆ毛とは、目の上に生えた毛である。」, of which only the signs 目 and 毛 are to be seen and all else is covered; once it has come open the covers go, one after the other; it stands on the floor; nobody can carry it",
		can: ["comeOpen"],
		plays: { "": uncovered },
		size: [2.43, 1.825, 0.42],
		straight: 0.25,
		pages: { any: { from: 0.36, to: 1.78, wide: 2.3 } },
	},
} satisfies Record<string, Model>;
