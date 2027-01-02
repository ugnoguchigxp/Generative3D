/** A bag of gas breathes out, and the letters come where a puff from it has gone by; at last a tooth is out, with no noise. */
import type { Flat } from "../../../algorithms/solid";
import { smooth } from "../../../algorithms/vector";
import {
	ahead,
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
import { TIMES } from "../layout";
import { grounds } from "../plan";

/** Seconds between one breath and the next, and those that it takes until the tooth is out. */
const BREATH = 0.95;
const OUT = [TIMES.last - 0.1, TIMES.last + 0.35] as const;
/** How far up the bag is tied to its tap, over its own foot. */
const NECK = 0.62;

export const gasbag: Moves = ({ laid, on, colour, front }) => {
	const own = stock();
	const { wide, high } = grounds[on];
	const silk = [0.62, 0.68, 0.55] as const;
	const all = own.group();
	all.position.set(-wide + 0.33, -high * 0.36, 0);
	const bag = own.group(all);
	bag.position.y = NECK;
	// (From its neck down one side, round, and up the other: a pillow rather than a ball.)
	const half: Flat[] = [
		[0.035, 0],
		[0.06, -0.05],
		[0.15, -0.13],
		[0.225, -0.27],
		[0.235, -0.42],
		[0.19, -0.55],
		[0.09, -NECK],
	];
	const whole: Flat[] = [
		...half,
		...half.toReversed().map(([x, y]): Flat => [-x, y]),
	];
	const seam = (much: number): Flat[] =>
		band(
			half.map(([x, y]): Flat => [x * much, y]),
			0.011,
		);
	own.made(
		[
			{ of: [[whole]], z: [0.004, 0.034], colour: silk, bevel: 0.012 },
			{
				of: [[seam(0.42)], [seam(-0.5)]],
				z: [0.03, 0.037],
				colour: towards(silk, WOOD, 0.45),
				quiet: true,
			},
		],
		bag,
	);
	own.made(
		[
			{
				of: [
					[
						[
							[-0.035, NECK - 0.02],
							[-0.03, NECK + 0.2],
							[-0.05, NECK + 0.25],
							[0.05, NECK + 0.25],
							[0.03, NECK + 0.2],
							[0.035, NECK - 0.02],
						],
					],
				],
				z: [0.006, 0.036],
				colour: [0.45, 0.31, 0.2],
			},
			{
				of: [
					[
						[
							[-0.055, NECK - 0.025],
							[-0.055, NECK + 0.02],
							[0.055, NECK + 0.02],
							[0.055, NECK - 0.025],
						],
					],
					[
						[
							[-0.095, NECK + 0.095],
							[-0.095, NECK + 0.13],
							[0.095, NECK + 0.13],
							[0.095, NECK + 0.095],
						],
					],
				],
				z: [0.008, 0.042],
				colour: BRASS,
				metal: 0.5,
			},
		],
		all,
	);
	const tilt = own.group();
	const mist = towards(colour, CREAM, 0.62);
	// (One large puff before, and smaller ones that come after it.)
	const puffs = [0.17, 0.12, 0.085, 0.055].map((r, i) => ({
		it: own.made(
			[
				{
					of: [
						[round(r, [0, 0], 22, r * 0.8)],
						[round(r * 0.66, [r * 0.85, -r * 0.16], 18, r * 0.52)],
						[round(r * 0.6, [-r * 0.8, -r * 0.2], 18, r * 0.46)],
					],
					z: [front + 0.004, front + 0.012],
					colour: mist,
					covers: 0.8 - i * 0.1,
					quiet: true,
				},
			],
			tilt,
		),
		late: i * 0.085,
	}));
	const goes = ahead(laid, on, 0.24);

	const beside = own.group();
	beside.position.set(wide - 0.31, -high * 0.36, 0);
	const tooth = own.group(beside);
	own.made(
		[
			{
				of: [
					[
						[
							[-0.15, 0.3],
							[-0.16, 0.42],
							[-0.1, 0.5],
							[-0.03, 0.47],
							[0.03, 0.47],
							[0.1, 0.5],
							[0.16, 0.42],
							[0.15, 0.3],
							[0.13, 0.18],
							[0.11, 0.02],
							[0.06, 0.02],
							[0.035, 0.16],
							[-0.035, 0.16],
							[-0.06, 0.02],
							[-0.11, 0.02],
							[-0.13, 0.18],
						],
					],
				],
				z: [0.006, 0.05],
				colour: [0.95, 0.93, 0.86],
				bevel: 0.014,
			},
		],
		tooth,
	);
	own.made(
		[
			{
				of: [
					[
						[
							[-0.24, 0],
							[-0.24, 0.17],
							[-0.19, 0.235],
							[-0.13, 0.215],
							[-0.09, 0.165],
							[0.09, 0.165],
							[0.13, 0.215],
							[0.19, 0.235],
							[0.24, 0.17],
							[0.24, 0],
						],
					],
				],
				z: [0.03, 0.062],
				colour: [0.69, 0.47, 0.45],
				bevel: 0.012,
			},
		],
		beside,
	);
	return {
		...own,
		set(second) {
			const breath = 0.5 + 0.5 * Math.cos((second / BREATH) * 2 * Math.PI);
			const calm = 1 - 0.55 * smooth(2.2, 3.4, second);
			// (It is blown up first, and then goes in and out.)
			const full = smooth(-0.2, 0.3, second);
			const out = (1 - breath) * calm;
			bag.scale.set(
				(0.5 + 0.5 * full) * (1 - 0.2 * out),
				(0.86 + 0.14 * full) * (1 - 0.045 * out),
				1,
			);
			for (const { it, late } of puffs) {
				const at = second - late;
				const to = goes(at);
				const there =
					smooth(0.02, 0.2, at) *
					(1 - smooth(TIMES.last + 0.35, TIMES.last + 0.8, at));
				sized(it, to ? there * (0.92 + 0.08 * Math.sin(at * 9)) : 0);
				if (to) it.position.set(to.x, to.y + 0.02 * Math.sin(at * 7), 0);
			}
			const gone = smooth(OUT[0], OUT[1], second);
			const over = Math.sin(gone * Math.PI) * 0.07;
			const rocks =
				Math.sin((second - OUT[0]) * 26) *
				0.05 *
				smooth(0.5, OUT[0], second) *
				(1 - gone);
			tooth.position.y =
				0.2 * gone + over + 0.012 * gone * Math.sin(second * 2);
			tooth.rotation.z = rocks - 0.16 * gone;
		},
	};
};
