/** What one walks on: level floors, stairs and bridges. Each is an oblong that is turned, and tells how high it is where. */
import { deckOf, type Deck } from "../bridge";
import { clamp } from "../vector";

/** A step, how many make a flight, and the rest after it; all heights of the city are flights. */
export const RISE = 0.14;
export const TREAD = 0.34;
export const COUNT = 24;
export const REST = 1.44;
export const FLIGHT = COUNT * RISE;
/** Metres on for each flight, the rest after it too; and for `flights` of them without the last rest. */
export const RUN = COUNT * TREAD + REST;
export const runOf = (flights: number) => flights * RUN - REST;
/** The floor so many flights over the square, or under it. */
export const levelOf = (flights: number) => flights * FLIGHT;

export type Point = readonly [x: number, z: number];
type Lies = {
	name: string;
	/** Its own origin, and how far it is turned: at 0 its length runs along +z. */
	x: number;
	z: number;
	turn: number;
	/** To either side of its middle line, and from where to where along it. */
	half: number;
	from: number;
	to: number;
	/** The floor at its origin. */
	y: number;
};
export type Floor = Lies & {
	kind: "floor";
	/** How far down cut stone holds it before the rock begins. */
	wall: number;
	what: "square" | "terrace" | "court" | "way" | "landing";
};
export type Stair = Lies & {
	kind: "stair";
	/** Where along it the front of each step lies, from its foot up. */
	edges: readonly number[];
	wall: number;
};
export type Span = Lies & {
	kind: "span";
	/** Metres between its banks, and how round it is. */
	span: number;
	round: number;
	deck: Deck;
};
export type Tract = Floor | Stair | Span;

/** Which way it runs. */
export const turnTo = ([x, z]: Point) => Math.atan2(x, z);
/** A place on the land, in the oblong's own measures: aside, and along it. */
export function inside(
	{ x, z, turn }: Pick<Lies, "x" | "z" | "turn">,
	px: number,
	pz: number,
): Point {
	const [dx, dz] = [px - x, pz - z];
	const [s, c] = [Math.sin(turn), Math.cos(turn)];
	return [dx * c - dz * s, dx * s + dz * c];
}
export function outsideOf(
	{ x, z, turn }: Pick<Lies, "x" | "z" | "turn">,
	aside: number,
	along: number,
): Point {
	const [s, c] = [Math.sin(turn), Math.cos(turn)];
	return [x + aside * c + along * s, z - aside * s + along * c];
}
/** Metres that a place lies outside of its edge; less than 0 within. */
export function offOf(tract: Tract, px: number, pz: number) {
	const [a, b] = inside(tract, px, pz);
	const across = Math.abs(a) - tract.half;
	const middle = (tract.from + tract.to) / 2;
	const along = Math.abs(b - middle) - (tract.to - tract.from) / 2;
	return (
		Math.hypot(Math.max(across, 0), Math.max(along, 0)) +
		Math.min(Math.max(across, along), 0)
	);
}
/** By squares of 8 m, so that a place asks only what is near it: `round` tells where each lies, and how far it reaches from there. */
export function bySquares<T>(
	all: readonly T[],
	round: (it: T) => readonly [x: number, z: number, reach: number],
) {
	const squares = new Map<number, T[]>();
	const of = (v: number) => Math.floor(v / 8);
	const key = (i: number, k: number) => i * 4096 + k;
	for (const it of all) {
		const [x, z, r] = round(it);
		for (let i = of(x - r); i <= of(x + r); i++)
			for (let k = of(z - r); k <= of(z + r); k++) {
				const own = squares.get(key(i, k));
				if (own) own.push(it);
				else squares.set(key(i, k), [it]);
			}
	}
	return (x: number, z: number): readonly T[] =>
		squares.get(key(of(x), of(z))) ?? [];
}
/** How high one stands on it there; what lies past its end is as high as that. */
export function heightOn(tract: Tract, px: number, pz: number) {
	const { y } = tract;
	if (tract.kind === "floor") return y;
	const along = clamp(inside(tract, px, pz)[1], tract.from, tract.to);
	if (tract.kind === "span")
		return y + tract.deck.at(along) - tract.deck.at(tract.to);
	return y + RISE * tract.edges.filter((edge) => along >= edge - 1e-9).length;
}
/** The slope that a stair lies on: how high the rock may come under it. */
export function slopeOn(tract: Tract, px: number, pz: number) {
	if (tract.kind !== "stair") return heightOn(tract, px, pz);
	const [, along] = inside(tract, px, pz);
	const at = clamp(along, tract.from, tract.to);
	const { edges, y } = tract;
	let k = 0;
	while (k < edges.length && at >= edges[k]!) k++;
	const [low, high] = [edges[k - 1] ?? -TREAD, edges[k]];
	const on =
		high === undefined
			? 0
			: Math.max(0, 1 - (high - at) / Math.min(TREAD, high - low));
	return y + RISE * (k - 1 + on);
}

