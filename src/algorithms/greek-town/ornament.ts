import {
	bar,
	board,
	sheet,
	turned,
	within,
	type Built,
	type Frame,
	type Of,
	type P,
} from "../house/pieces";
import { blue, brass, cream, dark, red, stone } from "./build";

// x runs along the facade, y is up, +z faces the visitor.
export function face(shape: Built, place: Frame) {
	const block = (
		material: Of,
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
	) =>
		board(shape, place, [x, y, z], [x + w, y + h, z + d], material, {
			laid: true,
		});
	const disc = (
		material: Of,
		x: number,
		y: number,
		z: number,
		r: number,
		deep: number,
	) => {
		const at = within(place, [x, y, z]);
		turned(
			shape,
			{ ...at, y: at.z, z: [0, -1, 0] },
			[0, 0, 0],
			[
				[r * 0.96, 0],
				[r, deep * 0.45],
				[r * 0.8, deep * 0.83],
				[r * 0.05, deep],
			],
			material,
			r < 0.06 ? 7 : 16,
		);
	};
	function palm(
		x: number,
		y: number,
		z: number,
		r: number,
		main: Of,
		edge: Of,
	) {
		const centre = within(place, [x, y, z]);
		for (let i = -4; i <= 4; i++) {
			const th = i * 0.32;
			const length = r * (1 - 0.019 * i * i);
			const p = (s: number, h: number): P => [
				(s * Math.cos(th) + h * Math.sin(th)) * length,
				(h * Math.cos(th) - s * Math.sin(th)) * length,
			];
			sheet(
				shape,
				centre,
				[
					p(0, 0),
					p(0.115, 0.63),
					p(0.072, 0.87),
					p(0, 1),
					p(-0.072, 0.87),
					p(-0.115, 0.63),
				],
				[],
				0,
				main,
			);
			sheet(
				shape,
				centre,
				[p(0, 0), p(0.026, 0.58), p(0, 0.88), p(-0.026, 0.58)],
				[],
				0.006,
				edge,
			);
		}
		disc(edge, x, y, z + 0.009, r * 0.14, r * 0.043);
	}
	return { block, disc, palm };
}

/** The frieze is set out from the column centres. Triglyphs alternate with shallow metopes. */
export function frieze(
	shape: Built,
	f: Frame,
	bays: number,
	pitch: number,
	y: number,
	scale: number,
) {
	const { block, disc } = face(shape, f);
	const w = bays * pitch,
		left = -w / 2;
	const k = scale;
	block(stone, left - 0.45 * k, y, -0.79 * k, w + 0.9 * k, 0.47 * k, 0.79 * k);
	block(red, left - 0.5 * k, y + 0.47 * k, -0.8 * k, w + k, 0.06 * k, 0.87 * k);
	block(
		cream,
		left - 0.45 * k,
		y + 0.53 * k,
		-0.79 * k,
		w + 0.9 * k,
		0.62 * k,
		0.79 * k,
	);
	for (let i = 0; i <= 2 * bays; i++) {
		const x = left + (i * pitch) / 2;
		block(blue, x - 0.217 * k, y + 0.53 * k, 0, 0.434 * k, 0.62 * k, 0.056 * k);
		for (const dx of [-0.132, 0, 0.132])
			block(
				dark,
				x + (dx - 0.018) * k,
				y + 0.55 * k,
				0.056 * k,
				0.036 * k,
				0.535 * k,
				0.008 * k,
			);
		block(
			blue,
			x - 0.242 * k,
			y + 0.41 * k,
			0.07 * k,
			0.484 * k,
			0.075 * k,
			0.059 * k,
		);
		for (let j = 0; j < 6; j++)
			block(
				cream,
				x + (j * 0.075 - 0.21) * k,
				y + 0.344 * k,
				0.07 * k,
				0.047 * k,
				0.067 * k,
				0.047 * k,
			);
		if (i < 2 * bays) {
			const mid = x + pitch / 4;
			disc(stone, mid, y + 0.83 * k, 0.005 * k, 0.171 * k, 0.037 * k);
			disc(brass, mid, y + 0.83 * k, 0.044 * k, 0.116 * k, 0.045 * k);
			disc(red, mid, y + 0.83 * k, 0.09 * k, 0.036 * k, 0.02 * k);
		}
	}
	block(
		blue,
		left - 0.49 * k,
		y + 1.15 * k,
		-0.84 * k,
		w + 0.98 * k,
		0.054 * k,
		0.96 * k,
	);
	block(
		stone,
		left - 0.596 * k,
		y + 1.204 * k,
		-0.89 * k,
		w + 1.192 * k,
		0.158 * k,
		1.17 * k,
	);
	block(
		red,
		left - 0.61 * k,
		y + 1.362 * k,
		-0.92 * k,
		w + 1.22 * k,
		0.044 * k,
		1.245 * k,
	);
}

export function gable(shape: Built, f: Frame, width: number, rise: number) {
	const r = width / 2;
	const { block, palm, disc } = face(shape, f);
	const deep = 0.17;
	sheet(
		shape,
		f,
		[
			[-r, 0],
			[r, 0],
			[0, rise],
		],
		[],
		0,
		blue,
	);
	block(cream, -r, 0.005, 0.006, width, 0.125, deep + 0.09);
	for (const sign of [-1, 1]) {
		for (const [dy, z, b, h, m] of [
			[-0.065, 0.13, 0.16, 0.135, red],
			[0.088, 0.19, 0.32, 0.22, cream],
			[0.21, 0.24, 0.22, 0.082, brass],
		] as const)
			bar(
				shape,
				f,
				[0, rise + dy, z],
				[sign * (r + 0.19), dy - 0.062, z],
				b,
				h,
				m,
			);
		for (let i = 1; i <= 5; i++) {
			const x = i * r * 0.145;
			const high = rise * (0.825 - x / r);
			palm(sign * x, 0.24, 0.04, high * 0.75, stone, brass);
		}
		block(cream, sign * (r - 0.48) - 0.25, 0.27, 0.09, 0.5, 0.28, 0.39);
		palm(sign * (r - 0.48), 0.55, 0.23, 0.88, red, brass);
	}
	disc(red, 0, rise * 0.415, 0.055, rise * 0.367, 0.11);
	disc(brass, 0, rise * 0.415, 0.169, rise * 0.31, 0.13);
	disc(blue, 0, rise * 0.415, 0.31, rise * 0.257, 0.085);
	const centre = within(f, [0, rise * 0.415, 0.408]);
	for (let i = 0; i < 16; i++) {
		const a = (i * Math.PI) / 8;
		const p = (d: number, b: number): P => [
			rise * d * Math.cos(b),
			rise * d * Math.sin(b),
		];
		sheet(
			shape,
			centre,
			[p(0.042, a - 0.28), p(0.235, a), p(0.042, a + 0.28)],
			[],
			0,
			cream,
		);
	}
	disc(brass, 0, rise * 0.415, 0.41, rise * 0.065, 0.068);
	block(cream, -0.5, rise + 0.06, -0.2, 1, 0.38, 0.63);
	palm(0, rise + 0.435, 0.18, 1.46, red, brass);
}
