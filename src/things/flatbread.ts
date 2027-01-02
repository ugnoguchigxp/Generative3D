import { bent, curve, meshOf, solid, spun, type V } from "../algorithms/solid";
import { thing } from "./kit/thing";

/** A low, hand-shaped loaf, wide enough to hold by one edge. */
export const flatbread = thing({
	means:
		"A small, round hearth bread with an uneven, browned crust, held in one hand and eaten bite by bite",
	values: {},
	make() {
		const crust = solid();
		spun(
			crust,
			curve(
				[
					[0, 0.001],
					[0.045, 0],
					[0.068, 0.001],
					[0.079, 0.008],
					[0.076, 0.015],
					[0.061, 0.02],
					[0.037, 0.022],
					[0, 0.021],
				],
				36,
			),
			48,
		);
		bent(crust, ([x, y, z]) => {
			const rim =
				1 + 0.045 * Math.sin(63 * z + 0.6) + 0.035 * Math.sin(91 * x - 42 * z);
			const blister =
				(Math.sin(108 * x + 57 * z) * Math.cos(99 * z - 36 * x) + 1) / 2;
			return [
				x * rim,
				y + (y / 0.022) ** 2 * 0.007 * blister ** 3,
				z * rim * 0.88,
			];
		});
		// Bite by bite from the far edge towards the hand: after the last there is little left but what that holds.
		const bites: readonly V[] = [
			[-0.073, 0.011, 0],
			[-0.062, 0.011, 0.035],
			[-0.062, 0.011, -0.035],
			[-0.038, 0.011, 0.049],
			[-0.038, 0.011, -0.049],
			[-0.035, 0.011, 0.004],
			[-0.012, 0.011, 0.044],
			[-0.011, 0.011, -0.042],
		];
		return {
			parts: [
				{
					name: "crust",
					stuff: "onion",
					shape: meshOf(crust),
					washes: [
						{ stuff: "crust", from: [0, 0.002], to: [0, 0.009] },
						{ stuff: "crust", from: [0, 0.028], to: [0, 0.022] },
					],
				},
			],
			grips: {
				one: { palm: [0.034, 0.022, 0], into: [0, -1, 0], about: 0.021 },
			},
			uses: { eat: { at: bites[0]!, round: 0.034, bites } },
		};
	},
});
