/**
 * What the city is put together from: heavy stones that lean back, with their corners cut off, in three colours; bands of metal
 * no wider than a hand; and what is cut into all that. A plan is a convex outline seen from above, x to the right and z towards
 * the viewer, that goes round to the left from its front side.
 */
import {
	type Built,
	corner,
	type Frame,
	frame,
	type Of,
	type P,
	point,
	quad,
	type Rgb,
	sheet,
	turned,
	way,
} from "../house/pieces";
import { add, cross, length, scale, sub, unit, type V } from "../vector";

export type { Built, Frame, Of, P, Rgb, V };
/**
 * What all of the city's builders are told: the metal of its bands, if there is any, how much of the rings' walls is
 * under plates of it (from 0 to 1), and how much water runs and how much grows.
 */
export type Look = { band?: Rgb; clad: number; flow: number; green: number };
export { corner as corner_, frame, point, turned };

/** The city's three stones, as they come out of the ground under it. */
export const WHITE: Rgb = [0.75, 0.712, 0.635];
/** What is underfoot has been walked on. */
export const PAVED_: Rgb = [0.645, 0.605, 0.535];
export const BLACK: Rgb = [0.352, 0.355, 0.355];
export const RED: Rgb = [0.535, 0.412, 0.362];
/** The metals of its three walls, from the outer one in. */
export const BRONZE: Rgb = [0.5, 0.405, 0.265];
export const TIN: Rgb = [0.6, 0.605, 0.595];
export const ORICHALCUM: Rgb = [0.64, 0.415, 0.285];
export const WOOD: Rgb = [0.4, 0.31, 0.225];

/** How large the stones of a wall are, by their seed's rest over 4: 0.9, 1.5 and 2.6 metres long, and one that is all of a piece. */
export type Size = 0 | 1 | 2 | 3;
export const cut = (tint: Rgb, size: Size = 1, own = 0): Of => ({
	stuff: "ashlar",
	tint,
	seed: ((own * 4) % 252) + size,
});
/** Rubbed smooth, with no joint in it. */
export const smooth = (tint: Rgb, own = 0): Of => ({
	stuff: "plaster",
	tint,
	seed: own % 256,
});
/** Underfoot: large slabs, small ones, and what is laid between them. */
export const slabs = (tint: Rgb = PAVED_, small = false): Of => ({
	stuff: "paving",
	tint,
	seed: small ? 0 : 128,
});
export const metal = (tint: Rgb = BRONZE): Of => ({ stuff: "iron", tint });
export const timber: Of = { stuff: "timber", tint: WOOD };
export const dark: Of = { stuff: "dark", tint: [0.075, 0.08, 0.085] };
/** A thin slab of pale stone that light comes through. */
export const pane = (own = 0): Of => ({
	stuff: "paper",
	tint: [0.66, 0.6, 0.48],
	seed: own % 256,
});
/** Cloth; `sign`: 0 plain, 1 in stripes, and from 2 up with a mark on it, about where its grain is 0. */
export const cloth = (tint: Rgb, sign = 0): Of => ({
	stuff: "cloth",
	tint,
	seed: sign,
});
/** What gives light: a lamp under a roof, which burns by day too; and one in the open, lit when it gets dark. */
export const glow = (open = false): Of => ({
	stuff: "lamp",
	tint: [0.95, 0.8, 0.56],
	seed: open ? 1 : 0,
});

/** The outline of a block, its corners cut off by so much. */
export const block = (w: number, d: number, c = 0.35, x = 0, z = 0): P[] => {
	const [a, b] = [w / 2, d / 2];
	return [
		[x - a + c, z + b],
		[x + a - c, z + b],
		[x + a, z + b - c],
		[x + a, z - b + c],
		[x + a - c, z - b],
		[x - a + c, z - b],
		[x - a, z - b + c],
		[x - a, z + b - c],
	];
};
/** The sides of `block`, by their number. */
export const FRONT = 0;
export const RIGHT = 2;
export const BACK = 4;
export const LEFT = 6;

