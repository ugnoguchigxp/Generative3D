import type { V } from "../../vector";
import { randomOf } from "../../random";
import { sides } from "./index";
import {
	beam,
	brass,
	cedar,
	dark,
	dye,
	metal,
	red,
	rope,
	rust,
	wood,
	type Kit,
} from "./kit";

/** Interleaved rims, a dark woven interior, and a bent cane handle. */
export function basket(k: Kit, r = 0.33, full = false) {
	const cane = dye(0xb8864c, "planks");
	k.lathe(
		cane,
		[0, 0, 0],
		[
			[0.72 * r, 0],
			[r, 1.1 * r],
			[0.93 * r, 1.12 * r],
			[0.68 * r, 0.08 * r],
			[0, 0.08 * r],
		],
		18,
	);
	for (const h of [0.09, 0.21, 0.96, 1.06]) {
		const a = r * (0.735 + h * 0.254);
		k.lathe(
			h < 1 ? wood : rope,
			[0, r * h, 0],
			[
				[a, 0],
				[a + 0.004, r * 0.064],
			],
			18,
		);
	}
	for (let i = 0; i < 12; i++) {
		const f = k.local(0, 0, 0, (i * Math.PI) / 6);
		f.rod(rope, [0, 0.052 * r, 0.728 * r], [0, 1.1 * r, r], 0.017);
	}
	const arch = (j: number): V => [
		r * Math.cos((j * Math.PI) / 12),
		r * (1.01 + 1.03 * Math.sin((j * Math.PI) / 12)),
		0,
	];
	for (let i = 0; i < 12; i++) k.pole(cedar, arch(i), arch(i + 1), 0.028, 6);
	if (!full) return;
	const rng = randomOf(138);
	for (let i = 0; i < 37; i++) {
		const a = i * 2.4,
			d = r * Math.sqrt(i / 58),
			h = 1.31 * r - 0.39 * d;
		k.lathe(
			dye(rng() > 0.32 ? 0xba6d35 : 0xc5954e, "paint"),
			[Math.cos(a) * d, h, Math.sin(a) * d],
			[
				[0, -0.18 * r],
				[0.17 * r, -0.09 * r],
				[0.2 * r, 0.04 * r],
				[0.12 * r, 0.14 * r],
				[0, 0.135 * r],
			],
			7,
		);
	}
	k.lathe(
		dark,
		[0, r, 0],
		[
			[r * 0.95, 0],
			[0, 0],
		],
	);
}

export function logs(k: Kit, layers = 5) {
	const cut = dye(0xc49d6d, "paint");
	const rand = randomOf(604, layers);
	for (let i = 0; i < layers; i++)
		for (let j = 0; j < 8 - i; j++) {
			const x = 0.158 * (j - (7 - i) / 2),
				y = 0.08 + 0.137 * i,
				end = 0.34 + 0.109 * rand();
			k.pole(i % 2 ? beam : wood, [x, y, -0.41], [x, y, end], 0.158, 9);
			k.pole(cut, [x, y, end - 0.002], [x, y, end + 0.007], 0.127, 9);
		}
}

/** A tied, slatted chest that stacks on its runners. */
export function load(k: Kit) {
	for (let i = 0; i < 5; i++)
		k.block(i % 2 ? cedar : wood, 0, i * 0.139 + 0.072, 0, 1.32, 0.135, 0.84);
	for (const i of sides) {
		k.block(beam, i * 0.53, 0.362, 0, 0.088, 0.724, 0.89);
		k.block(rope, i * 0.342, 0.356, 0, 0.026, 0.712, 0.862);
		k.block(rope, i * 0.3, 0.356, 0, 0.019, 0.713, 0.862);
		k.block(metal, 0, 0.384, i * 0.434, 0.28, 0.143, 0.04);
		k.block(brass, 0, 0.385, i * 0.46, 0.045, 0.045, 0.025);
	}
}

/** Hoe, fork and rake rest against the sill with their heads on the ground. */
export function tools(k: Kit) {
	for (let i = -1; i <= 1; i++) {
		const x = i * 0.35;
		k.pole(cedar, [x, 0.164, 0.31], [x * 0.82, 1.53 + 0.27 * i, 0], 0.046);
		k.block(i === 0 ? beam : metal, x, 0.2, 0.3, 0.314, 0.049, 0.077);
		if (i < 0) k.rod(metal, [x, 0.2, 0.32], [x, 0.012, 0.433], 0.256, 0.025);
		else {
			const count = i ? 3 : 7;
			for (let j = 0; j < count; j++) {
				const u = x + 0.27 * (j / (count - 1) - 0.5);
				k.pole(i ? metal : wood, [u, 0.21, 0.31], [u, 0.01, 0.399], 0.02, 6);
			}
		}
	}
}

