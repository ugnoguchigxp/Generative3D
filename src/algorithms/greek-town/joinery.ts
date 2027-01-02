import { hipBath } from "./baths";
import { trades, type Trade } from "./south";
import { wares } from "./wares";
import { basin } from "./basin";
import {
	built,
	bar,
	frame,
	turned,
	within,
	type Built,
	type Frame,
	type Of,
} from "../house/pieces";
import { blue, brass, cream, dark, red, stone, surface, wood } from "./build";
import { face } from "./ornament";
import { household, type Household } from "./domestic";

const bronze = surface("iron", [0.39, 0.29, 0.17]);
const umber = surface("timber", [0.37, 0.218, 0.124]);
function doorway(shape: Built, f: Frame, open: boolean, paint: Of) {
	const { block, disc } = face(shape, f);
	for (const s of [-1, 1]) {
		const mid = s * 0.98;
		block(stone, mid - 0.136, 0, 0, 0.272, 0.37, 0.186);
		block(cream, mid - 0.156, 0.37, 0.006, 0.312, 0.083, 0.217);
		block(umber, mid - 0.107, 0.453, 0.001, 0.214, 1.826, 0.135);
		block(paint, mid - 0.058, 0.46, 0.137, 0.116, 1.77, 0.018);
		block(stone, mid - 0.153, 2.14, 0, 0.306, 0.141, 0.224);
		block(wood, mid - 0.178, 2.2, 0.052, 0.356, 0.113, 0.337);
		disc(brass, mid, 2.248, 0.391, 0.038, 0.014);
		if (open) {
			for (const y of [0.25, 1.82])
				block(bronze, s * 0.87 - 0.066, y, -0.26, 0.132, 0.09, 0.23);
			continue;
		}
		const x = s * 0.421;
		for (const y of [0.145, 1.08, 2.107]) {
			block(umber, x - 0.41, y, -0.061, 0.82, 0.114, 0.058);
			for (const dx of [-0.301, 0.301])
				disc(brass, x + dx, y + 0.057, 0.002, 0.023, 0.018);
		}
		block(wood, x - 0.401, 0.214, -0.064, 0.064, 1.92, 0.067);
		block(wood, x + 0.335, 0.214, -0.064, 0.066, 1.92, 0.067);
		disc(bronze, s * 0.156, 1.17, 0.004, 0.099, 0.05);
		disc(brass, s * 0.156, 1.17, 0.057, 0.038, 0.041);
		const at = within(f, [s * 0.156, 1.075, 0.086]);
		turned(
			shape,
			{ ...at, y: at.z, z: [0, -1, 0] },
			[0, 0, 0],
			[
				[0.075, -0.013],
				[0.092, 0],
				[0.075, 0.014],
				[0.059, 0],
				[0.075, -0.013],
			],
			brass,
			14,
		);
	}
	block(paint, -1.166, 2.321, 0.156, 2.332, 0.106, 0.027);
	block(cream, -1.235, 2.474, 0.21, 2.47, 0.085, 0.057);
	for (let i = -5; i <= 5; i++)
		block(stone, i * 0.201 - 0.037, 2.423, 0.149, 0.074, 0.058, 0.082);
}
function shutter(shape: Built, f: Frame, angle: number, trim: Of) {
	const { block } = face(shape, f);
	block(dark, -0.61, 0, 0, 1.22, 0.61, 0.034);
	for (let j = -2; j <= 2; j++)
		block(wood, j * 0.211 - 0.022, 0.02, 0.039, 0.044, 0.57, 0.068);
	block(wood, -0.65, 0.61, 0, 1.3, 0.105, 0.17);
	block(stone, -0.694, -0.099, 0, 1.388, 0.099, 0.193);
	for (const s of [-1, 1]) {
		block(umber, s * 0.593 - 0.049, 0, 0.035, 0.098, 0.613, 0.077);
		const panel = face(shape, within(f, [s * 0.62, 0, 0.113], -s * angle));
		const x = s < 0 ? -0.525 : 0;
		panel.block(trim, x, 0, 0, 0.525, 0.59, 0.052);
		for (const y of [0.071, 0.445])
			panel.block(wood, x - 0.019, y, 0.054, 0.563, 0.069, 0.038);
		for (const dx of [0.044, 0.176, 0.308, 0.44])
			panel.block(umber, x + dx, 0, 0.053, 0.009, 0.59, 0.005);
	}
}

