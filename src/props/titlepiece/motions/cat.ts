/** A cat walks along the top, comes near a stove, and does not trust it, though it has long been cold. */
import type { Flat } from "../../../algorithms/solid";
import { mix, smooth } from "../../../algorithms/vector";
import {
	band,
	box,
	BRASS,
	CREAM,
	type Moves,
	round,
	sized,
	stock,
	towards,
} from "../kit";
import { grounds, RIM } from "../plan";

export const cat: Moves = ({ on }) => {
	const own = stock();
	const { wide, high } = grounds[on];
	const floor = high + RIM - 0.006;
	const [iron, fur] = [
		[0.27, 0.28, 0.31],
		[0.36, 0.3, 0.29],
	] as const;
	const stove = own.group();
	stove.position.set(wide * 0.66, floor, 0);
	own.made(
		[
			{
				of: [
					[box([-0.2, 0.05], [0.2, 0.3])],
					[box([-0.24, 0.3], [0.24, 0.335])],
					[box([-0.17, 0], [-0.12, 0.05])],
					[box([0.12, 0], [0.17, 0.05])],
				],
				z: [-0.06, 0.02],
				colour: iron,
				bevel: 0.008,
			},
			{ of: [[box([0.1, 0.33], [0.17, 0.52])]], z: [-0.04, 0], colour: iron },
			{
				of: [
					[
						[
							[-0.1, 0.09],
							[0.1, 0.09],
							[0.1, 0.23],
							[-0.1, 0.23],
						],
					],
				],
				z: [0.018, 0.024],
				colour: [0.16, 0.16, 0.18],
				quiet: true,
			},
		],
		stove,
	);
	const fire = own.made(
		[
			{
				of: [
					[
						[
							[-0.075, 0.1],
							[0.075, 0.1],
							[0.06, 0.16],
							[0.03, 0.14],
							[0, 0.215],
							[-0.03, 0.15],
							[-0.06, 0.18],
						],
					],
				],
				z: [0.024, 0.03],
				colour: [0.86, 0.5, 0.3],
				quiet: true,
			},
		],
		stove,
	);
	const body = own.group();
	const trunk: Flat[] = [
		[-0.17, 0.13],
		[-0.18, 0.2],
		[-0.13, 0.235],
		[0.02, 0.225],
		[0.12, 0.25],
		[0.16, 0.22],
		[0.15, 0.14],
		[0.08, 0.125],
		[-0.08, 0.13],
	];
	own.made(
		[{ of: [[trunk]], z: [-0.02, 0.022], colour: fur, bevel: 0.012 }],
		body,
	);
	const legs = [
		[-0.13, 0, -1],
		[-0.1, Math.PI, 1],
		[0.09, Math.PI, -1],
		[0.13, 0, 1],
	].map(([x, turn, near]) => {
		const it = own.made(
			[
				{
					of: [
						[box([-0.019, -0.16], [0.019, 0.02])],
						[round(0.024, [0.008, -0.148], 14, 0.018)],
					],
					z: near! > 0 ? [0.004, 0.03] : [-0.03, -0.004],
					colour: near! > 0 ? fur : towards(fur, [0.12, 0.09, 0.1], 0.3),
					bevel: 0.006,
				},
			],
			body,
		);
		it.position.set(x!, 0.165, 0);
		return { it, turn: turn! };
	});
	const head = own.group(body);
	own.made(
		[
			{
				of: [
					[round(0.072, [0, 0], 26, 0.064)],
					[
						[
							[-0.06, 0.03],
							[-0.045, 0.115],
							[-0.008, 0.055],
						],
					],
					[
						[
							[0.06, 0.03],
							[0.05, 0.115],
							[0.01, 0.055],
						],
					],
				],
				z: [-0.01, 0.036],
				colour: fur,
				bevel: 0.01,
			},
			{
				of: [
					[round(0.0115, [0.006, 0.008], 12)],
					[round(0.0115, [0.046, 0.008], 12)],
				],
				z: [0.035, 0.04],
				colour: [0.84, 0.76, 0.46],
				quiet: true,
			},
			{
				of: [[round(0.009, [0.03, -0.018], 10, 0.007)]],
				z: [0.035, 0.041],
				colour: CREAM,
				quiet: true,
			},
		],
		head,
	);
	const tail = Array.from({ length: 9 }, (_, i) =>
		own.made(
			[
				{
					of: [[round(0.019 - i * 0.0008, [0, 0], 12)]],
					z: [-0.012, 0.012],
					colour: fur,
					bevel: 0.006,
					quiet: i > 0,
				},
			],
			body,
		),
	);
	/** It comes along, stops short, and is away again by a bound. */
	const [from, near, rests] = [
		-wide * 0.96,
		wide * 0.66 - 0.5,
		wide * 0.66 - 0.98,
	];
	own.made([
		{
			of: [
				[
					band(
						[
							[-wide, floor - 0.002],
							[wide, floor - 0.002],
						],
						0.004,
					),
				],
			],
			z: [-0.01, 0.01],
			colour: BRASS,
			quiet: true,
		},
	]);
	return {
		...own,
		set(second) {
			const [comes, away] = [
				smooth(-0.6, 1.8, second),
				smooth(2.15, 2.5, second),
			];
			const x = mix(mix(from, near, comes), rests, away);
			const bound = Math.sin(Math.PI * away) * 0.2;
			body.position.set(x, floor + bound, 0);
			body.rotation.z =
				-0.2 * Math.sin(Math.PI * away) +
				0.05 * smooth(1.75, 2.1, second) * (1 - away);
			const walks = 1 - smooth(1.5, 1.85, second);
			for (const { it, turn } of legs)
				it.rotation.z =
					0.5 * walks * Math.sin(x * 22 + turn) +
					0.7 * Math.sin(Math.PI * away) * (turn ? 1 : -1);
			const looks = smooth(1.6, 1.95, second) * (1 - away);
			head.position.set(0.185 + 0.05 * looks, 0.275 - 0.05 * looks, 0);
			head.rotation.z = -0.25 * looks + 0.1 * smooth(2.6, 2.9, second);
			for (const [i, it] of tail.entries()) {
				const t = i / 8;
				const wave = 0.05 * Math.sin(second * 3.2 - i * 0.55) * t;
				const up = 0.2 + 0.22 * t ** 1.3;
				it.position.set(
					-0.17 - 0.13 * Math.sin(t * 2.2) + wave,
					up + 0.05 * away * t,
					0,
				);
				it.scale.setScalar(1 + 0.45 * away * Math.exp(-(second - 2.5) * 0.8));
			}
			// (It has long gone out by the time that somebody comes near.)
			sized(
				fire,
				1,
				(1 - smooth(0.4, 1.1, second)) * (1 + 0.2 * Math.sin(second * 31)),
			);
		},
	};
};
