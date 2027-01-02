/** Stones on the lines of a board, and over it a long string of beads that folds into a ball. */
import { randomOf } from "../../../algorithms/random";
import { line, spun } from "../../../algorithms/solid";
import { mix, smooth, type V } from "../../../algorithms/vector";
import {
	box,
	BRASS,
	CREAM,
	type Moves,
	round,
	sized,
	stock,
	towards,
} from "../kit";
import { grounds, RIM } from "../plan";

const [MANY, SMALL, CELL] = [40, 0.047, 0.215];

export const folding: Moves = ({ on, colour }) => {
	const own = stock();
	const chance = randomOf(2016, 37);
	const { wide, high } = grounds[on];
	const across = Array.from({ length: 15 }, (_, i) => (i - 7) * CELL).filter(
		(x) => Math.abs(x) < wide,
	);
	const up = Array.from({ length: 9 }, (_, i) => (i - 4) * CELL).filter(
		(y) => Math.abs(y) < high,
	);
	own.made([
		{
			of: [
				...across.map((x) => [
					box([x - 0.004, up[0]!], [x + 0.004, up.at(-1)!]),
				]),
				...up.map((y) => [
					box([across[0]!, y - 0.004], [across.at(-1)!, y + 0.004]),
				]),
			],
			z: [0, 0.004],
			colour: towards(colour, CREAM, 0.2),
			quiet: true,
		},
	]);
	const stones = across
		.flatMap((x) => up.map((y) => ({ x, y, by: chance() })))
		.toSorted((a, b) => a.by - b.by)
		.slice(0, 30)
		.map(({ x, y }, i) => {
			const it = own.made([
				{
					of: [[round(CELL * 0.44)]],
					z: [0, 0.016],
					colour: towards(
						colour,
						i % 2 ? CREAM : [0.08, 0.09, 0.11],
						i % 2 ? 0.42 : 0.55,
					),
					bevel: 0.007,
					quiet: true,
				},
			]);
			it.position.set(x, y, 0);
			return { it, when: 0.1 + i * 0.065 };
		});
	const colours: V[] = [
		[0.52, 0.62, 0.6],
		BRASS,
		[0.7, 0.46, 0.38],
		[0.72, 0.68, 0.56],
	];
	const beads = Array.from({ length: MANY }, (_, i) =>
		own.made([
			{
				of: (out) =>
					spun(
						out,
						Array.from({ length: 9 }, (_, k) => {
							const a = (k / 8 - 0.5) * Math.PI;
							const [c, s] = [Math.max(0, Math.cos(a)), Math.sin(a)];
							return [c * SMALL, s * SMALL, c, s] as const;
						}),
						14,
					),
				colour: colours[Math.floor(i / 10) % 4]!,
			},
		]),
	);
	const top = high + RIM + SMALL;
	const loose = line(
		Array.from({ length: 13 }, (_, i): V => {
			const t = i / 12;
			return [
				mix(-wide * 0.98, wide * 0.98, t),
				top + 0.05 + 0.045 * Math.sin(i * 2.1),
				0.03 * Math.cos(i * 1.7),
			];
		}),
	);
	/** Three turns one way and back, close to each other: what it is once it is folded. */
	const folded = line(
		Array.from({ length: 41 }, (_, i): V => {
			const a = (i / 40) * 2 * Math.PI;
			const r = 0.115 + 0.055 * Math.cos(5 * a);
			return [
				r * Math.cos(3 * a) * 1.25,
				top + 0.17 + r * Math.sin(3 * a),
				0.1 * Math.sin(5 * a),
			];
		}),
	);
	return {
		...own,
		set(second) {
			for (const { it, when } of stones)
				sized(it, smooth(when, when + 0.1, second));
			for (const [i, it] of beads.entries()) {
				const t = i / (MANY - 1);
				const comes = smooth(
					0.35 + 0.5 * Math.abs(t - 0.5),
					1.9 + 0.3 * Math.abs(t - 0.5),
					second,
				);
				const [a, b] = [loose(t), folded(t)];
				const sway = (1 - comes) * 0.03 * Math.sin(second * 5 + i * 0.5);
				const turn = (1 - comes) * 2.4 + 0.12 * Math.sin(second * 0.9);
				const [x, z] = [
					b[0] * Math.cos(turn) + b[2] * Math.sin(turn),
					b[2] * Math.cos(turn) - b[0] * Math.sin(turn),
				];
				it.position.set(
					mix(a[0], x, comes),
					mix(a[1], b[1], comes) + sway,
					mix(a[2], z, comes),
				);
			}
		},
	};
};
