/**
 * What is done by hand on the desks of ./blank-place.ts: a grain goes to the scales, cards to their places, a pen over
 * a page. The thing goes by its seconds, and so do the fingers that have hold of it (`handled`, ./handled.ts). Metres of
 * scripts/stage-props/blank_place.py, Y up. What is to be read there is turned to whoever sits behind it (`looksBack`).
 */
import type { V } from "../../algorithms/vector";
import { choices, from } from "./darwin";
import type { Holds } from "./handled";
import type { Model } from "./plans";
import type { Key, Played, Plays } from "./playing";

const moves = { version: 1, can: ["comeOpen"], straight: 0 } as const;
const gone: Played = { keys: [{ at: 0, seen: false }] };
const there: Played = { keys: [{ at: 0 }] };
const until = (at: number): Played => ({
	keys: [{ at: 0 }, { at, seen: false }],
});
const less = ([a, b, c]: V, [x, y, z]: V): V => [a - x, b - y, c - z];
const over = ([x, y, z]: V, by: number): V => [x, y + by, z];

/** A pen or a pair of tweezers: where its end is in the file, where it lies until then, and how far it is laid over and round there. */
type Tool = { tip: V; rest: V; lays: number; spin: number };
/** Without a place it stays where it is; without a way it goes there softly. */
type Step = { at: number; to?: V; way?: Key["way"] | "even" };
/** Taken up at a second, its end led through all those places, and laid back where it was by another. */
const led = (
	{ tip, rest, lays, spin }: Tool,
	[takes, leaves]: readonly [number, number],
	steps: readonly Step[],
): Played => {
	const lying = { to: less(rest, tip), tip: lays, spin };
	const up = { to: over(less(rest, tip), 0.05), tip: 0, spin: 0 };
	return {
		about: tip,
		keys: [
			{ at: takes + 0.1, ...lying },
			{ at: takes + 0.5, ...up, way: "soft" },
			...steps.map(({ at, to, way = "soft" }): Key => ({
				at,
				...(to && { to: less(to, tip) }),
				...(way !== "even" && { way }),
			})),
			{ at: leaves - 0.45, ...up, way: "soft" },
			{ at: leaves - 0.05, ...lying, way: "soft" },
		],
	};
};
/** How far along from its end the fingers have a tool, up and toward whoever has it (`-1` looks at those who watch). */
const gripOf = ({ tip: [x, y, z] }: Tool, far: number, back: 1 | -1): V => [
	x,
	y + far * 0.8,
	z - back * far * 0.6,
];

