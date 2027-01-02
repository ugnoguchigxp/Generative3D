/** How the parts of the things of the tale of the water for one go, second by second (./playing.ts): a jar that is drunk from, or breaks; prints on the sand; and the table on which two of wood play the question. What they are comes last. Numbers and names alone; the parts are made in scripts/stage-props/sandroad.py. */
import type { V } from "../../algorithms/vector";
import type { Model } from "./plans";
import type { Key, Played, Plays } from "./playing";

const none: Played = { keys: [{ at: 0, seen: false }] };
const stays: Played = { keys: [{ at: 0 }] };

// --- the jar that each of them carries ---
/** Its water, from its brim to its floor: it goes down at each draught, and there is dark about it, or nobody saw from above how little it is. */
const drunk: Played = {
	about: [0, 0.268, 0],
	keys: [
		{ at: 0, size: 1 },
		...[
			[-0.012, 0.95],
			[-0.024, 1],
			[-0.048, 1.02],
			[-0.07, 0.88],
			[-0.092, 0.66],
			[-0.11, 0.38],
		].flatMap(([down, wide], i): Key[] => [
			{ at: 0.4 + i * 1.3 },
			// (Further back as it goes down: so whoever looks in from before it sees it to the last.)
			{
				at: 1.1 + i * 1.3,
				to: [0, down!, Math.min(0, down! + 0.024) * 0.55],
				size: [wide!, 1, wide!],
			},
		]),
		{ at: 8.2, seen: false, way: "jump" },
	],
};
const whole: Plays = { rust: none, blue: none, water: none, crack: none };
const brims: Plays = { ...whole, rust: stays, water: stays };
const brimsBlue: Plays = { ...whole, blue: stays, water: stays };
const sinks: Plays = { ...whole, rust: stays, water: drunk };
const dry: Plays = { ...whole, rust: stays };
/** Those of whoever else comes by have no band; and one of them has sprung. */
const plain: Plays = { ...whole, water: stays };
const plainDry: Plays = { ...whole };
const cracked: Plays = { ...whole, crack: stays };

// --- the one that breaks ---
/** Seconds that it falls, from over the picture; and where each of its pieces comes to rest. */
const HITS = 0.42;
const lies: V[] = [
	[0.17, 0, 0.1],
	[-0.2, 0, 0.05],
	[0.05, 0, -0.19],
	[-0.05, 0, 0.23],
	[0.29, 0, -0.1],
	[-0.31, 0, -0.13],
	[-0.02, 0, -0.01],
];
/** From when it hits: it spreads till one second, and later the sand drinks it: the water till it is gone, and the damp till so much of it is left. */
const pool = (from: number, till: number, least: number): Played => ({
	about: [0, 0, 0],
	keys: [
		{ at: HITS, seen: false },
		{ at: HITS + 0.001, seen: true, size: [0.2, 1, 0.2], way: "jump" },
		{ at: HITS + 0.9, size: 1, way: "out" },
		{ at: from, size: 1 },
		{ at: till, size: [least, 1, least], way: "in" },
		...(least ? [] : [{ at: till + 0.001, seen: false, way: "jump" as const }]),
	],
});
const shatters: Plays = {
	whole: {
		about: [0, 0.15, 0],
		keys: [
			{ at: 0, to: [0, 0.95, 0], turn: 0, seen: false },
			{ at: 0.001, seen: true, way: "jump" },
			{ at: HITS, to: [0, 0, 0], turn: 24, way: "in" },
			{ at: HITS + 0.001, seen: false, way: "jump" },
		],
	},
	...Object.fromEntries(
		lies.map(([x, , z], i): [string, Played] => [
			`shard-${i}`,
			{
				about: [x, 0.03, z],
				keys: [
					{ at: HITS, seen: false },
					{
						at: HITS + 0.001,
						seen: true,
						to: [-x * 0.72, i === 6 ? 0 : 0.1, -z * 0.72],
						turn: i === 6 ? 0 : (i % 2 ? -1 : 1) * 80,
						way: "jump",
					},
					{
						at: HITS + 0.14,
						to: [-x * 0.3, i === 6 ? 0 : 0.13, -z * 0.3],
						turn: i === 6 ? 0 : (i % 2 ? -1 : 1) * 34,
						way: "out",
					},
					{ at: HITS + 0.32 + 0.02 * i, to: [0, 0, 0], turn: 0, way: "in" },
				],
			},
		]),
	),
	water: pool(2.4, 7.5, 0),
	damp: pool(9, 20, 0.8),
};
const shards: Plays = { whole: none, water: none, damp: none };
const spilt: Plays = {
	whole: none,
	water: none,
	damp: { about: [0, 0, 0], keys: [{ at: 0, size: [0.8, 1, 0.8] }] },
};

