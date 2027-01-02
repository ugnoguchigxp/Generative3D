/** The sun goes over, and of two posts far from each other one still has a shadow when the other has none. */
import type { Flat } from "../../../algorithms/solid";
import { smooth } from "../../../algorithms/vector";
import {
	band,
	box,
	CREAM,
	type Moves,
	moved,
	round,
	sized,
	stock,
	towards,
} from "../kit";
import { grounds } from "../plan";

/** The earth as one sees it from the side: how far down its middle is, and how large it is. */
const EARTH = { down: 5.62, round: 5.2 } as const;

export const noon: Moves = ({ on, colour, front }) => {
	const own = stock();
	const { wide, high } = grounds[on];
	const land = towards(colour, [0.62, 0.52, 0.34], 0.66);
	const on1 = (a: number, up = 0): Flat => [
		Math.sin(a) * (EARTH.round + up),
		Math.cos(a) * (EARTH.round + up) - EARTH.down,
	];
	const most = Math.asin((wide - 0.02) / EARTH.round);
	const hill = Array.from({ length: 41 }, (_, i) =>
		on1(-most + (i / 40) * 2 * most),
	);
	own.made([
		{
			of: [
				[[...hill, [wide - 0.02, -high + 0.02], [-wide + 0.02, -high + 0.02]]],
			],
			z: [0, 0.006],
			colour: land,
			quiet: true,
		},
		{
			of: [[band(hill, 0.016)]],
			z: [0.005, 0.01],
			colour: towards(land, CREAM, 0.45),
			quiet: true,
		},
	]);
	const posts = [-1, 1].map((side) => {
		const a = side * (most * 0.8);
		const [x, y] = on1(a);
		const it = own.group();
		it.position.set(x, y, 0);
		it.rotation.z = -a;
		own.made(
			[
				{
					of: [
						[box([-0.022, -0.02], [0.022, 0.52])],
						[
							[
								[-0.03, 0.51],
								[0.03, 0.51],
								[0, 0.58],
							],
						],
					],
					z: [0.008, 0.034],
					colour: [0.74, 0.64, 0.48],
					bevel: 0.006,
				},
			],
			it,
		);
		const shade = own.made(
			[
				{
					of: [
						[
							[
								[0, -0.024],
								[1, -0.03],
								[1, 0.006],
								[0, 0.006],
							],
						],
					],
					z: [0.01, 0.014],
					colour: towards(colour, [0.06, 0.07, 0.1], 0.5),
					quiet: true,
				},
			],
			it,
		);
		return { shade, side };
	});
	const rays = Array.from({ length: 14 }, (_, i) =>
		moved(
			[
				[0.135, -0.016],
				[0.2, 0],
				[0.135, 0.016],
			],
			[0, 0],
			(i / 14) * 2 * Math.PI,
		),
	);
	const sun = own.made([
		{
			of: [[round(0.115, [0, 0], 34)], ...rays.map((it) => [it] as const)],
			z: [front, front + 0.024],
			colour: [0.86, 0.64, 0.36],
			bevel: 0.008,
		},
	]);
	const beams = Array.from({ length: 5 }, (_, i) =>
		own
			.made([
				{
					of: [[box([-0.006, -0.34], [0.006, 0])]],
					z: [0.002, 0.007],
					colour: towards(colour, [0.9, 0.76, 0.5], 0.5),
					quiet: true,
				},
			])
			.translateX(0.1 * i),
	);
	return {
		...own,
		set(second) {
			// (It stops over the one on the right.)
			const t = smooth(-0.35, 2.1, second);
			const x = -wide * 0.86 + t * wide * 1.68;
			const y = high - 0.2 - 0.1 * (x / wide) ** 2;
			sun.position.set(x, y, 0);
			sun.rotation.z = second * 0.5;
			for (const [i, it] of beams.entries()) {
				it.position.set(x + (i - 2) * 0.085, y - 0.19, 0);
				sized(it, 1, smooth(2, 2.5, second) * (i % 2 ? 0.8 : 1));
			}
			for (const { shade, side } of posts) {
				const own = side * wide * 0.8;
				// (Away from the sun, and the longer the lower that is there.)
				const long = (own - x) * 0.11;
				shade.scale.set(Math.abs(long) < 0.012 ? 0.012 : long, 1, 1);
			}
		},
	};
};