const at = <T>(list: readonly T[], k: number) =>
	list[(k + list.length) % list.length]!;
/** An outline so much wider on all its sides. */
export function wider(outline: readonly P[], by: number): P[] {
	const out = outline.map((p, k) => {
		const q = at(outline, k + 1);
		const far = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
		return [-(q[1] - p[1]) / far, (q[0] - p[0]) / far] as const;
	});
	return outline.map((p, k) => {
		const [a, b] = [at(out, k - 1), at(out, k)];
		const much = by / Math.max(0.2, 1 + a[0] * b[0] + a[1] * b[1]);
		return [p[0] + (a[0] + b[0]) * much, p[1] + (a[1] + b[1]) * much];
	});
}
/** An outline on a wall, y up, widened; `legs`: what stands on the ground stays on it. */
export function rimmed(hole: readonly P[], by: number, legs = false): P[] {
	const low = Math.min(...hole.map(([, y]) => y));
	return wider(
		hole.map(([x, y]) => [x, -y]),
		by,
	).map(([x, y]) => [x, legs ? Math.max(low, -y) : -y]);
}

/** One step up the side of something: how far out it is there, how high, and what the side is of up to there. */
export type Row = readonly [out: number, y: number, of?: Of];
/** A thing with sides all round, by the steps up them. `but`: sides that are left out, wholly or between two of the rows. */
export function risen(
	out: Built,
	f: Frame,
	outline: readonly P[],
	rows: readonly Row[],
	{
		but,
		lid,
		open = 1,
	}: {
		but?: (side: number, row: number) => boolean;
		lid?: Of;
		open?: number;
	} = {},
) {
	const rings = rows.map(([o]) => wider(outline, o));
	const run = [0];
	outline.forEach((p, k) => {
		const q = at(outline, k + 1);
		run.push(run[k]! + Math.hypot(q[0] - p[0], q[1] - p[1]));
	});
	for (let i = 1; i < rows.length; i++) {
		const [, y0] = rows[i - 1]!;
		const [, y1, of] = rows[i]!;
		if (!of) continue;
		for (let k = 0; k < outline.length; k++) {
			if (but?.(k, i)) continue;
			const [a, b] = [rings[i - 1]![k]!, at(rings[i - 1]!, k + 1)];
			const [c, d] = [at(rings[i]!, k + 1), rings[i]![k]!];
			if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-4) continue;
			quad(
				out,
				f,
				[
					[a[0], y0, a[1]],
					[b[0], y0, b[1]],
					[c[0], y1, c[1]],
					[d[0], y1, d[1]],
				],
				of,
				{ from: [run[k]!, y0], open: [open, open, 1, 1] },
			);
		}
	}
	if (lid) flat(out, f, rings.at(-1)!, rows.at(-1)![1], lid);
}
/** A level face over an outline, seen from above. */
export function flat(
	out: Built,
	f: Frame,
	outline: readonly P[],
	y: number,
	of: Of,
	open = 1,
) {
	const own = outline.map(([x, z]) =>
		corner(out, f, [x, y, z], [0, 1, 0], of, [x, z], open),
	);
	for (let k = 1; k < own.length - 1; k++)
		out.index.push(own[0]!, own[k]!, own[k + 1]!);
}
/** A side of something risen, to work on: x along it from its middle, y up its slope, z out of it. */
export type Side = { f: Frame; low: number; top: number; high: number };
export function sideOf(
	f: Frame,
	outline: readonly P[],
	k: number,
	from: Row,
	to: Row,
): Side {
	const [lower, upper] = [wider(outline, from[0]), wider(outline, to[0])];
	const put = ([x, z]: P, y: number): V => [x, y, z];
	const [a, b] = [put(lower[k]!, from[1]), put(at(lower, k + 1), from[1])];
	const [c, d] = [put(at(upper, k + 1), to[1]), put(upper[k]!, to[1])];
	const middle = scale(add(a, b), 0.5);
	const over = scale(add(c, d), 0.5);
	const [x, y] = [unit(sub(b, a)), unit(sub(over, middle))];
	return {
		f: {
			at: point(f, middle),
			x: way(f, x),
			y: way(f, y),
			z: way(f, cross(x, y)),
		},
		low: length(sub(b, a)) / 2,
		top: length(sub(c, d)) / 2,
		high: length(sub(over, middle)),
	};
}
/** An opening with its upper corners cut off; `in_`: so much narrower above than below, on each side. */
export const opening = (
	x: number,
	y: number,
	w: number,
	h: number,
	c = 0.18,
	in_ = 0,
): P[] => {
	const [a, b] = [w / 2, w / 2 - in_];
	const at_ = (up: number) => a + (b - a) * (up / h);
	return [
		[x - a, y],
		[x + a, y],
		[x + at_(h - c), y + h - c],
		[x + b - c, y + h],
		[x - b + c, y + h],
		[x - at_(h - c), y + h - c],
	];
};
export type Hole = {
	line: readonly P[];
	deep: number;
	/** What closes it at the back; nothing, if it is open to what lies behind. */
	back?: Of;
	/** What its sides are of, if not of the wall's stone; and how much of the light finds its way in. */
	sides?: Of;
	open?: number;
};
/** A side with holes in it. */
export function pierced(
	out: Built,
	{ f, low, top, high }: Side,
	holes: readonly Hole[],
	of: Of,
) {
	sheet(
		out,
		f,
		[
			[-low, 0],
			[low, 0],
			[top, high],
			[-top, high],
		],
		holes.map(({ line }) => line),
		0,
		of,
	);
	for (const hole of holes) sunk(out, f, hole, of);
}
/** The sides and the back of a hole in a face. */
export function sunk(
	out: Built,
	f: Frame,
	{ line, deep, back, sides, open = 0.35 }: Hole,
	of: Of,
) {
	line.forEach(([x, y], k) => {
		const [u, v] = at(line, k + 1);
		quad(
			out,
			f,
			[
				[x, y, 0],
				[u, v, 0],
				[u, v, -deep],
				[x, y, -deep],
			],
			sides ?? of,
			{ open: [1, 1, open, open] },
		);
	});
	if (back) plate(out, f, line, -deep, back, open);
}
/** A flat face on a wall, `z` out of it. */
export function plate(
	out: Built,
	f: Frame,
	line: readonly P[],
	z: number,
	of: Of,
	open = 1,
) {
	const own = line.map(([x, y]) =>
		corner(out, f, [x, y, z], [0, 0, 1], of, [x, y], open),
	);
	for (let k = 1; k < own.length - 1; k++)
		out.index.push(own[0]!, own[k]!, own[k + 1]!);
}
/** A stone that is set on a wall: it stands so far out of it. */
export function raised(
	out: Built,
	f: Frame,
	line: readonly P[],
	thick: number,
	of: Of,
	sides: Of = of,
	from = 0,
) {
	plate(out, f, line, from + thick, of);
	line.forEach(([x, y], k) => {
		const [u, v] = at(line, k + 1);
		quad(
			out,
			f,
			[
				[x, y, from],
				[u, v, from],
				[u, v, from + thick],
				[x, y, from + thick],
			],
			sides,
			{ open: [0.7, 0.7, 1, 1] },
		);
	});
}
/** A band round an opening; `legs`: it stands on the ground on both sides, and is open below. */
export function rim(
	out: Built,
	f: Frame,
	hole: readonly P[],
	wide: number,
	proud: number,
	of: Of,
	legs = false,
	foot = 0,
) {
	const outer = rimmed(hole, wide, legs);
	hole.forEach((a, k) => {
		if (legs && k === 0) return;
		const [b, c, d] = [at(hole, k + 1), at(outer, k + 1), outer[k]!];
		quad(
			out,
			f,
			[
				[...d, proud],
				[...c, proud],
				[...b, proud],
				[...a, proud],
			],
			of,
		);
		quad(
			out,
			f,
			[
				[...d, foot],
				[...c, foot],
				[...c, proud],
				[...d, proud],
			],
			of,
			{ open: [0.7, 0.7, 1, 1] },
		);
		quad(
			out,
			f,
			[
				[...a, proud],
				[...b, proud],
				[...b, foot],
				[...a, foot],
			],
			of,
		);
	});
}
/** The city's sign: its three rings of land, and the way in from the sea. */
export function sign(
	out: Built,
	f: Frame,
	[x, y]: P,
	r: number,
	of: Of,
	z = 0.03,
	sides = 20,
) {
	for (const [from, to] of [
		[0.0, 0.2],
		[0.36, 0.56],
		[0.74, 1],
	] as const) {
		const gap = from ? Math.min(0.5, 0.1 / ((from + to) / 2)) : 0;
		for (let k = 0; k < sides; k++) {
			const angle = (i: number) =>
				-Math.PI / 2 + gap + ((2 * Math.PI - 2 * gap) * i) / sides;
			const on = (i: number, far: number): V => [
				x + Math.cos(angle(i)) * r * far,
				y + Math.sin(angle(i)) * r * far,
				z,
			];
			quad(
				out,
				f,
				[
					on(k, to),
					on(k + 1, to),
					on(k + 1, from || 0.001),
					on(k, from || 0.001),
				],
				of,
			);
		}
	}
}

