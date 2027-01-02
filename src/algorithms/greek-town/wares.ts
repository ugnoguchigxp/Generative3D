import {
	bar,
	turned,
	within,
	type Frame,
	type Built,
	type Of,
} from "../house/pieces";
import { brass, stone, dark, surface, wood } from "./build";
import {
	coil,
	cord,
	dishes,
	fabric,
	flax,
	hanging,
	indigo,
	jar,
	lamp,
	line,
	madder,
	myrtle,
	ochre,
	saffron,
	slip,
	sling,
	tub,
} from "./craft";
import { roll } from "./market";
import { balance, fruit } from "./produce";
import { face } from "./ornament";
import type { Trade } from "./south";

const wine = surface("cloth", [0.47, 0.201, 0.174]);
const dye: Record<Trade, Of> = {
	potter: madder,
	dyer: indigo,
	baker: saffron,
	oil: myrtle,
	bronze: wine,
	wicker: saffron,
	orchard: myrtle,
};
const bronze = surface("iron", [0.54, 0.354, 0.18]);
const crust = surface("paint", [0.765, 0.475, 0.226]);

function loaf(shape: Built, f: Frame, r: number) {
	turned(
		shape,
		f,
		[0, 0, 0],
		[
			[0.73 * r, 0],
			[r, 0.194 * r],
			[0.96 * r, 0.45 * r],
			[0.79 * r, 0.641 * r],
			[0.48 * r, 0.74 * r],
			[0, 0.79 * r],
		],
		crust,
		12,
	);
	for (let i = 0; i < 3; i++) {
		const a = (i * Math.PI) / 3;
		const cut = within(f, [0, 0, 0], a);
		line(
			shape,
			cut,
			[
				[-0.785 * r, 0.64 * r, 0],
				[-0.48 * r, 0.743 * r, 0],
				[0, 0.79 * r, 0],
				[0.48 * r, 0.743 * r, 0],
				[0.785 * r, 0.64 * r, 0],
			],
			cord,
			0.013,
		);
	}
}

