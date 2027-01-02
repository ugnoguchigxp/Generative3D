/**
 * What the maker of the archer doll (./karakuri.ts) made besides: lamps that air works, a pump, clocks. Shapes and places
 * in scripts/stage-props/hisashige.py.
 */
import type { V } from "../../algorithms/vector";
import { choices, each, from, hidden, moves, sampled } from "./karakuri";
import type { Model } from "./plans";
import type { Key, Played, Plays } from "./playing";

/** It becomes as large as it is, out of one place. */
const grows = (about: V, at: number, long: number): Played => ({
	about,
	keys: [
		{ at, size: 0 },
		{ at: at + long, size: 1, way: "out" },
	],
});
/** Round and round, once in so many seconds. */
const round = (
	about: V,
	every: number,
	rounds: number,
	way: "turn" | "spin" = "turn",
): Played => ({
	about,
	keys: [
		{ at: 0, [way]: 0 },
		{ at: Math.abs(every) * rounds, [way]: 360 * rounds * Math.sign(every) },
	],
});

// --- the show ---
const raining: Key[] = Array.from({ length: 200 }, (_, i): Key[] => [
	{ at: i * 0.3, to: [0.03, 0.22, 0], way: "jump" },
	{ at: i * 0.3 + 0.29, to: [-0.03, -0.18, 0] },
]).flat();
const HEAPED = 4.4;
const show = {
	full: {
		"sign-rain": hidden,
		few: hidden,
		rain: hidden,
		heap: {
			about: [0, 0.04, 0.42],
			keys: [
				{ at: 0, size: [0.35, 0.03, 0.35] },
				{ at: 0.6 },
				{ at: HEAPED, size: 1, way: "out" },
			],
		},
		...each("fall", 3, (i) => ({
			keys: [
				{ at: 0, seen: false },
				...Array.from({ length: 6 }, (_, again): Key[] => {
					const at = 0.3 + i * 0.22 + again * 0.66;
					return [
						{ at, to: [0, 0.5, 0], seen: true, way: "jump" },
						{ at: at + 0.6, to: [0, -0.75, 0], way: "in" },
						{ at: at + 0.61, seen: false },
					];
				}).flat(),
			],
		})),
	},
	rain: {
		"sign-full": hidden,
		heap: hidden,
		...each("fall", 3, () => hidden),
		rain: { keys: raining },
	},
} satisfies Record<string, Plays>;

const STANDS = [-1.12, 0, 1.12] as const;
/** When what is on each stand becomes something else. */
const CHANGES = [2.9, 8, 13.4] as const;
const wheel: V = [1.22, 0.8, 0.1];
const singing: Played = {
	about: [0, 0.983, 0],
	sways: { every: 1.6, by: 5 },
	keys: [{ at: 0 }],
};
const waterShow = (rounds: number): Plays => ({
	wheel: { with: "old-2", ...round(wheel, 3, rounds) },
	dancer: {
		with: "old-2",
		about: [0.856, 0.601, 0.054],
		keys: sampled(0, 3 * rounds, 24 * rounds, (part) => ({
			spin: 26 * Math.sin(part * rounds * Math.PI * 2),
		})),
	},
});
const tricks = {
	old: {
		...each("new", 3, () => hidden),
		"old-2": { keys: [{ at: 0 }] },
		bird: singing,
		...waterShow(6),
	},
	become: {
		...each("new", 3, (i) =>
			grows([STANDS[i]!, 0.5, 0], CHANGES[i]! + 0.3, 0.5),
		),
		...each("old", 3, (i) => ({
			about: [STANDS[i]!, 0.5, 0],
			keys: [
				{ at: CHANGES[i]!, size: 1 },
				{ at: CHANGES[i]! + 0.3, size: 0, way: "in" },
			],
		})),
		bird: { ...singing, with: "old-1" },
		...waterShow(5),
	},
} satisfies Record<string, Plays>;

