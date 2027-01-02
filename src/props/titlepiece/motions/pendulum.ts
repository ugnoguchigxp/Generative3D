/** A weight on a long wire swings, and one pin after the other falls before it: what is under it turns. */
import { smooth } from "../../../algorithms/vector";
import {
	box,
	BRASS,
	CREAM,
	hoop,
	type Moves,
	round,
	stock,
	towards,
} from "../kit";
import { grounds } from "../plan";

/** How far it goes to either side, in radians, and how long one swing takes there and back. */
const [FAR, SWING] = [0.86, 1.5];

export const pendulum: Moves = ({ on, colour }) => {
	const own = stock();
	const { high } = grounds[on];
	const top = high - 0.03;
	const long = high * 1.5;
	const pale = towards(colour, CREAM, 0.25);
	const arc = (r: number, w: number, a: number, b: number) => {
		const at = (far: number) =>
			Array.from({ length: 40 }, (_, i) => {
				const t = a + (b - a) * (i / 39);
				return [Math.sin(t) * far, top - Math.cos(t) * far] as const;
			});
		return [...at(r), ...at(r - w).toReversed()];
	};
	own.made([
		{
			of: [0.36, 0.68, 1].map((far) => [arc(long * far, 0.01, -1.05, 1.05)]),
			z: [0, 0.005],
			colour: pale,
			quiet: true,
		},
		{
			of: [hoop(0.09, 0.02, [0, top])].map((it) => [
				it[0]!.map(([x, y]) => [x, Math.min(high, y)] as const),
			]),
			z: [0.004, 0.03],
			colour: BRASS,
		},
	]);
	const hung = own.group();
	hung.position.set(0, top, 0);
	own.made(
		[
			{
				of: [[box([-0.005, -long], [0.005, 0])]],
				z: [0.008, 0.014],
				colour: towards(BRASS, CREAM, 0.5),
				quiet: true,
			},
			{
				of: [[round(0.105, [0, -long], 34)]],
				z: [0.004, 0.044],
				colour: BRASS,
				metal: 0.4,
				bevel: 0.016,
			},
			{
				of: [[round(0.03, [-0.035, -long + 0.035], 16)]],
				z: [0.043, 0.047],
				colour: towards(BRASS, CREAM, 0.7),
				quiet: true,
			},
		],
		hung,
	);
	/** Those at either end, further and further out: it gets to one more with each swing. */
	const pins = Array.from({ length: 10 }, (_, i) => {
		const side = i % 2 ? 1 : -1;
		const nth = Math.floor(i / 2);
		const a = side * (FAR - 0.04 + nth * 0.075);
		const it = own.group();
		it.position.set(
			Math.sin(a) * (long + 0.1),
			top - Math.cos(a) * (long + 0.1),
			0,
		);
		own.made(
			[
				{
					of: [
						[box([-0.012, 0], [0.012, 0.1])],
						[round(0.019, [0, 0.105], 14)],
					],
					z: [0, 0.018],
					colour: towards(CREAM, colour, 0.2),
					quiet: true,
				},
			],
			it,
		);
		return {
			it,
			side,
			when: 0.1 + nth * SWING * 0.36 + (side > 0 ? SWING * 0.18 : 0),
			a,
		};
	});
	return {
		...own,
		set(second) {
			hung.rotation.z = -FAR * Math.cos((second / SWING) * 2 * Math.PI);
			for (const { it, side, when, a } of pins)
				it.rotation.z =
					-a * 0.5 - side * 1.25 * smooth(when, when + 0.22, second);
		},
	};
};
