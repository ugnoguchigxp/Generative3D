/** A town on a river, with seven bridges: a line goes over one after the other, and does not get to the last. */
import { type Flat, line } from "../../../algorithms/solid";
import { smooth } from "../../../algorithms/vector";
import {
	band,
	BRASS,
	CREAM,
	type Moves,
	round,
	sized,
	stock,
	towards,
	WOOD,
} from "../kit";
import { grounds } from "../plan";

const DOTS = 86;

export const bridges: Moves = ({ on, colour, front }) => {
	const own = stock();
	const { wide, high } = grounds[on];
	const land = towards(colour, [0.52, 0.55, 0.4], 0.45);
	const at = (x: number, y: number): Flat => [x * wide, y * high];
	const e = 0.985;
	own.made([
		{
			of: [
				[
					[
						at(-e, e),
						at(-e, 0.62),
						at(-0.5, 0.68),
						at(-0.1, 0.62),
						at(0.3, 0.66),
						at(0.62, 0.7),
						at(e, 0.8),
						at(e, e),
					],
				],
				[
					[
						at(-e, -e),
						at(-e, -0.5),
						at(-0.55, -0.56),
						at(-0.1, -0.5),
						at(0.3, -0.56),
						at(0.62, -0.62),
						at(e, -0.76),
						at(e, -e),
					],
				],
				[
					[
						at(e, 0.56),
						at(0.62, 0.44),
						at(0.46, 0.2),
						at(0.44, -0.1),
						at(0.56, -0.34),
						at(e, -0.5),
					],
				],
				[
					[
						at(-0.78, 0.1),
						at(-0.6, 0.38),
						at(-0.2, 0.4),
						at(0.14, 0.32),
						at(0.26, 0.04),
						at(0.12, -0.24),
						at(-0.2, -0.3),
						at(-0.6, -0.26),
					],
				],
			],
			z: [0, 0.01],
			colour: land,
			bevel: 0.006,
			quiet: true,
		},
	]);
	/** From one side to the other; those of the town as it was: two and two, one between the islands, and one more to either bank. */
	const spans: [Flat, Flat][] = [
		[at(-0.52, 0.72), at(-0.5, 0.3)],
		[at(-0.06, 0.68), at(-0.06, 0.32)],
		[at(-0.5, -0.6), at(-0.52, -0.2)],
		[at(-0.06, -0.55), at(-0.06, -0.22)],
		[at(0.2, 0.05), at(0.5, 0.05)],
		[at(0.76, 0.8), at(0.76, 0.44)],
		[at(0.78, -0.76), at(0.78, -0.36)],
	];
	const planks = spans.map((it) =>
		own.made([
			{ of: [[band(it, 0.085)]], z: [0.008, 0.026], colour: [0.5, 0.38, 0.26] },
		]),
	);
	const centre = ([a, b]: [Flat, Flat]): Flat => [
		(a[0] + b[0]) / 2,
		(a[1] + b[1]) / 2,
	];
	const [c1, c2, c3, c4, c5, c6, c7] = spans.map(centre) as [
		Flat,
		Flat,
		Flat,
		Flat,
		Flat,
		Flat,
		Flat,
	];
	const points: Flat[] = [
		at(-0.86, 0.82),
		c1,
		at(-0.44, 0.02),
		c3,
		at(-0.28, -0.72),
		c4,
		at(0, 0.02),
		c2,
		at(0.36, 0.84),
		c6,
		at(0.72, 0.1),
		c7,
		at(0.86, -0.86),
	];
	const way = line(points.map(([x, y]) => [x, y, 0]));
	const dots = Array.from({ length: DOTS }, (_, i) => {
		const t = i / (DOTS - 1);
		const [x, y] = way(t);
		const it = own.made([
			{
				of: [[round(0.0145, [0, 0], 10)]],
				z: [0.024, 0.034],
				colour: towards(BRASS, CREAM, 0.3),
				quiet: true,
			},
		]);
		it.position.set(x, y, 0);
		return { it, t };
	});
	const goes = own.made([
		{
			of: [[round(0.042, [0, 0], 22)]],
			z: [front, front + 0.03],
			colour: BRASS,
			metal: 0.3,
			bevel: 0.01,
		},
	]);
	const asks = own.made([
		{
			of: [[round(0.068, [0, 0], 26)]],
			z: [0.026, 0.034],
			colour: CREAM,
			quiet: true,
		},
		{
			of: [
				[
					band(
						[
							[-0.022, 0.018],
							[-0.004, 0.034],
							[0.018, 0.022],
							[0.008, 0.002],
							[0, -0.012],
						],
						0.0125,
					),
				],
				[round(0.0085, [0, -0.034], 10)],
			],
			z: [0.034, 0.04],
			colour: WOOD,
			quiet: true,
		},
	]);
	asks.position.set(c5[0] + 0.02, c5[1], 0);
	return {
		...own,
		set(second) {
			for (const [i, it] of planks.entries())
				sized(it, smooth(0.02 + i * 0.03, 0.2 + i * 0.03, second));
			const t = smooth(0, 2.3, second);
			for (const { it, t: own } of dots) sized(it, t >= own ? 1 : 0);
			const [x, y] = way(t);
			goes.position.set(x, y, 0);
			sized(
				asks,
				smooth(2.35, 2.6, second) * (1 + 0.08 * Math.sin(second * 6)),
			);
		},
	};
};
