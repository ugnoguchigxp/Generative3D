/** What stands and hangs in the rooms behind the fronts of a frontier town, whosever they are. */
import {
	bar,
	board,
	type Built,
	built,
	type Frame,
	frame,
	joined,
	type Of,
	quad,
	type Rgb,
	toned,
	within,
} from "../house/pieces";
import type { Hole } from "../house/openings";
import { repeated } from "../split";
import type { V } from "../vector";
import {
	lathe,
	BRASS,
	bottle,
	box,
	type Chance,
	dyes,
	IRON,
	LEATHER,
	oilLamp,
	PAPER,
	pick,
	ring,
	rod,
	tin,
	TIN,
	WOOD,
} from "./goods";

/** Metres back from the front to its wall, and up to its ceiling. */
export const [DEEP, HIGH] = [3.5, 3.3] as const;
/** A window with things in it has a shelf behind it, so far down and so deep. */
export type Show = { x: number; wide: number; y: number };
export type Room = {
	out: Built;
	f: Frame;
	half: number;
	shows: readonly Show[];
	/** What is written over the door. */
	words: string;
	chance: Chance;
};
export const plain = (tint: Rgb, seed = 0): Of => ({
	stuff: "paint",
	tint,
	seed,
});
export const dark: Rgb = [0.3, 0.21, 0.15];

