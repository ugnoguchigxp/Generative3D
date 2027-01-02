/**
 * Lamps before a door, and what comes through a hole in it. Shapes and places in scripts/stage-props/whichlight.py.
 * Everybody looks the same way, at the wall: the lamps are nearest, then the door, then the wall. So what is on the left
 * there has its light on the right, and what is up has it below.
 */
import type { V } from "../../algorithms/vector";
import type { Model } from "./plans";
import type { Key, Played, Plays } from "./playing";
import { whichLightActed } from "./which-light-acted";
import {
	choices,
	from,
	grows,
	hidden,
	moves,
	sampled,
	still,
	till,
} from "./which-light-parts";

const degrees = (radians: number) => (radians * 180) / Math.PI;

// --- the eye and the pot ---
const PUPIL: V = [-1.13, 0.8, 0.03];
/** Metres that the pot is farther away than in its file, when it is far. */
const FAR = 1.35;
/** The line to the rim or to the foot of the pot. */
const line = (high: boolean, away: number) => {
	const [x, y] = [away - PUPIL[0], high ? 0.3 : -0.3];
	return { x, y, long: Math.hypot(x, y), turn: -degrees(Math.atan2(y, x)) };
};
type Line = ReturnType<typeof line>;
const ends = ["high", "low"] as const;
const both = (
	ray: (at: (away: number) => Line) => Played,
	head: (at: (away: number) => Line) => Played,
): Plays =>
	Object.fromEntries(
		ends.flatMap((end) => {
			const at = (away: number) => line(end === "high", away);
			return [
				[`ray-${end}`, { ...ray(at), about: PUPIL }],
				[`head-${end}`, { ...head(at), about: PUPIL }],
			];
		}),
	);
const whole = ({ long, turn }: Line) => ({
	to: [0, 0, 0] as V,
	size: [long, 1, 1] as V,
	turn,
});
/** So much of it, from the eye on or from the pot on. */
const partly = (it: Line, much: number, fromPot: boolean) => ({
	to: (fromPot ? [(1 - much) * it.x, (1 - much) * it.y, 0] : [0, 0, 0]) as V,
	size: [it.long * much, 1, 1] as V,
	turn: it.turn,
});
const halfway = ({ x, y, turn }: Line, backwards = 0) => ({
	to: [x * 0.52, y * 0.52, 0] as V,
	turn: turn + backwards,
});
const away: Played = { keys: [{ at: 0, to: [FAR, 0, 0] }] };

const looking = {
	out: {
		pot: still,
		...both(
			(at) => ({
				keys: [
					{ at: 0, ...partly(at(0), 0, false) },
					{ at: 1.2, ...whole(at(0)) },
				],
			}),
			(at) => ({
				keys: [
					{ at: 0, ...halfway(at(0)), seen: false },
					{ at: 0.65, seen: true },
				],
			}),
		),
	},
	far: {
		pot: {
			keys: [{ at: 0 }, { at: 1.8, to: [FAR, 0, 0] }],
		},
		...both(
			(at) => ({
				keys: sampled(0, 1.8, 12, (part) => whole(at(part * FAR))),
			}),
			(at) => ({
				keys: sampled(0, 1.8, 12, (part) => halfway(at(part * FAR))),
			}),
		),
	},
	in: {
		pot: away,
		...both(
			(at) => ({
				keys: [
					{ at: 0, ...partly(at(FAR), 0, true) },
					{ at: 1.4, ...whole(at(FAR)) },
				],
			}),
			(at) => ({
				keys: [
					{ at: 0, ...halfway(at(FAR), 180), seen: false },
					{ at: 0.7, seen: true },
				],
			}),
		),
	},
	which: {
		pot: away,
		...both(
			(at) => ({ keys: [{ at: 0, ...whole(at(FAR)) }] }),
			(at) => ({
				keys: [0, 180, 0, 180].map((backwards, i) => ({
					at: i * 0.8,
					...halfway(at(FAR), backwards),
					way: "jump" as const,
				})),
			}),
		),
	},
	gone: {
		pot: away,
		...both(
			(at) => ({
				keys: [
					{ at: 0, ...whole(at(FAR)) },
					{ at: 0.3 },
					{ at: 0.9, ...partly(at(FAR), 0, false) },
					{ at: 1.5, ...partly(at(FAR), 0, true), way: "jump" },
					{ at: 2.7, ...whole(at(FAR)) },
				],
			}),
			(at) => ({
				keys: [
					{ at: 0, ...halfway(at(FAR)) },
					{ at: 0.6, seen: false },
					{ at: 2.1, ...halfway(at(FAR), 180), seen: true, way: "jump" },
				],
			}),
		),
	},
	turned: {
		pot: away,
		...both(
			(at) => ({ keys: [{ at: 0, ...whole(at(FAR)) }] }),
			(at) => ({
				keys: [
					{ at: 0, ...halfway(at(FAR)) },
					{ at: 0.4 },
					{ at: 1.2, ...halfway(at(FAR), 180), way: "out" },
				],
			}),
		),
	},
} satisfies Record<string, Plays>;

