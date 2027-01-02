/**
 * The doll that shoots arrows, and the boards that move it. Shapes and places in scripts/stage-props/karakuri.py; what
 * was made after it is in ./hisashige.ts.
 */
import type { V } from "../../algorithms/vector";
import type { Model } from "./plans";
import type { Key, Played, Plays } from "./playing";

export const moves = { version: 1, can: ["comeOpen"] } as const;
/** One file that is played in more than one way. */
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
export const from = (at: number, till?: number): Played => ({
	keys: [
		{ at: 0, seen: false },
		{ at, seen: true },
		...(till === undefined ? [] : [{ at: till, seen: false }]),
	],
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
export const each = (
	name: string,
	many: number,
	of: (i: number) => Played,
): Plays =>
	Object.fromEntries(
		Array.from({ length: many }, (_, i) => [`${name}-${i}`, of(i)]),
	);
const degrees = (radians: number) => (radians * 180) / Math.PI;

// --- the archer ---
const FLOOR = 0.01;
const SHOULDER = [-1.215, 1.1 + FLOOR] as const;
const BONE = 0.34;
/** Where the string is while the bow is at rest, and how far the left hand pushes that away. */
const STRING = [-0.56, 1.12 + FLOOR] as const;
const PUSH = 0.2;
/** Metres that an arrow is before the middle of the doll. */
const BEFORE = 0.34;
const rack = (k: number) => [-1.5, 0.565 + 0.05 * k + FLOOR] as const;
const ARROW = 0.5;
type At = readonly [number, number];
/** How far with the clock the upper arm, and the lower one against it, are turned with the hand there; both point to the right in the file. */
export function reaching([x, y]: At) {
	const [dx, dy] = [x - SHOULDER[0], y - SHOULDER[1]];
	const bend = Math.acos(Math.min(1, Math.hypot(dx, dy) / (2 * BONE)));
	return {
		upper: -degrees(Math.atan2(dy, dx) - bend),
		fore: -degrees(2 * bend),
	};
}
/** Of one shot: the hand is at the arrow, has it at the string, the bow is pushed, and it flies. */
const SHOT = { takes: 0.9, brings: 2, pushes: 2.3, full: 3.1, flies: 3.5 };
const LAP: At = [-1.3, 0.82];
const hand = (k: number): { at: number; to: At }[] => [
	{ at: 0, to: LAP },
	{ at: SHOT.takes, to: rack(k) },
	{ at: SHOT.takes + 0.1, to: rack(k) },
	{ at: SHOT.brings, to: STRING },
	{ at: SHOT.flies, to: STRING },
	{ at: SHOT.flies + 0.9, to: LAP },
];
const arm = (k: number, part: "upper" | "fore"): Key[] => {
	const way = hand(k);
	return way.flatMap(({ at, to }, i): Key[] => {
		const next = way[i + 1];
		if (!next) return [{ at, turn: reaching(to)[part] }];
		return sampled(at, next.at - at, 12, (much) => ({
			turn: reaching([
				to[0] + (next.to[0] - to[0]) * much,
				to[1] + (next.to[1] - to[1]) * much,
			])[part],
		})).slice(0, -1);
	});
};
/** The head goes just so with each arrow, whatever becomes of that. Its face points to the right in the file. */
export const nod: readonly Key[] = [
	{ at: 0, spin: 66, turn: 3 },
	{ at: SHOT.takes, spin: 112, turn: 15 },
	{ at: SHOT.takes + 0.2 },
	{ at: SHOT.brings, spin: 46, turn: 0 },
	// (It goes near the arrow, and looks along it.)
	{ at: SHOT.full, spin: 40, turn: 10 },
	{ at: SHOT.flies },
	{ at: 4.2, spin: 58, turn: -19 },
	{ at: 5 },
	{ at: 5.8, spin: 72, turn: 20 },
];
const goal: V = [1.3 + 0.03 - ARROW, 1.08 + FLOOR, BEFORE];
const offset = (k: number, [x, y, z]: V): V => {
	const [ox, oy] = rack(k);
	return [x - ox, y - oy, z - BEFORE];
};
const shot = (k: number, ends: Key[]): Plays => ({
	head: { about: [-1, 1.26, 0.02], keys: nod },
	upper: { about: [SHOULDER[0], SHOULDER[1], 0.1], keys: arm(k, "upper") },
	fore: {
		with: "upper",
		about: [SHOULDER[0] + BONE, SHOULDER[1], 0.24],
		keys: arm(k, "fore"),
	},
	"arm-left": {
		keys: [
			{ at: SHOT.pushes, to: [0, 0, 0] },
			{ at: SHOT.full, to: [PUSH, 0, 0], way: "out" },
			{ at: SHOT.flies },
			{ at: SHOT.flies + 0.7, to: [0, 0, 0] },
		],
	},
	string: {
		with: "arm-left",
		about: [STRING[0], STRING[1], BEFORE],
		keys: [
			{ at: SHOT.pushes, size: [0.02, 1, 1] },
			{ at: SHOT.full, size: 1, way: "out" },
			{ at: SHOT.flies },
			{ at: SHOT.flies + 0.04, size: [0.02, 1, 1] },
		],
	},
	[`arrow-${k}`]: {
		about: [rack(k)[0] + ARROW, rack(k)[1], BEFORE],
		keys: [
			{ at: SHOT.takes + 0.1, to: [0, 0, 0] },
			{ at: SHOT.brings, to: offset(k, [...STRING, BEFORE]) },
			{ at: SHOT.flies },
			...ends,
		],
	},
});

// --- the boards ---
type Windows = readonly (readonly [number, number])[];
/** From where to where on their round each of the seven lifts, as a part of it. */
export const SEVEN: readonly Windows[] = [
	[
		[0.05, 0.2],
		[0.62, 0.9],
	],
	[[0.12, 0.55]],
	[[0.3, 0.6]],
	[[0.68, 0.95]],
	[[0.4, 0.66]],
	[[0.18, 0.3]],
	[[0.64, 0.72]],
];
export const ONE: Windows = [[0.3, 0.5]];
export const TWO: Windows = [
	[0.1, 0.27],
	[0.55, 0.72],
];
/** How far up what lies on it is, 0 to 1, with so much of the round past the top. */
export function lift(windows: Windows, round: number) {
	const part = round - Math.floor(round);
	return Math.max(
		0,
		...windows.map(([a, b]) => {
			const t = Math.max(
				0,
				Math.min((part - a) / 0.045, (b - part) / 0.045, 1),
			);
			return t * t * (3 - 2 * t);
		}),
	);
}
/** What is so by the round that the board is at. */
const byRound = (
	since: number,
	every: number,
	rounds: number,
	key: (round: number) => Omit<Key, "at">,
) =>
	sampled(since, every * rounds, Math.round(rounds * 64), (part) =>
		key(part * rounds),
	);

// (The board pushes one end of the rod up; the other draws the string down, and that the tail of the arm.)
const [LIFT, NEAR, FAR, TAIL] = [0.13, 0.56, 0.66, 0.32] as const;
const BAR = 1.006;
const rod = (much: number) => Math.atan((LIFT * much) / NEAR);
const drawn = (much: number) => FAR * Math.sin(rod(much));
const oneBoard = (
	which: "one" | "two",
	since: number,
	every: number,
	rounds: number,
): Plays => {
	const windows = which === "one" ? ONE : TWO;
	const go = (key: (much: number, round: number) => Omit<Key, "at">) =>
		byRound(since, every, rounds, (round) => key(lift(windows, round), round));
	return {
		[`cam-${which}`]: {
			about: [0.5, 0.62, 0],
			keys: go((_, round) => ({ turn: 360 * round })),
		},
		[`cam-${which === "one" ? "two" : "one"}`]: hidden,
		lever: {
			about: [-0.06, BAR, 0],
			keys: go((much) => ({ turn: -degrees(rod(much)) })),
		},
		string: { keys: go((much) => ({ to: [0, -drawn(much), 0] })) },
		arm: {
			about: [-0.4, 1.92, 0.2],
			keys: go((much) => ({ turn: -degrees(Math.asin(drawn(much) / TAIL)) })),
		},
	};
};

// --- the open box ---
const AXLE = [0.18, 0.5] as const;
const TURN = 9;
const running = (since: (part: string) => number): Plays => {
	const seen = (part: string, played: Played): Played => ({
		...played,
		keys: since(part)
			? played.keys.map((key) => ({ ...key, seen: key.at >= since(part) }))
			: played.keys,
	});
	const go = (key: (round: number) => Omit<Key, "at">) =>
		byRound(0, TURN, 3, key);
	const tilt = (i: number, round: number) =>
		Math.atan((0.085 * lift(SEVEN[i]!, round)) / 0.3);
	return {
		spring: seen("spring", {
			about: [-0.52, 0.5, 0],
			keys: go((round) => ({ turn: -360 * round })),
		}),
		wheel: seen("axle", {
			about: [-0.52, 0.5, 0],
			keys: go((round) => ({ turn: -360 * round })),
		}),
		pivot: from(since("levers")),
		axle: seen("axle", {
			about: [...AXLE, 0],
			keys: go((round) => ({ turn: 360 * round })),
		}),
		boards: seen("boards", {
			about: [...AXLE, 0],
			keys: go((round) => ({ turn: 360 * round })),
		}),
		...each("lever", 7, (i) =>
			seen("levers", {
				about: [AXLE[0] + 0.3, AXLE[1] + 0.25, 0],
				keys: go((round) => ({ turn: degrees(tilt(i, round)) })),
			}),
		),
		...each("string", 7, (i) =>
			seen("strings", {
				keys: go((round) => ({
					to: [0, -0.28 * Math.sin(tilt(i, round)), 0],
				})),
			}),
		),
		arm: {
			about: [0.54, 1.76, 0],
			keys: go((round) => ({
				turn:
					since("strings") > round * TURN
						? -34
						: -34 + 48 * lift(SEVEN[1]!, round),
			})),
		},
	};
};
const COMES: Readonly<Record<string, number>> = {
	axle: 4,
	boards: 9.3,
	levers: 11.8,
	strings: 14.6,
};

// --- the face ---
const faceOf = (i: number, keys: readonly Key[], aside = 0): Plays => ({
	[`head-${i}`]: {
		about: [i ? 0.82 : -0.82, 0.72, 0],
		keys: keys.map((key, k) => ({
			spin: 90,
			...key,
			...(k === 0 && { to: [aside, 0, 0] as V }),
		})),
	},
	[`bust-${i}`]: { keys: [{ at: 0, to: [aside, 0, 0] }] },
});
const alone = (keys: readonly Key[]): Plays => ({
	...faceOf(0, keys, 0.82),
	"head-1": hidden,
	"bust-1": hidden,
	"mark-0": hidden,
	"mark-1": hidden,
});
/** The face that one is asked about looks up for so many seconds; with either arrow it does the same. */
const ASKED = 9.1;
const both: readonly Key[] = [
	{ at: 0, turn: 0 },
	{ at: 1 },
	{ at: 1.9, turn: -20 },
	{ at: 3 },
	{ at: 4, turn: 17 },
];

// --- what one can make at home ---
const [OFF, ROUND] = [0.15, 0.4] as const;
/** How high the edge of the card is over the pencil, with that turned so far. */
export const edgeOver = (round: number) => {
	const a = 2 * Math.PI * round;
	return OFF * Math.cos(a) + Math.sqrt(ROUND ** 2 - (OFF * Math.sin(a)) ** 2);
};

const turned: Played = {
	about: [0, 0.6, 0],
	keys: byRound(0, 2.6, 10, (round) => ({ turn: 360 * round })),
};
const lifted: Played = {
	keys: byRound(0, 2.6, 10, (round) => ({
		to: [0, edgeOver(round) - OFF - ROUND, 0],
	})),
};
/** Where the card lies before the pencil goes through it, and when each piece is put where it belongs. */
const CARD: V = [-1.3, -0.2, 0.5];
const PUT = { pencil: 1.8, box: 6.8, bird: 12.6, foot: 16 } as const;
const into: readonly Key[] = [
	{ at: PUT.box },
	{ at: PUT.box + 1.1, to: [0, 0, 1] },
	{ at: PUT.box + 2, to: [0, 0, 0], way: "out" },
];

export const karakuri = {
	bowdoll: {
		...moves,
		label: "弓を引く人形と的",
		means:
			"A doll on a box takes an arrow, shoots at a round target, looks up and then down; one arrow hits, or the next one goes over it",
		size: [3.85, 1.93, 1.4],
		straight: 0.35,
		...choices("bowdoll", "the first arrow hits, or the second misses", {
			hit: shot(0, [
				{ at: SHOT.flies + 0.2, to: offset(0, goal) },
				{ at: SHOT.flies + 0.25, turn: -3 },
				{ at: SHOT.flies + 0.32, turn: 2 },
				{ at: SHOT.flies + 0.4, turn: 0 },
			]),
			miss: {
				...shot(1, [
					{ at: SHOT.flies + 0.24, to: offset(1, [1.37, 1.58, BEFORE]) },
					{ at: SHOT.flies + 0.3, turn: 0 },
					// It falls down before the curtain, and lies there.
					{ at: SHOT.flies + 0.6, turn: 40, way: "in" },
					{
						at: SHOT.flies + 0.95,
						to: offset(1, [1.12, 0.05, 0.62]),
						turn: 0,
						way: "in",
					},
				]),
				// (The first has been taken out of the target.)
				"arrow-0": hidden,
			},
		}),
	},
	springbox: {
		...moves,
		label: "人形の箱の中",
		means:
			"The box under the doll without its front: a spring, an axle with seven boards, a rod on each and strings that go up into the doll",
		size: [2.4, 2.36, 1.2],
		straight: 0.5,
		...choices(
			"springbox",
			"the front comes off, or there is the spring alone, and then the axle, the boards, the rods and the strings one after the other",
			{
				opens: {
					...running(() => 0),
					front: {
						keys: [
							{ at: 0 },
							{ at: 0.3 },
							{ at: 1.3, to: [-2.3, 0, 0.12], way: "in" },
							{ at: 1.32, seen: false },
						],
					},
				},
				shows: { ...running((part) => COMES[part] ?? 0), front: hidden },
			},
		),
	},
	onecam: {
		...moves,
		label: "でこぼこの板と人形のうで",
		means:
			"A round board with one bump, or with two, lifts a rod; that draws a string, and the arm of a doll goes up",
		size: [2.4, 2.53, 0.88],
		straight: 0.1,
		...choices(
			"onecam",
			"the board with one bump goes round and round, or that with two waits and goes round once",
			{ one: oneBoard("one", 0, 4, 3), two: oneBoard("two", 2, 7, 1) },
		),
	},
	sevencams: {
		...moves,
		label: "形のちがう七枚の板",
		means:
			"Seven boards of different shapes in a row go round together, each with a rod on it; a doll above has their colours",
		size: [3.62, 2.36, 0.46],
		straight: 0.1,
		plays: {
			"": Object.assign(
				{},
				...SEVEN.map((windows, i): Plays => ({
					[`cam-${i}`]: {
						about: [-1.5 + 0.5 * i, 0.36, 0],
						keys: byRound(0, 6, 4, (round) => ({ turn: 360 * round })),
					},
					[`rod-${i}`]: {
						keys: byRound(0, 6, 4, (round) => ({
							to: [0, 0.07 * lift(windows, round), 0],
						})),
					},
				})),
			) as Plays,
		},
	},
	dollface: {
		...moves,
		label: "人形の顔",
		means:
			"The face of the doll, carved and painted, looks up and down; or two of it do the same, one beside a target that is hit and one beside a target that is not",
		size: [3.68, 2.05, 0.94],
		straight: 0.05,
		...choices(
			"dollface",
			"one looks up and then down, or looks up until one has been asked about it and only then down; two do the same at once; or one that looks down looks up",
			{
				asks: alone([
					{ at: 0, turn: 0 },
					{ at: 0.6 },
					{ at: 1.6, turn: -20 },
					{ at: ASKED },
					{ at: ASKED + 1.4, turn: 25 },
				]),
				nods: alone([
					{ at: 0, turn: 0 },
					{ at: 0.6 },
					{ at: 1.6, turn: -20 },
					{ at: 3 },
					{ at: 4.4, turn: 25 },
				]),
				same: { ...faceOf(0, both), ...faceOf(1, both) },
				lifts: alone([
					{ at: 0, turn: 25 },
					{ at: 0.4 },
					{ at: 1.8, turn: -20 },
				]),
			},
		),
	},
	lockdrawer: {
		...moves,
		label: "開かないすずり箱",
		means:
			"A box for brushes; its drawer cannot be pulled out, or its knob is turned and it opens",
		size: [1.6, 0.82, 1.17],
		straight: 0.5,
		...choices("lockdrawer", "it is pulled in vain, or the knob is turned", {
			stuck: {
				drawer: {
					keys: [
						{ at: 0.3 },
						...[0.3, 0.9, 1.5].flatMap((at): Key[] => [
							{ at: at + 0.08, to: [0.006, 0, 0.022] },
							{ at: at + 0.16, to: [-0.006, 0, 0] },
							{ at: at + 0.24, to: [0.004, 0, 0.022] },
							{ at: at + 0.34, to: [0, 0, 0] },
						]),
					],
				},
				knob: { with: "drawer", keys: [{ at: 0 }] },
			},
			opens: {
				drawer: {
					keys: [
						{ at: 0 },
						{ at: 1.4 },
						{ at: 2.8, to: [0, 0, 0.58], way: "out" },
					],
				},
				knob: {
					with: "drawer",
					about: [0, 0.265, 0.5],
					keys: [
						{ at: 0.2, turn: 0 },
						{ at: 1, turn: 90 },
					],
				},
			},
		}),
	},
	papercam: {
		...moves,
		label: "紙のからくり",
		means:
			"A round card on a pencil that goes through it beside its middle; a paper bird on a stick goes up and down on its edge; or how that is put together",
		size: [1.65, 2.12, 1.2],
		straight: 0.3,
		...choices(
			"papercam",
			"the pencil is turned, or its pieces go together one after the other",
			{
				turns: {
					wheel: turned,
					pencil: turned,
					bird: lifted,
					foot: lifted,
				},
				builds: {
					pencil: {
						keys: [
							{ at: 0, to: [CARD[0], CARD[1], CARD[2] + 0.95] },
							{ at: PUT.pencil },
							{ at: PUT.pencil + 1.2, to: CARD, way: "out" },
							...into,
						],
					},
					wheel: { keys: [{ at: 0, to: CARD }, ...into] },
					bird: {
						keys: [
							{ at: 0, to: [1.35, -0.95, 0.3] },
							{ at: PUT.bird },
							{ at: PUT.bird + 0.8, to: [0.5, 0.95, 0.3] },
							{ at: PUT.bird + 1.3, to: [0, 0.95, 0] },
							{ at: PUT.bird + 2.1, to: [0, 0, 0], way: "out" },
						],
					},
					foot: {
						keys: [
							{ at: 0, to: [1.35, -0.95, 0.75] },
							{ at: PUT.foot },
							{ at: PUT.foot + 0.7, to: [0, 0, 0.9] },
							{ at: PUT.foot + 1.4, to: [0, 0, 0], way: "out" },
						],
					},
				},
			},
		),
	},
} as const satisfies Record<string, Model>;
