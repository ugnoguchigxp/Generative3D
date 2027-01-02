/** What a sculptor made: surfaces that swell and sink, each a function of two numbers, smooth all over. */
import {
	bar,
	board,
	type Built,
	corner,
	type Frame,
	type Of,
	type P,
	turned,
	within,
} from "../house/pieces";
import { rounded, swept } from "../house/swept";
import { cross, unit, type V } from "../vector";
import {
	bronze,
	gilt,
	gold,
	marble,
	metal,
	smoothStone,
	stands,
	verdigris,
	type Yard,
} from "./yard";
import { thrown } from "./furnish";

const bump = (x: number, wide: number) => Math.exp(-((x / wide) ** 2));
const between = (low: number, high: number, x: number) => {
	const t = Math.min(1, Math.max(0, (x - low) / (high - low)));
	return t * t * (3 - 2 * t);
};
/** Seen from where u runs to the right and v up; `both`: from behind as well; `round`: its sides meet. */
export function modelled(
	out: Built,
	f: Frame,
	of: Of,
	at: (u: number, v: number) => V,
	[across, up]: P,
	{ both = false, round = false } = {},
) {
	const spots = Array.from({ length: up + 1 }, (_, j) =>
		Array.from({ length: across + 1 }, (_, i) => at(i / across, j / up)),
	);
	const spot = (i: number, j: number) =>
		spots[Math.min(up, Math.max(0, j))]![
			round ? (i + across) % across : Math.min(across, Math.max(0, i))
		]!;
	const less = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
	for (const side of both ? [1, -1] : [1]) {
		const first = out.position.length / 3;
		for (let j = 0; j <= up; j++)
			for (let i = 0; i <= across; i++) {
				const n = cross(
					less(spot(i + 1, j), spot(i - 1, j)),
					less(spot(i, j + 1), spot(i, j - 1)),
				);
				const own = Math.hypot(...n) > 1e-12 ? unit(n) : ([0, 1, 0] as V);
				corner(
					out,
					f,
					spots[j]![i]!,
					[own[0] * side, own[1] * side, own[2] * side],
					of,
					[i * 0.03, j * 0.03],
				);
				if (!i || !j) continue;
				const d = first + j * (across + 1) + i;
				const [a, b, c] = [d - across - 2, d - across - 1, d - 1];
				if (side > 0) out.index.push(a, b, c, c, b, d);
				else out.index.push(a, c, b, c, d, b);
			}
	}
}