// --- the prints of both, and of one ---
const PRINTS = 8;
const EVERY = 0.62;
/** `many`: how many of its prints whoever it is leaves; the other goes a little behind. */
const prints = (who: "a" | "b", many: number) =>
	Object.fromEntries(
		Array.from({ length: PRINTS }, (_, i): [string, Played] => [
			`${who}-${i}`,
			i < many
				? {
						keys: [
							{ at: 0, seen: false },
							{
								at: 0.3 + i * EVERY + (who === "b" ? 0.27 : 0),
								seen: true,
								way: "jump",
							},
						],
					}
				: none,
		]),
	);
const endTogether: Plays = {
	...prints("a", PRINTS),
	...prints("b", PRINTS),
};
const oneGoesOn: Plays = {
	...prints("a", PRINTS),
	...prints("b", 3),
};

// --- the table: six stages to the town, and in the jar as many drops as one person needs for them ---
const STAGES = 6;
const STAGE = 0.192;
/** Seconds for a stage, and how much of that they walk. */
const PACE = 1.5;
const WALKS = 1.0;
/** From a stage to the next one, from a second on, with two hops on each. */
const along = (from: number, first: number, last: number, pace = PACE): Key[] =>
	Array.from({ length: last - first }, (_, i): Key[] => {
		const [at, x] = [from + i * pace, (first + i) * STAGE];
		return [
			{ at, to: [x, 0, 0] },
			...[0.25, 0.5, 0.75, 1].map((part, k): Key => ({
				at: at + (part * WALKS * pace) / PACE,
				to: [x + part * STAGE, k % 2 ? 0 : 0.007, 0],
			})),
		];
	}).flat();
/** When each of the drops is drunk. */
const drops = (at: (i: number) => number, again?: number): Plays =>
	Object.fromEntries(
		Array.from({ length: STAGES }, (_, i): [string, Played] => [
			`drop-${i}`,
			{
				about: [(i + 0.5) * STAGE - 0.62, 0.775, 0.205],
				keys: [
					{ at: at(i), size: 1 },
					{ at: at(i) + 0.45, size: 0, way: "in" },
					...(again === undefined
						? []
						: [
								{ at: again + 0.12 * i, size: 0 },
								{ at: again + 0.12 * i + 0.4, size: 1, way: "out" as const },
							]),
				],
			},
		]),
	);
