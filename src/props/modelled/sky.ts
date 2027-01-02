/** How the parts of the things of the tale of those who measured without going there go, second by second (./playing.ts): shadows that go over the moon and the sun, a finger that jumps from eye to eye, ground that bends, and how far away the moon was found to be. Numbers alone; the parts are made in scripts/stage-props/measuring.py. */
import type { V } from "../../algorithms/vector";
import type { Key, Played, Plays } from "./playing";

const none: Played = { keys: [{ at: 0, seen: false }] };
const stays: Played = { keys: [{ at: 0 }] };
const hidden = (...names: string[]): Plays =>
	Object.fromEntries(names.map((name) => [name, none]));
/** It is not there, and then it is. */
const comes = (at: number): Played => ({
	keys: [
		{ at: 0, seen: false },
		{ at, seen: true, way: "jump" },
	],
});
const goes = (at: number): Played => ({
	keys: [
		{ at: 0, seen: true },
		{ at, seen: false, way: "jump" },
	],
});
/** Along the board, from one place to another. */
const along = (
	from: number,
	to: number,
	since: number,
	till: number,
	high = 0,
): Key[] => [
	{ at: since, to: [from, high, 0] },
	{ at: till, to: [to, high, 0] },
];

// --- the moon, half of it as wide as that: the edge of the shadow is where its middle is in the file ---
const MOON = 0.5;
const [CLEAR, HALF, OVER] = [-MOON - 0.02, -0.05, MOON + 0.06];
export const bitten: Plays = {
	shade: { keys: along(CLEAR, HALF, 0, 9) },
	...hidden("moon-red", "leaves", "plate"),
};
/** What a plate would throw. */
export const byPlate: Plays = {
	plate: { keys: along(-0.98, 0.98, 2.5, 13) },
	...hidden("moon-red", "leaves", "shade"),
};
export const turnsRed: Plays = {
	shade: { keys: along(HALF, OVER, 0, 4.6) },
	"moon-red": comes(5),
	...hidden("leaves", "plate"),
};
export const comesBack: Plays = {
	leaves: { keys: along(-OVER, OVER, 0.8, 8.8) },
	"moon-red": goes(0.8),
	...hidden("shade", "plate"),
};
// --- the shadow of the Earth from beside ---
/** Metres that the moon comes from over the shadow, and seconds till all of it is in there. */
const down = (seen: Key[]): Played => ({
	keys: [
		{ at: 0, to: [0, 0.72, 0], ...(seen.length && { seen: false }) },
		...seen,
		{ at: 8, to: [0, 0, 0] },
	],
});
/** Seconds at which the moon is near by, and at which it is far off. */
const [NEAR_, FAR_] = [4.7, 6.7];
export const goesIn: Plays = {
	bright: down([]),
	dim: down([{ at: 6.7, to: [0, 0.12, 0], seen: true }]),
	...hidden("wide-near", "wide-far"),
};
/** How wide the shadow is where it is near, and where it is far. */
export const compared: Plays = {
	...hidden("bright", "dim"),
	"wide-near": comes(NEAR_),
	"wide-far": comes(FAR_),
};

// --- the sun, and the moon before it ---
const two = ["pair", "suns", "first", "second", "night", "line", "level"];
/** Metres that the moon passes over the middle of the sun in the south: a fifth of all its width. */
const [BIG, LESS] = [0.44, 0.33];
/** When as much of it is hidden as will be, in the north and in the south. */
const [COVERS, LEAVES] = [5.9, 5.3];
export const allHidden: Plays = {
	shade: { keys: along(1.1, 0, 0, COVERS) },
	dark: comes(COVERS),
	black: comes(COVERS),
	...hidden(...two),
};
export const fifthLeft: Plays = {
	shade: { keys: along(1.1, 0, 0, LEAVES, 0.4 * BIG) },
	...hidden("dark", "black", ...two),
};
export const bothTowns: Plays = {
	...hidden("shade", "dark", "black"),
	first: { keys: along(2.06 * LESS, 0, 0, 7) },
	second: { keys: along(2.06 * LESS, 0, 0, 7) },
	night: comes(7),
	level: comes(14.4),
};
// --- the stars in the south: all of them higher, for whoever has gone further south ---
export const comesUp: Plays = {
	low: {
		keys: [
			{ at: 2.6, to: [0, 0, 0] },
			{ at: 12.6, to: [0, 0.5, 0], way: "out" },
		],
	},
};

