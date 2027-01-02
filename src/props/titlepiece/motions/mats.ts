/** Soft tufts lie where the letters will be; a gripper takes them away one after the other, as nobody knows what they are for. */
import type { Flat } from "../../../algorithms/solid";
import { smooth } from "../../../algorithms/vector";
import { box, type Moves, signsIn, stock, towards } from "../kit";
import { grounds } from "../plan";

const STEEL = [0.5, 0.55, 0.58] as const;

export const mats: Moves = ({ laid, on, colour, face, front }) => {
	const own = stock();
	const { wide, high } = grounds[on];
	const pale = towards(colour, STEEL, 0.28);
	own.made([
		{
			of: Array.from({ length: 9 }, (_, i) => [
				box(
					[((i - 4.4) / 4.5) * wide, -high + 0.05],
					[((i - 3.6) / 4.5) * wide, high - 0.05],
				),
			]),
			z: [0, 0.006],
			colour: pale,
			quiet: true,
		},
	]);
	const tuft = (r: number, seed: number): Flat[] =>
		Array.from({ length: 72 }, (_, k): Flat => {
			const a = (k / 72) * 2 * Math.PI;
			const far =
				r *
				(0.9 +
					0.1 * Math.abs(Math.sin(a * 5.5 + seed)) +
					0.05 * Math.cos(a * 3 + seed * 2));
			// (Rather square than round.)
			const by =
				1 / (Math.abs(Math.cos(a)) ** 4 + Math.abs(Math.sin(a)) ** 4) ** 0.25;
			return [Math.cos(a) * far * by, Math.sin(a) * far * by];
		});
	const signs = signsIn(laid);
	const tufts = signs.map(({ x, y, when }, i) => {
		const near = Math.min(
			...signs.map((it, k) =>
				k === i || it.row !== signs[i]!.row ? Infinity : Math.abs(it.x - x),
			),
		);
		const r = Math.min(laid.high * 0.43, near * 0.47);
		const it = own.made([
			{
				of: [[tuft(r, i)]],
				z: [face, front - 0.01],
				colour: [0.8, 0.75, 0.68],
				bevel: 0.02,
			},
			{
				of: [[tuft(r * 0.72, i + 1)]],
				z: [front - 0.011, front + 0.004],
				colour: [0.86, 0.82, 0.76],
				bevel: 0.007,
				quiet: true,
			},
			{
				of: [[tuft(r * 0.4, i + 2)]],
				z: [front + 0.003, front + 0.016],
				colour: [0.9, 0.87, 0.81],
				bevel: 0.006,
				quiet: true,
			},
		]);
		return { it, x, y, when, side: i % 2 ? 1 : -1 };
	});
	const arm = own.group();
	own.made(
		[
			{
				of: [[box([-0.024, 0.13], [0.024, 2.4 * high])]],
				z: [front + 0.03, front + 0.06],
				colour: STEEL,
				metal: 0.3,
			},
			{
				of: [[box([-0.085, 0.09], [0.085, 0.15])]],
				z: [front + 0.026, front + 0.066],
				colour: [0.78, 0.6, 0.34],
			},
		],
		arm,
	);
	const fingers = [-1, 1].map((side) => {
		const it = own.made(
			[
				{
					of: [
						[
							[
								[-0.014, 0.1],
								[0.014, 0.1],
								[0.018, 0],
								[-side * 0.03, -0.075],
								[-side * 0.045, -0.06],
								[-0.014, 0],
							],
						],
					],
					z: [front + 0.026, front + 0.056],
					colour: STEEL,
					metal: 0.3,
				},
			],
			arm,
		);
		return { it, side };
	});
	const placed = (second: number) => {
		let [x, y] = [signs[0]?.x ?? 0, high * 2.4];
		for (const { x: tx, y: ty, when } of signs) {
			const t = smooth(when - 0.17, when - 0.05, second);
			x += (tx - x) * t;
			y += (ty + laid.high * 0.12 - y) * t;
		}
		const last = signs.at(-1)?.when ?? 0;
		return [
			x,
			y + high * 2.2 * smooth(last + 0.1, last + 0.6, second),
		] as const;
	};
	return {
		...own,
		set(second) {
			const [x, y] = placed(second);
			// (Its arm ends at the top of the ground: more of it is not to be seen.)
			arm.position.set(x, y, 0);
			arm.visible = y < high * 2;
			const grips = signs.reduce(
				(most, { when }) =>
					Math.max(
						most,
						1 - Math.min(1, Math.abs(second - when + 0.02) / 0.07),
					),
				0,
			);
			for (const { it, side } of fingers)
				it.position.x = side * (0.07 - 0.03 * grips);
			for (const { it, x: tx, y: ty, when, side } of tufts) {
				const t = Math.max(0, second - when + 0.02);
				it.visible = t < 0.82;
				// (Off it goes, up a little and down.)
				it.position.set(
					tx + side * t * 0.35,
					ty + 1.7 * t - 3.6 * t * t,
					t > 0 ? 0.07 + t * 0.35 : 0,
				);
				it.rotation.z = -side * t * 2.2;
				const much = 1 - 0.75 * smooth(0.25, 0.82, t);
				it.scale.set(much, much, 1);
			}
		},
	};
};