// --- the lamps, the door and the wall ---
/** From the left, as those see them who look at the wall. */
const LAMPS = [-0.8, 0, 0.8] as const;
const [AWAY, HOLE, SPOT, FLAME] = [0.95, 0.55, 0.75, 0.35] as const;
const each = (name: string, of: (x: number, i: number) => Played): Plays =>
	Object.fromEntries(LAMPS.map((x, i) => [`${name}-${i}`, of(x, i)]));
const lit = (x: number): V => [-x, SPOT, -AWAY];
const OPEN = 84;
/** How many times as wide as through the gap a light is while each leaf is open by so many degrees. */
const wide = (open: number) =>
	Math.min(
		12.5,
		(0.42 - 0.397 * Math.cos((open * Math.PI) / 180)) / (0.42 - 0.397),
	);
const leaf = (sign: 1 | -1, keys: (open: number) => Key[]): Played => ({
	about: [sign * 0.42, 0, 0],
	keys: keys(sign * OPEN),
});
const ajar = {
	"leaf-left": leaf(-1, (spin) => [{ at: 0, spin }]),
	"leaf-right": leaf(1, (spin) => [{ at: 0, spin }]),
};
const nothingYet = {
	cover: hidden,
	screen: hidden,
	...each("dot", () => hidden),
};
/** The wall is bright all over till the light of each lamp is narrow enough to be told from the others. */
const NARROW = 0.5;
/** Which is lit first: the one in the middle, that on the left, that on the right. */
const LIT = [1.1, 0.2, 2.0] as const;
/** The board stands on the line from the lamp to the hole, and comes there from where it is in nobody's way. */
const BOARD = { from: [-0.55, 0.3, 0.55], half: 0.22, long: 0.8 } as const;
/** The lamp burns on; its light goes when the edge of the board comes to the line. */
const screened = (which: 0 | 1 | 2): Plays => {
	const [stands, aside] = [LAMPS[which] * 0.76, BOARD.from[which]];
	return {
		cover: still,
		screen: {
			keys: [
				{ at: 0, to: [stands + aside, 0, 0] },
				{ at: BOARD.long, to: [stands, 0, 0] },
			],
		},
		wash: hidden,
		...each("strip", () => hidden),
		...each("flame", () => still),
		...each("dot", (_, i) =>
			i === which
				? till(BOARD.long * (1 - BOARD.half / Math.abs(aside)))
				: still,
		),
	};
};
/** Aside, as somebody walks. */
const goes = (x: number): Played => ({
	keys: [{ at: 0 }, { at: 0.6 }, { at: 3, to: [x, 0, 0] }],
});
const atTheDoor = {
	light: {
		...ajar,
		...nothingYet,
		...each("flame", (_, i) => from(LIT[i]!)),
		...each("strip", () => hidden),
		wash: from(Math.min(...LIT)),
	},
	close: {
		...nothingYet,
		"leaf-left": leaf(-1, (spin) => [
			{ at: 0, spin },
			{ at: 1.6, spin: 0 },
		]),
		"leaf-right": leaf(1, (spin) => [
			{ at: 0, spin },
			{ at: 1.6, spin: 0 },
		]),
		wash: till(NARROW),
		...each("strip", (x) => ({
			about: lit(x),
			keys: [
				{ at: 0, seen: false },
				...sampled(NARROW, 1.6 - NARROW, 12, (part) => ({
					size: [wide(OPEN * (1 - NARROW / 1.6) * (1 - part)), 1, 1] as V,
					seen: true,
				})),
			],
		})),
	},
	hole: {
		screen: hidden,
		wash: hidden,
		cover: {
			keys: [
				{ at: 0, to: [0.72, 0, 0] },
				{ at: 0.9, to: [0, 0, 0], way: "out" },
			],
		},
		...each("strip", (x) => ({
			about: lit(x),
			keys: [
				{ at: 0 },
				{ at: 0.8 },
				{ at: 1.3, size: [1.6, 0.2, 1] },
				{ at: 1.32, seen: false },
			],
		})),
		...each("dot", (x) => ({
			about: lit(x),
			keys: [
				{ at: 0, size: 0.7, seen: false },
				{ at: 1.3, seen: true },
				{ at: 1.6, size: 1 },
			],
		})),
	},
	right: screened(2),
	middle: screened(1),
	left: screened(0),
	carried: {
		// Only the lamp in the middle is left; it is carried to the left, and its light goes to the right.
		screen: hidden,
		wash: hidden,
		cover: still,
		...each("strip", () => hidden),
		...each("lamp", (_, i) => (i === 1 ? goes(LAMPS[0]) : hidden)),
		...each("flame", (_, i) => (i === 1 ? goes(LAMPS[0]) : hidden)),
		...each("dot", (_, i) => (i === 1 ? goes(LAMPS[2]) : hidden)),
	},
} satisfies Record<string, Plays>;