function basket(shape: Built, f: Frame, r: number) {
	const rim = surface("timber", [0.65, 0.451, 0.271]);
	turned(
		shape,
		f,
		[0, 0, 0],
		[
			[0.59 * r, 0],
			[0.947 * r, 0.531 * r],
			[r, 0.86 * r],
			[0.92 * r, 0.88 * r],
			[0.86 * r, 0.561 * r],
			[0.54 * r, 0.09 * r],
			[0, 0.087 * r],
		],
		cord,
		14,
	);
	for (const h of [0.23, 0.46, 0.73, 0.85]) {
		const rad = (0.725 + 0.36 * h) * r;
		turned(
			shape,
			f,
			[0, r * h, 0],
			[
				[rad, 0],
				[rad + 0.008, 0.012],
				[rad, 0.024],
			],
			rim,
			14,
		);
	}
	for (let j = 0; j < 14; j++) {
		const post = within(f, [0, 0, 0], (j * Math.PI) / 7);
		line(
			shape,
			post,
			[
				[0.605 * r, 0, 0],
				[0.958 * r, 0.53 * r, 0],
				[r, 0.858 * r, 0],
			],
			rim,
			0.009,
		);
	}
	line(
		shape,
		f,
		Array.from({ length: 13 }, (_, i) => [
			r * Math.cos((i * Math.PI) / 12),
			r * (0.78 + Math.sin((i * Math.PI) / 12)),
			0,
		]),
		rim,
		0.025,
	);
}
function shield(shape: Built, f: Frame, r: number) {
	const { disc, palm } = face(shape, f);
	disc(bronze, 0, 0, 0, r, 0.088);
	disc(brass, 0, 0, 0.052, 0.886 * r, 0.063);
	disc(slip, 0, 0, 0.08, 0.728 * r, 0.049);
	palm(0, -r * 0.28, 0.132, r * 0.89, brass, ochre);
	for (let j = 0; j < 12; j++) {
		const a = (j * Math.PI) / 6;
		disc(
			brass,
			r * 0.81 * Math.sin(a),
			r * 0.81 * Math.cos(a),
			0.099,
			0.014,
			0.017,
		);
	}
}
// Each suspended shop sign has two readable faces and a small relief of the goods.
function canopy(shape: Built, f: Frame, kind: Trade) {
	const shade = dye[kind];
	const { block } = face(shape, f);
	const alternating =
		kind === "potter" || kind === "baker" || kind === "wicker";
	const reach = alternating ? 1.57 : 1.265;
	for (const x of [-2.924, 2.924]) {
		bar(shape, f, [x, 2.961, 0.083], [x, 2.466, reach], 0.091, 0.086, wood);
		bar(
			shape,
			f,
			[x, 2.104, 0.07],
			[x, 2.522, reach - 0.151],
			0.062,
			0.064,
			wood,
		);
	}
	block(wood, -3.053, 2.44, reach - 0.053, 6.106, 0.076, 0.08);
	for (let i = 0; i < 9; i++) {
		const cloth = alternating && i % 2 === 1 ? flax : shade;
		const clothX = (u: number) => -3.137 + ((i + u) * 6.274) / 9;
		fabric(
			shape,
			f,
			cloth,
			0,
			(u, v) => [
				clothX(u),
				2.542 +
					0.51 * v -
					0.143 * Math.sin(Math.PI * v) +
					0.016 * Math.sin(u * Math.PI * 2),
				reach + 0.06 - v * (reach + 0.06),
			],
			5,
			6,
		);
		fabric(
			shape,
			f,
			cloth,
			2,
			(u, v) => [
				clothX(u),
				2.544 +
					0.016 * Math.sin(u * Math.PI * 2) -
					(1 - v) * (0.188 + 0.069 * Math.sin(u * Math.PI)),
				reach + 0.06 + (1 - v) * 0.043 * Math.cos(u * 12),
			],
			10,
			2,
		);
	}
	block(wood, 3.27, 3.136, 0.032, 0.119, 0.137, 1.829);
	bar(shape, f, [3.33, 2.616, 0.049], [3.33, 3.17, 0.834], 0.08, 0.08, wood);
	for (const z of [0.777, 1.56])
		bar(shape, f, [3.33, 2.842, z], [3.33, 3.16, z], 0.025, 0.025, brass);
	for (const dir of [-1, 1]) {
		const board = within(f, [3.33, 2.422, 1.169], (dir * Math.PI) / 2);
		const side = face(shape, board);
		side.block(dark, -0.483, -0.459, 0, 0.966, 0.918, 0.05);
		side.block(shade, -0.438, -0.412, 0.05, 0.876, 0.824, 0.012);
		for (const v of [-0.39, 0.37]) {
			side.block(flax, -0.405, v, 0.062, 0.81, 0.017, 0.005);
			side.block(flax, v, -0.389, 0.062, 0.017, 0.78, 0.005);
		}
		const at = within(board, [0, -0.295, 0.074]);
		switch (kind) {
			case "potter":
			case "oil":
				jar(shape, at, 0.591, kind === "oil" ? 2 : 1, kind === "potter");
				break;
			case "baker":
				loaf(
					shape,
					{
						...at,
						at: within(board, [0, 0, 0.068]).at,
						y: at.z,
						z: [0, -1, 0],
					},
					0.292,
				);
				break;
			case "bronze":
				shield(shape, within(board, [0, 0, 0.065]), 0.319);
				break;
			case "wicker":
				basket(shape, at, 0.29);
				break;
			case "orchard":
				for (let j = 0; j < 4; j++)
					for (let k = 0; k < 4 - j; k++)
						side.disc(
							wine,
							0.147 * (k - 1.5 + j * 0.5),
							0.146 - j * 0.121,
							0.066,
							0.079,
							0.072,
						);
				side.palm(0, 0.193, 0.068, 0.153, flax, myrtle);
				break;
			case "dyer":
				side.palm(0, -0.151, 0.066, 0.449, flax, saffron);
				break;
		}
	}
	hanging(
		shape,
		within(f, [2.947, 0.653, 0.354]),
		shade,
		0.647,
		1.836,
		kind === "dyer" ? 1 : 3,
	);
	block(wood, 2.578, 2.463, 0.312, 0.747, 0.069, 0.083);
	sling(shape, within(f, [-1.135, 1.815, 0.227], 0.61));
	block(wood, -1.176, 2.54, 0.033, 0.079, 0.503, 0.26);
}

