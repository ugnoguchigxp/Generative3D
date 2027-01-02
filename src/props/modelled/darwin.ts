/**
 * What a collector of beetles met on his voyage, and the notes that he kept of what did not fit. Shapes and places in
 * scripts/stage-props/darwin.py; how a seed crosses the sea is in ./darwin-seeds.ts.
 */
import type { V } from "../../algorithms/vector";
import type { Model } from "./plans";
import type { Key, Played, Plays } from "./playing";

export const moves = { version: 1, can: ["comeOpen"] } as const;
export function choices<T extends Record<string, Plays>>(
	name: string,
	means: string,
	plays: T,
) {
	const of = Object.keys(plays);
	return {
		of: { name: "does", means, of, usual: of[0]! },
		files: Object.fromEntries(of.map((id) => [id, name])),
		plays,
	};
}
export const hidden: Played = { keys: [{ at: 0, seen: false }] };
export const from = (at: number): Played => ({
	keys: [
		{ at: 0, seen: false },
		{ at, seen: true },
	],
});
export const till = (at: number): Played => ({
	keys: [{ at: 0 }, { at, seen: false }],
});
export const sampled = (
	since: number,
	long: number,
	steps: number,
	key: (part: number) => Omit<Key, "at">,
): Key[] =>
	Array.from({ length: steps + 1 }, (_, i) => ({
		at: since + (long * i) / steps,
		...key(i / steps),
	}));
/** So many parts of one name, each after its own number. */
export const each = (
	name: string,
	many: number,
	part: (i: number) => Played,
): Plays =>
	Object.fromEntries(
		Array.from({ length: many }, (_, i) => [`${name}-${i}`, part(i)]),
	);
export const none = (...names: string[]): Plays =>
	Object.fromEntries(names.map((name) => [name, hidden]));

// --- the log ---
/** Where the bark lies once it has come off. */
const FALLEN: V = [0.12, -0.3, 0.43];
const LEANS = 3;
const barkOff: Played = {
	about: [0, 0.6, 0.36],
	keys: [
		{ at: 0.6 },
		{ at: 0.95, to: [0.05, 0.12, 0.24], turn: 5, way: "out" },
		{ at: 1.4, to: FALLEN, turn: LEANS, way: "in" },
	],
};
const lying: Played = {
	about: [0, 0.6, 0.36],
	keys: [{ at: 0, to: FALLEN, turn: LEANS }],
};
const BEETLES: readonly V[] = [
	[-0.42, 0.7, 0.26],
	[0.4, 0.7, 0.26],
	[0, 0.7, 0.26],
];
/** To the end of the log, down to the ground and away. */
const scuttles = (i: number, at: number): Played => ({
	about: BEETLES[i]!,
	keys: [
		{ at },
		{ at: at + 1.1, to: [1.2 - BEETLES[i]![0], 0, 0] },
		{ at: at + 1.35, to: [1.42 - BEETLES[i]![0], -0.55, 0.12], way: "in" },
		{ at: at + 1.36, seen: false },
	],
	sways: { every: 0.16, by: 6 },
});
const log = {
	peels: {
		bark: barkOff,
		...each("beetle", 2, (i) => ({
			about: BEETLES[i]!,
			keys: [
				// (Till the bark goes they are under it.)
				{ at: 0, seen: false },
				{ at: 1, seen: true },
				{ at: 1.5 },
				{ at: 2.1, to: [0.12 + 0.03 * i, 0, 0] },
			],
			sways: { every: 0.3, by: 4 },
		})),
		"beetle-2": hidden,
	},
	third: {
		bark: lying,
		...none("beetle-0", "beetle-1"),
		"beetle-2": {
			about: BEETLES[2]!,
			keys: [
				{ at: 0, to: [-1, 0, 0], seen: false },
				{ at: 0.3, to: [-1, 0, 0], seen: true },
				{ at: 1.9, to: [0.1, 0, 0], way: "out" },
			],
			sways: { every: 0.18, by: 5 },
		},
	},
	away: {
		bark: lying,
		"beetle-0": scuttles(0, 0.9),
		"beetle-1": hidden,
		"beetle-2": scuttles(2, 0.2),
	},
} as const satisfies Record<string, Plays>;

