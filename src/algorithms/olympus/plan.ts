/** Where everything lies: the middle of the square is the origin, its floor is 0, the palace stands to the north (-z). */
import {
	bySquares,
	FLIGHT,
	type Floor,
	heightOn,
	levelOf,
	offOf,
	outsideOf,
	type Point,
	REST,
	runOf,
	stairUp,
	type Tract,
	turnTo,
	wayOf,
} from "./tracts";
import type { OlympusValues } from "./values";

export const houseNames = [
	"zeus",
	"hera",
	"poseidon",
	"artemis",
	"apollo",
	"demeter",
	"aphrodite",
	"dionysus",
	"ares",
	"athena",
	"hephaestus",
	"hermes",
] as const;
export type HouseName = (typeof houseNames)[number];
export type House = {
	name: HouseName;
	/** The middle of its hall, and what it looks towards. */
	at: Point;
	to: Point;
	/** Flights over the square, or under it. */
	level: number;
	/** Its ground: to either side of its middle, behind it and before it. */
	ground: readonly [half: number, back: number, front: number];
};
/** Each on a rock of its own, but for the palace. */
export const houses: readonly House[] = [
	{ name: "zeus", at: [0, -92], to: [0, 0], level: 2, ground: [26, 45, 48.24] },
	{
		name: "hera",
		at: [-64, -66],
		to: [-20, 0],
		level: 1,
		ground: [13, 16, 24],
	},
	{
		name: "poseidon",
		at: [64, -66],
		to: [20, 0],
		level: 1,
		ground: [13.5, 18, 24],
	},
	{
		name: "artemis",
		at: [-104, -22],
		to: [-30, 0],
		level: -1,
		ground: [13, 13, 17],
	},
	{
		name: "apollo",
		at: [104, -22],
		to: [30, 0],
		level: -1,
		ground: [13, 15, 19],
	},
	{
		name: "demeter",
		at: [-70, 24],
		to: [-34, 40],
		level: -2,
		ground: [12, 13, 15],
	},
	{
		name: "aphrodite",
		at: [70, 24],
		to: [34, 40],
		level: -2,
		ground: [12, 11, 17],
	},
	{
		name: "dionysus",
		at: [-114, 42],
		to: [-40, 70],
		level: -3,
		ground: [12, 10, 16],
	},
	{
		name: "ares",
		at: [116, 40],
		to: [40, 70],
		level: -3,
		ground: [12, 14, 16],
	},
	{
		name: "athena",
		at: [-58, 80],
		to: [0, 80],
		level: -4,
		ground: [11, 10, 13],
	},
	{
		name: "hephaestus",
		at: [92, 92],
		to: [30, 90],
		level: -5,
		ground: [13, 14, 17],
	},
	{
		name: "hermes",
		at: [6, 128],
		to: [32, 128],
		level: -8,
		ground: [8.5, 6, 10],
	},
];
export const houseOf = (name: HouseName) =>
	houses.find((it) => it.name === name)!;
/** A place on a house's ground, aside to the right as one leaves its hall, and before it. */
export function onGround(
	name: HouseName,
	aside: number,
	before: number,
): Point {
	const { at, to } = houseOf(name);
	return outsideOf(
		{ x: at[0], z: at[1], turn: turnTo([to[0] - at[0], to[1] - at[1]]) },
		aside,
		before,
	);
}

/** The square, and the terrace under it. */
export const SQUARE = { half: 38, deep: 26 } as const;
export const TERRACE = { half: 34, from: 63, to: 91, level: -4 } as const;
/** The lower stair begins at the terrace's edge, turned so far from the axis; from its head down to the gate. */
export const BEND = (40 * Math.PI) / 180;
export const HEAD: Point = [12, 91];
const LANDING = { back: 6, on: 3 } as const;
/** From the gate one goes down so many metres more on level ground on either side of it. */
export const GATE = { half: 11, deep: 7.5 } as const;
/** The rest of the lower stair from which one goes over to Hermes: the fourth from above. */
const BRANCH = { rest: 2, long: 4.4 } as const;
/** Metres along the lower stair's line, from HEAD. */
export const lower = {
	head: LANDING.on,
	foot: LANDING.on + runOf(6) + BRANCH.long - REST,
} as const;
export const gateAt = lower.foot + GATE.deep;
/** A place on the lower stair's line, so many metres from HEAD; `aside` to the right as one goes up. */
export const onLower = (along: number, aside = 0): Point =>
	outsideOf({ x: HEAD[0], z: HEAD[1], turn: BEND }, aside, along);

export type Plan = {
	tracts: readonly Tract[];
	/** The floors of the houses, by name. */
	grounds: ReadonlyMap<HouseName, Floor>;
	/** How high one stands there, if there is a floor. */
	floorAt(x: number, z: number): number | undefined;
	/** The nearest floor that lies there, and how far off its edge the place is. */
	nearest(x: number, z: number): { tract: Tract; off: number };
	/** Where the gate stands, and what it looks towards. */
	gate: { at: Point; y: number; turn: number };
};

