/** What is painted and inlaid on the city's marble, as it was on the temples of old: strips of pattern, the colours of each god, the gables. */
import { blue, brass, cream, red, stone } from "../greek-town/build";
import { face, gable } from "../greek-town/ornament";
import {
	board,
	type Built,
	built,
	type Frame,
	frame,
	joined,
	type Of,
	type P,
	quad,
	type Rgb,
	sheet,
	within,
} from "../house/pieces";
import { type Order, orderOf } from "../landmark/columns";
import type { V } from "../vector";
import { bronze, gilt, marble, metal, smoothStone, type Yard } from "./yard";

/** What can be drawn along a strip, and how wide one of it is for a strip that is 1 high (../../parts/olympus/glsl.ts draws them in this order). */
export const patterns = {
	key: 1.15,
	tongues: 0.62,
	wave: 1.1,
	palmettes: 1.04,
	rosettes: 1.1,
	laurel: 1.5,
	stars: 1,
	scales: 0.8,
} as const;
export type Pattern = keyof typeof patterns;
/** What it is drawn in; gold shines. */
export const inks = ["cream", "gold", "blue", "red", "dark", "grey"] as const;
export type Ink = (typeof inks)[number];
/** Seeds from here on are strips: below are the bands round a jar (../greek-town/craft.ts). */
export const DRAWN = 128;
export const drawn = (pattern: Pattern, ink: Ink, tint: Rgb): Of => ({
	stuff: "tile",
	tint,
	seed: DRAWN + Object.keys(patterns).indexOf(pattern) + 8 * inks.indexOf(ink),
});
const patternOf = ({ seed = DRAWN }: Of) =>
	Object.values(patterns)[(seed - DRAWN) % 8]!;

/** Lays a pattern along a flat strip: a whole number of it, as high as the strip. */
export function strip(
	{ out }: { out: Built },
	f: Frame,
	[x0, x1]: P,
	[y0, y1]: P,
	z: number,
	of: Of,
) {
	if (x1 - x0 < 0.02) return;
	const start = out.grain.length;
	quad(
		out,
		f,
		[
			[x0, y0, z],
			[x1, y0, z],
			[x1, y1, z],
			[x0, y1, z],
		],
		of,
	);
	const wide = patternOf(of);
	const to = Math.max(1, Math.round((x1 - x0) / (y1 - y0) / wide)) * wide;
	for (const [i, v] of [0, 0, to, 0, to, 1, 0, 1].entries())
		out.grain[start + i] = v;
}
/** As a frame that lies on its back: what is upright in it lies on the floor, its top to the back. */
export const flat = (f: Frame, at: V = [0, 0, 0]): Frame => {
	const own = within(f, at);
	return {
		at: own.at,
		x: own.x,
		y: [-own.z[0], -own.z[1], -own.z[2]],
		z: own.y,
	};
};
/** The same round a place on a floor, between two radii. */
export function stripRound(
	{ out, detail }: { out: Built; detail: number },
	f: Frame,
	[x, y, z]: V,
	[r0, r1]: P,
	of: Of,
) {
	const wide = patternOf(of);
	const each = Math.max(
		6,
		Math.round((Math.PI * (r0 + r1)) / (r1 - r0) / wide),
	);
	const many = Math.max(detail ? 48 : 24, detail ? each : 0);
	const at = (r: number, k: number): V => [
		x + r * Math.sin((k / many) * Math.PI * 2),
		y,
		z + r * Math.cos((k / many) * Math.PI * 2),
	];
	for (let k = 0; k < many; k++) {
		const start = out.grain.length;
		// (Its foot is on the inside.)
		quad(out, f, [at(r1, k), at(r1, k + 1), at(r0, k + 1), at(r0, k)], of);
		const [a, b] = [(k / many) * each * wide, ((k + 1) / many) * each * wide];
		for (const [i, v] of [a, 1, b, 1, b, 0, a, 0].entries())
			out.grain[start + i] = v;
	}
}
/** A round floor whose slabs lie as they do about it. */
export function roundFloor(
	{ out }: { out: Built },
	f: Frame,
	[x, y, z]: V,
	r: number,
	of: Of,
) {
	const outline = Array.from({ length: 64 }, (_, k): P => [
		Math.sin((k / 64) * -Math.PI * 2) * r,
		Math.cos((k / 64) * -Math.PI * 2) * r,
	]);
	sheet(out, flat(f, [x, y, z]), outline.toReversed(), [], 0, of);
}
/** Round an oblong on a floor, so wide inwards from its edge. */
export function stripAbout(
	yard: Yard,
	f: Frame,
	[x0, x1]: P,
	[z0, z1]: P,
	wide: number,
	of: Of,
	y = 0.007,
) {
	const [cx, cz, w, d] = [
		(x0 + x1) / 2,
		(z0 + z1) / 2,
		(x1 - x0) / 2,
		(z1 - z0) / 2,
	];
	for (let k = 0; k < 4; k++) {
		const [half, off] = k % 2 ? [d, w] : [w, d];
		const side = flat(within(f, [cx, y, cz], (k * Math.PI) / 2), [0, 0, off]);
		strip(yard, side, [-half, half - wide], [0, wide], 0, of);
	}
}