// --- the bird with mud on its foot ---
const HIP = 0.27;
/** How far its toes and its heel are before and behind that, and they are as far below it as makes the foot stand. */
const TOES = 0.15;
const HEEL = -0.072;
/** How much higher a leg so many degrees round has to be for no part of its foot to be in the ground. */
const clear = (turn: number) => {
	const a = (turn * Math.PI) / 180;
	// (It is turned with the clock: its toes go down.)
	const low = -Math.max(TOES * Math.sin(a), HEEL * Math.sin(a));
	return HIP * (Math.cos(a) - 1) - low;
};
const steps = (far: number, long: number, swing: number, up = 0): Played => ({
	about: [0, HIP, 0.08 * (up ? -1 : 1)],
	keys: sampled(0, long, 36, (t) => {
		const turn = 18 * swing * Math.sin(t * 6 * Math.PI);
		// (It begins and ends with both feet on the ground.)
		const lifted =
			Math.max(0, swing * Math.cos(t * 6 * Math.PI)) *
			Math.min(1, 12 * t, 12 * (1 - t));
		return {
			to: [-far / 2 + far * t, clear(turn) + 0.02 * lifted, 0],
			turn,
		};
	}),
});
const walk = { far: 1.7, long: 4.6 } as const;
const bird = {
	walks: {
		bird: {
			about: [0, 0.3, 0],
			keys: sampled(0, walk.long, 24, (t) => ({
				to: [
					-walk.far / 2 + walk.far * t,
					0.012 * Math.abs(Math.sin(t * 6 * Math.PI)),
					0,
				],
			})),
			sways: { every: 0.77, by: 1.6 },
		},
		"leg-near": steps(walk.far, walk.long, 1),
		"leg-far": steps(walk.far, walk.long, -1, 1),
		lump: { with: "leg-near", keys: [{ at: 0 }] },
	},
	stands: {
		bird: {
			about: [0, 0.3, 0],
			keys: [{ at: 0 }],
			breathes: { every: 2.6, by: 0.006 },
		},
		// (One before the other, so that one sees that there are two.)
		"leg-near": { keys: [{ at: 0, to: [0.05, 0, 0] }] },
		"leg-far": { keys: [{ at: 0, to: [-0.11, 0, 0] }] },
		lump: { with: "leg-near", keys: [{ at: 0 }] },
	},
} as const satisfies Record<string, Plays>;

// --- the ship ---
const wave = (way: number): Played => ({
	keys: sampled(0, 12, 48, (t) => ({
		to: [
			0.14 * way * Math.sin(t * 7 * Math.PI),
			0.035 * Math.cos(t * 7 * Math.PI + way),
			0,
		],
	})),
});
const rolls: Plays = {
	ship: {
		about: [0, 0.35, 0],
		keys: sampled(0, 12, 48, (t) => ({
			to: [0, 0.05 * Math.sin(t * 7 * Math.PI), 0],
		})),
		sways: { every: 3.4, by: 9 },
	},
	"wave-0": wave(1),
	"wave-1": wave(-1),
};

// --- the tortoise ---
const LEGS = [0.42, -0.38, 0.42, -0.38];
/** On the ground, with its legs drawn in under its shell. */
const DOWN = -0.215;
const tucked = (i: number) =>
	({
		to: [i % 2 ? 0.1 : -0.1, DOWN + 0.02, i < 2 ? -0.1 : 0.1] as V,
		size: [0.9, 0.3, 0.8] as V,
	}) as const;