const full: Plays = Object.fromEntries(
	Array.from({ length: STAGES }, (_, i) => [`drop-${i}`, stays]),
);
const lights = (at: number): Played => ({
	keys: [
		{ at: 0, seen: false },
		{ at, seen: true, way: "jump" },
	],
});
/** The first of them begins to walk. */
const FIRST = 0.6;
const HALF = STAGES / 2;
/** By when both have gone half of the way, and nothing is left. */
const SPENT = FIRST + HALF * PACE;
const both = (keys: readonly Key[]): Plays => ({
	ruben: { keys },
	shimon: { keys: keys.map((it) => ({ ...it, at: it.at + 0.1 })) },
	pot: { with: "ruben", keys: [{ at: 0 }] },
});
const halfway = along(FIRST, 0, HALF);
const two = (i: number) => FIRST + Math.floor(i / 2) * PACE;
const setOut: Plays = {
	...both([{ at: 0 }]),
	...full,
	lit: none,
	well: none,
};
const shares: Plays = {
	...both(halfway),
	...drops(two),
	lit: none,
	well: none,
};
const oneDrinks: Plays = {
	ruben: { keys: along(FIRST, 0, STAGES) },
	shimon: stays,
	pot: { with: "ruben", keys: [{ at: 0 }] },
	...drops((i) => FIRST + i * PACE),
	lit: lights(FIRST + STAGES * PACE),
	well: none,
};
/** First one goes, faster, and gets there; then all is as it was; then both go. */
const [QUICK, ANEW_AT, BOTH_GO] = [0.6, 8.36, 14.9] as const;
const eachWay: Plays = {
	ruben: {
		keys: [
			...along(FIRST, 0, STAGES, QUICK),
			{ at: ANEW_AT, to: [0, 0, 0], way: "jump" },
			...along(BOTH_GO, 0, HALF),
		],
	},
	shimon: { keys: [{ at: 0 }, ...along(BOTH_GO + 0.1, 0, HALF)] },
	pot: { with: "ruben", keys: [{ at: 0 }] },
	...Object.fromEntries(
		Object.entries(drops((i) => FIRST + i * QUICK, ANEW_AT)).map(
			([it, { about, keys }], i): [string, Played] => [
				it,
				{
					about,
					keys: [
						...keys,
						{ at: BOTH_GO + Math.floor(i / 2) * PACE },
						{
							at: BOTH_GO + Math.floor(i / 2) * PACE + 0.45,
							size: 0,
							way: "in",
						},
					],
				},
			],
		),
	),
	lit: {
		keys: [
			{ at: 0, seen: false },
			{ at: FIRST + STAGES * QUICK, seen: true, way: "jump" },
			{ at: ANEW_AT, seen: false, way: "jump" },
		],
	},
	well: none,
};
/** What might be there: they get to it with nothing left, and it takes them the rest of the way. */
const FOUND = SPENT + 1.6;
const wellAppears: Plays = {
	...both([...halfway, ...along(FOUND + 1.6, HALF, STAGES)]),
	// (Those that are found lie before them, two on each stage that is left, and are drunk there.)
	...Object.fromEntries(
		Object.entries(drops(two)).map(([it, { about, keys }], i) => {
			const on = HALF + Math.floor(i / 2);
			const to: V = [(on - i) * STAGE, 0, i % 2 ? -0.05 : 0];
			const drunk = FOUND + 1.6 + (on - HALF) * PACE;
			return [
				it,
				{
					about,
					keys: [
						...keys,
						{ at: FOUND + 0.12 * i, to, size: 0, way: "jump" as const },
						{ at: FOUND + 0.12 * i + 0.4, to, size: 1, way: "out" as const },
						{ at: drunk, to, size: 1 },
						{ at: drunk + 0.45, to, size: 0, way: "in" as const },
					],
				},
			];
		}),
	),
	well: {
		about: [0.052, 0.77, -0.092],
		keys: [
			{ at: SPENT + 0.5, size: 0 },
			{ at: SPENT + 1.1, size: 1, way: "out" },
		],
	},
	lit: lights(FOUND + 1.6 + HALF * PACE),
};
/** How it is once one of them has gone all of the way, and the other none of it. */
const there: Played = { keys: [{ at: 0, to: [STAGES * STAGE, 0, 0] }] };
const oneThere: Plays = {
	ruben: there,
	shimon: stays,
	pot: there,
	...Object.fromEntries(Object.keys(full).map((it) => [it, none])),
	lit: stays,
	well: none,
};
/** The same on a tray: so many times as large, and with its middle there instead of over the floor (scripts/stage-props/sandroad.py). */
const TRAY = { much: 0.62, x: 0.17, y: -0.71, z: 0.17 } as const;
const onTray = (plays: Plays): Plays => {
	const less = ([x, y, z]: V): V => [
		x * TRAY.much,
		y * TRAY.much,
		z * TRAY.much,
	];
	return Object.fromEntries(
		Object.entries(plays).map(([part, it]): [string, Played] => {
			const keys = it.keys.map((key) =>
				key.to ? { ...key, to: less(key.to) } : key,
			);
			if (!it.about) return [part, { ...it, keys }];
			const [x, y, z] = it.about;
			const [a, b, c] = less([x, y + TRAY.y, z]);
			return [part, { ...it, keys, about: [a + TRAY.x, b, c + TRAY.z] }];
		}),
	);
};
/** On the floor the table is narrower from end to end than all of this is laid out for (scripts/stage-props/sandroad.py). */
const NARROW = 1.3 / 1.72;
const narrowed = (plays: Plays): Plays => {
	const less = ([x, y, z]: V): V => [x * NARROW, y, z];
	return Object.fromEntries(
		Object.entries(plays).map(([part, { about, keys, ...it }]) => [
			part,
			{
				...it,
				...(about && { about: less(about) }),
				keys: keys.map((key) => (key.to ? { ...key, to: less(key.to) } : key)),
			},
		]),
	);
};
/** The jar goes from the side of one of them to the place between them. */
const ofBoth: Plays = {
	...full,
	ruben: { keys: [{ at: 0.4 }, { at: 1.3, to: [0, 0, -0.043], way: "out" }] },
	shimon: {
		keys: [{ at: 0.4 }, { at: 1.3, to: [0.18, 0, 0.043], way: "out" }],
	},
	pot: { keys: [{ at: 0.4 }, { at: 1.3, to: [0.007, 0, -0.055], way: "out" }] },
	lit: none,
	well: none,
};

