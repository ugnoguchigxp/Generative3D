/**
 * What the tale of the ship that lost its steam has: a map on which lines are drawn, whose sums are whose, the ship, what
 * is before its bow, and its compass. Shapes and places in scripts/stage-props/blasts.py.
 */
import type { V } from "../../algorithms/vector";
import { choices, from, hidden, moves } from "./karakuri";
import type { Model } from "./plans";
import type { Key, Played, Plays } from "./playing";

const picture = { ...moves, straight: 0 } as const;
/** So large its boards are against how they are told of, and so high they stand on their legs (SCALE and FOOT there). */
const [SCALE, FOOT] = [0.56, 0.62];
const raised = (plays: Plays): Plays =>
	Object.fromEntries(
		Object.entries(plays).map(([name, { about, keys, ...it }]) => [
			name,
			{
				...it,
				keys: keys.map(({ to, ...key }): Key =>
					to ? { ...key, to: [to[0] * SCALE, to[1] * SCALE, to[2]] } : key,
				),
				...(about && {
					about: [about[0] * SCALE, about[1] * SCALE + FOOT, about[2]] as V,
				}),
			},
		]),
	);
/** A board as it is put up, and all of it with room under it for what is said. */
const board = {
	version: 2,
	size: [3.6 * SCALE, FOOT + 2 * SCALE, 0.37],
	pages: { any: { from: 0.12, to: 2.06, wide: 3.6 * SCALE } },
} as const;
const allRaised = <T extends Record<string, Plays>>(of: T) =>
	Object.fromEntries(
		Object.entries(of).map(([name, plays]) => [name, raised(plays)]),
	) as Record<keyof T & string, Plays>;
const all = (names: readonly string[], of: Played): Plays =>
	Object.fromEntries(names.map((name) => [name, of]));
/** It is drawn out of one place, as with a pen. */
const drawn = (about: V, at: number, long = 0.8): Played => ({
	about,
	keys: [
		{ at: 0, seen: false, size: 0.02 },
		{ at, seen: true, way: "jump" },
		{ at: at + long, size: 1, way: "out" },
	],
});
/** It comes there, a little larger at first. */
const pops = (about: V, at: number): Played => ({
	about,
	keys: [
		{ at: 0, seen: false, size: 0.4 },
		{ at, seen: true, way: "jump" },
		{ at: at + 0.22, size: 1.12, way: "out" },
		{ at: at + 0.4, size: 1 },
	],
});

/**
 * Seconds after it comes open at which something is seen, held against how long the words take there: whoever has them
 * said anew looks at these again. By them the pencil, the horn and the bells are heard as well (scripts/sound).
 */
const ROUNDS = [0.3, 4.8, 7.2] as const;
/** The seconds in which the minute of each of them goes by. */
const MINUTES = [4.1, 2.1, 4.8] as const;
/** For how many of its three lines there was time in each round. */
const GOT = [2, 1, 2] as const;
const stroke = (round: number, nth: number) => ROUNDS[round]! + 0.3 + 0.7 * nth;
export const TIMES = {
	teaches: [11.7, 18, 27.2],
	short: GOT.flatMap((many, round) =>
		Array.from({ length: many }, (_, nth) => stroke(round, nth)),
	),
	wide: [0.3, 1, 1.7],
	meets: [0.3, 1.1, 2.3],
	met: 6.2,
	/** The nine cards, one after the other. */
	counted: [1, 4.3, 6.4, 11.2, 11.4, 11.6, 11.8, 12, 12.2],
	answered: 14.4,
	once: 19,
	fewer: 25,
	summed: 24.9,
	horns: [0.2, 0.85, 1.5, 2.15, 2.8],
} as const;