/** Nothing of its head is left to be seen. */
const NECK_IN = {
	to: [-0.16, 0.02, 0] as V,
	turn: 14,
	size: [0.4, 0.5, 0.8] as V,
} as const;
const TAIL_IN: V = [0.2, 0.03, 0];
const plods = (since: number): Plays => ({
	shell: {
		about: [0, 0.3, 0],
		keys: [
			...(since
				? [
						{ at: 0, to: [0, DOWN, 0] as V },
						{ at: since - 1.4, to: [0, DOWN, 0] as V },
						{ at: since - 0.6, to: [0, 0, 0] as V, way: "out" as const },
					]
				: []),
			...sampled(since, 9, 36, (t) => ({
				to: [0.75 * t, 0.012 * Math.sin(t * 12 * Math.PI), 0],
				turn: 1.6 * Math.sin(t * 6 * Math.PI),
			})),
		],
	},
	tail: {
		with: "shell",
		keys: since
			? [
					{ at: 0, to: TAIL_IN },
					{ at: since - 1.2, to: TAIL_IN },
					{ at: since, to: [0, 0, 0], way: "out" },
				]
			: [{ at: 0 }],
	},
	neck: {
		with: "shell",
		about: [0.36, 0.32, 0],
		keys: since
			? [
					{ at: 0, ...NECK_IN },
					{ at: since - 1.2, ...NECK_IN },
					{ at: since, to: [0, 0, 0], turn: 0, size: 1, way: "out" },
				]
			: [{ at: 0 }],
		sways: { every: 3, by: 3 },
	},
	...each("leg", 4, (i) => ({
		about: [LEGS[i]!, 0.4, i < 2 ? 0.34 : -0.34],
		keys: [
			...(since
				? [
						{ at: 0, ...tucked(i) },
						{ at: since - 1.4, ...tucked(i) },
						{
							at: since - 0.6,
							size: 1,
							to: [0, 0, 0] as V,
							way: "out" as const,
						},
					]
				: []),
			...sampled(since, 9, 36, (t) => ({
				to: [0.75 * t, 0, 0],
				turn:
					13 * Math.sin(t * 12 * Math.PI + (i === 1 || i === 2 ? Math.PI : 0)),
			})),
		],
	})),
});
const tortoise = {
	walks: plods(0),
	drops: {
		shell: {
			keys: [{ at: 0.75 }, { at: 0.95, to: [0, DOWN, 0], way: "in" }],
		},
		neck: {
			with: "shell",
			about: [0.36, 0.32, 0],
			keys: [{ at: 0.45 }, { at: 0.75, ...NECK_IN, way: "out" }],
		},
		tail: {
			with: "shell",
			keys: [{ at: 0.45 }, { at: 0.75, to: TAIL_IN, way: "out" }],
		},
		...each("leg", 4, (i) => ({
			about: [LEGS[i]!, 0.4, i < 2 ? 0.34 : -0.34],
			keys: [{ at: 0.75 }, { at: 0.95, ...tucked(i), way: "in" }],
		})),
	},
	"gets-up": plods(2.6),
} as const satisfies Record<string, Plays>;

const grazes: Plays = {
	"neck-0": {
		about: [-0.72, 0.26, 0],
		keys: [{ at: 0 }],
		sways: { every: 2.6, by: 4 },
	},
	"neck-1": {
		about: [0.86, 0.4, 0],
		keys: [{ at: 0 }],
		sways: { every: 3.7, by: 3 },
	},
};
const shells = {
	"at-first-sight": { ...grazes, ...none("rim-0", "rim-1") },
	"told-apart": { ...grazes, "rim-0": from(0.9), "rim-1": from(2.2) },
} as const satisfies Record<string, Plays>;