// --- the scales ---
const BEAM: V = [0.02, 0.306, 0];
/** Degrees that they lie over to the weights as long as the grain is not there. */
const TILT = 7;
const RADIANS = Math.PI / 180;
const DISH: V = [-0.295, 0.0135, -0.055];
const tweezers: Tool = {
	tip: DISH,
	rest: [-0.25, 0.004, 0.03],
	lays: -50,
	spin: 28,
};
/** The pan as it is up there: a place in it. */
const PAN: V = [-0.144, 0.1045 + 0.165 * Math.sin(TILT * RADIANS), 0];
/** When the grain is taken, and when it lies in the pan. */
export const LAID = { taken: 2.35, down: 4.15, away: 5.7 } as const;
/** To and fro about the middle, less each time: slow where they turn, quick as they go through. */
const swung = (from: number, first: number): Key[] => {
	const [every, less, times] = [0.52, 0.66, 7];
	return [
		{ at: from, turn: first },
		...Array.from({ length: times }, (_, i) => {
			const at = from + i * every;
			const next =
				i === times - 1 ? 0 : (i % 2 ? 1 : -1) * first * less ** (i + 1);
			return [
				{ at: at + every / 2, turn: 0, way: "in" },
				{ at: at + every, turn: next, way: "out" },
			] satisfies Key[];
		}).flat(),
	];
};
const scales = (
	keys: readonly Key[],
	ends: readonly [string, string],
): Plays => {
	const pan = (x: number): Played => ({
		with: "beam",
		about: [x, 0.3, 0],
		keys: keys.map(({ turn = 0, ...key }) => ({ ...key, turn: -turn })),
	});
	return {
		beam: { about: BEAM, keys },
		[ends[0]]: pan(-0.145),
		[ends[1]]: pan(0.185),
	};
};
const weighing = (written: "first" | undefined): Plays => ({
	...scales(swung(LAID.down, TILT), ["left", "right"]),
	tweezers: led(
		tweezers,
		[1, LAID.away],
		[
			{ at: 1.9, to: over(DISH, 0.03) },
			{ at: LAID.taken - 0.15, to: DISH },
			{ at: LAID.taken },
			{ at: LAID.taken + 0.45, to: over(DISH, 0.13) },
			{ at: 3.6, to: over(PAN, 0.04) },
			{ at: LAID.down - 0.1, to: PAN },
			{ at: LAID.down },
			{ at: LAID.down + 0.4, to: [PAN[0], PAN[1] + 0.03, -0.09] },
		],
	),
	"grain-0": until(LAID.taken),
	"grain-1": {
		with: "tweezers",
		keys: [
			{ at: 0, seen: false },
			{ at: LAID.taken, seen: true },
			{ at: LAID.down, seen: false },
		],
	},
	"grain-2": { ...from(LAID.down), with: "left" },
	// (As it is said, and not before.)
	first: written ? from(LAID.down + 11.4) : gone,
	...(!written && { slate: gone }),
});
const weighed: Plays = {
	...scales([{ at: 0, turn: 0 }], ["left", "right"]),
	tweezers: {
		about: DISH,
		keys: [
			{
				at: 0,
				to: less(tweezers.rest, DISH),
				tip: tweezers.lays,
				spin: tweezers.spin,
			},
		],
	},
	"grain-0": gone,
	"grain-1": gone,
	"grain-2": { with: "left", keys: [{ at: 0 }] },
	first: there,
};
const byTweezers: Holds[] = [
	{ from: 1, to: LAID.away, at: gripOf(tweezers, 0.072, 1), part: "tweezers" },
];

// --- six grains into one ---
const GRAIN = (i: number): V => [-0.022 + (i - 2.5) * 0.027, 0.0095, -0.006];
const pusher: Tool = {
	tip: [-0.1015, 0.0125, -0.006],
	rest: [-0.075, 0.0125, -0.034],
	lays: -47,
	spin: 14,
};
/** When it begins to push, and how long it does. */
export const SWEEP = { from: 2.1, long: 3 } as const;
const reached = (i: number) => SWEEP.from + (SWEEP.long * i) / 5;
const pushed = (i: number) => 0.027 * i;
const together: Plays = {
	tweezers: led(
		pusher,
		[1, SWEEP.from + SWEEP.long + 1.3],
		[
			{ at: SWEEP.from - 0.05, to: pusher.tip },
			{
				at: reached(5),
				to: over(
					[pusher.tip[0] + pushed(5) - 0.004, pusher.tip[1], pusher.tip[2]],
					0,
				),
				way: "even",
			},
		],
	),
	...Object.fromEntries(
		[0, 1, 2, 3, 4, 5].map((i) => [`grain-${i}`, until(reached(i))]),
	),
	ingot: {
		about: GRAIN(0),
		keys: [
			{ at: 0, seen: false },
			...[0, 1, 2, 3, 4, 5].flatMap((i): Key[] => {
				const was = Math.cbrt(Math.max(1, i));
				const is = Math.cbrt(i + 1);
				return [
					{ at: reached(i), seen: true, size: was, to: [pushed(i), 0, 0] },
					{
						at: reached(i) + 0.16,
						size: is,
						to: [pushed(Math.min(5, i + 0.27)), 0, 0],
					},
				];
			}),
		],
	},
};