const noRod = {
	stick: hidden,
	...each("path", () => hidden),
	...each("tint", () => hidden),
	...each("bead", () => hidden),
};
const SIDE = Math.atan2(LAMPS[2], AWAY);
const throughTheHole = {
	aim: {
		...noRod,
		stick: {
			// (From the light on the right to the hole, and after a while on to the lamp.)
			about: [0.8, SPOT, -0.92],
			keys: [
				{ at: 0, size: 0.02 },
				{ at: 0.9, size: 0.49, way: "out" },
				{ at: 1.6 },
				{ at: 2.6, size: 1 },
			],
		},
	},
	sweep: {
		...noRod,
		stick: {
			about: [0, HOLE, 0],
			keys: [
				...sampled(0, 2.4, 16, (part) => {
					const at = SIDE * (1 - 2 * part);
					// (It is drawn out as far as the wall is away.)
					const long = Math.cos(SIDE) / Math.cos(at);
					return {
						spin: -degrees(SIDE - at),
						size: [long, 1, long] as V,
					};
				}),
				{ at: 3.2, seen: false },
			],
		},
		...each("path", (_, i) => from(0.1 + i * 1.15)),
	},
	pass: {
		...noRod,
		...each("dot", () => till(0.3)),
		...each("tint", () => from(0.3)),
		...each("bead", (x) => ({
			keys: [
				{ at: 0, seen: false },
				...[0, 1, 2].flatMap((again): Key[] => [
					{
						at: 0.8 + again * 1.8,
						to: [0, 0, 0],
						seen: true,
						way: "jump",
					},
					{
						at: 0.8 + again * 1.8 + 1.79,
						to: [-2 * x, SPOT - FLAME, -2 * AWAY + 0.03],
					},
				]),
			],
		})),
	},
} satisfies Record<string, Plays>;