// --- the birds that he brought home ---
/** Which twelve of the drawer are of which kind; scripts/stage-props/darwin.py has them in the same order. */
const IN_DRAWER = [0, 2, 3, 1, 1, 3, 0, 2, 2, 1, 3, 0];
const mixedUp: Plays = Object.fromEntries(
	[0, 1, 2, 3].flatMap((kind) =>
		IN_DRAWER.flatMap((it, place) => (it === kind ? [place] : [])).flatMap(
			(place, n) => {
				const comes = from(0.4 + 0.28 * ((place * 5) % 12));
				return [
					[`kind${kind}-${n}`, comes],
					[`bill${kind}-${n}`, comes],
				];
			},
		),
	),
);
const drawer = {
	"mixed-up": { ...mixedUp, ...none("tag-red", "tag-blue", "tag-gold") },
	unlabelled: none("tag-red", "tag-blue", "tag-gold"),
	labelled: {
		"tag-red": from(0.8),
		"tag-blue": from(1.9),
		"tag-gold": from(3),
	},
} as const satisfies Record<string, Plays>;

/**
 * Four birds on each of three islands: one and its young, and, when those have long been gone, one from very much later
 * and its young.
 */
const generation = (i: number): Played =>
	i % 4 < 2
		? {
				keys: [
					{ at: 0, seen: false },
					{ at: [2.4, 4.2][i % 4]!, seen: true },
					{ at: 6, seen: false },
				],
			}
		: from([7, 7.8][(i % 4) - 2]!);
const families: Plays = {
	...each("comes", 5, (i) => ({
		about: [0.2, 0.7, 0],
		keys: [
			{ at: 0, to: [1.5 - 0.1 * i, 0.32 - 0.03 * i, 0] },
			{ at: 2.3, to: [-0.55 + 0.2 * i, -0.16, 0], way: "out" },
			{ at: 2.4, seen: false },
		],
		sways: { every: 0.5 + 0.03 * i, by: 6 },
	})),
	...each("bird", 12, generation),
	...each("beak", 12, generation),
	// The windows over the islands: the beak that all of them have, and then those that they have later.
	...each("head", 3, () => from(2.8)),
	...Object.fromEntries(
		[0, 1, 2].flatMap((i): [string, Played][] => [
			[
				`beak-${12 + i}`,
				{
					keys: [
						{ at: 0, seen: false },
						{ at: 2.8, seen: true },
						{ at: 6.6, seen: false },
					],
				},
			],
			[`beak-${15 + i}`, from(6.6)],
		]),
	),
};

/**
 * Heads of birds on three branches: that of the first ones, and of each fifth of those that came after them, one row
 * after the other. Each is a bird of its own: none of them turns into another.
 */
export const BRANCHES = 3;
export const ROWS = 5;
const rowsOf = (way: (row: number) => Played): Plays => ({
	...each("head", 1 + BRANCHES * ROWS, (i) =>
		i ? way((i - 1) % ROWS) : { keys: [{ at: 0 }] },
	),
	...each("bill", 1 + BRANCHES * ROWS, (i) =>
		i ? way((i - 1) % ROWS) : { keys: [{ at: 0 }] },
	),
	...each("line", ROWS, way),
	food: way(ROWS - 1),
});
const branches = {
	grows: rowsOf((row) => from(0.6 + 0.42 * row)),
	"all-there": {},
} as const satisfies Record<string, Plays>;

