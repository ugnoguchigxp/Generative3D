/** Original fittings in metres. The bearing of each moving piece is its local origin. */
import { equipment, type Gear } from "./equipment";
import {
	paint,
	iron,
	steel,
	bone,
	brass,
	teak,
	red,
	glass,
	type Painter,
} from "./paint";
import type { V } from "../vector";

function circle(
	p: Painter,
	tint: V,
	r: number,
	thick: number,
	horizontal = false,
) {
	const { out } = p,
		first = out.position.length / 3;
	const index = (i: number, j: number) => first + (i % 32) * 8 + (j % 8);
	const vector = (a: number, r: number, h: number): V =>
		horizontal
			? [r * Math.cos(a), h, -r * Math.sin(a)]
			: [r * Math.cos(a), r * Math.sin(a), h];
	for (let i = 0; i < 32; i++)
		for (let j = 0; j < 8; j++) {
			const a = (i * Math.PI) / 16,
				b = (j * Math.PI) / 4;
			out.position.push(
				...vector(a, r + (Math.cos(b) * thick) / 2, (Math.sin(b) * thick) / 2),
			);
			out.normal.push(...vector(a, Math.cos(b), Math.sin(b)));
			out.tint.push(...tint);
			const v = index(i, j),
				w = index(i + 1, j + 1);
			out.index.push(v, index(i + 1, j), w, v, w, index(i, j + 1));
		}
}
export function original(gear: Gear) {
	const base = paint(),
		turn = paint();
	const {
		pivot: [, height, z],
	} = equipment[gear];
	const foot = (tint: V, d: number, top = d * 0.6) => {
		base.pipe(iron, [0, 0, 0], [0, 0.055, 0], d * 1.4, 24);
		base.pipe(tint, [0, 0.055, 0], [0, height, 0], d, 20, top);
		for (const h of [0.1, height - 0.2])
			base.pipe(brass, [0, h, 0], [0, h + 0.035, 0], d * 1.08, 20);
	};
	switch (gear) {
		case "helm":
			foot(teak, 0.23);
			base.pipe(brass, [0, height, z], [0, height, 0.13], 0.155, 20);
			turn.pipe(brass, [0, 0, -0.072], [0, 0, 0.04], 0.175, 24);
			turn.pipe(iron, [0, 0, -0.082], [0, 0, -0.069], 0.08, 8);
			circle(turn, teak, 0.335, 0.056);
			for (let i = 0; i < 8; i++) {
				const a = (i * Math.PI) / 4;
				const at = (r: number): V => [r * Math.sin(a), r * Math.cos(a), 0];
				turn.pipe(teak, at(0.07), at(0.4), 0.035, 10, 0.026);
				turn.pipe(brass, at(0.355), at(0.392), 0.044, 10);
				turn.pipe(teak, at(0.39), at(0.475), 0.031, 10, 0.048);
				turn.pipe(brass, at(0.475), at(0.49), 0.046, 10, 0.028);
			}
			break;
		case "telegraph":
			foot(brass, 0.16);
			base.pipe(brass, [0, height, -0.09], [0, height, 0.09], 0.49, 36);
			// One casting, with the same scale facing both the helmsman and the lookout.
			for (const side of [-1, 1]) {
				base.pipe(
					bone,
					[0, height, side * 0.09],
					[0, height, side * 0.099],
					0.43,
					36,
				);
				for (let i = -10; i <= 10; i++) {
					const a = i * 0.2;
					const mark = (r: number): V => [
						Math.sin(a) * r,
						height + Math.cos(a) * r,
						side * 0.101,
					];
					base.pipe(
						i < 0 ? red : iron,
						mark(i % 2 ? 0.175 : 0.14),
						mark(0.205),
						i % 2 ? 0.006 : 0.014,
						6,
					);
				}
			}
			turn.pipe(red, [0, -0.025, 0.105], [0, 0.159, 0.105], 0.019, 8, 0.008);
			turn.pipe(brass, [0, 0, 0.094], [0, 0, 0.126], 0.061, 16);
			turn.pipe(iron, [0, 0, -0.11], [0, 0.32, -0.11], 0.034);
			turn.pipe(brass, [0, 0, -0.135], [0, 0, -0.092], 0.084, 16);
			turn.pipe(teak, [0, 0.31, -0.11], [0, 0.36, -0.05], 0.06, 12);
			break;
		case "winch":
			base.box(iron, [0, 0.055, 0], [1.44, 0.11, 0.84], 0.02);
			for (const s of [-1, 1]) {
				base.box(steel, [s * 0.6, 0.32, 0], [0.12, 0.59, 0.56], 0.035);
				base.pipe(iron, [s * 0.5, height, 0], [s * 0.72, height, 0], 0.35, 16);
				turn.pipe(steel, [s * 0.5, 0, 0], [s * 0.555, 0, 0], 0.82, 24);
			}
			turn.pipe(iron, [-0.5, 0, 0], [0.5, 0, 0], 0.48, 24);
			for (let i = -7; i <= 7; i++)
				turn.pipe(
					i % 2 ? teak : brass,
					[i * 0.066 - 0.03, 0, 0],
					[i * 0.066 + 0.03, 0, 0],
					0.58,
					24,
				);
			break;
		case "valve":
			foot(steel, 0.22, 0.1);
			base.pipe(steel, [-0.35, 0.48, 0], [0.35, 0.48, 0], 0.24, 16);
			for (const s of [-1, 1]) {
				base.pipe(iron, [s * 0.29, 0.48, 0], [s * 0.34, 0.48, 0], 0.38, 16);
				for (let i = 0; i < 8; i++) {
					const y = 0.48 + 0.153 * Math.cos((Math.PI * i) / 4),
						z = 0.153 * Math.sin((Math.PI * i) / 4);
					base.pipe(brass, [s * 0.28, y, z], [s * 0.35, y, z], 0.03, 6);
				}
			}
			circle(turn, red, 0.25, 0.033, true);
			for (let i = 0; i < 5; i++)
				turn.pipe(
					red,
					[0, 0, 0],
					[0.25 * Math.cos(i * 1.257), 0, 0.25 * Math.sin(i * 1.257)],
					0.021,
				);
			turn.pipe(brass, [0, -0.035, 0], [0, 0.035, 0], 0.08);
			break;
		case "davit":
			foot(bone, 0.22);
			turn.pipe(steel, [0, 0, -0.1], [0, 0, 0.1], 0.26, 16);
			turn.pipe(bone, [0, 0, 0], [0.95, 0, 0], 0.14, 10, 0.08);
			turn.pipe(iron, [0.95, 0, -0.05], [0.95, 0, 0.05], 0.16, 16);
			turn.pipe(steel, [0.95, 0, 0], [0.95, -1, 0], 0.028);
			break;
		case "binoculars":
			foot(steel, 0.16);
			turn.box(iron, [0, 0, 0], [0.35, 0.15, 0.22], 0.025);
			for (const s of [-1, 1]) {
				const x = s * 0.103;
				turn.pipe(iron, [x, 0, -0.23], [x, 0, 0.29], 0.075, 16, 0.19);
				turn.pipe(brass, [x, 0, 0.255], [x, 0, 0.3], 0.201, 16);
				turn.pipe(glass, [x, 0, 0.29], [x, 0, 0.302], 0.161, 16);
			}
			break;
		case "bearing":
			base.pipe(iron, [-0.1, 0, 0], [0.08, 0, 0], 0.86, 24);
			turn.pipe(brass, [0, 0, 0], [0.16, 0, 0], 0.42, 24, 0.32);
			for (let i = 0; i < 12; i++) {
				const y = 0.33 * Math.cos((i * Math.PI) / 6),
					z = 0.33 * Math.sin((i * Math.PI) / 6);
				base.pipe(brass, [0.07, y, z], [0.116, y, z], 0.056, 6);
			}
			break;
	}
	return { base: base.out, turn: turn.out };
}
