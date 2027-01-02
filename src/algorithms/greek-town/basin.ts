import { bar, turned, within, type Built, type Frame } from "../house/pieces";
import { blue, brass, cream, dark, red, stone, surface, wood } from "./build";
import {
	coil,
	cord,
	dishes,
	fabric,
	flax,
	indigo,
	jar,
	line,
	madder,
	potHerbs,
	tub,
} from "./craft";
import { face } from "./ornament";

/** The ledge has five reserved jar stations at 1.1 + 2.2n. Leave those free even with only one jar. */
export function basin(shape: Built, f: Frame) {
	const { block, disc, palm } = face(shape, f);
	const courses = Math.floor(11.14 / 0.38);
	for (let i = 0; i < courses; i++) {
		const x = -0.07 + ((i + 0.5) * 11.14) / courses;
		disc(red, x, 2.733, 3.478, 0.092, 0.022);
		disc(cream, x, 2.733, 3.496, 0.052, 0.017);
		disc(red, x, 2.733, 3.511, 0.027, 0.011);
	}
	const marble = { ...stone, seed: 1 };
	block(marble, 0, 0, 0, 11, 0.15, 5.4);
	block(marble, 0.22, 0.15, 0.72, 10.56, 3.1, 0.64);
	block(marble, 0.65, 0.15, 2.57, 9.7, 0.51, 0.53);
	block(
		surface("water", [0.163, 0.378, 0.376]),
		0.72,
		0.53,
		1.35,
		9.56,
		0.08,
		1.24,
	);
	for (const y of [2.267, 2.493]) {
		block(red, 0.18, y, 1.422, 10.64, 0.039, 0.035);
		block(cream, 0.18, y + 0.039, 1.422, 10.64, 0.013, 0.045);
	}
	for (let i = 0; i < 52; i++) {
		const x = 0.369 + i * 0.201;
		bar(
			shape,
			f,
			[x - 0.103, 2.342, 1.437],
			[x, 2.466, 1.437],
			0.021,
			0.02,
			cream,
		);
		bar(
			shape,
			f,
			[x, 2.466, 1.437],
			[x + 0.103, 2.342, 1.437],
			0.021,
			0.02,
			cream,
		);
	}
	for (const x of [3.72, 7.28]) {
		for (const y of [0.71, 2.384]) {
			block(blue, x - 0.14, y, 2.704, 0.28, 0.116, 0.276);
			block(brass, x - 0.145, y + 0.027, 2.699, 0.29, 0.017, 0.288);
		}
	}
	for (const x of [2, 5.5, 9]) {
		const patina = surface("paint", [0.276, 0.415, 0.397]);
		disc(red, x, 1.45, 1.361, 0.385, 0.014);
		disc(cream, x, 1.45, 1.378, 0.35, 0.009);
		disc(patina, x, 1.45, 1.391, 0.291, 0.008);
		palm(x, 1.834, 1.368, 0.356, patina, brass);
		for (let i = 0; i < 18; i++) {
			const a = (i * Math.PI) / 9;
			disc(
				brass,
				x + 0.316 * Math.cos(a),
				1.45 + 0.316 * Math.sin(a),
				1.389,
				0.016,
				0.012,
			);
		}
		const jet = surface("water", [0.536, 0.758, 0.752]);
		const at = within(f, [x, 0.611, 1.72]);
		turned(
			shape,
			at,
			[0, 0, 0],
			[
				[0.087, 0],
				[0.045, 0.024],
				[0.023, 0.068],
				[0.017, 0.367],
				[0.026, 0.61],
				[0.034, 0.701],
			],
			jet,
			10,
		);
		for (let i = 0; i < 13; i++) {
			const a = i * 2.4,
				r = 0.063 + 0.017 * (i % 4),
				h = 0.022 + 0.015 * (i % 5);
			turned(
				shape,
				at,
				[r * Math.cos(a), h, r * Math.sin(a)],
				[
					[0.003, 0],
					[0.009, 0.011],
					[0.004, 0.026],
				],
				jet,
				5,
			);
		}
		for (const r of [0.109, 0.189, 0.295]) {
			turned(
				shape,
				at,
				[0, 0, 0],
				[
					[r - 0.016, 0],
					[r, 0.008],
					[r + 0.014, 0],
				],
				jet,
				30,
			);
		}
	}
	for (const [i, x] of [2.571, 6.737].entries()) {
		fabric(
			shape,
			f,
			i ? flax : indigo,
			i + 1,
			(u, v) => {
				const fold = 0.016 * Math.sin(17 * u + v);
				return [
					x + 0.538 * (u - 0.5),
					0.671 + fold - Math.max(0, 0.5 - v) * 0.764,
					3.136 + fold - Math.max(0, v - 0.5) * 1.03,
				];
			},
			18,
			8,
		);
	}
	tub(shape, within(f, [1.937, 0.66, 2.856], -0.42));
	coil(shape, within(f, [4.314, 0.66, 2.854]), 0.206);
	dishes(shape, within(f, [8.641, 0.66, 2.844]), 3, 0.161);
	// A tied loop and a dipper hang from pegs under the beam.
	for (const x of [2.925, 4.411, 6.308]) {
		block(wood, x - 0.047, 2.54, 2.856, 0.094, 0.117, 0.368);
		disc(brass, x, 2.604, 3.224, 0.031, 0.018);
	}
	for (let j = 0; j < 4; j++) {
		const loop = within(f, [4.411, 2.646, 3.088 + 0.023 * j], 0.064 * j);
		line(
			shape,
			loop,
			Array.from({ length: 25 }, (_, i) => {
				const a = (i * Math.PI) / 12;
				return [
					(0.125 + 0.013 * j) * Math.sin(a),
					(0.389 + 0.012 * j) * (Math.cos(a) - 1),
					0.042 * Math.cos(a),
				];
			}),
			cord,
			0.019,
		);
	}
	line(
		shape,
		f,
		[
			[4.431, 2.539, 3.156],
			[4.557, 2.138, 3.188],
			[4.624, 1.658, 3.209],
			[4.583, 1.344, 3.19],
		],
		cord,
		0.018,
	);
	line(
		shape,
		f,
		[
			[6.248, 2.26, 3.12],
			[6.308, 2.666, 3.119],
			[6.371, 2.26, 3.106],
		],
		cord,
	);
	bar(
		shape,
		f,
		[6.311, 2.34, 3.118],
		[6.383, 1.895, 3.136],
		0.053,
		0.033,
		dark,
	);
	dishes(shape, within(f, [6.399, 1.824, 3.143]), 1, 0.139, brass);
	line(
		shape,
		f,
		[
			[2.927, 2.633, 3.134],
			[2.957, 2.218, 3.139],
		],
		cord,
	);
	fabric(shape, f, madder, 3, (u, v) => [
		2.952 + (u - 0.5) * (0.457 - 0.418 * v) + 0.057 * Math.sin(4 * v),
		1.723 + 0.853 * v + 0.021 * Math.sin(12 * u),
		3.163 + 0.052 * Math.cos(17 * u) * (1 - v),
	]);
	potHerbs(shape, within(f, [0.329, 0.15, 3.48]));
	jar(shape, within(f, [0.779, 0.15, 3.526], -0.34), 0.679, 1);
	tub(shape, within(f, [4.72, 0.15, 3.524], 0.307));
	coil(shape, within(f, [5.276, 0.15, 3.494]), 0.214);
}