// --- the year without rain ---
const SMALL_BEAKS = 3;
const SIX = 6;
/** Where the six stand, and how many degrees each is turned; scripts/stage-props/darwin.py has the same places. */
const STAND = [
	[-1.42, -0.1, -8],
	[-0.86, -0.2, 7],
	[-0.3, -0.08, -11],
	[0.26, -0.19, 5],
	[0.82, -0.09, -7],
	[1.38, -0.18, 9],
] as const;
/** So high over the ground it bends down; and there its beak begins: metres before its middle, and up. */
const HIPS = 0.13;
const FACE = [0.189, 0.334] as const;
/** Till its beak is at the ground. */
const BENT = 60;
type Stands = {
	/** Metres from where it stands in its file. */
	to?: readonly [number, number];
	size?: number;
	spin?: number;
	comes?: number;
	goes?: number;
	/** Since when it looks for food, how long one time takes, and how many there are. */
	pecks?: number;
	every?: number;
	/** Its beak, so many times as long and as deep. */
	beak?: readonly [number, number];
};
/** One of the six: what its body does, its legs, which stay where they are when it bends, and its beak, which goes with it. */
function stands(
	i: number,
	{
		to: [x, z] = [0, 0],
		size = 1,
		spin = 0,
		comes,
		goes,
		pecks,
		every = 1.5,
		beak = [1, 1],
	}: Stands = {},
): Plays {
	const [ownX, ownZ, turned] = STAND[i]!;
	const seen = comes === undefined;
	const ends: Key[] = [
		...(seen ? [] : [{ at: comes, seen: true }]),
		...(goes === undefined
			? []
			: [
					{ at: goes },
					{ at: goes + 0.3, size: size * 0.02, way: "in" as const },
					{ at: goes + 0.31, seen: false },
				]),
	];
	const a = (turned * Math.PI) / 180;
	return {
		[`bird-${i}`]: {
			about: [ownX, HIPS, ownZ],
			keys: [
				{ at: 0, to: [x, (size - 1) * HIPS, z], size, spin, seen },
				...(pecks === undefined
					? []
					: [0, 1, 2, 3, 4].flatMap((k): Key[] => {
							const at = Math.max(0.01, pecks) + every * k;
							return [
								{ at, turn: 0 },
								{ at: at + 0.2 * every, turn: BENT, way: "in" },
								{ at: at + 0.3 * every, turn: BENT - 7 },
								{ at: at + 0.38 * every, turn: BENT },
								{ at: at + 0.62 * every, turn: 0, way: "out" },
							];
						})),
				...ends,
			],
		},
		[`legs-${i}`]: {
			about: [ownX, 0, ownZ],
			keys: [{ at: 0, to: [x, 0, z], size, spin, seen }, ...ends],
		},
		[`beak-${i}`]: {
			with: `bird-${i}`,
			about: [
				ownX + FACE[0] * Math.cos(a),
				FACE[1],
				ownZ - FACE[0] * Math.sin(a),
			],
			keys: [{ at: 0, size: [beak[0], beak[1], beak[1]] }],
		},
	};
}
const all = (of: (i: number) => Stands): Plays =>
	Object.assign(
		{},
		...Array.from({ length: SIX }, (_, i) => stands(i, of(i))),
	) as Plays;
