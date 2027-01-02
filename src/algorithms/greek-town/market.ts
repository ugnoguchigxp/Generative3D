import {
	bar,
	frame,
	toned,
	turned,
	within,
	type Built,
	type Frame,
	type Of,
} from "../house/pieces";
import {
	brass,
	cream,
	dark,
	red,
	stone,
	surface,
	wood,
	workshop,
	type Yard,
} from "./build";
import {
	cord,
	dishes,
	fabric,
	flax,
	hanging,
	indigo,
	jar,
	line,
	madder,
	myrtle,
	ochre,
	saffron,
	slip,
	sling,
} from "./craft";
import { face } from "./ornament";
import { fitting, type GreekTown, type Home } from "./plan";
import { produce } from "./produce";
function shop({ box, beam }: Yard, z: number) {
	// The counter stops short of the far jamb, leaving the customer entrance free.
	box(cream, 82, 0, z, 0.2, 3.12, 6.1);
	box(cream, 82.2, 0, z, 3.66, 3.12, 0.2);
	// A closed door in the partition towards the private rooms.
	box(cream, 82.2, 0, z + 5.9, 1.08, 3.12, 0.2);
	box(cream, 84.49, 0, z + 5.9, 1.37, 3.12, 0.2);
	box(cream, 83.28, 2.12, z + 5.9, 1.21, 1, 0.2);
	box(dark, 83.28, 0, z + 5.94, 1.21, 2.12, 0.12);
	box(wood, 83.16, 2.09, z + 5.84, 1.45, 0.15, 0.32);
	box(brass, 84.26, 1.04, z + 5.88, 0.08, 0.13, 0.06);
	for (const b of [z + 0.35, z + 5.75]) {
		box(wood, 85.7, 0, b - 0.1, 0.25, 3.02, 0.2);
		box(stone, 85.64, 0, b - 0.16, 0.36, 0.36, 0.32);
	}
	box(dark, 85.7, 2.71, z, 0.33, 0.37, 6.1);
	const gold = surface("cloth", [0.79, 0.504, 0.26]);
	const linen = surface("cloth", [0.89, 0.807, 0.658]);
	for (const b of [z + 0.35, z + 5.75]) {
		beam(wood, [85.87, 2.91, b], [87.03, 2.5, b], 0.09, 0.09);
		beam(wood, [85.87, 2.08, b], [86.88, 2.54, b], 0.07, 0.07);
	}
	for (let i = 0; i < 12; i++) {
		const b = z + 0.3 + i * 0.5;
		const m = i % 4 === 0 || i % 4 === 3 ? (z < 15 ? gold : indigo) : linen;
		beam(m, [85.99, 2.93, b], [87.1, 2.54, b], 0.5, 0.038);
		box(m, 87.08, 2.37, b - 0.25, 0.04, 0.175, 0.5);
		box(red, 87.121, 2.409, b - 0.25, 0.006, 0.019, 0.5);
		for (let j = 0; j < 6; j++)
			box(m, 87.086, 2.306, b - 0.239 + j * 0.083, 0.022, 0.065, 0.051);
	}
	box(wood, 85.14, 0, z + 0.39, 0.66, 0.79, 3.66);
	box(dark, 85.05, 0.79, z + 0.31, 0.84, 0.1, 3.83);
	for (const height of [0.097, 0.668])
		box(dark, 85.799, height, z + 0.38, 0.057, 0.087, 3.68);
	for (let k = 0; k < 12; k++)
		box(
			k % 3 === 0 ? dark : wood,
			85.796,
			0.174,
			z + 0.399 + k * 0.301,
			0.037,
			0.491,
			0.285,
		);
	for (let k = 0; k < 6; k++)
		box(wood, 82.2, 2.96, z + 0.368 + k * 1.067, 3.626, 0.161, 0.152);
	for (const y of [0.72, 1.54]) box(wood, 82.2, y, z + 0.25, 0.57, 0.105, 5.6);
	for (const b of [z + 0.53, z + 2.92, z + 5.57]) {
		box(dark, 82.21, 0, b, 0.095, 1.94, 0.11);
		for (const h of [0.72, 1.54])
			beam(
				wood,
				[82.27, h - 0.38, b + 0.055],
				[82.692, h, b + 0.055],
				0.069,
				0.072,
			);
	}
}

