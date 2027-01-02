/**
 * Where all that has a number on it is on a machine for sums, in metres: whoever makes the machine, prints on its keys or
 * turns its numbers (film/counting) reads the same places. +y up, +z towards whoever sits before it.
 */
import { add, scale, sub, unit, type V } from "../../algorithms/vector";

/** A flat place: its middle, which way it looks, which way is up on it, and how wide and high it is. */
export type Place = {
	name: string;
	at: V;
	out: V;
	up: V;
	wide: number;
	high: number;
};

/**
 * One of the 1950s with a motor and wheels, as large as one of eight columns that was measured: 34.5 cm wide, 41 deep and
 * 22.6 high. Its keys go up from 1 to 9 in every column, and nought is where none is down: a row of windows over them
 * tells what is set. Behind them stands the carriage with two more rows, what has been counted and what is left.
 */
const [WIDE, DEEP, HIGH] = [0.345, 0.41, 0.226];
export const COLUMNS = 8;
const EACH = 0.0186;
/** The deck that the keys stand on, from its near edge to its far one, as [z, y]. */
const near = [0.176, 0.058] as const;
const far = [-0.028, 0.13] as const;
/** The face of the carriage, from its foot to its top. */
const foot = [-0.046, 0.141] as const;
const head = [-0.092, 0.212] as const;

type Slope = readonly [readonly [number, number], readonly [number, number]];
function plane([[z0, y0], [z1, y1]]: Slope) {
	const along: V = [0, y1 - y0, z1 - z0];
	const up = unit(along);
	const out: V = [0, -up[2], up[1]];
	const start: V = [0, y0, z0];
	return {
		long: Math.hypot(along[1], along[2]),
		up,
		out,
		/** So far to the right, so far up it and so far off it. */
		at: (x: number, on: number, off = 0): V =>
			add(add(add(start, [1, 0, 0], x), up, on), out, off),
	};
}
export const deck = plane([near, far]);
export const face = plane([foot, head]);
const placeOn = (
	{ at, up, out }: typeof deck,
	name: string,
	[x, on]: readonly [number, number],
	[wide, high]: readonly [number, number],
	off = 0,
): Place => ({ name, at: at(x, on, off), out, up, wide, high });

/** From the units on the right to the last column on the left, as one reads a number. */
const columnAt = (nth: number) => -0.0135 - nth * EACH;
/** How high the top of a key is over the deck, and how wide it is there. */
export const KEY = { up: 0.0125, wide: 0.0128 } as const;
const FIRST = 0.017;
const BIG = [0.0245, 0.0165] as const;
const [LEFT, RIGHT] = [0.0235, 0.0535];
const control = (name: string, x: number, on: number, tall = 1): Place =>
	placeOn(deck, name, [x, on], [BIG[0], BIG[1] * tall], KEY.up);

const digits: readonly (Place & { digit: number; column: number })[] =
	Array.from({ length: COLUMNS }, (_, column) =>
		Array.from({ length: 9 }, (_, k) => ({
			...placeOn(
				deck,
				`key-${column}-${k + 1}`,
				[columnAt(column), FIRST + k * EACH],
				[KEY.wide, KEY.wide],
				KEY.up,
			),
			digit: k + 1,
			column,
		})),
	).flat();
/** The single column at the far right: a number by which all is taken at once. */
const times: readonly (Place & { digit: number })[] = Array.from(
	{ length: 10 },
	(_, k) => ({
		...placeOn(
			deck,
			`times-${k}`,
			[0.112, FIRST + k * (EACH - 0.0001)],
			[KEY.wide * 1.5, KEY.wide],
			KEY.up,
		),
		digit: k,
	}),
);
/** Those that set it going, and the one that stops it, between the numbers and that column. */
const controls: readonly Place[] = [
	control("divide", LEFT, 0.166),
	control("stop", RIGHT, 0.166),
	control("right", RIGHT, 0.139),
	control("left", LEFT, 0.139),
	control("plus", LEFT, 0.103, 1.9),
	control("minus", RIGHT, 0.103, 1.9),
	control("clear", LEFT, 0.06),
	control("clear-upper", RIGHT, 0.06),
	control("return", (LEFT + RIGHT) / 2, 0.027, 1.25),
];
const WINDOW = [0.0118, 0.0158] as const;
/** So many windows in a row, the units on the right. */
const row = (
	on: typeof deck,
	name: string,
	many: number,
	xOf: (nth: number) => number,
	up: number,
): readonly Place[] =>
	Array.from({ length: many }, (_, nth) =>
		placeOn(on, `${name}-${nth}`, [xOf(nth), up], WINDOW, 0.0022),
	);
export const MAIN = 16;

export const geared = {
	size: [WIDE, HIGH, DEEP] as V,
	digits,
	times,
	controls,
	dials: {
		/** What is set on the keys. */
		entry: row(deck, "entry", COLUMNS, columnAt, 0.1995),
		/** How often it has been taken away. */
		count: row(face, "count", COLUMNS, (n) => 0.133 - n * EACH, 0.063),
		/** What is left. */
		main: row(face, "main", MAIN, (n) => 0.14 - n * EACH, 0.0265),
	},
} as const;

/** One for the pocket, flat on its back: a pane for its signs, and keys in rows. */
const pocketSize: V = [0.098, 0.0125, 0.158];
/** A blank stands for a key that is as wide as two. */
const signs = [
	["AC", "±", "%", "÷"],
	["7", "8", "9", "×"],
	["4", "5", "6", "−"],
	["1", "2", "3", "+"],
	["0", "", ".", "="],
] as const;
const PAD = { from: -0.0165, each: 0.0195, across: 0.0225, top: 0.0125 };
const flat = { up: [0, 0, -1] as V, out: [0, 1, 0] as V };
const keys: readonly Place[] = signs.flatMap((line, down) =>
	line.flatMap((name, k): Place[] => {
		if (!name) return [];
		const double = line[k + 1] === "";
		return [
			{
				name,
				at: [
					(k - 1.5 + (double ? 0.5 : 0)) * PAD.across,
					PAD.top,
					PAD.from + down * PAD.each,
				],
				...flat,
				wide: 0.0185 + (double ? PAD.across : 0),
				high: 0.0148,
			},
		];
	}),
);
export const pocket = {
	size: pocketSize,
	keys,
	screen: {
		name: "screen",
		at: [0, 0.0116, -0.053],
		...flat,
		wide: 0.08,
		high: 0.031,
	} satisfies Place as Place,
} as const;

/** The corners of a place, from its lower left one round to its upper left one, so far off it. */
export function cornersOf({ at, out, up, wide, high }: Place, off = 0): V[] {
	// (To the right of whoever looks at it.)
	const right: V = [
		up[1] * out[2] - up[2] * out[1],
		up[2] * out[0] - up[0] * out[2],
		up[0] * out[1] - up[1] * out[0],
	];
	const middle = add(at, out, off);
	return [
		[-1, -1],
		[1, -1],
		[1, 1],
		[-1, 1],
	].map(([a, b]) =>
		add(add(middle, right, (a! * wide) / 2), up, (b! * high) / 2),
	);
}
/** From a place on something lying at the middle, its head at -z and its face up, to the same on a place. */
export function onto({ at, out, up }: Place) {
	const right = unit(
		sub(cornersOf({ name: "", at, out, up, wide: 2, high: 0 })[1]!, at),
	);
	return ([x, y, z]: V): V =>
		add(add(add(at, right, x), out, y), scale(up, -1), z);
}
