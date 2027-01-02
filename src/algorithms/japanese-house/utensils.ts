import { iron, soot, shadow, stone, wood, type Builder } from "../edo/build";
import { quad, turned, toned, type Of, type P } from "../house/pieces";
import { randomOf } from "../random";
import type { V } from "../vector";
import { ink, reed, rod } from "./fittings";

const cast: Of = { stuff: "iron", tint: [0.238, 0.213, 0.186], seed: 214 };
const black: Of = { stuff: "tile", tint: [0.149, 0.123, 0.115], seed: 215 };
const glaze: Of = { ...black, tint: [0.516, 0.583, 0.505] };
const lacquer: Of = { ...ink, tint: [0.32, 0.097, 0.062] };
const dry: Of = { stuff: "straw", tint: [0.828, 0.681, 0.418] };
const spin = (b: Builder, at: V, profile: P[], of: Of, n = 40) =>
	turned(b.out, b.f, at, profile, of, n);

export function dipper(b: Builder) {
	spin(
		b,
		[0, 0, 0],
		[
			[0.001, 0],
			[0.038, 0],
			[0.04, 0.047],
			[0.036, 0.048],
			[0.034, 0.006],
			[0.001, 0.006],
		],
		reed,
		28,
	);
	b.bar([0.034, 0.028, 0], [0.394, 0.036, 0], 0.014, 0.008, reed);
	b.box(0.367, 0.386, 0.03, 0.042, -0.009, 0.009, wood);
}

/** The rim is flush with the mats. The ash bed and the trivet sit below the floor. */
export function brazier(b: Builder, seed: number) {
	const rand = randomOf(seed, 319);
	b.box(-0.212, 0.212, -0.274, -0.169, -0.212, 0.212, stone);
	for (let i = 0; i < 4; i++) {
		const side = b.here([0, 0, 0], (i * Math.PI) / 2);
		side.box(-0.213, 0.213, -0.25, -0.012, 0.177, 0.213, soot);
		side.box(-0.215, 0.186, -0.021, 0.004, 0.186, 0.215, ink);
		side.box(-0.182, 0.18, -0.169, -0.02, 0.174, 0.182, {
			...stone,
			tint: [0.615, 0.575, 0.515],
		});
	}
	for (let j = 0; j < 48; j++) {
		const a = j * 2.4,
			r = rand() * 0.149;
		spin(
			b,
			[r * Math.cos(a), -0.17, r * Math.sin(a)],
			[
				[0.03, 0],
				[0.022, 0.041 * rand()],
				[0.003, 0.051 * rand()],
			],
			j % 4 ? shadow : { stuff: "embers", tint: [0.76, 0.243, 0.074] },
			7,
		);
	}
	for (let i = 0; i < 3; i++) {
		const t = b.here([0, 0, 0], i * 2.094);
		rod(t, [0.135, -0.17, 0], [0.105, -0.023, 0], 0.009, iron);
	}
	spin(
		b,
		[0, 0, 0],
		[
			[0.004, -0.045],
			[0.093, -0.03],
			[0.124, -0.002],
			[0.14, 0.069],
			[0.137, 0.11],
			[0.124, 0.144],
			[0.083, 0.166],
			[0.078, 0.174],
			[0.081, 0.183],
			[0.074, 0.187],
			[0.071, 0.164],
		],
		cast,
		56,
	);
	for (const [r, y] of [
		[0.14, 0.074],
		[0.126, 0.14],
		[0.132, 0.128],
	] as const)
		spin(
			b,
			[0, y, 0],
			[
				[r, 0],
				[r + 0.002, 0.002],
				[r, 0.004],
			],
			iron,
			56,
		);
	for (const s of [-1, 1]) {
		const lug = b.here([s * 0.132, 0.093, 0]);
		const p = (i: number): V => [
			s * 0.013,
			0.017 * Math.sin((i * Math.PI) / 12),
			0.017 * Math.cos((i * Math.PI) / 12),
		];
		for (let j = 0; j < 24; j++)
			rod(lug, p(j), p(j + 1), 0.004, cast, 0.004, 6);
		lug.box(-0.014, 0.014, -0.01, 0.013, -0.008, 0.008, cast);
	}
	spin(
		b,
		[0, 0.18, 0],
		[
			[0.085, 0],
			[0.087, 0.007],
			[0.078, 0.011],
			[0.041, 0.02],
			[0.008, 0.021],
			[0.007, 0.029],
			[0.016, 0.034],
			[0.012, 0.044],
			[0.001, 0.045],
		],
		{ stuff: "iron", tint: [0.396, 0.302, 0.203] },
		48,
	);
}

function whisk(b: Builder) {
	spin(
		b,
		[0, 0, 0],
		[
			[0.001, 0],
			[0.012, 0],
			[0.013, 0.037],
			[0.016, 0.048],
			[0.015, 0.056],
			[0.001, 0.054],
		],
		reed,
		32,
	);
	for (let i = 0; i < 3; i++)
		spin(
			b,
			[0, 0.0455 + i * 0.002, 0],
			[
				[0.016, 0],
				[0.0163, 0.0016],
			],
			ink,
			32,
		);
	for (let j = 0; j < 76; j++) {
		const arm = b.here([0, 0, 0], (j * Math.PI) / 38);
		const pt = (n: number): V => {
			const a = n / 8;
			return [
				0.015 + (j % 2 ? 0.015 : -0.009) * Math.sin(2.12 * a) - 0.006 * a ** 12,
				0.051 + 0.053 * a,
				0,
			];
		};
		for (let i = 0; i < 8; i++)
			arm.bar(pt(i), pt(i + 1), 0.00084, 0.00094, dry);
	}
}