/** A bearded head of the old kind on its neck, 1 from the chin to the crown, looking along +z. */
export function head(yard: Yard, f: Frame, size: number, of: Of) {
	const fine = yard.detail > 1;
	modelled(
		yard.out,
		f,
		of,
		(u, v) => {
			// a: 0 before, ±π behind; y: -0.35 at the neck's foot, 0 at the chin, 1 at the crown.
			const a = (u - 0.5) * 2 * Math.PI;
			const t = v * 1.36;
			const y = t < 0.36 ? t - 0.36 : t - 0.36;
			const front = Math.cos(a);
			const ball = Math.sqrt(
				Math.max(0, 1 - ((Math.max(y, 0.06) - 0.52) / 0.5) ** 2),
			);
			let r =
				y < 0.12
					? 0.2 +
						0.05 * between(-0.1, -0.36, y) +
						(ball * 0.4 - 0.2) * between(-0.02, 0.12, y)
					: ball * 0.4;
			const face = between(0.35, 0.8, front);
			r *= 1 - 0.1 * face * between(0.95, 0.5, y);
			// Brow, eyes in their hollows, a straight nose, lips.
			r += face * 0.022 * bump(y - 0.63, 0.045);
			r -=
				0.034 *
				(bump(a - 0.4, 0.17) + bump(a + 0.4, 0.17)) *
				bump(y - 0.56, 0.05);
			r +=
				0.02 *
				(bump(a - 0.4, 0.1) + bump(a + 0.4, 0.1)) *
				bump(y - 0.555, 0.026);
			r +=
				0.088 * bump(a, 0.12) * between(0.68, 0.42, y) * between(0.365, 0.4, y);
			r +=
				0.028 *
				bump(a, 0.24) *
				(bump(y - 0.325, 0.016) + bump(y - 0.285, 0.018));
			// The beard comes to a wedge, in long locks; the hair lies in rows of curls round the brow.
			const beard =
				between(0.1, 0.5, front) *
				between(0.37, 0.13, y) *
				between(-0.2, -0.06, y);
			r +=
				beard *
				(0.105 +
					0.014 * Math.sin(a * 17 + y * 5) +
					0.012 * Math.sin(y * 46 + a * 4));
			r +=
				0.03 *
				between(0.3, 0.5, front) *
				bump(y - 0.36, 0.018) *
				between(0.05, 0.2, Math.abs(a));
			const hair = Math.max(
				between(0.74, 0.8, y),
				between(0.3, 0.1, front) * between(-0.24, -0.05, y),
			);
			r += hair * (0.035 + 0.014 * Math.cos(a * 20) * Math.cos(y * 38));
			r = Math.max(r, 0.002);
			return [
				Math.sin(a) * r * 0.86 * size,
				(y + 0.36) * size,
				(front *
					r *
					(1.04 + 0.12 * between(0.3, 0.7, y) * between(0, -0.6, front)) +
					0.03 * between(0, 0.2, y)) *
					size,
			];
		},
		fine ? [56, 48] : [16, 12],
		{ round: true },
	);
}
/** A mask as actors wear it, hung up and looking along +z: `bent` 1 laughs, -1 weeps. */
export function mask(yard: Yard, f: Frame, size: number, bent: 1 | -1) {
	const face: Of = {
		stuff: "plaster",
		tint: bent > 0 ? [0.68, 0.55, 0.43] : [0.7, 0.66, 0.59],
		seed: 0,
	};
	const dark: Of = { stuff: "plaster", tint: [0.09, 0.075, 0.07], seed: 0 };
	const fine = yard.detail > 1;
	const brow = (x: number) =>
		0.27 -
		bent * 0.12 * (Math.abs(x) - 0.3) +
		0.05 * bump(Math.abs(x) - 0.3, 0.2);
	const lips = (x: number) => -0.38 + bent * 0.55 * x * x;
	modelled(
		yard.out,
		f,
		face,
		(u, v) => {
			const [x, y] = [(u - 0.5) * 2, (v - 0.5) * 2];
			// (From a square to an egg: broad above, with a chin.)
			const [p, q] = [
				x * Math.sqrt(1 - (y * y) / 2),
				y * Math.sqrt(1 - (x * x) / 2),
			];
			const wide = 0.74 + 0.1 * q;
			const [X, Y] = [p * wide, q];
			let z = 0.42 * Math.sqrt(Math.max(0, 1 - p * p - q * q));
			z += 0.06 * bump(Y - brow(X), 0.05) * between(0.62, 0.4, Math.abs(X));
			z +=
				0.17 *
				bump(X, 0.085 + 0.04 * between(0.1, -0.1, Y)) *
				between(0.3, -0.08, Y) *
				between(-0.16, -0.09, Y);
			z +=
				0.08 *
				(bump(X - 0.38, 0.16) + bump(X + 0.38, 0.16)) *
				bump(Y + 0.08 - 0.04 * bent, 0.13);
			// The rims of the eyes and of the great open mouth.
			for (const s of [1, -1])
				z +=
					0.05 *
					bump(Math.hypot((X - s * 0.3) / 0.15, (Y - 0.12) / 0.085) - 1, 0.28);
			z += 0.075 * bump(Math.hypot(X / 0.36, (Y - lips(X)) / 0.13) - 1, 0.26);
			// Curls round the brow.
			z +=
				between(0.5, 0.62, Y + 0.24 * X * X) *
				(0.09 + 0.045 * Math.cos(X * 26) * Math.cos(Y * 22));
			return [X * size, Y * size, z * size];
		},
		fine ? [44, 48] : [12, 14],
	);
	const hole = (
		x: number,
		y: (x: number) => number,
		w: number,
		h: number,
		z: number,
	) =>
		modelled(
			yard.out,
			f,
			dark,
			(u, v) => {
				const X = x + (u - 0.5) * 2 * w;
				const half = h * Math.sqrt(Math.max(0, 1 - ((X - x) / w) ** 2));
				return [X * size, (y(X) + (v - 0.5) * 2 * half) * size, z * size];
			},
			[12, 2],
		);
	for (const s of [1, -1]) hole(s * 0.3, () => 0.12, 0.13, 0.07, 0.425);
	hole(0, lips, 0.34, 0.115, 0.44);
}
/** A post with a head of Hermes on it: they stand where ways part. */
export function herm(yard: Yard, f: Frame, [x, z]: P, high = 1.7) {
	const { out } = yard;
	const of = smoothStone(marble);
	const own = within(f, [x, 0, z]);
	const size = 0.33;
	const top = high - size * 1.36;
	board(out, own, [-0.28, 0, -0.25], [0.28, 0.1, 0.25], of, { but: "d" });
	board(out, own, [-0.23, 0.1, -0.2], [0.23, 0.17, 0.2], of, { but: "d" });
	board(out, own, [-0.155, 0.17, -0.13], [0.155, top - 0.06, 0.13], of, {
		but: "d",
		laid: true,
	});
	board(out, own, [-0.25, top - 0.26, -0.065], [0.25, top - 0.15, 0.065], of);
	// (His shoulders slope up to the neck.)
	turned(
		out,
		{ ...own, z: [own.z[0] * 0.84, own.z[1], own.z[2] * 0.84] },
		[0, top - 0.06, 0],
		[
			[0.2, -0.04],
			[0.19, 0.01],
			[0.13, 0.05],
			[0.085, 0.08],
		],
		of,
		yard.detail > 1 ? 24 : 10,
	);
	head(yard, within(own, [0, top, 0]), size, of);
	// A traveller's broad hat.
	thrown(
		yard,
		own,
		[0, high - 0.09, -0.01],
		[
			[0.23, 0],
			[0.24, 0.006],
			[0.23, 0.016],
			[0.15, 0.028],
			[0.125, 0.06],
			[0.1, 0.11],
			[0.05, 0.135],
			[0.003, 0.14],
		],
		gilt(yard, 0.5, metal(verdigris)),
		32,
	);
	stands(yard, f, [x, z], [0.28, 0.25]);
}