const same = (a: readonly number[], b: readonly number[], at: number) =>
	b.every((v, i) => Math.abs(a[at + i]! - v) < 1e-6);
/** Something from the Greek town (../greek-town), at another size and in the colours of the house where it stands. */
export function lent(
	yard: Yard,
	f: Frame,
	size: number,
	make: (shape: Built, f: Frame) => void,
) {
	const own = built();
	make(own, frame([0, 0, 0]));
	const { main, second } = yard.dyes;
	const shine = gilt(yard, 0.3, metal(bronze)).tint;
	const instead: [Rgb, Rgb][] = [
		[blue.tint, main],
		[red.tint, second],
		[brass.tint, shine],
		[cream.tint, marble],
		[stone.tint, marble],
	];
	for (let i = 0; i < own.tint.length; i += 3) {
		const to = instead.find(([from]) => same(own.tint, from, i))?.[1];
		if (to) for (let k = 0; k < 3; k++) own.tint[i + k] = to[k]!;
	}
	const by = (v: V): V => [v[0] * size, v[1] * size, v[2] * size];
	// (What a frame makes larger, it makes of a normal too.)
	for (let i = 0; i < own.normal.length; i++) own.normal[i]! /= size;
	joined(yard.out, { at: f.at, x: by(f.x), y: by(f.y), z: by(f.z) }, own);
}