/** Boards with sides, their back at `z`: `fill` puts something on each, from its left to its right end. */
export function shelves(
	{ out, f }: Room,
	[left, right]: readonly [number, number],
	heights: readonly number[],
	z: number,
	deep: number,
	fill: (from: number, to: number, y: number, z: number, row: number) => void,
) {
	const top = heights.at(-1)! + 0.42;
	const { many, each } = repeated(right - left, 1.25);
	for (let k = 0; k <= many; k++) {
		const x = left + k * each;
		board(out, f, [x - 0.02, 0, z], [x + 0.02, top, z + deep], plain(dark, k), {
			but: "bd",
		});
	}
	board(
		out,
		f,
		[left - 0.05, top, z],
		[right + 0.05, top + 0.05, z + deep + 0.04],
		plain(dark, 5),
		{ but: "b" },
	);
	for (const [row, y] of heights.entries()) {
		board(out, f, [left, y - 0.03, z], [right, y, z + deep], plain(dark, 3), {
			but: "blr",
		});
		for (let k = 0; k < many; k++)
			fill(
				left + k * each + 0.06,
				left + (k + 1) * each - 0.06,
				y,
				z + deep / 2,
				row,
			);
	}
}
/** A counter that one stands before, along x or, from `z` to `to`, along the side at x. */
export function counter(
	{ out, f }: Room,
	[left, right]: readonly [number, number],
	z: number,
	tint: Rgb = dark,
	deep = 0.55,
) {
	board(
		out,
		f,
		[left, 0, z - deep],
		[right, 0.96, z],
		{ stuff: "old-paint", tint, seed: 40 },
		{ but: "bd" },
	);
	board(
		out,
		f,
		[left - 0.05, 0.96, z - deep - 0.03],
		[right + 0.05, 1.02, z + 0.07],
		plain(toned(tint, 1.35), 9),
	);
	const { many, each } = repeated(right - left, 0.72);
	for (let k = 0; k < many; k++) {
		const x = left + (k + 0.5) * each;
		board(
			out,
			f,
			[x - each / 2 + 0.07, 0.16, z],
			[x + each / 2 - 0.07, 0.84, z + 0.018],
			plain(toned(tint, 1.18), k),
			{ but: "b" },
		);
	}
}
/** From left to right, things next to each other: each says how wide it was. */
export function along(
	from: number,
	to: number,
	put: (x: number) => number,
	gap = 0.02,
) {
	for (let x = from; x < to;) x += put(x) + gap;
}
/** Books with leather backs. */
export function ledgers(
	{ out, f, chance }: Room,
	from: number,
	to: number,
	y: number,
	z: number,
) {
	along(
		from,
		to - 0.05,
		(x) => {
			const wide = 0.045 + 0.05 * chance();
			box(
				out,
				f,
				[x + wide / 2, y, z],
				[wide, 0.24 + 0.09 * chance(), 0.2],
				{
					...LEATHER,
					tint: toned(pick(dyes, chance), 0.6 + 0.4 * chance()),
				},
				"db",
			);
			return chance() < 0.12 ? 0.2 : wide;
		},
		0.004,
	);
}
/** A shelf of tins, jars, boxes and bottles; now and then a gap. */
export function stores(
	{ out, f, chance }: Room,
	from: number,
	to: number,
	y: number,
	z: number,
) {
	const kind = chance();
	along(from, to - 0.12, (x) => {
		if (chance() < 0.07) return 0.16;
		if (kind < 0.4) {
			tin(out, f, [x + 0.07, y, z], chance, 0.17);
			return 0.13;
		}
		if (kind < 0.65) {
			bottle(out, f, [x + 0.05, y, z], chance, 0.29);
			return 0.095;
		}
		const [wide, high] = [0.13 + 0.12 * chance(), 0.12 + 0.17 * chance()];
		box(
			out,
			f,
			[x + wide / 2, y, z],
			[wide, high, 0.2],
			plain(pick(dyes, chance), 3),
			"db",
		);
		return wide;
	});
}
/** A clock on the wall behind, ten past ten. */
export function clock({ out, f }: Room, [x, y, z]: V) {
	board(
		out,
		f,
		[x - 0.17, y - 0.62, z],
		[x + 0.17, y + 0.02, z + 0.1],
		plain(dark, 4),
		{ but: "b" },
	);
	rod(out, f, [x, y, z], [x, y, z + 0.13], 0.23, plain(dark, 6), {
		sides: 12,
		caps: true,
	});
	rod(out, f, [x, y, z + 0.1], [x, y, z + 0.135], 0.19, PAPER, {
		sides: 12,
		caps: true,
	});
	for (const [dx, dy] of [
		[0.1, 0.055],
		[-0.075, 0.09],
	] as const)
		bar(
			out,
			f,
			[x, y, z + 0.14],
			[x + dx, y + dy, z + 0.14],
			0.014,
			0.006,
			IRON,
			[0, 0, 1],
		);
	rod(out, f, [x, y - 0.44, z + 0.1], [x, y - 0.44, z + 0.112], 0.055, BRASS, {
		sides: 8,
		caps: true,
	});
}
/** Something with rows of words on it, on the wall behind. */
export function sheetOn(
	{ out, f }: Room,
	[x, y, z]: V,
	wide: number,
	high: number,
	tint = PAPER.tint,
) {
	board(
		out,
		f,
		[x - wide / 2, y, z],
		[x + wide / 2, y + high, z + 0.012],
		{ ...PAPER, tint },
		{ but: "b" },
	);
}
export const frameOf = (
	{ out, f }: Room,
	[x, y, z]: V,
	wide: number,
	high: number,
	of: Of,
) => {
	for (const [x0, x1, y0, y1] of [
		[x - wide / 2 - 0.05, x + wide / 2 + 0.05, y - 0.05, y],
		[x - wide / 2 - 0.05, x + wide / 2 + 0.05, y + high, y + high + 0.06],
		[x - wide / 2 - 0.05, x - wide / 2, y, y + high],
		[x + wide / 2, x + wide / 2 + 0.05, y, y + high],
	] as const)
		board(out, f, [x0, y0, z], [x1, y1, z + 0.045], of, { but: "b" });
};
const MIRROR: Of = { stuff: "glass", tint: [1, 1, 1], seed: 2 };
export function mirror(
	room: Room,
	[x, y, z]: V,
	wide: number,
	high: number,
	of = BRASS,
) {
	board(
		room.out,
		room.f,
		[x - wide / 2, y, z],
		[x + wide / 2, y + high, z + 0.012],
		MIRROR,
		{ but: "b" },
	);
	frameOf(room, [x, y, z], wide, high, of);
}
/** A lamp that hangs down from the ceiling, with a shade of tin. */
export function hanging({ out, f }: Room, [x, y, z]: V) {
	rod(out, f, [x, y + 0.3, z], [x, HIGH, z], 0.008, IRON, { sides: 4 });
	lathe(
		out,
		f,
		[x, y, z],
		[
			[0.05, 0],
			[0.08, 0.07],
			[0.04, 0.19],
		],
		{ stuff: "lamp", tint: [0.74, 0.69, 0.58], seed: 0 },
		8,
	);
	lathe(
		out,
		f,
		[x, y, z],
		[
			[0.24, 0.15],
			[0.06, 0.27],
			[0.03, 0.32],
		],
		TIN,
		10,
	);
}
/** Cloth hung to either side of a window. */
export function curtains(
	out: Built,
	f: Frame,
	{ x, y, wide, high }: Pick<Hole, "x" | "y" | "wide" | "high">,
	tint: Rgb,
	drawn = 0.26,
) {
	const of: Of = { stuff: "plaster", tint, seed: 60 };
	for (const side of [-1, 1]) {
		const folds = 4;
		const [a, b] = [
			x + side * (wide / 2 + 0.04),
			x + side * (wide / 2) * (1 - 2 * drawn),
		];
		for (let k = 0; k < folds; k++) {
			const at = (t: number) => a + (b - a) * t;
			const deep = (n: number) => -0.16 - 0.045 * (n % 2);
			const [p, q] = side < 0 ? [k, k + 1] : [k + 1, k];
			// (Held back at two thirds of the way down.)
			const low = y + high * 0.3;
			const held = (t: number) => a + (at(t) - a) * 0.55;
			quad(
				out,
				f,
				[
					[held(p / folds), low, deep(p)],
					[held(q / folds), low, deep(q)],
					[at(q / folds), y + high + 0.02, deep(q)],
					[at(p / folds), y + high + 0.02, deep(p)],
				],
				of,
			);
			quad(
				out,
				f,
				[
					[at(p / folds) * 0.25 + held(p / folds) * 0.75, y - 0.02, deep(p)],
					[at(q / folds) * 0.25 + held(q / folds) * 0.75, y - 0.02, deep(q)],
					[held(q / folds), low, deep(q)],
					[held(p / folds), low, deep(p)],
				],
				of,
			);
		}
	}
}
export const back = (over = 0) => -DEEP + over;