/** A scallop that stands open, as wide as it is high. */
export function shell(yard: Yard, f: Frame, r: number, of: Of) {
	const ribs = 13;
	modelled(
		yard.out,
		f,
		of,
		(u, v) => {
			const a = (u - 0.5) * Math.PI * 1.02;
			const t = 0.03 + 0.97 * v;
			const rib = Math.abs(Math.cos(u * ribs * Math.PI)) ** 0.7;
			const own =
				r *
				t *
				(0.96 + 0.05 * rib * t) *
				(1 - 0.08 * Math.abs(Math.sin(a)) ** 3);
			// Hollow like a hand, its rim bent back, a rib to each finger; rings where it stopped growing.
			const hollow = 0.62 * t * t - 0.18 * between(0.8, 1, t);
			return [
				Math.sin(a) * own,
				Math.cos(a) * own + 0.02 * r,
				r * (hollow - 0.12 + 0.055 * t * (1 - rib) + 0.006 * Math.sin(t * 40)),
			];
		},
		yard.detail > 1 ? [ribs * 8, 26] : [ribs * 2, 5],
		{ both: true },
	);
	for (const s of [1, -1])
		modelled(
			yard.out,
			f,
			of,
			(u, v) => [
				s * r * (0.04 + 0.3 * v),
				r * (0.02 + 0.2 * u * (1 - 0.35 * v)),
				r * (-0.1 + 0.02 * Math.cos(u * 9)),
			],
			[6, 2],
			{ both: true },
		);
}