// --- what melts between the fingers ---
/** When the first drop falls, and when nothing is left between them. */
export const MELTS = { from: 2.3, gone: 4.8 } as const;
const HELD = 0.077;
const melting: Plays = {
	lump: {
		about: [0, 0.0339, 0],
		keys: [
			{ at: 1.15 },
			{ at: 1.75, to: [0, HELD, 0], way: "soft" },
			{ at: MELTS.from - 0.2, size: 1 },
			{ at: MELTS.gone - 0.4, size: 0.42 },
			{ at: MELTS.gone, size: 0 },
		],
	},
	...Object.fromEntries(
		[0, 1, 2, 3].map((i) => {
			const at = MELTS.from + i * 0.6;
			return [
				`drop-${i}`,
				{
					about: [0, 0.08, 0],
					keys: [
						{ at: 0, seen: false, size: 0.2 },
						{ at: at - 0.3, seen: true, size: 0.2, to: [0, 0.008 * i, 0] },
						{ at, size: 1, way: "in" },
						{ at: at + 0.13, to: [0, -0.064, 0], way: "in" },
						{ at: at + 0.14, seen: false },
					],
				} satisfies Played,
			];
		}),
	),
	pool: {
		about: [0, 0.0063, 0],
		keys: [
			{ at: 0, seen: false, size: 0.3 },
			...[0, 1, 2, 3].flatMap((i): Key[] => {
				const at = MELTS.from + i * 0.6 + 0.12;
				return [
					{ at, seen: true, size: i ? Math.cbrt(i / 4) : 0.3 },
					{ at: at + 0.3, size: Math.cbrt((i + 1) / 4), way: "out" },
				];
			}),
		],
	},
};

// --- cards on the desk ---
const place = (column: number, row: number): V => [
	-0.256 + 0.128 * column,
	0.011,
	-0.092 + 0.184 * row,
];
/** Where the fingers are on a card: at its lower edge, a little to the right. */
const onCard = (at: V): V => [at[0] + 0.018, at[1] + 0.004, at[2] + 0.05];
/** Those that are not there yet, right before them: their arm is not over the others then. */
const PILE: V = [0.075, 0.012, 0.2];
/** Lifted a little and laid, or pushed over the table. */
const goes = (
	about: V,
	at: V,
	[takes, lays]: readonly [number, number],
	spin = 9,
	high = 0.035,
): Played => {
	const [x, y, z] = less(at, about);
	const half = (takes + lays) / 2;
	return {
		about,
		keys: [
			{ at: takes, to: [x, y, z], spin },
			{ at: half, to: [x / 2, y / 2 + high, z / 2], spin: spin / 2, way: "in" },
			{ at: lays, to: [0, 0, 0], spin: 0, way: "out" },
		],
	};
};
const unseen = {
	"card-11": gone,
	"card-12": gone,
	"found-1": gone,
	"found-2": gone,
};
const onDesk = [
	"card-00",
	"card-01",
	"card-02",
	"card-03",
	"card-04",
	"card-10",
	"card-13",
	"card-14",
];
const lying = Object.fromEntries(onDesk.map((name) => [name, there]));
/** (A part that no play names would lie the other way round.) */
const asked = { ...lying, "card-11": there, "card-12": there };
/** From where each lies in the end: metres along the desk, and degrees; and on how many others, one over the other. */
const STREWN: Readonly<
	Record<string, readonly [number, number, number, number]>
> = {
	"card-00": [0.05, 0.03, 24, 0],
	"card-01": [0.2, 0.05, -31, 0],
	"card-02": [-0.17, 0.02, 12, 2],
	"card-03": [0.05, 0.06, -16, 1],
	"card-04": [-0.1, 0.02, 38, 2],
	"card-10": [0.12, -0.03, -21, 1],
	"card-13": [-0.24, 0.0, 17, 2],
	"card-14": [-0.05, -0.06, -35, 0],
};
/** Metres from one to the next over it: what is written stands 1.2 mm over its card, and has to stay under the next. */
const OVER = 0.0024;
/** How much higher than the lowest each is in the file (`carddesk` in scripts/stage-props/blank_place.py). */
const lifted = (name: string) =>
	0.0007 * ((Number(name[5]) * 5 + Number(name[6])) % 3);