// --- the map (where its landmarks are, and the ship: as in the script) ---
const SHIP: V = [0.1, 0.98, 0];
/** Screen coordinates of a mark at a bearing clockwise from north. */
function markAt(bearing: number, distance: number): V {
	const angle = (bearing * Math.PI) / 180;
	return [
		SHIP[0] + distance * Math.sin(angle),
		SHIP[1] + distance * Math.cos(angle),
		0,
	];
}
const TOWER = markAt(120, 0.92);
const LIGHT = markAt(324, 0.64);
const TANK: V = [-0.3, 0.22, 0];
const landmarks = [TOWER, LIGHT, TANK];
/** The lines are one and the same, drawn from here to there. */
const TRUE = ["ray-0", "ray-1", "ray-2"];
/** Where the ship was while all was still well, from there: it has a long way to go yet. */
const BEFORE: V = [-1.35, -0.03, 0];
const TAUGHT = ["ray-3", "ray-4", "ray-5"];
const WIDE = ["ray-6", "ray-7", "ray-8"];
const SHORTER = [
	["ray-9", TOWER],
	["ray-10", TANK],
	["ray-11", LIGHT],
	["ray-12", TOWER],
	["ray-13", LIGHT],
] as const;
/** The places for the lines of a round, three in each of four rows: the last row is the one of now. */
const ROWS = [0, 1, 2, 3] as const;
const NOW = 3;
const got = (row: number, nth: number) => `got-${3 * row + nth}`;
/** What there was no time for in the first three. */
const MISSED = GOT.flatMap((many, row) =>
	[0, 1, 2].filter((nth) => nth >= many).map(() => row),
);
const WEDGES = Array.from({ length: 8 }, (_, i) => `wedge-${i}`);
/** The three places to be filled, as each of three lines is there. */
const filled = (at: readonly number[], late: number): Plays => ({
	[`round-${NOW}`]: { keys: [{ at: 0 }] },
	...Object.fromEntries(
		at.map((it, i): [string, Played] => [got(NOW, i), from(it + late)]),
	),
});
const bare: Plays = all(
	[
		...TRUE,
		...TAUGHT,
		...WIDE,
		"patch",
		...SHORTER.map(([name]) => name),
		...ROWS.flatMap((row) => [
			`round-${row}`,
			...[0, 1, 2].map((nth) => got(row, nth)),
		]),
		...MISSED.map((_, i) => `miss-${i}`),
		"full",
		"clock",
		...WEDGES,
		"way-0",
		"way-1",
		"way-2",
		"plus-0",
		"plus-1",
		"plus-2",
		"ship",
		"ring",
	],
	hidden,
);
/** The same, but so far from there. */
const moved = (it: Played, to: V): Played => ({
	...it,
	keys: it.keys.map((key, i) => (i ? key : { ...key, to })),
});
const ringed = (at: number): Played => ({
	...pops(SHIP, at),
	breathes: { every: 1.6, by: 0.08 },
});
/** A line of one round goes with it. */
const once = (about: V, round: number, nth: number): Played => {
	const it = drawn(about, stroke(round, nth), 0.6);
	const till = ROUNDS[round + 1];
	return till === undefined
		? it
		: { ...it, keys: [...it.keys, { at: till, seen: false }] };
};
/** One from each landmark, one after the other. */
const lines = (names: readonly string[], at: readonly number[], long = 0.8) =>
	Object.fromEntries(
		names.map((name, i) => [name, drawn(landmarks[i]!, at[i]!, long)]),
	);
/** When the three lines that leave a triangle are moved. */
const TRIED = 15;
/** When it is known what is to be added to all three; and with that they are drawn anew. */
const KNOWN = 34.5;
const charts = {
	teaches: {
		...bare,
		...filled(TIMES.teaches, 1.2),
		full: from(TIMES.teaches[2] + 1.4),
		...lines(TAUGHT, TIMES.teaches, 1),
		ring: moved(ringed(29.8), BEFORE),
		ship: moved(pops(SHIP, 31), BEFORE),
	},
	short: {
		...bare,
		// (Where the ship is, nobody knows there.)
		...Object.fromEntries(
			GOT.flatMap((many, round) =>
				Array.from({ length: many }, (_, nth) => [round, nth] as const),
			).map(([round, nth], i): [string, Played] => [
				SHORTER[i]![0],
				once(SHORTER[i]![1], round, nth),
			]),
		),
		// (Each round is written down under the one before.)
		...Object.fromEntries(
			ROUNDS.flatMap((at, row): [string, Played][] => [
				[`round-${row}`, from(at)],
				...Array.from({ length: GOT[row]! }, (_, nth): [string, Played] => [
					got(row, nth),
					from(stroke(row, nth) + 0.6),
				]),
			]),
		),
		...Object.fromEntries(
			MISSED.map((row, i): [string, Played] => [
				`miss-${i}`,
				from(ROUNDS[row]! + MINUTES[row]!),
			]),
		),
		clock: from(ROUNDS[0]),
		...Object.fromEntries(
			WEDGES.map((name, i): [string, Played] => [
				name,
				{
					keys: [
						{ at: 0, seen: false },
						...ROUNDS.flatMap((at, row): Key[] => [
							{ at, seen: true },
							{
								at: at + (MINUTES[row]! * (i + 1)) / WEDGES.length,
								seen: false,
							},
						]),
					],
				},
			]),
		),
	},
	wide: {
		...bare,
		...filled(TIMES.wide, 0.8),
		patch: from(3.4, TRIED),
		...all(["way-0", "way-1", "way-2"], from(TRIED + 2.4)),
		...Object.fromEntries(
			landmarks.map(([x, y], i): [string, Played] => [
				`plus-${i}`,
				pops(
					[x + (y > 1 ? -0.54 : 0.56), y > 1 ? 1.74 : 0.25, 0],
					KNOWN + 0.3 * i,
				),
			]),
		),
		...Object.fromEntries(
			WIDE.map((name, i): [string, Played] => [
				name,
				{
					about: landmarks[i]!,
					keys: [
						...drawn(landmarks[i]!, TIMES.wide[i]!).keys,
						// (All three a little to and fro: which way do they come closer?)
						{ at: TRIED, turn: 0 },
						{ at: TRIED + 0.9, turn: -4 },
						{ at: TRIED + 1.8, turn: 2 },
						{ at: KNOWN + 6.8, turn: 2 },
						{ at: KNOWN + 8.2, turn: 9, way: "out" },
					],
				},
			]),
		),
	},
	meets: {
		...bare,
		// (Over them, how it went before.)
		...all(
			ROUNDS.flatMap((_, row) => [
				`round-${row}`,
				...Array.from({ length: GOT[row]! }, (_, nth) => got(row, nth)),
			]),
			{ keys: [{ at: 0 }] },
		),
		...all(
			MISSED.map((_, i) => `miss-${i}`),
			{ keys: [{ at: 0 }] },
		),
		...filled(TIMES.meets, 0.7),
		full: from(TIMES.meets[2] + 0.9),
		...lines(TRUE, TIMES.meets),
		ring: ringed(TIMES.met),
		ship: pops(SHIP, TIMES.met + 1.2),
	},
} satisfies Record<string, Plays>;