export function wares(shape: Built, f: Frame, kind: Trade) {
	const at = (x: number, y: number, z: number, turn = 0) =>
		within(f, [x, y, z], turn);
	const { block } = face(shape, f);
	canopy(shape, f, kind);
	// Display side and work side of the shop share a clear aisle.
	const dyes = [madder, indigo, flax, myrtle, saffron];
	if (kind === "baker") {
		const oven = face(shape, at(-1.981, 0, -2.246));
		oven.block(ochre, -0.73, 0, 0, 1.46, 1.113, 0.452);
		oven.disc(ochre, 0, 1.115, 0.318, 0.711, 0.239);
		oven.disc(dark, 0, 1.115, 0.543, 0.426, 0.068);
		oven.disc(
			surface("lamp", [0.879, 0.36, 0.143]),
			0,
			1.076,
			0.606,
			0.183,
			0.015,
		);
		oven.block(dark, -0.227, 1.74, 0.011, 0.454, 1.298, 0.363);
		oven.block(stone, -0.738, 0.806, 0.46, 1.476, 0.12, 0.352);
	}
	if (kind === "dyer") {
		block(wood, -2.73, 2.513, -2.072, 5.46, 0.081, 0.093);
		for (let i = 0; i < 6; i++) {
			const bottom = 0.508 + 0.238 * (i % 3);
			hanging(
				shape,
				at(-2.233 + i * 0.898, bottom, -2.01),
				dyes[i % 5]!,
				0.89,
				2.566 - bottom,
				1 + (i % 3),
				0.049,
			);
		}
		for (let x of [-2.637, 2.637])
			block(dark, x - 0.052, 2.494, -2.804, 0.104, 0.097, 0.832);
	} else {
		for (const y of [0.868, 1.742])
			for (let j = 0; j < 9; j++) {
				const x = (j - 4) * 0.592;
				const place = at(x, y, -2.468, 0.364 * Math.sin(j * 3.7));
				switch (kind) {
					case "potter":
						if (j % 3 === 1) dishes(shape, place, j % 2 ? 7 : 5, 0.22);
						else jar(shape, place, 0.476 + 0.139 * (j % 3), 1 + (j % 3));
						break;
					case "oil":
						jar(
							shape,
							place,
							0.59 + 0.071 * (j % 3),
							j % 3 === 0 ? 0 : 2,
							j % 3 === 0,
						);
						break;
					case "baker":
						if (j > 2) loaf(shape, place, 0.238);
						break;
					case "wicker":
						basket(shape, place, 0.251);
						break;
					case "bronze":
						if (y > 1) shield(shape, at(x, y + 0.313, -2.541), 0.278);
						else dishes(shape, place, 4, 0.233, brass);
						break;
					case "orchard":
						if (j % 2 === 0) jar(shape, place, 0.615, 0, true);
						else basket(shape, place, 0.227);
						break;
				}
			}
	}
	if (kind === "orchard") {
		for (let i = 0; i < 3; i++)
			fruit(shape, at(-0.546 + i * 1.036, 0.877, -0.041), [0, 1, 3][i]!);
		balance(shape, at(2.09, 0.877, -0.042));
	} else if (kind === "dyer") {
		for (let j = 0; j < 3; j++)
			for (let k = 0; k < 7 - j; k++)
				roll(
					shape,
					at(-0.781 + 0.286 * k + 0.143 * j, 1.006 + j * 0.218, -0.44),
					dyes[(j + k * 3) % 5]!,
					0.788 + 0.04 * Math.cos(k * 3),
				);
		for (let j = 0; j < 2; j++) {
			hanging(
				shape,
				at(1.52 + j * 0.655, 0.248, 0.429),
				dyes[j]!,
				0.679,
				0.636,
				1 + j,
			);
			block(dyes[j]!, 1.206 + j * 0.655, 0.877, -0.37, 0.664, 0.032, 0.811);
		}
	} else {
		for (let j = 0; j < 7; j++) {
			const x = -0.787 + j * 0.516,
				spot = at(x, 0.877, -0.074, 0.236 * Math.cos(j));
			switch (kind) {
				case "baker":
					for (let k = 0; k < 2; k++)
						loaf(
							shape,
							at(x, 0.877, 0.195 - 0.431 * k),
							0.201 + 0.014 * Math.cos(j),
						);
					break;
				case "oil":
					jar(shape, spot, 0.346 + 0.18 * (j % 3), 2);
					break;
				case "wicker":
					if (j % 2) coil(shape, spot, 0.232);
					else basket(shape, spot, 0.238);
					break;
				case "potter":
					if (j % 3 === 1) dishes(shape, spot, 5, 0.204, ochre);
					else jar(shape, spot, 0.44 + 0.142 * (j % 3), (j % 3) + 1);
					break;
				case "bronze":
					if (j % 2) lamp(shape, spot);
					else dishes(shape, spot, 4, 0.19, brass);
					break;
			}
		}
	}
	if (kind === "bronze")
		for (let i = 0; i < 4; i++) {
			block(brass, -0.727 + 0.92 * i, 2.282, 0.014, 0.017, 0.682, 0.031);
			shield(shape, at(-0.717 + 0.92 * i, 2.144, 0.049), 0.324);
		}
	if (kind === "potter" || kind === "oil")
		jar(shape, at(-3.342, 0, 0.41, 0.72), 1.14, kind === "oil" ? 0 : 3, true);
	else tub(shape, at(-3.38, 0, 0.479));
}
