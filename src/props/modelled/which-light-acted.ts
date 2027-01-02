/**
 * What people act with in the tale of the lamps before a door, as large as it is. Shapes and places in
 * scripts/stage-props/whichlight_acted.py. As in the models of ./which-light.ts everybody looks at the wall: what goes
 * out there on the right is the light of the lamp on the left.
 */
import type { V } from "../../algorithms/vector";
import type { Model } from "./plans";
import type { Key, Played, Plays } from "./playing";
import {
	choices,
	from,
	hidden,
	moves,
	sampled,
	still,
	till,
} from "./which-light-parts";

const all = (name: string, of: (i: number) => Played): Plays =>
	Object.fromEntries([0, 1, 2].map((i) => [`${name}-${i}`, of(i)]));

// --- the wall in the dark room ---
const ASIDE = 0.4;
const LIGHTS = [-2.3, 0, 2.3] as const;
const LIGHT_AT = 1.92;
const at = (i: number): V => [ASIDE + LIGHTS[i]!, LIGHT_AT, -2.36];
/** When the wall is no longer bright all over, and when the door is as far shut as it is to be. */
const [NARROW, SHUT] = [0.7, 2] as const;
/** The light goes when the board has come before its lamp. */
export const HIDDEN = 0.5;
const threeRound = { wash: hidden, ...all("strip", () => hidden) };
const without = (gone: number): Plays => ({
	...threeRound,
	...all("dot", (i) => (i === gone ? till(HIDDEN) : still)),
});
const onTheWall = {
	"right-out": without(2),
	"middle-out": without(1),
	"left-out": without(0),
	close: {
		wash: till(NARROW),
		...all("dot", () => hidden),
		...all("strip", (i) => ({
			about: at(i),
			keys: [
				{ at: 0, seen: false },
				...sampled(NARROW, SHUT - NARROW, 12, (part) => ({
					size: [1 + 6.2 * (1 - part) ** 2, 1, 1] as V,
					seen: true,
				})),
			],
		})),
	},
	hole: {
		wash: hidden,
		...all("strip", (i) => ({
			about: at(i),
			keys: [
				{ at: 0 },
				{ at: 0.8 },
				{ at: 1.3, size: [1.6, 0.14, 1] },
				{ at: 1.32, seen: false },
			],
		})),
		...all("dot", (i) => ({
			about: at(i),
			keys: [
				{ at: 0, size: 0.7, seen: false },
				{ at: 1.3, seen: true },
				{ at: 1.6, size: 1 },
			],
		})),
	},
	goes: {
		...threeRound,
		...all("dot", (i) =>
			i === 1
				? {
						keys: [
							{ at: 0 },
							{ at: 0.4 },
							{ at: 3.6, to: [LIGHTS[2], 0, 0], way: "soft" },
						],
					}
				: hidden,
		),
	},
} satisfies Record<string, Plays>;

// --- before the door ---
const DOOR = { x: -0.48, z: -3.26, hinge: 1.092, open: 84 } as const;
const leaves = (much: number): Plays =>
	Object.fromEntries(
		([-1, 1] as const).map((sign) => [
			sign < 0 ? "leaf-left" : "leaf-right",
			{
				about: [DOOR.x + sign * DOOR.hinge, 0, DOOR.z] as V,
				keys: [{ at: 0, spin: sign * DOOR.open * much }],
			},
		]),
	);
/** A lamp burns so long after somebody has begun to light it. */
const LIT = 0.35;
const flickers = { every: 0.31, by: 0.07 } as const;
const burning = (about: V): Played => ({
	about,
	keys: [{ at: 0 }],
	breathes: flickers,
});
const LAMPS: readonly V[] = [
	[-4.42, 0.962, 0.95],
	[-1.097, 0.962, 0.877],
	[3.46, 0.962, 0.95],
];
/** Of a lamp on its stand, its stem and its foot keep the light from the ground. */
const stem = (x: number, z: number) =>
	({ from: [x, 0.14, z], to: [x, 0.88, z], round: 0.13 }) as const;