/** Each in its own time. */
const inTurn = (i: number) => 0.35 + 0.53 * ((i * 5) % SIX);
const long = (i: number) => 0.15 + 0.01 * i;
const deep = (i: number) => 0.1 + 0.027 * i;
/** A beak like that of the last, whoever has it. */
const likeTheLast = (i: number, by = 1): readonly [number, number] => [
	long(5) / long(i),
	(deep(5) * by) / deep(i),
];
const broken = none("held", "halves");
const year = {
	rain: { ...broken, ...all((i) => ({ pecks: inTurn(i) })) },
	/** A year in which nearly all the seeds are small ones. */
	"many-small": {
		large: hidden,
		...broken,
		...all((i) => ({ pecks: inTurn(i) })),
	},
	dry: {
		...broken,
		small: {
			about: [0, 0, 0.26],
			keys: [
				{ at: 0.8 },
				{ at: 2.2, size: [1, 0.05, 1] },
				{ at: 2.3, seen: false },
			],
		},
		...all((i) =>
			i < SMALL_BEAKS ? { goes: 3 + 0.35 * i } : { pecks: 3.4 + 0.4 * (i % 3) },
		),
	},
	// The last takes a hard seed up, breaks it, and eats what is in it; the first only turns its own about.
	cracks: {
		small: hidden,
		...all((i) =>
			i === 5
				? { pecks: 0.1, every: 1.4 }
				: i < SMALL_BEAKS
					? { goes: 0 }
					: { pecks: 0.9 + 0.5 * (i % 3) },
		),
		"bird-5": {
			about: [STAND[5][0], HIPS, STAND[5][1]],
			keys: [
				{ at: 0.1 },
				{ at: 0.4, turn: BENT, way: "in" },
				{ at: 0.55, turn: BENT },
				{ at: 0.95, turn: -6, way: "out" },
				{ at: 1.35, turn: -4 },
				{ at: 1.45, turn: 8, way: "in" },
				{ at: 1.7, turn: 0, way: "out" },
				{ at: 2.3 },
				{ at: 2.6, turn: BENT, way: "in" },
				{ at: 3.1, turn: BENT - 6 },
				{ at: 3.5, turn: 0, way: "out" },
			],
		},
		held: {
			with: "bird-5",
			keys: [
				{ at: 0, seen: false },
				{ at: 0.5, seen: true },
				{ at: 1.45, seen: false },
			],
		},
		halves: {
			about: [1.75, 0.03, 0],
			keys: [
				{ at: 0, to: [-0.09, 0.27, -0.02], seen: false },
				{ at: 1.45, seen: true },
				{ at: 1.75, to: [0, 0, 0], way: "in" },
			],
		},
	},
	// (What more of them there are stand behind the six, without anything to eat.)
	crowd: {
		...none("small", "large", "straw"),
		...broken,
		...all((i) => ({ pecks: 0.2 + inTurn(i) })),
	},
	fewer: {
		...none("small", "large", "straw"),
		...broken,
		...all((i) => ({ goes: 0.1 + 0.2 * ((i * 5) % SIX) })),
	},
	// Two with deep beaks, and their young between them, whose beaks are like theirs.
	family: {
		small: hidden,
		...broken,
		...stands(4, {
			to: [-1.46, 0.02],
			pecks: 0.5,
			every: 2.2,
			beak: likeTheLast(4),
		}),
		...stands(5, { to: [-0.6, 0], spin: 178 }),
		...stands(0, {
			to: [1.54, 0.1],
			size: 0.7,
			spin: 184,
			beak: likeTheLast(0, 0.94),
		}),
		...stands(1, {
			to: [1.32, 0.04],
			size: 0.66,
			spin: 172,
			beak: likeTheLast(1),
		}),
		...stands(2, {
			to: [-0.04, 0.16],
			size: 0.7,
			spin: 8,
			beak: likeTheLast(2, 0.9),
		}),
		...stands(3, { goes: 0 }),
	},
} as const satisfies Record<string, Plays>;

// --- how deep their beaks are ---
/** On the sheet: six of one row, and six below them. The beaks of the second row are deeper by this in the file. */
const MORE = 1.4;
const COLUMN = (i: number) => -1.06 + 0.49 * (i % SIX);
const ROW = (i: number) => (i < SIX ? 1.43 : 0.5);
const sheetHeads = (way: (i: number) => Played, as = 1): Plays => ({
	...each("head", 2 * SIX, way),
	...each("bill", 2 * SIX, (i) => ({
		...way(i),
		about: [COLUMN(i) + 0.139, ROW(i) + 0.053, 0],
		keys: way(i).keys.map((key, k) =>
			k || i < SIX ? key : { ...key, size: [1, as, as] as V },
		),
	})),
});
const stays: Played = { keys: [{ at: 0 }] };
const lower = (way: Played): Plays =>
	each("gone", 2 * SIX, (i) => (i < SIX ? stays : way));
const sizes = {
	"one-by-one": {
		...none("hard", "soft", "marks-1"),
		...lower(hidden),
		...sheetHeads((i) => (i < SIX ? stays : hidden)),
		"marks-0": from(0.6),
	},
	// (Those with the small beaks are gone; and one after the other come the next young ones.)
	"next-young": {
		...none("hard", "soft"),
		...lower(hidden),
		...sheetHeads((i) =>
			i < SMALL_BEAKS ? hidden : i < SIX ? stays : from(0.6 + 0.2 * (i - SIX)),
		),
		"marks-1": from(1.9),
	},
	/** After a year with hard seeds alone, and after one with many small ones: others are gone. */
	"two-years": {
		...none("marks-0", "marks-1"),
		...sheetHeads(
			(i) =>
				i < SMALL_BEAKS
					? hidden
					: i < SIX + SMALL_BEAKS
						? stays
						: till(0.7 + 0.25 * (i - SIX - SMALL_BEAKS)),
			1 / MORE,
		),
	},
} as const satisfies Record<string, Plays>;

