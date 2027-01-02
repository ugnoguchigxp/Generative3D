/** How the parts of the things of the tale of the two ounces go, second by second (./playing.ts): what is weighed, and what burns. The trees and the path of the air are in ./planting. What they are comes last. Numbers and names alone; the parts are made in scripts/stage-props/weighed.py. */
import type { V } from "../../algorithms/vector";
import type { Model } from "./plans";
import type { Key, Played, Plays } from "./playing";

export const none: Played = { keys: [{ at: 0, seen: false }] };
export const stays: Played = { keys: [{ at: 0 }] };
export const from = (at: number, till?: number): Played => ({
	keys: [
		{ at: 0, seen: at <= 0 },
		...(at > 0 ? [{ at, seen: true, way: "jump" as const }] : []),
		...(till === undefined
			? []
			: [{ at: till, seen: false, way: "jump" as const }]),
	],
});
export const each = (
	name: string,
	many: number,
	played: (i: number) => Played,
): Plays =>
	Object.fromEntries(
		Array.from({ length: many }, (_, i) => [`${name}-${i}`, played(i)]),
	);

// --- a scale with a dial: a kilogram is sixty degrees ---
const KILO = 60;
const points = (keys: readonly Key[]): Played => ({
	about: [0, 1.215, -0.125],
	keys,
});
/** It goes there, a little too far, and comes back. */
const settles = (till: number): Played =>
	points([
		{ at: 0.4, turn: 0 },
		{ at: 1.1, turn: till * 1.06, way: "out" },
		{ at: 1.5, turn: till * 0.975 },
		{ at: 1.9, turn: till * 1.01 },
		{ at: 2.2, turn: till },
	]);
const weighsChair: Plays = {
	chair: stays,
	dish: none,
	pot: none,
	needle: settles(4 * KILO),
};
/** Twenty or thirty grams: one has to know it to see it. */
const weighsAsh: Plays = {
	chair: none,
	dish: stays,
	pot: none,
	needle: points([
		{ at: 0.4, turn: 0 },
		{ at: 0.8, turn: 2.4, way: "out" },
		{ at: 1.2, turn: 0.025 * KILO },
	]),
};
const weighsPlant: Plays = {
	chair: none,
	dish: none,
	pot: stays,
	needle: points([
		{ at: 0.6, turn: 1.2 * KILO },
		{ at: 6, turn: 1.45 * KILO },
	]),
};

// --- a chair that burns down to a handful ---
const LOGS: V[] = [
	[-0.17, 0.165, 0.06],
	[-0.03, 0.165, 0.12],
	[0.14, 0.165, 0.08],
	[0.08, 0.165, -0.1],
	[-0.1, 0.165, -0.1],
];
/** A fire: when it is as large as it gets, from when on it goes down, and when it is out. */
export const fire = (
	about: V,
	i: number,
	[grown, sinks, out]: readonly [number, number, number],
): Played => ({
	about,
	keys: [
		{ at: 0, size: 0 },
		{ at: grown * (0.7 + 0.1 * i), size: [1, 1, 1], way: "out" },
		{ at: sinks },
		{ at: out - 0.3 * i, size: [0.5, 0, 0.5] },
	],
	breathes: { every: 0.71 + 0.13 * i, by: 0.09 },
});
const FIRE = [1.8, 6.5, 9.4] as const;
const burning: Plays = {
	still: stays,
	chair: from(0, 3.2),
	burnt: {
		about: [0, 0.17, 0],
		keys: [
			{ at: 0, seen: false },
			{ at: 3.2, seen: true, way: "jump" },
			{ at: 4.4, size: 1 },
			{ at: 7.6, size: [0.8, 0.12, 0.8], way: "in" },
			{ at: 7.601, seen: false, way: "jump" },
		],
	},
	ember: from(1.6, 12),
	ash: {
		about: [0, 0.158, 0.02],
		keys: [
			{ at: 5.4, size: 0 },
			{ at: 8.6, size: 1, way: "out" },
		],
	},
	...each("fire", 5, (i) => fire(LOGS[i]!, i, FIRE)),
	...each("heart", 3, (i) =>
		fire([LOGS[i]![0], 0.165, LOGS[i]![2] + 0.03], i, FIRE),
	),
};
const UP_CHIMNEY = 8;
const STEAM = 4;
/** They come out of the chair, go up the chimney, and spread where it ends. */
const rises = (i: number, late = 0): Played => {
	const aside = 0.16 * Math.sin(i * 2.4);
	const go = (at: number): Key[] => [
		{ at, to: [aside * 0.6, -0.05, 0], size: 0.4, seen: true, way: "jump" },
		{ at: at + 0.7, to: [aside, 0.34, 0], size: 0.95 },
		{ at: at + 2, to: [aside * 0.6, 1.3, 0], size: 1.05 },
		{ at: at + 3, to: [aside * 3.2, 1.98, 0.04], size: 1.7, way: "out" },
		{ at: at + 3.001, seen: false, way: "jump" },
	];
	const first = 1.2 + i * 0.45 + late;
	return {
		about: [0, 0.42, 0.04],
		keys: [
			{ at: 0, seen: false },
			...go(first),
			...go(first + UP_CHIMNEY * 0.45),
		],
	};
};
const burns: Plays = {
	...burning,
	cover: stays,
	...each("air", UP_CHIMNEY, () => none),
	...each("steam", STEAM, () => none),
};
const toAir: Plays = {
	...burning,
	cover: none,
	...each("air", UP_CHIMNEY, (i) => rises(i)),
	// (The steam goes up between them.)
	...each("steam", STEAM, (i) => rises(i * 2, 0.24)),
};
const burntDown: Plays = {
	still: stays,
	cover: stays,
	chair: none,
	burnt: none,
	ember: none,
	ash: stays,
	...each("fire", 5, () => none),
	...each("heart", 3, () => none),
	...each("air", UP_CHIMNEY, () => none),
	...each("steam", STEAM, () => none),
};

