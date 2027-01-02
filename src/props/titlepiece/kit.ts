/** What the motions of a title (./motions) are made with: flat drawings, solid pieces of them, and the letters they go by. */
import { Group, type Object3D } from "three";
import type { Mesh } from "../../algorithms/mesh";
import {
	type Drawn,
	type Flat,
	line,
	meshOf,
	raised,
	type Solid,
	solid,
} from "../../algorithms/solid";
import { mix, type V } from "../../algorithms/vector";
import { celled } from "../cel";
import { type Laid, TIMES } from "./layout";
import { grounds, type Said } from "./plan";

/** What a motion is made for. Metres; the middle of the ground is at 0, and z goes to who looks. */
export type Setting = {
	laid: Laid;
	on: Said["on"];
	/** Of the ground. */
	colour: V;
	/** How far forward the ground is, and the front of the letters on it. */
	face: number;
	front: number;
};
export type Motion = {
	objects: Object3D[];
	/** Seconds since the title has begun. The picture goes by that alone. */
	set(second: number): void;
	dispose(): void;
	/** When each letter of each row comes, if not from the left to the right. */
	when?: number[][];
};
export type Moves = (setting: Setting) => Motion;

export const CREAM: V = [0.96, 0.91, 0.79];
export const BRASS: V = [0.66, 0.51, 0.28];
export const WOOD: V = [0.24, 0.15, 0.12];

/** A shape that is painted in one colour. */
export function shaped(build: (out: Solid) => void): Mesh {
	const out = solid();
	build(out);
	const shape = meshOf(out);
	const data = new Float32Array(shape.position.length / 3);
	return { ...shape, extra: { much: { size: 1, data } } };
}
/** One colour, so far on its way to another. */
export const towards = (a: V, b: V, t: number): V => [
	mix(a[0], b[0], t),
	mix(a[1], b[1], t),
	mix(a[2], b[2], t),
];

export const round = (
	r: number,
	[x, y]: Flat = [0, 0],
	sides = 28,
	high = r,
): Flat[] =>
	Array.from({ length: sides }, (_, i): Flat => {
		const a = (i / sides) * 2 * Math.PI;
		return [x + Math.cos(a) * r, y + Math.sin(a) * high];
	});
/** A ring so wide, its outer edge so far from its middle. */
export const hoop = (r: number, wide: number, at: Flat = [0, 0], sides = 40) =>
	[round(r, at, sides), round(r - wide, at, sides)] as const;
/** A line of straight pieces, so wide all along, or at every `t` of it. */
export function band(
	points: readonly Flat[],
	wide: number | ((t: number) => number),
): Flat[] {
	const last = points.length - 1;
	const sides = points.map((at, i): [Flat, Flat] => {
		const [a, b] = [
			points[Math.max(0, i - 1)]!,
			points[Math.min(last, i + 1)]!,
		];
		const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
		const long = Math.hypot(dx, dy) || 1;
		const half = (typeof wide === "number" ? wide : wide(i / last)) / 2;
		const [nx, ny] = [(-dy / long) * half, (dx / long) * half];
		return [
			[at[0] + nx, at[1] + ny],
			[at[0] - nx, at[1] - ny],
		];
	});
	return [
		...sides.map(([up]) => up),
		...sides.toReversed().map(([, down]) => down),
	];
}
export const box = (from: Flat, to: Flat): Flat[] => [
	[from[0], from[1]],
	[to[0], from[1]],
	[to[0], to[1]],
	[from[0], to[1]],
];
export const moved = (
	ring: readonly Flat[],
	[x, y]: Flat,
	turn = 0,
	much = 1,
): Flat[] => {
	const [c, s] = [Math.cos(turn) * much, Math.sin(turn) * much];
	return ring.map(([a, b]): Flat => [x + a * c - b * s, y + a * s + b * c]);
};

export type Part = {
	/** Drawings, each an outline and the holes in it; or what builds a solid. */
	of: readonly Drawn[] | ((out: Solid) => void);
	z?: readonly [number, number];
	colour: V;
	metal?: number;
	/** How much of what is behind it one does not see. */
	covers?: number;
	/** It belongs to the ground: no line goes round it. */
	quiet?: boolean;
	/** It is seen from behind as well. */
	back?: boolean;
	bevel?: number;
};
/** Pieces that a motion has made, each with a place, a turn and a size of its own; all of them go together. */
export function stock() {
	const objects: Object3D[] = [];
	const gone: { dispose(): void }[] = [];
	return {
		objects,
		dispose() {
			for (const it of gone) it.dispose();
		},
		/** `on`: the piece that it goes with. */
		made(parts: readonly Part[], on?: Object3D): Object3D {
			const drawn = celled(
				parts.map(
					({
						of,
						z = [0, 0.02],
						colour,
						metal,
						covers,
						quiet,
						back = false,
						bevel = 0.003,
					}) =>
						[
							shaped((out) => {
								if (typeof of === "function") return of(out);
								for (const it of of)
									raised(out, it, z, {
										bevel: Math.min(bevel, (z[1] - z[0]) / 2),
										flush: !back,
									});
							}),
							{
								from: colour,
								to: colour,
								shade: quiet ? [0.88, 0.86, 0.88] : [0.78, 0.74, 0.76],
								...(metal && { metal }),
								...(covers !== undefined && { covers }),
								...(quiet && { thin: true }),
							},
						] as const,
				),
			);
			gone.push(drawn);
			const object = new Group();
			drawn.object.matrixAutoUpdate = true;
			object.add(drawn.object);
			if (on) on.add(object);
			else objects.push(object);
			return object;
		},
		/** Nothing but a place that others go with. */
		group(on?: Object3D) {
			const object = new Group();
			if (on) on.add(object);
			else objects.push(object);
			return object;
		},
	};
}
/** It is as large as this, and not there at all when it is nothing. */
export function sized(object: Object3D, much: number, high = much) {
	object.visible = much > 1e-3 && high > 1e-3;
	if (object.visible) object.scale.set(much, high, 1);
}