// --- what one can carry ---
const POST = 0.15;
const joint = (k: number): V => [0, POST + 0.46 * k, 0];
const folding: Plays = {
	...each("leg", 3, (k) => ({
		about: [0, 0, 0],
		keys: [
			{ at: 0.5, spin: 0 },
			{ at: 1.5, spin: 90 + 120 * k, way: "out" },
		],
	})),
	"post-0": {
		about: joint(0),
		keys: [
			{ at: 1.6, turn: 90 },
			{ at: 2.3, turn: 0, way: "out" },
		],
	},
	"post-1": {
		with: "post-0",
		about: joint(1),
		keys: [
			{ at: 2, turn: -180 },
			{ at: 2.8, turn: 0, way: "out" },
		],
	},
	"post-2": {
		with: "post-1",
		about: joint(2),
		keys: [
			{ at: 2.4, turn: 180 },
			{ at: 3.3, turn: 0, way: "out" },
		],
	},
	dish: grows([0, 1.55, 0], 3.2, 0.3),
	candle: {
		keys: [
			{ at: 0, to: [0, 0.6, 0], seen: false },
			{ at: 3.6, seen: true },
			{ at: 4.1, to: [0, 0, 0], way: "out" },
		],
	},
	flame: grows([0, 1.99, 0], 4.4, 0.3),
};

// --- the tubs ---
const LIFTED = 0.3;
const raised: Played = {
	keys: [
		{ at: 0.5, to: [0, 0, 0] },
		{ at: 3.5, to: [0, LIFTED, 0] },
		{ at: 5 },
		{ at: 8, to: [0, 0, 0] },
	],
};
const tubs = {
	left: {
		...Object.fromEntries(
			["press", "crank", "hung", "tub-2", "weight-2"].map((part) => [
				part,
				hidden,
			]),
		),
		...each("radish", 5, () => hidden),
		...each("smoke", 3, (k) => ({
			about: [-0.6 + 0.62 * k, 0.9, 0.8],
			keys: [
				{ at: 0, to: [0, 0.35, -0.3], size: 0.55 },
				{ at: 1 + 0.2 * k, to: [(k - 1) * 0.5, 1.1, -0.3], size: 0 },
			],
		})),
	},
	press: {
		burnt: hidden,
		...each("tub", 2, () => hidden),
		...each("weight", 2, () => hidden),
		...each("smoke", 3, () => hidden),
		crank: {
			about: [0, 1.62, 0.25],
			keys: [
				{ at: 0.5, turn: 0 },
				{ at: 3.5, turn: 1080 },
				{ at: 5 },
				{ at: 8, turn: 0 },
			],
		},
		hung: raised,
		"weight-2": raised,
	},
} satisfies Record<string, Plays>;

// --- the mouse ---
/** How high the oil in the dish is, and where the pipe in it is open below. */
export const DISH = { full: 0.845, low: 0.755, opening: 0.8, bottom: 0.69 };
const EVERY = 6;
/** Air goes in while the pipe is open; as much oil comes out after it. */
export const GULPS = [1.7, 1.95, 2.2] as const;
const RISES = 1.5;
const FALLS = 0.3;
export const drops = GULPS.map((_, k) => 3.3 + 0.55 * k);
const rounds = [0, 1, 2, 3];
const again = (keys: Key[]): Key[] =>
	rounds.flatMap((n) =>
		keys.map((key) => ({ ...key, at: key.at + n * EVERY })),
	);
export const level = (seconds: number) => {
	const at = seconds % EVERY;
	const { full, low } = DISH;
	if (at < 2.2) return full + ((low - full) * at) / 2.2;
	const come = drops.filter((drop) => at >= drop + FALLS).length;
	return low + ((full - low) * come) / GULPS.length;
};
const levels = (key: (high: number) => Omit<Key, "at">): Key[] =>
	again([
		{ at: 0, ...key(DISH.full), way: "jump" },
		{ at: 2.2, ...key(DISH.low) },
		...drops.flatMap((drop, k): Key[] => {
			const high = (come: number) =>
				key(DISH.low + ((DISH.full - DISH.low) * come) / GULPS.length);
			return [
				{ at: drop + FALLS, ...high(k) },
				{ at: drop + FALLS + 0.15, ...high(k + 1) },
			];
		}),
	]);
