/** An old writing stands where the letters will be, each sign of it turns over, and one can read it. */
import type { Flat } from "../../../algorithms/solid";
import type { Drawn } from "../../../algorithms/solid";
import { smooth } from "../../../algorithms/vector";
import {
	band,
	box,
	BRASS,
	hoop,
	type Moves,
	round,
	signsIn,
	sized,
	stock,
	towards,
} from "../kit";
import { grounds } from "../plan";

const SAND = [0.82, 0.68, 0.45] as const;
/** Signs one metre high, more or less, about their middle: an eye, water, a feather, the sun, a loaf, a bird, a mouth, and a rope. */
const signs: Drawn[][] = [
	[
		[
			band(
				[
					[-0.5, 0.05],
					[-0.25, 0.25],
					[0.05, 0.3],
					[0.32, 0.18],
					[0.5, 0],
				],
				0.08,
			),
		],
		[
			band(
				[
					[-0.46, 0.02],
					[-0.15, -0.16],
					[0.18, -0.14],
					[0.42, 0.02],
				],
				0.07,
			),
		],
		[round(0.13, [0, 0.07], 20)],
		[
			band(
				[
					[-0.06, -0.16],
					[-0.1, -0.45],
				],
				0.07,
			),
		],
		[
			band(
				[
					[0.12, -0.14],
					[0.26, -0.32],
					[0.42, -0.4],
					[0.46, -0.28],
				],
				0.065,
			),
		],
	],
	[0.24, 0, -0.24].map((y) => [
		band(
			Array.from({ length: 9 }, (_, i): Flat => [
				(i / 8 - 0.5) * 1.02,
				y + (i % 2 ? 0.08 : -0.06),
			]),
			0.07,
		),
	]),
	[
		[
			[
				[-0.05, -0.5],
				[0.05, -0.5],
				[0.06, -0.1],
				[0.2, 0.1],
				[0.24, 0.4],
				[0.1, 0.52],
				[-0.06, 0.42],
				[-0.12, 0.1],
				[-0.05, -0.1],
			],
		],
	],
	[hoop(0.42, 0.1), [round(0.11)]],
	[
		[
			Array.from({ length: 15 }, (_, i): Flat => [
				Math.cos((i / 14) * Math.PI) * 0.42,
				Math.sin((i / 14) * Math.PI) * 0.36 - 0.18,
			]),
		],
	],
	[
		[
			[
				[-0.5, -0.08],
				[-0.2, 0.12],
				[0.02, 0.4],
				[0.16, 0.5],
				[0.3, 0.44],
				[0.46, 0.34],
				[0.28, 0.32],
				[0.24, 0.1],
				[0.08, -0.16],
				[-0.16, -0.2],
			],
		],
		[
			band(
				[
					[-0.04, -0.18],
					[-0.02, -0.48],
					[0.14, -0.48],
				],
				0.06,
			),
		],
		[
			band(
				[
					[0.08, -0.16],
					[0.12, -0.36],
					[0.28, -0.36],
				],
				0.06,
			),
		],
	],
	[
		[
			[
				[-0.5, 0],
				[-0.24, 0.17],
				[0, 0.22],
				[0.24, 0.17],
				[0.5, 0],
				[0.24, -0.17],
				[0, -0.22],
				[-0.24, -0.17],
			],
			[
				[-0.32, 0],
				[-0.1, 0.08],
				[0.1, 0.08],
				[0.32, 0],
				[0.1, -0.08],
				[-0.1, -0.08],
			],
		],
	],
	[
		hoop(0.2, 0.08, [0, 0.28], 26),
		[
			band(
				[
					[-0.05, 0.1],
					[0.14, -0.08],
					[-0.14, -0.26],
					[0.1, -0.46],
				],
				0.08,
			),
		],
		[
			band(
				[
					[0.05, 0.1],
					[-0.14, -0.08],
					[0.14, -0.26],
					[-0.1, -0.46],
				],
				0.08,
			),
		],
	],
];

export const glyphs: Moves = ({ laid, on, colour, face }) => {
	const own = stock();
	const { wide, high } = grounds[on];
	const drawn = (nth: number, much: number): Drawn[] =>
		signs[nth % signs.length]!.map((rings) =>
			rings.map((ring) => ring.map(([x, y]): Flat => [x * much, y * much])),
		);
	const shown = signsIn(laid).map(({ x, y, when }, i) => {
		const it = own.made([
			{
				of: drawn(i * 5, laid.high * 0.86),
				z: [face, face + 0.035],
				colour: SAND,
				bevel: 0.006,
			},
		]);
		it.position.set(x, y, 0);
		return { it, when };
	});
	/** Rows of small ones at both sides, as on a wall. */
	const small = towards(colour, SAND, 0.42);
	for (const side of [-1, 1])
		own.made([
			{
				of: Array.from({ length: 7 }, (_, i) => i).flatMap((i) =>
					drawn(i * 3 + (side > 0 ? 1 : 0), 0.17).map((rings) =>
						rings.map((ring) =>
							ring.map(([x, y]): Flat => [
								x + side * (wide - 0.19),
								y + (0.42 - i / 7) * 2 * (high - 0.12),
							]),
						),
					),
				),
				z: [0, 0.01],
				colour: small,
				quiet: true,
			},
			{
				of: [-0.13, 0.13].map((x) => [
					box(
						[side * (wide - 0.19) + x - 0.005, -high + 0.02],
						[side * (wide - 0.19) + x + 0.005, high - 0.02],
					),
				]),
				z: [0, 0.007],
				colour: small,
				quiet: true,
			},
		]);
	/** The oval that goes round the name of a king, with its bar. */
	const row = laid.title[0];
	const oval = row && {
		x: (row.x[0] + row.x[1]) / 2,
		a: (row.x[1] - row.x[0]) / 2 + 0.05,
		b: laid.high * 0.6,
	};
	const about =
		oval &&
		own.made([
			{
				of: [
					[superOval(oval.a + 0.02, oval.b + 0.02), superOval(oval.a, oval.b)],
					[box([oval.a + 0.02, -oval.b], [oval.a + 0.045, oval.b])],
				],
				z: [0, 0.014],
				colour: towards(BRASS, colour, 0.2),
				quiet: true,
			},
		]);
	if (about && row) about.position.set(oval.x, row.y, 0);
	return {
		...own,
		set(second) {
			for (const { it, when } of shown) {
				const t = smooth(when - 0.12, when + 0.06, second);
				sized(it, 1 - t, 1);
			}
			if (about) sized(about, smooth(0, 0.35, second), smooth(0, 0.2, second));
		},
	};
};
function superOval(a: number, b: number): Flat[] {
	return Array.from({ length: 64 }, (_, i): Flat => {
		const t = (i / 64) * 2 * Math.PI;
		const [c, s] = [Math.cos(t), Math.sin(t)];
		const by = 1 / (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** 0.2;
		return [c * by * a, s * by * b];
	});
}