// --- sums as cards (one card is one sum) ---
const three = [0, 1, 2];
const HEIGHTS = [1.56, 1, 0.44] as const;
const COLUMNS = { reads: -1.46, turn: -0.98, place: -0.42, mark: 0.14 };
/** What makes out the way the ship points: the same for all three lines. */
const SHARED = ["reads", "turn", "place"] as const;
const CARDS = ["turn", "place", "mark"] as const;
const MANY = ["many-3", "many-9", "many-5"];
const EXTRA = [...three.map((i) => `halo-${i}`), "share-1", "share-2", "more"];
const BADGE: V = [1.36, 1, 0];
/** As far as one card is from the next. */
const UP: V = [COLUMNS.turn - COLUMNS.place, 0, 0];
const spot = (part: keyof typeof COLUMNS, row: number): V => [
	COLUMNS[part],
	HEIGHTS[row]!,
	0,
];
const cards = {
	counts: {
		...all(EXTRA, hidden),
		...Object.fromEntries(
			three.flatMap((row): [string, Played][] => [
				[
					`reads-${row}`,
					pops(spot("reads", row), TIMES.counted[3 * row]! - (row ? 0.2 : 0.8)),
				],
				...CARDS.map((part, k): [string, Played] => [
					`${part}-${row}`,
					pops(spot(part, row), TIMES.counted[3 * row + k]!),
				]),
				[
					`line-${row}`,
					pops(
						[0.78, HEIGHTS[row]!, 0],
						row ? TIMES.counted[3 * row + 2]! + 0.3 : 9.3,
					),
				],
			]),
		),
		badge: from(TIMES.counted[2] + 0.9),
		"many-3": {
			...pops(BADGE, TIMES.counted[2] + 0.9),
			keys: [
				...pops(BADGE, TIMES.counted[2] + 0.9).keys,
				{ at: TIMES.counted[8] + 0.5, seen: false },
			],
		},
		"many-9": pops(BADGE, TIMES.counted[8] + 0.5),
		"many-5": hidden,
	},
	// One of what makes out the way of the ship has been added, and is added once more.
	twice: {
		...all(
			[
				...three.flatMap((i) => [
					`halo-${i}`,
					...(i === 1
						? []
						: [`reads-${i}`, `place-${i}`, `mark-${i}`, `line-${i}`]),
					`turn-${i}`,
				]),
				...MANY,
				"badge",
				"share-1",
				"share-2",
				"line-1",
			],
			hidden,
		),
		// (Of the iron of the ship nobody has thought yet: the others move up.)
		"place-1": {
			about: spot("place", 1),
			keys: [
				{ at: 0, to: UP },
				{ at: 4.8 },
				{ at: 5.05, size: 1.14, way: "out" },
				{ at: 5.4, size: 1 },
			],
		},
		"mark-1": { keys: [{ at: 0, to: UP }] },
		more: moved(pops([0.7, 1, 0], 6.8), UP),
	},
	same: {
		...all(["more", "many-3"], hidden),
		// (While some of them go, no number is told.)
		"many-9": from(1.6, TIMES.once),
		"many-5": pops(BADGE, TIMES.fewer),
		badge: {
			keys: [
				{ at: 0, seen: false },
				{ at: 1.6, seen: true },
				{ at: TIMES.once, seen: false },
				{ at: TIMES.fewer, seen: true },
			],
		},
		// (Nothing is marked before it has been asked what they have alike.)
		"share-1": from(TIMES.once + 2.2),
		"share-2": from(TIMES.once + 2.2),
		...Object.fromEntries(
			three.flatMap((row): [string, Played][] => {
				const since = 0.4 + 0.35 * row;
				const goes: Key[] = row
					? [
							{ at: TIMES.once },
							{
								at: TIMES.once + 1.1,
								to: [0, HEIGHTS[0] - HEIGHTS[row]!, 0],
								way: "in",
							},
							{ at: TIMES.once + 1.15, seen: false },
						]
					: [];
				return [
					...SHARED.map((part): [string, Played] => {
						const it = pops(spot(part, row), since);
						return [`${part}-${row}`, { ...it, keys: [...it.keys, ...goes] }];
					}),
					[`mark-${row}`, pops(spot("mark", row), since)],
					[`line-${row}`, pops([0.78, HEIGHTS[row]!, 0], since + 0.4)],
					[
						`halo-${row}`,
						row ? from(TIMES.answered, TIMES.once) : from(TIMES.answered),
					],
				];
			}),
		),
	},
} satisfies Record<string, Plays>;