// --- a finger, with one eye and with the other ---
/** Seconds with each eye, and how far to a side the finger is then. */
const [LOOK, JUMPS] = [1.7, 0.42];
/** From when on it is held further away. */
const STRETCHED = 19;
/** Which eyes are open, from when on: the right one alone sees the finger more to the left. */
const looks = [
	{ at: 0, left: true, right: true },
	...Array.from({ length: 18 }, (_, i) => ({
		at: 0.8 + i * LOOK,
		left: i % 2 === 1,
		right: i % 2 === 0,
	})),
];
const eye = (side: "left" | "right", open: boolean): Played => ({
	keys: looks.map((it) => ({
		at: it.at,
		seen: it[side] === open,
		way: "jump",
	})),
});
export const blinks: Plays = {
	...hidden("space", "globe", "between"),
	hand: {
		about: [0, 0, 0],
		keys: looks.map(({ at, left, right }) => {
			// The arm has been stretched out: it is smaller, and jumps less.
			const size = at < STRETCHED ? 1 : 0.55;
			const far = JUMPS * (size < 1 ? 0.3 : 1);
			return {
				at,
				to: [left === right ? 0 : left ? far : -far, 0, 0],
				size,
				way: "jump",
			};
		}),
	},
	"left-open": eye("left", true),
	"left-shut": eye("left", false),
	"right-open": eye("right", true),
	"right-shut": eye("right", false),
};
/** The Earth from the moon, and what lies between two places there. */
export const twoPlaces: Plays = hidden(
	"street",
	"hand",
	"left-open",
	"left-shut",
	"right-open",
	"right-shut",
);

// --- angles, and how long the line is ---
const ANGLES = [18, 42, 66, 90, 120];
const EACH = 2.1;
const during = (i: number): Played => ({
	keys: [
		{ at: 0, seen: i === 0 },
		...(i ? [{ at: i * EACH, seen: true, way: "jump" as const }] : []),
		...(i < ANGLES.length - 1
			? [{ at: (i + 1) * EACH, seen: false, way: "jump" as const }]
			: []),
	],
});
const steps = (key: (i: number) => Omit<Key, "at">): Key[] =>
	ANGLES.flatMap((_, i) => [
		{ at: i * EACH, ...key(i) },
		{ at: (i + 1) * EACH - 0.6, ...key(i) },
	]);
export const longer: Plays = {
	ray: {
		about: [-0.8, 1, 0],
		keys: steps((i) => ({ turn: -ANGLES[i]! })),
	},
	row: { keys: steps((i) => ({ to: [0, -0.27 * i, 0] })) },
	...Object.fromEntries(
		ANGLES.flatMap((_, i) => [
			[`line-${i}`, during(i)],
			[`wedge-${i}`, during(i)],
		]),
	),
};

// --- the way to the moon ---
const row = (name: string, many: number, at: (i: number) => Played): Plays =>
	Object.fromEntries(
		Array.from({ length: many }, (_, i) => [`${name}-${i}`, at(i)]),
	);
/** Seconds at which there is one of each instead of the rows. */
const PAIR = 22.4;
const till = (at: number, gone: number): Played => ({
	keys: [
		{ at: 0, seen: false },
		{ at, seen: true, way: "jump" },
		{ at: gone, seen: false, way: "jump" },
	],
});
/** Second at which one moon comes out of its row, and how large it is there: it grows till it is as large as beside the Earth. */
const [PICKED, SMALL] = [17.5, 0.075];
/** Ten moons at a time, and then three Earths; and in the end one of each. */
export const rows: Plays = {
	...row("ten", 11, (i) => till(0.4 + 0.25 * i, PAIR)),
	...row("three", 10, (i) => till(4.8 + 0.22 * i, PAIR)),
	beside: none,
	one: {
		about: [0.62, 1, 0],
		keys: [
			{ at: 0, to: [0, 0.32, 0], size: SMALL, seen: false },
			{ at: PICKED, seen: true, way: "jump" },
			{ at: PICKED + 1.6, to: [0, 0, 0], size: 1, way: "out" },
		],
	},
	pair: comes(PAIR),
	// (The moon at the end is as large as the one that is taken out: one of them only is to be seen.)
	ends: goes(PICKED),
	...hidden("ball"),
	...row("hole", 10, () => none),
	...row("each", 10, () => none),
	...row("full", 10, () => none),
};
/** Seconds at which a ball comes between the coin and the moon. */
const BALL = 10.2;
/** From beside: with every hole on the way to the coin comes a moon on the way to the moon. */
export const tenEach: Plays = {
	...hidden("ends", "pair", "one"),
	...row("ten", 11, () => none),
	...row("three", 10, () => none),
	...row("hole", 10, (i) => comes(0.6 + 0.5 * i)),
	...row("full", 10, (i) => comes(0.6 + 0.5 * i)),
	ball: comes(BALL),
	...row("each", 10, (i) => comes(BALL + 1.6 + 0.17 * i)),
};