/** Painted dado, a woven hanging on a dowel and a shutter facing the court. */
export function courtyard(
	shape: Built,
	x: number,
	z: number,
	w: number,
	paint: Of,
) {
	const f = frame([x, 0, z]);
	const { block, disc, palm } = face(shape, f);
	const end = w * 0.58 - 1.13;
	block(paint, 0.01, 0.54, 0.006, end, 0.418, 0.024);
	for (const y of [0.6, 0.85]) block(cream, 0.01, y, 0.031, end, 0.024, 0.008);
	for (let j = 0; j < Math.floor(end / 0.25); j++) {
		const a = 0.13 + j * 0.25;
		bar(
			shape,
			f,
			[a - 0.1, 0.663, 0.038],
			[a, 0.818, 0.038],
			0.012,
			0.036,
			cream,
		);
		bar(
			shape,
			f,
			[a, 0.818, 0.038],
			[a + 0.1, 0.663, 0.038],
			0.012,
			0.036,
			cream,
		);
	}
	shutter(shape, within(f, [1.56, 1.574, 0]), 0.4, paint);
	for (const s of [-1, 1]) {
		block(wood, 1.56 + s * 0.5 - 0.054, 1.32, 0.004, 0.108, 0.174, 0.134);
	}
	const cx = w - 1.139;
	const madder = surface("cloth", [0.602, 0.25, 0.171]);
	block(wood, cx - 0.761, 2.293, 0.035, 1.522, 0.068, 0.074);
	for (const s of [-1, 1]) {
		block(wood, cx + s * 0.628 - 0.035, 2.26, 0, 0.07, 0.135, 0.13);
		disc(brass, cx + s * 0.628, 2.32, 0.139, 0.041, 0.02);
	}
	block(madder, cx - 0.534, 0.829, 0.061, 1.068, 1.48, 0.033);
	for (const d of [-0.476, 0.451])
		block(cream, cx + d, 0.855, 0.095, 0.025, 1.437, 0.009);
	for (const y of [0.91, 1.017, 2.096, 2.205])
		block(cream, cx - 0.49, y, 0.097, 0.98, 0.034, 0.01);
	for (let j = 0; j < 19; j++)
		block(
			j % 2 ? madder : cream,
			cx - 0.504 + 0.055 * j,
			0.745,
			0.066,
			0.023,
			0.102,
			0.022,
		);
	palm(cx, 1.303, 0.11, 0.534, cream, brass);
	disc(brass, cx, 1.249, 0.116, 0.083, 0.02);
}

export function panelledDoor(shape: Built, x: number, z: number) {
	const { block, disc } = face(shape, frame([x, 0, z]));
	for (const s of [-1, 1]) {
		block(stone, s * 0.754 - 0.067, 0.45, 0.01, 0.134, 2.338, 0.17);
		block(wood, s * 0.301 - 0.276, 0.511, 0.148, 0.552, 2.064, 0.034);
		for (const y of [0.619, 1.569]) {
			block(umber, s * 0.301 - 0.211, y, 0.184, 0.422, 0.819, 0.04);
			disc(brass, s * 0.301, y + 0.414, 0.231, 0.064, 0.024);
		}
	}
	block(stone, -0.921, 2.736, 0.03, 1.842, 0.206, 0.26);
	block(blue, -0.943, 2.929, 0.016, 1.886, 0.064, 0.31);
	for (let k = -3; k <= 3; k++)
		disc(brass, k * 0.235, 2.837, 0.292, 0.056, 0.024);
}

/** Fixed-size joinery can be reused across all lots, including after a change of seed. */
export type Detail = {
	piece:
		| "door"
		| "gate"
		| "shutter"
		| "post"
		| "basin"
		| "hipBath"
		| Household
		| Trade;
	colour: "blue" | "red" | "wood";
	x: number;
	y: number;
	z: number;
	turn: number;
};
function isTrade(piece: Detail["piece"]): piece is Trade {
	return trades.some((kind) => piece === kind);
}
export function carved({ piece, colour }: Detail) {
	const shape = built(),
		f = frame([0, 0, 0]);
	const trim = { blue, red, wood }[colour];
	if (piece === "shutter")
		shutter(shape, f, colour === "wood" ? 0.56 : 0.87, trim);
	else if (piece === "post") {
		turned(
			shape,
			f,
			[0, 0.237, 0],
			[
				[0.115, 0],
				[0.099, 2.49],
				[0.147, 2.53],
				[0.147, 2.58],
			],
			wood,
			12,
		);
		for (const h of [0.27, 2.63])
			turned(
				shape,
				f,
				[0, h, 0],
				[
					[0.125, 0],
					[0.137, 0.018],
					[0.124, 0.058],
					[0.122, 0.106],
				],
				trim,
				12,
			);
	} else if (piece === "gate" || piece === "door")
		doorway(shape, f, piece === "gate", trim);
	else if (piece === "basin") basin(shape, f);
	else if (piece === "hipBath") hipBath(shape, f);
	else if (isTrade(piece)) wares(shape, f, piece);
	else household(shape, f, piece, trim);
	return shape;
}