/** The shelf behind each window that shows goods, and what `put` lays on it. */
export function shown(room: Room, put: (show: Show, k: number) => void) {
	const { out, f, shows } = room;
	for (const [k, it] of shows.entries()) {
		const { x, wide, y } = it;
		board(
			out,
			f,
			[x - wide / 2, y - 0.05, -0.72],
			[x + wide / 2, y, -0.09],
			plain([0.45, 0.35, 0.25], k),
			{ but: "" },
		);
		board(
			out,
			f,
			[x - wide / 2, 0, -0.72],
			[x + wide / 2, y - 0.05, -0.69],
			plain(dark, k),
			{ but: "d" },
		);
		put(it, k);
	}
}

export function pan({ out, f }: Room, [x, y, z]: V) {
	const at = within(f, [x, y - 0.42, z]);
	rod(out, at, [0, 0.42, 0], [0, 0.16, 0], 0.012, IRON, { sides: 4 });
	rod(out, at, [0, 0, -0.02], [0, 0, 0.02], 0.15, IRON, {
		sides: 10,
		caps: true,
	});
}
export function scales({ out, f }: Room, [x, y, z]: V) {
	lathe(
		out,
		f,
		[x, y, z],
		[
			[0.12, 0],
			[0.03, 0.04],
			[0.02, 0.4],
			[0.001, 0.44],
		],
		BRASS,
		8,
	);
	bar(
		out,
		f,
		[x - 0.24, y + 0.39, z],
		[x + 0.24, y + 0.39, z],
		0.02,
		0.024,
		BRASS,
	);
	for (const side of [-0.23, 0.23]) {
		for (const d of [-0.09, 0.09])
			rod(
				out,
				f,
				[x + side, y + 0.39, z],
				[x + side + d, y + 0.13, z],
				0.004,
				BRASS,
				{ sides: 4 },
			);
		lathe(
			out,
			f,
			[x + side, y + 0.09, z],
			[
				[0.03, 0],
				[0.105, 0.04],
				[0.001, 0.03],
			],
			BRASS,
			9,
		);
	}
}
/** A door of iron with a wheel on it. */
export function safe({ out, f }: Room, [x, y, z]: V) {
	const of: Of = { stuff: "iron", tint: [0.2, 0.23, 0.21], seed: 3 };
	board(out, f, [x - 0.5, y, z - 0.4], [x + 0.5, y + 1.5, z + 0.25], of, {
		but: "bd",
	});
	board(
		out,
		f,
		[x - 0.41, y + 0.1, z + 0.25],
		[x + 0.41, y + 1.4, z + 0.3],
		{ ...of, tint: toned(of.tint, 1.25) },
		{ but: "b" },
	);
	ring(out, f, [x, y + 0.8, z + 0.37], [0, 0, 1], 0.13, 0.013, BRASS, {
		sides: 10,
	});
	for (const [dx, dy] of [
		[0.13, 0],
		[0, 0.13],
	] as const)
		rod(
			out,
			f,
			[x - dx, y + 0.8 - dy, z + 0.37],
			[x + dx, y + 0.8 + dy, z + 0.37],
			0.009,
			BRASS,
			{ sides: 4 },
		);
	rod(out, f, [x, y + 0.8, z + 0.3], [x, y + 0.8, z + 0.38], 0.02, BRASS, {
		sides: 6,
		caps: true,
	});
	rod(out, f, [x, y + 1.13, z + 0.3], [x, y + 1.13, z + 0.33], 0.055, BRASS, {
		sides: 8,
		caps: true,
	});
}
export function desk({ out, f, chance }: Room, [x, y, z]: V) {
	for (const side of [-1, 1])
		board(
			out,
			f,
			[x + side * 0.42 - 0.2, y, z - 0.33],
			[x + side * 0.42 + 0.2, y + 0.73, z + 0.33],
			plain([0.36, 0.25, 0.17], 3),
			{ but: "d" },
		);
	board(
		out,
		f,
		[x - 0.7, y + 0.73, z - 0.4],
		[x + 0.7, y + 0.78, z + 0.4],
		plain([0.42, 0.3, 0.2], 6),
	);
	for (const [dx, dz, turn] of [
		[-0.25, 0.08, 0.2],
		[0.12, 0.12, -0.15],
		[0.3, -0.12, 0.5],
	] as const)
		board(
			out,
			within(f, [x + dx, y + 0.78, z + dz], turn),
			[-0.11, 0, -0.15],
			[0.11, 0.004 + 0.02 * chance(), 0.15],
			PAPER,
			{ but: "d" },
		);
	oilLamp(out, f, [x + 0.52, y + 0.78, z - 0.15]);
	lathe(
		out,
		f,
		[x - 0.05, y + 0.78, z - 0.22],
		[
			[0.035, 0],
			[0.035, 0.05],
			[0.001, 0.05],
		],
		IRON,
		6,
	);
}
export function barberChair({ out, f }: Room, at: V) {
	const own = within(f, at, -0.35);
	const seat = plain([0.45, 0.22, 0.18], 5);
	const iron = BRASS;
	lathe(
		out,
		own,
		[0, 0, 0],
		[
			[0.32, 0],
			[0.3, 0.05],
			[0.08, 0.1],
			[0.07, 0.42],
		],
		IRON,
		12,
	);
	board(out, own, [-0.3, 0.42, -0.28], [0.3, 0.56, 0.3], seat);
	bar(out, own, [0, 0.55, -0.27], [0, 1.18, -0.42], 0.56, 0.1, seat, [0, 0, 1]);
	bar(
		out,
		own,
		[0, 1.22, -0.43],
		[0, 1.42, -0.45],
		0.26,
		0.09,
		seat,
		[0, 0, 1],
	);
	for (const side of [-0.33, 0.33]) {
		board(out, own, [side - 0.04, 0.74, -0.28], [side + 0.04, 0.8, 0.24], seat);
		rod(out, own, [side, 0.46, 0.18], [side, 0.75, 0.18], 0.016, iron, {
			sides: 5,
		});
	}
	bar(out, own, [0, 0.4, 0.32], [0, 0.16, 0.5], 0.4, 0.03, iron, [0, 1, 0]);
}
/** What a horse has round its neck to draw with; or a coil of rope. */
export function collar({ out, f }: Room, [x, y, z]: V, rope: boolean) {
	if (rope)
		for (const k of [0, 1, 2])
			ring(
				out,
				f,
				[x, y - 0.18, z + 0.03 * k],
				[0.1, 0, 1],
				0.16 + 0.01 * k,
				0.014,
				{ stuff: "straw", tint: [0.55, 0.45, 0.3], seed: 3 },
				{ sides: 10 },
			);
	else {
		const own = frame([0, 0, 0]);
		const made = built();
		ring(made, own, [0, 0, 0], [0, 0, 1], 0.21, 0.05, LEATHER, { sides: 11 });
		for (let i = 1; i < made.position.length; i += 3) made.position[i]! *= 1.35;
		joined(out, within(f, [x, y - 0.24, z + 0.05]), made);
	}
}
export function plant({ out, f, chance }: Room, [x, y, z]: V) {
	box(out, f, [x, 0, z], [0.42, y, 0.42], plain(dark, 2));
	lathe(
		out,
		f,
		[x, y, z],
		[
			[0.1, 0],
			[0.15, 0.24],
			[0.13, 0.24],
			[0.001, 0.2],
		],
		{ stuff: "plaster", tint: [0.5, 0.35, 0.27], seed: 3 },
		9,
	);
	for (let k = 0; k < 9; k++) {
		const turn = k * 2.4;
		const [out_, up] = [0.2 + 0.14 * chance(), 0.45 + 0.4 * chance()];
		const to: V = [
			x + Math.cos(turn) * out_,
			y + 0.2 + up,
			z + Math.sin(turn) * out_ * 0.8,
		];
		const leaf: Of = { stuff: "leaves", tint: [0.31, 0.38, 0.25], seed: 40 };
		bar(out, f, [x, y + 0.2, z], to, 0.07, 0.012, leaf, [0, 0, 1]);
		bar(
			out,
			f,
			to,
			[to[0] + Math.cos(turn) * 0.16, to[1] - 0.05, to[2]],
			0.06,
			0.012,
			leaf,
			[0, 0, 1],
		);
	}
}
/** A blind on a roller, let down so far over a window. */
export function blind(
	{ out, f }: Room,
	{ x, y, wide }: Show,
	much: number,
	tint: Rgb,
	high = 2.05,
) {
	const top = y + high;
	board(
		out,
		f,
		[x - wide / 2 + 0.03, top - much * high, -0.13],
		[x + wide / 2 - 0.03, top, -0.125],
		{ stuff: "plaster", tint, seed: 9 },
		{ but: "bt" },
	);
	rod(
		out,
		f,
		[x - wide / 2 + 0.03, top - much * high, -0.127],
		[x + wide / 2 - 0.03, top - much * high, -0.127],
		0.013,
		WOOD,
		{ sides: 5 },
	);
}
/** Cloth in folds on a rail. */
export function hung(
	{ out, f }: Room,
	[a, b]: readonly [number, number],
	[low, top]: readonly [number, number],
	z: number,
	tint: Rgb,
) {
	const { many, each } = repeated(b - a, 0.09);
	const of: Of = { stuff: "plaster", tint, seed: 61 };
	for (let k = 0; k < many; k++) {
		const [p, q] = [a + k * each, a + (k + 1) * each];
		const [u, v] = k % 2 ? [z - 0.035, z] : [z, z - 0.035];
		quad(
			out,
			f,
			[
				[p, low, u],
				[q, low, v],
				[q, top, v],
				[p, top, u],
			],
			of,
		);
	}
}
