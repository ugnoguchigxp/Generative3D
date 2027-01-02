import {
	bar,
	frame,
	turned,
	within,
	toned,
	type Built,
	type Frame,
} from "../house/pieces";
import { randomOf } from "../random";
import { brass, dark, wood, surface, type Yard } from "./build";
import {
	coil,
	cord,
	fabric,
	flax,
	hanging,
	jar,
	line,
	madder,
	myrtle,
	saffron,
	tub,
} from "./craft";
import { face } from "./ornament";
import { fitting, type Rect } from "./plan";

export function balance(shape: Built, f: Frame) {
	turned(
		shape,
		f,
		[0, 0, 0],
		[
			[0.149, 0],
			[0.143, 0.047],
			[0.059, 0.074],
			[0.024, 0.146],
			[0.021, 0.883],
			[0.046, 0.921],
			[0.002, 0.957],
		],
		brass,
		14,
	);
	bar(
		shape,
		f,
		[-0.37, 0.825, 0.047],
		[0.37, 0.867, 0.047],
		0.034,
		0.031,
		brass,
	);
	for (const side of [-1, 1]) {
		const x = side * 0.351,
			y = 0.38 + side * 0.02;
		turned(
			shape,
			f,
			[x, y, 0.047],
			[
				[0.001, 0],
				[0.109, 0.007],
				[0.168, 0.062],
				[0.17, 0.079],
				[0.15, 0.072],
				[0.108, 0.02],
				[0.001, 0.016],
			],
			brass,
			16,
		);
		for (let j = 0; j < 3; j++) {
			const a = (j * Math.PI * 2) / 3;
			line(
				shape,
				f,
				[
					[x, y + 0.466, 0.047],
					[x + 0.165 * Math.cos(a), y + 0.073, 0.047 + 0.165 * Math.sin(a)],
				],
				cord,
				0.008,
			);
		}
	}
	for (let i = 0; i < 3; i++)
		turned(
			shape,
			f,
			[-0.28 + i * 0.108, 0, 0.166],
			[
				[0.051, 0],
				[0.04, 0.054 + i * 0.019],
				[0.005, 0.064 + i * 0.019],
			],
			brass,
			8,
		);
}
export function fruit(shape: Built, f: Frame, kind: number) {
	const rng = randomOf(395, kind);
	const { block, disc } = face(shape, f);
	for (let i = 0; i < 5; i++)
		block(wood, -0.471 + i * 0.19, 0, -0.348, 0.184, 0.043, 0.696);
	for (const s of [-1, 1]) {
		for (const t of [-1, 1])
			block(dark, 0.443 * s - 0.025, 0, 0.309 * t - 0.025, 0.05, 0.243, 0.05);
		for (const y of [0.036, 0.138]) {
			block(wood, -0.482, y, 0.346 * s - 0.016, 0.964, 0.088, 0.032);
			block(wood, 0.486 * s - 0.016, y, -0.33, 0.032, 0.088, 0.66);
			for (const t of [-1, 1])
				disc(brass, t * 0.444, y + 0.044, 0.361, 0.012, 0.007);
		}
	}
	const colors = [
		[0.738, 0.285, 0.139],
		[0.552, 0.59, 0.221],
		[0.416, 0.244, 0.295],
		[0.838, 0.571, 0.229],
	] as const;
	for (let j = 0; j < 3; j++)
		for (let i = 0; i < 7 - j; i++)
			for (let k = 0; k < 5 - j; k++) {
				if (j === 2 && rng() < 0.26) continue;
				const x = (i - 3 + j * 0.5) * 0.121 + rng() * 0.019,
					z = (k - 2 + j * 0.5) * 0.114 + rng() * 0.019;
				const r = 0.055 + rng() * 0.013,
					y = 0.045 + j * 0.094;
				const mat = surface("paint", toned(colors[kind]!, 0.84 + rng() * 0.31));
				if (kind === 2) {
					for (let a = 0; a < 7; a++) {
						const th = a * 2.395;
						const b = 0.041 * Math.cos(th),
							c = 0.038 * Math.sin(th);
						turned(
							shape,
							f,
							[x + b, y + a * 0.012, z + c],
							[
								[0.003, 0],
								[0.031, 0.024],
								[0.027, 0.046],
								[0.002, 0.062],
							],
							mat,
							6,
						);
					}
				} else
					turned(
						shape,
						f,
						[x, y, z],
						[
							[0.004, 0],
							[r * 0.83, r * 0.361],
							[r, r],
							[r * 0.72, r * 1.807],
							[0.004, r * 1.97],
						],
						mat,
						8,
					);
				if (j > 0 && rng() < 0.54)
					bar(
						shape,
						f,
						[x, y + 1.86 * r, z],
						[x + 0.021, y + 2.18 * r, z],
						0.011,
						0.011,
						dark,
					);
			}
}
export function produce(yard: Yard, rect: Rect) {
	const { shape, props } = yard;
	const { x, z, wide } = rect;
	const f = frame([x + wide / 2, 0, z], Math.PI);
	const { block } = face(shape, f);
	for (const u of [-2.61, 2.61]) {
		for (const v of [-2.29, -0.145]) {
			block(wood, u - 0.055, 0, v - 0.055, 0.11, v < -1 ? 2.93 : 2.39, 0.11);
			for (let i = 0; i < 5; i++)
				block(
					cord,
					u - 0.064,
					2.099 + 0.027 * i,
					v - 0.065,
					0.128,
					0.022,
					0.13,
				);
		}
		bar(shape, f, [u, 2.336, 0.191], [u, 2.893, -2.51], 0.098, 0.083, dark);
	}
	block(wood, -2.754, 2.276, -0.202, 5.51, 0.095, 0.092);
	block(wood, -2.754, 2.742, -2.334, 5.51, 0.105, 0.096);
	for (let i = 0; i < 9; i++) {
		const mat = i % 2 === 0 ? myrtle : flax;
		const at = (u: number, v: number) => {
			const a = (u + i) / 9;
			return [
				5.616 * (a - 0.5),
				2.409 +
					0.554 * v -
					0.194 * Math.sin(v * Math.PI) -
					0.044 * Math.sin(a * Math.PI) +
					0.014 * Math.sin(6.28 * u),
				0.269 - 2.867 * v,
			] as const;
		};
		fabric(shape, f, mat, 0, at, 6, 10);
		fabric(
			shape,
			f,
			mat,
			2,
			(u, v) => {
				const [a, b, c] = at(u, 0);
				return [
					a,
					b - (1 - v) * (0.182 + 0.062 * Math.sin(u * Math.PI)),
					c + 0.024 * Math.cos(11 * u),
				];
			},
			12,
			2,
		);
	}
	for (const [i, u] of [-1.715, 0.052, 1.756].entries()) {
		fabric(shape, f, i === 1 ? myrtle : flax, 3, (a, v) => {
			const wave = 0.07 * Math.sin(a * 23) + 0.032 * Math.sin(a * 19);
			return [
				u + (a - 0.5) * 1.766,
				2.813 - (1 - v) * (i === 1 ? 2.163 : 0.744 + 0.158 * Math.cos(a * 6)),
				-2.272 + wave * (1 - v),
			];
		});
	}
	for (const u of [-2.19, -0.71, 0.741, 2.19]) {
		for (const v of [-1, -0.255])
			block(wood, u - 0.052, 0, v - 0.053, 0.104, 0.803, 0.106);
		bar(shape, f, [u, 0.268, -0.292], [u, 0.781, -0.91], 0.063, 0.057, wood);
	}
	for (let i = 0; i < 6; i++)
		block(wood, -2.41, 0.799, -1.146 + 0.178 * i, 4.82, 0.073, 0.174);
	for (const y of [0.196, 0.668])
		block(dark, -2.34, y, -0.217, 4.68, 0.11, 0.093);
	for (let i = 0; i < 4; i++)
		fruit(shape, within(f, [-1.846 + i * 1.038, 0.872, -0.591]), i);
	balance(shape, within(f, [1.891, 0.872, -0.482]));
	hanging(shape, within(f, [-0.441, 0.157, -0.094]), madder, 1.43, 0.695, 1);
	for (let i = 0; i < 7; i++) {
		const a = -2.16 + i * 0.304,
			b = 1.613 + (i % 3) * 0.125;
		line(
			shape,
			f,
			[
				[a, 2.37, -0.147],
				[a + 0.014, b, -0.172],
			],
			cord,
			0.017,
		);
		for (let j = 0; j < 9; j++) {
			const angle = j * 2.4;
			turned(
				shape,
				f,
				[
					a + Math.cos(angle) * 0.057,
					b + j * 0.036,
					-0.171 + Math.sin(angle) * 0.057,
				],
				[
					[0.012, 0],
					[0.05, 0.037],
					[0.053, 0.073],
					[0.023, 0.09],
					[0.013, 0.131],
				],
				i % 2 ? saffron : flax,
				8,
			);
		}
	}
	for (const u of [-2.18, -1.36, 1.951])
		jar(shape, within(f, [u, 0, -1.916], u), 1.015, u < 0 ? 0 : 2, true);
	for (let i = 0; i < 2; i++) {
		const centre = x + wide / 2 - 1.03 - i * 0.58;
		block(wood, 0.739 + i * 0.58, 0, -0.807, 0.561, 0.102, 0.55);
		props.push(fitting("basket", centre, 0.102, z + 0.537, i));
	}
	tub(shape, within(f, [-2.054, 0, -0.521]));
	coil(shape, within(f, [-1.448, 0, -0.522]), 0.186);
}