const at = (name: string) => place(Number(name[6]), Number(name[5]));
/** The three that are dealt last, and when each is taken. */
const DEALT = { "card-02": 1, "card-13": 2.9, "card-04": 4.8 } as const;
const DEALS = 1.05;
const strewn: Plays = {
	still: there,
	...unseen,
	...Object.fromEntries(
		Object.entries(STREWN).map(([name, [wide, deep, spin, on]]) => {
			const about = at(name);
			const [x, z] = [wide * 0.8, deep * 0.8];
			const lies: Pick<Key, "to" | "spin"> = {
				to: [x, OVER * on - lifted(name), z],
				spin,
			};
			const takes = own(DEALT, name);
			if (takes === undefined)
				return [name, { about, keys: [{ at: 0, ...lies }] }];
			const pile = less(PILE, about);
			return [
				name,
				{
					about,
					keys: [
						{
							at: takes,
							to: over(pile, 0.004 * (4 - Math.round(takes))),
							spin: 8,
						},
						{
							at: takes + DEALS / 2,
							to: [(pile[0] + x) / 2, 0.045, (pile[2] + z) / 2],
							spin: (8 + spin) / 2,
							way: "in",
						},
						{ at: takes + DEALS, ...lies, way: "out" },
					],
				} satisfies Played,
			];
		}),
	),
};
function own(all: Readonly<Record<string, number>>, name: string) {
	return name in all ? all[name] : undefined;
}
const dealing: Holds[] = Object.entries(DEALT).map(([name, takes]) => ({
	from: takes,
	to: takes + DEALS + 0.1,
	at: onCard(at(name)),
	part: name,
}));

const [ARSENIC, SELENIUM] = [place(3, 1), place(4, 1)];
/** Under aluminium: where the next heavier would come, were they in a line without a gap. */
const NEXT = place(1, 1);
const CLOSE: Pick<Key, "to" | "spin"> = { to: less(NEXT, ARSENIC), spin: 0 };
const waits: Played = {
	about: SELENIUM,
	keys: [{ at: 0, to: [0.012, 0, 0.016], spin: 11 }],
};
/** When arsenic goes on, after a long rest of the hand on it; and when selenium is put straight. */
export const SHIFTS = { arsenic: 11.5, selenium: 14.1 } as const;
/** When arsenic is laid next to zinc. */
export const LAYS = 6.1;
const cards = {
	strewn,
	next: {
		still: there,
		...unseen,
		...lying,
		"card-14": waits,
		"card-13": {
			about: ARSENIC,
			keys: [
				{ at: LAYS, to: less(over(SELENIUM, 0.004), ARSENIC), spin: 6 },
				{ at: LAYS + 0.55, to: [-0.08, 0.05, 0.01], spin: 3, way: "in" },
				{ at: LAYS + 1.1, ...CLOSE, way: "out" },
			],
		},
	},
	shifts: {
		still: there,
		...unseen,
		...lying,
		"card-13": {
			about: ARSENIC,
			keys: [
				{ at: SHIFTS.arsenic, ...CLOSE },
				{ at: SHIFTS.arsenic + 1.2, to: [0, 0, 0], way: "soft" },
			],
		},
		"card-14": {
			about: SELENIUM,
			keys: [
				{ at: SHIFTS.selenium, to: [0.012, 0, 0.016], spin: 11 },
				{ at: SHIFTS.selenium + 0.5, to: [0, 0, 0], spin: 0, way: "soft" },
			],
		},
	},
	question: {
		still: there,
		...unseen,
		...lying,
		"card-11": goes(place(1, 1), PILE, [1.1, 2]),
		"card-12": goes(place(2, 1), PILE, [2.9, 3.7]),
	},
	open: { still: there, ...asked, "found-1": gone, "found-2": gone },
	gallium: {
		still: there,
		...asked,
		"found-2": gone,
		"found-1": goes(NEXT, PILE, [1.1, 2.1]),
	},
	germanium: {
		still: there,
		...asked,
		"found-1": there,
		"found-2": goes(place(2, 1), PILE, [1.1, 2]),
	},
} as const satisfies Readonly<Record<string, Plays>>;
const byHand = (part: string, takes: number, lets: number): Holds => ({
	from: takes,
	to: lets,
	at: onCard(part.startsWith("found") ? place(Number(part[6]), 1) : at(part)),
	part,
});

