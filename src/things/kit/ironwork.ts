/** What machines of iron have in common: hoops, spokes, bearings and pieces set round a shaft. The shafts lie along x. Metres, +y up. */
import {
	block,
	plate,
	post,
	raised,
	rounds,
	type Solid,
	solid,
	spun,
} from "../../algorithms/solid";
import type { V } from "../../algorithms/vector";
import { typeset } from "./typeset";

type Axes = readonly [V, V, V];
const SAME: Axes = [
	[1, 0, 0],
	[0, 1, 0],
	[0, 0, 1],
];
/** Puts a piece into a box, somewhere else and turned: `axes` are where its own x, y and z go. */
export function laid(
	out: Solid,
	piece: {
		position: ArrayLike<number>;
		normal: ArrayLike<number>;
		index: ArrayLike<number>;
	},
	at: V,
	[x, y, z]: Axes = SAME,
) {
	const first = out.position.length / 3;
	const { position, normal } = piece;
	// (Written out corner by corner: a toothed wheel has thousands of them.)
	for (let i = 0; i < position.length; i += 3) {
		const [a, b, c] = [position[i]!, position[i + 1]!, position[i + 2]!];
		const [l, m, n] = [normal[i]!, normal[i + 1]!, normal[i + 2]!];
		out.position.push(
			at[0] + (a * x[0] + b * y[0] + c * z[0]),
			at[1] + (a * x[1] + b * y[1] + c * z[1]),
			at[2] + (a * x[2] + b * y[2] + c * z[2]),
		);
		out.normal.push(
			l * x[0] + m * y[0] + n * z[0],
			l * x[1] + m * y[1] + n * z[1],
			l * x[2] + m * y[2] + n * z[2],
		);
	}
	for (let i = 0; i < piece.index.length; i++)
		out.index.push(first + piece.index[i]!);
}
/** Turned about x, by the right hand. */
export const about = (angle: number): Axes => [
	[1, 0, 0],
	[0, Math.cos(angle), Math.sin(angle)],
	[0, -Math.sin(angle), Math.cos(angle)],
];
/** What is made upright, its y along x. */
export const LYING: Axes = [
	[0, 0, 1],
	[1, 0, 0],
	[0, 1, 0],
];
/** The same piece so many times round a shaft through y = z = 0. */
export function set(out: Solid, piece: Solid, many: number, from = 0) {
	for (let i = 0; i < many; i++)
		laid(out, piece, [0, 0, 0], about(from + (i / many) * 2 * Math.PI));
}
/** A flat ring round the shaft, `near` to `far` from it and from one place along x to another. */
export function hoop(
	out: Solid,
	[near, far]: readonly [number, number],
	[from, to]: readonly [number, number],
	sides = 48,
	round = 0,
) {
	const own = solid();
	const middle = (from + to) / 2;
	spun(
		own,
		rounds(
			[
				[far, middle],
				[far, to, round],
				[near, to],
				[near, from],
				[far, from, round],
				[far, middle],
			],
			2,
		),
		sides,
	);
	laid(out, own, [0, 0, 0], LYING);
}
/** A round bar or a boss on the shaft, so thick from one place along x to another. */
export const shaft = (
	out: Solid,
	thick: number,
	[from, to]: readonly [number, number],
	sides = 20,
	[y, z]: readonly [number, number] = [0, 0],
) =>
	post(out, [from, y, z], [to, y, z], [thick, thick], {
		sides,
		bevel: Math.min(0.008, (to - from) / 6, thick / 8),
	});
/** A cast spoke with a rib along its back, upright from `near` to `far`: broad at the shaft. */
export function spoke(
	out: Solid,
	[near, far]: readonly [number, number],
	broad: number,
	thick: number,
) {
	plate(
		out,
		[
			[-broad / 2, near],
			[broad / 2, near],
			[broad * 0.36, far],
			[-broad * 0.36, far],
		],
		"x",
		[-thick / 2, thick / 2],
	);
	plate(
		out,
		[
			[-broad * 0.12, near],
			[broad * 0.12, near],
			[broad * 0.1, far],
			[-broad * 0.1, far],
		],
		"x",
		[-thick * 1.15, thick * 1.15],
	);
}
/** A bearing under a shaft at `at`: a foot that stands `high` below its middle, a round cap over it and four bolts. */
export function bearing(
	out: Solid,
	[x, y, z]: V,
	thick: number,
	long: number,
	high: number,
) {
	const half = long / 2;
	const far = thick * 0.95;
	block(
		out,
		[x - half * 1.15, y - high, z - far * 1.75],
		[x + half * 1.15, y - high + thick * 0.3, z + far * 1.75],
		0.006,
	);
	plate(
		out,
		[
			[z - far * 1.25, y - high + thick * 0.25],
			[z + far * 1.25, y - high + thick * 0.25],
			[z + far * 1.05, y],
			...Array.from({ length: 9 }, (_, i): [number, number] => {
				const a = ((i + 1) / 10) * Math.PI;
				return [z + Math.cos(a) * far, y + Math.sin(a) * far];
			}),
			[z - far * 1.05, y],
		],
		"x",
		[x - half, x + half],
	);
	for (const s of [-1, 1])
		for (const e of [-1, 1])
			post(
				out,
				[x + e * half * 0.62, y - thick * 0.1, z + s * far * 1.12],
				[x + e * half * 0.62, y + thick * 0.62, z + s * far * 1.12],
				[thick * 0.26, thick * 0.26],
				{ sides: 6, bevel: 0.002 },
			);
}
/** The heads of rivets or bolts, on places of a face that looks along `out`. */
export function rivets(
	out: Solid,
	places: readonly V[],
	look: V,
	wide = 0.032,
) {
	for (const [x, y, z] of places)
		post(
			out,
			[x, y, z],
			[
				x + look[0] * wide * 0.5,
				y + look[1] * wide * 0.5,
				z + look[2] * wide * 0.5,
			],
			[wide, wide * 0.55],
			{ sides: 6, bevel: 0 },
		);
}
/** Cast words on a plate that looks along +z, about a middle and within so much of it: Latin letters, in rows. */
export function raisedWords(
	out: Solid,
	words: string,
	[x, y, z]: V,
	[wide, high]: readonly [number, number],
	thick: number,
) {
	const { drawings } = typeset({
		words,
		font: "poster",
		weight: 0,
		slant: 0,
		stretch: 1,
		spacing: 0.08,
		rows: 1,
		align: "middle",
		curve: 0,
	});
	const all = drawings.flat(2);
	if (!all.length) return;
	const span = (k: 0 | 1) => {
		const own = all.map((place) => place[k]);
		return [Math.min(...own), Math.max(...own)] as const;
	};
	const [[left, right], [low, top]] = [span(0), span(1)];
	const each = Math.min(wide / (right - left), high / (top - low));
	const own = solid();
	for (const rings of drawings)
		raised(
			own,
			rings.map((ring) =>
				ring.map(([u, v]) => [
					(u - (left + right) / 2) * each,
					(v - (low + top) / 2) * each,
				]),
			),
			[0, thick],
			{ flush: true },
		);
	laid(out, own, [x, y, z]);
}
