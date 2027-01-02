/** A large leaf under water, from whose edge small bubbles rise: what a plant is made of came out of the air. */
import { randomOf } from "../../../algorithms/random";
import { type Flat, line } from "../../../algorithms/solid";
import { smooth } from "../../../algorithms/vector";
import {
	band,
	CREAM,
	hoop,
	type Moves,
	round,
	sized,
	stock,
	towards,
} from "../kit";
import { grounds } from "../plan";

const MANY = 40;

export const leaf: Moves = ({ on, colour, front }) => {
	const own = stock();
	const chance = randomOf(1779, 40);
	const { wide, high } = grounds[on];
	const green = towards(colour, [0.5, 0.62, 0.42], 0.5);
	const spine = line([
		[-0.72 * high, -0.68 * high, 0],
		[-0.3 * high, -0.12 * high, 0],
		[0.2 * high, 0.3 * high, 0],
		[0.78 * high, 0.62 * high, 0],
	]);
	const half = (t: number) =>
		0.46 * high * Math.sin(Math.PI * t ** 0.8) ** 0.85;
	const side = (t: number, much: number): Flat => {
		const [a, b] = [spine(Math.max(0, t - 0.01)), spine(Math.min(1, t + 0.01))];
		const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
		const [x, y] = spine(t);
		return [
			x - ((b[1] - a[1]) / long) * much,
			y + ((b[0] - a[0]) / long) * much,
		];
	};
	const steps = Array.from({ length: 30 }, (_, i) => i / 29);
	const blade = own.group();
	const veins = [0.16, 0.29, 0.42, 0.55, 0.68, 0.8].flatMap((t) =>
		[1, -1].map((way) =>
			band(
				[
					side(t, 0),
					side(Math.min(0.98, t + 0.09), way * half(t) * 0.5),
					side(
						Math.min(0.99, t + 0.17),
						way * half(Math.min(0.99, t + 0.17)) * 0.9,
					),
				],
				(u) => 0.02 * (1 - 0.7 * u),
			),
		),
	);
	own.made(
		[
			{
				of: [
					[
						[
							...steps.map((t) => side(t, half(t) + 0.004)),
							...steps.toReversed().map((t) => side(t, -half(t) - 0.004)),
						],
					],
				],
				z: [0, 0.008],
				colour: green,
				quiet: true,
			},
			{
				of: [
					band(
						steps.map((t) => side(t, 0)),
						(t) => 0.036 * (1 - 0.7 * t),
					),
					...veins,
				].map((it) => [it]),
				z: [0.007, 0.013],
				colour: towards(green, CREAM, 0.26),
				quiet: true,
			},
		],
		blade,
	);
	const bubbles = Array.from({ length: MANY }, (_, i) => {
		const t = 0.08 + 0.86 * chance();
		const way = i % 2 ? 1 : -1;
		const [x, y] = side(t, way * half(t));
		const r = 0.016 + 0.03 * chance() ** 1.6;
		const before = i % 3 === 0;
		const z = before ? front : 0.014;
		const it = own.made([
			{
				of: [hoop(r, r * 0.24, [0, 0], 22)],
				z: [z, z + 0.01],
				colour: towards(colour, CREAM, before ? 0.78 : 0.5),
				quiet: true,
			},
			{
				of: [[round(r * 0.2, [-r * 0.34, r * 0.36], 10)]],
				z: [z, z + 0.01],
				colour: CREAM,
				quiet: true,
			},
		]);
		return {
			it,
			x,
			y,
			begins: 0.05 + 2.6 * chance(),
			pace: 0.42 + 0.3 * chance(),
			sways: chance() * 6.28,
		};
	});
	/** How high up one gets there before the rim. */
	const upTo = (x: number) =>
		(on === "round" ? Math.sqrt(Math.max(0, wide * wide - x * x)) : high) -
		0.05;
	return {
		...own,
		set(second) {
			const grown = 0.55 + 0.45 * smooth(0, 0.9, second);
			blade.scale.set(grown, grown, 1);
			for (const { it, x, y, begins, pace, sways } of bubbles) {
				const long = upTo(x) - y;
				const t = second - begins;
				const lasts = long / pace;
				if (t <= 0 || lasts <= 0.1) {
					it.visible = false;
					continue;
				}
				const u = (t % (lasts + 0.5)) / lasts;
				sized(it, u >= 1 ? 0 : smooth(0, 0.12, u) * (1 - smooth(0.96, 1, u)));
				it.position.set(
					x + 0.018 * Math.sin(sways + second * 3.4) * Math.min(1, u * 6),
					y + long * Math.min(1, u),
					0,
				);
			}
		},
	};
};
