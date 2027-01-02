/** What is seen when of the things of the tale of the letters that nobody could read (scripts/stage-props/signs.py and rosetta.py): signs that light as they are read, and a sheet that is taken off a stone. Numbers alone, by the second (./playing.ts). */
import type { Key, Played, Plays } from "./playing";

const gone: Played = { keys: [{ at: 0, seen: false }] };
const there: Played = { keys: [{ at: 0 }] };
/** All at once at that second, and from then on. */
const from = (at: number): Played => ({
	keys: [
		{ at: 0, seen: false },
		{ at, seen: true, way: "jump" },
	],
});
/** Parts of one name and a number each. */
const row = (name: string, many: number, each: (i: number) => Played): Plays =>
	Object.fromEntries(
		Array.from({ length: many }, (_, i) => [`${name}-${i}`, each(i)]),
	);

// --- two names in their rings ---
/** What both have in the same colour; of the T each has a picture of its own. */
const pairs = (p: Played, o: Played, l: Played, t: Played): Plays => ({
	"pair-p": p,
	"pair-o": o,
	"pair-l": l,
	"pair-t": t,
});
/** What is read of the first name, and what is left of the second, by their signs. */
const said = (pt: Played, mi: Played, o: Played, l: Played, s: Played) => ({
	"said-pt": pt,
	"said-mi": mi,
	"said-o": o,
	"said-l": l,
	"said-s": s,
});
const more = (ke: Played, a: Played, r: Played) => ({
	"more-ke": ke,
	"more-a": a,
	"more-r": r,
});
/** Metres to the side of each picture of the second name: from its first to its last. */
const PICTURES = [
	-0.842, -0.634, -0.459, -0.315, -0.152, 0.007, 0.209, 0.425, 0.625,
	// (The two small ones at its end, which are pointed at together.)
	0.816,
];
/** The seconds at which they are named, one after the other. */
const NAMED = [0.4, 1.5, 2.4, 3.4, 4.6, 5.6, 6.5, 7.3, 8.4, 9.7];
export const blank: Plays = {
	...said(gone, gone, gone, gone, gone),
	...pairs(gone, gone, gone, gone),
	...more(gone, gone, gone),
	// The ring of the second name, and the numbers of its pictures over it.
	second: gone,
	count: gone,
	points: gone,
};
/** The second name alone, before the first is told of: one after the other of its pictures is pointed at. */
export const pictures: Plays = {
	...blank,
	first: gone,
	second: there,
	points: {
		keys: [
			{ at: 0, seen: false },
			...PICTURES.map((x, i): Key => ({
				at: NAMED[i]!,
				to: [x, 0, 0],
				seen: true,
				way: "jump",
			})),
			{ at: NAMED.at(-1)! + 1.4, seen: false, way: "jump" },
		],
	},
};
/** Of the first name P, T, M and I; the rope, the lion and the last sign are still to be read. */
export const fourRead: Plays = {
	...blank,
	...said(from(1.1), from(7.4), gone, gone, gone),
};
/** The second name has come. */
const two: Plays = { ...blank, second: there, count: there };
/** (Neither its letters nor its numbers: they would give away what is asked of whoever watches next, which of its pictures is the fifth.) */
export const firstName: Plays = {
	...two,
	count: gone,
	...said(there, there, from(2.2), from(4.9), from(7.1)),
};
const known: Plays = {
	...two,
	...said(there, there, there, there, there),
};
/** A slip of paper falls off what it is over, and is gone. */
const falls = (at: number): Played => ({
	keys: [
		{ at: 0 },
		{ at },
		{ at: at + 0.45, to: [0, -0.34, 0.05], way: "in" },
		{ at: at + 0.46, seen: false, way: "jump" },
	],
});
/** Over the pictures of the second name lie slips. */
export const covered: Plays = {
	"pair-p": gone,
	"pair-o": gone,
	"pair-l": gone,
};
/** The fifth is uncovered, and is what the first of the other name is; then the fourth, the second, and all that are left. */
export const uncovered: Plays = {
	"slip-5": falls(0.3),
	"pair-p": from(0.8),
	"slip-4": falls(11.1),
	"pair-o": from(11.6),
	"slip-2": falls(16.9),
	"pair-l": from(17.4),
	"slip-rest": falls(22.1),
};
/** As it is told: the first sign and the leaf, the bird that is there twice, the hand with the loaf of the other name, and the mouth long after them, as its sound is named. */
export const filled: Plays = {
	...known,
	...pairs(there, there, there, from(16.6)),
	...more(from(1.8), from(10.9), from(39.3)),
};
/** Both names, for whoever looks up what they have read already. */
export const bothRead: Plays = {
	...known,
	...pairs(there, there, there, there),
	...more(there, there, there),
};

// --- the ring of an older king ---
export const unread: Plays = {
	ends: gone,
	sun: gone,
	middle: gone,
	whole: gone,
};
export const ends: Plays = { ...unread, ends: from(4.1) };
export const reads: Plays = {
	ends: there,
	sun: from(0.5),
	middle: from(1.7),
	whole: from(9.6),
};
/** All of it, as it is talked over for the better part of a minute: its end, and long after that what comes before. */
export const talkedOver: Plays = {
	ends: from(4.1),
	sun: from(44.4),
	middle: from(45.7),
	whole: from(54.5),
};
export const inOneGo: Plays = {
	sun: from(0.6),
	middle: from(1.5),
	ends: from(2.4),
	whole: from(3.6),
};