// --- his notes ---
const CARDS: readonly V[] = [
	[-1.05, 0.36, 0.03],
	[-0.42, 0.95, 0.03],
	[0.62, 0.72, 0.03],
];
const runsOff = (i: number, at: number, to: V): Plays => ({
	[`legs-${i}`]: {
		with: `runs-${i}`,
		about: CARDS[i]!,
		keys: [
			{ at: 0, seen: false },
			{ at: at - 0.6, seen: true },
		],
		sways: { every: 0.24, by: 6 },
	},
	[`runs-${i}`]: {
		about: CARDS[i]!,
		keys: [
			{ at },
			{ at: at + 1.1, to, way: "in" },
			{ at: at + 1.11, seen: false },
		],
		sways: { every: 0.48, by: 5 },
	},
});
const stops: V = [0.2, 0, 0];
/** One of those that are at the same place starts to go, and the pen stops it. */
const caughtOne = (i: 2 | 3): Plays => ({
	...none(
		i === 2 ? "pencil" : "pen",
		"mind",
		"runs-0",
		"runs-1",
		"legs-0",
		"legs-1",
	),
	...none(`runs-${5 - i}`, `legs-${5 - i}`),
	[`legs-${i}`]: {
		with: `runs-${i}`,
		about: CARDS[2]!,
		keys: [
			{ at: 0, seen: false },
			{ at: 0.4, seen: true },
			{ at: 1.95, seen: false },
		],
		sways: { every: 0.24, by: 6 },
	},
	[`runs-${i}`]: {
		about: CARDS[2]!,
		keys: [
			{ at: 0.9 },
			{ at: 1.9, to: stops },
			{ at: 2, to: [stops[0], -0.03, 0] },
			{ at: 2.15, to: stops, way: "out" },
		],
	},
	[i === 2 ? "pen" : "pencil"]: {
		keys: [
			{ at: 0, to: [stops[0] + 0.25, 0.6, 0], seen: false },
			{ at: 1.4, seen: true },
			{ at: 1.9, to: stops, way: "in" },
		],
	},
});
const notes = {
	"runs-away": {
		...runsOff(0, 1.4, [-0.95, 0.1, 0]),
		...runsOff(1, 2.3, [0.25, 1.2, 0]),
		...none("page", "runs-2", "legs-2", "runs-3", "legs-3", "pen", "pencil"),
	},
	caught: caughtOne(2),
	yours: caughtOne(3),
} as const satisfies Record<string, Plays>;

