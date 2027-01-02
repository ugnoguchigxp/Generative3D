/** A tape with holes runs through, and a frame stops at one place after the other: a letter is there when it goes on. */
import { randomOf } from "../../../algorithms/random";
import { smooth } from "../../../algorithms/vector";
import {
	box,
	BRASS,
	CREAM,
	type Moves,
	round,
	signsIn,
	sized,
	stock,
	towards,
} from "../kit";
import { grounds } from "../plan";

const [CELL, HIGH] = [0.115, 0.15];

export const tape: Moves = ({ laid, on, colour, front }) => {
	const own = stock();
	const chance = randomOf(1950, 3);
	const { wide, high } = grounds[on];
	const paper = towards(CREAM, colour, 0.34);
	const y = high - HIGH / 2 - 0.045;
	own.made([
		{
			of: [[box([-wide, y - HIGH / 2], [wide, y + HIGH / 2])]],
			z: [0, 0.008],
			colour: paper,
			quiet: true,
		},
	]);
	const many = Math.ceil((2 * wide) / CELL) + 1;
	const holes = Array.from({ length: many }, (_, i) => {
		const it = own.made([
			{
				of: [
					[round(0.009, [0, 0], 10)],
					...[-0.048, -0.024, 0.024, 0.048]
						.filter(() => chance() < 0.55)
						.map((up) => [round(0.0135, [0, up], 12)]),
				],
				z: [0.008, 0.011],
				colour: towards(colour, [0.05, 0.06, 0.08], 0.35),
				quiet: true,
			},
		]);
		return { it, i };
	});
	const signs = signsIn(laid);
	const [a, b] = [laid.high * 0.56, laid.high * 0.44];
	const corners = own.made([
		{
			of: [1, -1].flatMap((sx) =>
				[1, -1].flatMap((sy) => [
					[box([sx * a, sy * a], [sx * b * 0.72, sy * (a - 0.022)])],
					[box([sx * a, sy * a], [sx * (a - 0.022), sy * b * 0.72])],
				]),
			),
			z: [front, front + 0.018],
			colour: BRASS,
		},
	]);
	/** Steps: it is at each for a while, and quickly at the next. */
	const placed = (second: number) => {
		let [x, up] = [signs[0]?.x ?? 0, signs[0]?.y ?? 0];
		for (const [i, { x: tx, y: ty, when }] of signs.entries()) {
			if (!i) continue;
			const t = smooth(when - 0.1, when - 0.02, second);
			x += (tx - x) * t;
			up += (ty - up) * t;
		}
		return [x, up] as const;
	};
	const last = signs.at(-1)?.when ?? 0;
	return {
		...own,
		set(second) {
			// (It goes on by one place with each letter.)
			const steps =
				signs.reduce(
					(sum, { when }) => sum + smooth(when - 0.1, when, second),
					0,
				) +
				2 * smooth(last + 0.4, last + 1.4, second);
			for (const { it, i } of holes) {
				const x = ((((i - steps) % many) + many) % many) * CELL - wide;
				it.position.set(x, y, 0);
				sized(it, x > -wide + 0.02 && x < wide - 0.02 ? 1 : 0);
			}
			const [x, up] = placed(second);
			corners.position.set(x, up, 0);
			sized(corners, 1 - smooth(last + 0.35, last + 0.55, second));
		},
	};
};