// --- the obelisk, the wall and the card ---
export const unlitRings: Plays = {
	...row("ring", 2, () => gone),
	marks: gone,
};
export const ringsLight: Plays = {
	...row("ring", 2, (i) => from(0.6 + i * 1.2)),
	// The two small signs at the end of the second, when they are told of.
	marks: from(9),
};
/** All of the wall that stays as it is: it is turned to whoever looks at it with the rest. */
const wall: Plays = {
	still: there,
	...row("king", 2, () => there),
	...Object.fromEntries(
		[0, 1, 2].flatMap((k) => [0, 1].map((i) => [`row-${k}-${i}`, there])),
	),
	...row("name", 9, () => there),
};
export const darkWall: Plays = { ...wall, ...row("lit", 9, () => gone) };
/** The wall of any other temple: the rings of this king are not on it. */
export const otherWall: Plays = { ...darkWall, ...row("name", 9, () => gone) };
/** From the middle outwards, slowly at first. */
export const wallLights: Plays = {
	...wall,
	...row("lit", 9, (i) => from([2.6, 1.6, 3, 2, 0.5, 2.3, 3.3, 3.6, 3.9][i]!)),
};
export const unsaid: Plays = row("said", 6, () => gone);
/** Two and two, as they are said: each two of them are one sound. */
export const saysName: Plays = row("said", 6, (i) =>
	from([0.9, 1.1, 1.6, 1.8, 2.2, 2.4][i]!),
);

// --- what whoever watches reads along by ---
export const quiet: Plays = {
	known: gone,
	asks: gone,
	rest: gone,
	whole: gone,
};
/** The six sounds that are known, with a question at the three others; and then those, and the ring lights. */
export const alexander: Plays = {
	known: from(3.6),
	asks: {
		keys: [
			{ at: 0, seen: false },
			{ at: 3.6, seen: true, way: "jump" },
			{ at: 8.4, seen: false, way: "jump" },
		],
	},
	rest: from(8.4),
	whole: from(8.7),
};
export const untold: Plays = { pictures: gone, greek: gone, today: gone };
/** The two signs, then what stands at the same place in Greek, and that in the writing of today. */
export const birthday: Plays = {
	pictures: from(1.6),
	greek: from(3.9),
	today: from(5.3),
};

/** A small flame is never still. */
export const burns: Plays = {
	fire: {
		about: [0, 0.114, 0],
		keys: [{ at: 0 }],
		breathes: { every: 0.79, by: 0.06 },
	},
};

// --- the door with the rusty lock ---
/** The left edge of the door, and the hole that the key is in. */
const HINGE = [-0.46, 0, 0] as const;
const HOLE = [0.255, 1.03, 0.1] as const;
export const shut: Plays = {
	key: { about: [...HOLE], with: "leaf", keys: [{ at: 0 }] },
	leaf: { about: [...HINGE], keys: [{ at: 0 }] },
};
/** The key sticks, and then turns; and with it the door goes open. */
export const unlocks: Plays = {
	key: {
		about: [...HOLE],
		with: "leaf",
		keys: [
			{ at: 0, turn: 0 },
			{ at: 0.5, turn: 0 },
			{ at: 0.8, turn: 14, way: "out" },
			{ at: 1.2, turn: 11 },
			{ at: 1.9, turn: 90, way: "out" },
		],
	},
	leaf: {
		about: [...HINGE],
		keys: [
			{ at: 0, spin: 0 },
			{ at: 2.2, spin: 0 },
			{ at: 3.9, spin: 62, way: "out" },
		],
	},
};

// --- the stone, and the sheet on it ---
/** Where its three pieces hang: the left edge of each, and how far before the stone they lie. */
const HANGS = [-0.4005, -0.1385, 0.1215];
const sheet = (each: (i: number) => readonly Key[]): Plays =>
	Object.fromEntries(
		HANGS.flatMap((x, i): [string, Played][] => [
			[
				`sheet-${i}`,
				{
					about: [x, 0.62, 0.006],
					...(i && { with: `sheet-${i - 1}` }),
					keys: each(i),
				},
			],
			[`print-${i}`, { with: `sheet-${i}`, keys: [{ at: 0 }] }],
		]),
	);
const noSheet: Plays = sheet(() => [{ at: 0, seen: false }]);
export const bare: Plays = { ...noSheet, lit: gone };
export const covers: Plays = { ...sheet(() => [{ at: 0 }]), lit: gone };
/** From the right to the left: its far edge comes first, and all of it is turned over in the end. */
export const peeled: Plays = {
	...sheet(
		(i) =>
			[
				[
					{ at: 0, spin: 0 },
					{ at: 1.6, spin: 0 },
					{ at: 3.6, spin: 158, way: "out" as const },
				],
				[
					{ at: 0, spin: 0 },
					{ at: 0.9, spin: 0 },
					{ at: 2, spin: 42, way: "out" as const },
					{ at: 3.6, spin: 6, way: "out" as const },
				],
				[
					{ at: 0, spin: 0 },
					{ at: 0.3, spin: 0 },
					{ at: 1.4, spin: 48, way: "out" as const },
					{ at: 3.6, spin: 5, way: "out" as const },
				],
			][i]!,
	),
	lit: gone,
};
export const namesLight: Plays = { ...noSheet, lit: from(0.6) };
