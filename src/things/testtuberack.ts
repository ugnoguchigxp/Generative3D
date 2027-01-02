import {
	bent,
	block,
	cornered,
	meshOf,
	oval,
	post,
	raised,
	solid,
	spun,
	type Flat,
	type Row,
} from "../algorithms/solid";
import { tubeValues } from "./kit/test-tube";
import { alike, type Spot, thing } from "./kit/thing";

export const testtuberack = thing({
	means:
		"A laboratory test tube rack with through holes, dished rubber seats for round bottoms and a handle at each end",
	values: {
		columns: {
			means: "number of tubes from left to right",
			usual: 6,
			least: 1,
			most: 10,
			whole: true,
		},
		rows: {
			means: "number of rows from front to back",
			usual: 1,
			least: 1,
			most: 3,
			whole: true,
		},
		diameter: tubeValues.diameter,
		tubeHeight: tubeValues.high,
		gap: {
			means: "space between neighbouring tube walls",
			usual: 0.012,
			least: 0.009,
			most: 0.025,
		},
		clearance: {
			means: "space around each tube in the upper board",
			usual: 0.001,
			least: 0.0006,
			most: 0.002,
		},
		stuff: {
			means: "material of the frame",
			usual: "beech",
			of: ["beech", "walnut", "alu", "blue-plastic"],
		},
	},
	make({ columns, rows, diameter, tubeHeight, gap, clearance, stuff }) {
		const board = solid(),
			ends = solid(),
			feet = solid(),
			caps = solid(),
			pads = solid();
		const r = diameter / 2,
			pitch = diameter + gap;
		const span = (columns - 1) * pitch + diameter + 0.021;
		const depth = Math.max(
			0.042,
			(rows - 1) * pitch + diameter + 0.018,
			0.3 * tubeHeight,
		);
		const thick = 0.005 + 0.09 * diameter;
		const base = 0.002 + thick,
			seat = base + 0.0012,
			top = seat + tubeHeight * 0.59;
		const wood = stuff === "beech" || stuff === "walnut";
		const spots: Record<string, Spot> = {};
		const holes: Flat[][] = [];
		const opening = diameter + 2 * clearance;
		const circle = oval(opening, opening, 40)(0);
		const dish: Row[] = [
			[r, base, 1, 0],
			[r, seat + 0.23 * r, 1, 0],
			[r * 0.95, seat + 0.28 * r, 0, 1],
		];
		// The bowl rises more gently than the bottom of the glass: it touches at its centre.
		for (let i = 3; i >= 0; i--) {
			const f = i * 0.28;
			dish.push([r * f, seat + 0.32 * r * f * f, -0.64 * f, 1]);
		}
		for (let j = 0; j < rows; j++)
			for (let i = 0; i < columns; i++) {
				const x = (i - (columns - 1) / 2) * pitch,
					z = ((rows - 1) / 2 - j) * pitch;
				spots["slot" + (j * columns + i + 1)] = {
					at: [x, seat, z],
					wide: diameter,
					deep: diameter,
				};
				holes.push(circle.map(({ at: [a, b] }) => [x + a, -z + b]));
				const start = pads.position.length / 3;
				spun(pads, dish, 24);
				bent(pads, ([a, b, c]) => [a + x, b, c + z], start);
			}
		raised(
			board,
			[cornered(span, depth - 0.004, 0.003)(0).map((p) => p.at), ...holes],
			[top - thick, top],
			{ bevel: 0.00065 },
		);
		bent(board, ([x, y, z]) => [x, z, -y]);
		block(
			board,
			[-span / 2, 0.002, -depth / 2],
			[span / 2, base, depth / 2],
			0.001,
		);
		const handle = top + 0.012;
		const end = solid();
		raised(
			end,
			[
				cornered(
					depth,
					handle + 0.004,
					0.004,
				)(0).map(({ at: [z, y] }) => [z, y + handle / 2 + 0.004]),
				cornered(
					depth - 0.016,
					0.009,
					0.004,
				)(0).map(({ at: [z, y] }) => [z, y + handle - 0.004]),
			],
			[0, thick],
			{ bevel: 0.0008 },
		);
		for (const sign of [-1, 1]) {
			const side = (sign * span) / 2;
			const first = ends.position.length / 3;
			ends.position.push(...end.position);
			ends.normal.push(...end.normal);
			ends.index.push(...end.index.map((i) => first + i));
			bent(ends, ([z, y, x]) => [side + sign * x, y, -sign * z], first);
			for (const z of [-1, 1].map((d) => d * (depth / 2 - 0.008))) {
				const x = side + sign * thick;
				block(
					feet,
					[side - 0.004, 0, z - 0.004],
					[side + 0.004, 0.002, z + 0.004],
					0.0005,
				);
				for (const y of [base - thick / 2, top - thick / 2]) {
					post(caps, [x, y, z], [x + sign * 0.0011, y, z], [0.004, 0.004], {
						sides: 12,
						bevel: 0.00035,
					});
				}
			}
		}
		return {
			parts: [
				{ name: "boards", stuff, shape: meshOf(board) },
				{
					name: "handles",
					stuff: wood ? (stuff === "beech" ? "beech-up" : "walnut-up") : stuff,
					shape: meshOf(ends),
				},
				{ name: "seats", stuff: "key-rubber", shape: meshOf(pads) },
				{ name: "feet", stuff: "key-rubber", shape: meshOf(feet) },
				{
					name: "fasteners",
					stuff: wood ? "brass" : "steel",
					shape: meshOf(caps),
				},
			],
			spots,
			grips: {
				both: alike({
					palm: [span / 2 + thick, handle + 0.004, 0],
					into: [-1, 0, 0],
					about: thick,
				}),
			},
		};
	},
});