/** The figures: what the compass tells, what is added to it, and that all of it goes as one figure to one landmark after the other. */
const FIGURED = { reads: 1.3, turn: 6.3, place: 9.7, whole: 15.7 };
/** The landmark appears during its narration, then the result during the recorder's answer. */
export const HANDED = [
	{ goes: 33.8, mark: 35, line: 40.3 },
	{ goes: 46.8, mark: 43.6, line: 52.6 },
] as const;
const [WHOLE, HANDS]: [V, readonly number[]] = [
	[1.1, 1.56, 0],
	[1, 0.44],
];
/** The one figure, as it leaves the place where it was made out. */
const handed = (row: number): Played => {
	const { goes } = HANDED[row]!;
	return {
		keys: [
			{ at: 0, seen: false, to: [WHOLE[0] + 1.18, WHOLE[1] - HANDS[row]!, 0] },
			{ at: goes, seen: true, way: "jump" },
			{ at: goes + 0.9, to: [0, 0, 0], way: "out" },
		],
	};
};
const ON_PAPER = ["paper", "sum", "circled", "next"];
const IN_FIGURES = [
	"reads",
	"turn",
	"place",
	"whole",
	"done",
	...[0, 1, 2].map((i) => `hundred-${i}`),
	...[0, 1].flatMap((i) => [`mark-${i}`, `line-${i}`]),
];
const figures = {
	hands: {
		...all(ON_PAPER, hidden),
		reads: pops([-1.46, 1.56, 0], FIGURED.reads),
		turn: pops([-0.86, 1.56, 0], FIGURED.turn),
		place: pops([-0.1, 1.56, 0], FIGURED.place),
		whole: from(FIGURED.whole),
		"hundred-0": pops(WHOLE, FIGURED.whole),
		done: from(TIMES.summed),
		...Object.fromEntries(
			HANDED.flatMap(({ mark, line }, i): [string, Played][] => [
				[`hundred-${i + 1}`, handed(i)],
				[`mark-${i}`, pops([-0.06, HANDS[i]!, 0], mark)],
				[`line-${i}`, pops([1.2, HANDS[i]!, 0], line)],
			]),
		),
	},
	written: {
		...all(IN_FIGURES, hidden),
		sum: from(0.5),
		circled: from(1.3),
		next: from(3.3),
	},
} satisfies Record<string, Plays>;

