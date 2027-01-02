import type { V } from "../../vector";
import { randomOf } from "../../random";
import { sides } from "../han-market";
import {
	beam,
	brass,
	cedar,
	dye,
	metal,
	red,
	rope,
	stone,
	wood,
	type Kit,
} from "../han-market/kit";
import { load } from "../han-market/work";
import { blue, gold, indigo, lime } from "./timber";

export const gerRadius = (style: number) => [3.34, 3.94, 4.63][style]!;
export function ger(k: Kit, style: number) {
	const r = gerRadius(style),
		crown = r * 0.246,
		top = 1.42 + r * 0.586;
	const border = style === 1 ? dye(0x913832, "cloth", 17) : indigo;
	const felt = dye([0xddd1b5, 0xcbbb9c, 0xecdbc2][style]!, "cloth", 1);
	k.lathe(
		wood,
		[0, 0, 0],
		[
			[r + 0.08, 0],
			[r + 0.08, 0.13],
			[0, 0.13],
		],
		40,
	);
	k.lathe(
		felt,
		[0, 0, 0],
		[
			[r, 0.13],
			[r, 2.04],
			[r + 0.11, 2.17],
			[crown, top],
		],
		40,
	);
	k.lathe(
		border,
		[0, 0, 0],
		[
			[r + 0.03, 0.14],
			[r + 0.03, 0.41],
			[r + 0.03, 0.42],
		],
		40,
	);
	k.lathe(
		border,
		[0, 0, 0],
		[
			[r + 0.045, 1.82],
			[r + 0.045, 2.054],
			[r + 0.153, 2.18],
			[r - 0.13, 2.35],
		],
		40,
	);
	for (const h of [0.51, 1.58, 1.78])
		k.lathe(
			rope,
			[0, h, 0],
			[
				[r + 0.036, 0],
				[r + 0.036, 0.05],
			],
			40,
		);
	k.lathe(
		beam,
		[0, top, 0],
		[
			[0, -0.037],
			[crown + 0.12, 0],
			[crown + 0.104, 0.23],
			[crown - 0.06, 0.23],
			[crown - 0.06, 0],
		],
		32,
	);
	for (let j = 0; j < 20; j++) {
		const f = k.local(0, 0, 0, (j * Math.PI) / 10);
		f.pole(
			j % 5 === 0 ? border : rope,
			[0, 2.21, r + 0.13],
			[0, top + 0.128, crown],
			j % 5 === 0 ? 0.093 : 0.042,
		);
		if (j % 2) f.pole(rope, [0, 2.21, r + 0.13], [0, 0.1, r + 0.61], 0.034, 6);
		if (j % 2) f.block(beam, 0, 0.135, r + 0.61, 0.069, 0.27, 0.069);
		f.rod(cedar, [0, top + 0.18, crown], [0, top + 0.29, 0], 0.059);
	}
	const f = k.local(0, 0, r + 0.11);
	f.block(red, 0, 1.01, 0, 1.54, 1.98, 0.48);
	for (const i of sides) {
		f.block(blue, i * 0.735, 1.02, 0.26, 0.176, 2.02, 0.13);
		for (let j = 0; j < 3; j++) {
			const g = f.local(i * 0.336, 0.49 + j * 0.555, 0.25);
			g.block(cedar, 0, 0, 0, 0.555, 0.47, 0.061);
			for (const s of sides)
				for (const t of sides)
					g.rod(gold, [s * 0.24, 0, 0.039], [0, t * 0.192, 0.039], 0.039);
			g.block(blue, 0, 0, 0.039, 0.145, 0.148, 0.02);
		}
		f.block(brass, i * 0.115, 1.02, 0.37, 0.064, 0.09, 0.124);
		f.block(blue, 0, 1.99 + i * 0.096, 0.26, 1.84, 0.088, 0.17);
	}
	f.block(wood, 0, 0.088, 0.46, 1.74, 0.176, 0.55);
	f.block(border, 0, 0.02, 1.42, 1.53, 0.038, 1.51);
}
export function saddle(k: Kit) {
	for (const s of sides) {
		for (const t of sides)
			k.rod(cedar, [s * 0.39, 0, t * 0.46], [0, 1.09, t * 0.46], 0.088);
		k.block(wood, s * 0.12, 0.77, 0, 0.118, 0.12, 1.15);
	}
	k.block(indigo, 0, 0.85, 0, 0.91, 0.11, 0.89);
	const hide = dye(0x75422e, "cloth", 3);
	for (const i of sides) {
		k.block(indigo, 0.426 * i, 0.57, 0, 0.051, 0.57, 0.888);
		k.block(gold, 0.43 * i, 0.36, 0, 0.06, 0.08, 0.89);
		k.rod(hide, [0.13 * i, 1.11, 0], [0.4 * i, 0.79, 0], 0.76, 0.105);
		k.rod(beam, [0.19 * i, 1.04, 0], [0.53 * i, 0.39, 0], 0.065, 0.036);
		for (let j = 0; j < 12; j++) {
			const at = (n: number): V => [
				0.53 * i,
				0.32 + 0.136 * Math.cos((n * Math.PI) / 6),
				0.104 * Math.sin((n * Math.PI) / 6),
			];
			k.pole(metal, at(j), at(j + 1), 0.021, 6);
		}
		k.rod(hide, [0, 1.04, 0.24 * i], [0, 1.36, 0.42 * i], 0.432, 0.172);
		k.pole(brass, [-0.176, 1.39, i * 0.43], [0.176, 1.39, i * 0.43], 0.086);
	}
	k.block(hide, 0, 1.032, 0, 0.365, 0.168, 0.526);
	load(k.local(0.05, 0, 1.35));
}
export function shrine(k: Kit) {
	for (let i = 0; i < 4; i++)
		k.block(stone, 0, i * 0.47 + 0.235, 0, 12 - i, 0.47, 12 - i);
	k.lathe(
		lime,
		[0, 1.88, 0],
		[
			[4.63, 0],
			[4.63, 1],
			[4, 1.17],
			[4, 1.96],
			[3.47, 2.16],
			[3.47, 3.54],
			[4.4, 4.74],
			[4.6, 6],
			[4.28, 7.36],
			[3.54, 8.34],
			[2.06, 9.2],
			[1.72, 9.41],
			[0.94, 14.62],
		],
		36,
	);
	for (let i = 0; i < 13; i++)
		k.lathe(
			brass,
			[0, 11.38 + 0.43 * i, 0],
			[
				[2.1 - i * 0.083, 0],
				[2 - i * 0.083, 0.173],
				[1.1 - i * 0.05, 0.235],
			],
			32,
		);
	k.lathe(
		gold,
		[0, 16.83, 0],
		[
			[0.92, 0],
			[2.36, 0.46],
			[2.15, 0.62],
			[0.6, 1.02],
			[0.44, 1.88],
			[0.73, 2.19],
			[0.41, 2.76],
			[0, 3.43],
		],
		32,
	);
	for (let i = 0; i < 24; i++) {
		const f = k.local(0, 0, 0, (i * Math.PI) / 12);
		f.rod(brass, [0, 17.32, 2.28], [0, 16.87, 2.28], 0.032);
		f.lathe(
			brass,
			[0, 16.73, 2.28],
			[
				[0.115, 0],
				[0.055, 0.19],
			],
			7,
		);
	}
}
export function grass(k: Kit) {
	const random = randomOf(819);
	for (let i = 0; i < 114; i++) {
		const x = random() * 4 - 2,
			z = random() * 4 - 2;
		const shade = dye(random() > 0.46 ? 0x93934f : 0x736e38, "leaves");
		for (let j = 0; j < 4; j++) {
			const f = k.local(x, 0, z, random() * 6.28),
				h = 0.12 + 0.21 * random();
			f.face(
				shade,
				[-0.03, 0, 0],
				[0.03, 0, 0],
				[0.008, h, 0.12],
				[-0.008, h, 0.12],
			);
		}
	}
}