// --- the line that both read: three words, from the right to the left ---
const WORDS = ["lives", "brother", "with"] as const;
const lit = (at: (i: number) => Key[]): Plays =>
	Object.fromEntries(WORDS.map((it, i) => [it, { keys: at(i) }]));
const unlit: Plays = lit(() => [{ at: 0, seen: false }]);
const lineLights: Plays = lit((i) => [
	{ at: 0, seen: false },
	{ at: 0.4 + i * 0.8, seen: true, way: "jump" },
]);
/** Seconds after which it is read anew: the first two are dark again, and the last one is left. */
const ANEW = 11;
const withLights: Plays = lit((i) => [
	{ at: 0, seen: false },
	{ at: 0.4 + i * 0.8, seen: true, way: "jump" },
	...(i < 2 ? [{ at: ANEW, seen: false, way: "jump" as const }] : []),
]);

// --- the same in words of today ---
/** Seconds from the ring round the first of its two words to that round the second. */
const SECOND = 5.5;
const ringed = (at: number): Played => ({
	keys: [
		{ at: 0, seen: false },
		{ at, seen: true, way: "jump" },
	],
});
const bare: Plays = { together: none, you: none };
const rings: Plays = { together: ringed(0.5), you: ringed(0.5 + SECOND) };

// --- the stone, and the lamp ---
/** From one drop to the next, for as long as anybody looks at it. */
const DRIP = 1.8;
const FALLS = 0.25;
const dripped = (keys: (at: number) => Key[]) =>
	Array.from({ length: 60 }, (_, i) => keys((i - 12) * DRIP)).flat();
const wears: Plays = {
	drop: {
		about: [0, 0.637, 0.06],
		keys: dripped((at) => [
			{ at, to: [0, 0, 0], size: 0.15, seen: true, way: "jump" },
			{ at: at + 1, size: 1 },
			{ at: at + 1 + FALLS, to: [0, -0.36, 0], way: "in" },
			{ at: at + 1 + FALLS + 0.001, seen: false, way: "jump" },
		]),
	},
	ring: {
		about: [0, 0.2075, 0.06],
		keys: dripped((at) => [
			{ at: at + 1 + FALLS, size: [0.1, 1, 0.1], seen: true, way: "jump" },
			{ at: at + DRIP - 0.02, size: 1, way: "out" },
			{ at: at + DRIP - 0.01, seen: false, way: "jump" },
		]),
	},
};
const flickers: Plays = {
	fire: {
		about: [0.061, 0.037, 0],
		keys: [{ at: 0 }],
		breathes: { every: 0.83, by: 0.05 },
	},
};