const DRIP: V = [0.415, 0.99, -0.06];
// The underside of a full drop at the lip, before it falls to the current oil level.
const DROP_BOTTOM = 0.93 - 0.027;
const falling: Plays = {
	...each("drop", 3, (k) => {
		const at = drops[k]!;
		return {
			about: DRIP,
			keys: [
				{ at: 0, seen: false },
				...again([
					{ at: at - 0.35, to: [0, 0, 0], size: 0, seen: true, way: "jump" },
					{ at, size: 1 },
					{ at: at + FALLS, to: [0, level(at) - DROP_BOTTOM, 0], way: "in" },
					{ at: at + FALLS + 0.01, seen: false },
				]),
			],
		};
	}),
	flame: {
		about: [1.07, 0.93, 0],
		breathes: { every: 0.7, by: 0.05 },
		keys: [{ at: 0 }],
	},
};
/** The way of the air: from the foot of the pipe to where it ends in the mouse. */
const PIPE: readonly (readonly [number, number])[] = [
	[0.35, 0.8],
	[0.35, 0.92],
	[0.18, 0.9],
	[-0.1, 0.9],
	[-0.1, 1.36],
	[-0.22, 1.42],
];
const along = (part: number): V => {
	const long = PIPE.slice(1).map(([x, y], i) =>
		Math.hypot(x - PIPE[i]![0], y - PIPE[i]![1]),
	);
	let left = part * long.reduce((a, b) => a + b, 0);
	for (const [i, much] of long.entries()) {
		if (left <= much || i === long.length - 1) {
			const [[x, y], [u, v]] = [PIPE[i]!, PIPE[i + 1]!];
			const t = Math.min(1, left / much);
			return [x + (u - x) * t - 0.35, y + (v - y) * t - 0.8, 0];
		}
		left -= much;
	}
	return [0, 0, 0];
};
const cutOnly = ["cut", "oil-cut"];
const mouse = {
	drips: {
		...falling,
		...Object.fromEntries(cutOnly.map((part) => [part, hidden])),
		...each("bubble", 3, () => hidden),
		oil: { keys: levels((high) => ({ to: [0, high - DISH.full, 0] })) },
	},
	inside: {
		...falling,
		skin: hidden,
		"dish-near": hidden,
		pipe: hidden,
		oil: hidden,
		"oil-cut": {
			about: [0.62, DISH.bottom, 0],
			keys: levels((high) => ({
				size: [1, (high - DISH.bottom) / (DISH.full - DISH.bottom), 1],
			})),
		},
		...each("bubble", 3, (k) => {
			const at = GULPS[k]!;
			return {
				about: [0.35, 0.8, 0],
				keys: [
					{ at: 0, seen: false },
					...again([
						{ at, to: [0, 0, 0], seen: true, way: "jump" },
						...sampled(at, RISES, 10, (part) => ({ to: along(part) })).slice(1),
						{ at: at + RISES + 0.01, seen: false },
					]),
				],
			};
		}),
	},
} satisfies Record<string, Plays>;

// --- the lamp that does not end ---
const STROKE = 0.7;
const BRIGHT = 13.4;
const strokes: Played = {
	keys: [
		{ at: 0.3, to: [0, 0, 0] },
		...[0, 1, 2, 3].flatMap((k): Key[] => [
			{ at: 0.3 + k * STROKE + 0.35, to: [0, 0.11, 0] },
			{ at: 0.3 + (k + 1) * STROKE, to: [0, 0, 0] },
		]),
	],
};
const lamp = {
	inside: {
		tank: hidden,
		candle: hidden,
		"glow-small": hidden,
		post: strokes,
		bore: strokes,
		...each("air", 4, (k) => from(0.3 + (k + 1) * STROKE)),
		oil: {
			about: [0.62, 0.115, 0],
			keys: [
				{ at: 7.6, size: 1 },
				{ at: BRIGHT, size: [1, 0.88, 1] },
			],
		},
		rise: {
			about: [0.62, 0.14, 0],
			keys: [
				{ at: 7.6, size: [1, 0.15, 1] },
				{ at: BRIGHT, size: 1 },
			],
		},
		fire: grows([0.62, 1.77, 0], BRIGHT + 0.4, 0.35),
		"glow-big": grows([0.62, 1.88, -0.43], BRIGHT + 0.45, 0.7),
	},
	compare: {
		...Object.fromEntries(
			["cut", "bore", "oil", "rise", "air-0", "air-1", "air-2", "air-3"].map(
				(part) => [part, hidden],
			),
		),
		fire: {
			about: [0.62, 1.77, 0],
			breathes: { every: 1.1, by: 0.03 },
			keys: [{ at: 0 }],
		},
	},
} satisfies Record<string, Plays>;

