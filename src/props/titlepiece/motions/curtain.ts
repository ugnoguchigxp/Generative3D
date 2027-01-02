/** The curtain of a stage opens to both sides, and the lamps at its foot are lit. */
import { post } from "../../../algorithms/solid";
import { smooth } from "../../../algorithms/vector";
import {
	band,
	BRASS,
	type Moves,
	ordered,
	round,
	stock,
	towards,
} from "../kit";
import { grounds } from "../plan";

const [FOLDS, RED] = [13, [0.55, 0.24, 0.24] as const];

export const curtain: Moves = ({ laid, on, front }) => {
	const own = stock();
	const { wide, high } = grounds[on];
	const thick = wide / FOLDS;
	const sides = [-1, 1].map((side) => {
		const it = own.group();
		it.position.set(side * wide, 0, front + 0.05);
		for (const odd of [0, 1])
			own.made(
				[
					{
						of: (out) => {
							for (let i = odd; i < FOLDS; i += 2) {
								const x = -side * (i + 0.5) * thick;
								post(
									out,
									[x, -high * 0.985, 0],
									[x, high * 0.985, 0],
									[thick * 1.16, thick * 1.04],
									{ sides: 12 },
								);
							}
						},
						colour: odd ? RED : towards(RED, [0.2, 0.08, 0.1], 0.26),
						quiet: true,
					},
				],
				it,
			);
		return { it, side };
	});
	const hem = Array.from({ length: 9 }, (_, i) => {
		const x = ((i + 0.5) / 9) * 2 * wide - wide;
		return round(wide / 9 + 0.012, [x, high - 0.02], 26, 0.15);
	});
	own.made([
		{
			of: hem.map((it) => [
				it.map(
					([x, y]) =>
						[Math.min(wide, Math.max(-wide, x)), Math.min(high, y)] as const,
				),
			]),
			z: [front + 0.13, front + 0.16],
			colour: towards(RED, [0.2, 0.08, 0.1], 0.12),
		},
		{
			of: hem.map((it) => [
				band(
					it
						.slice(14, 26)
						.map(
							([x, y]) =>
								[Math.min(wide, Math.max(-wide, x)), y + 0.012] as const,
						),
					0.014,
				),
			]),
			z: [front + 0.158, front + 0.166],
			colour: BRASS,
			quiet: true,
		},
	]);
	const lamps = Array.from({ length: 10 }, (_, i) => {
		const x = ((i + 0.5) / 10) * 2 * (wide - 0.1) - wide + 0.1;
		const lit = own.made([
			{
				of: [[round(0.05, [x, -high + 0.02], 20)]],
				z: [0.004, 0.024],
				colour: [0.94, 0.8, 0.52],
				quiet: true,
			},
		]);
		return { lit, when: 0.3 + 0.12 * Math.abs(i - 4.5) };
	});
	return {
		...own,
		when: ordered(laid, ({ x }) => Math.abs(x) / (wide - 0.2), [0.5, 1.35]),
		set(second) {
			const open = smooth(0.1, 1.5, second);
			for (const { it, side } of sides) {
				// (Gathered, the folds are narrow and stand out further.)
				it.scale.set(1 - 0.86 * open, 1, 1 + 0.5 * open);
				it.rotation.z = side * 0.012 * Math.sin(second * 4) * (1 - open);
			}
			for (const { lit, when } of lamps) lit.visible = second > when;
		},
	};
};