// --- the reed goes from right to left, and then round ---
const ROW = 0.058;
const TOP = 0.3225;
const reed: Key[] = [
	...[0, 1, 2].flatMap((row): Key[] => [
		{ at: row, to: [0, 0, row * ROW] },
		{ at: row + 0.8, to: [-0.36, 0, row * ROW] },
		{ at: row + 0.9, to: [-0.18, 0.04, (row + 0.5) * ROW] },
	]),
	...sampled(3.2, 2.4, 16, (part) => {
		const at = Math.PI / 2 + 2 * Math.PI * part;
		return {
			to: [
				0.44 + 0.075 * Math.cos(at) - 0.62,
				0,
				-(-0.185 + 0.075 * Math.sin(at) - 0.038),
			] as V,
		};
	}),
	{ at: 5.9, to: [0.06, 0.05, 0.2] },
];

export const whichLight = {
	...whichLightActed,
	threelights: {
		...moves,
		label: "暗い壁の三つの光",
		means:
			"A dark wall with three round lights on it, one of which goes out; or with one that goes aside",
		size: [3.2, 1.8, 0.02],
		straight: 0,
		...choices(
			"threelights",
			"the light on the right goes out, or the only one goes to the right",
			{
				"right-out": {
					"light-2": {
						keys: [{ at: 0 }, { at: 0.1, seen: false }, { at: 2, seen: true }],
					},
				},
				goes: {
					"light-0": hidden,
					"light-1": goes(LAMPS[2]),
					"light-2": hidden,
				},
			},
		),
	},
	eyelines: {
		...moves,
		label: "目とつぼの間の線",
		means:
			"An eye from beside, a pot, and two straight lines between them with a head on each",
		size: [3.42, 1.154, 0.63],
		straight: 0.2,
		...choices(
			"eyelines",
			"lines go out to the pot, the pot goes farther away, lines come in, both ways in turn, those that go out are given up, or only their heads turn round",
			looking,
		),
	},
	copydesk: {
		...moves,
		label: "本を写す机",
		means:
			"A low table with an open book and a sheet; a reed writes the lines and the circle once more",
		size: [1.9, 0.63, 0.92],
		straight: 1.5,
		plays: {
			"": {
				pen: { keys: reed },
				...Object.fromEntries(
					[0, 1, 2].map((row) => [
						`row-${row}`,
						{
							about: [0.62, TOP, -0.038 + row * ROW] as V,
							keys: [
								{ at: row, size: [0, 1, 1] as V },
								{ at: row + 0.8, size: 1 },
							],
						},
					]),
				),
				...Object.fromEntries(
					[0, 1, 2, 3].map((arc) => [`arc-${arc}`, from(3.8 + arc * 0.6)]),
				),
			},
		},
	},
	windowleft: {
		...moves,
		label: "明るい窓と、残る形",
		means:
			"A bright window in a dark wall, and its shape that stays for a while on the dark beside it",
		size: [3.5, 1.8, 0.04],
		straight: 0,
		plays: {
			"": {
				"trace-0": from(0.3, 2.4),
				"trace-1": from(2.4, 4.6),
				"trace-2": from(4.6, 7),
			},
		},
	},
	threecolours: {
		...moves,
		label: "目に集まる三つの色",
		means:
			"A red cloth, a blue pot and green leaves; the light of all three goes into the pupil of one eye",
		size: [3.42, 1.62, 0.67],
		straight: 0.2,
		plays: {
			"": {
				"ray-red": grows([1.03, 1.38, 0.05], 0, 1.3),
				"ray-blue": grows([1.14, 0.8, 0.05], 0, 1.3),
				"ray-green": grows([1.03, 0.3, 0.05], 0, 1.3),
			},
		},
	},
	mixeddish: {
		...moves,
		label: "まざる絵の具",
		means: "Red, blue and green paint on a dish run together and turn brown",
		size: [0.95, 0.11, 0.95],
		straight: 2.2,
		plays: {
			"": {
				...Object.fromEntries(
					["red", "blue", "green"].map((name, i): [string, Played] => {
						const at = Math.PI / 2 + (2 * Math.PI * i) / 3;
						const [x, z] = [0.2 * Math.cos(at), -0.2 * Math.sin(at)];
						return [
							name,
							{
								about: [x, 0.046, z],
								keys: [
									{ at: 0 },
									{ at: 1.2, to: [-x * 0.8, 0, -z * 0.8], size: 1.1 },
									{ at: 1.8, to: [-x, 0, -z], size: 0.5 },
									{ at: 1.82, seen: false },
								],
							},
						];
					}),
				),
				mud: grows([0, 0.05, 0], 0.7, 1.4),
			},
		},
	},
	doorlamps: {
		...moves,
		label: "戸の前の三つのあかり",
		means:
			"Three lamps before a two-leaved door in a room cut off above it; their lights on the wall across from them",
		size: [3.5, 1.352, 2.44],
		straight: 2.2,
		...choices(
			"doorlamps",
			"the lamps are lit, the door is shut but for a gap, the gap is covered but for a hole, a board is put between the door and the lamp on the right, in the middle or on the left, or the only lamp is carried to the left",
			atTheDoor,
		),
	},
	crossrod: {
		...moves,
		label: "穴を通るまっすぐな棒",
		means:
			"Three lamps, a board with a hole and the wall; a rod from a lamp through the hole to its light",
		size: [3.5, 1.352, 2.44],
		straight: 2.2,
		...choices(
			"crossrod",
			"a rod drawn out from the light on the right to its lamp, the rod turned about the hole with a line left at each lamp, or a coloured glass before each lamp and lights going along all three lines at once",
			throughTheHole,
		),
	},
	sevenbooks: {
		...moves,
		label: "七巻の本とかご",
		means:
			"Seven volumes with one to seven dots on their backs, and a thin old book that goes into the basket; or dust that comes to lie on the seven; or the cloth that they came in falls down",
		size: [2.33, 0.88, 0.5],
		straight: 0.4,
		...choices(
			"sevenbooks",
			"the thin book is thrown away, dust falls, or the cloth is taken off the old books",
			{
				discard: {
					wrap: hidden,
					cord: hidden,
					faded: hidden,
					dust: hidden,
					thin: {
						about: [0.43, 0.565, 0],
						keys: [
							{ at: 0 },
							{ at: 0.6, to: [0.12, 0, 0] },
							{ at: 1, to: [0.38, 0.02, 0], turn: 24 },
							{ at: 1.35, to: [0.5, -0.16, 0], turn: 14, way: "in" },
							{ at: 1.5, to: [0.5, -0.27, 0], turn: 9 },
							{ at: 1.62, to: [0.5, -0.24, 0], turn: 5 },
							{ at: 1.74, to: [0.5, -0.27, 0], turn: 9 },
						],
					},
				},
				dust: {
					wrap: hidden,
					cord: hidden,
					fresh: till(1.6),
					faded: from(1.6),
					thin: hidden,
					basket: hidden,
					dust: {
						about: [0, 0.815, 0],
						keys: [
							{ at: 0, size: [1, 0, 1] },
							{ at: 3, size: 1 },
						],
					},
				},
				unwrap: {
					fresh: hidden,
					dust: hidden,
					thin: hidden,
					basket: hidden,
					faded: from(0.8),
					cord: till(0.7),
					wrap: {
						about: [-0.5, 0.355, 0],
						keys: [
							{ at: 0 },
							{ at: 0.8 },
							{ at: 1.5, size: [1.08, 0.09, 1.15], way: "in" },
						],
					},
				},
			},
		),
	},
	skyroom: {
		...moves,
		label: "雲と鳥を映す部屋の模型",
		means:
			"A cloud, a bird that flies and a tree before a wall with a hole, and the white board behind it that has all of them the other way round",
		size: [3.5, 1.1, 2.44],
		straight: 2.2,
		plays: {
			"": {
				bird: {
					keys: [
						{ at: 0, to: [-0.35, 0, 0] },
						{ at: 3.4, to: [0.55, 0, 0] },
					],
				},
				image: {
					keys: [
						{ at: 0, to: [0.35, 0, 0] },
						{ at: 3.4, to: [-0.55, 0, 0] },
					],
				},
			},
		},
	},
	skysection: {
		...moves,
		label: "横から見た、穴のある部屋",
		means:
			"The room cut through from beside: a rod goes from the cloud through the hole down to its image, and the light of the tree up to its own",
		size: [3.4, 1.68, 0.8],
		straight: 0.15,
		plays: {
			"": {
				stick: grows([-1.32, 1.44, 0.09], 0, 1.6),
				line: grows([-1.32, 0.5, 0.09], 2.6, 1.3),
			},
		},
	},
	eyeback: {
		...moves,
		label: "うしろから見た目の奥",
		means:
			"An eye set in a shutter, seen from behind; thin paper lies over its open back, and a tree comes to be on that, on its head",
		size: [2.25, 1.7, 0.93],
		straight: 0,
		plays: { "": { picture: from(0.8) } },
	},
	roomplan: {
		...moves,
		label: "上から見た部屋の図",
		means:
			"The room from above: whoever watches looks at the wall, with the door and its hole and three lamps behind their back",
		size: [2.9, 1.9, 0.04],
		straight: 0,
		plays: {
			"": {
				soles: from(0.2),
				...each("lamp", (_, i) => from(1 + i * 0.35)),
			},
		},
	},
	skyboard: {
		...moves,
		label: "暗い部屋の白い板",
		means:
			"A white board in the dark: single lights, more of them, and then a landscape on its head",
		size: [3.2, 1.8, 0.04],
		straight: 0,
		plays: {
			"": {
				few: till(4.4),
				some: from(1.4, 4.4),
				many: from(2.8, 4.4),
				scene: from(4.4),
				cloud: from(4.4),
				bird: from(4.4),
			},
		},
	},
	eyehalf: {
		...moves,
		label: "半分に切った目と木",
		means:
			"An eye cut in two and a tree before it, with the lines from its top and its foot",
		size: [3.41, 1.451, 0.84],
		straight: 0.12,
		...choices(
			"eyehalf",
			"the lines bend in the eye before they cross, or they cross where they come in and the tree lies on its head at the back",
			{
				bends: {
					kept: from(0.6),
					upright: from(1.4),
					before: hidden,
					crossed: hidden,
					fallen: hidden,
				},
				kepler: {
					toward: hidden,
					kept: hidden,
					upright: hidden,
					crossed: grows([0.502, 0.86, 0.16], 0.6, 1),
					fallen: from(2.6),
				},
			},
		),
	},
	pinholebox: {
		...moves,
		version: 2,
		label: "小さな穴の箱",
		means:
			"A box with a hole behind and thin paper in front; the house and the tree beyond it are on the paper, on their heads",
		size: [2.4, 1.137, 2.12],
		straight: 0.9,
		// (The paper is the front of a box that has a house and a tree far behind it.)
		pages: { any: { from: 0.12, to: 0.78, wide: 0.9, ahead: 0.525 } },
		...choices(
			"pinholebox",
			"the picture comes, or two of its sides are gone and a rod shows why",
			{
				shows: { picture: from(0.6), stick: hidden },
				rod: {
					lid: till(0.4),
					stick: grows([-0.42, 1.12, -1.2], 0.9, 1.6),
				},
			},
		),
	},
} as const satisfies Record<string, Model>;