// The projecting board can be read from either approach along the avenue.
function sign(shape: Built, f: Frame, pottery: boolean) {
	const { block } = face(shape, f);
	block(wood, -3.58, 2.784, 0.1, 0.132, 0.13, 1.32);
	bar(
		shape,
		f,
		[-3.514, 2.286, 0.16],
		[-3.514, 2.79, 0.74],
		0.084,
		0.082,
		wood,
	);
	for (const z of [0.59, 1.17])
		line(
			shape,
			f,
			[
				[-3.51, 2.83, z],
				[-3.51, 2.48, z],
			],
			brass,
			0.022,
		);
	for (const s of [-1, 1]) {
		const side = within(f, [-3.51, 0, 0.884], (s * Math.PI) / 2);
		const { block, disc, palm } = face(shape, side);
		block(dark, -0.389, 1.64, 0, 0.778, 0.893, 0.038);
		block(pottery ? slip : indigo, -0.344, 1.685, 0.038, 0.688, 0.8, 0.012);
		for (const x of [-0.317, 0.317]) {
			block(saffron, x - 0.008, 1.704, 0.05, 0.016, 0.757, 0.005);
			disc(brass, x, 2.5, 0.039, 0.017, 0.013);
		}
		for (const y of [1.714, 2.44])
			block(saffron, -0.317, y, 0.05, 0.634, 0.015, 0.005);
		if (pottery) {
			const emblem = within(side, [0, 1.807, 0.061]);
			const { block, disc } = face(shape, emblem);
			disc(ochre, 0, 0.225, 0, 0.15, 0.014);
			block(ochre, -0.057, 0.263, 0, 0.114, 0.204, 0.017);
			block(ochre, -0.103, 0.456, 0, 0.206, 0.049, 0.019);
			block(ochre, -0.094, 0.036, 0, 0.188, 0.043, 0.019);
			for (const x of [-1, 1])
				line(
					shape,
					emblem,
					[
						[0.124 * x, 0.27, 0.008],
						[0.189 * x, 0.396, 0.008],
						[0.048 * x, 0.439, 0.008],
					],
					ochre,
					0.028,
				);
			for (const h of [0.182, 0.24])
				block(slip, -0.145, h, 0.017, 0.29, 0.024, 0.005);
		} else palm(0, 1.924, 0.057, 0.385, flax, saffron);
	}
}
function potteryShop({ shape, props }: Yard, f: Frame, z: number) {
	const { block, disc } = face(shape, f);
	for (const [level, y] of [0.825, 1.645].entries()) {
		let x = -2.32;
		for (let i = 0; i < 10; i++) {
			const place = within(f, [x, y, -3.401], 0.33 * Math.sin(i * 2 + level));
			if ((i + level * 3) % 4 === 2)
				dishes(shape, place, 4 + (i % 5), 0.198, i % 3 ? slip : ochre);
			else if ((i + level) % 5 === 0)
				props.push(fitting("hydria", 82.5, y, z + 3.05 - x, 1.1));
			else
				jar(
					shape,
					place,
					0.41 + 0.078 * ((i * 3 + level) % 4),
					1 + ((i + level) % 3),
				);
			x += 0.523;
		}
	}
	for (const [i, x] of [-2.21, -1.16, 0.58, 1.52, 2.23].entries())
		jar(
			shape,
			within(f, [x, 0, -2.65], i * 1.22),
			[1.22, 1.05, 1.14, 0.89, 0.71][i]!,
			i % 2,
			true,
		);
	// A narrow second tier, with the legs mortised into the counter.
	for (const u of [-0.82, 0.51, 1.71, 2.48])
		block(wood, u, 0.89, -0.756, 0.069, 0.331, 0.24);
	block(dark, -0.923, 1.221, -0.82, 3.55, 0.058, 0.416);
	for (let i = 0; i < 7; i++) {
		const place = within(
			f,
			[-0.671 + i * 0.49, 1.279, -0.614],
			Math.sin(i * 3.5) * 0.53,
		);
		if (i === 3) dishes(shape, place, 5, 0.185, ochre);
		else
			jar(
				shape,
				place,
				[0.622, 0.479, 0.387, 0.47, 0.54, 0.745, 0.46][i]!,
				(i % 3) + 1,
			);
	}
	for (let k = 0; k < 7; k++) {
		const x = -0.69 + k * 0.497;
		const place = within(f, [x, 0.89, -0.184]);
		if (k === 2 || k === 3) jar(shape, place, k === 2 ? 0.427 : 0.319, k);
		else
			dishes(
				shape,
				place,
				[4, 2, 1, 1, 5, 4, 2][k]!,
				k === 5 ? 0.134 : 0.17,
				k % 2 ? slip : ochre,
			);
		disc(brass, x, 0.71, -0.049, 0.022, 0.018);
	}
	for (const [i, x] of [2.39, 3.069, 3.764, -3.32, -3.952].entries()) {
		jar(
			shape,
			within(f, [x, 0.024, 0.42], 0.42 + i * 1.47),
			[0.651, 0.962, 0.627, 1.124, 0.576][i]!,
			i === 3 ? 1 : i % 3,
			i === 1 || i === 3,
		);
	}
}
const dyes = [madder, saffron, indigo, flax, myrtle];
export function roll(shape: Built, f: Frame, mat: Of, length: number) {
	const axis = { ...f, y: f.z, z: [0, -1, 0] as const };
	turned(
		shape,
		axis,
		[0, 0, 0],
		[
			[0.008, 0],
			[0.119, 0],
			[0.129, 0.016],
			[0.129, length - 0.014],
			[0.119, length],
			[0.012, length],
		],
		mat,
		14,
	);
	for (const t of [0.089, length - 0.13])
		turned(
			shape,
			axis,
			[0, t, 0],
			[
				[0.13, 0],
				[0.133, 0.005],
				[0.132, 0.022],
				[0.13, 0.025],
			],
			cord,
			14,
		);
	for (const r of [0.026, 0.046, 0.065, 0.081, 0.101, 0.116])
		turned(
			shape,
			axis,
			[0, length, 0],
			[
				[r - 0.005, 0.003],
				[r, 0.009],
				[r + 0.004, 0.003],
			],
			{ ...mat, tint: toned(mat.tint, 0.58) },
			22,
		);
}
function weaver(shape: Built, f: Frame) {
	const { block } = face(shape, f);
	block(wood, -2.832, 2.137, -2.709, 5.64, 0.084, 0.087);
	for (let i = 0; i < 7; i++) {
		const mat = dyes[(i * 3 + 1) % 5]!;
		const y = 0.39 + 0.182 * (i % 3);
		hanging(
			shape,
			within(f, [-2.29 + i * 0.765, y, -2.641]),
			mat,
			0.778,
			2.19 - y,
			1 + (i % 3),
			0.043,
		);
	}
	for (const [j, y] of [0.825, 1.645].entries())
		for (let i = 0; i < 16; i++)
			for (let k = 0; k < (i % 5 === 0 ? 1 : 2); k++) {
				const place = within(f, [
					-2.46 + 0.329 * i,
					y + 0.129 + 0.258 * k,
					-3.65,
				]);
				roll(
					shape,
					place,
					dyes[(i + 2 * k + 3 * j) % 5]!,
					0.45 + 0.072 * Math.sin(i * 5),
				);
			}
	// A long hanging sample forms the edge of the doorway. Short ones leave the counter visible.
	block(dark, -2.789, 2.342, -0.037, 5.58, 0.083, 0.091);
	for (const [i, x] of [-2.589, 1.404, 2.174].entries()) {
		const y = i ? 1.61 + 0.15 * i : 0.33;
		hanging(
			shape,
			within(f, [x, y, 0.027]),
			[madder, saffron, indigo][i]!,
			i ? 0.767 : 0.494,
			2.381 - y,
			i + 1,
			0.037,
		);
	}
	for (let i = 0; i < 6; i++) {
		const x = 1.169 + 0.266 * i;
		for (let j = 0; j < (i === 0 || i === 5 ? 1 : i === 3 ? 3 : 2); j++)
			roll(
				shape,
				within(f, [x, 0.89 + 0.129 + 0.257 * j, -0.726]),
				dyes[(i + 3 * j) % 5]!,
				0.746 + 0.079 * Math.sin(i * 9),
			);
	}
	for (const [i, x] of [-0.642, -0.038, 0.582].entries()) {
		const mat = [indigo, flax, madder][i]!;
		for (let k = 0; k < 2 + i; k++) {
			block(
				dyes[(k + i * 2) % 5]!,
				x - 0.272,
				0.89 + k * 0.069,
				-0.703,
				0.551,
				0.067,
				0.529,
			);
		}
		const y = 0.91 + (2 + i) * 0.069;
		fabric(
			shape,
			f,
			mat,
			1 + i,
			(u, v) => {
				const fold = Math.sin(u * 19 + i) * 0.025;
				return [
					x + 0.58 * (u - 0.5),
					y - Math.max(0, 0.5 - v) * (1.13 - 0.187 * i) + fold * (1 - v),
					0.084 + fold - Math.max(0, v - 0.5) * 1.47,
				];
			},
			24,
			8,
		);
	}
}
export function houseShop(yard: Yard, h: Home) {
	if (!h.shop) return;
	const { z } = h.shop;
	const f = frame([85.9, 0, z + 3.05], Math.PI / 2);
	shop(yard, z);
	sign(yard.shape, f, h.north);
	const { block, disc } = face(yard.shape, f);
	for (const x of [-0.884, 0.023, 0.926, 1.829, 2.649]) {
		block(dark, x - 0.037, 0.169, -0.072, 0.074, 0.505, 0.041);
		for (const y of [0.225, 0.611]) disc(brass, x, y, -0.031, 0.019, 0.015);
	}
	for (const x of [-0.428, 0.475, 1.378, 2.249]) {
		block(brass, x - 0.054, 0.493, -0.075, 0.108, 0.133, 0.022);
		disc(dark, x, 0.583, -0.052, 0.042, 0.023);
		line(
			yard.shape,
			f,
			[
				[x - 0.027, 0.583, -0.036],
				[x - 0.068, 0.54, 0.003],
				[x - 0.059, 0.476, 0.009],
				[x, 0.454, 0.009],
				[x + 0.059, 0.476, 0.009],
				[x + 0.068, 0.54, 0.003],
				[x + 0.027, 0.583, -0.036],
			],
			brass,
			0.017,
		);
	}
	for (const u of [-2.7, 2.7]) {
		for (const y of [0.428, 2.14]) {
			block(brass, u - 0.104, y, 0.048, 0.208, 0.049, 0.016);
			disc(brass, u, y + 0.024, 0.062, 0.027, 0.024);
		}
	}
	if (!h.north)
		for (const x of [-2.681, 2.69])
			block(wood, x - 0.034, 2.173, -2.711, 0.067, 0.852, 0.068);
	const l = within(f, [-1.236, 1.565, 0.086], 0.42);
	sling(yard.shape, l);
	block(wood, -1.271, 2.292, -0.046, 0.072, 0.511, 0.218);
	if (h.north) potteryShop(yard, f, z);
	else weaver(yard.shape, f);
}

export function market(t: GreekTown) {
	const yard = workshop();
	for (const h of t.houses) houseShop(yard, h);
	produce(yard, t.stall);
	return yard.result;
}