// --- the sums of three lines in three ways: one changes from each to the next ---
/** When the rows of the two who share them come: those of one alone are there before. */
export const WAYS = { three: 3.2, two: 9.6 };
/** The cards of each row, from the left. */
export const DEALT = {
	nine: [
		"turn-0",
		"place-0",
		"mark0-0",
		"turn-1",
		"place-1",
		"mark1-0",
		"turn-2",
		"place-2",
		"mark2-0",
	],
	five: ["turn-3", "place-3", "mark0-1", "mark1-1", "mark2-1"],
	three: ["turn-4", "place-4", "mark0-2"],
	two: ["mark1-2", "mark2-2"],
} as const;
/** Where the first of them lies, and how far it is to the next. */
const [FIRST, NEXT] = [-1.24 + 0.245 / 2, 0.245];
const sums = (
	row: keyof typeof WAYS,
	y: number,
	skipped = 0,
	at = WAYS[row],
): Plays => ({
	[row]: from(at - 0.3),
	...Object.fromEntries(
		DEALT[row].map((name, i): [string, Played] => [
			name,
			pops([FIRST + (skipped + i) * NEXT, y, 0], at + 0.2 * i),
		]),
	),
	[`many-${DEALT[row].length}`]: pops(
		[1.36, y, 0],
		at + 0.2 * DEALT[row].length + 0.3,
	),
});
const ways: Plays = {
	...all(["nine", "five", ...DEALT.nine, ...DEALT.five, "many-9", "many-5"], {
		keys: [{ at: 0 }],
	}),
	...sums("three", 0.7),
	...sums("two", 0.28, 3),
	handed: from(WAYS.two - 0.5),
	line: pops([FIRST + 3 * NEXT, 0.7, 0], WAYS.two - 3.2),
};

// --- a map for four ---
const four = [0, 1, 2, 3];
const MAPS = { drawn: 2.8, alike: 6.4, one: 8.4 };
const along = (i: number) => -1.26 + 0.84 * i;
const maps: Plays = {
	share: from(MAPS.one + 1.7),
	...Object.fromEntries(
		four.flatMap((i): [string, Played][] => {
			// (Three of them need not have been drawn: one is left.)
			const goes: Key[] = i
				? [{ at: MAPS.one + 0.15 * i, seen: false }]
				: [
						{ at: MAPS.one + 0.7 },
						{ at: MAPS.one + 1.5, to: [-along(i), 0, 0], way: "out" },
					];
			const map = drawn([along(i) - 0.33, 0.8, 0], MAPS.drawn, 3.2);
			return [
				[`page-${i}`, { keys: [{ at: 0 }, ...goes] }],
				[`map-${i}`, { ...map, keys: [...map.keys, ...goes] }],
				[
					`halo-${i}`,
					{
						keys: [
							{ at: 0, seen: false },
							{ at: MAPS.alike, seen: true },
							...goes,
						],
					},
				],
			];
		}),
	),
};

// --- the ship ---
const EDGE = 1.76;
/** What the water carries, and what stands on the shore, goes by from the bow to the stern, again and again. */
const goesBy = (
	name: string,
	many: number,
	every: number,
	edge: number,
): Plays =>
	Object.fromEntries(
		Array.from({ length: many }, (_, i): [string, Played] => {
			const start = -((i * every) / many);
			return [
				`${name}-${i}`,
				{
					keys: Array.from({ length: Math.ceil(70 / every) }, (_, k): Key[] => {
						const since = start + k * every;
						return [
							{ at: since, to: [-edge, 0, 0], way: "jump" },
							{ at: since + every - 0.01, to: [edge, 0, 0] },
						];
					}).flat(),
				},
			];
		}),
	);
/** Once the anchor holds the ship, all of that comes to rest. */
const rests = (name: string, many: number, edge: number, on: number): Plays =>
	Object.fromEntries(
		Array.from({ length: many }, (_, i): [string, Played] => {
			const x = -edge + ((i + 0.2) * 2 * edge) / many;
			return [
				`${name}-${i}`,
				{
					keys: [
						{ at: 0, to: [x, 0, 0] },
						{ at: ANCHOR.holds, to: [x + on * 0.6, 0, 0] },
						{ at: ANCHOR.rests, to: [x + on, 0, 0], way: "out" },
					],
				},
			];
		}),
	);
/** The anchor is let go, is on the ground, and holds; and the ship is at rest. */
export const ANCHOR = { goes: 7.4, down: 8.5, holds: 8.8, rests: 10 };
const LINKS = 12;
/** From the hawse to the seabed, less the height of the anchor (blasts.py). */
const FALLS = 0.895 - 0.1 - 0.17;
const chain: Plays = {
	anchor: {
		keys: [
			{ at: ANCHOR.goes },
			{ at: ANCHOR.down, to: [0, -FALLS, 0], way: "in" },
		],
	},
	...Object.fromEntries(
		Array.from({ length: LINKS }, (_, i): [string, Played] => [
			`link-${i}`,
			// (Each comes out as the anchor has gone so far: slowly at first.)
			from(
				ANCHOR.goes +
					(ANCHOR.down - ANCHOR.goes) *
						Math.sqrt(Math.max(0, i * 0.055 - 0.01) / FALLS),
			),
		]),
	),
};
const hung = Object.fromEntries(
	Array.from({ length: LINKS }, (_, i) => [`link-${i}`, hidden]),
);
/** Tied up it is no longer under way; before that it comes alongside, slower and slower. */
export const BERTH = { from: 0.46, at: 5, tied: 5.6 };
const alongside: Played = {
	keys: [
		{ at: 0, to: [BERTH.from, 0, 0] },
		{ at: BERTH.at, to: [0, 0, 0], way: "out" },
	],
};
const underWay = all(["pier", "ropes"], hidden);
const ship = {
	drifts: {
		...underWay,
		...goesBy("wave", 4, 7, 1.56),
		...goesBy("drift", 4, 7.6, 1.56),
		...goesBy("shore", 3, 21, EDGE),
		...hung,
	},
	berths: {
		...rests("wave", 4, 1.56, 0),
		...rests("drift", 4, 1.56, 0),
		...rests("shore", 3, EDGE, 0),
		...hung,
		...all(["ship", "anchor"], alongside),
		ropes: from(BERTH.tied),
	},
	anchors: {
		...underWay,
		...rests("wave", 4, 1.56, 0.5),
		...rests("drift", 4, 1.56, 0.45),
		...rests("shore", 3, EDGE, 0.2),
		...chain,
	},
} satisfies Record<string, Plays>;