// --- two jars at the road ---
const covered: Plays = { "cover-0": stays, "cover-1": stays };
/** Whoever found them takes both of the lids off, as soon as it has come open. */
const uncovers: Plays = Object.fromEntries(
	["cover-0", "cover-1"].map((it) => [
		it,
		{
			keys: [
				{ at: 0, seen: true },
				{ at: 0.001, seen: false, way: "jump" },
			],
		},
	]),
);
/** Set down from so high, at that second; till then there is nothing of it. */
const setDown = (at: number, high = 0.1): Played => ({
	keys: [
		{ at: 0, seen: false },
		{ at, to: [0, high, 0], seen: true, way: "jump" },
		{ at: at + 0.22, to: [0, 0, 0], way: "in" },
	],
});
/** Row upon row, the flat one over them, and then what they are for. */
const ROW = 1.3;
const JARS = 3 * ROW + 1.6;
const builds: Plays = {
	...Object.fromEntries(
		[0, 1, 2].map((i) => [`row-${i}`, setDown(0.2 + i * ROW)]),
	),
	roof: setDown(0.2 + 3 * ROW, 0.24),
	...Object.fromEntries(
		[0, 1].flatMap((i) =>
			[`jar-${i}`, `water-${i}`, `cover-${i}`, i ? "blue" : "rust"].map(
				(it) => [it, setDown(JARS + i * 0.9, 0.05)],
			),
		),
	),
	cup: setDown(JARS + 1.8, 0.05),
};
/** The same without what they are for: somebody carries that there afterwards. */
const stones: Plays = {
	...builds,
	// (The first of them lie there: where they stand the ground is dark already.)
	"row-0": stays,
	...Object.fromEntries(
		[
			"cup",
			...[0, 1].flatMap((i) => [`jar-${i}`, `water-${i}`, `cover-${i}`]),
			"rust",
			"blue",
		].map((it) => [it, none]),
	),
};
/** Somebody has taken the one with the blue band along. */
const oneTaken: Plays = {
	"cover-0": stays,
	"cover-1": none,
	"jar-1": none,
	"water-1": none,
	blue: none,
};

// --- the donkey that brings them ---
/** Once it has come open: its tail goes to and fro, and now and then it moves an ear. (Up to the right of the file: where each grows from.) */
const waits: Plays = {
	tail: {
		about: [0.6, 0.9, 0],
		keys: [{ at: 0 }],
		sways: { every: 2.6, by: 7 },
	},
	"ear-1": {
		about: [-0.672, 1.318, -0.044],
		keys: Array.from({ length: 20 }, (_, i) => i * 4.2).flatMap((at) => [
			{ at: at + 1, turn: 0 },
			{ at: at + 1.15, turn: 24, way: "out" as const },
			{ at: at + 1.5, turn: 0, way: "out" as const },
		]),
	},
};