export function service(b: Builder, seed: number) {
	const water = b.here([0.536, 0, 0.015]);
	spin(
		water,
		[0, 0, 0],
		[
			[0.081, 0],
			[0.085, 0.021],
			[0.094, 0.137],
			[0.084, 0.15],
			[0.081, 0.163],
			[0.075, 0.164],
			[0.073, 0.154],
		],
		glaze,
	);
	spin(
		water,
		[0, 0.162, 0],
		[
			[0.087, 0],
			[0.087, 0.006],
			[0.07, 0.01],
			[0.016, 0.014],
			[0.009, 0.026],
			[0.001, 0.027],
		],
		ink,
	);
	const caddy = b.here([0.46, 0, 0.236]);
	spin(
		caddy,
		[0, 0, 0],
		[
			[0.024, 0],
			[0.033, 0.01],
			[0.036, 0.053],
			[0.036, 0.064],
			[0.03, 0.07],
			[0.001, 0.074],
		],
		lacquer,
	);
	spin(
		caddy,
		[0, 0.05, 0],
		[
			[0.0362, 0],
			[0.0362, 0.0014],
		],
		ink,
	);
	const cup = b.here([0.253, 0, 0.289]);
	const start = b.out.position.length;
	spin(
		cup,
		[0, 0, 0],
		[
			[0.026, 0],
			[0.027, 0.009],
			[0.049, 0.016],
			[0.062, 0.032],
			[0.063, 0.059],
			[0.062, 0.078],
			[0.059, 0.082],
			[0.055, 0.08],
			[0.053, 0.049],
			[0.04, 0.023],
			[0.001, 0.02],
		],
		black,
		60,
	);
	// A hand-pinched uneven rim, with the inner and outer faces sharing the deformation.
	const rand = randomOf(seed, 12),
		phase = rand() * 6;
	for (let i = start; i < b.out.position.length; i += 3) {
		const x = b.out.position[i]! - cup.f.at[0],
			z = b.out.position[i + 2]! - cup.f.at[2],
			h = b.out.position[i + 1]! - cup.f.at[1],
			a = Math.atan2(z, x);
		const v = 0.045 * h * Math.sin(a * 3 + phase);
		b.out.position[i]! += v;
		b.out.position[i + 1]! += 0.041 * h * Math.sin(4 * a + phase);
	}
	spin(
		cup,
		[0, 0.048, 0],
		[
			[0.053, 0],
			[0.048, 0.001],
			[0.001, 0.0005],
		],
		{ stuff: "tile", tint: [0.349, 0.421, 0.161] },
		48,
	);
	for (let j = 0; j < 72; j++) {
		const a = j * 2.4,
			r = Math.sqrt(rand()) * 0.044;
		spin(
			cup,
			[Math.cos(a) * r, 0.049, r * Math.sin(a)],
			[
				[0.0007 + rand() * 0.002, 0],
				[0.0001, 0.0004],
			],
			{
				stuff: "tile",
				tint: toned([0.52, 0.558, 0.292], 0.74 + 0.54 * rand()),
			},
			6,
		);
	}
	whisk(b.here([0.36, 0, 0.198]));
	const scoop = b.here([0.405, 0.074, 0.236], 0.176);
	for (let i = 0; i < 20; i++) {
		const p = (j: number): V => [j * 0.009, 0.024 * (j / 20) ** 10, 0];
		scoop.bar(p(i), p(i + 1), 0.006 + 0.00032 * i, 0.0023, dry);
	}
}

export function flower(b: Builder) {
	spin(
		b,
		[0, 0, 0],
		[
			[0.031, 0],
			[0.05, 0.055],
			[0.046, 0.124],
			[0.021, 0.168],
			[0.02, 0.223],
			[0.023, 0.229],
			[0.017, 0.236],
			[0.015, 0.188],
		],
		{ ...black, tint: [0.26, 0.186, 0.145] },
	);
	for (let i = 0; i < 3; i++) {
		const stem = b.here([0, 0.195, 0], i * 2.41);
		const h = 0.28 + i * 0.107;
		rod(stem, [0, 0, 0], [0.045, 0.18, 0], 0.003, wood);
		rod(stem, [0.045, 0.18, 0], [0.14, h, 0], 0.003, wood, 0.0016);
		for (let k = 0; k < 5; k++) {
			const leaf = stem.here(
				[0.046 + k * 0.018, 0.18 + k * (h - 0.18) * 0.18, 0],
				k * 2.4,
			);
			quad(
				b.out,
				leaf.f,
				[
					[0, 0, 0],
					[0.049, 0.012, 0.019],
					[0.103, 0.048, 0],
					[0.063, 0.038, -0.017],
				],
				{ stuff: "leaves", tint: [0.247, 0.347, 0.166] },
			);
		}
		for (let n = 0; n < 7; n++) {
			const petal = stem.here([0.14, h, 0], n * 0.898);
			quad(
				b.out,
				petal.f,
				[
					[0, 0, 0],
					[0.019, 0.004, 0.016],
					[0.029, 0.027, 0],
					[0.016, 0.017, -0.015],
				],
				{
					stuff: "cloth",
					tint: i === 2 ? [0.776, 0.249, 0.177] : [0.913, 0.848, 0.707],
				},
			);
		}
	}
}