/** `flights` up from a foot: each of COUNT steps, with a rest between two; `rests` tells of one that is longer. */
export function stairUp(
	name: string,
	[x, z]: Point,
	turn: number,
	y: number,
	flights: number,
	half: number,
	{
		wall = 1.2,
		rests = {},
	}: { wall?: number; rests?: Record<number, number> } = {},
): Stair {
	const edges: number[] = [];
	let along = 0;
	for (let flight = 0; flight < flights; flight++) {
		if (flight) along += rests[flight] ?? REST;
		for (let k = 0; k < COUNT; k++) edges.push(along + k * TREAD);
		along += COUNT * TREAD;
	}
	return {
		kind: "stair",
		name,
		x,
		z,
		turn,
		y,
		half,
		from: 0,
		to: along,
		edges,
		wall,
	};
}
export function spanOver(
	name: string,
	[x, z]: Point,
	turn: number,
	y: number,
	span: number,
	round: number,
): Span {
	const deck = deckOf("stone", span, round);
	return {
		kind: "span",
		name,
		x,
		z,
		turn,
		y,
		half: 1.7,
		from: -deck.long,
		to: deck.long,
		span,
		round,
		deck,
	};
}

/** How wide the ways between the houses are, to either side. */
export const WAY = 1.7;
/** A way goes on so far into the floor that it leads to. */
const INTO = 2.4;
/** What lies on a way, in turn: so many flights up (less than 0: down), or a bridge of so many metres. */
export type Leg = { up: number } | { over: number; round?: number };
/** A straight way from one floor's edge to another's: what is left of its length is level, shared out between its legs. */
export function wayOf(
	name: string,
	from: Point,
	to: Point,
	y: number,
	legs: readonly Leg[],
): Tract[] {
	const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
	const long = Math.hypot(dx, dz);
	const turn = turnTo([dx, dz]);
	const own = { x: from[0], z: from[1], turn };
	const longOf = (leg: Leg) =>
		"up" in leg
			? runOf(Math.abs(leg.up))
			: 2 * deckOf("stone", leg.over, leg.round ?? 0.5).long;
	const left = long - legs.reduce((sum, leg) => sum + longOf(leg), 0);
	if (left < 0.6 * (legs.length + 1))
		throw new RangeError(
			`${name}: ${long.toFixed(1)} m is too short for what lies on it, by ${(0.6 * (legs.length + 1) - left).toFixed(1)} m`,
		);
	const level = left / (legs.length + 1);
	const out: Tract[] = [];
	const flat = (a: number, b: number, at: number) =>
		out.push({
			kind: "floor",
			what: "way",
			name,
			...own,
			half: WAY,
			from: a,
			to: b,
			y: at,
			wall: 0.9,
		});
	let [along, at] = [0, y];
	legs.forEach((leg, i) => {
		flat(i ? along : -INTO, along + level, at);
		along += level;
		const size = longOf(leg);
		if ("up" in leg) {
			const down = leg.up < 0;
			const foot = outsideOf(own, 0, down ? along + size : along);
			const next = at + levelOf(leg.up);
			out.push(
				stairUp(
					name,
					foot,
					down ? turn + Math.PI : turn,
					Math.min(at, next),
					Math.abs(leg.up),
					WAY,
					{ wall: 0.9 },
				),
			);
			at = next;
		} else
			out.push(
				spanOver(
					name,
					outsideOf(own, 0, along + size / 2),
					turn,
					at,
					leg.over,
					leg.round ?? 0.5,
				),
			);
		along += size;
	});
	flat(along, long + INTO, at);
	return out;
}
