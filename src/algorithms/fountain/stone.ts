import {
	board,
	built,
	frame,
	quad,
	turned,
	toned,
	type Built,
	type Of,
	type P,
	type Rgb,
} from "../house/pieces";
import { rounds, solid, spun } from "../solid";
import { stuffs } from "../house/stuffs";
import { add, type V } from "../vector";
import { randomOf } from "../random";
import { type Circuit, type Edge, pointOn, polar, receive, tau } from "./water";

export type Figure = {
	name:
		| "angel"
		| "horse"
		| "ocean"
		| "lion"
		| "abundance"
		| "health"
		| "reins"
		| "conch"
		| "sheaf"
		| "laurel"
		| "charger"
		| "river";
	foot: V;
	size: number;
	turn: number;
	colour: Rgb;
};
export const bronze: Of = { stuff: "iron", tint: [0.188, 0.349, 0.294] };
export const brass: Of = { stuff: "iron", tint: [0.631, 0.476, 0.249] };
export const dark: Of = { stuff: "iron", tint: [0.096, 0.124, 0.13] };
export const ivory: Of = { stuff: "concrete", tint: [0.824, 0.786, 0.666] };
export const origin = frame([0, 0, 0]);
export type Work = Circuit & {
	body: Built;
	figures: Figure[];
	stone: Of;
	rim: Of;
	seed: number;
};
export function workshop(seed: number, material: string): Work {
	const tint: Rgb =
		material === "rose"
			? [0.694, 0.473, 0.396]
			: material === "slate"
				? [0.318, 0.356, 0.366]
				: [0.708, 0.65, 0.536];
	return {
		body: built(),
		seed,
		figures: [],
		pools: [],
		streams: [],
		stone: { stuff: "ashlar", tint },
		rim: { stuff: "concrete", tint: toned(tint, 1.14) },
	};
}
export function block(
	out: Work,
	x: number,
	z: number,
	bottom: number,
	top: number,
	w: number,
	d: number,
	of = out.stone,
) {
	board(
		out.body,
		origin,
		[x - w / 2, bottom, z - d / 2],
		[x + w / 2, top, z + d / 2],
		of,
	);
}
export function wheel(w: Work, at: V, rows: readonly P[], of: Of, sides = 56) {
	turned(w.body, origin, at, rows, of, sides);
}
export function append(
	out: Built,
	at: V,
	shape: {
		position: ArrayLike<number>;
		normal: ArrayLike<number>;
		index: ArrayLike<number>;
	},
	of: Of,
	ratio = 1,
) {
	const start = out.position.length / 3;
	for (let i = 0; i < shape.position.length; i += 3) {
		const x = shape.position[i]! * ratio,
			y = shape.position[i + 1]! * ratio,
			z = shape.position[i + 2]! * ratio;
		out.position.push(x + at[0], y + at[1], z + at[2]);
		out.normal.push(
			shape.normal[i]!,
			shape.normal[i + 1]!,
			shape.normal[i + 2]!,
		);
		out.look.push(stuffs.indexOf(of.stuff), of.seed ?? 0, 255);
		out.tint.push(...of.tint);
		out.grain.push(x + 0.73 * z, y);
	}
	for (let i = 0; i < shape.index.length; i++)
		out.index.push(shape.index[i]! + start);
}
// Mouldings keep their edges at a close focus.
export function mould(
	w: Work,
	at: V,
	rows: readonly (readonly [number, number, number?])[],
	of: Of,
	sides = 72,
) {
	const s = solid();
	spun(s, rounds(rows), sides);
	append(w.body, at, s, of);
}
export function socket(w: Work, at: V, r: number) {
	wheel(
		w,
		at,
		[
			[r * 1.35, -r * 1.8],
			[r * 1.35, -r * 0.55],
			[r * 1.55, -r * 0.3],
			[r * 1.55, 0],
			[r * 0.92, 0],
			[r * 0.92, -r],
		],
		brass,
		14,
	);
	wheel(
		w,
		at,
		[
			[r, -r * 0.2],
			[0, -r * 0.2],
		],
		dark,
		14,
	);
}
/** Rings follow one common contour for the pool lining, joints, coping and water. */
export function basin(
	w: Work,
	at: V,
	rx: number,
	rz: number,
	shape: Edge,
	lip: number,
	hole = 0,
) {
	const water = receive(w, at, rx, rz, shape, hole);
	// The basin has its own lining and drains, independent of the host's paving.
	const nFloor = 192;
	for (let i = 0; i < nFloor; i++) {
		const a = (i * tau) / nFloor,
			b = ((i + 1) * tau) / nFloor;
		const floor = (u: number, t: number): V => {
			const [x, , z] = pointOn(water, u, t);
			return [x, 0.016, z];
		};
		quad(
			w.body,
			origin,
			[floor(a, 0.004), floor(a, 1), floor(b, 1), floor(b, 0.004)],
			{ stuff: "concrete", tint: [0.285, 0.417, 0.375] },
		);
	}
	for (const side of [-1, 1]) {
		const x = at[0] + side * 0.71 * rx,
			d = 0.029 * Math.min(rx, rz);
		wheel(
			w,
			[x, 0.016, at[2]],
			[
				[d * 1.1, 0],
				[d, 0.008],
				[0, 0.008],
			],
			dark,
			24,
		);
		for (let j = -3; j <= 3; j++)
			block(
				w,
				x + j * 0.24 * d,
				at[2],
				0.024,
				0.027,
				d * 0.071,
				d * (1.91 - 0.09 * j * j),
				bronze,
			);
	}
	const h = at[1],
		relief = Math.min(lip * 0.28, h * 0.16);
	const a = (r: number, y: number, t: number): V => {
		const [x, , z] = pointOn({ ...water, rx: rx + r, rz: rz + r }, t);
		return [x, y, z];
	};
	const rows: P[] = [
		[lip * 0.92, 0],
		[lip * 0.92, h * 0.17],
		[lip * 0.79, h * 0.25],
		[lip * 0.79, h + 0.022],
		[lip, h + 0.045],
		[lip, h + 0.06 + relief * 0.45],
		[lip * 0.91, h + 0.064 + relief],
		[lip * 0.075, h + 0.064 + relief],
		[0, h + 0.048],
		[0, 0.015],
	];
	const n = shape === "square" ? 8 : shape === "octagon" ? 8 : 48;
	const splits = shape === "round" || shape === "petal" ? 4 : 1;
	const random = randomOf(w.seed, 113);
	for (let i = 0; i < n; i++) {
		const tint = toned(w.rim.tint, 0.89 + 0.11 * random());
		const start = ((i + (shape === "octagon" ? 0.5 : 0)) * tau) / n;
		for (let j = 0; j < splits; j++) {
			const left = start + (j * tau) / (n * splits),
				right = left + tau / (n * splits);
			for (let k = 1; k < rows.length; k++) {
				const [r0, y0] = rows[k - 1]!,
					[r1, y1] = rows[k]!;
				const face: Of =
					k < 4
						? w.stone
						: k === 9
							? { stuff: "concrete", tint: toned(tint, 0.58) }
							: { stuff: "concrete", tint, seed: i };
				const tile = (u: number, v: number, of: Of) =>
					quad(
						w.body,
						origin,
						[a(r0, y0, u), a(r0, y0, v), a(r1, y1, v), a(r1, y1, u)],
						of,
					);
				const seam = j === 0 && k >= 4 ? 0.006 / rx : 0;
				if (seam)
					tile(left, left + seam, {
						stuff: "concrete",
						tint: toned(tint, 0.47),
					});
				tile(left + seam, right, face);
			}
		}
	}
	return water;
}
export function flutes(w: Work, base: V, r: number, h: number, of: Of, n = 24) {
	for (let j = 0; j < n; j++) {
		const u = add(base, polar(r, 0, (j * tau) / n));
		const t = (r * 2) / n;
		wheel(
			w,
			u,
			[
				[0.16 * t, 0],
				[t, h * 0.077],
				[t, h * 0.94],
				[0.1 * t, h],
			],
			of,
			7,
		);
	}
}
export function stem(w: Work, at: V, r: number, h: number, metal = false) {
	const face = metal ? bronze : w.stone;
	mould(
		w,
		at,
		[
			[0, 0],
			[1.49 * r, 0],
			[1.49 * r, 0.091 * h],
			[1.15 * r, 0.158 * h],
			[1.21 * r, 0.215 * h],
			[0.95 * r, 0.29 * h],
			[0.75 * r, 0.76 * h],
			[r, 0.83 * h],
			[1.37 * r, 0.92 * h],
			[1.37 * r, h],
			[0, h],
		],
		face,
		44,
	);
	for (const y of [0.207, 0.83]) {
		const a = y < 0.3 ? 1.208 : 1.09;
		wheel(
			w,
			add(at, [0, y * h, 0]),
			[
				[r * a * 0.91, -0.035 * h],
				[r * a * 1.06, -0.01 * h],
				[r * a * 1.06, 0.018 * h],
				[r * a * 0.91, 0.046 * h],
			],
			metal ? brass : w.rim,
			40,
		);
	}
	flutes(w, add(at, [0, 0.225 * h, 0]), r * 0.832, h * 0.56, face, 20);
}