// --- the pump ---
const FIRST = 1;
const CUT = [
	"cut",
	"piston",
	"below",
	"level",
	"air",
	"flap-0",
	"flap-1",
	...[0, 1, 2, 3].map((k) => `flow-${k}`),
];
const pumping: Plays = {
	...Object.fromEntries(CUT.map((part) => [part, hidden])),
	// The handle on top goes up and down.
	beam: {
		keys: Array.from({ length: 24 }, (_, i): Key[] => [
			{ at: 1.1 * i, to: [0, 0, 0] },
			{ at: 1.1 * i + 0.55, to: [0, 0.2, 0] },
		]).flat(),
	},
	...each("jet", 4, (k) => from(FIRST + 0.2 * k)),
	...each("spray", 3, (k) => ({
		about: [1.2, 9, -1.5],
		keys: [
			{ at: 0, seen: false },
			...Array.from({ length: 37 }, (_, i): Key[] => {
				const at = FIRST + 0.9 + 0.22 * k + 0.66 * i;
				return [
					{ at, to: [0, 0.2, 0], seen: true, way: "jump" },
					{ at: at + 0.6, to: [0.5, -1.3, 0], way: "in" },
					{ at: at + 0.61, seen: false },
				];
			}).flat(),
		],
	})),
};
/** One stroke of the piston; while it goes up again, the air over the water presses on. */
const PRESS = 2.4;
const strokesOf = (down: Omit<Key, "at">, up: Omit<Key, "at">): Key[] =>
	Array.from({ length: 12 }, (_, i): Key[] => [
		{ at: 0.4 + PRESS * i, ...up },
		{ at: 0.4 + PRESS * (i + 0.5), ...down },
	]).flat();
const cutOpen: Plays = {
	...Object.fromEntries(
		[
			"pump",
			"beam",
			"house",
			...[0, 1, 2, 3].map((k) => `jet-${k}`),
			...[0, 1, 2].map((k) => `spray-${k}`),
		].map((part) => [part, hidden]),
	),
	piston: { keys: strokesOf({ to: [0, -0.42, 0] }, { to: [0, 0, 0] }) },
	below: {
		about: [-0.32, 0.2, 0],
		keys: strokesOf({ size: [1, 0.3, 1] }, { size: 1 }),
	},
	level: {
		about: [0.28, 0.2, 0],
		keys: strokesOf({ size: [1, 1.42, 1] }, { size: 1 }),
	},
	air: {
		about: [0.28, 1.2, 0],
		keys: strokesOf({ size: [1, 0.64, 1] }, { size: 1 }),
	},
	// Pressed water goes through the one; what comes in after it, through the other.
	...each("flap", 2, (k) => ({
		about: [-0.03 - 0.5 * k, 0.24, 0],
		keys: Array.from({ length: 12 }, (_, i): Key[] => {
			const at = 0.4 + PRESS * (i + 0.5 * k);
			return [
				{ at, turn: 0 },
				{ at: at + 0.15, turn: -58 },
				{ at: at + PRESS / 2 - 0.1 },
				{ at: at + PRESS / 2, turn: 0 },
			];
		}).flat(),
	})),
	// What goes by in the water does not stop.
	...each("flow", 4, (k) => ({
		keys: Array.from({ length: 24 }, (_, i): Key[] => {
			const at = 0.3 * k + 1.2 * i;
			return [
				{ at, to: [0, 0, 0], seen: true, way: "jump" },
				{ at: at + 0.5, to: [0.72, 0, 0] },
				{ at: at + 0.95, to: [1.0, 0.95, 0] },
				{ at: at + 1.18, to: [1.24, 1.66, 0] },
			];
		}).flat(),
	})),
};