// --- a pen over a page ---
/** As one goes for a sign of that size about a place: a few turns of the nib. */
const nib = (
	[x, y, z]: V,
	[since, till]: readonly [number, number],
	[wide, high]: readonly [number, number],
): Step[] => {
	const turns = [
		[0.45, -0.5],
		[-0.4, -0.42],
		[-0.35, -0.05],
		[0.4, 0.05],
		[0.25, 0.45],
		[-0.4, 0.42],
	] as const;
	return [
		{ at: since - 0.05, to: [x + wide * 0.45, y + 0.008, z - high * 0.5] },
		...turns.map(([a, b], i): Step => ({
			at: since + ((till - since) * i) / (turns.length - 1),
			to: [x + a * wide, y, z + b * high],
			way: "even",
		})),
	];
};
const penOf = (tip: V, rest: V): Tool => ({ tip, rest, lays: 53, spin: 32 });
const PAGE = 0.013;
const digit = (row: number, n: number): V => [
	-0.052 + 0.03 * n + (n ? 0.0085 : 0),
	PAGE,
	-0.07 + 0.036 * row,
];
const COUNT = [2, 2, 2, 3, 3];
const pen = penOf([-0.062, 0.013, 0], [0.15, 0.006, 0.03]);
/** Seconds that a sign takes. */
const SIGN = 0.5;
/** Rows that are written together, each from a second on: the pen is taken up for them and laid back. */
type Written = Readonly<Record<number, number>>;
const writes = (rows: Written) => {
	const all = Object.entries(rows).map(
		([row, since]) => [Number(row), since] as const,
	);
	const [last, since] = all.at(-1)!;
	return {
		all,
		takes: all[0]![1] - 0.8,
		leaves: since + COUNT[last]! * SIGN + 0.9,
	};
};
/** With so many rows there before. */
const noted = (before: number, ...times: readonly Written[]): Plays => {
	const since: Written = Object.assign({}, ...times);
	const lies = {
		to: less(pen.rest, pen.tip),
		tip: pen.lays,
		spin: pen.spin,
	};
	return {
		still: there,
		...Object.fromEntries(
			COUNT.flatMap((many, row) =>
				Array.from({ length: many }, (_, n) => {
					const at = since[row];
					const is = row < before ? there : gone;
					return [
						`n-${row}${n}`,
						at === undefined ? is : from(at + n * SIGN + 0.3),
					];
				}),
			),
		),
		pen: {
			about: pen.tip,
			keys: [
				{ at: 0, ...lies },
				...times.flatMap((rows) => {
					const { all, takes, leaves } = writes(rows);
					const steps = all.flatMap(([row, at]) =>
						Array.from({ length: COUNT[row]! }, (_, n) =>
							nib(
								digit(row, n),
								[at + n * SIGN, at + (n + 1) * SIGN - 0.1],
								[0.018, 0.026],
							),
						).flat(),
					);
					return led(pen, [takes, leaves], steps).keys;
				}),
			],
		},
	};
};
const byPen = (tool: Tool, since: number, till: number): Holds => ({
	from: since,
	to: till,
	at: gripOf(tool, 0.046, -1),
	part: "pen",
});

const penHeld = (rows: Written) => {
	const { takes, leaves } = writes(rows);
	return byPen(pen, takes, leaves);
};
/** The rows that are written, and when. */
const SCATTERED: readonly Written[] = [{ 1: 1.4, 2: 3 }];
const AGAIN: readonly Written[] = [{ 3: 1.8 }, { 4: 7.3 }];

// --- the letter that he turned over ---
const letterPen = penOf([-0.115, 0.0075, -0.02], [0.17, 0.006, 0.02]);
/** When it is over, and when the pen is at each of the six. */
export const TURNED = { from: 1.1, by: 2.7 } as const;
const entry = (i: number) => 4.6 + i * 0.62;
const letter: Plays = {
	still: there,
	sheet: {
		about: [0, 0.005, 0],
		keys: [
			{ at: TURNED.from },
			{
				at: (TURNED.from + TURNED.by) / 2,
				to: [0, 0.155, 0],
				turn: -90,
				way: "in",
			},
			{ at: TURNED.by, to: [0, 0, 0], turn: -180, way: "out" },
		],
	},
	pen: led(
		letterPen,
		[3.5, entry(6) + 0.9],
		[0, 1, 2, 3, 4, 5].flatMap((i) =>
			nib(
				[-0.095 + 0.095 * (i % 3), 0.0085, -0.036 + 0.066 * Math.floor(i / 3)],
				[entry(i), entry(i) + 0.5],
				[0.07, 0.024],
			),
		),
	),
	...Object.fromEntries(
		["row-00", "row-01", "row-02", "row-10", "row-11", "row-12"].map(
			(name, i) => [name, from(entry(i) + 0.35)],
		),
	),
};

