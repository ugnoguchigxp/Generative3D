/**
 * What is turned, drawn and struck by hand in the tale of the wire that goes round, and the three experiments with the
 * lines that nobody sees laid over them. Shapes and places in scripts/stage-props/faraday.py; how those things move that
 * are not of this file: ./faraday-moving.ts.
 */
import type { V } from "../../algorithms/vector";
import {
	CLIP,
	grows,
	joined,
	leans,
	LONG,
	overAgain,
	waves,
} from "./faraday-moving";
import { each, from, moves } from "./karakuri";
import type { Model } from "./plans";
import type { Key, Played } from "./playing";

// --- the plate between the poles ---
/** All of it is so far before its mark: whoever turns the handle has it as near to them as an arm is long. */
const BACK = -0.36;
const AXLE: V = [-0.4, 1.14, BACK];
/** From `from` to `stops` a hand turns it, once in so many seconds (`round`); it is as fast as that from `full` on, and still at `still`. */
export const SPIN = {
	from: 1.3,
	full: 2.3,
	round: 1.5,
	stops: 15.6,
	still: 16.4,
	leans: 31,
} as const;
/** How far it has gone: faster and faster, on and on, and slower. */
const spun = (() => {
	const fast = 360 / SPIN.round;
	const first = ((SPIN.full - SPIN.from) * fast) / 2;
	const on = first + (SPIN.stops - SPIN.full) * fast;
	return { first, on, last: on + ((SPIN.still - SPIN.stops) * fast) / 2 };
})();

// --- the same with its lines ---
export const ASIDE = 36;
const HUB: V = [-0.42, 0.98, 0];
/** It is still at first, then goes round once in so many seconds; one place of it begins at the top. */
export const TURNS = { from: 1.2, fast: 2.6, round: 2.8 } as const;
/** Degrees from the top at which that place is on each of the lines, that go through the plate one under the other at its right edge. */
const EDGE = 0.47;
export const MET = [2, 1, 0, -1, -2].map(
	(k) => (Math.atan2(EDGE, 0.13 * k) * 180) / Math.PI,
);
/** Degrees that it has gone while it was still getting faster. */
const SET_OFF = ((TURNS.fast - TURNS.from) * 180) / TURNS.round;
/** Seconds at which it has gone so far. */
export const goneAt = (degrees: number) =>
	degrees < SET_OFF
		? TURNS.from + (TURNS.fast - TURNS.from) * Math.sqrt(degrees / SET_OFF)
		: TURNS.fast + ((degrees - SET_OFF) * TURNS.round) / 360;
const ROUNDS = Array.from({ length: 24 }, (_, i) => 360 * i);
/** Seen from one second to another, each time round. */
const eachRound = (first: number, last: number, after = 0): Played => ({
	keys: [
		{ at: 0, seen: false },
		...ROUNDS.flatMap((far): Key[] => [
			{ at: goneAt(far + first), seen: true },
			{ at: goneAt(far + last) + after, seen: false },
		]),
	],
});

// --- the tube with its lines ---
/** Metres that the magnet is over its place at first; when it goes in and comes out, slowly, and for how long. */
export const LOWERS = { high: 0.76, in: 1, out: 7.7, long: 5.2 } as const;
/** How high it still is as each of the outer three of its lines meets the wire. */
export const MEETS = [0.112, 0.209, 0.274] as const;
export const metIn = (high: number) =>
	LOWERS.in + LOWERS.long * (1 - high / LOWERS.high);
export const metOut = (high: number) =>
	LOWERS.out + (LOWERS.long * high) / LOWERS.high;
const lowered: Played = {
	keys: [
		{ at: 0, to: [0, LOWERS.high, 0] },
		{ at: LOWERS.in },
		{ at: LOWERS.in + LOWERS.long, to: [0, 0, 0] },
		{ at: LOWERS.out },
		{ at: LOWERS.out + LOWERS.long, to: [0, LOWERS.high, 0] },
	],
};

// --- the ring with its lines ---
/** Its left wire is joined and taken off: the lines swell from there, and shrink again. */
export const WIDENS = { comes: 3.2, goes: 9.7, long: 3.1, again: 14 } as const;
const LEFT: V = [-0.52, 0.86, 0];
const LEAST = 0.02;
/** How wide each of them is in the end, from the middle of the ring; where the inner side of the wire on the right is. */
export const LOOPS = [0.47, 0.52, 0.57] as const;
const INNER = 0.41;
/** Seconds after which each has come to that wire: as they swell, and as they shrink. */
export const reachedAt = (wide: number) => {
	const size = (INNER + 0.52) / (wide + 0.52);
	const part = (WIDENS.long * (size - LEAST)) / (1 - LEAST);
	return [WIDENS.comes + part, WIDENS.goes + WIDENS.long - part] as const;
};
const FIRST = reachedAt(LOOPS[2]);

