import { sides } from "../han-market";
import {
	beam,
	brass,
	cedar,
	dark,
	dye,
	metal,
	red,
	rope,
	rust,
	stone,
	tile,
	wood,
	column,
	type Kit,
} from "../han-market/kit";
import { lattice, doors } from "../han-market/halls";
import { basket, load } from "../han-market/work";
import { bale, bolts, cover, serve } from "../han-market/wares";
import {
	blue,
	brick,
	gold,
	indigo,
	lantern,
	lime,
	rails,
	roofline,
} from "./timber";

const silk = [
	indigo,
	dye(0x98473d, "cloth", 3),
	dye(0xc6a473, "cloth"),
	dye(0x537264, "cloth", 1),
	dye(0x995539, "cloth", 17),
];
const fabric = (n: number) => silk[n % silk.length]!;
export function counter(k: Kit, trade: number) {
	k.block(cedar, 0, 0.795, 0, 2.76, 0.105, 0.84);
	for (const i of sides) {
		for (const j of sides)
			k.block(beam, i * 1.21, 0.4, j * 0.32, 0.096, 0.8, 0.105);
		k.block(wood, 0, 0.46, i * 0.32, 2.43, 0.35, 0.064);
		k.block(beam, 0, 0.12, i * 0.32, 2.42, 0.076, 0.068);
	}
	const y = 0.848;
	if (trade === 0) {
		k.prop("jar", [0, y, -0.12]);
		k.prop("ewer", [0.91, y, 0.07], 0.32);
		k.prop("ewer", [-0.89, y, 0.08], -0.28);
		serve(k.local(0, 0, -1.42), y);
		for (const s of sides) {
			k.prop("jar", [0.32 * s, 0, 0.63]);
			cover(k, 0.32 * s, 0, 0.63, fabric(1));
		}
	} else if (trade === 1) {
		for (let j = -2; j <= 2; j++) bale(k, j * 0.51, y, -0.13, 1.08);
		basket(k.local(-0.63, 0, 0.63), 0.34, true);
		basket(k.local(0.23, 0, 0.69), 0.31);
	} else if (trade === 2) {
		bolts(k.local(0, 0, -1.47), 1, fabric, y);
		bolts(k.local(0, 0, -1.47), 3, fabric, y + 0.218);
		for (let i = -2; i <= 2; i++)
			k.block(fabric(i + 4), i * 0.48, 0.58, 0.441, 0.395, 0.525, 0.013);
	} else {
		for (let j = -3; j <= 3; j++) {
			k.prop("ewer", [j * 0.344, y, -0.21], 0.3 * j);
			const c = dye(j % 2 ? 0x9cae98 : 0x759383, "paint");
			for (let n = 0; n < 1 + ((j + 3) % 3); n++)
				k.lathe(
					c,
					[j * 0.36, y + 0.061 * n, 0.171],
					[
						[0.063, 0],
						[0.067, 0.021],
						[0.135, 0.095],
						[0.124, 0.101],
						[0.058, 0.044],
						[0, 0.036],
					],
					18,
				);
		}
		load(k.local(0.3, 0, 0.89));
	}
}
function awning(k: Kit, w: number, y: number, pattern: number) {
	const n = Math.ceil(w / 0.57);
	for (let i = 0; i < n; i++) {
		const a = w * (i / n - 0.5),
			b = a + w / n;
		const c = i % 3 === 0 ? fabric(2) : fabric(pattern);
		k.face(c, [a, y, 0], [a, y - 0.5, 1.57], [b, y - 0.5, 1.57], [b, y, 0]);
		k.face(
			c,
			[a, y - 0.5, 1.57],
			[a, y - 0.73, 1.58],
			[b, y - 0.73, 1.58],
			[b, y - 0.5, 1.57],
		);
	}
	for (const s of sides) {
		const x = s * (w / 2 - 0.101);
		k.pole(wood, [x, 0, 1.48], [x, y - 0.44, 1.48], 0.081);
		k.rod(wood, [x, y - 0.05, 0], [x, y - 0.561, 1.62], 0.064);
	}
	k.block(beam, 0, y - 0.57, 1.49, w + 0.15, 0.069, 0.088);
}
export function shop(
	k: Kit,
	w: number,
	style: number,
	ming: boolean,
	detached = false,
) {
	const two = style % 3 !== 0,
		h = 3.47 + (style % 4) * 0.146,
		top = h + (two ? 2.72 : 0);
	const paint = ming ? dark : style % 2 ? rust : wood;
	const wall = style % 2 || ming ? lime : dye(0xcbb48b, "plaster");
	k.block(stone, 0, 0.108, -3, w - 0.11, 0.216, 6.38);
	k.block(wall, 0, top / 2, -5.83, w - 0.12, top, 0.28);
	k.block(dark, 0, h / 2, -3.4, w - 0.26, h, 1.72);
	k.block(beam, 0, h - 0.14, -3, w - 0.03, 0.3, 6.62);
	for (const s of sides) {
		k.block(wall, s * (w / 2 - 0.17), top / 2, -2.95, 0.23, top, 5.87);
		column(k, s * (w / 2 - 0.32), 0.02, 0.21, h - 0.32, 0.235, paint);
		lattice(k, s * (w / 2 - 0.91), 1.66, -0.47, 1.05, 1.67);
		k.block(paint, s * (w / 2 - 0.91), 0.495, -0.5, 1.22, 0.64, 0.147);
		const f = k.local(s * (w / 2 - 0.104), 0, 0);
		if (ming) {
			// Stepped fire walls stand proud of the roof, with individual coping tiles.
			for (let j = 0; j < 5; j++) {
				const y = top + 1.02 + 0.71 * (2 - Math.abs(j - 2));
				f.block(
					lime,
					0,
					(top + y) / 2 - 0.1,
					-0.2 - j * 1.38,
					0.19,
					y - top + 0.2,
					1.38,
				);
				f.block(tile, 0, y, -0.2 - j * 1.38, 0.39, 0.14, 1.45);
				f.block(tile, 0, y + 0.09, -0.2 - j * 1.38, 0.18, 0.11, 1.42);
			}
		}
	}
	if (two) {
		k.block(wall, 0, h + 1.31, -3.31, w - 0.16, 2.68, 5.34);
		k.block(beam, 0, h, -0.03, w - 0.1, 0.16, 1.92);
		const n = w > 6 ? 4 : 3;
		for (let i = 0; i < n; i++) {
			const x = w * ((i + 0.5) / n - 0.5);
			lattice(k, x, h + 1.27, -0.57, w / n - 0.41, 1.65);
			k.block(
				paint,
				x + (0.5 * w) / n - 0.08,
				h + 1.34,
				-0.49,
				0.156,
				2.67,
				0.188,
			);
		}
		rails(k.local(0, h + 0.04, 0.79), w - 0.39, paint);
		for (const i of sides) {
			column(k, i * (w / 2 - 0.32), 0.75, h + 0.06, top - 0.24, 0.184, paint);
			k.rod(
				beam,
				[i * (w / 2 - 0.32), h - 1.23, 0],
				[i * (w / 2 - 0.32), h - 0.14, 0.9],
				0.133,
			);
		}
		k.block(paint, 0, top - 0.18, 0.66, w - 0.04, 0.3, 0.36);
	}
	// A party wall on the lot line lets adjacent roofs rise independently.
	const ridge = top + (ming ? 1.94 : 1.65);
	if (detached) {
		// Close the gables between the walls and the two pitches, leaving the eaves free.
		const half = w / 2 - 0.063;
		for (const s of sides) {
			const edge = s > 0 ? 0 : -5.96;
			const eave = s > 0 ? 1.3 : -6.67;
			const y = top + ((ridge - top) * (eave - edge)) / (eave + 3);
			k.face(
				wall,
				[-half, top, edge],
				[half, top, edge],
				[half, y, edge],
				[-half, y, edge],
			);
			if (!ming)
				for (const x of [-half, half])
					k.face(
						wall,
						[x, top, edge],
						[x, top, -3],
						[x, ridge, -3],
						[x, y, edge],
					);
		}
	}
	for (const s of sides) {
		const z = s > 0 ? 1.3 : -6.67;
		k.face(
			tile,
			[-w / 2 + 0.045, top, z],
			[w / 2 - 0.045, top, z],
			[w / 2 - 0.045, ridge, -3],
			[-w / 2 + 0.045, ridge, -3],
		);
		k.block(tile, 0, top - 0.07, z, w - 0.045, 0.174, 0.16);
		for (let x = 0.17 - w / 2; x < w / 2; x += 0.308) {
			k.pole(tile, [x, top, z], [x, ridge, -3], 0.104, 6);
			if (s > 0)
				k.rod(
					beam,
					[x, top - 0.185, z],
					[x, top - 0.03, z - 0.92],
					0.086,
					0.13,
				);
		}
	}
	k.block(tile, 0, ridge + 0.056, -3, w, 0.22, 0.29);
	k.block(beam, 0, h - 0.39, 0.08, w, 0.24, 0.28);
	if (style % 3 !== 1) awning(k, w - 0.76, h - 0.43, style);
	else
		for (const s of sides) lantern(k, s * (w / 2 - 0.62), h - 0.38, 0.51, ming);
	for (let j = 0; j < 3; j++) {
		k.block(wood, 0, 0.83 + j * 0.56, -2.18, w - 1, 0.081, 0.65);
		for (let n = -3; n <= 3; n++)
			if ((n + style + j) % 3 !== 0) {
				if (style % 3 === 0)
					k.block(
						fabric(style + j + 2),
						n * 0.58,
						1 + j * 0.56,
						-2.14,
						0.49,
						0.26,
						0.51,
					);
				else
					k.prop(
						j % 2 ? "ewer" : "jar",
						[n * 0.59, 0.871 + j * 0.56, -2.11],
						n * 0.37,
					);
			}
	}
}
export function sign(k: Kit, trade: number) {
	k.block(beam, 0, 2.73, 0.66, 0.075, 0.094, 1.78);
	for (const i of sides) {
		k.block(rope, 0, 2.62, 1.12 + i * 0.259, 0.018, 0.25, 0.018);
		k.local(i * 0.04, 0, 1.12, (i * Math.PI) / 2).plaque(
			0,
			2.16,
			0,
			0.59,
			0.75,
			trade,
		);
	}
}
export function lane(k: Kit, w: number, style: number, detached = false) {
	k.block(brick, 0, 1.55, -0.28, w, 3.1, 0.56);
	k.block(tile, 0, 3.18, -0.28, w, 0.22, 0.8);
	k.block(tile, 0, 3.32, -0.28, w, 0.16, 0.33);
	k.block(stone, 0, 0.23, 0, w, 0.46, 0.15);
	const f = k.local(style % 2 ? -1.12 : 1.12, 0, 0);
	const off = style % 2 ? 1.79 : -1.79;
	if (style === 1 || style === 4) {
		lattice(k, off, 1.65, 0.05, 1.23, 1.11);
		k.block(stone, off, 1.07, 0.08, 1.52, 0.114, 0.316);
		basket(k.local(off, 0, 0.43));
	}
	if (style === 0 || style === 2) {
		k.block(beam, off, 2.93, 0.26, 0.114, 0.104, 0.75);
		lantern(k, off, 2.91, 0.55, false);
		k.prop("jar", [off, 0, 0.44]);
		k.prop("jar", [off + 0.37, 0, 0.74]);
	}
	if (style === 3) load(k.local(off, 0, 0.49));

	f.block(stone, 0, 0.12, 0.27, 3.4, 0.24, 0.82);
	doors(f.local(0, 0.24, 0.097), 2.48, 2.7);
	for (const i of sides) column(f, i * 1.44, 0.34, 0.24, 3.12, 0.24);
	if (style % 3 === 1) roofline(f, 3.71, 2.54, 3.34, 0.78, false, false);
	else {
		f.block(beam, 0, 3.16, 0.31, 3.45, 0.28, 0.49);
		for (const s of sides)
			f.rod(tile, [0, 3.76, 0], [0, 3.36, s * 1.12], 3.67, 0.19);
		f.block(tile, 0, 3.79, 0, 3.86, 0.28, 0.33);
	}
	k.block(lime, 0, 1.8, -5, w - 1, 3.6, 5);
	if (detached)
		for (const s of sides) {
			const x = s * (w / 2 - 0.62);
			k.block(brick, x, 1.18, -1.53, 0.24, 2.36, 1.94);
			k.block(tile, x, 2.39, -1.53, 0.33, 0.14, 1.94);
		}
	roofline(k.local(0, 0, -5), w - 0.43, 6.1, 3.67, 1.68, false, false);
}
export function archway(k: Kit, ming: boolean) {
	const paint = ming ? red : blue;
	for (const s of sides)
		for (const n of [3.38, 6.29]) {
			const f = k.local(n * s, 0, 0);
			f.block(stone, 0, 0.39, 0, 0.97, 0.78, 1.23);
			f.pole(paint, [0, 0.74, 0], [0, n < 4 ? 7.71 : 5.27, 0], 0.415, 12);
			for (const i of sides)
				f.rod(beam, [0, 0.54, i * 0.59], [0, 2.06, 0], 0.152);
		}
	for (const i of [-1, 0, 1]) {
		const f = k.local(i * 4.84, 0, 0),
			h = i ? 4.85 : 6.64,
			w = i ? 3.42 : 7.18;
		f.block(blue, 0, h - 0.84, 0, w, 1.27, 0.29);
		for (const y of [h - 1.46, h - 0.74, h - 0.175])
			f.block(paint, 0, y, 0, w + 0.34, 0.151, 0.42);
		for (const s of sides) {
			f.block(gold, 0, h - 0.32, s * 0.166, w, 0.056, 0.074);
			for (const j of sides) {
				f.rod(
					gold,
					[j * w * 0.41, h - 2.31, 0],
					[j * w * 0.26, h - 1.51, 0],
					0.135,
				);
				lantern(f, j * w * 0.26, h - 1.48, s * 0.32, ming);
			}
		}
		for (let j = -2; j <= 2; j++)
			f.block(wood, j * w * 0.18, h - 0.17, 0, 0.23, 0.42, 1.66);
		roofline(f, w + 0.85, 3.31, h + 0.16, i ? 1.03 : 1.67, ming, false);
	}
	if (!ming) k.plaque(0, 5.82, 0.254, 2.7, 1.15, 5);
	if (!ming)
		for (const i of sides) {
			const f = k.local(3.39 * i, 0, 0.42);
			f.block(metal, 0, 4.96, 0, 0.2, 0.27, 0.2);
			for (let n = 0; n < 4; n++)
				lantern(f, 0, 4.88 - 1.04 * n, 0, n % 2 === 0);
			f.block(brass, 0, 5.15, 0, 0.34, 0.13, 0.44);
		}
}