/** A peacock in painted relief on a slab that faces +z: its tail stands open behind it. */
export function peacock(yard: Yard, f: Frame, [wide, high]: P) {
	const { out, detail } = yard;
	const stone = smoothStone(marble);
	board(out, f, [-wide / 2, 0, -0.2], [wide / 2, high, 0], stone, {
		but: "d",
		laid: true,
	});
	board(
		out,
		f,
		[-wide / 2 - 0.1, 0, -0.28],
		[wide / 2 + 0.1, 0.16, 0.12],
		stone,
		{ but: "d", laid: true },
	);
	board(
		out,
		f,
		[-wide / 2 - 0.08, high, -0.26],
		[wide / 2 + 0.08, high + 0.13, 0.1],
		stone,
	);
	const r = Math.min(wide * 0.46, high * 0.66);
	const foot = high * 0.24;
	const paint = (tint: Of["tint"]): Of => ({ stuff: "paint", tint, seed: 0 });
	const [green, teal, blue] = [
		paint([0.31, 0.39, 0.29]),
		paint([0.22, 0.38, 0.37]),
		paint([0.23, 0.32, 0.45]),
	];
	const shine = gilt(yard, 0.05, metal(gold));
	const flat = (at: Frame): Frame => ({
		at: at.at,
		x: at.x,
		y: at.z,
		z: [-at.y[0], -at.y[1], -at.y[2]],
	});
	for (const [row, [far, many]] of (
		[
			[1, 15],
			[0.79, 13],
			[0.58, 10],
			[0.4, 7],
		] as const
	).entries())
		for (let k = 0; k < many; k++) {
			const a = (k / (many - 1) - 0.5) * Math.PI * 1.08;
			const own = within(f, [0, foot, 0.01 + row * 0.022]);
			const [s, c] = [Math.sin(a), Math.cos(a)];
			const w = r * (0.075 + 0.02 * row);
			modelled(
				out,
				own,
				row % 2 ? green : teal,
				(u, v) => {
					const t = 0.12 + 0.88 * v;
					const half =
						w *
						(0.35 + 0.65 * between(0.3, 0.86, t)) *
						Math.sqrt(Math.max(0.0001, 1 - between(0.84, 1, t) ** 2));
					const x = (u - 0.5) * 2;
					return [
						s * r * far * t + c * x * half,
						c * r * far * t - s * x * half,
						0.034 * (1 - x * x) + 0.012 * Math.sin(t * 60) * Math.abs(x),
					];
				},
				detail > 1 ? [6, 18] : [2, 4],
			);
			if (!detail) continue;
			const eye = within(own, [s * r * far * 0.87, c * r * far * 0.87, 0.03]);
			const sides = detail > 1 ? 16 : 7;
			turned(
				out,
				flat(eye),
				[0, 0, 0],
				[
					[w * 0.66, 0],
					[w * 0.6, 0.012],
					[w * 0.4, 0.014],
				],
				shine,
				sides,
			);
			turned(
				out,
				flat(eye),
				[0, 0, 0],
				[
					[w * 0.42, 0.013],
					[w * 0.36, 0.02],
					[0.001, 0.024],
				],
				blue,
				sides,
			);
		}
	// Breast, neck and head turned aside, with its crest.
	const round = rounded(1, detail > 1 ? 14 : 6);
	const line: V[] = [
		[0, foot - r * 0.3, 0.05],
		[0, foot - r * 0.16, 0.12],
		[0, foot + r * 0.04, 0.16],
		[0.01 * r, foot + r * 0.26, 0.15],
		[0.03 * r, foot + r * 0.46, 0.13],
		[0.06 * r, foot + r * 0.55, 0.13],
		[0.13 * r, foot + r * 0.57, 0.13],
		[0.23 * r, foot + r * 0.545, 0.13],
	];
	const girth = [0.03, 0.15, 0.185, 0.12, 0.065, 0.068, 0.05, 0.006];
	swept(out, f, line, round, blue, {
		right: [0, 0, 1],
		smooth: true,
		taper: (t) => {
			const at = t * (girth.length - 1);
			const i = Math.min(girth.length - 2, Math.floor(at));
			const own = 2 * r * (girth[i]! + (girth[i + 1]! - girth[i]!) * (at - i));
			return [own * 0.7, own];
		},
	});
	if (!detail) return;
	for (let k = -2; k <= 2; k++) {
		const [x, y] = [r * (0.05 + k * 0.05), foot + r * (0.76 - 0.012 * k * k)];
		bar(
			out,
			f,
			[0.06 * r, foot + r * 0.6, 0.13],
			[x, y, 0.13],
			0.008,
			0.008,
			shine,
		);
		turned(
			out,
			within(f, [x, y - 0.012, 0.13]),
			[0, 0, 0],
			[
				[0.002, 0],
				[0.016, 0.014],
				[0.002, 0.034],
			],
			shine,
			6,
		);
	}
	for (const s of [1, -1])
		bar(
			out,
			f,
			[s * r * 0.07, foot - r * 0.24, 0.1],
			[s * r * 0.08, 0.16, 0.1],
			0.022,
			0.022,
			metal(bronze),
		);
}

