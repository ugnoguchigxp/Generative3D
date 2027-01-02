/** Coils in a ring get their current by turns, and the magnet between them turns after it; the sun goes down behind. */
import type { Flat } from "../../../algorithms/solid";
import { smooth } from "../../../algorithms/vector";
import {
	box,
	BRASS,
	CREAM,
	hoop,
	type Moves,
	round,
	sized,
	stock,
	towards,
} from "../kit";
import { grounds } from "../plan";

const COILS = 6;

export const turning: Moves = ({ on, colour }) => {
	const own = stock();
	const { wide, high } = grounds[on];
	const sun = own.group();
	for (const [i, r] of [0.62, 0.5].entries())
		own.made(
			[
				{
					of: [[round(r * high, [0, 0], 60)]],
					z: [i * 0.003, 0.003 + i * 0.003],
					colour: towards(colour, [0.82, 0.5, 0.3], 0.34 + i * 0.3),
					quiet: true,
				},
			],
			sun,
		);
	const bars = [0, 1, 2, 3].map((i) =>
		box([-0.7, -0.02], [0.7, 0.02]).map(([x, y]): Flat => [
			x * wide * (1 - i * 0.13),
			y - 0.3 - i * 0.1,
		]),
	);
	own.made([
		{ of: bars.map((it) => [it]), z: [0.006, 0.009], colour, quiet: true },
	]);
	const far = wide - 0.13;
	const coils = Array.from({ length: COILS }, (_, i) => {
		const a = Math.PI / 2 - (i / COILS) * 2 * Math.PI + Math.PI / COILS;
		const it = own.group();
		it.position.set(Math.cos(a) * far, Math.sin(a) * far * (high / wide), 0);
		it.rotation.z = a;
		own.made(
			[
				{
					of: [-0.045, -0.015, 0.015, 0.045].map((x) => [
						box([x - 0.012, -0.11], [x + 0.012, 0.11]),
					]),
					z: [0, 0.028],
					colour: [0.62, 0.42, 0.29],
					bevel: 0.009,
				},
			],
			it,
		);
		const lit = own.made(
			[
				{
					of: [hoop(0.16, 0.022, [0, 0], 34)],
					z: [0.002, 0.012],
					colour: [0.9, 0.76, 0.5],
					quiet: true,
				},
			],
			it,
		);
		return { lit, a };
	});
	const needle = own.group();
	const half = (side: 1 | -1): Flat[] => [
		[0, -0.055],
		[side * 0.5, -0.03],
		[side * 0.62, 0],
		[side * 0.5, 0.03],
		[0, 0.055],
	];
	own.made(
		[
			{
				of: [[half(1)]],
				z: [0.01, 0.022],
				colour: [0.68, 0.36, 0.3],
				quiet: true,
			},
			{
				of: [[half(-1)]],
				z: [0.01, 0.022],
				colour: towards(CREAM, colour, 0.3),
				quiet: true,
			},
			{ of: [[round(0.05)]], z: [0.02, 0.028], colour: BRASS, quiet: true },
		],
		needle,
	);
	/** It gets faster, and goes on as fast as that. */
	const turned = (second: number) => {
		const t = Math.max(0, second);
		return t < 1.2 ? 1.9 * t * t : 1.9 * 1.44 + 4.56 * (t - 1.2);
	};
	return {
		...own,
		set(second) {
			sun.position.set(0, high * (0.34 - 0.62 * smooth(0, 4.6, second)), 0);
			const a = Math.PI / 2 - turned(second);
			needle.rotation.z = a;
			for (const { lit, a: own } of coils) {
				// (Those before its end, and across from that.)
				const near = Math.cos(own - a) ** 2;
				sized(lit, smooth(0.45, 0.95, near));
			}
		},
	};
};
