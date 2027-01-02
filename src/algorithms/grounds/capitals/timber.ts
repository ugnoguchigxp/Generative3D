import type { Of } from "../../house/pieces";
import type { V } from "../../vector";
import { sides } from "../han-market";
import {
	beam,
	brass,
	dye,
	stone,
	tile,
	red,
	rust,
	wood,
	column,
	type Kit,
} from "../han-market/kit";
import { lattice, doors } from "../han-market/halls";

export const blue = dye(0x326260),
	gold = dye(0xc09952, "iron"),
	lime = dye(0xe0d6ba, "plaster"),
	brick = dye(0x605e5a, "brick"),
	earth = dye(0xb2916c, "plaster", 44),
	indigo = dye(0x435364, "cloth", 3);
const fired = dye(0x424e51, "clay", 64),
	jade = dye(0x366360, "clay", 64);
export function roofline(
	k: Kit,
	w: number,
	d: number,
	y: number,
	rise: number,
	glazed = false,
	detail = true,
) {
	const r = (w - Math.min(d * 0.78, w * 0.8)) / 2,
		paint = glazed ? jade : fired;
	for (let j = 0; j < 4; j++) {
		const f = k.local(0, 0, 0, (j * Math.PI) / 2),
			a = (j % 2 ? d : w) / 2,
			b = (j % 2 ? w : d) / 2,
			u = j % 2 ? 0 : r,
			v = j % 2 ? r : 0;
		const at = (t: number, s: number, dy = 0): V => [
			s * (a + (u - a) * t),
			y +
				dy +
				rise * (0.6 * t + 0.4 * t * t) +
				Math.min(0.87, rise * 0.32) * Math.abs(s) ** 6 * (1 - t) ** 2,
			b + (v - b) * t,
		];
		const n = detail ? 12 : 6,
			rows = detail ? 5 : 3;
		for (let i = 0; i < n; i++) {
			const l = (2 * i) / n - 1,
				h = (2 * (i + 1)) / n - 1;
			for (let m = 0; m < rows; m++) {
				const p = m / rows,
					q = (m + 1) / rows;
				f.face(paint, at(p, l), at(p, h), at(q, h), at(q, l));
				if (detail)
					f.face(
						beam,
						at(p, l, -0.14),
						at(q, l, -0.14),
						at(q, h, -0.14),
						at(p, h, -0.14),
					);
			}
			f.rod(paint, at(0, l, -0.08), at(0, h, -0.08), 0.2, 0.17);
			if (detail) f.rod(rust, at(0, l, -0.245), at(0, h, -0.245), 0.16, 0.17);
		}
		for (let m = 0; m < rows; m++)
			f.pole(paint, at(m / rows, 1, 0.09), at((m + 1) / rows, 1, 0.09), 0.28);
		if (!detail) continue;
		const count = Math.round((2 * a) / 0.29);
		for (let i = 1; i < count; i++) {
			const s = (2 * i) / count - 1;
			const [x, h, z] = at(0, s);
			f.prop("tile", [x, h - 0.05, z + 0.127]);
			f.rod(wood, [x, h - 0.3, z], [x, y - 0.18, z - 0.96], 0.115, 0.118);
		}
		f.pole(
			paint,
			at(0.135, 1, 0.12),
			[a + 0.35, at(0, 1)[1] + 0.38, b + 0.35],
			0.174,
		);
	}
	const top = y + rise;
	k.block(paint, 0, top + 0.13, 0, r * 2 + 0.4, 0.36, 0.39);
	for (const i of sides) {
		const f = k.local(i * r, top, 0);
		f.block(paint, 0, 0.35, 0, 0.5, 0.54, 0.43);
		f.rod(paint, [0.07 * i, 0.39, 0], [0.31 * i, 0.99, 0], 0.38, 0.41);
		f.rod(paint, [0.28 * i, 0.91, 0], [-0.24 * i, 1.32, 0], 0.25, 0.28);
		f.pole(gold, [0, 0.38, 0.215], [0, 0.38, 0.25], 0.21);
	}
}
export function rails(k: Kit, w: number, c: Of = red) {
	const n = Math.ceil(w / 0.24);
	for (let i = 0; i <= n; i++) {
		const x = w * (i / n - 0.5),
			post = i % 5 === 0 || i === n;
		k.block(
			c,
			x,
			0.45,
			0,
			post ? 0.12 : 0.05,
			post ? 1.04 : 0.66,
			post ? 0.12 : 0.05,
		);
		if (post) k.block(gold, x, 1, 0, 0.14, 0.065, 0.14);
	}
	for (const y of [0.15, 0.78, 0.88]) k.block(c, 0, y, 0, w + 0.12, 0.084, 0.1);
}
export function lantern(k: Kit, x: number, y: number, z: number, warm = true) {
	const f = k.local(x, y, z),
		paper = dye(warm ? 0xb2442d : 0xe1bc80, "lamp");
	f.pole(beam, [0, 0, 0], [0, -0.21, 0], 0.03);
	f.lathe(
		paper,
		[0, -0.48, 0],
		[
			[0.135, -0.29],
			[0.224, -0.2],
			[0.26, -0.085],
			[0.26, 0.085],
			[0.224, 0.2],
			[0.135, 0.29],
		],
		18,
	);
	for (const s of sides)
		f.lathe(
			gold,
			[0, -0.48, 0],
			[
				[0, s * 0.328],
				[0.145, s * 0.328],
				[0.149, s * 0.27],
			],
			16,
		);
	for (let i = 0; i < 12; i++) {
		const r = f.local(0, -0.48, 0, (i * Math.PI) / 6);
		for (const s of sides)
			r.rod(rust, [0, s * 0.27, 0.157], [0, 0, 0.282], 0.014);
	}
	f.lathe(
		red,
		[0, -1.04, 0],
		[
			[0.061, 0],
			[0.02, 0.245],
		],
		8,
	);
}
export function pennant(k: Kit, h: number, cloth: Of) {
	k.pole(beam, [0, 0, 0], [0, h, 0], 0.102);
	k.pole(gold, [0, h, 0], [0, h + 0.26, 0], 0.15);
	k.pole(wood, [-0.12, h - 0.32, 0], [1.08, h - 0.32, 0], 0.065);
	for (let j = 0; j < 10; j++) {
		const p = (t: number, x: number): V => [
			x + 0.21 * t * t,
			h - 0.34 - 2.68 * t,
			0.18 * Math.sin(8 * t + x) * t,
		];
		const a = j / 10,
			b = (j + 1) / 10;
		k.face(
			j === 1 || j === 8 ? gold : cloth,
			p(a, 0.13),
			p(b, 0.13),
			p(b, 0.99),
			p(a, 0.99),
		);
	}
}
export function stairs(k: Kit, w: number, n: number) {
	for (let i = 0; i < n; i++)
		k.block(
			stone,
			0,
			(i + 1) * 0.08,
			(n - i - 0.5) * 0.36,
			w,
			(i + 1) * 0.16,
			0.36,
		);
}
export function hall(
	k: Kit,
	bays: number,
	depth: number,
	glazed: boolean,
	grand = false,
) {
	const pitch = grand ? 3.85 : 3.04,
		width = pitch * bays,
		eave = grand ? 6.25 : 4.18,
		d = depth / 2;
	const paint = glazed ? blue : red;
	k.block(lime, 0, eave / 2, -0.47, width - 0.62, eave, depth - 2.55);
	for (const i of sides) {
		const f = k.local(0, 0, 0, i === 1 ? 0 : Math.PI);
		for (let b = 0; b <= bays; b++) {
			const x = pitch * (b - bays / 2);
			column(f, x, d, 0, eave - 0.53, grand ? 0.5 : 0.34, red);
			f.block(blue, x, eave - 0.58, d, 1.42, 0.24, 1.66);
			f.block(beam, x, eave - 0.33, d, 0.24, 0.29, 2.13);
			for (const j of sides)
				f.rod(
					paint,
					[x, eave - 1.13, d],
					[x + j * 0.92, eave - 0.4, d + 0.42],
					0.17,
					0.18,
				);
		}
		f.block(paint, 0, eave - 0.4, d, width + 1.55, 0.45, 0.37);
		f.block(gold, 0, eave - 0.39, d + 0.193, width + 1.49, 0.044, 0.027);
		for (let b = 0; b < bays; b++) {
			const x = pitch * (b + 0.5 - bays / 2);
			const z = i === 1 ? d - 1.72 : d - 0.78;
			if (!x) doors(f.local(x, 0, z), pitch - 0.41, eave - 1.09);
			else {
				f.block(rust, x, (eave - 1) / 2, z, pitch - 0.17, eave - 1, 0.1);
				lattice(f, x, eave * 0.47, z + 0.067, pitch - 0.55, eave * 0.44);
			}
			f.block(beam, x + pitch * 0.5, eave * 0.5, z, 0.22, eave, 0.2);
		}
		for (const n of [-1, 0, 1])
			column(
				f,
				width / 2,
				(n * (d - 0.5)) / 2,
				0,
				eave - 0.52,
				grand ? 0.39 : 0.27,
			);
		f.block(paint, width / 2, eave - 0.39, 0, 0.39, 0.41, depth + 0.35);
	}
	if (grand) {
		k.block(blue, 0, eave - 0.79, d + 0.39, 3.1, 1.66, 0.22);
		for (const i of sides) {
			k.block(gold, 0, eave - 0.79 + i * 0.72, d + 0.51, 2.92, 0.057, 0.036);
			k.block(gold, i * 1.41, eave - 0.79, d + 0.51, 0.057, 1.45, 0.036);
			lantern(k, i * width * 0.32, eave - 0.64, d + 0.36);
		}
		k.plaque(0, eave - 0.79, d + 0.54, 2.52, 1.19, 6);
	}
	roofline(
		k,
		width + (grand ? 5 : 3.6),
		depth + (grand ? 5 : 3.6),
		eave,
		grand ? 4.27 : 2.55,
		glazed,
	);
}
export function palace(k: Kit, glazed: boolean) {
	k.block(stone, 0, 0.8, 0, 32, 1.6, 17.3);
	k.block(lime, 0, 1.53, 0, 32.27, 0.18, 17.52);
	stairs(k.local(0, 0, 8.74), 7.6, 10);
	for (const i of sides) {
		rails(k.local(i * 9.87, 1.62, 8.44), 11.93, stone);
		rails(k.local(i * 15.92, 1.62, 0, Math.PI / 2), 16.84, stone);
		for (const x of [4.5, 14.95])
			pennant(
				k.local(i * x, 1.62, 7.39),
				5.74,
				glazed ? indigo : dye(0xa3442c, "cloth", 3),
			);
	}
	hall(k.local(0, 1.62, 0), 7, 10, glazed, true);
}
export function pagoda(k: Kit, levels: number) {
	let y = 1;
	k.block(stone, 0, 0.5, 0, 12, 1, 12);
	for (let j = 0; j < levels; j++) {
		const w = 8.4 - j * 0.64,
			h = j ? 3.51 : 5.3;
		const f = k.local(0, y, 0);
		f.block(lime, 0, h * 0.5, 0, w, h, w);
		for (let i = 0; i < 4; i++) {
			const g = f.local(0, 0, 0, (i * Math.PI) / 2);
			for (const n of [-1.5, -0.5, 0.5, 1.5])
				g.block(red, (n * w) / 3, h * 0.5, w / 2, 0.234, h, 0.21);
			for (const n of [-1, 0, 1])
				lattice(g, (n * w) / 3, h * 0.47, w / 2, w * 0.205, h * 0.55);
			g.block(red, 0, h - 0.3, w / 2, w + 0.67, 0.41, 0.63);
			if (j) rails(g.local(0, 0, w / 2 + 0.49), w + 1);
		}
		roofline(f, w + 3.76, w + 3.76, h, 2.85, false, false);
		y += h + 1.23;
	}
	k.lathe(
		brass,
		[0, y + 1.57, 0],
		[
			[0.43, 0],
			[0.36, 0.83],
			[0.11, 3.98],
			[0, 4.64],
		],
		16,
	);
	for (let i = 0; i < 8; i++)
		k.lathe(
			tile,
			[0, y + 2 + i * 0.37, 0],
			[
				[0.83 - 0.067 * i, 0],
				[0.25, 0.16],
			],
			16,
		);
}