// --- the bow, and what crosses before it ---
/** When the boat is no longer seen; and, once that is over, when it comes out again. */
const YACHT = { hides: 6.6, comes: 0.7 };
/** How far those on the deck run to look over the bow. */
const LOOKING = [
	[-0.14, 0.6],
	[0.12, 0.52],
	[0.18, 0.62],
] as const;
const sails = { sways: { every: 2.6, by: 3 } } as const;
const bow = {
	nears: {
		yacht: {
			keys: [
				{ at: 0, to: [-1.55, 0, 0] },
				{ at: 9, to: [-1.0, 0, 0] },
			],
			...sails,
		},
	},
	crosses: {
		yacht: {
			keys: [
				{ at: 0, to: [-1.15, 0, 0] },
				{ at: YACHT.hides, to: [-0.36, 0, 0] },
				{ at: 14, to: [0.1, 0, 0] },
			],
			...sails,
		},
		...Object.fromEntries(
			LOOKING.map(([x, z], i): [string, Played] => [
				`man-${i}`,
				{
					keys: [
						{ at: 1.4 + i * 0.5 },
						{ at: 4.6 + i * 0.5, to: [x, 0, -z], way: "out" },
					],
				},
			]),
		),
	},
	comes: {
		yacht: {
			keys: [
				{ at: 0, to: [0.45, 0, 0] },
				{ at: YACHT.comes, to: [0.6, 0, 0] },
				{ at: YACHT.comes + 1.8, to: [1.05, 0, 0] },
				{ at: YACHT.comes + 9, to: [1.55, 0, 0] },
			],
			...sails,
		},
		...Object.fromEntries(
			LOOKING.map(([x, z], i): [string, Played] => [
				`man-${i}`,
				{ keys: [{ at: 0, to: [x, 0, -z] }] },
			]),
		),
	},
} satisfies Record<string, Plays>;

// --- what goes with the whole ship from outside, as large as it is ---
/** Three metres a second at the most, as such a boat goes; the ship comes on meanwhile, so it comes nearer too. */
const goes = (from: V, to: V, long: number): Plays => {
	const keys = [
		{ at: 0, to: from },
		{ at: long, to },
	];
	return {
		yacht: { about: [0, 1, 0], keys, sways: { every: 4.4, by: 1.6 } },
		sails: { with: "yacht", keys: [{ at: 0 }] },
		wash: { keys },
	};
};
const crossing = {
	nears: goes([33, 0, 22], [13, 0, 13], 9),
	hides: goes([9, 0, 7], [-7, 0, 0], 14),
	comes: goes([-13, 0, 0], [-39, 0, -6], 9),
} satisfies Record<string, Plays>;
/** The large anchor is let go, and goes into the water. */
export const LET_GO = { at: 0.5, water: 1.8, over: 3 };
const [FALL, LONG] = [10.6, 10];
/** Whatever is so far down the chain is seen once the anchor has gone so far: slowly at first. */
const after = (metres: number) =>
	from(LET_GO.at + (LET_GO.water - LET_GO.at) * Math.sqrt(metres / (FALL - 1)));
