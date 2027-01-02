/** A hammer comes flying, strikes in the middle with lightning, and flies back to who threw it. */
import { type Flat, line } from "../../../algorithms/solid";
import { smooth } from "../../../algorithms/vector";
import {
	band,
	box,
	BRASS,
	type Moves,
	ordered,
	sized,
	stock,
	towards,
} from "../kit";
import { grounds } from "../plan";

const STRIKES = 0.5;

export const hammer: Moves = ({ laid, on, colour, front }) => {
	const own = stock();
	const { wide, high } = grounds[on];
	const heart: Flat = [0, 0.1];
	const bolts = Array.from({ length: 9 }, (_, i) => {
		const a = (i / 9) * 2 * Math.PI + 0.35;
		const far =
			(on === "round"
				? 0.93
				: 1 /
					Math.max(
						Math.abs(Math.cos(a)) / wide,
						Math.abs(Math.sin(a)) / high,
					)) * 0.98;
		const points = Array.from({ length: 7 }, (_, k): Flat => {
			const t = k / 6;
			const off = k % 6 ? (k % 2 ? 1 : -1) * 0.055 : 0;
			return [
				Math.cos(a) * far * t - Math.sin(a) * off,
				Math.sin(a) * far * t + Math.cos(a) * off,
			];
		});
		const it = own.made([
			{
				of: [[band(points, (t) => 0.052 * (1 - 0.8 * t))]],
				z: [0, 0.012],
				colour: towards(colour, [0.9, 0.84, 0.62], 0.55),
				quiet: true,
			},
		]);
		it.position.set(...heart, 0);
		const stays = own.made([
			{
				of: [[band(points, (t) => 0.02 * (1 - 0.7 * t))]],
				z: [0, 0.006],
				colour: towards(colour, [0.9, 0.84, 0.62], 0.24),
				quiet: true,
			},
		]);
		stays.position.set(...heart, 0);
		return { it, stays, nth: i };
	});
	const thrown = own.group();
	own.made(
		[
			{
				of: [[box([-0.024, -0.2], [0.024, 0.06])]],
				z: [0, 0.036],
				colour: [0.42, 0.3, 0.22],
			},
			{
				of: [-0.15, -0.115, -0.08].map((y) => [
					box([-0.029, y], [0.029, y + 0.016]),
				]),
				z: [0, 0.041],
				colour: BRASS,
				quiet: true,
			},
			{
				of: [
					[
						[
							[-0.155, 0.05],
							[-0.13, 0.035],
							[0.13, 0.035],
							[0.155, 0.05],
							[0.155, 0.15],
							[0.13, 0.165],
							[-0.13, 0.165],
							[-0.155, 0.15],
						],
					],
				],
				z: [-0.01, 0.06],
				colour: [0.52, 0.56, 0.6],
				metal: 0.5,
				bevel: 0.014,
			},
			{
				of: [
					[box([-0.105, 0.028], [-0.075, 0.172])],
					[box([0.075, 0.028], [0.105, 0.172])],
				],
				z: [-0.01, 0.066],
				colour: BRASS,
				quiet: true,
			},
		],
		thrown,
	);
	const comes = line([
		[-wide * 1.25, -high * 0.55, 0.9],
		[-wide * 0.6, -high * 0.25, 0.4],
		[heart[0], heart[1], front],
	]);
	const rest: Flat =
		on === "round" ? [wide * 0.66, high * 0.66] : [wide - 0.24, high - 0.34];
	const goes = line([
		[heart[0], heart[1], front],
		[wide * 0.5, -high * 0.25, 0.4],
		[wide * 0.86, high * 0.2, 0.3],
		[rest[0], rest[1], front],
	]);
	return {
		...own,
		when: ordered(
			laid,
			({ x, y }) => Math.hypot(x - heart[0], y - heart[1]) / wide,
			[STRIKES + 0.04, STRIKES + 0.75],
		),
		set(second) {
			const back = smooth(STRIKES + 0.05, 1.9, second);
			const [x, y, z] =
				second < STRIKES
					? comes(Math.max(0, second / STRIKES) ** 1.2)
					: goes(back);
			thrown.position.set(x, y, z);
			thrown.rotation.z =
				second < STRIKES
					? -0.6 - (second / STRIKES) * 4 * Math.PI
					: -0.6 - 4 * Math.PI * back + 0.95 * smooth(0.8, 1, back);
			const struck = smooth(STRIKES - 0.02, STRIKES + 0.08, second);
			for (const { it, stays, nth } of bolts) {
				const left =
					1 -
					smooth(
						STRIKES + 0.18 + 0.03 * nth,
						STRIKES + 0.6 + 0.03 * nth,
						second,
					);
				const flickers = Math.sin(second * 70 + nth * 2) > -0.55 ? 1 : 0;
				sized(it, struck * left * flickers > 0 ? struck : 0);
				sized(stays, struck);
			}
		},
	};
};