// --- what they are ---
export const road = {
	waterjar: {
		version: 2,
		label: "水がめ",
		means:
			"A jar of clay with two ears, held in both hands: what one person drinks on the way through the desert; one looks into it from above",
		can: ["pickUp", "putDown", "comeOpen"],
		of: {
			name: "does",
			means:
				"what is in it, and whose it is: full to its brim, with a red band (brims) or a blue one (brims-blue); going down from full to nothing in eight seconds once it has come open, for a shot from above and near (sinks); or empty (dry), both with the red band, or like those of other people, with no band (plain, plain-dry); or that, empty, with a crack in its side and the trace of what ran out of it (cracked)",
			usual: "brims",
			of: [
				"brims",
				"brims-blue",
				"sinks",
				"dry",
				"plain",
				"plain-dry",
				"cracked",
			],
		},
		files: {
			brims: "waterjar",
			"brims-blue": "waterjar",
			sinks: "waterjar",
			dry: "waterjar",
			plain: "waterjar",
			"plain-dry": "waterjar",
			cracked: "waterjar",
		},
		plays: {
			brims,
			"brims-blue": brimsBlue,
			sinks,
			dry,
			plain,
			"plain-dry": plainDry,
			cracked,
		},
		size: [0.266, 0.296, 0.217],
		// (Under its band: so one sees that, and both ears.)
		grip: { palm: [0.098, 0.084, 0], into: [-1, 0, 0] },
	},
	brokenjar: {
		version: 1,
		label: "割れる水がめ",
		means:
			"The jar with the blue band as it breaks on the ground, for a shot from near and above (close, high) with nobody in it; nobody can carry it",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"whether it falls from over the picture once it has come open, and breaks after 0.4 seconds, its water being drunk by the sand by the eighth, and the ground staying damp where it was (shatters); or its pieces lie, all from the first, where the ground is still damp (spilt) or dry again (shards)",
			usual: "shatters",
			of: ["shatters", "spilt", "shards"],
		},
		files: { shatters: "brokenjar", spilt: "brokenjar", shards: "brokenjar" },
		plays: { shatters, spilt, shards },
		// (Its water and the damp ground are what is dark there; before it falls the ground is bare.)
		aloft: true,
		size: [0.995, 0.299, 0.623],
	},
	footprints: {
		version: 1,
		label: "二人の足あと",
		means:
			"The prints of two side by side over level sand out of doors, left to right, almost four metres long, to be seen from far and high; nobody can carry it",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"whether both rows end beside each other (end-together); or one ends after three steps, and the other goes on by itself (one-goes-on)",
			usual: "end-together",
			of: ["end-together", "one-goes-on"],
		},
		files: { "end-together": "footprints", "one-goes-on": "footprints" },
		plays: { "end-together": endTogether, "one-goes-on": oneGoesOn },
		aloft: true,
		size: [3.665, 0.01, 0.834],
	},
	sandroad: {
		version: 2,
		label: "問いの机",
		means:
			"A table with a road of six stages through sand to a town, two people of wood and six drops of water, which shows what comes of each answer; nobody can carry it",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"what goes on once it has come open: nothing (set-out); both drink and get half of the way, by five seconds (shares); one drinks and gets to the town, whose windows light up, by ten seconds (one-drinks); both drink, and find a well half of the way, and get to the town by thirteen seconds (well-appears); one gets to the town by 4.2 seconds, all is as before after 8.4, and from 14.9 on both go, and get half of the way (each-way); or the jar is put between them, for it belongs to both (of-both)",
			usual: "set-out",
			of: [
				"set-out",
				"shares",
				"one-drinks",
				"well-appears",
				"each-way",
				"of-both",
			],
		},
		files: {
			"set-out": "sandroad",
			shares: "sandroad",
			"one-drinks": "sandroad",
			"well-appears": "sandroad",
			"each-way": "sandroad",
			"of-both": "sandroad",
		},
		plays: {
			"set-out": narrowed(setOut),
			shares: narrowed(shares),
			"one-drinks": narrowed(oneDrinks),
			"well-appears": narrowed(wellAppears),
			"each-way": narrowed(eachWay),
			"of-both": narrowed(ofBoth),
		},
		size: [1.3, 1.036, 0.561],
	},
	sandtray: {
		version: 1,
		label: "机の上の砂の道",
		means:
			"The same road of six stages through sand to a town, with two people of wood and six drops of water, on a tray for a table of today, a metre long; nobody can carry it",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"what goes on once it has come open: one gets to the town by 4.2 seconds, all is as before after 8.4, and from 14.9 on both go, and get half of the way (each-way); or both drink, and find a well half of the way, and get to the town by thirteen seconds (well-appears); or one is in the town from the first, whose windows are lit, and the other where they set out (one-there)",
			usual: "each-way",
			of: ["each-way", "well-appears", "one-there"],
		},
		files: {
			"each-way": "sandtray",
			"well-appears": "sandtray",
			"one-there": "sandtray",
		},
		plays: {
			"each-way": onTray(eachWay),
			"well-appears": onTray(wellAppears),
			"one-there": onTray(oneThere),
		},
		size: [1.066, 0.202, 0.347],
	},
	scroll: {
		version: 2,
		label: "巻物",
		means:
			"An open scroll for a table, in lines that nobody can read, with three words of Hebrew by themselves in the middle (Leviticus 25:36, shall live your brother with you), to be looked at from above and near",
		can: ["pickUp", "putDown", "comeOpen"],
		of: {
			name: "does",
			means:
				"what of the three words lights up once it has come open: none (unlit), all of them one after the other from the right (line-lights), or the same, and eleven seconds after it has come open the last one alone, on the left, the others going dark (with-lights)",
			usual: "unlit",
			of: ["unlit", "line-lights", "with-lights"],
		},
		files: {
			unlit: "scroll",
			"line-lights": "scroll",
			"with-lights": "scroll",
		},
		plays: { unlit, "line-lights": lineLights, "with-lights": withLights },
		size: [0.508, 0.051, 0.408],
		// (Writing: the lens comes to it from the side that it is turned to, or its words stand one over the other.)
		straight: 0.4,
		grip: { palm: [0.252, 0.027, 0], into: [-1, 0, 0] },
	},
	lineslip: {
		version: 1,
		label: "一行を書いた紙",
		means:
			"A sheet of paper on a table, with the line that both teachers read, written by hand in Japanese: 「あなたの仲間が、あなたと、いっしょに、生きるように。」; to be looked at from above and near",
		can: ["pickUp", "putDown", "comeOpen"],
		of: {
			name: "does",
			means:
				"what of it gets a ring drawn round it: nothing (bare); or, once it has come open, 「いっしょに」 at once and 「あなた」 five and a half seconds later (rings); or both are there from the first (ringed)",
			usual: "bare",
			of: ["bare", "rings", "ringed"],
		},
		files: { bare: "lineslip", rings: "lineslip", ringed: "lineslip" },
		plays: { bare, rings, ringed: { together: stays, you: stays } },
		size: [0.474, 0.0025, 0.514],
		grip: { palm: [0.17, 0.002, 0], into: [-1, 0, 0] },
	},
	wornstone: {
		version: 1,
		label: "水がうがった石",
		means:
			"A stone by a well, with a hollow into which a drop falls every other second once it has come open; out of doors, whoever looks at it is at the mark beside; nobody can carry it",
		can: ["comeOpen"],
		size: [1.36, 1.241, 1.592],
		plays: { "": wears },
	},
	oillamp: {
		version: 2,
		label: "土の明かり",
		means:
			"A small lamp of clay that burns oil, as people had two thousand years ago, for a table at night; its flame moves once it has come open",
		can: ["pickUp", "putDown", "comeOpen"],
		size: [0.127, 0.073, 0.074],
		grip: { palm: [0.037, 0.02, 0], into: [-1, 0, 0] },
		plays: { "": flickers },
		shines: { at: [0.061, 0.085, 0], colour: [0.42, 0.25, 0.09] },
	},
	roadjars: {
		version: 1,
		label: "道ばたの二つの水がめ",
		means:
			"Two full jars side by side, one with a red band and one with a blue one, in a small house of stones beside a road, with a cup before them; nobody can carry it",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"whether their lids are on (covered); or are off as soon as it has come open, and one sees the water (uncovers); or there is nothing at first, and once it has come open the stones are set up row by row by four seconds, and by eight the jars stand among them, with their lids on (builds); or the stones alone are set up like that (stones); or the one with the blue band is gone, and the other has its lid on (one-taken)",
			usual: "covered",
			of: ["covered", "uncovers", "builds", "stones", "one-taken"],
		},
		files: {
			covered: "roadjars",
			uncovers: "roadjars",
			builds: "roadjars",
			stones: "roadjars",
			"one-taken": "roadjars",
		},
		plays: { covered, uncovers, builds, stones, "one-taken": oneTaken },
		size: [1.272, 0.633, 0.774],
	},
	fieldstone: {
		version: 1,
		label: "積む石",
		means:
			"A stone as large as a head, held in both hands: one of those that somebody sets up, as for a wall or a small house at a road",
		can: ["pickUp", "putDown"],
		size: [0.312, 0.165, 0.203],
		grip: { palm: [0.146, 0.08, 0], into: [-1, 0, 0] },
	},
	sitstone: {
		version: 1,
		label: "腰をおろせる石",
		means:
			"A low boulder with a flat top, out in the open beside a road, for one to sit down on; it takes up the ground at its mark, and nobody can move it",
		can: [],
		seat: { high: 0.4, ahead: 0.06 },
		size: [0.838, 0.403, 0.566],
	},
	cairn: {
		version: 1,
		label: "石を積んだ、おはか",
		means:
			"A grave out in the open: stones heaped up as high as a knee over somebody who has died there, and leaning on them a broken piece of their jar, with its blue band; nobody can carry it",
		can: [],
		size: [0.886, 0.403, 0.709],
	},
	packdonkey: {
		version: 1,
		label: "水がめを運ぶろば",
		means:
			"A donkey that waits, looking to the left, with two jars on each of its sides, its tail and an ear moving once it has come open; for level ground out of doors; nobody can carry it or lead it away",
		can: ["comeOpen"],
		plays: { "": waits },
		// (Its body is up on its legs, with a jar on each side; the light comes in under it.)
		bulks: [{ from: [-0.3, 0.8, 0], to: [0.6, 0.8, 0], round: 0.3 }],
		size: [1.684, 1.541, 0.818],
	},
} as const satisfies Record<string, Model>;
