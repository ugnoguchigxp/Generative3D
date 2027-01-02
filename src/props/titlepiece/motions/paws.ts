/** Feet of an animal go round along the edge, one print after the other, up to those who are named below. */
import { smooth } from "../../../algorithms/vector";
import {
	around,
	BRASS,
	CREAM,
	type Moves,
	moved,
	round,
	sized,
	stock,
	towards,
} from "../kit";
import { grounds } from "../plan";

const [STEPS, FROM, TO] = [30, 0.1, 0.9];

export const paws: Moves = ({ laid, on, colour }) => {
	const own = stock();
	const way = around(on, 0.13);
	const { wide, high } = grounds[on];
	const pad = (much: number) =>
		[
			[round(0.036, [-0.008, 0], 18, 0.042)],
			...([-0.62, -0.2, 0.2, 0.62] as const).map((a) => [
				moved(
					round(0.018, [0, 0], 12, 0.0135),
					[Math.cos(a) * 0.062, Math.sin(a) * 0.066],
					a,
				),
			]),
		].map(([it]) => [moved(it!, [0, 0], 0, much)]);
	/** Some large ones on the ground, hardly to be seen. */
	own.made([
		{
			of: (
				[
					[-0.62, 0.42, 0.6],
					[0.58, -0.3, 2.2],
					[0.05, 0.1, 1.2],
					[-0.42, -0.52, 0.2],
					[0.7, 0.55, 1.7],
				] as const
			).flatMap(([x, y, a]) =>
				pad(3.4).map(([it]) => [moved(it!, [x * wide, y * high], a)]),
			),
			z: [0, 0.006],
			colour: towards(colour, CREAM, 0.12),
			quiet: true,
		},
	]);
	const prints = Array.from({ length: STEPS }, (_, i) => {
		const t = FROM + (i / (STEPS - 1)) * (TO - FROM);
		const { x, y, turn } = way(t);
		const side = (i % 2 ? 1 : -1) * 0.034;
		const it = own.made([
			{
				of: pad(1),
				z: [0, 0.016],
				colour: towards(BRASS, CREAM, 0.35),
				bevel: 0.005,
				quiet: true,
			},
		]);
		it.position.set(x - Math.sin(turn) * side, y + Math.cos(turn) * side, 0);
		it.rotation.z = turn;
		return { it, when: 0.1 + 1.85 * (i / STEPS) };
	});
	const { plate } = laid;
	const asks = own.made([
		{
			of: [
				[round(0.075, [0, 0], 26, 0.058)],
				[
					[
						[-0.03, -0.04],
						[-0.085, -0.095],
						[0.012, -0.055],
					],
				],
			],
			z: [0.004, 0.026],
			colour: CREAM,
		},
		{
			of: [-0.032, 0, 0.032].map((x) => [round(0.0085, [x, 0.002], 10)]),
			z: [0.025, 0.03],
			colour: [0.24, 0.17, 0.15],
			quiet: true,
		},
	]);
	asks.position.set(
		plate ? Math.min(wide - 0.12, plate.wide / 2 + 0.13) : wide * 0.8,
		plate ? plate.y + 0.05 : -high * 0.7,
		0,
	);
	return {
		...own,
		set(second) {
			for (const { it, when } of prints)
				sized(
					it,
					0.4 * smooth(when, when + 0.05, second) +
						0.6 * smooth(when, when + 0.12, second),
				);
			sized(
				asks,
				smooth(2.1, 2.35, second) * (1 + 0.05 * Math.sin(second * 5)),
			);
		},
	};
};