/** Where the beams over a row of columns come forward, over the middle of the columns. */
type Fronts = {
	/** The face under the cornice, its foot; and the cornice itself. */
	under: number;
	edge: number;
	/** At corners the outermost triglyphs stand at the end of the beam: so far on past the middle of the column. */
	past: number;
};
/** Paint over the beams of a row of columns that runs from x0 to x1 (./build.ts, ../landmark/temple.ts), their feet at y. */
export function paintedBeams(
	yard: Yard,
	f: Frame,
	order: Order,
	d: number,
	[x0, x1]: P,
	y: number,
	pitch: number,
	{ under, edge, past }: Fronts,
	eaves: boolean,
) {
	const { out, detail } = yard;
	const { main, second, ink } = yard.dyes;
	const total = orderOf[order].over * d;
	const [a, b, half] = [total * 0.42, total * 0.8, d * 0.43];
	const all: P = [x0 - past, x1 + past];
	const hair = 0.006;
	const gold = gilt(yard, 0.2, metal(bronze));
	const { disc, palm } = face(out, within(f, [0, y, 0]));
	if (order === "doric") {
		strip(
			yard,
			f,
			all,
			[y + a * 0.87, y + a],
			half + d * 0.05 + hair,
			drawn("key", ink, second),
		);
		const many = Math.max(1, Math.round((x1 - x0) / (pitch / 2)));
		const w = d * 0.25;
		const at = (k: number) =>
			k === 0 && past
				? x0 - past + w
				: k === many && past
					? x1 + past - w
					: x0 + ((x1 - x0) * k) / many;
		const [front, back] = [half + d * 0.05 + hair, half - d * 0.02];
		for (let k = 0; k <= many; k++) {
			const x = at(k);
			board(
				out,
				f,
				[x - w, y + a, 0],
				[x + w, y + b, front],
				{ stuff: "paint", tint: main },
				{ but: "bd" },
			);
			if (detail)
				for (const off of [-0.5, 0, 0.5])
					quad(
						out,
						f,
						[
							[x + (off - 0.1) * w, y + a, front + 0.004],
							[x + (off + 0.1) * w, y + a, front + 0.004],
							[x + (off + 0.1) * w, y + b * 0.965, front + 0.004],
							[x + (off - 0.1) * w, y + b * 0.965, front + 0.004],
						],
						{
							stuff: "paint",
							tint: [main[0] * 0.42, main[1] * 0.42, main[2] * 0.42],
						},
					);
			if (k === many || !detail) continue;
			const mid = (x + at(k + 1)) / 2;
			const r = Math.min((at(k + 1) - x) / 2 - w, (b - a) / 2) * 0.76;
			if (detail > 1 && k % 2)
				palm(mid, a + (b - a) * 0.2, back + 0.004, r * 1.7, gold, {
					stuff: "paint",
					tint: second,
				});
			else {
				disc(gold, mid, (a + b) / 2, back, r, d * 0.05);
				disc(
					{ stuff: "paint", tint: second },
					mid,
					(a + b) / 2,
					back + d * 0.04,
					r * 0.42,
					d * 0.03,
				);
			}
		}
		strip(
			yard,
			f,
			all,
			[y + b, y + b + (total - b) * 0.36],
			under + hair,
			drawn("tongues", "cream", main),
		);
	} else {
		strip(
			yard,
			f,
			all,
			[y + a * 0.86, y + a],
			half + d * 0.035 + hair,
			drawn("tongues", ink, second),
		);
		strip(
			yard,
			f,
			all,
			[y + a, y + b * 0.93],
			half - d * 0.03 + hair,
			drawn(yard.own % 2 ? "palmettes" : "laurel", ink, main),
		);
		strip(
			yard,
			f,
			all,
			[y + b * 0.93, y + b],
			half + d * 0.08 + hair,
			drawn("wave", "cream", second),
		);
		quad(
			out,
			f,
			[
				[all[0], y + b, under + hair],
				[all[1], y + b, under + hair],
				[all[1], y + b + (total - b) * 0.36, under + hair],
				[all[0], y + b + (total - b) * 0.36, under + hair],
			],
			{ stuff: "paint", tint: second },
		);
	}
	const [low, high] = [y + b + (total - b) * 0.5, y + total * 0.955];
	strip(
		yard,
		f,
		[x0 - (past ? edge : 0), x1 + (past ? edge : 0)],
		[low, high],
		edge + hair,
		drawn("key", order === "doric" ? "blue" : "red", marble),
	);
	// Along the eaves a palmette at the end of every other row of tiles.
	if (!eaves || detail < 2) return;
	const many = Math.max(2, Math.round((x1 - x0) / (d * 1.25)));
	for (let k = 0; k <= many; k++)
		palm(
			x0 + ((x1 - x0) * k) / many,
			total + d * 0.02,
			edge - d * 0.08,
			d * 0.4,
			smoothStone(marble),
			gold,
		);
}
/** The painted field of a gable with a sun in its middle, its mouldings and what stands on its corners. */
export const paintedGable = (
	yard: Yard,
	f: Frame,
	[x, y, z]: V,
	wide: number,
	rise: number,
) => {
	const size = wide / 18;
	lent(yard, within(f, [x, y, z + 0.012]), size, (shape, own) => {
		gable(shape, own, wide / size, rise / size);
		// (What stands up against the sky is of marble: painted red it would be black there.)
		const { position, tint } = shape;
		const [half, top] = [wide / size / 2, rise / size];
		for (let i = 0; i < tint.length; i += 3)
			if (
				same(tint, red.tint, i) &&
				(position[i + 1]! > top + 0.43 ||
					(Math.abs(position[i]!) > half - 1.4 &&
						Math.abs(position[i + 2]! - 0.23) < 0.004))
			)
				for (let k = 0; k < 3; k++) tint[i + k] = marble[k]!;
	});
};
/** A wall from x0 to x1: a painted foot with a key over it, and a border under its top. */
export function paintedWall(
	yard: Yard,
	f: Frame,
	[x0, x1]: P,
	high: number,
	z = 0,
) {
	const { main, second, ink } = yard.dyes;
	const [foot, band, hair] = [
		Math.min(1.05, high * 0.19),
		Math.min(0.3, high * 0.05),
		0.007,
	];
	quad(
		yard.out,
		f,
		[
			[x0, 0, z + hair],
			[x1, 0, z + hair],
			[x1, foot, z + hair],
			[x0, foot, z + hair],
		],
		{ stuff: "paint", tint: second },
	);
	strip(
		yard,
		f,
		[x0, x1],
		[foot, foot + band],
		z + hair,
		drawn("key", ink, main),
	);
	strip(
		yard,
		f,
		[x0, x1],
		[high - band * 2.6, high - band * 0.8],
		z + hair,
		drawn("palmettes", ink, main),
	);
	strip(
		yard,
		f,
		[x0, x1],
		[high - band * 0.8, high - band * 0.25],
		z + hair,
		drawn("tongues", "cream", second),
	);
}
/** The inner side of a wall, to either side of its middle: coloured marble up to a man's height, and a border far above it. */
export function inlaid(
	yard: Yard,
	f: Frame,
	half: number,
	high: number,
	z = 0.007,
) {
	const { main, second, ink } = yard.dyes;
	const foot = Math.min(2.2, high * 0.3);
	const each = Math.max(1, Math.round(half / 1.1));
	const wide = (2 * half) / each;
	const plain = (
		x0: number,
		x1: number,
		y0: number,
		y1: number,
		by: number,
		of: Of,
	) =>
		quad(
			yard.out,
			f,
			[
				[x0, y0, z + by],
				[x1, y0, z + by],
				[x1, y1, z + by],
				[x0, y1, z + by],
			],
			of,
		);
	plain(-half, half, 0, foot, 0, {
		stuff: "plaster",
		tint: [0.62, 0.6, 0.56],
		seed: 9,
	});
	for (let k = 0; k < each; k++) {
		const x = -half + (k + 0.5) * wide;
		plain(x - wide * 0.4, x + wide * 0.4, foot * 0.16, foot * 0.86, 0.004, {
			stuff: "plaster",
			tint: k % 2 ? [0.55, 0.42, 0.37] : [0.38, 0.43, 0.42],
			seed: k,
		});
		plain(x - wide * 0.34, x + wide * 0.34, foot * 0.2, foot * 0.82, 0.007, {
			stuff: "plaster",
			tint: k % 2 ? [0.47, 0.335, 0.295] : [0.3, 0.36, 0.36],
			seed: k + 40,
		});
	}
	strip(
		yard,
		f,
		[-half, half],
		[foot, foot + high * 0.035],
		z + 0.004,
		drawn("key", ink, main),
	);
	strip(
		yard,
		f,
		[-half, half],
		[high * 0.86, high * 0.95],
		z,
		drawn("palmettes", ink, main),
	);
	strip(
		yard,
		f,
		[-half, half],
		[high * 0.835, high * 0.86],
		z,
		drawn("tongues", "cream", second),
	);
}
