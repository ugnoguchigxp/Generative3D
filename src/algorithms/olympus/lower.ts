/** The houses farther down the rocks: of Demeter, Aphrodite, Dionysus, Ares, Athena and Hermes. */
import { type Frame, type Of, bar, board, quad, within } from "../house/pieces";
import {
	altar,
	curtain,
	drape,
	furniture,
	garland,
	gifts,
	god,
	lampOn,
	vessels,
} from "./adorn";
import { beams, column, overOf, thickOf } from "./build";
import {
	bed,
	bench,
	block,
	dais,
	jar,
	plate,
	roundBasin,
	thrown,
	tripod,
} from "./furnish";
import { loom, pergola, shield } from "./signs";
import { type Court, enclosed, gallery, kept, plinth } from "./grounds";
import { house } from "./houses";
import { type HouseName } from "./plan";
import { herm, mask, shell } from "./sculpted";
import {
	type Yard,
	ashlar,
	bronze,
	gilt,
	gold,
	marble,
	metal,
	pale,
	plants,
	smoothStone,
	stands,
	timber,
	verdigris,
	warm,
} from "./yard";

export const lower = {
	demeter(it) {
		const { yard, f } = it;
		const { out, chance, detail } = yard;
		house(yard, it.plan, "demeter", it.seed, it.ruin);
		// Fields in steps, each held by a wall of rough stones: the lowest in front, the next behind it.
		const rubble: Of = { stuff: "rubble", tint: warm, seed: 14 };
		const ear: Of = { stuff: "straw", tint: [0.63, 0.545, 0.36] };
		const field = (
			x0: number,
			x1: number,
			z0: number,
			z1: number,
			high: number,
		) => {
			block(yard, f, [x0, 0, z0], [x1, high, z1], rubble);
			board(
				out,
				f,
				[x0 + 0.3, high - 0.1, z0 + 0.3],
				[x1 - 0.3, high + 0.02, z1 - 0.3],
				{ stuff: "earth", tint: [0.42, 0.35, 0.27] },
				{ but: "d" },
			);
			const each = detail > 1 ? 0.15 : detail ? 0.24 : 0.5;
			const wide = each * 0.2;
			for (let x = x0 + 0.4; x < x1 - 0.35; x += each)
				for (let z = z0 + 0.4; z < z1 - 0.35; z += each) {
					const [a, b, c, t] = [chance(), chance(), chance(), chance()];
					const own = within(
						f,
						[x + (a - 0.5) * each, high, z + (b - 0.5) * each],
						t * 3.1,
					);
					const tall = 0.7 + 0.24 * c;
					const lean = 0.16 * (a - 0.3);
					for (const s of [1, -1] as const) {
						quad(
							out,
							own,
							[
								[-s * wide * 0.4, 0, 0],
								[s * wide * 0.4, 0, 0],
								[s * wide * 0.4 + lean, tall * 0.8, 0],
								[-s * wide * 0.4 + lean, tall * 0.8, 0],
							],
							ear,
							{ open: [0.45, 0.45, 1, 1] },
						);
						quad(
							out,
							own,
							[
								[-s * wide + lean, tall * 0.76, 0],
								[s * wide + lean, tall * 0.76, 0],
								[s * wide * 0.5 + lean * 1.5, tall, 0],
								[-s * wide * 0.5 + lean * 1.5, tall, 0],
							],
							ear,
						);
					}
				}
		};
		field(-11.5, -8.8, -12.4, 13.4, 1.5);
		field(-8.8, -6.4, -12.4, 11, 0.75);
		field(6.4, 11.4, -12.4, -4.4, 0.75);
		for (const [x, z, h] of [
			[7.2, 12.6, 1],
			[8.3, 13.2, 0.8],
			[6.3, 13.3, 0.72],
		] as const) {
			jar(yard, f, [x, 0, z], h, [0.55, 0.43, 0.33]);
			stands(yard, f, [x, z], [0.3, 0.3]);
		}
		// Sheaves that lean together.
		for (const [x, z] of [
			[-4.6, 12.8],
			[-3.2, 13.4],
		] as const) {
			thrown(
				yard,
				f,
				[x, 0, z],
				[
					[0.42, 0],
					[0.2, 0.55],
					[0.22, 0.62],
					[0.4, 1.05],
					[0.3, 1.16],
					[0.02, 1.2],
				],
				ear,
				12,
			);
			stands(yard, f, [x, z], [0.4, 0.4]);
		}
		altar(yard, f, [0, 12.2], 0.62);
		gifts(yard, f, [3.4, 12.6]);
		vessels(yard, f, [4.9, 11.4], { many: 5 });
		furniture(yard, within(f, [-5.9, 0, 6.4], Math.PI / 2), [0, 0], "stores");
		plants(yard, "olive", f, [9.6, 1.6], 5.6);
	},
	aphrodite(it) {
		const { yard, f } = it;
		house(yard, it.plan, "aphrodite", it.seed, it.ruin);
		enclosed(it, 1.2, 1);
		roundBasin(yard, f, [0, 12.6], 2.3, 0.36);
		const on = within(f, [0, 0.24, 12.5]);
		thrown(
			yard,
			on,
			[0, 0, 0],
			[
				[0.62, 0],
				[0.5, 0.1],
				[0.3, 0.2],
				[0.26, 0.42],
			],
			smoothStone(marble),
			18,
		);
		shell(
			yard,
			within(on, [0, 0.4, 0.06]),
			1.5,
			smoothStone([0.79, 0.73, 0.69]),
		);
		const all = [
			["white", 4],
			["violet", 4],
			["yellow", 2],
			["shrub", 1],
		] as const;
		for (const s of [1, -1]) {
			for (const [x, z, half, deep] of [
				[6, 13.6, 1.5, 1.4],
				[9.9, 13.6, 1.1, 1.4],
				[6, 9.3, 1.5, 1.5],
				[9.9, s > 0 ? 6.8 : 10, 1.1, s > 0 ? 4 : 0.8],
			] as const)
				bed(yard, f, [s * x, z], [half, deep], all, { each: 0.32 });
			bed(yard, f, [s * 9.4, -3], [1.6, 5], all, { each: 0.34 });
			bench(yard, f, [s * 6, 15.36], 2.4);
		}
		kept(it, {
			poles: [
				[-3.6, 8.4],
				[3.6, 8.4],
			],
			cloth: "madder",
			other: "madder",
		});
		gifts(yard, f, [0, 16.2], 1.6);
		plants(yard, "laurel", f, [9.9, 13.6], 3.9);
		plants(yard, "laurel", f, [-9.9, 13.6], 3.9);
	},
	dionysus(it) {
		const { yard, f } = it;
		house(yard, it.plan, "dionysus", it.seed, it.ruin);
		enclosed(it, 1.8, -2);
		pergola(yard, f, [-7.2, 9.4], [3.9, 3], 2.8);
		bench(yard, f, [-7.2, 9.4], 3.4);
		// A stage with a front of its own behind it, and seats before that.
		const stage = within(f, [7.4, 0, -5.4]);
		const up = dais(yard, stage, [0, 0], [3.3, 1.5], 4, smoothStone(pale));
		const on = within(stage, [0, up, -1.1]);
		const of = smoothStone(marble);
		for (const x of [-3, -1.2, 1.2, 3]) {
			column(yard, on, [x, 0.2], "ionic", 2.9, of);
			stands(yard, on, [x, 0.2], [0.24, 0.24]);
		}
		beams(
			yard,
			within(on, [0, 0, 0.2]),
			"ionic",
			thickOf("ionic", 2.9),
			[-3, 3],
			2.9,
			of,
			{ ends: [1, 1] },
		);
		for (const [x0, x1] of [
			[-3, -0.85],
			[0.85, 3],
		] as const)
			block(
				yard,
				on,
				[x0, 0, -0.32],
				[x1, 2.9 + overOf("ionic", 2.9), -0.1],
				ashlar(pale, 60),
			);
		// Two masks hang on it, one that laughs and one that weeps.
		for (const [x, bent] of [
			[-2.1, 1],
			[2.1, -1],
		] as const) {
			mask(yard, within(on, [x, 2, -0.1]), 0.44, bent);
		}
		curtain(yard, on, [-0.98, 0.98], 2.8, 0.2, 2.75, "madder");
		drape(yard, on, [-2.1, 1.35, -0.05], [1.1, 1.2], "saffron", 1);
		drape(yard, on, [2.1, 1.35, -0.05], [1.1, 1.2], "myrtle", 1);
		for (const x of [-9.4, -5]) lampOn(yard, f, [x, 2.8, 9.4], 0.7);
		gifts(yard, f, [-7.2, 11]);
		vessels(yard, f, [-4.6, 11.4], { size: 1.15, many: 5 });
		kept(it, {
			floor: [
				[-3, 3],
				[8.8, 15],
			],
			poles: [
				[3.4, 5.6],
				[-3.4, 5.6],
			],
			cloth: "madder",
			other: "saffron",
		});
		for (const [z, long] of [
			[-0.6, 4.6],
			[0.9, 5.6],
			[2.4, 5.6],
		] as const)
			bench(yard, f, [7.4, z], long);
		for (const [x, z, h] of [
			[-3.4, 6.6, 1.15],
			[-11, 5.6, 0.95],
			[-10.2, 5.4, 0.8],
		] as const) {
			jar(yard, f, [x, 0, z], h);
			stands(yard, f, [x, z], [0.32, 0.32]);
		}
		plants(yard, "olive", f, [-8.6, -5], 5);
		bed(
			yard,
			f,
			[6.8, 12.6],
			[3, 1.4],
			[
				["violet", 4],
				["shrub", 2],
				["silver", 1],
			],
		);
	},
	ares(it) {
		const { yard, f } = it;
		const { out, detail } = yard;
		house(yard, it.plan, "ares", it.seed, it.ruin);
		const sand = ashlar([0.585, 0.52, 0.44], 33);
		enclosed(it, 3, 4, sand);
		// Two heavy walls before it, hung with shields on both sides.
		for (const s of [1, -1]) {
			const own = within(f, [s * 7.4, 0, 14.4]);
			block(yard, own, [-3.6, 0, -0.45], [3.6, 3.6, 0.45], sand);
			board(
				out,
				own,
				[-3.75, 3.6, -0.6],
				[3.75, 3.85, 0.6],
				smoothStone([0.6, 0.54, 0.465]),
			);
			for (const turn of [0, Math.PI])
				for (let k = 0; k < 3; k++) {
					const at = within(own, [0, 0, 0], turn);
					shield(
						yard,
						within(at, [(k - 1) * 2.25, 2, 0.5]),
						0.86,
						metal(k === 1 ? bronze : verdigris),
						gilt(yard, 0.3),
					);
					// Two spears crossed behind it.
					if (detail)
						for (const t of [1, -1])
							bar(
								out,
								at,
								[(k - 1) * 2.25 - t * 0.95, 0.5, 0.49],
								[(k - 1) * 2.25 + t * 0.95, 3.4, 0.49],
								0.05,
								0.04,
								timber,
								[0, 0, 1],
							);
				}
		}
		for (const s of [1, -1])
			for (const z of [-10, -6.6, -3.2]) {
				if (s > 0 && z > -5) continue;
				shield(
					yard,
					within(f, [s * 11.35, 1.75, z], (-s * Math.PI) / 2),
					0.78,
					metal(bronze),
					gilt(yard, 0.3),
				);
			}
		// (He looks at who comes in from either side, his back to the rock's edge.)
		god(yard, "ares", f, [0, 13.4], 1.55, Math.PI);
		for (const s of [1, -1]) tripod(yard, f, [s * 2.7, 14.4], 1.9);
		kept(it, {
			poles: [
				[-10.6, 11.4],
				[10.6, 11.4],
				[-3.2, 10.6],
				[3.2, 10.6],
			],
			cloth: "madder",
			other: "madder",
		});
	},
	athena(it) {
		const { yard, f } = it;
		house(yard, it.plan, "athena", it.seed, it.ruin);
		enclosed(it, 1.5, -3);
		// Her olive tree, in a ring of stone; and a porch where looms stand.
		thrown(
			yard,
			f,
			[-7, 0, 6.4],
			[
				[1.7, 0],
				[1.7, 0.36],
				[1.76, 0.36],
				[1.76, 0.46],
				[1.4, 0.46],
				[1.4, 0.3],
				[0.01, 0.32],
			],
			smoothStone(pale),
			28,
		);
		stands(yard, f, [-7, 6.4], [1.5, 1.5]);
		plants(yard, "olive", f, [-7, 6.4], 7);
		plants(yard, "olive", f, [-8, -4], 5.2);
		const on = gallery(
			yard,
			within(f, [6.6, 0, 3.4], -Math.PI / 2),
			11,
			3.3,
			3.3,
			"ionic",
			smoothStone(marble),
		);
		for (const x of [-3.7, 0, 3.7]) loom(yard, on, [x, -2.3]);
		for (const x of [-1.9, 1.9]) {
			jar(yard, on, [x, 0, -2.8], 0.5, [0.5, 0.42, 0.35]);
			bench(yard, on, [x, -0.9], 1);
		}
		god(yard, "athena", f, [3.9, 8.8], 1.35, -0.7);
		furniture(yard, on, [-5, -2.7], "shelf");
		for (const x of [-3.7, 0, 3.7]) lampOn(yard, on, [x, 3.3, -1.2], 1);
		garland(yard, on, [-2.6, 2.9, 0.3], [-0.2, 2.9, 0.3], 0.3);
		garland(yard, on, [0.2, 2.9, 0.3], [2.6, 2.9, 0.3], 0.3);
		gifts(yard, f, [-3.6, 8.6], 1.5);
		kept(it, {
			floor: [
				[-2.6, 2.6],
				[7.4, 12.6],
			],
			poles: [
				[3.2, 6.6],
				[-3.2, 6.6],
			],
			cloth: "indigo",
		});
		const post = plinth(yard, f, [-3.4, 10.9], [0.4, 0.4], 1.5);
		owl(yard, post, 0.72);
		bed(
			yard,
			f,
			[-7.8, 11],
			[2.2, 1],
			[
				["silver", 4],
				["violet", 1],
			],
		);
	},
	hermes(it) {
		const { yard, f } = it;
		house(yard, it.plan, "hermes", it.seed, it.ruin);
		for (const s of [1, -1]) {
			herm(yard, f, [s * 2.7, 8.4], 1.8);
			herm(yard, f, [s * 2.7, 4.8], 1.8);
		}
		// A roof to rest under, water to drink, and a stone that tells how far it is to each house.
		const on = gallery(
			yard,
			within(f, [-4.9, 0, 2], Math.PI / 2),
			7.4,
			2.5,
			2.9,
			"ionic",
			smoothStone(pale),
		);
		bench(yard, on, [-1.6, -1.8], 2.6);
		bench(yard, on, [1.8, -1.8], 2.6);
		roundBasin(yard, f, [6.2, 6.4], 0.95, 0.24, 0.72);
		drape(yard, on, [-2.4, 2.6, -2.32], [1.5, 1.7], "madder", 2);
		drape(yard, on, [2.4, 2.6, -2.32], [1.5, 1.7], "indigo", 3);
		lampOn(yard, on, [0, 2.9, -1.1], 0.9);
		vessels(yard, on, [0, -1.9], { size: 0.85 });
		gifts(yard, f, [4, 8.4], 1.4);
		kept(it, {
			floor: [
				[-2.2, 2.2],
				[4.2, 9],
			],
		});
		const stone = plinth(yard, f, [5.6, 1.6], [0.36, 0.3], 2.3, -0.5);
		thrown(
			yard,
			stone,
			[0, 0, 0],
			[
				[0.3, 0],
				[0.24, 0.1],
				[0.05, 0.3],
				[0.01, 0.42],
			],
			gilt(yard, 0.2),
			14,
		);
		for (const [y, turn] of [
			[-0.35, 0.3],
			[-0.72, -0.5],
			[-1.08, 0.9],
		] as const) {
			const own = within(stone, [0, y, 0], turn);
			plate(
				yard,
				within(own, [0, 0, 0.36]),
				[
					[-0.52, -0.1],
					[0.42, -0.1],
					[0.62, 0.02],
					[0.42, 0.14],
					[-0.52, 0.14],
				],
				0.07,
				metal(bronze),
			);
		}
		plants(yard, "cypress", f, [6.8, -3.4], 8.6);
		plants(yard, "cypress", f, [-6.9, -4.6], 7.4);
		bed(
			yard,
			f,
			[6.4, -1.4],
			[1.2, 1.6],
			[
				["silver", 2],
				["yellow", 1],
			],
		);
	},
} satisfies Partial<Record<HouseName, (it: Court) => void>>;
/** Her bird, as wide awake as she. */
function owl(yard: Yard, f: Frame, high: number) {
	const of = metal(bronze);
	thrown(
		yard,
		f,
		[0, 0, 0],
		[
			[0.2 * high, 0],
			[0.3 * high, 0.16 * high],
			[0.31 * high, 0.42 * high],
			[0.22 * high, 0.62 * high],
			[0.26 * high, 0.76 * high],
			[0.25 * high, 0.9 * high],
			[0.02, high],
		],
		of,
		16,
	);
	for (const s of [1, -1]) {
		shield(
			yard,
			within(f, [s * 0.11 * high, 0.79 * high, 0.22 * high], s * 0.3),
			0.1 * high,
			of,
			gilt(yard, 0, metal(gold)),
		);
		bar(
			yard.out,
			f,
			[s * 0.15 * high, 0.92 * high, 0.1 * high],
			[s * 0.21 * high, 1.06 * high, 0.1 * high],
			0.07 * high,
			0.05 * high,
			of,
		);
	}
}