const noLamps = {
	...all("lamp", () => hidden),
	...all("flame", () => hidden),
};
const beforeTheDoor = {
	open: { ...leaves(1), ...noLamps, cover: hidden },
	shut: {
		...leaves(0),
		...all("lamp", () => still),
		...all("flame", (i) => burning(LAMPS[i]!)),
		cover: still,
	},
	bare: { ...leaves(0), ...noLamps, cover: still },
} satisfies Record<string, Plays>;

// --- what is written once more ---
/** Where the pen begins, the first line's right end; the lines are so far from each other and so long. */
const TIP: V = [0.2, 0.004, -0.014];
const [ROW, LONG] = [0.0235, 0.16] as const;
/** When the first line is begun, how long a line takes, and when the next begins. */
export const COPIED = { from: 1.9, long: 1.7, each: 2.1 } as const;
const begun = (row: number) => COPIED.from + COPIED.each * row;
/** The circle under them, from its top against the clock. */
const ROUND = {
	x: 0.12,
	z: 0.082,
	r: 0.03,
	from: begun(3),
	long: 2.8,
} as const;
export const COPIED_AT = ROUND.from + ROUND.long;
const less = ([a, b, c]: V, [x, y, z]: V): V => [a - x, b - y, c - z];
const over = ([x, y, z]: V, by: number): V => [x, y + by, z];
const onRound = (part: number): V => {
	const a = Math.PI / 2 + 2 * Math.PI * part;
	return less(
		[ROUND.x + ROUND.r * Math.cos(a), TIP[1], ROUND.z - ROUND.r * Math.sin(a)],
		TIP,
	);
};
const reed: Key[] = [
	{ at: 0, to: [0.03, 0.035, 0.03] },
	{ at: 1.4, to: [0.03, 0.035, 0.03] },
	...[0, 1, 2].flatMap((row): Key[] => {
		const [a, b]: [V, V] = [
			[0, 0, ROW * row],
			[-LONG, 0, ROW * row],
		];
		// (It leaves the paper at the end of a line, and goes back over it.)
		return [
			{ at: begun(row) - 0.12, to: over(a, 0.012), way: "soft" },
			{ at: begun(row), to: a },
			{ at: begun(row) + COPIED.long, to: b },
			{ at: begun(row) + COPIED.long + 0.1, to: over(b, 0.012) },
		];
	}),
	{ at: ROUND.from - 0.12, to: over(onRound(0), 0.012), way: "soft" },
	...sampled(ROUND.from, ROUND.long, 20, (part) => ({ to: onRound(part) })),
	{ at: COPIED_AT + 0.3, to: over(onRound(0), 0.02), way: "soft" },
];
/** Where the fingers have the pen, that leans to them. */
const GRIP: V = [0.1825, 0.0435, 0.011];