// --- on his table ---
const TOP = 0.0146;
/** Where the red end of the magnet is on the leaf. (All of it is turned to whoever sits behind it: `looksBack`.) */
const POLE: V = [0.165, TOP + 0.001, 0.012];
/** Where the arrow begins that is drawn at each of four places round that, and where it ends. */
const arrowAt = (k: number) => {
	const a = Math.PI / 2 - (2 * Math.PI * (k + 0.5)) / 4;
	const [x, up] = [0.042 * Math.cos(a), 0.042 * Math.sin(a)];
	const [u, v] = [0.023 * Math.sin(a), -0.023 * Math.cos(a)];
	const on = (right: number, far: number): V => [
		POLE[0] + right,
		POLE[1],
		POLE[2] - far,
	];
	return [on(x - u, up - v), on(x + u, up + v)] as const;
};
const [TIP] = arrowAt(0);
/** Where the fingers have the pen, that leans to them. */
const GRIP: V = [0.1911, 0.0473, -0.0225];
const less = ([a, b, c]: V, [x, y, z]: V): V => [a - x, b - y, c - z];
const over = ([x, y, z]: V, by: number): V => [x, y + by, z];
/** When the pen begins with each of the arrows, and how long it takes for one. */
export const DRAWN = { from: 1.9, each: 1.1, long: 0.65 } as const;
const beginsAt = (k: number) => DRAWN.from + DRAWN.each * k;
const RESTS = { to: less([0.262, 0.004, 0.0], TIP), tip: 64 } as const;

// --- where he was born ---
/** The hammer comes down on the iron so often; somebody has hold of it from the first second on. */
export const STRIKES = { from: 1.9, every: 1.5 } as const;
const strikes = Array.from(
	{ length: 40 },
	(_, i) => STRIKES.from + STRIKES.every * i,
);
/** All of it is so far before its mark: as near to them as an arm is long. */
const NEAR = -0.42;
const HELD: V = [-0.385, 0.845, 0.095 + NEAR];

