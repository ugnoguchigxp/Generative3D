/** What the town and the hall are built of, and what goes with them that is no stone: lamps, fires, and what one cannot go through. */
import type { Work } from "../landmark/kit";
import {
	board,
	bar,
	type Built,
	built,
	frame,
	type Of,
	type P,
	type Rgb,
	turned,
} from "../house/pieces";
import { randomOf } from "../random";
import type { V } from "../vector";

export const HOME = frame([0, 0, 0]);
export const dark: Rgb = [0.3, 0.315, 0.345];
export const mid: Rgb = [0.4, 0.41, 0.43];
export const pale: Rgb = [0.55, 0.565, 0.59];
export const silver: Rgb = [0.62, 0.645, 0.68];
export const bronze: Rgb = [0.37, 0.33, 0.26];
export const black: Rgb = [0.13, 0.135, 0.155];
export const ashlar = (tint: Rgb = dark, seed = 0): Of => ({
	stuff: "ashlar",
	tint,
	seed,
});
export const slabs = (tint: Rgb = mid, seed = 128): Of => ({
	stuff: "paving",
	tint,
	seed,
});
export const smoothStone = (tint: Rgb = mid): Of => ({
	stuff: "plaster",
	tint,
});
export const metal = (tint: Rgb = bronze): Of => ({ stuff: "iron", tint });
export const burning: Of = { stuff: "lamp", tint: [1, 0.72, 0.42] };

/** A light: where, how strong, and how far it reaches, in metres. */
export type Lamp = { at: V; much: number; reach: number };
/** Flames: the middle of their foot, and how high they go. */
export type Fire = { at: V; high: number };
/** An oblong that is shut to whoever walks and to light, up to so high over its foot; `open`: light goes past it. */
export type Block = {
	x: number;
	z: number;
	wide: number;
	deep: number;
	low: number;
	high: number;
	open?: true;
};
/** A part of it that is drawn by itself, in the scene's own places; `fine`: what is on it that one sees from near by alone. */
export type Piece = { name: string; shape: Built; fine?: () => Built };
export type Yard = Work & {
	lamps: Lamp[];
	fires: Fire[];
	blocks: Block[];
	fine: ((out: Built) => void)[];
};
export const yardOf = (seed: number, own: number): Yard => ({
	out: built(),
	chance: randomOf(seed, 6011, own),
	detail: 1,
	lamps: [],
	fires: [],
	blocks: [],
	fine: [],
});

/** A block from corner to corner. */
export const block = (yard: Yard, low: V, high: V, of: Of, but = "d") =>
	board(yard.out, HOME, low, high, of, { laid: true, but });
/** What stops whoever walks, but no light: from corner to corner, in whichever order. */
export function barred(
	yard: Yard,
	[x0, z0]: P,
	[x1, z1]: P,
	low: number,
	high: number,
) {
	yard.blocks.push({
		x: Math.min(x0, x1),
		z: Math.min(z0, z1),
		wide: Math.abs(x1 - x0),
		deep: Math.abs(z1 - z0),
		low,
		high,
		open: true,
	});
}
/** A bowl of oil on a post or on a wall; it is lit unless `much` is 0. */
export function lamp(
	yard: Yard,
	[x, y, z]: V,
	{ post = 0, much = 1, reach = 12 } = {},
) {
	const { out, lamps } = yard;
	if (post) {
		turned(
			out,
			HOME,
			[x, y, z],
			[
				[0.17, 0],
				[0.17, 0.09],
				[0.05, 0.16],
				[0.035, post - 0.1],
				[0.07, post],
			],
			metal(),
			8,
		);
		if (post > 1)
			barred(yard, [x - 0.12, z - 0.12], [x + 0.12, z + 0.12], y, post);
	}
	const top = y + post;
	turned(
		out,
		HOME,
		[x, top, z],
		[
			[0.05, 0],
			[0.15, 0.05],
			[0.19, 0.13],
			[0.165, 0.14],
			[0, 0.1],
		],
		metal(),
		10,
	);
	turned(
		out,
		HOME,
		[x, top + 0.09, z],
		[
			[0.045, 0],
			[0.06, 0.07],
			[0.03, 0.17],
			[0, 0.25],
		],
		burning,
		6,
	);
	lamps.push({ at: [x, top + 0.24, z], much, reach });
}
/** A great bowl of fire on three legs. */
export function brazier(
	yard: Yard,
	[x, y, z]: V,
	high = 1.5,
	much = 2,
	reach = 24,
) {
	const { out, lamps, fires } = yard;
	const r = high * 0.42;
	for (let k = 0; k < 3; k++) {
		const a = (k / 3) * 2 * Math.PI + 0.5;
		bar(
			out,
			HOME,
			[x + Math.cos(a) * r * 1.05, y, z + Math.sin(a) * r * 1.05],
			[x + Math.cos(a) * r * 0.8, y + high * 0.9, z + Math.sin(a) * r * 0.8],
			0.07,
			0.07,
			metal(),
		);
	}
	turned(
		out,
		HOME,
		[x, y + high * 0.66, z],
		[
			[r * 0.3, 0],
			[r * 0.85, high * 0.12],
			[r * 1.12, high * 0.32],
			[r * 1.04, high * 0.33],
			[0, high * 0.24],
		],
		metal(),
		16,
	);
	turned(
		out,
		HOME,
		[x, y + high * 0.9, z],
		[
			[r * 0.98, 0],
			[r * 0.5, 0.09],
			[0, 0.13],
		],
		{ stuff: "embers", tint: [0.9, 0.45, 0.22] },
		12,
	);
	fires.push({ at: [x, y + high * 0.93, z], high: high * 0.95 });
	const wide = r * 1.12;
	barred(yard, [x - wide, z - wide], [x + wide, z + wide], y, high);
	lamps.push({ at: [x, y + high * 1.4, z], much, reach });
}
/** A stair straight up along -z, or down: from `z` on, its steps as high and deep as they are said to be. */
export function flight(
	yard: Yard,
	[x0, x1]: P,
	z: number,
	y: number,
	many: number,
	rise: number,
	tread: number,
	of: Of,
) {
	for (let i = 0; i < many; i++) {
		const [front, top] = [z - i * tread, y + (i + 1) * rise];
		board(
			yard.out,
			HOME,
			[x0, top - rise, front - tread],
			[x1, top, front],
			of,
			{ but: "dblr", laid: true },
		);
	}
}
/** The same shape in other colours. */
export function tinted(shape: Built, to: (c: Rgb) => Rgb): Built {
	const tint = shape.tint.slice();
	for (let i = 0; i < tint.length; i += 3) {
		const own = to([tint[i]!, tint[i + 1]!, tint[i + 2]!]);
		for (const k of [0, 1, 2] as const) tint[i + k] = own[k];
	}
	return { ...shape, tint };
}
