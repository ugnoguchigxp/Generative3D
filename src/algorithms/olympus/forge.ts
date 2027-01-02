/** The house of Hephaestus. */
import { type Frame, type P, bar, board, within } from "../house/pieces";
import { block, embers, plate, thrown, tripod } from "./furnish";
import { shield } from "./signs";
import { type Court, enclosed } from "./grounds";
import { hall } from "./hall";
import {
	type Yard,
	ashlar,
	bronze,
	burns,
	gilt,
	gold,
	metal,
	plants,
	stands,
	timber,
	verdigris,
} from "./yard";

/** The hall of Hephaestus is of bronze, set with stars; within, his forge burns by day too. */
export function forge(yard: Yard, f: Frame, it: Court) {
	const { out, chance, detail } = yard;
	const plated = metal([0.45, 0.375, 0.28], 60);
	const made = hall(yard, f, {
		nx: 6,
		nz: 9,
		order: "doric",
		high: 5.6,
		apart: 2.45,
		steps: 5,
		of: plated,
		wall: metal([0.36, 0.33, 0.29], 90),
		in: [2.3, 3, 2.4],
		porch: 0.7,
		door: [3.2, 4.4],
		sky: [1.5, -4.4, -1.4],
		pitch: 0.26,
	});
	const { on, inside } = made;
	const stars = gilt(yard, 0, metal(gold));
	const star = (at: Frame, r: number) => {
		const outline = Array.from({ length: 10 }, (_, k): P => {
			const a = (k / 10) * Math.PI * 2;
			const own = k % 2 ? r * 0.42 : r;
			return [Math.sin(a) * own, Math.cos(a) * own];
		});
		plate(yard, at, outline.reverse(), 0.02, stars);
	};
	// (They lie on the walls to either side of the door, and along the hall's flanks.)
	const outer = inside.half + 0.5;
	const many = detail ? 34 : 12;
	for (let k = 0; k < many; k++) {
		const [a, b, c] = [chance(), chance(), chance()];
		const s = k % 2 ? 1 : -1;
		const y = 1.2 + 3.9 * b;
		if (k % 3 === 0)
			star(
				within(on, [s * (2.1 + (inside.half - 2.4) * a), y, inside.to + 0.53]),
				0.1 + 0.09 * c,
			);
		else
			star(
				within(
					on,
					[s * (outer + 0.012), y, inside.from + (inside.to - inside.from) * a],
					(s * Math.PI) / 2,
				),
				0.1 + 0.09 * c,
			);
	}
	// The forge under the opening in the roof, with its hood; the bellows that blow by themselves; and the anvil.
	const stone = ashlar([0.38, 0.355, 0.33], 5);
	const z = -2.9;
	block(yard, on, [-1.5, 0, z - 1.3], [1.5, 0.95, z + 1.3], stone);
	board(out, on, [-1.2, 0.95, z - 1], [1.2, 1.06, z + 1], embers, { but: "d" });
	for (const [x0, x1, z0, z1] of [
		[-1.5, 1.5, z - 1.3, z - 1],
		[-1.5, -1.2, z - 1, z + 1.3],
		[1.2, 1.5, z - 1, z + 1.3],
	] as const)
		board(out, on, [x0, 0.95, z0], [x1, 1.24, z1], stone, { but: "d" });
	burns(yard, on, [0, 1.02, z], 1.3, 13, true);
	for (const s of [1, -1]) {
		const own = within(on, [s * 2.7, 0, z], (-s * Math.PI) / 2);
		block(yard, own, [-0.34, 0, -0.62], [0.34, 0.5, 0.5], timber);
		thrown(
			yard,
			own,
			[0, 0.5, -0.1],
			[
				[0.46, 0],
				[0.36, 0.08],
				[0.46, 0.16],
				[0.36, 0.24],
				[0.44, 0.32],
				[0.02, 0.36],
			],
			{ stuff: "clay", tint: [0.35, 0.265, 0.205] },
			14,
		);
		bar(out, own, [0, 0.7, 0.3], [0, 0.98, 1.2], 0.12, 0.12, metal(bronze));
	}
	const anvil = within(on, [0, 0, 0.4]);
	thrown(
		yard,
		anvil,
		[0, 0, 0],
		[
			[0.42, 0],
			[0.38, 0.55],
			[0.01, 0.55],
		],
		{ stuff: "old-wood", tint: [0.35, 0.29, 0.24] },
		14,
	);
	board(
		out,
		anvil,
		[-0.36, 0.55, -0.15],
		[0.3, 0.8, 0.15],
		metal([0.3, 0.3, 0.31]),
	);
	bar(
		out,
		anvil,
		[0.28, 0.72, 0],
		[0.66, 0.76, 0],
		0.2,
		0.12,
		metal([0.3, 0.3, 0.31]),
	);
	bar(out, anvil, [-0.2, 0.84, 0.1], [0.25, 0.86, -0.12], 0.05, 0.05, timber);
	board(
		out,
		anvil,
		[-0.34, 0.8, 0.02],
		[-0.12, 0.92, 0.16],
		metal([0.26, 0.26, 0.27]),
	);
	stands(yard, anvil, [0.1, 0], [0.6, 0.42]);
	// Along the walls: a bench with what he is at work on, and shields that hang there finished.
	for (const s of [1, -1]) {
		const own = within(
			on,
			[s * (inside.half - 0.55), 0, 1.2],
			(-s * Math.PI) / 2,
		);
		block(yard, own, [-2.2, 0.78, -0.42], [2.2, 0.88, 0.42], timber);
		for (const x of [-2, 2])
			board(out, own, [x - 0.08, 0, -0.34], [x + 0.08, 0.78, 0.34], timber, {
				but: "td",
			});
		for (let k = 0; k < 5; k++) {
			const x = -1.7 + k * 0.85;
			if (k % 2)
				thrown(
					yard,
					own,
					[x, 0.88, 0],
					[
						[0.1, 0],
						[0.2, 0.08],
						[0.22, 0.2],
						[0.18, 0.2],
					],
					metal(k === 1 ? bronze : gold),
					14,
				);
			else
				bar(
					out,
					own,
					[x - 0.2, 0.92, -0.1 + 0.05 * k],
					[x + 0.24, 0.92, 0.12],
					0.06,
					0.05,
					metal([0.3, 0.3, 0.31]),
				);
			if (detail)
				bar(
					out,
					own,
					[x, 1.5, -0.5],
					[x, 2.2 + 0.1 * (k % 2), -0.5],
					0.05,
					0.04,
					k % 2 ? timber : metal([0.3, 0.3, 0.31]),
				);
		}
		shield(yard, within(own, [-3.4, 2.1, -0.48]), 0.7, metal(bronze), stars);
	}
	// His tripods go on wheels of gold, by themselves, to where the gods meet and home again.
	for (const [x, z_, fire] of [
		[-6.4, 12.9, true],
		[5.8, 13.2, true],
		[7.8, 14.4, false],
		[9.9, 13, false],
		[2.6, 14.8, false],
	] as const)
		tripod(yard, f, [x, z_], 1.35, { wheels: true, fire });
	enclosed(it, 1.7, -3.5, ashlar([0.42, 0.4, 0.375], 12));
	// Bars of metal in stacks, and coal.
	const stack = within(f, [10.6, 0, 3]);
	for (let k = 0; k < 14; k++)
		board(
			out,
			stack,
			[-0.8 + (k % 5) * 0.34, Math.floor(k / 5) * 0.16, -0.5],
			[-0.5 + (k % 5) * 0.34, Math.floor(k / 5) * 0.16 + 0.13, 0.5],
			metal(k % 3 ? bronze : verdigris),
			{ but: "d" },
		);
	stands(yard, stack, [0, 0], [0.9, 0.5]);
	thrown(
		yard,
		f,
		[10.4, 0, 6.2],
		[
			[1.3, 0],
			[0.9, 0.36],
			[0.4, 0.66],
			[0.02, 0.74],
		],
		{ stuff: "earth", tint: [0.15, 0.145, 0.145] },
		11,
	);
	stands(yard, f, [10.4, 6.2], [0.9, 0.9]);
	plants(yard, "olive", f, [-10.6, 11.6], 4.6);
}
