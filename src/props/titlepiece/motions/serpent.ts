/** A long serpent that goes round along the edge, from one barrel to the next; there are eight of them. */
import { smooth } from "../../../algorithms/vector";
import {
	around,
	band,
	box,
	type Moves,
	round,
	sized,
	stock,
	towards,
	WOOD,
} from "../kit";

const [MANY, LONG, FROM, TO] = [46, 0.42, 0.14, 0.86];

export const serpent: Moves = ({ on, colour, front }) => {
	const own = stock();
	const way = around(on, 0.14);
	const skin = towards([0.42, 0.55, 0.44], colour, 0.15);
	const barrels = Array.from({ length: 8 }, (_, i) => {
		const t = FROM + ((i + 0.5) / 8) * (TO - FROM);
		const { x, y } = way(t);
		const it = own.group();
		it.position.set(x, y, 0);
		own.made(
			[
				{
					of: [[round(0.088, [0, 0], 24)]],
					z: [0, 0.02],
					colour: [0.5, 0.36, 0.24],
				},
				{
					of: [[round(0.07, [0, 0], 24)]],
					z: [0.018, 0.024],
					colour: [0.24, 0.17, 0.13],
					quiet: true,
				},
			],
			it,
		);
		const full = own.made(
			[
				{
					of: [[round(0.062, [0, 0], 24)]],
					z: [0.022, 0.027],
					colour: [0.86, 0.72, 0.48],
					quiet: true,
				},
			],
			it,
		);
		return { it, full, t };
	});
	const joints = Array.from({ length: MANY }, (_, i) => {
		const part = i / (MANY - 1);
		const r =
			0.05 *
			(0.25 + 0.75 * Math.sin(Math.PI * Math.min(1, 0.16 + (1 - part) * 0.62)));
		return {
			it: own.made([
				{
					of: [[round(r, [0, 0], 16)]],
					z: [front - 0.02 - part * 0.012, front + 0.004 - part * 0.012],
					colour: i % 4 < 2 ? skin : towards(skin, WOOD, 0.3),
					bevel: 0.006,
					quiet: true,
				},
			]),
			behind: part * LONG,
			nth: i,
		};
	});
	const head = own.made([
		{
			of: [
				[
					[
						[-0.07, 0.05],
						[0.02, 0.066],
						[0.13, 0.03],
						[0.13, -0.03],
						[0.02, -0.066],
						[-0.07, -0.05],
					],
				],
			],
			z: [front - 0.01, front + 0.02],
			colour: skin,
			bevel: 0.01,
		},
		{
			of: [1, -1].map((side) => [round(0.014, [0.045, side * 0.034], 12)]),
			z: [front + 0.019, front + 0.026],
			colour: [0.68, 0.32, 0.26],
			quiet: true,
		},
		{
			of: [
				[
					band(
						[
							[0.12, 0],
							[0.18, 0.012],
							[0.21, 0.03],
						],
						0.012,
					),
				],
				[box([0.12, -0.004], [0.17, 0.004])],
			],
			z: [front, front + 0.006],
			colour: [0.66, 0.33, 0.27],
			quiet: true,
		},
	]);
	/** It winds as it goes, and comes to rest at the last of them. */
	const placed = (t: number, nth: number, second: number) => {
		const { x, y, turn } = way(t);
		const wind = 0.05 * Math.sin(nth * 0.42 - second * 7);
		return { x: x - Math.sin(turn) * wind, y: y + Math.cos(turn) * wind, turn };
	};
	return {
		...own,
		set(second) {
			const at =
				0.02 +
				(TO - 0.02) * smooth(0, 2.3, second) +
				0.012 * Math.max(0, second - 2.3);
			for (const { it, behind, nth } of joints) {
				const t = at - behind;
				sized(it, t > 0 ? 1 : 0);
				const { x, y } = placed(t, nth, second);
				it.position.set(x, y, 0);
			}
			const { x, y, turn } = placed(at, -2, second);
			head.position.set(x, y, 0);
			head.rotation.z = turn + 0.2 * Math.cos(-0.84 - second * 7);
			for (const { it, full, t } of barrels) {
				const drunk = smooth(t - 0.01, t + 0.09, at);
				sized(full, 1 - drunk);
				it.rotation.z = Math.sin(Math.PI * drunk) * 0.5;
			}
		},
	};
};