// --- the hours ---
/** Degrees of one of the six parts of the day; one of the night has what is left of 60. */
export const ofDay = (season: number) => 30 + 7 * season;
/** Where a plate is, with the clock from noon; the fourth is where the sun goes down, and the tenth where it comes up. */
export function plateAt(k: number, season: number) {
	const day = ofDay(season);
	if (k <= 3) return k * day;
	return k <= 9 ? 3 * day + (k - 3) * (60 - day) : 360 - (12 - k) * day;
}
const CENTRE: V = [0, 1.16, 0];
const dial = (
	season: (key: (now: number) => Omit<Key, "at">) => Key[],
	long: number,
): Plays => ({
	...each("hour", 12, (k) => ({
		about: CENTRE,
		keys: season((now) => ({ turn: plateAt(k, now) - 30 * k })),
	})),
	"day-right": {
		about: CENTRE,
		keys: season((now) => ({ turn: 3 * ofDay(now) - 90 })),
	},
	"day-left": {
		about: CENTRE,
		keys: season((now) => ({ turn: 90 - 3 * ofDay(now) })),
	},
	// (It begins at noon.)
	hand: {
		about: CENTRE,
		keys: [
			{ at: 0, turn: 0 },
			{ at: long, turn: 60 * long },
		],
	},
	axle: hidden,
	beetle: hidden,
});
/** Two years, one after the other: how long one is, and how far the beetle has turned with the clock. */
const YEAR = 12;
const beetleAt = (years: number) => 180 * (1 - Math.abs(1 - 2 * (years % 1)));
/** The beetle turns cranks, and those have the plates go there and back. */
const cranked = (key: (now: number) => Omit<Key, "at">): Key[] =>
	sampled(0, 2 * YEAR, 48, (part) =>
		key(-Math.cos((beetleAt(2 * part) * Math.PI) / 180)),
	);
const yearly = (key: (now: number) => Omit<Key, "at">): Key[] =>
	sampled(0, 24, 48, (part) => key(Math.sin(part * 4 * Math.PI)));
const goes =
	(first: number, last: number) =>
	(key: (now: number) => Omit<Key, "at">): Key[] => [
		{ at: 0.4, ...key(first) },
		{ at: 2.4, ...key(last) },
	];

/** Till when each is seen, and how far its ends are; the last of them stays. */
const thread: readonly { until: number; end: number }[] = [
	{ until: 1.4, end: 1.1 },
	{ until: 2.5, end: 1.24 },
	{ until: 3.5, end: 1.38 },
	{ until: 4.3, end: 1.5 },
	{ until: 4.8, end: 1.6 },
	{ until: Number.POSITIVE_INFINITY, end: 1.62 },
];
const starts = thread.map((_, i) => (i ? thread[i - 1]!.until : 0));
const untied: Plays = {
	...Object.fromEntries(
		thread.map(({ until, end }, i): [string, Played] => {
			const name = i === thread.length - 1 ? "line" : `knot-${i}`;
			const since = starts[i]!;
			const narrow = i ? thread[i - 1]!.end / end : 0.97;
			return [
				name,
				{
					about: [0, 0.98, 0],
					keys: [
						{ at: 0, seen: since === 0 },
						{ at: since, size: [narrow, 1, 1], seen: true, way: "jump" },
						{ at: Math.min(until, since + 1) - 0.01, size: 1 },
						...(Number.isFinite(until)
							? [{ at: until, seen: false, way: "jump" as const }]
							: []),
					],
				},
			];
		}),
	),
	...Object.fromEntries(
		([-1, 1] as const).map((side): [string, Played] => [
			side < 0 ? "end-0" : "end-1",
			{
				// (Always where the thread ends, as that grows longer.)
				keys: thread.flatMap(({ until, end }, i): Key[] => [
					{
						at: starts[i]!,
						to: [side * ((thread[i - 1]?.end ?? end * 0.97) - 1), 0, 0],
					},
					{
						at: Math.min(until, starts[i]! + 1) - 0.01,
						to: [side * (end - 1), 0, 0],
					},
				]),
			},
		]),
	),
};

/** It is lifted off its stand before it opens. */

/** For how long a face of the clock is before those who watch, with the turn to the next, and how long that turn takes. */
const [FACE, NEXT] = [1.9, 0.7];
/**
 * When the face stands there of which is told then, since the clock was shown (scripts/play/tales/hisashige.json, `ten-thousand-years`):
 * the time of the west, that of the country, the days of the week, the moon, the seasons, the date. The test asks the voices whether it is so.
 */
