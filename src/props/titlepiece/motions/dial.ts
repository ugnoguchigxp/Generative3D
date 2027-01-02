/** A dial with a hand that goes round, and small markers that are pushed to where it is to be: nobody has to keep that in mind. */
import type { Flat } from "../../../algorithms/solid";
import { mix, smooth } from "../../../algorithms/vector";
import {
	band,
	BRASS,
	CREAM,
	type Moves,
	round,
	sized,
	stock,
	towards,
} from "../kit";
import { grounds } from "../plan";

const [FROM, TO] = [Math.PI * 0.94, -Math.PI * 0.2];

export const dial: Moves = ({ on, colour, front }) => {
	const own = stock();
	const { wide, high } = grounds[on];
	const at = (a: number, inward: number): Flat => [
		Math.cos(a) * (wide - inward),
		Math.sin(a) * (high - inward),
	];
	const ticks = Array.from({ length: 58 }, (_, i) => {
		const a = Math.PI * 1.22 - (i / 57) * Math.PI * 1.44;
		return { a, long: i % 5 ? 0.055 : 0.11 };
	});
	own.made([
		{
			of: ticks.map(({ a, long }) => [
				band([at(a, 0.02), at(a, 0.02 + long)], long > 0.1 ? 0.018 : 0.01),
			]),
			z: [0, 0.008],
			colour: towards(colour, CREAM, 0.7),
			quiet: true,
		},
	]);
	const passed = ticks.map(({ a, long }) => ({
		it: own.made([
			{
				of: [
					[band([at(a, 0.02), at(a, 0.02 + long)], long > 0.1 ? 0.024 : 0.016)],
				],
				z: [0.006, 0.012],
				colour: BRASS,
				quiet: true,
			},
		]),
		a,
	}));
	const hand = own.made([
		{
			of: [
				[
					[
						[-0.18, -0.03],
						[0.1, -0.026],
						[wide - 0.2, -0.006],
						[wide - 0.13, 0],
						[wide - 0.2, 0.006],
						[0.1, 0.026],
						[-0.18, 0.03],
					],
				],
			],
			z: [0.008, 0.02],
			colour: towards(BRASS, CREAM, 0.2),
			quiet: true,
		},
		{ of: [[round(0.075)]], z: [0.012, 0.028], colour: BRASS, quiet: true },
	]);
	const bugs = [0.7, 0.44, 0.24, 0.06].map((t, i) => {
		const it = own.made([
			{
				of: [
					[
						[
							[0, 0],
							[0.085, -0.045],
							[0.12, -0.045],
							[0.12, 0.045],
							[0.085, 0.045],
						],
					],
				],
				z: [front - 0.02, front + 0.02],
				colour: i ? [0.8, 0.52, 0.44] : CREAM,
				bevel: 0.008,
			},
		]);
		return { it, a: mix(FROM, TO, 1 - t), when: 0.35 + i * 0.36 };
	});
	return {
		...own,
		set(second) {
			const swings =
				0.05 *
				Math.exp(-Math.max(0, second - 1.9) * 3) *
				Math.sin(Math.max(0, second - 1.9) * 15);
			const a = mix(FROM, TO, smooth(0.05, 1.95, second)) + swings;
			hand.rotation.z = a;
			for (const { it, a: own } of passed) sized(it, own >= a - 0.01 ? 1 : 0);
			for (const { it, a: own, when } of bugs) {
				const t = smooth(when, when + 0.32, second);
				const now = mix(Math.PI * 1.16, own, t);
				const [x, y] = at(now, 0.14);
				it.position.set(x, y, 0);
				it.rotation.z = now;
				it.visible = second > when - 0.3;
			}
		},
	};
};