/** A row of breaking waves in relief, from `x0` to `x1` along a wall, so high over `y`. */
export function waves(
	out: Built,
	f: Frame,
	[x0, x1]: P,
	y: number,
	h: number,
	of: Of,
	thick = 0.035,
) {
	const many = Math.max(1, Math.round((x1 - x0) / (h * 1.55)));
	const w = (x1 - x0) / many;
	for (let k = 0; k < many; k++) {
		const x = x0 + k * w;
		raised(
			out,
			f,
			[
				[x, y],
				[x + w, y],
				[x + w * 0.86, y + h * 0.46],
				[x + w * 0.56, y + h],
				[x + w * 0.27, y + h * 0.72],
			],
			thick,
			of,
		);
		raised(
			out,
			f,
			[
				[x + w * 0.56, y + h],
				[x + w * 0.27, y + h * 0.72],
				[x + w * 0.1, y + h * 0.78],
				[x + w * 0.26, y + h * 0.98],
			].toReversed() as unknown as P[],
			thick,
			of,
		);
	}
	raised(
		out,
		f,
		[
			[x0, y - h * 0.24],
			[x1, y - h * 0.24],
			[x1, y - h * 0.08],
			[x0, y - h * 0.08],
		],
		thick,
		of,
	);
}
export type Chance = () => number;
/** One leaf, its two halves flat: from `foot` along `to`, `wide` across. Light falls on it as on the whole bush. */
export function leaf(
	out: Built,
	f: Frame,
	foot: V,
	to: V,
	wide: number,
	normal: V,
	of: Of,
) {
	const long = length(to);
	const side = scale(unit(cross(to, normal)), wide / 2);
	const half = add(foot, scale(to, 0.45));
	const own = [foot, add(half, side), add(foot, to), sub(half, side)].map(
		(p, k) =>
			corner(
				out,
				f,
				p,
				unit(normal),
				of,
				[[0, 0.5, 0, -0.5][k]!, [0, 0.45, 1, 0.45][k]! * long],
				[0.55, 0.9, 1, 0.9][k],
			),
	) as [number, number, number, number];
	out.index.push(own[0], own[1], own[2], own[0], own[2], own[3]);
}
const greens: readonly Rgb[] = [
	[0.27, 0.335, 0.205],
	[0.32, 0.375, 0.235],
	[0.235, 0.305, 0.2],
	[0.375, 0.405, 0.285],
];
const petals: readonly Rgb[] = [
	[0.62, 0.36, 0.4],
	[0.7, 0.62, 0.55],
	[0.58, 0.42, 0.55],
];
export const leafy = (chance: Chance, tone = 0): Of => ({
	stuff: "leaves",
	tint: greens[(tone + Math.floor(chance() * 1.6)) % greens.length]!,
	seed: Math.floor(chance() * 256),
});
/** A bush over `foot`: a dome of leaves, some of them in flower. */
export function bush(
	out: Built,
	f: Frame,
	foot: V,
	{
		r,
		h,
		many,
		tone = 0,
		flowers = 0,
		long = 0.12,
	}: {
		r: number;
		h: number;
		many: number;
		tone?: number;
		flowers?: number;
		long?: number;
	},
	chance: Chance,
) {
	for (let k = 0; k < many; k++) {
		const turn = k * 2.39996 + chance();
		const up = (k + 0.5) / many;
		const far = r * Math.sqrt(1 - up * up * 0.92) * (0.62 + 0.38 * chance());
		const out_: V = [Math.cos(turn), 0.35 + up * 1.4, Math.sin(turn)];
		const p = add(foot, [
			Math.cos(turn) * far * 0.8,
			h * up * (0.75 + 0.3 * chance()),
			Math.sin(turn) * far * 0.8,
		]);
		const to = scale(
			unit(add(out_, [chance() - 0.5, chance() - 0.35, chance() - 0.5], 0.9)),
			long * (0.7 + 0.7 * chance()),
		);
		const petal = chance() < flowers;
		leaf(
			out,
			f,
			p,
			to,
			long * (petal ? 0.6 : 0.42),
			unit(out_),
			petal
				? {
						stuff: "leaves",
						tint: petals[Math.floor(chance() * petals.length)]!,
						seed: 0,
					}
				: leafy(chance, tone),
		);
	}
}
/** What hangs down from an edge: from `from`, so far, in front of a wall that looks along `off`. */
export function vine(
	out: Built,
	f: Frame,
	from: V,
	long: number,
	chance: Chance,
	off: V = [0, 0, 1],
	tone = 0,
) {
	const across = unit(cross([0, 1, 0], off));
	let sway = 0;
	for (let down = 0; down < long; down += 0.034 + 0.02 * chance()) {
		sway += (chance() - 0.5) * 0.09;
		const thin = 1 - 0.55 * (down / long);
		const p = add(
			add(from, across, sway),
			add(scale(off, 0.05 + 0.07 * chance()), [0, -down, 0]),
		);
		const to = add(
			add(scale(across, (chance() - 0.5) * 0.19), off, 0.04 + 0.05 * chance()),
			[0, -0.03 - 0.06 * chance(), 0],
		);
		leaf(
			out,
			f,
			p,
			scale(to, 0.65 + 0.5 * thin),
			0.065 * (0.65 + 0.5 * thin),
			unit(add(off, [0, 0.45, 0])),
			leafy(chance, tone),
		);
	}
}
/** A row of vines along an edge from `a` to `b`, some of it bare. */
export function trailing(
	out: Built,
	f: Frame,
	a: V,
	b: V,
	long: number,
	chance: Chance,
	off: V = [0, 0, 1],
	thick = 1,
) {
	const far = length(sub(b, a));
	const tone = Math.floor(chance() * 4);
	for (let s = 0.1; s < far - 0.1; s += (0.09 + 0.11 * chance()) / thick)
		vine(
			out,
			f,
			add(a, scale(sub(b, a), s / far)),
			long *
				(0.35 +
					0.75 * chance() * chance() +
					0.25 * Math.sin(s * 2.1 + tone) ** 2),
			chance,
			off,
			tone,
		);
}
