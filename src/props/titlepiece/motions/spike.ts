/** The bones of a large animal, and a pointed one that lay on its nose at first: it goes to where it belongs, at the hand. */
import { type Flat, line } from "../../../algorithms/solid";
import { smooth, type V } from "../../../algorithms/vector";
import {
	band,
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

export const spike: Moves = ({ on, colour, front }) => {
	const own = stock();
	const { wide, high } = grounds[on];
	const bone = towards(colour, CREAM, 0.3);
	const at = (x: number, y: number): Flat => [x * wide, y * high];
	const back = line([
		[...at(-0.94, -0.3), 0],
		[...at(-0.6, 0.02), 0],
		[...at(-0.2, 0.36), 0],
		[...at(0.2, 0.52), 0],
		[...at(0.52, 0.56), 0],
		[...at(0.7, 0.72), 0],
	]);
	const joints = Array.from({ length: 30 }, (_, i) => {
		const t = i / 29;
		const [x, y] = back(t);
		return round(
			0.018 + 0.035 * Math.sin(Math.PI * Math.min(1, t * 1.1)) ** 1.5,
			[x, y],
			12,
		);
	});
	const ribs = Array.from({ length: 8 }, (_, i) => {
		const [x, y] = back(0.44 + i * 0.045);
		const long = 0.5 * high * (1 - Math.abs(i - 3.6) * 0.09);
		return band(
			[
				[x, y],
				[x + 0.09, y - long * 0.45],
				[x + 0.03, y - long],
			],
			(t) => 0.034 * (1 - 0.5 * t),
		);
	});
	const hip = back(0.4);
	const shoulder = back(0.78);
	const limbs: Flat[][] = [
		[
			[hip[0], hip[1]],
			[hip[0] + 0.2, hip[1] - 0.4],
			[hip[0] - 0.02, hip[1] - 0.82],
			[hip[0] + 0.24, hip[1] - 0.98],
		],
		[
			[shoulder[0], shoulder[1] - 0.04],
			[shoulder[0] + 0.02, shoulder[1] - 0.4],
			[shoulder[0] + 0.28, shoulder[1] - 0.6],
		],
	];
	const skull: Flat[] = [
		[-0.12, -0.02],
		[-0.1, 0.1],
		[0.04, 0.13],
		[0.3, 0.02],
		[0.36, -0.06],
		[0.3, -0.12],
		[0.02, -0.1],
	];
	const head = at(0.74, 0.74);
	const parts = [
		...joints.map((it) => [it]),
		...ribs.map((it) => [it]),
		...limbs.map((it) => [band(it, (t) => 0.085 - 0.045 * t)]),
		[
			moved(skull, head, -0.1),
			round(0.026, [head[0] + 0.03, head[1] + 0.05], 12),
		],
	];
	const shown = parts.map((it, i) => ({
		it: own.made([{ of: [it], z: [0, 0.012], colour: bone, quiet: true }]),
		when: (i / parts.length) * 0.5,
	}));
	const horn = own.made([
		{
			of: [
				[
					[
						[-0.055, 0],
						[-0.03, 0.12],
						[0.012, 0.23],
						[0.035, 0.11],
						[0.055, 0],
					],
				],
			],
			z: [front, front + 0.03],
			colour: BRASS,
			metal: 0.35,
			bevel: 0.01,
		},
	]);
	const hand = limbs[1]!.at(-1)!;
	const nose: V = [head[0] + 0.27, head[1] + 0.03, 0];
	const way = line([
		nose,
		[head[0] + 0.05, head[1] + 0.02, 0.1],
		[-wide * 0.5, high * 0.62, 0.24],
		[-wide * 0.72, -high * 0.05, 0.24],
		[0, -high * 0.2, 0.2],
		[hand[0] + 0.02, hand[1] + 0.02, 0],
	]);
	return {
		...own,
		set(second) {
			for (const { it, when } of shown)
				sized(it, smooth(when - 0.2, when + 0.02, second) > 0.5 ? 1 : 0);
			const t = smooth(0.3, 1.95, second);
			horn.position.set(...way(t));
			horn.rotation.z = -0.5 + t * (4 * Math.PI + 0.2);
			// (It gives a little as it comes to rest.)
			const rests =
				second > 1.95
					? 1 +
						0.35 *
							Math.exp(-(second - 1.95) * 7) *
							Math.sin((second - 1.95) * 22)
					: 1;
			horn.scale.set(rests, rests, 1);
		},
	};
};