const TOLD = [12.3, 16.1, 18.3, 19.9, 22.1, 23.9] as const;
/** So many turns before the first of them; it goes once all round while it is told that there are six. */
const BEFORE = { slow: 4, all: 11 };
const turning: readonly Key[] = [
	...Array.from({ length: BEFORE.slow }, (_, i) => FACE * (i + 1)),
	...TOLD,
	...Array.from({ length: 40 }, (_, i) => TOLD[5] + 1.4 + FACE * (i + 1)),
].flatMap((at, k): Key[] => {
	const step = (it: number) =>
		-60 * (it <= BEFORE.slow ? it : it + BEFORE.all - BEFORE.slow - 1);
	const long = k === BEFORE.slow ? at - FACE * BEFORE.slow - 0.4 : NEXT;
	return [
		{ at: at - long, spin: step(k) },
		{ at, spin: step(k + 1) },
	];
});

/** The bowl is brought from above, and goes down into the tub. */
const lowered: Played = {
	keys: [
		{ at: 0, to: [0, 1.3, 0], seen: false },
		{ at: 1.8, seen: true, way: "jump" },
		{ at: 4, to: [0, 0, 0], way: "out" },
	],
};
/** Ice is there all at once, and there is more of it each time. */
const frozen = (at: number): Played => ({
	keys: [
		{ at: 0, seen: false },
		{ at, seen: true, way: "jump" },
	],
});

/** Tongues of fire that are never at rest, each in its own time; the smoke goes up and comes again. */
const FIRES: readonly V[] = [
	[-7, 4.2, -6.9],
	[-4.4, 4.8, -6.7],
	[1.2, 4.6, -6.7],
	[3.4, 5, -6.9],
	[10, 4.6, -6.9],
	[12, 4.2, -6.7],
	// Before the houses, on the ground.
	[-1.5, 0, -4.7],
	[7.6, 0, -4.5],
	// On the roofs of the town that the stage has around it: behind, and at its sides.
	[-10.2, 5.2, -16.6],
	[-6.2, 5, -16.8],
	[-1.6, 5.2, -16.6],
	[3.2, 5, -16.8],
	[7.4, 5.2, -16.6],
	[12, 5, -16.8],
	[-10.2, 4.6, -2.5],
	[-10.2, 4.8, -9.5],
	[15.4, 4.6, -3],
	[15.4, 4.8, -10],
];
const SMOKES: readonly V[] = [
	[-8, 9.6, -17.4],
	[-1.2, 11, -17.4],
	[6, 10, -17.4],
	[12.6, 11.2, -17.4],
	[2.4, 8.6, -7.8],
];
/** (Some of it is on its way up already as the seconds begin.) */
const rising = (k: number): Key[] =>
	Array.from({ length: 12 }, (_, i): Key[] => {
		const at = 5.4 * i - 0.9 * k;
		return [
			{ at, to: [0, -2.4, 0], size: 0.3, way: "jump" },
			{ at: at + 5.3, to: [2.4, 2.6, 0], size: 1.25 },
		];
	}).flat();
const burning = {
	burns: {
		posts: hidden,
		...Object.fromEntries(
			FIRES.map((about, k): [string, Played] => [
				`flame-${k}`,
				{
					about,
					keys: Array.from({ length: 90 }, (_, i): Key => {
						const wave = Math.sin(i * 2.4 + k * 1.7);
						return {
							at: i * 0.31 + 0.03 * (k % 4),
							size: [1 - 0.1 * wave, 1 + 0.2 * wave, 1],
							turn: 5 * Math.sin(i * 1.9 + k),
						};
					}),
				},
			]),
		),
		...each("smoke", SMOKES.length, (k) => ({
			about: SMOKES[k]!,
			keys: rising(k),
		})),
	},
	after: {
		houses: hidden,
		...each("flame", FIRES.length, () => hidden),
		...each("smoke", SMOKES.length, () => hidden),
	},
} satisfies Record<string, Plays>;

/** The wheel goes round once in four seconds, and every second a puff of smoke leaves the funnel. */
const sailing: Plays = {
	wheel: {
		about: [-0.02, 0.46, 0.2],
		keys: [
			{ at: 0.3, turn: 0 },
			{ at: 24.3, turn: 6 * 360 },
		],
	},
	...each("puff", 4, (k) => ({
		about: [0.02, 1.62, -0.06],
		keys: Array.from({ length: 6 }, (_, i): Key[] => {
			const at = 0.4 + i * 4 + k;
			return [
				{ at, size: 0.02, to: [0, 0, 0] },
				{ at: at + 0.4, size: 0.6, to: [0.12, 0.1, 0] },
				{ at: at + 3, size: 1.5, to: [1.15, 0.5, 0] },
				{ at: at + 3.7, size: 0.02, to: [1.4, 0.56, 0] },
			];
		}).flat(),
	})),
	...each("wave", 3, (k) => ({
		about: [0, 0.2, 0],
		keys: Array.from({ length: 14 }, (_, i): Key => ({
			at: i * 1.8,
			to: [i % 2 ? 0.14 : -0.1, i % 2 === k % 2 ? 0.02 : -0.02, 0],
		})),
	})),
};