export const darwin = {
	barkbeetles: {
		...moves,
		label: "木の皮の下の虫",
		means:
			"A log from which the bark comes off, with two beetles under it; a third comes; or two of them run away",
		size: [3.16, 0.88, 1.02],
		straight: 0.35,
		...choices(
			"barkbeetles",
			"the bark comes off, the third comes, or two run away",
			log,
		),
	},
	mudbird: {
		...moves,
		label: "足にどろの付いたヤマシギ",
		means:
			"A woodcock, as large as a goose here, with a crumb of earth on one shank: it walks by, or stands to be looked at",
		size: [1.72, 0.79, 0.52],
		straight: 0.1,
		...choices("mudbird", "it walks by, or stands", bird),
	},
	rollingship: {
		...moves,
		label: "ゆれる帆船",
		means: "A small ship with three masts that rolls on a rough sea",
		size: [3.95, 2.25, 1.23],
		straight: 0.3,
		plays: { "": rolls },
	},
	bigtortoise: {
		...moves,
		label: "大きなゾウガメ",
		means:
			"A tortoise on which a man can sit: it plods along, draws in its head and drops, or gets up and goes on",
		size: [1.86, 0.87, 1.07],
		straight: 0.35,
		...choices(
			"bigtortoise",
			"it plods along, drops as if dead, or gets up again",
			tortoise,
		),
	},
	twoshells: {
		...moves,
		label: "二つの島のゾウガメ",
		means:
			"Two tortoises of two islands, one with a round shell and one whose shell is turned up over its neck; what differs may be marked",
		size: [3.64, 0.99, 1.02],
		straight: 0.3,
		...choices("twoshells", "as they are, or with what differs marked", shells),
	},
	birddrawer: {
		...moves,
		label: "小鳥の標本の引き出し",
		means:
			"A drawer with twelve small birds whose beaks differ, each with a label: they are put in all mixed up, lie there with nothing on the labels, or ten of these get the colour of an island",
		size: [3.24, 1.35, 1.65],
		straight: 0.7,
		...choices(
			"birddrawer",
			"they are put in, lie without labels, or get them",
			drawer,
		),
	},
	mocktrio: {
		version: 1,
		can: [],
		label: "島ごとにちがうマネシツグミ",
		means:
			"Three grey birds side by side, alike but for the marks on their breasts and their beaks, each with the label of its own island",
		size: [3.34, 0.93, 0.84],
		straight: 0.35,
	},
	islandbirds: {
		...moves,
		label: "三つの島の、親と子と、ずっとあとの鳥",
		means:
			"Birds of one kind come over the sea to three islands; on each stand a parent, its young, whose beak is all but the same, and one from very much later, whose beak is another; a round window over each shows that beak large",
		size: [3.71, 1.24, 1.19],
		straight: 0.45,
		plays: { "": families },
	},
	beaktree: {
		...moves,
		version: 2,
		label: "少しずつちがうくちばしの、三つの枝",
		means:
			"The heads of small birds on a sheet, one row for each time long after that before: from one kind on the left three branches go to the right, for hard seeds, for the flowers of a cactus and for insects; those next to each other are all but the same, those at the ends are not",
		size: [3.72, 2.02, 0.23],
		straight: 0.1,
		...choices("beaktree", "row after row comes, or all are there", branches),
	},
	dryyear: {
		...moves,
		label: "雨のふらない年",
		means:
			"Six birds whose beaks are each a little deeper than that before, with soft small seeds and hard large ones: they eat; in a year without rain the small seeds and three birds go; the one with the deepest beak breaks a hard seed; they stand by themselves, to be put behind the six, and all of these go; or two of them are with their young, whose beaks are like theirs",
		size: [3.58, 0.42, 0.94],
		straight: 0.4,
		...choices(
			"dryyear",
			"they eat, a year without rain or one with small seeds alone, a hard seed is broken, birds alone, these go, or a family",
			year,
		),
	},
	beaksizes: {
		...moves,
		label: "くちばしの大きさをくらべる台紙",
		means:
			"Two rows of six heads of small birds on a sheet, each with a line beside its beak that says how deep it is, larger than life: one row by itself; three of them go, and the next young ones come below, with somewhat deeper beaks; or who is left after two years that were not alike. Whoever goes leaves a shadow",
		size: [3.72, 2.02, 0.23],
		straight: 0.1,
		...choices(
			"beaksizes",
			"one row by itself, the young ones below it, or two years",
			sizes,
		),
	},
	factpage: {
		...moves,
		label: "にげる事実のノート",
		means:
			"Cards of what one thinks: those that fit stay; out of the cloud that is a head, two that do not, a tortoise and a bird, run away on legs; in a notebook, a pen stops the last, which has grass on it, or a cup of earth",
		size: [3.31, 1.89, 0.06],
		straight: 0,
		...choices(
			"factpage",
			"two run away, or the last is caught: that with grass on it, or your own",
			notes,
		),
	},
} as const satisfies Record<string, Model>;
