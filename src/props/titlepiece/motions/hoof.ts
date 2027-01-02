/** The leg of a horse that taps, and as many strokes of chalk; with each tap some of the letters come. */
import type { Flat } from "../../../algorithms/solid";
import { smooth } from "../../../algorithms/vector";
import {
	band,
	CREAM,
	hoop,
	type Moves,
	ordered,
	signsIn,
	sized,
	stock,
	towards,
	WOOD,
} from "../kit";
import { grounds } from "../plan";

const TAPS = [0.35, 0.7, 1.05, 1.4, 1.75];

export const hoof: Moves = ({ laid, on, colour }) => {
	const own = stock();
	const { wide, high } = grounds[on];
	const coat = [0.42, 0.29, 0.21] as const;
	const [x, ground] = [-wide + 0.44, -high * 0.42];
	// (All that is above its knee stays where it is, and goes under the rim.)
	const leg = own.group();
	leg.position.set(x, ground, 0);
	const knee = 0.66;
	own.made(
		[
			{
				of: [
					[
						[
							[-0.12, knee - 0.03],
							[-0.105, knee + 0.1],
							[-0.13, high - ground + 0.03],
							[0.14, high - ground + 0.03],
							[0.105, knee + 0.1],
							[0.12, knee - 0.03],
						],
					],
				],
				z: [0.004, 0.03],
				colour: coat,
				bevel: 0.008,
			},
		],
		leg,
	);
	const shin = own.group(leg);
	shin.position.y = knee;
	const low = ([x, y]: Flat): Flat => [x, y - knee];
	const under: Flat[] = [
		[-0.118, 0.68],
		[-0.115, 0.6],
		[-0.085, 0.5],
		[-0.075, 0.3],
		[-0.1, 0.2],
		[-0.07, 0.13],
		[0.14, 0.13],
		[0.1, 0.22],
		[0.075, 0.32],
		[0.085, 0.5],
		[0.115, 0.6],
		[0.118, 0.68],
	];
	const horn: Flat[] = [
		[-0.1, 0.15],
		[-0.13, 0],
		[0.25, 0],
		[0.15, 0.15],
	];
	const sock: Flat[] = [
		[-0.1, 0.24],
		[-0.11, 0.13],
		[0.16, 0.13],
		[0.12, 0.24],
	];
	own.made(
		[
			{ of: [[under.map(low)]], z: [0.004, 0.028], colour: coat, bevel: 0.008 },
			{ of: [[horn.map(low)]], z: [0.004, 0.032], colour: WOOD, bevel: 0.006 },
			{ of: [[sock.map(low)]], z: [0.006, 0.031], colour: CREAM, bevel: 0.006 },
		],
		shin,
	);
	const waves = TAPS.map(() =>
		own.made([
			{
				of: [hoop(0.3, 0.02, [0, 0], 44)],
				z: [0, 0.006],
				colour: towards(colour, CREAM, 0.4),
				quiet: true,
			},
		]),
	);
	const strokes = TAPS.map((_, i) => {
		const line: Flat[] =
			i < 4
				? [
						[i * 0.09, -0.17],
						[i * 0.09 + 0.015, 0.17],
					]
				: [
						[-0.07, -0.12],
						[0.35, 0.13],
					];
		const it = own.made([
			{
				of: [[band(line, 0.03)]],
				z: [0, 0.014],
				colour: towards(colour, CREAM, 0.85),
				quiet: true,
			},
		]);
		it.position.set(wide - 0.56, -high * 0.24, 0);
		return it;
	});
	const signs = signsIn(laid);
	const first = new Map(signs.map((it, i) => [it.when, i / signs.length]));
	return {
		...own,
		when: ordered(
			laid,
			({ when }) =>
				Math.floor((first.get(when) ?? 0) * TAPS.length) / (TAPS.length - 1),
			[TAPS[0]!, TAPS.at(-1)!],
		),
		set(second) {
			const up = TAPS.reduce((most, at) => {
				const before = second - at;
				// (Up, and down at once.)
				const it =
					before < 0
						? smooth(-0.3, -0.12, before) * (1 - smooth(-0.1, 0, before))
						: 0;
				return Math.max(most, it);
			}, 0);
			shin.rotation.z = -up * 0.5;
			for (const [i, it] of waves.entries()) {
				const t = (second - TAPS[i]!) / 0.7;
				sized(it, t > 0 && t < 1 ? 0.3 + 1.6 * t : 0);
				it.position.set(x + 0.04, ground, 0);
			}
			for (const [i, it] of strokes.entries())
				sized(it, 1, smooth(TAPS[i]!, TAPS[i]! + 0.14, second));
		},
	};
};