export const hisashige = {
	showfront: {
		...moves,
		label: "からくりの見せ物小屋",
		means:
			"The front of a show of dolls: money falls before it and becomes a heap, or it rains and nobody comes",
		size: [3.45, 2.3, 2.6],
		straight: 0.5,
		...choices("showfront", "the money heaps up, or it rains", show),
	},
	threetricks: {
		...moves,
		label: "ばねと空気と水の台",
		means:
			"Three stands with an archer that a spring moves, a bird that sings by air and dancers that water turns; they become a clock, a lamp and a pump",
		size: [3.166, 1.431, 0.875],
		straight: 0.3,
		...choices(
			"threetricks",
			"what was in the show, or what it becomes",
			tricks,
		),
	},
	foldcandle: {
		...moves,
		label: "おりたためるろうそく立て",
		means:
			"A flat bundle of brass opens its three legs and unfolds its post; a candle is put on it and lit",
		size: [2.82, 2.22, 1.52],
		straight: 0.4,
		plays: { "": folding },
	},
	pickletubs: {
		...moves,
		label: "たくあんのたる",
		means:
			"Smoke goes away over what a fire left: two tubs of pickles; or, long after, a crank that lifts the stone from such a tub",
		size: [3.26, 1.95, 1.7],
		straight: 0.35,
		...choices("pickletubs", "what a fire left, or the crank", tubs),
	},
	mouselamp: {
		...moves,
		label: "ネズミの明かり",
		means:
			"A mouse of metal with oil in it lets drops fall into the dish of a flame when that is low; from outside, or cut open so that one sees the air go in",
		size: [2.53, 1.75, 0.96],
		straight: 0.3,
		...choices("mouselamp", "from outside, or cut open", mouse),
	},
	everlamp: {
		...moves,
		label: "無尽灯",
		means:
			"A tall thin brass lamp: cut open, with its post that pumps air in and that air pressing the oil up to the flame; or lit beside a candle",
		size: [3.32, 2.88, 1.05],
		straight: 0.15,
		...choices("everlamp", "cut open, or beside a candle", lamp),
	},
	dragonpump: {
		...moves,
		label: "雲龍水",
		means:
			"A pump for fires, a chest as high as a man with a handle on top that goes up and down, and to the right of it a house of two floors as large as it is, for a wide place out of doors; the water goes over its roof without a break; or the pump alone cut open, with air shut in over the water",
		size: [8.71, 10.02, 5.15],
		straight: 0.4,
		// (From near it is the pump and the ground floor beside it that are looked at.)
		pages: {
			works: { from: 0, to: 3, wide: 7.6 },
			inside: { from: 0, to: 1.96, wide: 2.35 },
		},
		aloft: true,
		...choices("dragonpump", "beside a house, or cut open", {
			works: pumping,
			inside: cutOpen,
		}),
	},
	stretchdial: {
		...moves,
		label: "札が動く文字盤",
		means:
			"A dial with day above and night below, and twelve plates that go apart by day in summer and nearer to each other in winter, while the hand keeps its pace",
		size: [2.26, 2.3, 1.14],
		straight: 0,
		...choices(
			"stretchdial",
			"the days become long, they become short, years go by, or that with its works: an axle with two wheels of four teeth each, and a wheel like a beetle that they push there and back",
			{
				summer: dial(goes(0, 1), 24),
				winter: dial(goes(1, -1), 24),
				year: dial(yearly, 24),
				inside: {
					...dial(cranked, 24),
					...Object.fromEntries(
						["day", "day-left", "day-right", "sun", "moon", "hand"].map(
							(part) => [part, hidden],
						),
					),
					// The axle always goes the same way, and the beetle there and back.
					axle: round([0, 1.16, 0.36], -YEAR, 2, "spin"),
					beetle: {
						about: CENTRE,
						keys: [0, 0.5, 1, 1.5, 2].map((year) => ({
							at: YEAR * year,
							turn: beetleAt(year),
						})),
					},
				},
			},
		),
	},
	yearclock: {
		...moves,
		label: "万年自鳴鐘",
		means:
			"A clock with six sides and a dial on each turns slowly; under the glass on it are a small sun and a small moon",
		size: [2, 2.052, 1.732],
		straight: 0.4,
		plays: {
			"": {
				// Each face is seen for a while from the front, and as it is told of.
				clock: { keys: [{ at: 0, spin: 0 }, ...turning] },
				sun: { ...round([0, 0, 0], 11, 5, "spin"), with: "clock" },
				moon: { ...round([0, 0, 0], 8, 7, "spin"), with: "clock" },
			},
		},
	},
	toolsword: {
		...moves,
		label: "道具の入った短い刀",
		means:
			"A short sword whose guard comes off and whose sheath opens along its length, full of tools",
		size: [2.5, 0.785, 0.82],
		straight: 0.1,
		plays: {
			"": {
				guard: {
					about: [-0.69, 0.62, 0],
					keys: [
						{ at: 0.5 },
						{ at: 0.9, to: [-0.02, 0.24, 0.3] },
						{ at: 1.4, to: [0.02, -0.56, 0.05], turn: 90, way: "in" },
					],
				},
				"sheath-high": {
					about: [0.76, 0.62, 0],
					keys: [
						{ at: 1.5, turn: 0 },
						{ at: 2.1, turn: 34, way: "out" },
					],
				},
				tools: {
					keys: [
						{ at: 0, seen: false },
						{ at: 1.5, seen: true },
					],
				},
			},
		},
	},
	summersnow: {
		...moves,
		label: "夏の雪",
		means:
			"The lid goes off a wide bowl, and there is a hill of snow in it; a round fan lies beside it",
		size: [2.7, 0.98, 1.594],
		straight: 0.3,
		plays: {
			"": {
				lid: {
					about: [-0.22, 0.7, 0],
					keys: [
						{ at: 0.6 },
						{ at: 1.3, to: [0, 0.5, 0], way: "out" },
						{ at: 2, to: [0.95, 0.5, 0.35], turn: 12 },
						{ at: 2.05, seen: false },
					],
				},
			},
		},
	},
	icebowls: {
		...moves,
		version: 2,
		label: "氷を作るうつわ",
		means:
			"A bowl of water goes into a tub of grains that make cold, and freezes there from its edge to its middle",
		size: [1.575, 0.8, 1.575],
		straight: 0.5,
		plays: {
			"": {
				bowl: lowered,
				water: lowered,
				...each("ice", 4, (k) => frozen(5.2 + 1.2 * k)),
				frost: frozen(5.2),
			},
		},
	},
	townfire: {
		...moves,
		...choices("townfire", "it burns, or what is left the day after", burning),
		label: "燃える町",
		means:
			"Old Japanese houses on fire, as large as houses are, and flames on the roofs of the town that a square has around it; or that whole town burnt down. It goes to `back` of a square, and all of it but what is burnt down stands five metres farther back",
		size: [78, 13.663, 33.505],
		straight: 0,
		pages: { any: { from: 0, to: 8.6, wide: 16 } },
		aloft: true,
	},
	steamship: {
		...moves,
		label: "蒸気船と大砲の模型",
		means:
			"A model of a wooden ship on the sea, with masts, a funnel and a paddle wheel that goes round, and a gun on the shore",
		size: [3.61, 2.26, 1.3],
		straight: 0.3,
		plays: { "": sailing },
	},
	shellcomb: {
		version: 1,
		can: [],
		label: "カメのこうらのくし",
		means: "A comb of tortoise shell, for a table; nobody takes it",
		size: [0.172, 0.104, 0.014],
	},
	shopsign: {
		version: 1,
		can: [],
		label: "田中久重の店の看板",
		means:
			"A tall sign of wood in the street before a shop, written from the top down: any machine that is to be thought out is made here",
		size: [1.64, 2.35, 0.62],
		straight: 0,
	},
	knotstring: {
		...moves,
		label: "もつれた糸",
		means: "A tangled thread comes loose, loop by loop, till it is one line",
		size: [3.4, 1.91, 0.5],
		straight: 0,
		plays: { "": untied },
	},
} as const satisfies Record<string, Model>;