const letGo: Plays = {
	anchor: {
		keys: [
			{ at: LET_GO.at },
			{ at: LET_GO.water + 0.1, to: [-0.35, -FALL, 0.27], way: "in" },
			{ at: LET_GO.water + 0.11, seen: false },
		],
	},
	...Object.fromEntries(
		Array.from({ length: LONG }, (_, i): [string, Played][] => [
			[`link-${i}`, after(i * 0.97)],
			[`cross-${i}`, after((i + 0.5) * 0.97)],
		]).flat(),
	),
	splash: {
		about: [-0.79, 1, 0.54],
		keys: [
			{ at: 0, seen: false },
			{ at: LET_GO.water, seen: true, size: 0.3 },
			{ at: LET_GO.water + 0.35, size: 1.25, way: "out" },
			{ at: LET_GO.water + 0.8, size: [1.5, 0.05, 1.5], way: "in" },
			{ at: LET_GO.water + 0.81, seen: false },
		],
	},
	foam: {
		about: [-0.79, 1, 0.54],
		keys: [
			{ at: 0, seen: false },
			{ at: LET_GO.water + 0.1, seen: true, size: 0.4 },
			{ at: LET_GO.over, size: [2.1, 1, 2.1], way: "out" },
			{ at: LET_GO.over + 2.6, size: [2.7, 0.1, 2.7] },
			{ at: LET_GO.over + 2.61, seen: false },
		],
	},
};

// --- the compass ---
const CARD: V = [-0.27, 1.02, 0];
/** Where its card stood still when it gave up. */
const STUCK = 140;
const compass = {
	dies: {
		card: {
			about: CARD,
			keys: [
				{ at: 1.5 },
				{ at: 2.4, turn: 300, way: "in" },
				{ at: 3.2, turn: 60 },
				{ at: 4.2, turn: 560, way: "out" },
				{ at: 5.2, turn: 360 + STUCK, way: "out" },
			],
		},
		lamp: { keys: [{ at: 0 }, { at: 4.4, seen: false }] },
		off: from(5.4),
	},
	stays: {
		card: { about: CARD, keys: [{ at: 0, turn: STUCK }] },
		lamp: hidden,
	},
} satisfies Record<string, Plays>;

// --- the two angles ---
const MIDDLE: V = [-0.45, 0.92, 0];
const ANGLES = {
	orange: 4.6,
	whole: 9.6,
	round: 15.5,
	blue: 20.8,
	added: 24.3,
	line: 28.1,
};
const angles: Plays = {
	orange: {
		about: MIDDLE,
		keys: [
			...pops(MIDDLE, ANGLES.orange).keys,
			// (Once more, when it is added to the other.)
			{ at: ANGLES.added, size: 1 },
			{ at: ANGLES.added + 0.3, size: 1.14, way: "out" },
			{ at: ANGLES.added + 0.8, size: 1 },
		],
	},
	north: pops(MIDDLE, ANGLES.whole - 0.6),
	whole: pops(MIDDLE, ANGLES.whole + 0.6),
	round: from(ANGLES.round, ANGLES.blue - 2.2),
	blue: pops(MIDDLE, ANGLES.blue),
	sight: from(ANGLES.orange - 0.6),
	line: drawn(MIDDLE, ANGLES.line, 1),
};

// --- a needle that does not point north ---
const PIVOT: V = [0, 0.9, 0];
/** How far it is off by the iron of the ship, and with where it is as well. */
const [BY_TURN, BY_BOTH] = [9, 26] as const;
const OFF = { strays: 2.6, reasons: 4.8, other: 9.5, mended: 12.4 };
const needle: Plays = {
	needle: {
		about: PIVOT,
		keys: [
			{ at: OFF.strays },
			{ at: OFF.strays + 0.5, turn: BY_BOTH + 9, way: "out" },
			{ at: OFF.strays + 1, turn: BY_BOTH - 5 },
			{ at: OFF.strays + 1.5, turn: BY_BOTH },
			{ at: OFF.mended },
			{ at: OFF.mended + 0.8, turn: BY_TURN, way: "out" },
			{ at: OFF.mended + 1.4 },
			{ at: OFF.mended + 2.2, turn: 0, way: "out" },
		],
	},
	turn: from(OFF.reasons),
	place: from(OFF.other),
};

