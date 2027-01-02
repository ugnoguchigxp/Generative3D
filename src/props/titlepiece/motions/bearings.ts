/** A chart with a ship on it: five short blasts, and three lines of sight that meet where it is. */
import type { Flat } from "../../../algorithms/solid";
import { smooth } from "../../../algorithms/vector";
import {
	box,
	BRASS,
	CREAM,
	hoop,
	type Moves,
	ordered,
	signsIn,
	sized,
	stock,
	towards,
} from "../kit";
import { grounds } from "../plan";

const BLASTS = [0.35, 0.68, 1.01, 1.34, 1.67];

export const bearings: Moves = ({ laid, on, colour, front }) => {
	const own = stock();
	const { wide, high } = grounds[on];
	const pale = towards(colour, CREAM, 0.2);
	own.made([
		{
			of: [
				...[-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75].map((x) => [
					box(
						[x * wide - 0.004, -high + 0.02],
						[x * wide + 0.004, high - 0.02],
					),
				]),
				...[-0.5, 0, 0.5].map((y) => [
					box(
						[-wide + 0.02, y * high - 0.004],
						[wide - 0.02, y * high + 0.004],
					),
				]),
			],
			z: [0, 0.004],
			colour: pale,
			quiet: true,
		},
	]);
	const [from, to] = [
		[-wide + 0.3, -high + 0.2],
		[wide - 0.34, -high + 0.27],
	] as const;
	const marks: Flat[] = [
		[-wide + 0.16, high - 0.14],
		[wide * 0.12, high - 0.1],
		[wide - 0.12, high - 0.16],
	];
	const lines = marks.map(([x, y], i) => {
		own.made([
			{
				of: [
					[
						[
							[x - 0.06, y - 0.05],
							[x + 0.06, y - 0.05],
							[x, y + 0.06],
						],
					],
				],
				z: [0, 0.022],
				colour: BRASS,
			},
		]);
		const long = Math.hypot(to[0] - x, to[1] - y) + 0.08;
		const it = own.made([
			{
				of: [[box([0, -0.008], [long, 0.008])]],
				z: [0.004, 0.01],
				colour: towards(BRASS, CREAM, 0.35),
				quiet: true,
			},
		]);
		it.position.set(x, y, 0);
		it.rotation.z = Math.atan2(to[1] - y, to[0] - x);
		return { it, when: 1.1 + 0.3 * i };
	});
	const hull: Flat[] = [
		[-0.21, 0.02],
		[-0.18, -0.055],
		[0.16, -0.055],
		[0.24, 0.035],
		[0.1, 0.02],
	];
	const ship = own.made([
		{ of: [[hull]], z: [front, front + 0.026], colour: [0.34, 0.27, 0.26] },
		{
			of: [
				[box([-0.14, 0.02], [0.05, 0.075])],
				[box([-0.1, 0.075], [-0.01, 0.105])],
			],
			z: [front, front + 0.022],
			colour: CREAM,
		},
		{
			of: [[box([-0.08, 0.1], [-0.035, 0.165])]],
			z: [front, front + 0.024],
			colour: [0.62, 0.36, 0.28],
		},
	]);
	const waves = BLASTS.map(() =>
		own.made([
			{
				of: [hoop(0.3, 0.018, [0, 0], 44)],
				z: [front - 0.01, front - 0.004],
				colour: towards(colour, CREAM, 0.6),
				quiet: true,
			},
		]),
	);
	const fix = own.made([
		{ of: [hoop(0.15, 0.02)], z: [front, front + 0.012], colour: BRASS },
	]);
	fix.position.set(to[0], to[1], 0);
	const placed = (second: number): Flat => {
		const t = smooth(-0.6, 2, second);
		return [
			from[0] + (to[0] - from[0]) * t,
			from[1] + (to[1] - from[1]) * t + 0.012 * Math.sin(second * 3),
		];
	};
	const signs = signsIn(laid);
	const nth = new Map(signs.map((it, i) => [it.when, i / signs.length]));
	return {
		...own,
		when: ordered(
			laid,
			({ when }) =>
				Math.floor((nth.get(when) ?? 0) * BLASTS.length) / (BLASTS.length - 1),
			[BLASTS[0]!, BLASTS.at(-1)!],
		),
		set(second) {
			const [x, y] = placed(second);
			ship.position.set(x, y, 0);
			ship.rotation.z = 0.03 * Math.sin(second * 2.4);
			for (const [i, it] of waves.entries()) {
				const t = (second - BLASTS[i]!) / 0.55;
				const [a, b] = placed(BLASTS[i]!);
				it.position.set(a - 0.06, b + 0.17, 0);
				sized(it, t > 0 && t < 1 ? 0.15 + 0.95 * t : 0);
			}
			for (const { it, when } of lines)
				sized(it, smooth(when, when + 0.45, second), 1);
			sized(
				fix,
				smooth(2, 2.2, second) * (1 + 0.5 * (1 - smooth(2.1, 2.45, second))),
			);
		},
	};
};
