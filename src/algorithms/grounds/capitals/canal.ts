import type { V } from "../../vector";
import { sides } from "../han-market";
import {
	beam,
	brass,
	cedar,
	dye,
	rope,
	stone,
	wood,
	type Kit,
} from "../han-market/kit";
import { load } from "../han-market/work";
import { bale } from "../han-market/wares";
import { deck, river, span } from "./index";
import { arch } from "./fort";
import { brick, indigo, lantern, pennant } from "./timber";

export function banks(k: Kit, port: boolean, halfLength = 570) {
	const extent = 570;
	k.block(
		dye(0x497774, "water", 60),
		0,
		-1.55,
		0,
		extent * 2,
		0.18,
		port ? 58 : 20,
	);
	const base = dye(0xb19977, "earth", 61);
	const strip = (x1: number, x2: number, end: number) => {
		for (const i of sides) {
			k.block(
				base,
				(x1 + x2) / 2,
				-1.1,
				(i * (halfLength + end)) / 2,
				x2 - x1,
				2.2,
				halfLength - end,
			);
			k.block(
				stone,
				(x1 + x2) / 2,
				-0.92,
				i * (end + 0.22),
				x2 - x1,
				1.83,
				0.56,
			);
			k.block(
				brick,
				(x1 + x2) / 2,
				-0.082,
				i * (end + 0.16),
				x2 - x1,
				0.181,
				0.65,
			);
		}
	};
	if (port) {
		strip(-extent, -85, river);
		strip(-85, -28, 29);
		strip(-28, extent, river);
		for (const x of [-85, -28])
			for (const s of sides) k.block(stone, x, -0.9, s * 19.5, 0.39, 1.81, 19);
	} else strip(-extent, extent, river);
}
export function bridge(k: Kit, port: boolean) {
	const y = (z: number) => deck(port, z);
	const rail = port ? stone : beam;
	// The masonry arch and the timber arch have the same clear width at street level.
	if (port) {
		const f = k.local(0, 0, 0, Math.PI / 2);
		arch(f.local(0, -1.7, 0), 6.9, 0.4, 2.27, 2.56, 6.58, stone);
		for (const s of sides) {
			f.block(brick, 8.45 * s, -0.91, 0, 3.1, 1.82, 6.56);
			for (let j = 0; j < 20; j++) {
				const x = 6.9 + 0.255 * (j + 0.5);
				f.block(stone, x * s, y(x) * 0.47, 0, 0.255, y(x) * 0.94, 6.55);
			}
		}
	} else {
		// Two interlaced sets of beams and the transverse ties beneath the deck.
		for (let n = -4; n <= 4; n++) {
			const x = n * 0.74;
			for (const i of sides) {
				k.rod(beam, [x, -1.16, i * 10], [x, 1.71, i * 3], 0.33, 0.32);
				k.rod(wood, [x, -0.66, i * 10.3], [x, 1.38, i * 4.7], 0.28, 0.31);
				k.rod(wood, [x, 1.38, i * 4.7], [x, 1.83, 0], 0.28, 0.32);
				k.rod(cedar, [x, -0.02, i * 7.55], [x, 1.62, i * 4.4], 0.2, 0.19);
			}
			k.block(beam, x, 1.59, 0, 0.29, 0.33, 6.25);
		}
		for (let i = -6; i <= 6; i++) {
			const z = i * 1.6;
			k.block(beam, 0, y(z) - 0.364, z, 7.26, 0.26, 0.29);
		}
	}
	for (let i = -4 * span; i < 4 * span; i++) {
		const a = i / 4,
			b = (i + 1) / 4;
		k.face(
			port ? stone : i % 4 ? wood : cedar,
			[-3.32, y(a), a],
			[-3.32, y(b), b],
			[3.32, y(b), b],
			[3.32, y(a), a],
		);
		k.rod(
			port ? stone : beam,
			[0, y(a) - 0.103, a],
			[0, y(b) - 0.103, b],
			6.64,
			0.192,
		);
		if (!port) k.block(beam, 0, y(a), a, 6.63, 0.008, 0.009);
	}
	for (const s of sides) {
		const x = s * 3.14;
		for (let i = -12; i <= 12; i++) {
			const h = y(i);
			k.block(rail, x, h + 0.49, i, 0.18, 1.25, 0.18);
			k.block(port ? stone : brass, x, h + 1.15, i, 0.24, 0.124, 0.24);
			if (port)
				k.lathe(
					stone,
					[x, h + 1.21, i],
					[
						[0.084, 0],
						[0.133, 0.08],
						[0.09, 0.18],
						[0, 0.22],
					],
				);
			if (i === 12) continue;
			for (const dy of [-0.115, 0.21, 0.9, 1]) {
				k.rod(
					port ? stone : dy === 1 ? beam : cedar,
					[x, h + dy, i],
					[x, y(i + 1) + dy, i + 1],
					0.178,
					dy < 0 ? 0.34 : 0.105,
				);
			}
			for (const j of [0.25, 0.5, 0.75])
				k.block(rail, x, y(i + j) + 0.55, i + j, 0.063, 0.68, 0.069);
		}
	}
	if (!port)
		for (const s of sides)
			for (const i of sides) {
				const f = k.local(s * 3.51, 0, i * 11.56, s < 0 ? Math.PI : 0);
				pennant(f, 5.62, i === 1 ? indigo : dye(0xb65337, "cloth", 17));
				lantern(f, 0, 3.23, 0.38);
				f.block(beam, 0, 3.24, 0.23, 0.11, 0.13, 0.62);
			}
}
export function junk(k: Kit, sail: boolean) {
	const f = k.local(0, -1.46, 0);
	const cloth = dye(0xc2a36d, "planks");
	const hull = (x: number, t: number, s: number): V => [
		x,
		t * 0.98 - 0.29 + 0.65 * (x / 7) ** 4,
		s * (1.28 + t * 0.44) * (1 - 0.86 * (x / 7) ** 4),
	];
	for (let i = -7; i < 7; i++) {
		for (const s of sides) {
			for (let j = 0; j < 4; j++) {
				const a = j / 4,
					b = a + 0.25;
				f.face(
					j % 2 ? wood : beam,
					hull(i, a, s),
					hull(i + 1, a, s),
					hull(i + 1, b, s),
					hull(i, b, s),
				);
			}
			f.rod(cedar, hull(i, 1, s), hull(i + 1, 1, s), 0.124, 0.123);
		}
		f.face(
			wood,
			hull(i, 1, 1),
			hull(i + 1, 1, 1),
			hull(i + 1, 1, -1),
			hull(i, 1, -1),
		);
	}
	for (const s of sides)
		f.face(
			beam,
			hull(7 * s, 0, -1),
			hull(7 * s, 0, 1),
			hull(7 * s, 1, 1),
			hull(7 * s, 1, -1),
		);
	for (let i = 0; i < 12; i++) {
		const p = (t: number, x: number): V => [
			x,
			1.14 + 1.37 * Math.sin(t),
			1.38 * Math.cos(t),
		];
		const a = (i * Math.PI) / 12,
			b = ((i + 1) * Math.PI) / 12;
		f.face(cloth, p(a, -4.2), p(a, -0.35), p(b, -0.35), p(b, -4.2));
		for (const x of [-4.2, -3.24, -2.28, -1.32, -0.35])
			f.rod(beam, p(a, x), p(b, x), 0.055);
	}
	for (const s of sides) {
		f.block(wood, -2.27, 0.935, s * 1.34, 3.9, 0.47, 0.13);
		f.block(beam, -2.27, 1.14, s * 1.38, 4.1, 0.082, 0.18);
		for (const x of [-4.65, 4.65])
			f.block(beam, x, 1.05, s * 0.9, 0.14, 0.65, 0.14);
	}
	load(f.local(2, 0.75, 0));
	for (let j = -1; j <= 1; j++) bale(f, 3.33, 0.74, 0.68 * j, 1.55);
	f.pole(beam, [-5.57, 1.32, 0], [-8, -0.29, -0.84], 0.116);
	if (!sail) {
		f.pole(beam, [-5.6, 1.11, 1.01], [5.73, 1.38, 1.32], 0.152);
		f.pole(cloth, [-3.87, 1.17, 1.18], [3.16, 1.32, 1.42], 0.36);
		return;
	}
	f.pole(beam, [0.58, 0.68, 0], [0.58, 10.53, 0], 0.164, 10);
	const g = f.local(0.58, 0, 0, 0.62);
	const p = (j: number, s: number): V => [
		s * (3.13 - j * 0.114) - 0.24,
		3.08 + j * 0.922 + s * (0.19 + j * 0.033),
		0.38 * (1 - s * s) + 0.127,
	];
	const canvas = dye(0xd6b985, "cloth");
	for (let j = 0; j <= 7; j++)
		for (let i = -3; i < 3; i++) {
			const a = i / 3,
				b = (i + 1) / 3;
			if (j < 7) g.face(canvas, p(j, a), p(j, b), p(j + 1, b), p(j + 1, a));
			g.rod(wood, p(j, a), p(j, b), 0.055);
		}
	for (const s of sides)
		f.pole(rope, [0.58, 10.5, 0], [s * 6.3, 1.18, 0], 0.033, 6);
}
// A pair of hauling posts and a boom over the jetty. +z points into the basin.
export function hoist(k: Kit) {
	for (const s of sides) {
		k.block(stone, s * 0.78, 0.27, 0, 0.68, 0.54, 0.63);
		k.block(beam, s * 0.78, 2.53, 0, 0.24, 4.6, 0.25);
		k.rod(wood, [s * 0.78, 0.32, -0.26], [s * 0.78, 2.16, 0.03], 0.137);
		k.rod(wood, [s * 0.78, 2.28, 0], [0, 4.56, 1.56], 0.166);
	}
	k.block(beam, 0, 4.76, 0, 2.45, 0.22, 0.297);
	k.block(wood, 0, 4.54, 1.38, 0.21, 0.215, 3.16);
	k.pole(wood, [-1.39, 1.41, 0], [1.39, 1.41, 0], 0.339);
	for (let j = -8; j <= 8; j++)
		k.pole(rope, [j * 0.067, 1.41, 0], [j * 0.067 + 0.063, 1.41, 0], 0.426);
	for (const s of sides) {
		k.pole(beam, [1.22 * s, 0.78, -0.33], [1.22 * s, 2.04, 0.33], 0.102);
		k.pole(beam, [1.22 * s, 1.75, -0.61], [1.22 * s, 1.07, 0.61], 0.102);
	}
	k.pole(rope, [0.16, 1.41, -0.19], [0.16, 4.84, -0.19], 0.053);
	k.pole(rope, [0.16, 4.84, -0.19], [0.16, 4.84, 2.73], 0.053);
	k.pole(brass, [-0.25, 4.61, 2.72], [0.26, 4.61, 2.72], 0.39);
	k.pole(rope, [0.16, 4.81, 2.82], [0.16, 1.23, 2.82], 0.053);
	for (const i of sides)
		k.pole(rope, [0.16, 1.27, 2.82], [0.16 + i * 0.46, 0.14, 2.82], 0.045);
	load(k.local(0.16, -0.132, 2.44));
}
export function dock(k: Kit) {
	// Water lies along +z.
	k.block(beam, 0, -0.36, 1.42, 11, 0.23, 3);
	for (let j = -16; j <= 16; j++)
		k.block(j % 3 ? wood : cedar, j * 0.33, -0.189, 1.46, 0.323, 0.114, 2.95);
	for (const x of [-5, -2, 2, 5])
		for (const z of [0.27, 2.77]) {
			k.pole(beam, [x, -1.89, z], [x, 0.64, z], 0.237);
			for (let j = 0; j < 4; j++)
				k.lathe(
					rope,
					[x, j * 0.044 + 0.24, z],
					[
						[0.138, 0],
						[0.138, 0.04],
					],
				);
		}
	for (let i = 0; i < 3; i++)
		load(k.local(-3.5, -0.13 + 0.723 * i, 1.32, 0.039 * i));
	for (let j = 0; j < 5; j++) bale(k, 0.94 + j * 0.66, -0.13, 1.5, 1.51);
	k.prop("jar", [0.34, -0.13, 1.32]);
	for (const i of sides) {
		const tie = (t: number): V => [
			i * (5 - 0.35 * t),
			0.395 - 0.49 * t - 0.14 * Math.sin(t * Math.PI),
			2.77 + 1.93 * t,
		];
		for (let j = 0; j < 8; j++)
			k.pole(rope, tie(j / 8), tie((j + 1) / 8), 0.035, 6);
	}
}
export function sluice(k: Kit) {
	for (const s of sides) {
		k.block(stone, 0, 0.12, s * 7, 4.27, 3.55, 6);
		for (const i of sides)
			k.block(beam, i * 1.32, 3.44, s * 4.33, 0.44, 4.47, 0.53);
	}
	for (const i of sides) {
		k.block(beam, i * 1.32, 5.52, 0, 0.54, 0.49, 9.83);
		k.block(wood, i * 1.32, 3.48, 0, 0.42, 0.39, 8.6);
	}
	for (let j = 0; j < 6; j++)
		k.block(wood, 0, 3.32 + j * 0.281, 0, 0.49, 0.275, 8.35);
	for (const s of sides) {
		k.block(beam, 0, 4.86, s * 2.68, 0.18, 1.55, 0.13);
		k.pole(beam, [-1.82, 5.66, s * 2.68], [1.82, 5.66, s * 2.68], 0.39);
		for (let j = -4; j <= 4; j++)
			k.pole(
				rope,
				[j * 0.072, 5.66, s * 2.68],
				[j * 0.072 + 0.069, 5.66, s * 2.68],
				0.46,
			);
	}
}