// --- the hole that there would be ---
const noHole: Plays = { fill: stays, doll: stays };
const holeOpens: Plays = {
	fill: {
		keys: [
			{ at: 0.8, to: [0, 0, 0] },
			{ at: 4.2, to: [0, -0.1365, 0] },
		],
	},
	// (Whoever stands beside it goes in: so one sees how deep it is.)
	doll: {
		keys: [
			{ at: 5, to: [0, 0, 0] },
			{ at: 5.3, to: [0.12, 0.05, 0.03], way: "out" },
			{ at: 5.65, to: [0.23, -0.1375, 0.06], way: "in" },
		],
	},
};

/** All of it so many metres to the right: what is to be seen from near is then where it is put. (Every part has to be named.) */
export const aside = (plays: Plays, by: number): Plays =>
	Object.fromEntries(
		Object.entries(plays).map(([name, it]) => {
			if (it.with) return [name, it];
			let last: V = [0, 0, 0];
			const keys = it.keys.map((key): Key => {
				last = key.to ?? last;
				return { ...key, to: [last[0] + by, last[1], last[2]] };
			});
			return [name, { ...it, keys }];
		}),
	);

/** All of it as it goes with a thing that is made so many times as large as it is written here. */
export const sized = (plays: Plays, times: number): Plays => {
	const by = ([x, y, z]: V): V => [x * times, y * times, z * times];
	return Object.fromEntries(
		Object.entries(plays).map(([name, { about, keys, ...it }]) => [
			name,
			{
				...it,
				...(about && { about: by(about) }),
				keys: keys.map((key) => (key.to ? { ...key, to: by(key.to) } : key)),
			},
		]),
	);
};

// --- a balance: with the clock its right side goes down ---
const ARM = 1.2;
type Tilt = readonly [at: number, degrees: number, way?: Key["way"]];
const tipped = (tilts: readonly Tilt[]): Plays => {
	const keys = (to: (a: number) => Partial<Key>) =>
		tilts.map(([at, degrees, way]): Key => ({
			at,
			...to((degrees * Math.PI) / 180),
			...(way && { way }),
		}));
	const pan = (side: 1 | -1): Played => ({
		keys: keys((a) => ({
			to: [-side * ARM * (1 - Math.cos(a)), -side * ARM * Math.sin(a), 0],
		})),
	});
	return {
		beam: {
			about: [0, 2.56, 0],
			keys: keys((a) => ({ turn: (a * 180) / Math.PI })),
		},
		"pan-left": pan(-1),
		"pan-right": pan(1),
	};
};
const onRight: Played = { with: "pan-right", keys: [{ at: 0 }] };
const onLeft: Played = { with: "pan-left", keys: [{ at: 0 }] };
const IRONS = 6;
const allIrons = each("iron", IRONS, () => onLeft);
const balances: Plays = {
	...tipped([
		[0, 4],
		[0.9, -1.6, "out"],
		[1.6, 0.8],
		[2.2, -0.3],
		[2.7, 0],
	]),
	tub: onRight,
	tree: none,
	small: none,
	egg: none,
	...allIrons,
};
/** When each iron is there: the tree goes up only with the last of them. */
const comes = (i: number) => 1.6 + i * 0.75;
const LAST = comes(IRONS - 2);
const lifts: Plays = {
	...tipped([
		[0, 9],
		[LAST + 0.25, 9],
		[LAST + 1.25, -1.8, "out"],
		[LAST + 1.95, 0.9],
		[LAST + 2.5, -0.3],
		[LAST + 2.9, 0],
	]),
	tub: none,
	egg: none,
	tree: onRight,
	small: onLeft,
	...each("iron", IRONS, (i) =>
		i === IRONS - 1
			? none
			: {
					with: "pan-left",
					keys: [
						{ at: 0, seen: false },
						{ at: comes(i) - 0.3, to: [0, 0.4, 0], seen: true, way: "jump" },
						{ at: comes(i), to: [0, 0, 0], way: "in" },
					],
				},
	),
};
const LAID = 2.8;
// (An egg is small: its scale is put where one gets near to it.)
const wants = aside(
	{
		still: stays,
		...tipped([
			[0, -4],
			[LAID, -4],
			[LAID + 0.8, 1, "out"],
			[LAID + 1.4, -0.4],
			[LAID + 1.9, 0],
		]),
		tub: onRight,
		tree: none,
		small: none,
		egg: {
			with: "pan-right",
			keys: [
				{ at: 0, seen: false },
				{ at: 1.4, to: [0, 0.5, 0], seen: true, way: "jump" },
				{ at: LAID, to: [0, 0, 0], way: "out" },
			],
		},
		...allIrons,
	},
	-ARM,
);

