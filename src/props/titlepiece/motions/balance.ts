/** A long beam on a wedge: a ship hangs from the short end, a small weight from the long one, and it comes to rest. */
import type { Flat } from "../../../algorithms/solid";
import { smooth } from "../../../algorithms/vector";
import {
	box,
	BRASS,
	CREAM,
	type Moves,
	round,
	stock,
	towards,
	WOOD,
} from "../kit";
import { grounds, RIM } from "../plan";

export const balance: Moves = ({ on, colour }) => {
	const own = stock();
	const { wide, high } = grounds[on];
	const floor = high + RIM - 0.004;
	const [foot, up] = [-wide * 0.42, 0.24];
	own.made([
		{
			of: [
				[
					[
						[foot - 0.13, floor],
						[foot + 0.13, floor],
						[foot + 0.02, floor + up],
						[foot - 0.02, floor + up],
					],
				],
			],
			z: [-0.05, 0.03],
			colour: [0.6, 0.52, 0.42],
			bevel: 0.01,
		},
	]);
	const beam = own.group();
	beam.position.set(foot, floor + up, 0);
	const [short, long] = [-0.52, wide * 1.34];
	own.made(
		[
			{
				of: [[box([short - 0.06, -0.018], [long + 0.05, 0.03])]],
				z: [-0.03, 0.01],
				colour: [0.52, 0.4, 0.28],
				bevel: 0.008,
			},
			{
				of: [[round(0.03, [0, 0.004], 20)]],
				z: [0.008, 0.02],
				colour: BRASS,
				quiet: true,
			},
			{
				of: Array.from({ length: 9 }, (_, i) => [
					box(
						[((i + 1) / 10) * long - 0.005, -0.008],
						[((i + 1) / 10) * long + 0.005, 0.02],
					),
				]),
				z: [0.009, 0.013],
				colour: BRASS,
				quiet: true,
			},
		],
		beam,
	);
	const hull: Flat[] = [
		[-0.29, 0.13],
		[-0.25, 0.03],
		[-0.17, 0],
		[0.15, 0],
		[0.23, 0.04],
		[0.31, 0.15],
		[0.2, 0.09],
		[-0.2, 0.09],
	];
	/** The ship stands on the short end, and is upright whatever that does. */
	const ship = own.made([
		{ of: [[hull]], z: [-0.05, 0.05], colour: [0.56, 0.4, 0.29], bevel: 0.014 },
		{
			of: [-0.13, -0.06, 0.01, 0.08, 0.15].map((x) => [
				round(0.017, [x, 0.052], 12),
			]),
			z: [0.049, 0.056],
			colour: WOOD,
			quiet: true,
		},
		{
			of: [[box([-0.012, 0.08], [0.012, 0.4])]],
			z: [-0.01, 0.012],
			colour: WOOD,
		},
		{
			of: [
				[
					[
						[-0.16, 0.36],
						[-0.12, 0.27],
						[-0.14, 0.17],
						[0.14, 0.17],
						[0.17, 0.27],
						[0.15, 0.36],
					],
				],
			],
			z: [0.012, 0.026],
			colour: towards(CREAM, colour, 0.08),
		},
	]);
	const weight = own.made([
		{
			of: [[box([-0.005, -0.12], [0.005, 0])]],
			z: [-0.012, -0.004],
			colour: WOOD,
			quiet: true,
		},
		{
			of: [[round(0.055, [0, -0.15], 24)]],
			z: [-0.035, 0.03],
			colour: BRASS,
			metal: 0.4,
			bevel: 0.014,
		},
	]);
	/** Where something is that is so far out on the beam. */
	const held = (far: number, off: number, a: number): Flat => [
		foot + far * Math.cos(a) - off * Math.sin(a),
		floor + up + far * Math.sin(a) + off * Math.cos(a),
	];
	return {
		...own,
		set(second) {
			// (At first the ship is down; it goes up as the weight does down, and all of it swings until it is level.)
			const a =
				0.115 * (1 - smooth(0.2, 1.1, second)) +
				(second > 0.7
					? 0.05 *
						Math.exp(-(second - 0.7) * 1.7) *
						Math.sin((second - 0.7) * -7.5)
					: 0);
			beam.rotation.z = a;
			const [x, y] = held(short, 0.03, a);
			ship.position.set(x, y, 0);
			ship.rotation.z = a * 0.5;
			const [p, q] = held(long, -0.01, a);
			weight.position.set(p, q, 0);
			weight.rotation.z = -a * 1.4;
		},
	};
};
