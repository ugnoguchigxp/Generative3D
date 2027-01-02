/** A tree that is rooted there: from below two boughs grow up along the edge, and leaf after leaf comes out. */
import type { Flat } from "../../../algorithms/solid";
import { smooth } from "../../../algorithms/vector";
import { around, band, type Moves, moved, sized, stock, towards } from "../kit";

const [MANY, FAR] = [25, 0.47];

export const olive: Moves = ({ on, colour }) => {
	const own = stock();
	const way = around(on, 0.12);
	const bark = [0.52, 0.42, 0.31] as const;
	const blade: Flat[] = [
		[0, 0],
		[0.045, 0.021],
		[0.1, 0.022],
		[0.155, 0],
		[0.1, -0.017],
		[0.045, -0.016],
	];
	const parts = [1, -1].flatMap((side) => {
		const at = (t: number) => way(side > 0 ? t : 1 - t);
		return Array.from({ length: MANY }, (_, i) => {
			const [a, b] = [(i / MANY) * FAR, ((i + 1.15) / MANY) * FAR];
			const [p, m, q] = [at(a), at((a + b) / 2), at(b)];
			const thick = 0.056 * (1 - 0.74 * (i / MANY));
			const wood = own.made([
				{
					of: [
						[
							band(
								[
									[p.x, p.y],
									[m.x, m.y],
									[q.x, q.y],
								],
								thick,
							),
						],
					],
					z: [0.002, 0.018],
					colour: towards(bark, colour, 0.12),
					quiet: true,
				},
			]);
			const turn = Math.atan2(q.y - p.y, q.x - p.x);
			const leaves = (i < 2 ? [] : [1, -1]).map((up) => {
				const it = own.made([
					{
						of: [[moved(blade, [0, 0], 0, 0.82 + 0.3 * ((i * 7) % 5) * 0.2)]],
						z: [0.012, 0.026],
						colour: towards(
							[0.52, 0.6, 0.44],
							(i + up) % 3 ? colour : [0.8, 0.82, 0.68],
							(i + up) % 3 ? 0.12 : 0.35,
						),
						bevel: 0.004,
						quiet: true,
					},
				]);
				it.position.set(q.x, q.y, 0);
				it.rotation.z = turn + up * (0.62 + 0.1 * ((i * 3) % 4));
				return it;
			});
			return { wood, leaves, when: 0.05 + 1.9 * (i / MANY) };
		});
	});
	return {
		...own,
		set(second) {
			for (const { wood, leaves, when } of parts) {
				sized(wood, second >= when ? 1 : 0);
				for (const [i, it] of leaves.entries())
					sized(
						it,
						smooth(when + 0.05, when + 0.4 + i * 0.1, second) *
							(1 + 0.02 * Math.sin(second * 3 + when * 9)),
					);
			}
		},
	};
};