export function planOf({ stair }: Pick<OlympusValues, "stair">): Plan {
	const half = stair / 2;
	const floor = (
		name: string,
		what: Floor["what"],
		at: Point,
		turn: number,
		half_: number,
		from: number,
		to: number,
		level: number,
		wall: number,
	): Floor => ({
		kind: "floor",
		what,
		name,
		x: at[0],
		z: at[1],
		turn,
		half: half_,
		from,
		to,
		y: levelOf(level),
		wall,
	});
	const grounds = new Map(
		houses.map(({ name, at, to, level, ground: [wide, back, front] }) => [
			name,
			floor(
				name,
				"court",
				at,
				turnTo([to[0] - at[0], to[1] - at[1]]),
				wide,
				-back,
				front,
				level,
				name === "zeus" ? FLIGHT * 2 : 2.6,
			),
		]),
	);
	const at = onGround;
	/** Where one goes over to Hermes. */
	const branch = lower.head + 4 * runOf(1) + 3 * REST + BRANCH.long / 2;
	const tracts: Tract[] = [
		floor(
			"square",
			"square",
			[0, 0],
			0,
			SQUARE.half,
			-SQUARE.deep,
			SQUARE.deep,
			0,
			5,
		),
		floor(
			"terrace",
			"terrace",
			[0, 0],
			0,
			TERRACE.half,
			TERRACE.from,
			TERRACE.to,
			TERRACE.level,
			4.4,
		),
		floor(
			"landing",
			"landing",
			HEAD,
			BEND,
			half + 1.2,
			-LANDING.back,
			LANDING.on,
			TERRACE.level,
			3,
		),
		floor(
			"gate",
			"landing",
			HEAD,
			BEND,
			GATE.half,
			lower.foot,
			lower.foot + 2 * GATE.deep,
			-10,
			3,
		),
		// (From the clouds one comes up a flight more, on a way of which only the beginning is seen.)
		floor(
			"clouds",
			"way",
			HEAD,
			BEND,
			half,
			lower.foot + 2 * GATE.deep + runOf(1),
			lower.foot + 2 * GATE.deep + runOf(1) + 26,
			-11,
			1,
		),
		...grounds.values(),
		stairUp("palace stair", [0, -SQUARE.deep], Math.PI, 0, 2, half + 3, {
			wall: 1,
		}),
		stairUp(
			"upper stair",
			[0, TERRACE.from],
			Math.PI,
			levelOf(TERRACE.level),
			4,
			half,
			{ wall: 1.4 },
		),
		stairUp(
			"lower stair",
			onLower(lower.foot),
			BEND + Math.PI,
			levelOf(-10),
			6,
			half,
			{
				wall: 1.4,
				rests: { [BRANCH.rest]: BRANCH.long },
			},
		),
		stairUp(
			"cloud stair",
			onLower(lower.foot + 2 * GATE.deep + runOf(1)),
			BEND + Math.PI,
			levelOf(-11),
			1,
			half,
			{ wall: 1 },
		),
		// To the west, up to the palace.
		...wayOf(
			"to athena",
			[-TERRACE.half, 80],
			at("athena", 0, 13),
			levelOf(-4),
			[{ over: 6.2 }],
		),
		...wayOf(
			"to dionysus",
			at("athena", 6, -10),
			at("dionysus", 0, 16),
			levelOf(-4),
			[{ up: 1 }, { over: 12 }],
		),
		...wayOf(
			"to demeter",
			at("dionysus", 12, 8),
			at("demeter", 3, -13),
			levelOf(-3),
			[{ over: 9 }, { up: 1 }],
		),
		...wayOf(
			"to artemis",
			at("demeter", 12, 7),
			at("artemis", 4, 17),
			levelOf(-2),
			[{ up: 1 }, { over: 13 }],
		),
		...wayOf("to hera", at("artemis", 13, 0), at("hera", -13, 6), levelOf(-1), [
			{ over: 10 },
			{ up: 2 },
		]),
		...wayOf("hera to palace", at("hera", 13, 8), [-26, -51], levelOf(1), [
			{ over: 5 },
			{ up: 1 },
		]),
		// To the east.
		...wayOf(
			"to hephaestus",
			[TERRACE.half, 81],
			at("hephaestus", -4, 17),
			levelOf(-4),
			[{ over: 13 }, { up: -1 }],
		),
		...wayOf(
			"to ares",
			at("hephaestus", -13, 0),
			at("ares", 12, -2),
			levelOf(-5),
			[{ over: 8 }, { up: 2 }],
		),
		...wayOf(
			"to aphrodite",
			at("ares", -12, 6),
			at("aphrodite", -3, -11),
			levelOf(-3),
			[{ over: 10 }, { up: 1 }],
		),
		...wayOf(
			"to apollo",
			at("aphrodite", -12, 7),
			at("apollo", -4, 19),
			levelOf(-2),
			[{ up: 1 }, { over: 13 }],
		),
		...wayOf(
			"to poseidon",
			at("apollo", -13, 0),
			at("poseidon", 13.5, 6),
			levelOf(-1),
			[{ over: 10 }, { up: 2 }],
		),
		...wayOf(
			"poseidon to palace",
			at("poseidon", -13.5, 8),
			[26, -51],
			levelOf(1),
			[{ over: 5 }, { up: 1 }],
		),
		// From the great stair over to the travellers' house.
		...wayOf(
			"to hermes",
			onLower(branch, -half),
			at("hermes", 0, 10),
			levelOf(-8),
			[{ over: 9 }],
		),
	];
	const near = bySquares(tracts, (tract) => {
		const middle = (tract.from + tract.to) / 2;
		return [
			...outsideOf(tract, 0, middle),
			Math.hypot(tract.half, tract.to - middle),
		];
	});
	return {
		tracts,
		grounds,
		floorAt(x, z) {
			let most: number | undefined;
			for (const tract of near(x, z)) {
				if (offOf(tract, x, z) > 0) continue;
				const own = heightOn(tract, x, z);
				if (most === undefined || own > most) most = own;
			}
			return most;
		},
		nearest(x, z) {
			let best = { tract: tracts[0]!, off: Infinity };
			for (const tract of tracts) {
				const off = offOf(tract, x, z);
				if (off < best.off) best = { tract, off };
			}
			return best;
		},
		gate: { at: onLower(gateAt), y: levelOf(-10), turn: BEND },
	};
}