/** One place along a limb: where it is, how deep it is there before to behind, and how wide. */
type Spot = readonly [
	x: number,
	y: number,
	z: number,
	deep: number,
	wide: number,
];
/** A stag, or without `antlers` a hind, that looks up, its nose along +z; `high`: to its shoulder. */
export function deer(
	yard: Yard,
	f: Frame,
	high: number,
	of: Of,
	antlers = true,
) {
	const { out, detail } = yard;
	const round = rounded(high, detail > 1 ? 20 : detail ? 10 : 6);
	const each = detail > 1 ? 5 : detail ? 2 : 1;
	/** Through all of its spots without a bend. */
	const limb = (spots: readonly Spot[]) => {
		const all: number[][] = [];
		for (let i = 0; i + 1 < spots.length; i++)
			for (let k = 0; k < each; k++) {
				const t = k / each;
				const [p, a, b, q] = [
					spots[Math.max(0, i - 1)]!,
					spots[i]!,
					spots[i + 1]!,
					spots[Math.min(spots.length - 1, i + 2)]!,
				];
				all.push(
					a.map(
						(v, c) =>
							v +
							0.5 *
								t *
								(b[c]! -
									p[c]! +
									t *
										(2 * p[c]! -
											5 * v +
											4 * b[c]! -
											q[c]! +
											t * (3 * (v - b[c]!) + q[c]! - p[c]!))),
					),
				);
			}
		all.push([...spots.at(-1)!]);
		const line = all.map(([x, y, z]): V => [x! * high, y! * high, z! * high]);
		const far = [0];
		for (let i = 1; i < line.length; i++)
			far.push(
				far[i - 1]! +
					Math.hypot(
						line[i]![0] - line[i - 1]![0],
						line[i]![1] - line[i - 1]![1],
						line[i]![2] - line[i - 1]![2],
					),
			);
		swept(out, f, line, round, of, {
			up: [1, 0, 0],
			smooth: true,
			ends: true,
			taper: (t) => {
				const own =
					all[
						Math.max(
							0,
							far.findIndex((v) => v >= t * far.at(-1)! - 1e-6),
						)
					]!;
				return [Math.max(0.004, own[3]!), Math.max(0.004, own[4]!)];
			},
		});
	};
	limb([
		[0, 0.8, -0.56, 0.05, 0.04],
		[0, 0.8, -0.52, 0.26, 0.2],
		[0, 0.8, -0.4, 0.38, 0.29],
		[0, 0.77, -0.18, 0.36, 0.3],
		[0, 0.75, 0.06, 0.41, 0.31],
		[0, 0.77, 0.24, 0.42, 0.28],
		[0, 0.83, 0.37, 0.3, 0.2],
		[0, 0.88, 0.44, 0.1, 0.08],
	]);
	limb([
		[0, 0.8, 0.22, 0.34, 0.2],
		[0, 0.98, 0.36, 0.27, 0.17],
		[0, 1.16, 0.45, 0.19, 0.13],
		[0, 1.32, 0.5, 0.155, 0.115],
		[0, 1.4, 0.52, 0.12, 0.1],
	]);
	limb([
		[0, 1.42, 0.42, 0.06, 0.06],
		[0, 1.42, 0.47, 0.15, 0.13],
		[0, 1.4, 0.56, 0.155, 0.135],
		[0, 1.355, 0.67, 0.105, 0.085],
		[0, 1.32, 0.76, 0.075, 0.06],
		[0, 1.305, 0.8, 0.05, 0.045],
		[0, 1.3, 0.815, 0.01, 0.01],
	]);
	limb([
		[0, 0.88, -0.53, 0.05, 0.05],
		[0, 0.84, -0.6, 0.06, 0.06],
		[0, 0.75, -0.615, 0.02, 0.02],
	]);
	for (const s of [1, -1]) {
		// (It has just stopped: of each two legs one stands a little farther on.)
		const leg = (spots: readonly Spot[], by: number) =>
			limb(
				spots.map(([x, y, z, deep, wide]): Spot => [
					s * x,
					y,
					z + s * by * Math.max(0, 1 - y / 0.7),
					deep,
					wide,
				]),
			);
		leg(
			[
				[0.07, 0.9, 0.24, 0.1, 0.05],
				[0.09, 0.78, 0.25, 0.22, 0.12],
				[0.1, 0.62, 0.27, 0.15, 0.09],
				[0.1, 0.48, 0.28, 0.085, 0.065],
				[0.1, 0.4, 0.285, 0.078, 0.066],
				[0.1, 0.34, 0.28, 0.055, 0.048],
				[0.1, 0.14, 0.285, 0.046, 0.042],
				[0.1, 0.07, 0.295, 0.058, 0.05],
				[0.1, 0.035, 0.315, 0.06, 0.055],
				[0.1, 0, 0.325, 0.075, 0.06],
			],
			0.05,
		);
		leg(
			[
				[0.06, 0.92, -0.38, 0.12, 0.05],
				[0.09, 0.8, -0.38, 0.34, 0.13],
				[0.11, 0.64, -0.34, 0.24, 0.12],
				[0.115, 0.52, -0.36, 0.13, 0.08],
				[0.115, 0.42, -0.46, 0.085, 0.06],
				[0.115, 0.37, -0.5, 0.085, 0.058],
				[0.115, 0.3, -0.495, 0.058, 0.048],
				[0.115, 0.14, -0.47, 0.048, 0.042],
				[0.115, 0.07, -0.46, 0.058, 0.05],
				[0.115, 0.03, -0.44, 0.06, 0.055],
				[0.115, 0, -0.43, 0.075, 0.06],
			],
			-0.07,
		);
		limb([
			[s * 0.045, 1.46, 0.485, 0.03, 0.03],
			[s * 0.12, 1.52, 0.45, 0.075, 0.03],
			[s * 0.2, 1.55, 0.43, 0.01, 0.01],
		]);
		if (!antlers) continue;
		const horn = (
			spots: readonly (readonly [number, number, number, number])[],
		) => limb(spots.map(([x, y, z, wide]): Spot => [s * x, y, z, wide, wide]));
		horn([
			[0.035, 1.46, 0.5, 0.04],
			[0.09, 1.58, 0.42, 0.038],
			[0.2, 1.76, 0.36, 0.034],
			[0.27, 1.94, 0.42, 0.027],
			[0.24, 2.1, 0.52, 0.006],
		]);
		horn([
			[0.06, 1.52, 0.46, 0.03],
			[0.08, 1.58, 0.58, 0.024],
			[0.09, 1.68, 0.65, 0.006],
		]);
		horn([
			[0.19, 1.74, 0.36, 0.028],
			[0.23, 1.82, 0.48, 0.022],
			[0.25, 1.93, 0.54, 0.006],
		]);
		horn([
			[0.26, 1.92, 0.41, 0.024],
			[0.33, 2.03, 0.38, 0.019],
			[0.37, 2.14, 0.4, 0.006],
		]);
	}
}
