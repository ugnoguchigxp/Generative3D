/** A straw bale of rice, as Japan packed it: a barrel of straw matting with a round lid at each end, tied round and along. */
import {
	line,
	rounds,
	type Solid,
	solid,
	spun,
	swept,
} from "../../algorithms/solid";
import type { V } from "../../algorithms/vector";
import { laid } from "./ironwork";

/** `out`: the straw; `lids`: its ends; `ropes`: what ties it. It lies along z with its middle at `at`, turned by `turn` about y. */
export function bale(
	{ straw, lids, ropes }: { straw: Solid; lids: Solid; ropes: Solid },
	at: V,
	{
		long,
		thick,
		turn = 0,
		fine = 1,
	}: { long: number; thick: number; turn?: number; fine?: number },
) {
	const [half, r] = [long / 2, thick / 2];
	const sides = Math.round(9 + 15 * fine);
	const axes = [
		[Math.cos(turn), 0, -Math.sin(turn)],
		[Math.sin(turn), 0, Math.cos(turn)],
		[0, -1, 0],
	] as const;
	const [skin, ends, cords] = [solid(), solid(), solid()];
	const ties = [-0.62, -0.22, 0.22, 0.62];
	/** It is drawn in where a rope goes round it. */
	const drawnIn = (fine ? ties : []).flatMap(
		(t): [number, number, number?][] => [
			[r * 0.99, (t - 0.12) * half],
			[r * 0.94, t * half, 0.02],
			[r * 0.99, (t + 0.12) * half],
		],
	);
	spun(
		skin,
		rounds(
			[
				[r * 0.8, -half * 0.96],
				[r * 0.95, -half * 0.86, fine && 0.03],
				...drawnIn,
				[r * 0.95, half * 0.86, fine && 0.03],
				[r * 0.8, half * 0.96],
			],
			1,
		),
		sides,
	);
	for (const s of [-1, 1]) {
		const rows = fine
			? rounds(
					[
						[r * 0.8, half * 0.955],
						[r * 0.84, half * 0.985, 0.012],
						[r * 0.7, half, 0.012],
						[r * 0.32, half * 0.965, 0.02],
						[0.004, half * 0.955],
					],
					1,
				)
			: rounds([
					[r * 0.82, half * 0.955],
					[r * 0.78, half],
					[0.004, half * 0.97],
				]);
		const lid = solid();
		spun(lid, rows, sides);
		laid(
			ends,
			lid,
			[0, 0, 0],
			[
				[1, 0, 0],
				[0, s, 0],
				[0, 0, s],
			],
		);
	}
	const cord = 0.01 + thick * 0.01;
	for (const t of ties)
		for (const by of fine > 0.5 ? [-0.6, 0.6] : [0]) {
			const ring = solid();
			spun(
				ring,
				[
					[r * 0.94, t * half + (by - 0.6) * cord, 0, -1],
					[r * 0.94 + cord, t * half + by * cord, 1, 0],
					[r * 0.94, t * half + (by + 0.6) * cord, 0, 1],
				],
				sides,
			);
			laid(cords, ring, [0, 0, 0]);
		}
	// Lengthwise it is tied over both ends, crosswise. (Of many in a heap nobody misses that.)
	for (let i = 0; i < (fine ? 4 : 0); i++) {
		const a = (i / 4) * 2 * Math.PI + Math.PI / 4;
		const [c, s] = [Math.cos(a), Math.sin(a)];
		const [far, over] = [r * 1.005, half * 1.0];
		swept(
			cords,
			line([
				[0.01 * c, over * 0.97, 0.01 * s],
				[far * 0.66 * c, over * 1.005, far * 0.66 * s],
				[far * 0.93 * c, over * 0.9, far * 0.93 * s],
				[far * c, 0, far * s],
				[far * 0.93 * c, -over * 0.9, far * 0.93 * s],
				[far * 0.66 * c, -over * 1.005, far * 0.66 * s],
				[0.01 * c, -over * 0.97, 0.01 * s],
			]),
			[cord * 1.3, cord * 1.3],
			{ up: [-s, 0, c], rows: fine > 0.5 ? 14 : 8, sides: 4 },
		);
	}
	laid(straw, skin, at, axes);
	laid(lids, ends, at, axes);
	laid(ropes, cords, at, axes);
}
