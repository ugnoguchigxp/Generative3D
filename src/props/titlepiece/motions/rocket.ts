/** Three rockets that do not get far, and a fourth that goes all the way round. */
import { randomOf } from "../../../algorithms/random";
import { type Flat, line } from "../../../algorithms/solid";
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

const DOTS = 64;

export const rocket: Moves = ({ on, colour, front }) => {
	const own = stock();
	const chance = randomOf(2008, 9);
	const { wide, high } = grounds[on];
	const star = (r: number): Flat[] =>
		Array.from({ length: 8 }, (_, i): Flat => {
			const a = (i / 8) * 2 * Math.PI;
			const far = i % 2 ? r * 0.36 : r;
			return [Math.cos(a) * far, Math.sin(a) * far];
		});
	own.made([
		{
			of: Array.from({ length: 34 }, (_, i) => {
				const [a, far] = [i * 2.39996, Math.sqrt((i + 0.5) / 34) * 0.74];
				return [
					moved(star(0.014 + 0.018 * chance()), [
						Math.cos(a) * far * wide,
						Math.sin(a) * far * high,
					]),
				];
			}),
			z: [0, 0.006],
			colour: towards(colour, CREAM, 0.45),
			quiet: true,
		},
	]);
	const start: Flat = [-wide * 0.5, -high * 0.76];
	/** They go up and come down again, each a little further than the one before. */
	const short = [0.3, 0.5, 0.74].map((far, k) => {
		const way = line([
			[...start, 0],
			[start[0] - 0.05 - 0.05 * k, start[1] + far * 0.9, 0],
			[start[0] + 0.06 + far * 0.26, start[1] + far * 1.1, 0],
			[start[0] + 0.16 + far * 0.5, start[1] + far * 0.62, 0],
		]);
		return Array.from({ length: 9 + 5 * k }, (_, i) => {
			const t = i / (8 + 5 * k);
			const [x, y] = way(t);
			const it = own.made([
				{
					of: [[round(0.011, [0, 0], 10)]],
					z: [0, 0.01],
					colour: towards(colour, [0.76, 0.45, 0.34], 0.75),
					quiet: true,
				},
			]);
			it.position.set(x, y, 0);
			return { it, when: 0.05 + k * 0.24 + t * 0.3 };
		});
	});
	const edge = around(on, 0.13);
	const from = 0.13;
	const wayAt = (t: number) => edge(from + t * (1 - from) * 0.985);
	const dots = Array.from({ length: DOTS }, (_, i) => {
		const t = i / DOTS;
		const { x, y } = wayAt(t);
		const it = own.made([
			{
				of: [[round(0.013, [0, 0], 10)]],
				z: [0, 0.014],
				colour: towards(BRASS, CREAM, 0.4),
				quiet: true,
			},
		]);
		it.position.set(x, y, 0);
		return { it, t };
	});
	const body: Flat[] = [
		[-0.12, -0.032],
		[0.06, -0.034],
		[0.115, -0.018],
		[0.145, 0],
		[0.115, 0.018],
		[0.06, 0.034],
		[-0.12, 0.032],
	];
	const ship = own.made([
		{ of: [[body]], z: [front, front + 0.034], colour: CREAM, bevel: 0.008 },
		{
			of: [1, -1].map((s) => [
				[
					[-0.12, s * 0.03],
					[-0.045, s * 0.03],
					[-0.135, s * 0.075],
				] as Flat[],
			]),
			z: [front, front + 0.02],
			colour: [0.62, 0.35, 0.29],
		},
		{
			of: [[round(0.015, [0.05, 0], 14)]],
			z: [front + 0.033, front + 0.038],
			colour: colour,
			quiet: true,
		},
	]);
	const flame = own.made(
		[
			{
				of: [
					[
						[
							[-0.125, -0.024],
							[-0.25, 0],
							[-0.125, 0.024],
						] as Flat[],
					],
				],
				z: [front, front + 0.014],
				colour: [0.88, 0.62, 0.36],
				quiet: true,
			},
		],
		ship,
	);
	const at = (second: number) => smooth(0.45, 2.6, second);
	return {
		...own,
		set(second) {
			for (const row of short)
				for (const { it, when } of row)
					sized(it, smooth(when, when + 0.05, second));
			const t = at(second);
			for (const { it, t: own } of dots) sized(it, t > own + 0.02 ? 1 : 0);
			const { x, y, turn } = wayAt(t);
			ship.position.set(x, y, 0);
			ship.rotation.z = turn;
			const burns = smooth(0.3, 0.5, second) * (1 - smooth(2.3, 2.7, second));
			sized(flame, burns * (0.85 + 0.25 * Math.sin(second * 61)), burns);
			ship.visible = second > 0.2;
		},
	};
};
