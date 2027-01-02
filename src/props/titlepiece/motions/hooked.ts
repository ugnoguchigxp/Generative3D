/** A ship goes along the top, with a spear in its ropes that somebody has lost: the letters come where that has hung past. */
import type { Flat } from "../../../algorithms/solid";
import { smooth } from "../../../algorithms/vector";
import {
	band,
	box,
	BRASS,
	CREAM,
	type Moves,
	ordered,
	stock,
	towards,
	WOOD,
} from "../kit";
import { grounds, RIM } from "../plan";

/** Seconds in which it goes from one side to the other. */
const [SETS_OFF, THERE] = [0.1, 1.85];
const LONG = 1.18;

export const hooked: Moves = ({ laid, on, colour, front }) => {
	const own = stock();
	const { wide, high } = grounds[on];
	const water = high + RIM;
	const hull: Flat[] = [
		[-0.4, 0.17],
		[-0.35, 0.05],
		[-0.24, 0],
		[0.24, 0],
		[0.35, 0.05],
		[0.41, 0.19],
		[0.3, 0.115],
		[-0.3, 0.115],
	];
	const ship = own.made([
		{ of: [[hull]], z: [-0.06, 0.05], colour: [0.56, 0.4, 0.29], bevel: 0.014 },
		{
			of: [
				[
					band(
						[
							[-0.33, 0.07],
							[0, 0.058],
							[0.33, 0.07],
						],
						0.014,
					),
				],
				[box([-0.013, 0.11], [0.013, 0.5])],
			],
			z: [0.048, 0.058],
			colour: WOOD,
			quiet: true,
		},
		{
			of: [
				[
					[
						[-0.17, 0.46],
						[-0.13, 0.35],
						[-0.16, 0.22],
						[0.16, 0.22],
						[0.2, 0.35],
						[0.17, 0.46],
					],
				],
			],
			z: [0.058, 0.074],
			colour: towards(CREAM, colour, 0.08),
		},
		{
			of: [
				[
					band(
						[
							[0, 0.49],
							[-0.31, 0.13],
						],
						0.012,
					),
				],
			],
			z: [0.05, 0.058],
			colour: towards(CREAM, WOOD, 0.35),
			quiet: true,
		},
	]);
	// (Its hook is where it hangs from: its shaft goes down from there, before the letters.)
	const ahead = front + 0.05;
	const spear = own.made(
		[
			{
				of: [
					[
						band(
							Array.from({ length: 13 }, (_, i): Flat => {
								const a = (i / 12) * Math.PI * 1.15;
								return [
									0.085 * Math.sin(a),
									0.03 - 0.085 * Math.cos(a) + 0.055,
								];
							}),
							(t) => 0.032 * (1 - 0.8 * t),
						),
					],
				],
				z: [ahead, ahead + 0.016],
				colour: [0.62, 0.64, 0.66],
				metal: 0.4,
			},
			{
				of: [[box([-0.017, -LONG], [0.017, 0.03])]],
				z: [ahead - 0.004, ahead + 0.024],
				colour: [0.55, 0.42, 0.29],
				bevel: 0.008,
			},
			{
				of: [
					[box([-0.024, -0.06], [0.024, 0.02])],
					[box([-0.024, -LONG - 0.04], [0.024, -LONG + 0.06])],
				],
				z: [ahead - 0.006, ahead + 0.03],
				colour: BRASS,
				metal: 0.4,
			},
		],
		ship,
	);
	spear.position.set(-0.27, 0.1, 0);
	const from = -wide - 0.05;
	const to = wide - 0.16;
	/** Where the spear hangs. */
	const at = (second: number) =>
		from + (to - from) * smooth(SETS_OFF, THERE, second);
	return {
		...own,
		when: ordered(laid, ({ x }) => (x - from) / (to - from), [0.35, 1.6]),
		set(second) {
			ship.position.set(at(second) + 0.27, water + 0.012, 0);
			ship.rotation.z = 0.022 * Math.sin(second * 2.6);
			// (It trails as that goes, and swings as that has come to rest.)
			const goes =
				smooth(SETS_OFF, 0.7, second) * (1 - smooth(1.3, THERE, second));
			const rests = Math.max(0, second - 1.5);
			spear.rotation.z =
				-0.13 * goes +
				0.12 *
					smooth(1.3, 1.7, second) *
					Math.exp(-rests * 0.75) *
					Math.sin(rests * 3.4);
		},
	};
};
