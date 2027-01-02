import {
	bar,
	quad,
	turned,
	within,
	type Built,
	type Frame,
	type Of,
	type P,
} from "../house/pieces";
import type { V } from "../vector";
import { brass, dark, surface } from "./build";

export const flax = surface("cloth", [0.86, 0.762, 0.577]),
	madder = surface("cloth", [0.653, 0.233, 0.163]),
	indigo = surface("cloth", [0.176, 0.339, 0.413]),
	saffron = surface("cloth", [0.84, 0.532, 0.211]),
	myrtle = surface("cloth", [0.338, 0.469, 0.37]),
	cord = surface("cloth", [0.62, 0.445, 0.242]),
	slip = surface("tile", [0.215, 0.146, 0.124]),
	ochre = surface("tile", [0.747, 0.382, 0.211]);

export function line(
	shape: Built,
	f: Frame,
	points: V[],
	mat = cord,
	thickness = 0.013,
) {
	for (let i = 1; i < points.length; i++)
		bar(shape, f, points[i - 1]!, points[i]!, thickness, thickness, mat);
}

// The horizontal and vertical coordinates on the loom are retained through the folds.
export function fabric(
	shape: Built,
	f: Frame,
	mat: Of,
	pattern: number,
	location: (u: number, v: number) => V,
	cols = 24,
	rows = 5,
) {
	const cloth = { ...mat, seed: pattern };
	for (let j = 0; j < rows; j++)
		for (let i = 0; i < cols; i++) {
			const left = i / cols,
				right = (i + 1) / cols,
				low = j / rows,
				high = (j + 1) / rows;
			const a = location(left, low),
				b = location(right, low),
				c = location(right, high),
				d = location(left, high);
			const start = shape.grain.length;
			quad(shape, f, [a, b, c, d], cloth);
			quad(shape, f, [b, a, d, c], cloth);
			const uv = [
				left,
				low,
				right,
				low,
				right,
				high,
				left,
				high,
				right,
				low,
				left,
				low,
				left,
				high,
				right,
				high,
			];
			for (let k = 0; k < uv.length; k++) shape.grain[start + k] = uv[k]!;
		}
}
export function hanging(
	shape: Built,
	f: Frame,
	mat: Of,
	w: number,
	h: number,
	pattern: number,
	sag = 0,
) {
	const place = (u: number, v: number): V => {
		const fold = Math.sin(u * 23 + 0.48 * v) + 0.44 * Math.sin(u * 42 - v);
		return [
			(u - 0.5) * w * (1 - 0.052 * v),
			h * v - 0.044 * (1 - v) * Math.cos(u * 7) - sag * 4 * u * (1 - u),
			0.043 * fold * (1 - 0.84 * v) + 0.036 * (1 - v),
		];
	};
	fabric(shape, f, mat, pattern, place);
	for (let i = 1; i < 24; i++) {
		const [x, y, z] = place(i / 24, 0);
		bar(
			shape,
			f,
			[x, y + 0.003, z],
			[x + 0.008, y - 0.048 - 0.014 * Math.sin(i * 5), z],
			0.013,
			0.01,
			mat,
		);
	}
}
export function jar(
	shape: Built,
	f: Frame,
	h: number,
	style: number,
	broad = false,
) {
	const profile: P[] = broad
		? [
				[0.24, 0],
				[0.26, 0.036],
				[0.273, 0.1],
				[0.35, 0.33],
				[0.384, 0.54],
				[0.38, 0.68],
				[0.34, 0.79],
				[0.23, 0.887],
				[0.217, 0.932],
				[0.264, 0.943],
				[0.269, 0.984],
				[0.244, 1],
				[0.188, 0.984],
				[0.181, 0.937],
				[0.19, 0.862],
				[0.3, 0.77],
				[0.01, 0.62],
			]
		: [
				[0.155, 0],
				[0.168, 0.044],
				[0.105, 0.075],
				[0.121, 0.145],
				[0.235, 0.34],
				[0.283, 0.505],
				[0.274, 0.62],
				[0.225, 0.713],
				[0.113, 0.79],
				[0.109, 0.9],
				[0.155, 0.957],
				[0.153, 0.996],
				[0.116, 1],
				[0.085, 0.959],
				[0.076, 0.81],
				[0.16, 0.692],
				[0.002, 0.62],
			];
	const material = style === 0 ? ochre : { ...ochre, seed: style };
	const sides = h > 0.85 ? 32 : 20;
	const start = shape.grain.length;
	turned(
		shape,
		f,
		[0, 0, 0],
		profile.map(([r, y]) => [h * r, h * y]),
		material,
		sides,
	);
	// The painter turns the vessel once for each row of motifs, regardless of its diameter.
	for (let i = 0; i < profile.length; i++)
		for (let j = 0; j <= sides; j++) {
			const k = start + 2 * (i * (sides + 1) + j);
			shape.grain[k] = j / sides;
			shape.grain[k + 1] = profile[i]![1];
		}
	const handles: P[] = broad
		? [
				[0.347, 0.73],
				[0.404, 0.807],
				[0.404, 0.862],
				[0.37, 0.884],
				[0.267, 0.842],
			]
		: [
				[0.243, 0.661],
				[0.275, 0.793],
				[0.235, 0.91],
				[0.188, 0.938],
				[0.115, 0.896],
			];
	for (const s of [-1, 1])
		line(
			shape,
			f,
			handles.map(([r, y]) => [s * r * h, y * h, 0]),
			style === 0 ? ochre : slip,
			h * 0.045,
		);
	if (broad)
		for (const [r, y] of [
			[0.36, 0.345],
			[0.386, 0.56],
			[0.354, 0.75],
		] as const)
			turned(
				shape,
				f,
				[0, 0, 0],
				[
					[r * h, h * y],
					[(r + 0.009) * h, h * (y + 0.013)],
					[(r - 0.006) * h, h * (y + 0.03)],
				],
				ochre,
				sides,
			);
}
export function dishes(
	shape: Built,
	f: Frame,
	n: number,
	r: number,
	mat = slip,
) {
	for (let i = 0; i < n; i++) {
		const base: V = [0, i * r * 0.204, 0];
		turned(
			shape,
			f,
			base,
			[
				[0.39 * r, 0],
				[0.4 * r, 0.14 * r],
				[0.72 * r, 0.24 * r],
				[r, 0.52 * r],
				[r, 0.59 * r],
				[0.93 * r, 0.59 * r],
				[0.875 * r, 0.48 * r],
				[0.55 * r, 0.27 * r],
				[0.001, 0.242 * r],
			],
			mat,
			18,
		);
		turned(
			shape,
			f,
			base,
			[
				[1.006 * r, 0.485 * r],
				[1.005 * r, 0.536 * r],
			],
			mat === slip ? ochre : slip,
			18,
		);
	}
}
export function lamp(shape: Built, f: Frame) {
	turned(
		shape,
		f,
		[0, 0, 0],
		[
			[0.053, 0],
			[0.109, 0.026],
			[0.124, 0.061],
			[0.097, 0.083],
			[0.036, 0.092],
			[0.032, 0.071],
			[0.001, 0.069],
		],
		brass,
		16,
	);
	bar(shape, f, [0.083, 0.047, 0], [0.195, 0.082, 0], 0.058, 0.036, brass);
	bar(shape, f, [0.187, 0.081, 0], [0.182, 0.117, 0], 0.015, 0.015, dark);
	turned(
		shape,
		f,
		[0.183, 0.1, 0],
		[
			[0.009, 0],
			[0.025, 0.024],
			[0.018, 0.065],
			[0.001, 0.119],
		],
		surface("lamp", [1, 0.76, 0.392]),
		9,
	);
	line(
		shape,
		f,
		[
			[-0.083, 0.035, 0],
			[-0.158, 0.052, 0],
			[-0.184, 0.12, 0],
			[-0.155, 0.159, 0],
			[-0.119, 0.135, 0],
			[-0.088, 0.072, 0],
		],
		brass,
		0.018,
	);
}
export function sling(shape: Built, f: Frame) {
	lamp(shape, f);
	for (let i = 0; i < 3; i++) {
		const a = 0.5 + (i * 2 * Math.PI) / 3;
		line(
			shape,
			f,
			[
				[0.105 * Math.cos(a), 0.056, 0.105 * Math.sin(a)],
				[0, 0.48, 0],
			],
			brass,
			0.008,
		);
	}
	turned(
		shape,
		f,
		[0, 0.46, 0],
		[
			[0.029, 0],
			[0.036, 0.031],
			[0.01, 0.049],
			[0.009, 0.73],
		],
		brass,
		8,
	);
}
export function tub(shape: Built, f: Frame) {
	turned(
		shape,
		f,
		[0, 0, 0],
		[
			[0.178, 0],
			[0.23, 0.366],
			[0.203, 0.37],
			[0.16, 0.038],
			[0, 0.038],
		],
		surface("timber", [0.57, 0.381, 0.234]),
		16,
	);
	for (let i = 0; i < 16; i++) {
		const a = (i * Math.PI) / 8;
		line(
			shape,
			f,
			[
				[0.178 * Math.cos(a), 0, 0.178 * Math.sin(a)],
				[0.231 * Math.cos(a), 0.365, 0.231 * Math.sin(a)],
			],
			dark,
			0.007,
		);
	}
	for (const y of [0.043, 0.304]) {
		const r = 0.184 + y * 0.14;
		turned(
			shape,
			f,
			[0, y, 0],
			[
				[r, 0],
				[r + 0.005, 0.039],
			],
			brass,
			16,
		);
	}
	line(
		shape,
		f,
		Array.from({ length: 15 }, (_, i) => {
			const a = (i * Math.PI) / 14;
			return [
				0.234 * Math.cos(a),
				0.321 + 0.32 * Math.sin(a),
				0.084 * Math.sin(a),
			];
		}),
		cord,
		0.026,
	);
}
export function coil(shape: Built, f: Frame, r: number) {
	line(
		shape,
		f,
		Array.from({ length: 99 }, (_, i) => {
			const a = (i * Math.PI) / 8,
				radius =
					r * (0.831 + 0.092 * Math.sin(i * 0.54) + 0.063 * Math.sin(i * 0.19));
			return [
				radius * Math.cos(a),
				0.013 + 0.00136 * i + 0.017 * Math.sin(a),
				radius * Math.sin(a) * 0.87,
			];
		}),
		cord,
		0.023,
	);
}
export function potHerbs(shape: Built, f: Frame) {
	turned(
		shape,
		f,
		[0, 0, 0],
		[
			[0.103, 0],
			[0.155, 0.06],
			[0.195, 0.27],
			[0.22, 0.278],
			[0.218, 0.316],
			[0.168, 0.32],
			[0.164, 0.28],
		],
		ochre,
		14,
	);
	turned(
		shape,
		f,
		[0, 0.287, 0],
		[
			[0.175, 0],
			[0, 0.008],
		],
		dark,
		14,
	);
	for (let i = 0; i < 13; i++) {
		const branch = within(f, [0, 0.286, 0], i * 2.39);
		const h = 0.23 + 0.032 * (i % 6),
			r = 0.31 - 0.017 * i;
		line(
			shape,
			branch,
			[
				[0, 0, 0],
				[r * 0.34, h * 0.67, 0],
				[r, h, 0],
			],
			dark,
			0.007,
		);
		for (let j = 0; j < 6; j++) {
			const side = j % 2 === 0 ? 1 : -1,
				a = j * 0.14;
			const leaf = surface(
				"leaves",
				j % 3 === 0 ? [0.448, 0.536, 0.273] : [0.279, 0.408, 0.221],
			);
			const x = r * (0.32 + 0.68 * a),
				y = h * (0.66 + 0.34 * a);
			const p: V = [x, y, 0],
				q: V = [x + 0.094, y + 0.045, 0.107 * side],
				u: V = [x + 0.014, y + 0.035, 0.081 * side],
				v: V = [x + 0.084, y + 0.048, 0.03 * side];
			quad(shape, branch, [p, u, q, v], leaf);
			quad(shape, branch, [p, v, q, u], leaf);
		}
	}
}
