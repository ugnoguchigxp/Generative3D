/** Rows of empty cells: a card comes down into each, and its letter with it. The last cell stays empty. */
import { smooth, type V } from "../../../algorithms/vector";
import { box, BRASS, type Moves, sized, stock, towards } from "../kit";

/** What is like has a colour of its own in the rows, and none of them is bright: the letters are to be read on them. */
const LIKE: readonly V[] = [
	[0.5, 0.25, 0.23],
	[0.5, 0.36, 0.2],
	[0.29, 0.38, 0.24],
	[0.38, 0.45, 0.47],
	[0.22, 0.31, 0.46],
	[0.36, 0.28, 0.43],
	[0.48, 0.29, 0.36],
];
const [GAP, EDGE, LONG] = [0.016, 0.018, 0.3];

export const cells: Moves = ({ laid, colour }) => {
	const own = stock();
	const high = laid.high * 1.16;
	const all = laid.title.flatMap(({ signs, y }, row) => {
		// (A comma has no cell of its own, and goes with the sign before it.)
		const wide = signs.map(({ x }) => x[1] - x[0] > laid.high * 0.42);
		const own = signs.flatMap(({ x }, i) => {
			if (!wide[i]) return [];
			const next = signs.findIndex((_, k) => k > i && wide[k]);
			const till = signs[(next < 0 ? signs.length : next) - 1]!.x[1];
			return [{ from: x[0], till, when: laid.when[row]![i]! }];
		});
		return own.map(({ from, till, when }, i) => {
			const [before, after] = [own[i - 1], own[i + 1]];
			const pad = laid.high * 0.07;
			const left = before ? (before.till + from) / 2 : from - pad;
			const right = after ? (till + after.from) / 2 : till + pad;
			return { left, right, y, when, of: i };
		});
	});
	own.made([
		{
			of: all.map(({ left, right, y }) => [
				box([left + GAP / 2, y - high / 2], [right - GAP / 2, y + high / 2]),
				box(
					[left + GAP / 2 + EDGE, y - high / 2 + EDGE],
					[right - GAP / 2 - EDGE, y + high / 2 - EDGE],
				),
			]),
			z: [0, 0.008],
			colour: towards(colour, BRASS, 0.85),
			quiet: true,
		},
	]);
	const cards = all.slice(0, -1).map(({ left, right, y, when, of }) => {
		const [x, half] = [(left + right) / 2, (right - left - GAP) / 2];
		const it = own.made([
			{
				of: [[box([-half, -high / 2], [half, high / 2])]],
				z: [0.001, 0.012],
				colour: towards(colour, LIKE[of % LIKE.length]!, 0.82),
				quiet: true,
			},
		]);
		it.position.set(x, y, 0);
		return { it, y, when };
	});
	return {
		...own,
		set(second) {
			for (const { it, y, when } of cards) {
				const t = smooth(when - LONG, when + 0.04, second);
				it.position.y = y + (1 - t) * 0.12;
				it.position.z = (1 - t) * 0.05;
				sized(it, t > 0 ? 1.12 - 0.12 * t : 0);
			}
		},
	};
};