export const whichLightActed = {
	darkwall: {
		...moves,
		label: "暗い部屋の奥の壁",
		means:
			"The whole back wall of a dark room, 6.4 metres wide, with the lights of three lamps on it: for a room with no window that is 6.4 wide and 8 deep, at `behind-the-middle-beside`; whoever stands in the middle of the room looks at it",
		size: [6.36, 3.36, 0.024],
		straight: 0,
		...choices(
			"darkwall",
			"one of three round lights goes out, on the right, in the middle or on the left; or it is bright all over and becomes three bands as a door is closed (close), or those become three round lights (hole), or the only one goes to the right (goes)",
			onTheWall,
		),
	},
	nightdoor: {
		...moves,
		label: "二枚とびらの家",
		means:
			"The front of a house of earth with a door of two leaves, three metres behind its mark; for a bare square by night, at `centre-beside`: the lamps that stand before it are beyond `left`, `centre` and `right`",
		size: [9.4, 3.17, 7.197],
		straight: 0.5,
		bulks: [{ from: [-3.7, 1.3, -4.7], to: [2.8, 1.3, -4.7], round: 1.3 }],
		...choices(
			"nightdoor",
			"the door is open and there are no lamps, or it is shut but for a hole in a plank and three lamps burn before it, or it is shut and there are none",
			beforeTheDoor,
		),
	},
	lampstand: {
		...moves,
		can: ["open", "comeOpen"],
		label: "台に立てたランプ",
		means:
			"A clay lamp on a stand as high as an elbow: whoever stands behind it lights it with their hands (`open`), or it burns from when it comes open; nobody can carry it",
		size: [0.34, 1.134, 0.334],
		bulks: [stem(0, 0)],
		plays: {
			"": {
				flame: { ...from(LIT), about: [0, 0.962, 0.127], breathes: flickers },
			},
		},
		pushed: {
			hands: {
				left: { palm: [0.075, 0.91, -0.03], into: [-0.6, 0, 0.8] },
				right: { palm: [-0.04, 1.04, 0.02], into: [0.4, 0, 0.9] },
			},
		},
		raised: true,
	},
	handlamp: {
		version: 2,
		label: "手に持つランプ",
		means:
			"A clay lamp that burns, large enough for both hands, to be carried through the night",
		can: ["pickUp", "putDown"],
		size: [0.184, 0.246, 0.269],
		grip: { palm: [0.088, 0.045, 0], into: [-1, 0, 0] },
		plays: { "": { flame: burning([0, 0.074, 0.13]) } },
	},
	lampboard: {
		version: 1,
		label: "ランプをかくす板",
		means:
			"A wooden board on two feet, as high as a chest, that one can carry in both hands and put before a lamp",
		can: ["pickUp", "putDown"],
		size: [0.62, 1.28, 0.34],
		grip: { palm: [0.31, 0.82, 0], into: [-1, 0, 0] },
	},
	sighttube: {
		version: 1,
		label: "のぞく管",
		means:
			"A straight hollow reed, as long as a forearm, held in one hand before an eye to look through (`peep`)",
		can: ["pickUp", "putDown"],
		size: [0.031, 0.031, 0.34],
		held: { palm: [0, 0.03, 0.02], about: 0.03 },
		peeps: [0, 0.0155, -0.1],
	},
	copybook: {
		...moves,
		version: 2,
		label: "写している本と紙",
		means: `An open book, and beside it the sheet on which it is written once more, for a table: whoever sits behind it has the reed (\`handle\`) and writes three lines, from ${COPIED.from} seconds on, and then a circle, till ${COPIED_AT.toFixed(1)}; nobody can carry it`,
		size: [0.603, 0.164, 0.256],
		looksBack: true,
		straight: 1.2,
		plays: {
			"": {
				table: still,
				pen: { keys: reed },
				...all("row", (row) => ({
					about: [TIP[0], TIP[1], TIP[2] + ROW * row],
					keys: [
						{ at: begun(row), size: [0, 1, 1] as V },
						{ at: begun(row) + COPIED.long, size: 1 },
					],
				})),
				...Object.fromEntries(
					[0, 1, 2, 3].map((i) => [
						`arc-${i}`,
						from(ROUND.from + (ROUND.long * (i + 0.6)) / 4),
					]),
				),
			},
		},
		handled: {
			"": [{ from: 1.2, to: COPIED_AT + 0.4, at: GRIP, part: "pen" }],
		},
	},
	oldvolume: {
		version: 1,
		label: "うすい、古い本",
		means: "A thin old book bound in worn leather, held upright in both hands",
		can: ["pickUp", "putDown"],
		size: [0.173, 0.235, 0.024],
		grip: { palm: [0.083, 0.09, 0], into: [-1, 0, 0] },
	},
	thickvolume: {
		version: 1,
		label: "厚い、大きな本",
		means:
			"A thick large book bound in red-brown leather with lines of gold, held upright in both hands",
		can: ["pickUp", "putDown"],
		size: [0.219, 0.305, 0.066],
		grip: { palm: [0.108, 0.11, 0], into: [-1, 0, 0] },
	},
} satisfies Record<string, Model>;