// --- what they are ---
export const weighed = {
	dialscale: {
		version: 2,
		label: "丸い目盛りのはかり",
		means:
			"A scale on a bench of its own, its round dial marked from one to five kilograms and looking at those who watch, with something on its plate; nobody can carry it",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"what is on it, its needle going there once it has come open: a small wooden chair, four kilograms (chair); a dish with the ashes of that, at which the needle hardly moves (ash); or a small tree in its pot that grows for six seconds, the needle going up with it (plant)",
			usual: "chair",
			of: ["chair", "ash", "plant"],
		},
		files: { chair: "dialscale", ash: "dialscale", plant: "dialscale" },
		plays: { chair: weighsChair, ash: weighsAsh, plant: weighsPlant },
		size: [0.62, 1.395, 0.46],
		pages: { any: { from: 0.42, to: 1.42, wide: 0.8 } },
		straight: 0.15,
	},
	burningchair: {
		version: 1,
		label: "いすの燃える暖炉",
		means:
			"A hearth of bricks as high as a room, with a small wooden chair on its logs: it takes fire once it has come open, and is a handful of ash after nine seconds; nobody can carry it, nor stand where it is",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"whether it burns (burns); burns so that one sees into the chimney, and grains of air go up out of the chair (to-air); or has burnt down, and there is but ash in it (burnt-down)",
			usual: "burns",
			of: ["burns", "to-air", "burnt-down"],
		},
		files: {
			burns: "burningchair",
			"to-air": "burningchair",
			"burnt-down": "burningchair",
		},
		plays: { burns, "to-air": toAir, "burnt-down": burntDown },
		looksBack: true,
		size: [1.62, 2.34, 0.66],
		pages: {
			burns: { from: 0, to: 1, wide: 1.5 },
			"burnt-down": { from: 0, to: 1, wide: 1.5 },
		},
		straight: 0.1,
	},
	treehole: {
		version: 2,
		label: "木の下の穴",
		means:
			"A large tree on a piece of ground that is cut through before those who watch, a tenth as large as they are, with somebody of wood beside it; nobody can carry it",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"whether the ground under it stays (no-hole), or goes down once it has come open till there is a hole as heavy as the tree by the fourth second, and the one of wood hops into it (hole-opens)",
			usual: "hole-opens",
			of: ["no-hole", "hole-opens"],
		},
		files: { "no-hole": "treehole", "hole-opens": "treehole" },
		plays: { "no-hole": noHole, "hole-opens": holeOpens },
		size: [1.58, 2.3, 0.97],
		// (What there is to be read is the hole; and so on: the hearth, the lid, the glass.)
		pages: { any: { from: 0, to: 0.8, wide: 1.5 } },
		straight: 0.7,
	},
	greatscales: {
		version: 2,
		label: "大きなはかり",
		means:
			"A balance as high as a room, irons on its left and what is weighed on its right; nobody can carry it, nor stand where it is",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"what is weighed once it has come open: a tub of earth, which comes to rest level (soil); a willow that was dug out, which one small weight does not lift, till five irons have come and it is level at eight seconds (dug-tree); or the tub again, a little too light, till an egg is laid beside it and it is level at five seconds (egg)",
			usual: "soil",
			of: ["soil", "dug-tree", "egg"],
		},
		files: {
			soil: "greatscales",
			"dug-tree": "greatscales",
			egg: "greatscales",
		},
		plays: { soil: balances, "dug-tree": lifts, egg: wants },
		size: [4.5, 2.93, 0.92],
		straight: 0.3,
		pages: { egg: { from: 0.34, to: 1.0, wide: 1.1 } },
	},
} as const satisfies Record<string, Model>;