export const blasts = {
	fixchart: {
		...picture,
		label: "動く海の地図",
		means:
			"A map of a harbour with a narrow deep way, on which lines are drawn from three landmarks",
		...board,
		...choices(
			"fixchart",
			"whether three lines come one by one and tell where the ship is, a clock lets there be time for two, one and two of them only, the three leave a large triangle, or they meet, with how it went before over that",
			allRaised(charts),
		),
	},
	sumcards: {
		...picture,
		label: "足し算の札",
		means:
			"Cards on a board, one for each sum: two blue ones, for the iron of the ship and for the place, make the way that the ship points, and an orange one for a landmark makes one line of that",
		...board,
		...choices(
			"sumcards",
			"whether the nine cards of three lines come one by one and are counted, one card is added twice, or what all three have alike becomes one so that five are left",
			allRaised(cards),
		),
	},
	sumfigures: {
		...picture,
		label: "一本の線の、数の札",
		means:
			"The sums with their figures: 87, less 1 and 14 more, are 100, and that goes to one landmark after the other",
		...board,
		...choices(
			"sumfigures",
			"whether 100 is made out once and then goes to two landmarks, or it is seen how such a figure stands on paper, 226 and 14 and 3, and goes to two landmarks from there",
			allRaised(figures),
		),
	},
	workbars: {
		...picture,
		label: "仕事をならべた図",
		means:
			"The sums of three lines as cards in rows, with how many they are: nine by one alone, five once what they have alike is made out but once, and three and two as two people share them",
		...board,
		plays: { "": raised(ways) },
	},
	samemap: {
		...picture,
		label: "四人の同じ地図",
		means:
			"Four people who each draw the same map, until one map is there for all of them",
		...board,
		plays: { "": raised(maps) },
	},
	coastship: {
		...moves,
		version: 2,
		label: "ヘリコプター揚陸艦の模型",
		means:
			"A model of a helicopter carrier with a starboard island, two helicopters on deck, a single stopped screw and an anchor at the bow, with the water and shore going by, or a pier",
		straight: 0.3,
		size: [3.7, 1.96, 0.82],
		...choices(
			"coastship",
			"whether it goes on, the water and the shore going by, lets go its anchor after 2.7 seconds and comes to rest, or comes alongside a pier in five seconds and is tied up",
			ship,
		),
	},
	bowview: {
		...moves,
		label: "飛行甲板の先と、横切るヨット",
		means:
			"The flight deck as seen from the bridge, with a sailing boat that crosses the bow, is hidden and comes out again",
		straight: 0.3,
		size: [3.6, 1.95, 1.95],
		...choices(
			"bowview",
			"whether the boat comes near, goes by before the bow until it is hidden, or comes out again",
			bow,
		),
	},
	sloop: {
		...moves,
		label: "帆を張ったヨット",
		means:
			"A sailing boat ten metres long under sail, for the water before the bow of a whole ship: it goes across that from its port side",
		size: [12, 13.9, 5.5],
		...choices(
			"sloop",
			"whether it comes near from the port side, goes by right before the bow, or comes out again to starboard",
			crossing,
		),
	},
	bower: {
		...moves,
		label: "大きな船のいかり",
		means:
			"The starboard anchor of a whole ship, let go half a second after it comes open: it falls into the water with its chain after it",
		size: [2.75, 10.15, 3.6],
		plays: { "": letGo },
	},
	longpier: {
		version: 1,
		label: "大きな船の桟橋",
		means:
			"A pier two hundred metres long on piles, with a shed, lamps, a way over the water to the land and the ropes that a whole ship is tied up with, all to its starboard side",
		can: [],
		size: [336.3, 14.3, 208.7],
	},
	shipcompass: {
		...moves,
		label: "船の、北を教える機械と磁石",
		means:
			"A stand with two round dials: on the left the machine that tells where north is, on the right a compass",
		straight: 0.5,
		size: [1.1, 1.28, 0.46],
		pages: { any: { from: 0.56, to: 1.3, wide: 1.2 } },
		...choices(
			"shipcompass",
			"whether the machine goes wild and stops, or has stopped",
			compass,
		),
	},
	twoangles: {
		...picture,
		label: "二つの向きを足す図",
		means:
			"A ship from above, with how far its bow is from north and how far a landmark is from its bow",
		...board,
		plays: { "": raised(angles) },
	},
	needleoff: {
		...picture,
		label: "北からずれる磁石",
		means:
			"A compass from above whose needle is off north for two reasons, the iron of the ship and where it is, until both are put right",
		...board,
		plays: { "": raised(needle) },
	},
	tablechart: {
		version: 1,
		label: "机の上の海の地図",
		means:
			"The map of a harbour on paper with some lines in pencil, for a table: its top is away from whoever stands behind that. Nobody can carry it",
		can: [],
		size: [0.56, 0.006, 0.4],
	},
	logbook: {
		version: 1,
		label: "数字のノート",
		means:
			"A notebook that lies open, with columns of figures and room for more, for a table. Nobody can carry it",
		can: [],
		size: [0.34, 0.02, 0.235],
	},
	camcorder: {
		version: 1,
		label: "録画機",
		means:
			"A camera of the eighties for moving pictures, had in one hand by the handle on it; whoever has it looks through it with one eye (`peep`)",
		can: ["pickUp", "putDown"],
		size: [0.09, 0.142, 0.282],
		held: { palm: [0, 0.142, 0], about: 0.03 },
		peeps: [0.026, 0.104, -0.126],
	},
} satisfies Record<string, Model>;