export const faradaySeen = {
	spundisc: {
		...moves,
		version: 2,
		scale: 0.39,
		label: "大きな磁石のあいだで回す、銅の円い板",
		means: `A table with a box full of bar magnets, the two ends of which are before and behind the edge of a plate of copper with a handle, joined to a box with a needle: whoever stands at its left end turns the plate (\`handle\`) from ${SPIN.from} to ${SPIN.stops} seconds, and the needle leans over and stays so for as long as that goes on; nobody can carry it`,
		plays: {
			"": {
				plate: {
					about: AXLE,
					keys: [
						{ at: 0, turn: 0 },
						{ at: SPIN.from, turn: 0 },
						{ at: SPIN.full, turn: spun.first, way: "in" },
						{ at: SPIN.stops, turn: spun.on },
						{ at: SPIN.still, turn: spun.last, way: "out" },
					],
				},
				pointer: {
					about: [0.5, 0.8544, 0.534 + BACK],
					keys: [
						{ at: 0, turn: 0 },
						{ at: SPIN.from, turn: 0 },
						{ at: SPIN.full, turn: SPIN.leans, way: "in" },
						{ at: SPIN.full + 0.8, turn: SPIN.leans - 1 },
						{ at: SPIN.stops, turn: SPIN.leans },
						{ at: SPIN.still + 0.2, turn: 0, way: "soft" },
					],
				},
			},
		},
		handled: {
			"": [
				{
					from: SPIN.from,
					to: SPIN.still,
					at: [-0.46, 1.22, 0.215 + BACK],
					part: "plate",
				},
			],
		},
		ahead: 0.16 + BACK,
		straight: 0.45,
		size: [1.65, 1.39, 0.92],
	},
	platelines: {
		...moves,
		version: 2,
		scale: 0.18,
		label: "円い板と、横切られる力の線",
		means: `The plate of \`spundisc\`, large and seen from aside, before a dark board: the ends of the magnet are farther from it, and five lines go from the one through its edge to the other. From ${TURNS.from} seconds on it turns; each time that the one orange place of it goes over a line, that and the place light up, and the needle leans over for as long as it turns; to be looked at from straight before it; nobody can carry it`,
		plays: {
			"": {
				hub: { about: HUB, keys: [{ at: 0, spin: ASIDE }] },
				plate: {
					about: HUB,
					with: "hub",
					keys: [
						{ at: 0, turn: 0 },
						{ at: TURNS.from, turn: 0 },
						{ at: TURNS.fast, turn: SET_OFF, way: "in" },
						{
							at: TURNS.fast + TURNS.round * 24,
							turn: SET_OFF + 360 * 24,
						},
					],
				},
				spot: { about: HUB, with: "plate", keys: [{ at: 0 }] },
				"spot-lit": {
					about: HUB,
					with: "plate",
					...eachRound(MET[0]! - 5, MET[4]! + 5),
				},
				...each("lit", MET.length, (k) =>
					eachRound(MET[k]! - 5, MET[k]! + 5, 0.22),
				),
				pointer: {
					about: [1.16, 0.356, 0.414],
					keys: [
						{ at: 0, turn: 0 },
						{ at: goneAt(MET[0]!), turn: 0 },
						{ at: goneAt(MET[1]!), turn: SPIN.leans, way: "in" },
						{ at: goneAt(MET[1]!) + LONG },
					],
					sways: { every: 0.9, by: 0.7 },
				},
			},
		},
		straight: 0.2,
		size: [3.4, 1.92, 1.97],
	},
	tubelines: {
		...moves,
		version: 2,
		scale: 0.18,
		label: "つつと、磁石がつれて来る力の線",
		means: `The tube, the magnet and the needle of \`coilneedle\` before a dark board, with the lines of the magnet: that goes down into the tube from ${LOWERS.in} seconds on and up again from ${LOWERS.out} on, slowly, and its lines with it; as they go over the one orange turn of the wire they and that light up, and the needle leans to the one side and then to the other; to be looked at from straight before it; nobody can carry it`,
		plays: {
			"": {
				bar: lowered,
				lines: { with: "bar", keys: [{ at: 0 }] },
				...Object.fromEntries(
					MEETS.map((high, k) => [
						`lit-${k + 2}`,
						{
							with: "bar",
							keys: [
								{ at: 0, seen: false },
								...[metIn(high), metOut(high)].flatMap((at): Key[] => [
									{ at, seen: true },
									{ at: at + 0.3, seen: false },
								]),
							],
						} satisfies Played,
					]),
				),
				"turn-lit": {
					keys: [
						{ at: 0, seen: false },
						{ at: metIn(MEETS[2]), seen: true },
						{ at: LOWERS.in + LOWERS.long + 0.2, seen: false },
						{ at: LOWERS.out + 0.1, seen: true },
						{ at: metOut(MEETS[2]) + 0.4, seen: false },
					],
				},
				pointer: leans(
					[0.98, 0.38, 0.054],
					[
						{
							from: metIn(MEETS[2]) - 0.1,
							till: LOWERS.in + LOWERS.long + 0.25,
							way: 1,
						},
						{ from: LOWERS.out, till: metOut(MEETS[2]) + 0.4, way: -1 },
					],
				),
			},
		},
		straight: 0.1,
		size: [3.2, 1.96, 1.11],
	},
	ringlines: {
		...moves,
		version: 2,
		scale: 0.18,
		label: "鉄の輪と、ふくらむ力の線",
		means: `The ring of \`ringcoils\` before a dark board: at ${WIDENS.comes} seconds its left wire is joined to the cell, lines swell out from there till they are as large as the ring, go over the one orange turn of the wire on its right, that lights up, and the needle leans over; at ${WIDENS.goes} it is taken off, they shrink, go over that once more, and the needle leans to the other side; and all of that again every ${WIDENS.again} seconds; to be looked at from straight before it; nobody can carry it`,
		plays: {
			"": {
				lead: overAgain(
					{
						about: CLIP,
						keys: [
							...joined(CLIP, 32, WIDENS.comes).keys,
							{ at: WIDENS.goes, turn: 0 },
							{ at: WIDENS.goes + 0.3, turn: 32, way: "out" },
						],
					},
					WIDENS.again,
				),
				live: overAgain(from(WIDENS.comes, WIDENS.goes), WIDENS.again),
				...each("loop", LOOPS.length, () =>
					overAgain(
						{
							about: LEFT,
							keys: [
								{ at: 0, size: LEAST, seen: false },
								{ at: WIDENS.comes, size: LEAST, seen: true },
								{ at: WIDENS.comes + WIDENS.long, size: 1 },
								{ at: WIDENS.goes, size: 1 },
								{ at: WIDENS.goes + WIDENS.long, size: LEAST },
								{ at: WIDENS.goes + WIDENS.long, seen: false },
							],
						},
						WIDENS.again,
					),
				),
				"turn-lit": overAgain(
					{
						keys: [
							{ at: 0, seen: false },
							{ at: FIRST[0], seen: true },
							{ at: WIDENS.comes + WIDENS.long + 0.5, seen: false },
							{ at: WIDENS.goes + 0.05, seen: true },
							{ at: FIRST[1] + 0.5, seen: false },
						],
					},
					WIDENS.again,
				),
				pointer: overAgain(
					leans(
						[1.35, 0.368, 0.054],
						[
							{
								from: FIRST[0] - 0.1,
								till: WIDENS.comes + WIDENS.long + 0.5,
								way: 1,
							},
							{ from: WIDENS.goes, till: FIRST[1] + 0.5, way: -1 },
						],
					),
					WIDENS.again,
				),
			},
		},
		straight: 0.1,
		size: [3.8, 1.76, 1.11],
	},
	radiowave: {
		...moves,
		version: 2,
		scale: 0.18,
		label: "電波の塔と、スマートフォン",
		means:
			"A mast from the top of which waves go out from 0.4 seconds on, one after the other, and a telephone as high as that, on which there is something to read at 2.2; nobody can carry it",
		plays: {
			"": {
				...each("wave", 5, (k) => waves(0.4, k)),
				screen: from(2.2),
			},
		},
		straight: 0.35,
		size: [3.6, 2.13, 0.91],
	},
	sketchbook: {
		...moves,
		label: "見た物をかくノート",
		means: `A bar magnet that lies on a table with a wire upright at its red end, and a notebook in which that magnet is drawn: whoever sits behind it takes a quill and draws four arrows round the red end, one after the other, from ${DRAWN.from} to ${beginsAt(3) + DRAWN.long} seconds (\`handle\`); nobody can carry it`,
		plays: {
			"": {
				table: { keys: [{ at: 0 }] },
				...each("mark", 4, (k) =>
					grows(arrowAt(k)[0], beginsAt(k), DRAWN.long),
				),
				pen: {
					about: TIP,
					keys: [
						{ at: 1.15, ...RESTS },
						{ at: 1.6, to: over([0, 0, 0], 0.03), tip: 0, way: "soft" },
						...[0, 1, 2, 3].flatMap((k): Key[] => {
							const [a, b] = arrowAt(k).map((it) => less(it, TIP)) as [V, V];
							const at = beginsAt(k);
							return [
								{ at, to: a, way: "soft" },
								{ at: at + DRAWN.long, to: b, way: "out" },
								{ at: at + DRAWN.long + 0.25, to: over(b, 0.018), way: "soft" },
							];
						}),
					],
				},
			},
		},
		handled: {
			"": [{ from: 1.1, to: LONG, at: GRIP, part: "pen" }],
		},
		looksBack: true,
		straight: 1.2,
		size: [0.535, 0.2, 0.25],
	},
	smithanvil: {
		...moves,
		label: "かじ屋の金床",
		means: `An anvil on a block of wood with a bar of hot iron on it, and a hammer: whoever stands at its left end has that (\`handle\`), and strikes from ${STRIKES.from} seconds on, every ${STRIKES.every} seconds; nobody can carry it`,
		plays: {
			"": {
				hammer: {
					about: HELD,
					keys: [
						{ at: 0, to: [0, 0, 0], turn: 0 },
						{ at: 1, to: [0, 0, 0], turn: 0 },
						...strikes.flatMap((at): Key[] => [
							{ at: at - 0.4, to: [-0.03, 0.2, 0.02], turn: -42, way: "soft" },
							{ at: at - 0.25 },
							{ at, to: [0, 0, 0], turn: 0, way: "in" },
							{ at: at + 0.12 },
						]),
					],
				},
				sparks: {
					keys: [
						{ at: 0, seen: false },
						...strikes.flatMap((at): Key[] => [
							{ at, seen: true },
							{ at: at + 0.14, seen: false },
						]),
					],
				},
			},
		},
		handled: { "": [{ from: 1, to: LONG, at: HELD, part: "hammer" }] },
		ahead: NEAR,
		size: [0.704, 0.94, 0.432],
	},
} as const satisfies Record<string, Model>;
