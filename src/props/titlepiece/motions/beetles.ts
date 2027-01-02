/** Beetles run in from the edge, and where one stops there is a letter, its legs still going; then a pen taps, and all are held. */
import { randomOf } from "../../../algorithms/random";
import type { Flat } from "../../../algorithms/solid";
import { mix, smooth } from "../../../algorithms/vector";
import {
	band,
	BRASS,
	CREAM,
	hoop,
	type Moves,
	moved,
	round,
	signsIn,
	sized,
	stock,
	towards,
	WOOD,
} from "../kit";
import { grounds } from "../plan";

/** Seconds: how long one runs, and when the pen is down. */
const [RUNS, HELD] = [0.62, 2.28];

export const beetles: Moves = ({ laid, on, colour, front }) => {
	const own = stock();
	const chance = randomOf(1809, 8);
	const { wide, high } = grounds[on];
	const long = laid.high;
	const dark = towards(colour, WOOD, 0.6);
	const shell = towards(BRASS, WOOD, 0.45);
	const all = signsIn(laid).map((sign, n) => {
		const it = own.group();
		const body = own.made(
			[
				{
					of: [[round(0.25 * long, [-0.05 * long, 0], 22, 0.17 * long)]],
					z: [0.008, 0.034],
					colour: shell,
					bevel: 0.006,
				},
				{
					of: [[round(0.1 * long, [0.22 * long, 0], 16)]],
					z: [0.006, 0.028],
					colour: dark,
				},
			],
			it,
		);
		// (Three and three of them go by turns.)
		const legs = [0, 1].map((turn) =>
			own.made(
				[-1, 1].flatMap((side) =>
					[-1, 0, 1]
						.filter((k) => (k + 1 + (side > 0 ? 1 : 0)) % 2 === turn)
						.map((k) => {
							const line: Flat[] = [
								[0.13 * k * long, 0.12 * side * long],
								[0.27 * k * long, 0.4 * side * long],
								[(0.4 * k - 0.05) * long, 0.6 * side * long],
							];
							return {
								of: [[band(line, 0.045 * long)]],
								z: [0, 0.012] as const,
								colour: dark,
								quiet: true,
							};
						}),
				),
				it,
			),
		);
		const from: Flat = [
			sign.x < 0 ? -wide - 0.2 : wide + 0.2,
			mix(sign.y, (chance() - 0.5) * 1.7 * high, 0.7),
		];
		return { sign, it, body, legs, from, sways: 2 * chance() + n };
	});
	const [px, py] = [wide - 0.36, -0.62 * high];
	const nib: Flat[] = [
		[0, 0],
		[0.055, 0.17],
		[0.04, 0.27],
		[-0.04, 0.27],
		[-0.055, 0.17],
	];
	const lean = -0.6;
	const pen = own.made([
		{
			of: [[moved(nib, [0, 0], lean)]],
			z: [front, front + 0.02],
			colour: BRASS,
		},
		{
			of: [
				[
					moved(
						[
							[-0.034, 0.25],
							[0.034, 0.25],
							[0.046, 0.62],
							[0.02, 1.05],
							[-0.02, 1.05],
							[-0.046, 0.62],
						],
						[0, 0],
						lean,
					),
				],
			],
			z: [front, front + 0.034],
			colour: WOOD,
			bevel: 0.008,
		},
	]);
	const wave = own.made([
		{
			of: [hoop(0.3, 0.018, [0, 0], 44)],
			z: [0, 0.006],
			colour: towards(colour, CREAM, 0.5),
			quiet: true,
		},
	]);
	wave.position.set(px, py, 0);
	return {
		...own,
		set(second) {
			const held = smooth(HELD, HELD + 0.12, second);
			for (const { sign, it, body, legs, from, sways } of all) {
				const u = (second - sign.when - 0.12) / RUNS + 1;
				if (u <= 0 || held === 1) {
					sized(it, 0);
					continue;
				}
				const go = Math.min(1, u);
				const [dx, dy] = [sign.x - from[0], sign.y - from[1]];
				const aside = 0.09 * Math.sin(go * 9 + sways) * (1 - go);
				const far = Math.hypot(dx, dy) || 1;
				it.position.set(
					from[0] + dx * go - (dy / far) * aside,
					from[1] + dy * go + (dx / far) * aside,
					0,
				);
				const heads = Math.atan2(dy, dx);
				// (Under its letter it lies along the row, and only its feet are seen.)
				it.rotation.z = heads * (1 - smooth(0.8, 1, go));
				sized(it, 1 - held);
				sized(body, 1 - smooth(1, 1.3, u));
				for (const [k, leg] of legs.entries())
					leg.rotation.z =
						0.2 * Math.sin(second * (u < 1 ? 52 : 26) + k * Math.PI + sways);
			}
			const comes = smooth(HELD - 0.42, HELD, second);
			const lifts = 0.05 * smooth(HELD + 0.1, HELD + 0.5, second);
			sized(pen, comes > 0 ? 1 : 0);
			pen.position.set(
				px + 0.5 * (1 - comes) + lifts * 0.5,
				py + 0.9 * (1 - comes) + lifts,
				0,
			);
			const t = (second - HELD) / 0.6;
			sized(wave, t > 0 && t < 1 ? 0.2 + 1.7 * t : 0);
		},
	};
};
