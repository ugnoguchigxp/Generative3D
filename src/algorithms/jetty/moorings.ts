/** Where ships are made fast: cleats on the boards, posts along their sides, or piles that stand off by themselves. */
import type { V } from "../vector";
import { tube, type Works } from "../works";
import type { Mooring, Plan } from "./index";

export function moorings(out: Works, plan: Plan, how: Mooring): V[] {
	if (how === "none") return [];
	const { rows, deck, water, at, ground, long, chance, wideAt } = plan;
	const held: V[] = [];
	const wet = rows.filter((r) => r.wet && r.along > 1);
	if (how === "posts") {
		// Every other row from the end inward has one at either side, outside the boards.
		for (const [i, row] of wet.toReversed().entries()) {
			if (i % 2) continue;
			for (const side of [-1, 1]) {
				const k = i * 2 + side + 1;
				const radius = 0.095 + 0.015 * chance(k, 53);
				const [x, z] = at(row.along, side * (row.wide / 2 + radius + 0.02));
				const bed = ground(x, z);
				const high = deck + 0.36 + 0.1 * chance(k, 54);
				const of = { stuff: "bark", sides: 10, lump: 0.08 } as const;
				tube(
					out,
					[
						[[x, bed - 0.9, z], radius * 0.5],
						[[x, bed, z], radius * 1.05],
						[[x, high - 0.02, z], radius],
						[[x, high, z], radius * 0.82],
					],
					{
						...of,
						seed: 81 + k,
						shade: 0.9 + 0.15 * chance(k, 55),
						ends: [false, true],
					},
				);
				if (bed < water - 0.1)
					tube(
						out,
						[
							[[x, Math.max(bed, water - 0.6), z], radius * 1.1],
							[[x, water + 0.06 + 0.08 * chance(k, 56), z], radius * 1.06],
						],
						{ ...of, seed: 91 + k, shade: 0.45, ends: [false, false] },
					);
				held.push([x, high - 0.14, z]);
			}
		}
		return held;
	}
	for (const [i, row] of wet.entries()) {
		if (wet.length > 3 && i % 2 === 0) continue;
		const side = i % 4 < 2 ? 1 : -1;
		for (const s of wet.length <= 3 ? [-1, 1] : [side, -side]) {
			const off = s * (row.wide / 2 - 0.34);
			const place = (dAlong: number, y: number): V => {
				const [x, z] = at(Math.min(long, row.along + dAlong), off);
				return [x, y, z];
			};
			// Two short feet and a bar over them, its ends free for the rope.
			for (const d of [-0.13, 0.13])
				tube(
					out,
					[
						[place(d, deck - 0.02), 0.05],
						[place(d, deck + 0.17), 0.042],
					],
					{
						stuff: "bleached",
						seed: 11 + i,
						shade: 0.75,
						sides: 6,
						ends: [false, false],
					},
				);
			tube(
				out,
				[
					[place(-0.36, deck + 0.215), 0.026],
					[place(-0.15, deck + 0.19), 0.046],
					[place(0.15, deck + 0.19), 0.046],
					[place(0.36, deck + 0.215), 0.026],
				],
				{ stuff: "bleached", seed: 21 + i, shade: 0.8, sides: 6 },
			);
			held.push(place(0, deck + 0.1));
		}
	}
	if (how === "cleats") return held;
	// (Three or so, off the end, as far as a ship is long.)
	for (let k = 0; k < 3; k++) {
		const reach = wideAt(long) / 2;
		const [x, z] = (() => {
			const [ex, ez] = at(long, (k - 1) * (reach + 1.6));
			const [bx, bz] = at(long - 1, (k - 1) * (reach + 1.6));
			const out_ = 2.6 + 0.8 * chance(k, 51);
			return [ex + (ex - bx) * out_, ez + (ez - bz) * out_];
		})();
		const bed = ground(x, z);
		if (bed > water - 0.4) continue;
		const high = deck + 0.55 + 0.3 * chance(k, 52);
		tube(
			out,
			[
				[[x, bed - 1.1, z], 0.12],
				[[x, water, z], 0.21],
				[[x + 0.03, high, z], 0.18],
			],
			{
				stuff: "bark",
				seed: 61 + k,
				shade: 0.75,
				sides: 10,
				lump: 0.12,
				ends: [false, true],
			},
		);
		tube(
			out,
			[
				[[x, water - 0.6, z], 0.222],
				[[x, water + 0.12, z], 0.219],
			],
			{
				stuff: "bark",
				seed: 71 + k,
				shade: 0.42,
				sides: 10,
				lump: 0.12,
				ends: [false, false],
			},
		);
		held.push([x, high - 0.25, z]);
	}
	return held;
}