/** Wet lengths double over a bamboo pole. Folds narrow at the pole and open out towards the hem. */
export function drying(k: Kit) {
	for (const i of sides) {
		k.pole(beam, [i * 1.94, 0, 0], [i * 1.94, 2.74, 0], 0.098);
		for (const j of sides)
			k.rod(wood, [i * 1.94, 0, j * 0.37], [i * 1.94, 0.82, 0], 0.075);
		k.block(wood, i * 1.94, 0.048, 0, 0.16, 0.096, 0.89);
	}
	k.pole(cedar, [-2.05, 2.58, 0], [2.05, 2.58, 0], 0.083);
	for (let i = 0; i < 4; i++) {
		const x = (i - 1.5) * 0.91,
			drop = [1.83, 1.4, 2.09, 1.67][i]!;
		const cloth = dye(
			[0x435c74, 0xbb8549, 0x803f35, 0x557565][i]!,
			"cloth",
			i + 1,
		);
		const point = (u: number, t: number, side: number): V => [
			x + u + 0.044 * t * t,
			2.623 - drop * t - 0.028 * Math.cos(7 * u) * t,
			side * 0.054 + 0.083 * t * Math.cos(24 * u + i) + 0.145 * t * t,
		];
		for (let j = 0; j < 18; j++) {
			const u = (j - 9) * 0.044,
				v = u + 0.044;
			k.face(
				cloth,
				point(u, 0, -1),
				point(v, 0, -1),
				point(v, 0, 1),
				point(u, 0, 1),
			);
			for (const side of sides) {
				const n = side > 0 ? 10 : 6;
				for (let m = 0; m < n; m++) {
					const a = m / 10,
						b = a + 0.1;
					k.face(
						cloth,
						point(u, b, side),
						point(v, b, side),
						point(v, a, side),
						point(u, a, side),
						[u, -drop * b],
					);
				}
			}
			for (const t of [0.91, 0.94])
				k.rod(rope, point(u, t, 1), point(v, t, 1), 0.014);
		}
	}
}

export function bench(k: Kit) {
	for (const i of sides) {
		for (const j of sides)
			k.block(beam, i * 1.14, 0.41, 0.304 * j, 0.137, 0.82, 0.122);
		k.block(wood, i * 1.14, 0.234, 0, 0.118, 0.102, 0.876);
	}
	k.block(wood, 0, 0.25, 0, 2.46, 0.123, 0.125);
	for (const j of [-1, 0, 1])
		k.block(j === 0 ? wood : cedar, 0, 0.858, j * 0.31, 2.78, 0.101, 0.307);
	return k.local(0, 0.9085, 0);
}

export function joinery(k: Kit) {
	const top = bench(k);
	// Part-assembled window grille, loose battens, iron blade, mallet, shavings.
	for (const i of sides)
		top.block(beam, -0.463, 0.05, 0.305 * i, 1.57, 0.1, 0.076);
	for (let j = 0; j < 11; j++)
		top.block(cedar, -1.16 + j * 0.078, 0.033, 0, 0.043, 0.066, 0.55);
	for (let j = 0; j < 4; j++)
		top.block(cedar, 0.827 + 0.058 * j, 0.022, -0.103, 0.046, 0.044, 0.55);
	const hammer = top.local(0.65, 0, 0.26, 0.16);
	hammer.block(wood, 0.146, 0.033, 0, 0.489, 0.052, 0.06);
	hammer.block(beam, -0.057, 0.068, 0, 0.145, 0.136, 0.277);
	top.block(metal, 0.479, 0.016, -0.121, 0.06, 0.032, 0.164);
	top.pole(rust, [0.48, 0.029, -0.19], [0.48, 0.029, -0.397], 0.058);
	for (let j = 0; j < 36; j++) {
		const u = 0.48 + 0.021 * j;
		top
			.local(u, 0, 0.39 * Math.sin(j * 2.4), j)
			.block(rope, 0, 0.004, 0, 0.016, 0.008, 0.059);
	}
}

export function arms(k: Kit) {
	for (const i of sides) {
		k.block(wood, 0.95 * i, 0.71, 0, 0.095, 1.42, 0.113);
		k.block(beam, 0.95 * i, 0.073, 0, 0.21, 0.146, 0.7);
	}
	for (const y of [0.18, 1.32]) k.block(red, 0, y, 0, 2.1, 0.092, 0.113);
	for (let i = -3; i <= 3; i++) {
		const x = i * 0.256;
		k.pole(beam, [x, 0, 0.218], [x, 2.21, -0.009], 0.052);
		k.pole(brass, [x, 2.1, 0], [x, 2.213, -0.009], 0.076);
		for (const s of sides) {
			k.face(
				metal,
				[x, 2.196, 0.026 * s],
				[x + 0.075 * s, 2.246, -0.014],
				[x, 2.582, -0.048],
				[x, 2.246, 0.026 * s],
			);
			k.rod(rust, [x, 2.099, 0.02], [x + 0.061 * s, 1.849, 0.143], 0.038);
		}
	}
}