// --- its neighbours ---
const near = (column: number, row: number): V => [
	-0.216 + 0.144 * column,
	0.011,
	-0.17 + 0.17 * row,
];
/** Its own card, below it, to its left and to its right: when a finger is on each. */
const POINTS = [
	[1.1, 1, 1],
	[3.7, 1, 2],
	[5.4, 0, 1],
	[9.4, 3, 1],
] as const;
/** And when each is marked, that above it as well. */
export const MARKS = {
	"mark-01": 2,
	"mark-21": 3.7,
	"mark-10": 5.4,
	"mark-13": 9.4,
} as const;
const neighbours: Plays = {
	still: there,
	...Object.fromEntries(
		["card-01", "card-10", "card-11", "card-12", "card-13", "card-21"].map(
			(name) => [name, there],
		),
	),
	...Object.fromEntries(
		Object.entries(MARKS).map(([name, since]) => [name, from(since)]),
	),
};

// --- six of water ---
const SIDE = 0.0495;
const K = 0.165;
export const CUBES = { first: 1.1, every: 1.02, goes: 0.55 } as const;
const cubeAt = (i: number) => CUBES.first + CUBES.every * i;
/** Degrees that it lies over to the metal with so many of water on the other side: five times and nine tenths of it are as heavy. */
const LIES = [8, 8, 7.6, 6.9, 5.8, 3.6, -0.5] as const;
/** Two layers of three; the upper ones are taken first. */
const STOCK = (i: number): V => [
	-0.302,
	0.009 + SIDE * (i < 3 ? 1.5 : 0.5),
	-0.005 - ((i % 3) - 1) * 0.064,
];
const LAY = (i: number): V => [
	-K + ((i % 3) - 1) * SIDE * 1.02,
	0.64 * K + Math.floor(i / 3) * SIDE,
	0,
];
const tilts: Key[] = [
	{ at: 0, turn: LIES[0] },
	...LIES.slice(1).flatMap((turn, i): Key[] => {
		const at = cubeAt(i) + CUBES.goes;
		const was = LIES[i]!;
		const last = i === 5;
		return [
			{ at, turn: was },
			...(last
				? ([
						{ at: at + 0.6, turn: -3, way: "soft" },
						{ at: at + 1.1, turn: 1.2, way: "soft" },
						{ at: at + 1.55, turn: -1.4, way: "soft" },
						{ at: at + 2, turn, way: "soft" },
					] satisfies Key[])
				: ([{ at: at + 0.3, turn, way: "soft" }] satisfies Key[])),
		];
	}),
];
const waters: Plays = {
	beam: { about: [0, 1.54 * K, 0], keys: tilts },
	"water-side": {
		with: "beam",
		about: [-K, 1.54 * K, 0],
		keys: tilts.map(({ turn = 0, ...key }) => ({ ...key, turn: -turn })),
	},
	"metal-side": {
		with: "beam",
		about: [K, 1.54 * K, 0],
		keys: tilts.map(({ turn = 0, ...key }) => ({ ...key, turn: -turn })),
	},
	metal: { with: "metal-side", keys: [{ at: 0 }] },
	mark: { with: "metal-side", keys: [{ at: 0 }] },
	...Object.fromEntries(
		[0, 1, 2, 3, 4, 5].flatMap((i): [string, Played][] => {
			const [takes, lays] = [cubeAt(i), cubeAt(i) + CUBES.goes];
			const up = K * Math.sin(LIES[i]! * RADIANS);
			const [x, y, z] = less(over(LAY(i), up), STOCK(i));
			return [
				[
					`stock-${i}`,
					{
						about: STOCK(i),
						keys: [
							{ at: takes },
							{
								at: (takes + lays) / 2,
								to: [x / 2, y + 0.05, z / 2],
								way: "in",
							},
							{ at: lays, to: [x, y, z], way: "out" },
							{ at: lays + 0.001, seen: false },
						],
					},
				],
				[`water-${i}`, { ...from(lays), with: "water-side" }],
			];
		}),
	),
};
const pouring: Holds[] = [0, 1, 2, 3, 4, 5].map((i) => ({
	from: cubeAt(i) - 0.04,
	to: cubeAt(i) + CUBES.goes - 0.02,
	at: over(STOCK(i), SIDE / 2),
	part: `stock-${i}`,
}));