// --- the coin ---
export const fits: Plays = {
	coin: {
		keys: [
			{ at: 0, to: [1.5, -1.9, 0.2] },
			{ at: 1.9, to: [0.16, 0.12, 0], way: "out" },
			{ at: 2.9, to: [0, 0, 0] },
		],
	},
};

// --- ground that bends ---
const [LONG, SIDES, GROUND] = [0.24, 4, 1];
/** Degrees from each piece to the next: more than there are, so that they are seen. */
const BENDS = 10;
const bends = (till: number, most: number): Plays =>
	Object.fromEntries(
		[-1, 1].flatMap((side) =>
			Array.from({ length: SIDES }, (_, i): [string, Played] => {
				const name = side < 0 ? "north" : "south";
				return [
					`${name}-${i + 1}`,
					{
						about: [side * (i + 0.5) * LONG, GROUND, 0],
						...(i && { with: `${name}-${i}` }),
						keys: [{ at: 0 }, { at: till, turn: side * most }],
					},
				];
			}),
		),
	);
/** It comes down from straight above, everywhere. */
const shines: Played = {
	keys: Array.from({ length: 80 }, (_, i): Key[] => {
		const at = (i - 20) * 1.1;
		return [
			{ at, to: [0, 0, 0], way: "jump" },
			{ at: at + 1.09, to: [0, -0.28, 0] },
		];
	}).flat(),
};
export const bentGround: Plays = {
	...bends(5, BENDS),
	rays: shines,
	shade: {
		about: [-0.66, GROUND, 0.1],
		with: "north-3",
		keys: [
			{ at: 0, size: [0, 1, 1] },
			{ at: 5, size: 1 },
		],
	},
};

// --- the sundial ---
const [TOP, BOWL, FIFTIETH] = [0.26, 0.2, 7.2];
/** Its shadow is in three pieces; by noon the later ones lie under the first. */
const NOON = 3.5;
const slides = (i: number): Played => ({
	about: [0, TOP, 0],
	keys: [{ at: 0 }, { at: NOON, turn: -i * FIFTIETH }],
});
const shrinks: Plays = {
	"shade-1": slides(1),
	"shade-2": slides(2),
	...hidden("circle", "one"),
};
export const noShadow: Plays = {
	...Object.fromEntries(
		Object.entries(shrinks).map(([name, it]) => [
			name,
			name.startsWith("shade")
				? {
						...it,
						keys: [
							...it.keys,
							{ at: NOON + 0.01, seen: false, way: "jump" as const },
						],
					}
				: it,
		]),
	),
	"shade-0": {
		about: [0, TOP - BOWL, 0],
		keys: [
			{ at: NOON + 0.8, size: 1 },
			{ at: NOON + 2.3, size: 0 },
		],
	},
};
export const shortShadow: Plays = { ...shrinks, "shade-0": stays };
/** Metres that all of the round comes up out of the bowl, to be seen: in the file it is up there. */
const OUT = 0.245;
const lifted = (since: number): Played => ({
	keys: [
		{ at: 0, to: [0, -OUT, 0], seen: false },
		{ at: since, seen: true, way: "jump" },
		{ at: 6 },
		{ at: 7.4, to: [0, 0, 0] },
	],
});
export const aFiftieth: Plays = {
	...hidden("shade-1", "shade-2"),
	"shade-0": stays,
	one: lifted(1),
	circle: lifted(5.2),
};

// --- the Earth in fifty pieces ---
/** When it is told how wide it is, and when that is laid round its edge. */
const [WIDE, ROUND_IT] = [28.1, 34.2];
export const allFifty: Plays = {
	...Object.fromEntries(
		[1, 2, 3, 4].map((i) => [`one-${i}`, comes(0.4 + 0.6 * i)]),
	),
	...Object.fromEntries(
		Array.from({ length: 9 }, (_, i) => [`five-${i}`, comes(3.4 + 0.35 * i)]),
	),
	width: {
		keys: [
			{ at: 0, seen: false },
			{ at: WIDE, size: [0.001, 1, 1], seen: true },
			{ at: WIDE + 1.6, size: 1 },
		],
	},
	...Object.fromEntries(
		[0, 1, 2].map((i) => [`laid-${i}`, comes(ROUND_IT + 0.85 * i)]),
	),
};