export type Sign = { x: number; y: number; when: number; row: number };
/** The middle of each letter, and when it comes. */
export const signsIn = ({ title, when }: Laid): Sign[] =>
	title.flatMap(({ signs, y }, row) =>
		signs.map(({ x }, i) => ({
			x: (x[0] + x[1]) / 2,
			y,
			when: when[row]![i]!,
			row,
		})),
	);
/** The letters come by another order: 0 is the first of them, and 1 the last. */
export function ordered(
	laid: Laid,
	share: (sign: Sign) => number,
	[first, last]: readonly [number, number] = [TIMES.first, TIMES.last],
): number[][] {
	const signs = signsIn(laid);
	return laid.title.map((_, row) =>
		signs
			.filter((it) => it.row === row)
			.map((it) => mix(first, last, Math.min(1, Math.max(0, share(it))))),
	);
}

/**
 * The way of one that the letters come after: along each row, round its end and back under it to the next, and to the plate
 * at last. `long`: how long it is that goes there.
 */
export function ahead({ title, plate }: Laid, on: Said["on"], long: number) {
	const ground = grounds[on];
	const keys: { at: number; to: V }[] = [];
	const rows = title.length;
	const total = title.reduce((sum, { x }) => sum + x[1] - x[0], 0);
	let gone = 0;
	const out = long * 0.9;
	const timeOf = (at: number) =>
		TIMES.first + ((TIMES.last - TIMES.first) * at) / Math.max(total, 1e-6);
	for (const [i, { x, y }] of title.entries()) {
		const far = x[1] - x[0];
		const [from, to] = [timeOf(gone), timeOf(gone + far)];
		// (It turns back a little before the end, and in a short row no earlier than that is begun.)
		const back = Math.min(0.16, (to - from) * 0.4);
		// (However short the row before was, it has the time to come over from there; it is never here after its middle.)
		const [before, half] = [keys.at(-1), (from + to) / 2];
		const begins = before
			? Math.min(Math.max(from - 0.05, before.at + 0.11), half - 0.01)
			: 0;
		keys.push(
			{ at: begins, to: [x[0] - out * (before ? 0.6 : 2.4), y, 0] },
			{ at: half, to: [(x[0] + x[1]) / 2, y, 0] },
			{ at: to - (i < rows - 1 ? back : 0), to: [x[1] + out * 0.5, y, 0] },
		);
		gone += far;
	}
	const last = keys.at(-1);
	if (last) {
		const y = plate
			? plate.y + plate.high / 2 + long * 0.42
			: -ground.high * 0.5;
		const x = plate ? Math.min(plate.wide / 2, ground.wide * 0.62) : 0;
		keys.push(
			{ at: last.at + 0.3, to: [x + 0.12, (last.to[1] + y) / 2, 0] },
			{ at: last.at + 0.55, to: [x, y, 0] },
			{ at: last.at + 0.85, to: [x - 0.2, y, 0] },
		);
	}
	const way = keys.length > 1 ? line(keys.map(({ to }) => to)) : undefined;
	const longs = keys.map(({ to }, i) => {
		const before = keys[i - 1]?.to ?? to;
		return Math.hypot(to[0] - before[0], to[1] - before[1]);
	});
	const whole = longs.reduce((sum, it) => sum + it, 0);
	const partAt = (second: number) => {
		let sum = 0;
		for (const [i, { at }] of keys.entries()) {
			const next = keys[i + 1];
			sum += longs[i]!;
			if (!next || second <= at) return sum / whole;
			if (second < next.at)
				return (sum + (longs[i + 1]! * (second - at)) / (next.at - at)) / whole;
		}
		return 1;
	};
	/** Where it is then, and which way it looks; at rest, the way it came. Nowhere, if there are no letters. */
	return (second: number) => {
		if (!way) return undefined;
		const [x, y] = way(partAt(second));
		const looks = Math.min(second, keys.at(-1)!.at - 0.06);
		const [from, to] = [way(partAt(looks)), way(partAt(looks + 0.05))];
		const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
		return {
			x,
			y,
			...(Math.hypot(dx, dy) > 1e-5 && { turn: Math.atan2(dy, dx) }),
		};
	};
}
/** A way round within the edge of the ground, so far in from that: from 0, over the foot on the left, to 1 on the right. */
export function around(on: Said["on"], inward: number) {
	const { wide, high } = grounds[on];
	const [w, h] = [wide - inward, high - inward];
	// (From the middle below up the left side, over the top, and down on the right.)
	const points = Array.from({ length: 73 }, (_, i): V => {
		const a = -Math.PI / 2 - (i / 72) * 2 * Math.PI;
		const [c, s] = [Math.cos(a), Math.sin(a)];
		// (What is as wide as a board has corners, which are rounded off.)
		const by =
			on === "round" ? 1 : 1 / (Math.abs(c) ** 6 + Math.abs(s) ** 6) ** (1 / 6);
		return [c * by * w, s * by * h, 0];
	});
	const way = line(points, 6);
	return (t: number): { x: number; y: number; turn: number } => {
		const at = Math.min(1, Math.max(0, t));
		const [x, y] = way(at);
		const [from, to] = [
			way(Math.max(0, at - 0.004)),
			way(Math.min(1, at + 0.004)),
		];
		return { x, y, turn: Math.atan2(to[1] - from[1], to[0] - from[0]) };
	};
}
