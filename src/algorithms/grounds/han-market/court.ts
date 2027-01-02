import { doors, lattice } from "./halls";
import {
	Kit,
	dye,
	metal,
	wood,
	cedar,
	stone,
	beam,
	black,
	red,
	column,
	plaster,
	rope,
	tile,
} from "./kit";
import { sides } from "./index";
import { roof } from "./roof";
import { randomOf } from "../../random";

export function wall(k: Kit, len: number, h = 2.42) {
	k.block(plaster, 0, h / 2, 0, len, h, 0.51);
	k.block(stone, 0, 0.21, 0, len, 0.42, 0.55);
	k.block(beam, 0, h - 0.055, 0, len, 0.121, 0.64);
	for (const i of sides)
		k.rod(tile, [0, h + 0.17, 0], [0, h, i * 0.411], len, 0.081);
	k.pole(tile, [-len / 2, h + 0.182, 0], [len / 2, h + 0.182, 0], 0.187);
	const n = Math.ceil(len / 0.331);
	for (let i = 0; i < n; i++) {
		const x = len * ((i + 0.5) / n - 0.5);
		for (const j of sides)
			k.pole(tile, [x, h + 0.182, 0], [x, h + 0.015, j * 0.431], 0.129, 6);
	}
}
export function well(k: Kit) {
	for (let j = 0; j < 5; j++) {
		for (let i = 0; i < 14; i++) {
			const a = ((i + 0.5 * (j % 2)) * Math.PI) / 7;
			const f = k.local(0, 0, 0, a);
			f.block(
				stone,
				0,
				0.1 + j * 0.172,
				0.711,
				0.321,
				0.168,
				j === 4 ? 0.315 : 0.214,
			);
		}
	}
	k.lathe(
		black,
		[0, 0.134, 0],
		[
			[0.646, 0],
			[0, 0],
		],
	);
	for (const i of sides) {
		k.block(wood, i * 0.927, 1.294, 0, 0.155, 2.588, 0.182);
		k.block(stone, i * 0.927, 0.151, 0, 0.247, 0.302, 0.264);
		k.rod(beam, [i * 0.927, 1.884, 0], [i * 0.524, 2.381, 0], 0.077);
		for (let m = 0; m < 6; m++)
			k.block(rope, i * 0.927, 1.043 + m * 0.032, 0, 0.176, 0.028, 0.204);
	}
	k.block(beam, 0, 2.472, 0, 2.37, 0.202, 0.204);
	for (const i of sides) {
		k.block(wood, 0, 2.285, 0.127 * i, 0.124, 0.358, 0.061);
		k.pole(cedar, [0, 2.164, i * 0.041], [0, 2.164, i * 0.092], 0.393, 22);
	}
	k.pole(metal, [0, 2.164, -0.177], [0, 2.164, 0.177], 0.091);
	k.pole(wood, [0, 2.164, -0.051], [0, 2.164, 0.051], 0.314, 20);
	for (let i = 0; i < 12; i++) {
		const at = (j: number) =>
			[
				0.17 * Math.cos((Math.PI * j) / 12),
				2.164 + 0.17 * Math.sin((Math.PI * j) / 12),
				0,
			] as const;
		k.pole(rope, at(i), at(i + 1), 0.029);
	}
	k.pole(rope, [-0.17, 2.164, 0], [-0.171, 0.16, 0], 0.027);
	k.pole(rope, [0.17, 2.164, 0], [0.17, 1.53, 0], 0.027);
	for (const i of sides)
		k.rod(rope, [0.17, 1.53, 0], [0.17 + i * 0.161, 1.286, 0], 0.024);
	for (let j = 0; j < 12; j++) {
		const f = k.local(0.17, 0, 0, (j * Math.PI) / 6);
		f.block(cedar, 0, 1.11, 0.156, 0.078, 0.37, 0.019);
	}
	for (const y of [0.978, 1.221])
		k.lathe(
			metal,
			[0.17, y, 0],
			[
				[0.17, 0],
				[0.17, 0.03],
			],
			16,
		);
	k.lathe(
		wood,
		[0.17, 0.934, 0],
		[
			[0, 0],
			[0.165, 0],
			[0.165, 0.026],
			[0, 0.026],
		],
	);
}
function stove(k: Kit) {
	const fired = dye(0x805748, "ashlar"),
		soot = dye(0x554239, "rubble");
	k.block(stone, 0, 0.058, 0, 3.15, 0.116, 1.21);
	k.block(stone, 0, 0.327, -0.405, 3.15, 0.422, 0.4);
	k.block(stone, 0, 0.327, 0.2, 0.926, 0.422, 0.81);
	k.block(stone, 0, 0.601, 0, 3.15, 0.137, 1.21);
	k.block(soot, 0, 0.714, 0, 3.21, 0.103, 1.287);
	k.prop("ewer", [0, 0.7655, -0.234]);
	k.pole(rope, [0.104, 0.784, -0.118], [0.097, 0.784, 0.48], 0.032);
	k.lathe(
		cedar,
		[0.099, 0.766, 0.403],
		[
			[0.054, 0],
			[0.104, 0.053],
			[0.087, 0.057],
			[0.059, 0.021],
			[0, 0.021],
		],
		14,
	);
	for (const i of sides) {
		k.block(stone, 1.313 * i, 0.327, 0.2, 0.524, 0.422, 0.81);
		k.block(black, 0.756 * i, 0.327, -0.196, 0.598, 0.425, 0.027);
		const fire = k.local(0.756 * i, 0, 0);
		fire.block(soot, 0, 0.093, 0.334, 0.601, 0.052, 0.924);
		fire.block(fired, 0, 0.576, 0.606, 0.826, 0.115, 0.142);
		for (const j of sides) {
			for (let n = 0; n < 3; n++)
				fire.block(
					fired,
					j * 0.344,
					0.181 + n * 0.137,
					0.599,
					0.121,
					0.133,
					0.154,
				);
			fire.pole(metal, [j * 0.31, 0.973, 0], [j * 0.429, 1.06, 0], 0.043);
			fire.pole(
				metal,
				[j * 0.429, 1.06, -0.08],
				[j * 0.429, 1.06, 0.08],
				0.041,
			);
		}
		fire.lathe(
			black,
			[0, 0.761, 0],
			[
				[0.31, 0],
				[0.353, 0.017],
				[0.348, 0.047],
				[0.256, 0.047],
			],
			20,
		);
		fire.lathe(
			metal,
			[0, 0.926, 0],
			[
				[0.331, 0],
				[0.339, 0.029],
			],
			22,
		);
		for (let j = 0; j < 4; j++)
			k.pole(
				wood,
				[i * 0.756 - 0.168 + j * 0.121, 0.172, 0.35],
				[i * 0.756 - 0.168 + j * 0.121, 0.172, 0.73 + j * 0.044],
				0.106,
			);
		k.lathe(
			metal,
			[i * 0.756, 0.762, 0],
			[
				[0.252, 0],
				[0.349, 0.227],
				[0.37, 0.256],
				[0.378, 0.29],
				[0.337, 0.29],
				[0.317, 0.27],
				[0, 0.235],
			],
			22,
		);
		k.lathe(
			cedar,
			[i * 0.756, 1.05, 0],
			[
				[0.388, 0],
				[0.354, 0.052],
				[0, 0.052],
			],
			22,
		);
		k.block(beam, i * 0.756, 1.125, 0, 0.435, 0.069, 0.076);
	}
}
/** The residence faces south. Its side door is in the east wall. */
export function residence() {
	const k = new Kit();
	for (const z of [-9, 10]) wall(k.local(-8, 0, z), 16.51, 2.17);
	wall(k.local(-16, 0, 0.5, Math.PI / 2), 18.5, 2.17);
	wall(k.local(0, 0, -6.04, Math.PI / 2), 5.42, 2.17);
	wall(k.local(0, 0, 5.04, Math.PI / 2), 9.42, 2.17);
	const door = k.local(0, 0, -1.5, Math.PI / 2);
	for (const i of sides) column(door, i * 1.711, 0, 0, 2.58, 0.214, wood);
	door.block(wood, 0, 2.704, 0, 4.42, 0.25, 0.26);
	doors(door.local(0, 0.063, -0.717), 3.19, 2.504, true);
	roof(door, 5.15, 2.83, 2.93, 0.897, 2.87);
	const hall = k.local(-9, 0, -5);
	hall.block(stone, 0, 0.155, 0, 10.92, 0.31, 5.526);
	hall.block(plaster, 0, 1.804, -0.463, 10.18, 3, 3.582);
	for (const i of sides) lattice(hall, i * 3.346, 1.95, 1.341, 2.247, 1.493);
	doors(hall.local(0, 0.31, 1.376), 2.93, 2.651);
	for (let i = 0; i < 4; i++)
		column(hall, -5.04 + 3.36 * i, 2.237, 0.31, 2.979, 0.214, red);
	hall.block(beam, 0, 3.084, 2.237, 10.96, 0.211, 0.257);
	hall.block(wood, 0, 3.295, 0, 11.14, 0.24, 5.411);
	roof(hall, 11.81, 6.214, 3.441, 1.463, 6.34);
	const walk = k.local(-9, 0, 4.2);
	for (let i = -1; i <= 1; i++) {
		for (const j of sides)
			column(walk, 3.11 * i, 0.46 * j, 0, 2.381, 0.181, wood);
	}
	for (const j of sides) walk.block(beam, 0, 2.482, 0.46 * j, 7, 0.214, 0.215);
	roof(walk, 7.328, 2.213, 2.721, 0.767, 5.52);
	well(k.local(-4, 0, 7.3));
	stove(k.local(-12, 0, 8.28, Math.PI));
	for (let i = 0; i < 3; i++)
		k.prop("jar", [-14.9, 0, 1.318 + i * 0.591], i * 0.317);
	for (let i = 0; i < 5; i++)
		k.block(stone, -14.828, 0.177, -1.821 + i * 0.72, 1.683, 0.353, 0.703);
	for (let i = 0; i < 4; i++)
		k.prop("ewer", [-14.829, 0.353, -1.41 + i * 0.566]);
	return k.part;
}
function bamboo(k: Kit, h: number) {
	const r = randomOf(37, Math.floor(h * 100)),
		green = dye(0x6b763e, "leaves");
	for (let i = 0; i < 7; i++) {
		const f = k.local(0, 0, 0, i * 2.38),
			s = h * (0.6 + 0.4 * r()),
			lean = 0.129 + r() * 0.31;
		const at = (t: number) => [0, t * s, 0.066 + t * lean] as const;
		f.pole(green, at(0), at(1), 0.038, 6);
		for (let j = 1; j < 10; j++) {
			const t = j / 10;
			f.pole(rope, at(t), at(t + 0.007), 0.045, 6);
			if (j < 4) continue;
			const b = f.local(...at(t), j * 2.4);
			b.rod(green, [0, 0, 0], [0, 0.164, 0.255], 0.016);
			for (let q = 0; q < 5; q++) {
				const leaf = b.local(0, 0.037 * q, 0.056 * q, q * 1.774);
				const c = dye(q % 2 ? 0x567132 : 0x718740, "leaves");
				leaf.face(
					c,
					[0, 0, 0],
					[-0.04, 0.067, 0.11],
					[0, -0.072, 0.246],
					[0.048, 0.057, 0.102],
				);
			}
		}
	}
}
export function greenery() {
	const k = new Kit();
	k.lathe(
		dye(0x815337, "clay"),
		[0, 0, 0],
		[
			[0.161, 0],
			[0.28, 0.312],
			[0.296, 0.324],
			[0.296, 0.374],
			[0.252, 0.374],
			[0.248, 0.318],
			[0, 0.317],
		],
		16,
	);
	bamboo(k.local(0, 0.316, 0), 1.88);
	return k.part;
}
/** Five courtyard plans. Reserve a clear collecting yard around the tree. */
export const courtWidth = (style: number) => (style === 2 ? 7.09 : 7.88);
export const courtDepth = (style: number) => (style === 4 ? 6.31 : 7);
export function farCourt(style: number) {
	const k = new Kit();
	const w = courtWidth(style),
		d = courtDepth(style);
	const height = 1.67 + 0.13 * style;
	const finish = dye(
		[0xcfac83, 0xc49869, 0xb69975, 0xc6ac8f, 0xd7ba8d][style]!,
		"plaster",
	);
	for (const i of sides) {
		k.block(finish, 0, height / 2, i * d, 2 * w, height, 0.28);
		k.block(finish, i * w, height / 2, 0, 0.28, height, 2 * d + 0.28);
		k.block(tile, 0, height, i * d, 2 * w + 0.42, 0.143, 0.54);
		k.block(tile, i * w, height, 0, 0.54, 0.143, 2 * d);
		const end = k.local(i * w, 0, 0, (i * Math.PI) / 2);
		for (const j of [-1, 0, 1])
			end.block(beam, j * d * 0.75, height / 2, 0.138, 0.129, height, 0.113);
		end.block(stone, 0, 0.184, 0.136, 2 * d, 0.368, 0.152);
	}
	const door = style === 3 ? -1.8 : 3.27;
	k.block(wood, door, 1.13, d + 0.16, 2.058, 2.26, 0.109);
	roof(k.local(door, 0, d), 3.45, 1.97, 2.273, 0.531, 1.8, 0, false, true);
	const hall = (
		f: Kit,
		span: number,
		depth: number,
		h: number,
		hip: number,
	) => {
		f.block(finish, 0, h / 2, 0, span, h, depth);
		f.block(beam, 0, h - 0.135, 0, span + 0.29, 0.276, depth + 0.13);
		for (let j = -1; j <= 1; j++)
			f.block(wood, span * 0.394 * j, h / 2, depth / 2, 0.162, h, 0.119);
		f.block(wood, 0, 1.05, depth / 2, 1.34, 2.1, 0.11);
		for (const i of sides)
			f.block(beam, i * span * 0.272, 1.56, depth / 2, 1.034, 0.87, 0.08);
		roof(
			f,
			span + 1.172,
			depth + 0.85,
			h,
			depth * 0.319,
			span - hip,
			0,
			false,
			true,
		);
	};
	hall(
		k.local(-0.439, 0, -3.34),
		[12, 9.94, 8.59, 11.74, 10.73][style]!,
		style === 4 ? 3.55 : 4.347,
		[2.9, 3.84, 2.62, 3.47, 3.14][style]!,
		style === 1 ? 1.24 : 3.37,
	);
	if (style === 1 || style === 4)
		hall(k.local(-5, 0, 2.723, Math.PI / 2), 4.93, 3.23, 2.65, 1.89);
	else if (style !== 3)
		hall(
			k.local(-2.032, 0, 3.105, Math.PI),
			style === 2 ? 5 : 7.354,
			3.62,
			2.56,
			2.54,
		);
	else hall(k.local(3.75, 0, 3.15), 3.58, 3.1, 4.171, 3.25);
	return k.part;
}
