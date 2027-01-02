import { ascent } from "./procession";
import { frame, joined, point, within, board, bar } from "../house/pieces";
import {
	base,
	blue,
	brass,
	clay,
	cream,
	dark,
	red,
	stone,
	wood,
	workshop,
	type Yard,
} from "./build";
import { columnHeight, fitting } from "./plan";
import { face, frieze, gable } from "./ornament";

/** Six by thirteen columns. The steps, the cella and both pitches of the roof share the same axes. */
export function sanctuary(yard: Yard) {
	const { centre, pitch, half, length, floor, steps } = ascent;
	const { shape } = yard;
	const k = 2.48,
		top = floor + k * columnHeight;
	for (let j = 0; j < steps; j++) {
		const lip = ascent.lip + (steps - j - 1) * ascent.depth;
		board(
			shape,
			centre,
			[-half - lip, (j * floor) / steps, -length - lip],
			[half + lip, ((j + 1) * floor) / steps, length + lip],
			j ? stone : base,
		);
	}
	for (let i = 0; i <= 5; i++)
		for (let j = 0; j <= 12; j++) {
			if (i && i !== 5 && j && j !== 12) continue;
			const [x, y, z] = point(centre, [
				i * pitch - half,
				floor,
				j * pitch - length,
			]);
			yard.props.push({ ...fitting("doric", x, y, z), scale: k });
		}
	board(shape, centre, [-5.66, floor, -15.5], [5.66, top + 0.5, 15.5], cream);
	board(
		shape,
		centre,
		[-5.74, floor, -15.6],
		[5.74, floor + 0.94, 15.6],
		stone,
	);
	board(
		shape,
		centre,
		[-5.77, floor + 0.94, -15.62],
		[5.77, floor + 1.12, 15.62],
		red,
	);
	board(
		shape,
		centre,
		[-8.19, top + 0.13, -19.5],
		[8.19, top + 0.35, 19.5],
		wood,
	);
	for (let j = -12; j <= 12; j++)
		board(
			shape,
			centre,
			[-8.1, top, (j * pitch) / 2 - 0.11],
			[8.1, top + 0.15, (j * pitch) / 2 + 0.11],
			dark,
		);
	for (let i = -5; i <= 5; i++)
		board(
			shape,
			centre,
			[(i * pitch) / 2 - 0.09, top, -length],
			[(i * pitch) / 2 + 0.09, top + 0.14, length],
			blue,
		);
	const band = 1.54,
		eaves = top + 1.406 * band;
	for (const sign of [-1, 1]) {
		const end = within(
			centre,
			[0, 0, sign * (length + 0.645)],
			sign === 1 ? 0 : Math.PI,
		);
		const side = within(
			centre,
			[sign * (half + 0.645), 0, 0],
			(sign * Math.PI) / 2,
		);
		frieze(shape, end, 5, pitch, top, band);
		frieze(shape, side, 12, pitch, top, band);
		gable(shape, within(end, [0, eaves, -0.12]), 18.5, 3.19);
		const { block, disc } = face(
			shape,
			within(end, [0, floor, -(length + 0.645 - 15.63)]),
		);
		block(dark, -1.86, 0, 0, 3.72, 5.95, 0.14);
		for (const s of [-1, 1]) {
			block(red, s * 2 - 0.16, 0, 0, 0.32, 6.1, 0.36);
			for (let j = 0; j < steps; j++) {
				block(wood, s * 0.89 - 0.76, 0.24 + j * 1.37, 0.15, 1.52, 1.22, 0.09);
				disc(brass, s * 0.89, 0.85 + j * 1.37, 0.25, 0.164, 0.09);
			}
		}
		block(stone, -2.46, 5.96, 0, 4.92, 0.38, 0.52);
	}
	const roof = workshop();
	const at = within(centre, [0, 0, 0], Math.PI / 2);
	for (const sign of [-1, 1]) {
		const y = eaves + 0.11;
		roof.slope(
			clay,
			-20.47,
			sign < 0 ? -9.38 : 0,
			40.94,
			9.38,
			sign < 0 ? y : y + 3.23,
			sign < 0 ? y + 3.23 : y,
			false, // The sanctuary has larger, square-section cover tiles.
		);
		for (let i = 0; i < 91; i++) {
			const u = -20.28 + i * 0.45;
			bar(
				roof.shape,
				frame([0, 0, 0]),
				[u, y + 3.23, 0],
				[u, y, sign * 9.38],
				0.123,
				0.132,
				red,
			);
		}
	}
	roof.box(cream, -20.55, eaves + 3.28, -0.18, 41.1, 0.23, 0.36);
	joined(shape, at, roof.shape);
}