// --- how far away the moon is, in Earths ---
const [GLOBE, FIRST, UP] = [0.2, -4.1, 1.95];
/** Where it is in the file, as it is; and the middle of what was found the first time. */
const [IS, ONCE] = [30, 38.5];
/** Seconds till the two lines have met: as long as somebody walks who goes along under them. */
const MEET = 7.6;
/** Degrees from the middle of the Earth at which they leave it. */
const LEAVES_AT = 60;
const off = (earths: number): V => [(earths - IS) * GLOBE, 0, 0];
const lune = (keys: readonly Key[], ring = keys): Plays => ({
	moon: { keys },
	foot: { keys },
	ring: { about: [FIRST + IS * GLOBE, UP, 0], keys: ring },
});
/** Earths between it and the first of them: so many of them, each there from its second on. */
const COUNTED = 38;
const globes = (many: number, at: (i: number) => number): Plays =>
	Object.fromEntries(
		Array.from({ length: COUNTED }, (_, i) => [
			`globe-${i}`,
			i < many ? comes(at(i)) : none,
		]),
	);
/** One of the two lines, by how many Earths it is long. */
const line = (side: number, long: readonly [number, number][]): Played => {
	const a = (LEAVES_AT * Math.PI) / 180;
	return {
		about: [
			FIRST + (GLOBE / 2) * Math.cos(a),
			UP + side * (GLOBE / 2) * Math.sin(a),
			0,
		],
		keys: long.map(([at, earths]) => ({ at, size: [earths / IS, 1, 1] })),
	};
};
/** Seconds at which, were the angle wider, or narrower, they would meet nearer, or further off; and so many Earths off. */
const ELSE: readonly [number, number][] = [
	[14.8, ONCE],
	[17, 22],
	[18.5, 22],
	[20, 42],
	[20.8, 42],
	[21.8, ONCE],
];
const meets = (side: number): Played =>
	line(side, [[0.4, 0], [MEET, ONCE], ...ELSE]);
/** Seconds at which each Earth comes between: three are counted aloud, and two of those later on; the others come fast. And at which it is told what was found. */
const COUNTS = [
	[0, 47.1],
	[2, 48.7],
	[21, 52],
	[22, 53.2],
	[COUNTED - 1, 54.8],
] as const;
const FOUND = 60.3;
const nth = (i: number) => {
	const next = Math.max(
		1,
		COUNTS.findIndex(([many]) => many >= i),
	);
	const [[a, from], [b, to]] = [COUNTS[next - 1]!, COUNTS[next]!];
	return from + ((to - from) * (i - a)) / (b - a);
};
/** Where the moon is as the lines meet, and then with them. */
const found = ELSE.map(([at, earths]) => ({ at, to: off(earths) }));
export const triangle: Plays = {
	upper: meets(1),
	lower: meets(-1),
	...lune(
		[
			{ at: 0, to: off(ONCE), seen: false },
			{ at: MEET, seen: true, way: "jump" },
			...found,
		],
		// (The ring closes round it: there it is.)
		[
			{ at: 0, to: off(ONCE), size: 4, seen: false },
			{ at: MEET, seen: true, way: "jump" },
			{ at: MEET + 0.7, size: 1, way: "out" },
			...found,
		],
	),
	first: comes(FOUND),
	second: none,
	// (Whoever counts them walks from the moon to the Earth.)
	...globes(COUNTED, (i) => nth(COUNTED - 1 - i)),
};
/** Seconds at which the second answer is there, and at which the moon goes to where it is. */
const [AGAIN, GOES] = [7.6, 16.2];
/** Second at which the lines go back to where they met at first, and the moon stays. */
const WRONG = 51.8;
/** (The lines go with it: a little wider an angle, and they meet so much nearer.) */
const nearer = (side: number): Played =>
	line(side, [
		[GOES, ONCE],
		[GOES + 2, IS],
		[WRONG, IS],
		[WRONG + 1, ONCE],
		[WRONG + 2, ONCE],
		[WRONG + 3, IS],
	]);
export const thirty: Plays = {
	upper: nearer(1),
	lower: nearer(-1),
	...lune([
		{ at: 0, to: off(ONCE) },
		{ at: GOES, to: off(ONCE) },
		{ at: GOES + 2, to: off(IS) },
	]),
	first: stays,
	second: comes(AGAIN),
	...globes(IS - 1, (i) => GOES + 2.8 + 0.07 * i),
};