// --- as much of each ---
/** When the weight of the one between is there; and when there is water beside zinc, beside arsenic, and beside that. */
export const RODS = { weight: 12, waters: [18.8, 22.5, 25.2] } as const;
/** It comes up out of the board. */
const rises = (at: number): Played => ({
	about: [0, 0.031, 0],
	keys: [
		{ at: 0, seen: false, size: [1, 0.01, 1] },
		{ at, seen: true, size: [1, 0.01, 1] },
		{ at: at + 0.7, size: 1, way: "out" },
	],
});

export const atHand = {
	labbalance: {
		...moves,
		version: 2,
		label: "つぶをはかる小さな天びん",
		means:
			"Small scales for a table with a grain of silver metal, and a slate for how many times as heavy as water it is; whoever sits behind it lays the grain in the pan with tweezers (`handle`)",
		size: [0.84, 0.33, 0.22],
		straight: 0.07,
		...choices(
			"labbalance",
			"the grain is laid in the pan, and 4.7 is written; stand still with that; or the grain is laid in it and nothing is written",
			{
				weighs: weighing("first"),
				rests: weighed,
				"weighs-again": weighing(undefined),
			},
		),
		handled: { weighs: byTweezers, "weighs-again": byTweezers },
	},
	sixgrains: {
		...moves,
		version: 2,
		label: "六つの小さなかけら",
		means:
			"Six small pieces of metal on a cloth, for a table, that tweezers push together (`handle`) until they are one, about as large as the red bean beside them",
		size: [0.25, 0.107, 0.131],
		straight: 1.2,
		plays: { "": together },
		handled: {
			"": [
				{
					from: 1,
					to: SWEEP.from + SWEEP.long + 1.3,
					at: gripOf(pusher, 0.072, 1),
					part: "tweezers",
				},
			],
		},
	},
	meltdish: {
		...moves,
		version: 2,
		label: "指のあいだでとけるガリウム",
		means:
			"A dish for a table with a piece of metal in it, that melts between the fingers of whoever takes it up (`handle`): it drips, and lies as a bright bead in the dish",
		size: [0.153, 0.088, 0.153],
		straight: 0.12,
		plays: { "": melting },
		handled: {
			"": [{ from: 1, to: MELTS.gone + 0.2, at: [0, 0.0315, 0], part: "lump" }],
		},
	},
	carddesk: {
		...moves,
		version: 2,
		label: "机の上の元素のカード",
		means:
			"Cards with names and weights on a desk, to be read by whoever sits behind it, who moves them (`handle`): spread out, or in two rows with two empty places",
		size: [0.69, 0.014, 0.4],
		straight: 1.3,
		looksBack: true,
		...choices(
			"carddesk",
			"three more are dealt to those that are spread out; arsenic is laid next to zinc; a hand rests long on it there, and then it goes two places on; two cards with a question mark are laid in the empty places; they lie there; gallium is laid on the first; germanium on the second",
			cards,
		),
		handled: {
			strewn: dealing,
			next: [byHand("card-13", LAYS - 0.05, LAYS + 1.3)],
			shifts: [
				byHand("card-13", 1, SHIFTS.arsenic + 1.35),
				byHand("card-14", SHIFTS.selenium - 0.1, SHIFTS.selenium + 0.7),
			],
			question: [byHand("card-11", 1, 2.15), byHand("card-12", 2.8, 3.9)],
			gallium: [byHand("found-1", 1, 2.6)],
			germanium: [byHand("found-2", 1, 2.4)],
		},
	},
	cardcross: {
		...moves,
		label: "はてなのカードと、そのまわり",
		means:
			"A card with a question mark on a desk with those above it, below it, to its left, and to its right beyond another empty one; whoever sits behind it lays a finger on one after the other (`handle`)",
		size: [0.62, 0.012, 0.53],
		straight: 1.3,
		looksBack: true,
		plays: { "": neighbours },
		handled: {
			"": POINTS.map(([since, column, row]) => {
				const [x, y, z] = near(column, row);
				return {
					from: since,
					to: since + (row === 1 && column === 1 ? 1.6 : 0.8),
					at: [x + 0.02, y + 0.002, z + 0.05],
				};
			}),
		},
	},
	letterback: {
		...moves,
		version: 2,
		label: "裏返して書く手紙",
		means:
			"A letter and a pen on a table; whoever sits behind it turns it over and writes six elements and their weights on its back (`handle`)",
		size: [0.3, 0.183, 0.21],
		straight: 0.9,
		looksBack: true,
		plays: { "": letter },
		handled: {
			"": [
				{
					from: 1,
					to: TURNED.by + 0.05,
					at: [0.138, 0.0055, 0.03],
					part: "sheet",
				},
				byPen(letterPen, 3.5, entry(6) + 0.9),
			],
		},
	},
	labnote: {
		...moves,
		label: "はかった数を書いた帳面",
		means:
			"A page with one number under the other, how many times as heavy as water it was each time; whoever sits behind it writes the next ones (`handle`)",
		size: [0.225, 0.173, 0.3],
		straight: 0.9,
		looksBack: true,
		...choices(
			"labnote",
			"5.5 and 6.2 are written under 4.7; then 5.90, and later on 5.97; or all of them are there",
			{
				scattered: noted(1, ...SCATTERED),
				again: noted(3, ...AGAIN),
				all: noted(5),
			},
		),
		handled: {
			scattered: SCATTERED.map(penHeld),
			again: AGAIN.map(penHeld),
		},
	},
	watercubes: {
		...moves,
		label: "まだ見ぬ金属と、水のます",
		means:
			"Scales for a table with a block that has a question mark; whoever sits behind it lays as large cubes of water on the other side (`handle`), one after the other, till six of them are about as heavy",
		size: [0.68, 0.28, 0.2],
		straight: 0.12,
		plays: { "": waters },
		handled: { "": pouring },
	},
	sameroom: {
		...moves,
		label: "同じ数の原子を集めた棒と、同じ大きさの水",
		means:
			"Zinc, arsenic and between them what nobody has seen, as many grains of each, as rods with their weights: how long each is says how much room that takes up; and beside each comes as much water, with how much that is",
		size: [0.95, 0.295, 0.209],
		straight: 0.1,
		plays: {
			"": {
				"wanted-weight": from(RODS.weight),
				"water-0": rises(RODS.waters[0]),
				"water-2": rises(RODS.waters[1]),
				wanted: rises(RODS.waters[2]),
				"water-1": rises(RODS.waters[2] + 1.5),
			},
		},
	},
	scopeview: {
		...moves,
		label: "のぞいた目に見える、むらさきの線",
		means:
			"What is seen in a spectroscope: all dark, and then one faint violet line",
		size: [1.14, 0.64, 0.009],
		straight: 0,
		plays: {
			"": {
				glow: {
					about: [-0.07, 0.32, 0],
					keys: [
						{ at: 1, seen: false, size: [0.05, 1, 1] },
						{ at: 1.05, seen: true },
						{ at: 3.4, size: 1, way: "soft" },
					],
				},
				line: {
					about: [-0.07, 0.32, 0],
					keys: [
						{ at: 1.4, seen: false, size: [0.05, 1, 1] },
						{ at: 1.45, seen: true },
						{ at: 3, size: 1, way: "soft" },
					],
				},
			},
		},
	},
} as const satisfies Record<string, Model>;
