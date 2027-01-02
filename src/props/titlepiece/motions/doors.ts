/** Two doors, each to a ward of its own, fold back one after the other. */
import { smooth } from "../../../algorithms/vector";
import {
	box,
	BRASS,
	CREAM,
	type Moves,
	ordered,
	round,
	stock,
	towards,
} from "../kit";
import { grounds } from "../plan";

const WHITE = [0.94, 0.92, 0.86] as const;

export const doors: Moves = ({ laid, on, colour, front }) => {
	const own = stock();
	const { wide, high } = grounds[on];
	const paint = [
		[0.6, 0.62, 0.56],
		[0.68, 0.62, 0.52],
	] as const;
	/** What one sees of the rooms behind: beds in a row, on either side. */
	own.made([
		{
			of: [-1, 1].flatMap((side) =>
				[0.24, 0.5, 0.76].flatMap((x) =>
					[-0.36, 0.28].map((y) => [
						box(
							[side * x * wide - 0.13, y * high],
							[side * x * wide + 0.13, (y + 0.26) * high],
						),
					]),
				),
			),
			z: [0, 0.006],
			colour: towards(colour, CREAM, 0.13),
			quiet: true,
		},
	]);
	const w = wide / 2 - 0.004;
	const leaves = [-1, 1].map((side, i) => {
		const tone = paint[i]!;
		const pale = towards(tone, WHITE, 0.2);
		/** One half of a door, from its hinge on. */
		const half = (within?: Parameters<typeof own.group>[0], knob = false) => {
			const it = own.group(within);
			const at = (a: number, b: number, low: number, up: number) => [
				box([-side * a * w, low * high], [-side * b * w, up * high]),
			];
			own.made(
				[
					{
						of: [at(0, 1, -0.985, 0.985)],
						z: [0, 0.03],
						colour: tone,
						bevel: 0.005,
						back: true,
					},
					{
						of: [at(0.14, 0.86, -0.84, -0.08), at(0.14, 0.86, 0.1, 0.84)],
						z: [0.029, 0.036],
						colour: pale,
						quiet: true,
					},
					{
						of: [at(0.24, 0.76, 0.18, 0.76)],
						z: [0.035, 0.039],
						colour: towards([0.42, 0.5, 0.52], colour, 0.3),
						quiet: true,
					},
					{
						of: [at(0.24, 0.76, 0.45, 0.49)],
						z: [0.038, 0.043],
						colour: pale,
						quiet: true,
					},
				],
				it,
			);
			if (knob)
				own.made(
					[
						{
							of: [[round(0.034, [-side * w * 0.88, 0], 22)]],
							z: [0.029, 0.066],
							colour: BRASS,
							metal: 0.4,
							bevel: 0.01,
						},
					],
					it,
				);
			return it;
		};
		const outer = half();
		outer.position.set(side * (wide - 0.004), 0, front + 0.012);
		const inner = half(outer, true);
		inner.position.set(-side * (w + 0.004), 0, 0);
		return { outer, inner, side, when: 0.12 + 0.55 * i };
	});
	return {
		...own,
		// (Those behind the door that opens first come first.)
		when: ordered(
			laid,
			({ x }) => (x < 0 ? 0.25 * (1 + x / wide) : 0.62 + 0.38 * (1 - x / wide)),
			[0.6, 1.7],
		),
		set(second) {
			for (const { outer, inner, side, when } of leaves) {
				const t = smooth(when, when + 0.95, second);
				// (The hinge between its halves comes forward, and they lie against each other at last.)
				outer.rotation.y = side * 1.46 * t;
				inner.rotation.y = -side * 2.86 * t;
			}
		},
	};
};
