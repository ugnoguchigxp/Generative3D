import { cityWalls } from "../rampart/sections";
import type { V } from "../../vector";
import type { Of } from "../../house/pieces";
import { sides } from "../han-market";
import { doors } from "../han-market/halls";
import {
	beam,
	brass,
	dark,
	dye,
	metal,
	red,
	stone,
	tile,
	wood,
	type Kit,
} from "../han-market/kit";
import { east, south, river, type Capital } from "./index";
import {
	brick,
	earth,
	hall,
	indigo,
	lantern,
	lime,
	pennant,
	rails,
	roofline,
} from "./timber";

function parapet(k: Kit, w: number, h: number, c: Of) {
	k.block(c, 0, h + 0.31, 0, w, 0.62, 0.63);
	const n = Math.round(w / 2.05);
	for (let j = 0; j < n; j++) {
		const x = w * ((j + 0.5) / n - 0.5);
		k.block(c, x, h + 0.977, 0, 1.2, 0.738, 0.62);
		k.block(tile, x, h + 1.38, 0, 1.258, 0.11, 0.68);
	}
}
export function curtain(k: Kit, w: number, d: number, h: number, c: Of) {
	k.block(c, 0, h / 2, 0, w, h, d);
	k.block(stone, 0, 0.38, 0, w, 0.76, d + 0.17);
	k.block(c === brick ? stone : wood, 0, h - 0.14, 0, w, 0.28, d + 0.18);
	parapet(k.local(0, 0, d / 2 - 0.28), w, h, c);
	k.block(c, 0, h + 0.34, -d / 2 + 0.21, w, 0.68, 0.42);
}
// Fill the spandrels to a horizontal parapet, leaving the barrel open at both ends.
export function arch(
	k: Kit,
	r: number,
	spring: number,
	rise: number,
	top: number,
	depth: number,
	c: Of,
) {
	const z = depth / 2,
		n = 24;
	const xy = (t: number, offset: number, front: number): V => [
		(r + offset) * Math.cos(t),
		spring + (rise + offset) * Math.sin(t),
		front,
	];
	for (let i = 0; i < n; i++) {
		const a = (i * Math.PI) / n,
			b = ((i + 1) * Math.PI) / n;
		k.face(c, xy(a, 0, -z), xy(b, 0, -z), xy(b, 0, z), xy(a, 0, z));
		for (const s of sides) {
			const l = xy(a, 0, z * s),
				h = xy(b, 0, z * s);
			k.face(c, l, [l[0], top, l[2]], [h[0], top, h[2]], h);
			const face = s * (z + 0.065);
			const paint = i % 3 ? stone : dye(0x857d71, "ashlar");
			k.face(
				paint,
				xy(a + 0.002, 0, face),
				xy(a + 0.002, 0.43, face),
				xy(b - 0.002, 0.43, face),
				xy(b - 0.002, 0, face),
			);
			k.face(paint, xy(a, 0, face), xy(b, 0, face), h, l);
		}
	}
	k.block(c, 0, top + 0.04, 0, r * 2, 0.08, depth);
}
// The metal straps and studs on the backs of the open leaves face the passage.
function bands(k: Kit, r: number, d: number) {
	for (const i of sides) {
		const f = k.local(i * (r - 0.129), 0, -d / 2 + 0.18, (-i * Math.PI) / 2);
		const w = r - 0.1;
		for (const y of [0.27, 1.39, 2.14, 3.29]) {
			f.block(metal, (i * w) / 2, y, 0.042, w, 0.158, 0.057);
			for (let j = 0; j < 7; j++) {
				const x = (i * w * (j + 0.42)) / 7;
				f.pole(brass, [x, y, 0.065], [x, y, 0.116], 0.076);
			}
		}
		for (const x of [0.054, w - 0.06])
			f.block(metal, i * x, 1.79, 0.028, 0.114, 3.56, 0.043);
	}
}
function gateway(
	k: Kit,
	w: number,
	d: number,
	h: number,
	flat: boolean,
	c: Of,
	ways = 1,
) {
	const r = ways > 1 ? 2.16 : 2.93;
	let start = -w / 2;
	for (let j = 0; j < ways; j++) {
		const x = (j - (ways - 1) * 0.5) * 6;
		k.block(c, (start + x - r) / 2, h / 2, 0, x - r - start, h, d);
		start = x + r;
		const f = k.local(x, 0, 0);
		if (flat) {
			f.block(c, 0, (h + 4.6) / 2, 0, r * 2, h - 4.6, d);
			for (const s of sides) {
				f.block(red, 0, 4.57, (s * d) / 2, 2 * r + 0.85, 0.44, 0.36);
				for (const i of sides)
					f.block(red, i * r, 2.26, (s * d) / 2, 0.38, 4.52, 0.34);
			}
		} else arch(f, r, 3.32, 2.36, h, d, c);
		// Swing each leaf against the inner reveal.
		doors(f.local(0, 0, -d / 2 + 0.18), 2 * r - 0.13, flat ? 4.32 : 3.56, true);
		if (!flat) bands(f, r, d);
		for (const s of sides) {
			const g = f.local(0, 0, (s * d) / 2, s < 0 ? Math.PI : 0);
			for (const t of sides) {
				if (!flat) g.block(stone, (r + 0.21) * t, 1.67, 0.04, 0.42, 3.34, 0.16);
				g.block(stone, (r + 0.25) * t, 0.28, 0.08, 0.6, 0.56, 0.43);
			}
			if (!flat) {
				g.block(metal, 0, 5.85, 0.13, 6.38, 0.25, 0.23);
				if (d > 5) g.plaque(0, 6.46, 0.229, 2.74, 0.94, d > 8 ? 4 : 7);
				else {
					g.block(beam, 0, 6.8, 0.12, 5.9, 0.19, 0.29);
					for (const i of sides) {
						g.block(beam, i * 3.71, 4.9, 0.4, 0.149, 0.18, 1.1);
						lantern(g, i * 3.71, 4.88, 0.91);
					}
				}
				for (const i of sides) {
					g.block(metal, i * 3.09, 4.56, 0.08, 0.124, 2.87, 0.14);
				}
				g.block(stone, 0, 7.21, 0.08, w, 0.2, 0.2);
			}
		}
	}
	k.block(c, (start + w / 2) / 2, h / 2, 0, w / 2 - start, h, d);
	k.block(stone, 0, h + 0.13, 0, w + 0.25, 0.24, d + 0.27);
}
export function mainGate(k: Kit, p: Capital) {
	const { city } = p.values;
	const tang = city === "changan",
		ming = city === "nanjing",
		song = city === "kaifeng";
	const w = tang ? 37 : ming ? 31 : 22,
		h = ming ? 11.5 : 7.45,
		d = ming ? 9 : 7;
	gateway(
		k,
		w,
		d,
		h,
		!ming && !song,
		ming || song ? brick : earth,
		tang ? 5 : 1,
	);
	const f = k.local(0, h + 0.25, 0);
	for (const s of sides) {
		rails(f.local(0, 0, s * (d / 2 - 0.17)), w - 0.1, ming ? stone : red);
		for (const i of sides)
			pennant(
				f.local(i * (w / 2 - 0.76), 0, s * (d / 2 - 0.71), i > 0 ? Math.PI : 0),
				4.25,
				city === "shangdu" || city === "dadu"
					? indigo
					: dye(0xa4462f, "cloth", 3),
			);
	}
	hall(f, tang ? 9 : ming ? 7 : 5, 5.35, city === "dadu" || city === "shangdu");
	if (ming) {
		garrison(k);
		f.block(brick, 0, 5, 0, 16, 4, 4);
		hall(f.local(0, 6.22, 0), 5, 4.8, false);
	}
}
function garrison(k: Kit) {
	// Recessed guard bays facing into the first court.
	for (const j of [-3, -2, -1, 0, 1, 2, 3]) {
		const f = k.local(3.27 * j, 6.98, -4.84, Math.PI);
		arch(f, 1.149, 1.62, 1.13, 3.63, 0.68, brick);
		f.block(dark, 0, 1.43, -0.312, 2.3, 2.86, 0.06);
		for (const s of sides)
			f.block(brick, 1.391 * s, 1.82, 0, 0.485, 3.64, 0.68);
		for (let n = -4; n <= 4; n++)
			f.block(metal, n * 0.234, 1.21, -0.225, 0.076, 2.42, 0.081);
	}
	k.block(stone, 0, 6.88, -4.88, 25.2, 0.23, 1.28);
	k.block(stone, 0, 10.68, -4.88, 25.2, 0.23, 1.28);
	for (const i of sides) {
		const f = k.local(0, 0, i * 4.52, i < 0 ? Math.PI : 0);
		// Stop the foot course before the passage.
		for (const s of sides) {
			f.block(brick, s * 14.78, 5.68, 0.11, 1.24, 11.39, 0.36);
			f.block(stone, s * 14.78, 11.32, 0.15, 1.51, 0.32, 0.48);
			if (i > 0)
				for (let j = 0; j < 3; j++) {
					const x = s * (5.15 + 3.46 * j);
					f.block(stone, x, 8.58, 0.15, 1.44, 1.84, 0.21);
					f.block(dark, x, 8.57, 0.269, 0.48, 1.22, 0.06);
					f.block(stone, x, 7.59, 0.18, 1.81, 0.22, 0.54);
				}
			f.block(stone, s * 8.94, 0.48, 0.19, 11.4, 0.96, 0.34);
		}
	}
}
export function outerWall({ values: { city }, water }: Capital) {
	const w = city === "changan" ? 37 : city === "nanjing" ? 31 : 22;
	return cityWalls(
		2 * east,
		2 * south,
		[
			{ at: [0, south], width: w },
			...(water
				? sides.map((i) => ({ at: [i * east, 0] as const, width: 2 * river }))
				: []),
		],
		2.9,
	);
}
export function enclosure(k: Kit, p: Capital, plan = outerWall(p)) {
	const { city } = p.values,
		ming = city === "nanjing";
	const c = ming ? brick : earth,
		h = ming ? 9 : 6.54;
	const draw = (f: Kit, { from, to }: (typeof plan.south.runs)[number]) => {
		const x = (from + to) / 2;
		curtain(x ? f.local(x, 0, 0) : f, to - from, 5.8, h, c);
	};
	const face = ({ x, z, turn }: typeof plan.south) => k.local(x, 0, z, turn);
	for (const [i, side] of [plan.west, plan.east].entries()) {
		draw(face(plan.south), plan.south.runs[i]!);
		const f = face(side);
		for (const run of side.runs) draw(f, run);
		if (p.water) {
			for (const i of sides)
				f.block(brick, i * 7.5, (h - 2) / 2, 0, 5, h + 2, 5.8);
			arch(f, 5, 1.5, 3.45, h, 5.8, brick);
			parapet(f.local(0, 0, 2.67), 20, h, brick);
		}
	}
	draw(face(plan.north), plan.north.runs[0]!);
	if (ming) {
		// Three courts bounded by the four successive cross walls.
		for (const s of sides)
			curtain(
				k.local(14 * s, 0, 55.25, (s * Math.PI) / 2),
				44.5,
				4.75,
				8,
				brick,
			);
		for (const z of p.gates.slice(1)) {
			const f = k.local(0, 0, z);
			gateway(f, 23.26, 4.5, 8, false, brick);
			for (const i of sides)
				parapet(f.local(0, 0, i * 1.91), 23.26, 8.25, brick);
			f.block(wood, 0, 9.72, 0, 7.9, 3, 3);
			for (const i of sides)
				for (const x of [-3, -1, 1, 3])
					f.block(red, x, 9.72, i * 1.5, 0.23, 3, 0.23);
			roofline(f, 10, 5.8, 11.25, 1.83, false, false);
		}
	}
	if (city === "shangdu") {
		for (const [z, half] of [
			[-12, 60],
			[-42, 36],
		] as const) {
			const m = z === -12 ? 5.4 : 6.1;
			for (const s of sides) {
				curtain(k.local((s * (half + 8)) / 2, 0, z), half - 8, 3.2, m, stone);
				curtain(
					k.local(half * s, 0, (z - 78) / 2, (s * Math.PI) / 2),
					78 + z,
					3.2,
					m,
					stone,
				);
			}
			gateway(k.local(0, 0, z), 16, 4, m, true, brick);
			hall(k.local(0, m + 0.25, z), 3, 4.1, true);
		}
	}
}
export function ward(k: Kit, w: number, h = 3.45) {
	k.block(lime, 0, h / 2, 0, w, h, 0.56);
	k.block(stone, 0, 0.26, 0, w, 0.52, 0.69);
	k.block(beam, 0, h - 0.08, 0, w, 0.15, 0.71);
	for (const s of sides)
		k.rod(tile, [w / 2, h + 0.35, 0], [w / 2, h, 0.56 * s], 0.145, 0.145);
	k.block(tile, 0, h + 0.11, 0, w, 0.22, 1.04);
	k.block(tile, 0, h + 0.27, 0, w, 0.16, 0.45);
	for (let x = 2; x < w; x += 4)
		k.block(lime, x - w / 2, (h - 0.12) / 2, 0, 0.56, h - 0.12, 0.77);
}
export function wardGate(k: Kit) {
	for (const s of sides) {
		k.block(red, 2.88 * s, 1.96, 0, 0.42, 3.92, 2.8);
		k.block(beam, 0, 3.85, s * 1.29, 6.83, 0.36, 0.39);
		k.block(red, 0, 3.45, s * 1.29, 6.24, 0.38, 0.35);
	}
	doors(k.local(0, 0, -1.29), 5.27, 3.19, true);
	roofline(k, 9.44, 5.86, 4.15, 2);
}
