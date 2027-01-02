import {
	bar,
	corner,
	point,
	quad,
	toned,
	turned,
	within,
	type Frame,
	type Of,
	type Rgb,
} from "../house/pieces";
import { randomOf } from "../random";
import type { V } from "../vector";
import type { Site } from "./index";
import type { Lot } from "./lots";
import { iron, oak, stone, tools, type Drawing } from "./details";

export const trades = [
	["BÄCKEREI", "APOTHEKE", "OBST", "BÜCHER"],
	["BOULANGERIE", "APOTHICAIRE", "FRUITS", "LIBRAIRIE"],
	["PANADERÍA", "BOTICA", "FRUTAS", "LIBRERÍA"],
	["BAKER", "APOTHECARY", "FRUITERER", "BOOKSELLER"],
	["BAKKER", "APOTHEEK", "FRUIT", "BOEKEN"],
	["PÉKSÉG", "PATIKA", "GYÜMÖLCS", "KÖNYVEK"],
];
const language = {
	vienna: 0,
	paris: 1,
	madrid: 2,
	london: 3,
	amsterdam: 4,
	budapest: 5,
};
const coats: Rgb[] = [
	[0.36, 0.138, 0.094],
	[0.09, 0.275, 0.224],
	[0.126, 0.215, 0.304],
	[0.43, 0.257, 0.123],
	[0.246, 0.142, 0.153],
	[0.245, 0.308, 0.168],
];
const trim: Record<Site["region"], number[]> = {
	london: [1, 4, 2],
	paris: [2, 1, 3],
	vienna: [4, 5, 0],
	budapest: [3, 1, 4],
	madrid: [0, 3, 5],
	amsterdam: [1, 2, 0],
};
const brass: Of = { stuff: "iron", tint: [0.75, 0.535, 0.228] };
const walnut: Of = { stuff: "old-wood", tint: [0.42, 0.251, 0.147] };
const dark: Of = { stuff: "planks", tint: [0.154, 0.087, 0.061] };
const wax: Of = { stuff: "lamp", tint: [0.99, 0.76, 0.43], seed: 253 };

// Keep the choice independent of detail and of the order lots arrive in.
export function isShop(
	{ district, bend, quarter }: Site,
	{ role, key, width, depth, turn, garden }: Lot,
) {
	if (
		garden ||
		(role !== "shop" && role !== "house") ||
		width < 3.7 ||
		depth < 3 ||
		(!bend && Math.abs(Math.sin(turn)) > 0.1)
	)
		return false;
	const chance = {
		row: 0.69,
		lane: 0.44,
		avenue: 0.54,
		square: 0.71,
		fork: 0.69,
		bend: 0.27,
		garden: 0.12,
		edge: 0.49,
		court: 0.12,
	};
	const density =
		quarter === "homes" ? 0.29 : quarter === "shops" ? 1.32 : 0.75;
	return role === "shop" || randomOf(key, 318)() < chance[district] * density;
}

export function lantern(
	draw: Drawing,
	f: Frame,
	x: number,
	y: number,
	z: number,
) {
	const out = draw.shape;
	const { box } = tools(out, f);
	// Wall plate, triangular stay, collar, glass, four mullions and a vented cap.
	box(x, y + 0.04, z + 0.04, 0.101, 0.45, 0.07, iron);
	box(x, y + 0.4, z + 0.52, 0.055, 0.045, 0.52, iron);
	bar(
		out,
		f,
		[x, y + 0.105, z + 0.03],
		[x, y + 0.42, z + 0.36],
		0.037,
		0.037,
		iron,
	);
	const foot: V = [x, y, z + 0.416];
	turned(
		out,
		f,
		foot,
		[
			[0.013, -0.24],
			[0.178, -0.177],
			[0.174, -0.14],
			[0.109, -0.13],
		],
		iron,
		8,
	);
	for (let i = 0; i < 4; i++) {
		const plane = within(f, foot, (i * Math.PI) / 2);
		panel(draw, within(plane, [0, 0.01, 0.107]), 0.214, 0.304, wax);
	}
	for (const side of [-1, 1])
		for (const a of [-1, 1])
			box(
				x + side * 0.107,
				y - 0.145,
				z + 0.425 + a * 0.105,
				0.018,
				0.31,
				0.018,
				iron,
			);
	turned(
		out,
		f,
		foot,
		[
			[0.193, 0.145],
			[0.194, 0.18],
			[0.07, 0.29],
			[0.058, 0.36],
			[0.02, 0.37],
			[0.02, 0.41],
		],
		iron,
		8,
	);
	box(x, y - 0.02, z + 0.533, 0.23, 0.017, 0.235, brass);
	draw.lamps.push(point(f, [x, y, z + 0.5]));
}

function label(
	draw: Drawing,
	f: Frame,
	w: number,
	h: number,
	no: number,
	coat: Of,
) {
	panel(draw, f, w, h, { stuff: "lettered", seed: no, tint: coat.tint });
}
function panel(draw: Drawing, f: Frame, w: number, h: number, of: Of) {
	const sheet = draw.trim;
	const a = sheet.position.length / 3;
	for (const [x, y] of [
		[0, 0],
		[1, 0],
		[1, 1],
		[0, 1],
	] as const)
		corner(sheet, f, [(x - 0.5) * w, (y - 0.5) * h, 0], [0, 0, 1], of, [x, y]);
	sheet.index.push(a, a + 1, a + 2, a, a + 2, a + 3);
}

function guild(
	draw: Drawing,
	f: Frame,
	x: number,
	trade: number,
	coat: Of,
	reach: number,
) {
	const out = draw.shape;
	const { box } = tools(out, f);
	const width = reach - 0.38;
	const mid = reach - width / 2 - 0.08;
	box(x, 2.48, 0.13, 0.12, 0.83, 0.14, iron);
	box(x, 3.12, reach + 0.056, 0.056, 0.067, reach, iron);
	bar(out, f, [x, 2.68, 0.12], [x, 3.15, 0.54], 0.05, 0.05, iron);
	for (const d of [-1, 1]) {
		box(x, 2.92, mid + d * width * 0.337, 0.031, 0.22, 0.034, brass);
		box(x, 2.166, mid + d * (width * 0.5) + 0.02, 0.11, 0.768, 0.044, brass);
		box(
			x,
			2.16 + (d + 1) * 0.37,
			reach - 0.03,
			0.117,
			0.039,
			width + 0.1,
			brass,
		);
		label(
			draw,
			within(f, [x + d * 0.052, 2.55, mid], (d * Math.PI) / 2),
			width,
			0.71,
			4 * trades.length + trade,
			coat,
		);
	}
	box(x, 2.185, reach - 0.08, 0.098, 0.73, width, walnut);
	turned(
		out,
		f,
		[x, 3.14, reach + 0.02],
		[
			[0, -0.084],
			[0.066, -0.036],
			[0.066, 0.036],
			[0, 0.084],
		],
		brass,
		7,
	);
}

function canopy(
	draw: Drawing,
	f: Frame,
	mid: number,
	w: number,
	outside: number,
	tint: Rgb,
	early: boolean,
) {
	const out = draw.shape;
	const { box } = tools(out, f);
	const l = mid - w / 2,
		r = mid + w / 2;
	const cloth: Of = early
		? { stuff: "planks", tint: walnut.tint }
		: { stuff: "cloth", tint: toned(tint, 1.29) };
	const height = early ? 2.43 : 2.36;
	quad(
		out,
		f,
		[
			[l, height, outside],
			[r, height, outside],
			[r, 2.72, 0.112],
			[l, 2.72, 0.112],
		],
		cloth,
		{ from: [l, 0] },
	);
	box(
		mid,
		height - 0.055,
		outside - 0.009,
		w + 0.086,
		0.075,
		0.075,
		early ? oak : brass,
	);
	for (const side of [-1, 1]) {
		const x = mid + side * (w / 2 - 0.12);
		bar(
			out,
			f,
			[x, 1.92, 0.08],
			[x, height - 0.04, outside - 0.06],
			0.048,
			0.055,
			early ? oak : iron,
		);
		bar(
			out,
			f,
			[x, height - 0.04, outside - 0.06],
			[x, 2.69, 0.08],
			0.053,
			0.07,
			oak,
		);
	}
	if (early) return;
	// A scallop along the bottom of every half stripe.
	const count = Math.ceil(w / 0.22);
	for (let j = 0; j <= count * 4; j++) {
		const x = l + (w * j) / (count * 4),
			y = height - 0.091 - 0.082 * Math.sin((Math.PI * (j % 4)) / 4);
		const k = corner(out, f, [x, y, outside + 0.006], [0, 0, 1], cloth, [x, y]);
		corner(out, f, [x, height, outside + 0.006], [0, 0, 1], cloth, [x, height]);
		if (j) out.index.push(k - 2, k, k + 1, k - 2, k + 1, k - 1);
	}
}
// Keep a little shelf showing between crates. Only the fruit at the
// front and on top needs a stalk.
function fruitBox(draw: Drawing, f: Frame, key: number, width: number) {
	const out = draw.shape;
	const r = randomOf(key, 624);
	const n = Math.max(1, Math.floor(width / 0.67));
	const span = width / n;
	const sorts: Rgb[] = [
		[0.629, 0.127, 0.067],
		[0.587, 0.624, 0.189],
		[0.863, 0.426, 0.131],
		[0.399, 0.205, 0.178],
	];
	for (let i = 0; i < n; i++) {
		const a = within(f, [(i + 0.5 - n / 2) * span, 0, 0], (r() - 0.5) * 0.098);
		const { box } = tools(out, a);
		const w = Math.max(0.17, span - 0.047);
		const tint = sorts[Math.floor(r() * sorts.length)]!;
		const timber: Of = {
			stuff: "old-boards",
			tint: [0.625, 0.424, 0.224],
			seed: key % 256,
		};
		box(0, 0, 0.17, w, 0.032, 0.363, timber, "d");
		for (const s of [-1, 1]) {
			box(s * (w / 2 - 0.014), 0.027, 0.17, 0.026, 0.163, 0.363, timber);
			for (const y of [0.027, 0.102])
				box(0, y, s * 0.175, w, 0.049, 0.021, timber);
		}
		const count = Math.max(1, Math.floor((w - 0.052) / 0.148));
		const spacing = (w - 0.052) / count;
		const full = r() > 0.34;
		for (let j = 0; j < (full ? 3 : 2); j++) {
			const top = j === 2;
			for (let k = 0; k < count - (top ? 1 : 0); k++) {
				if (top && r() < 0.23) continue;
				const x = (k + (top ? 1 : 0.5) - count / 2) * spacing;
				const z = top ? -0.02 : j * 0.155 - 0.096;
				const y = top ? 0.139 : 0.034;
				const radius = Math.min(0.078, spacing * 0.478) * (0.846 + 0.152 * r());
				const of: Of = { stuff: "paint", tint: toned(tint, 0.81 + 0.36 * r()) };
				turned(
					out,
					a,
					[x, y, z],
					[
						[radius * 0.61, 0],
						[radius, radius],
						[radius * 0.64, radius * 1.81],
						[0, radius * 1.61],
					],
					of,
					7,
				);
				if (j && r() > 0.47)
					bar(
						out,
						a,
						[x, y + radius * 1.58, z],
						[x + 0.019, y + radius * 2.04, z],
						0.009,
						0.009,
						oak,
					);
			}
		}
	}
}

export function goods(
	draw: Drawing,
	f: Frame,
	key: number,
	trade: number,
	x: number,
	y: number,
	z: number,
	w: number,
) {
	const out = draw.shape;
	const { box } = tools(out, f);
	if (trade === 2) {
		fruitBox(draw, within(f, [x, y, z]), key, w);
		return;
	}
	const r = randomOf(key, 66);
	const count = Math.min(
		22,
		Math.max(2, Math.floor(w / [0.37, 0.205, 0.21, 0.113][trade]!)),
	);
	const beside = w / count;
	for (let j = 0; j < count; j++) {
		const at = x + (j + 0.5 - count / 2) * beside;
		const tint = coats[Math.floor(r() * coats.length)]!;
		const tall = 0.235 + r() * 0.107;
		if (count > 4 && j > 0 && j + 1 < count && r() < 0.12) continue;
		if (trade === 3) {
			// A short pile of closed volumes, with staggered covers and cream page edges.
			if (j + 2 < count && r() < 0.247) {
				const stack = 2 + Math.floor(r() * 3);
				for (let k = 0; k < stack; k++) {
					const v = within(
						f,
						[at + beside, y + 0.074 * k, z],
						0.31 * (r() - 0.5),
					);
					const { box } = tools(out, v);
					const cover: Of = {
						stuff: "paint",
						tint: coats[Math.floor(r() * coats.length)]!,
					};
					const wide = beside * 2.58;
					box(0, 0, 0.104, wide, 0.074, 0.214, cover, "bd");
					box(
						0,
						0.01,
						0.106,
						wide - 0.032,
						0.052,
						0.005,
						{ stuff: "paint", tint: [0.765, 0.644, 0.446] },
						"blrtd",
					);
				}
				j += 2;
				continue;
			}
			const h = 0.25 + r() * 0.08;
			box(
				at,
				y,
				z + 0.11,
				beside - 0.009,
				h,
				0.23,
				{ stuff: "paint", tint: toned(tint, 1.34) },
				"bd",
			);
			box(
				at,
				y + h * 0.69,
				z + 0.113,
				beside - 0.015,
				0.018,
				0.008,
				brass,
				"blrtd",
			);
		} else if (trade === 1) {
			const of: Of = {
				stuff: "iron",
				tint: r() < 0.51 ? [0.105, 0.281, 0.184] : [0.453, 0.198, 0.067],
			};
			turned(
				out,
				f,
				[at, y, z],
				[
					[0.063, 0],
					[0.073, tall * 0.62],
					[0.034, tall * 0.78],
					[0.034, tall],
					[0, tall],
				],
				of,
				7,
			);
			box(
				at,
				y + 0.046,
				z + 0.075,
				0.092,
				0.086,
				0.025,
				{ stuff: "paint", tint: [0.92, 0.801, 0.592] },
				"blrtd",
			);
			box(at, y + tall - 0.031, z + 0.035, 0.072, 0.053, 0.07, brass, "bd");
		} else {
			const r0 = 0.151 * (0.782 + 0.215 * r()),
				rise = 0.113 + r() * 0.048;
			const loaf = within(f, [at, y, z], 0.47 * (r() - 0.5));
			const grain: Of = {
				stuff: "straw",
				tint: toned([0.833, 0.514, 0.261], 0.78 + 0.33 * r()),
				seed: key % 245,
			};
			// Leave each score in the crust's own frame, irrespective of the shelf's turn.
			const g = draw.trim;
			const first = g.position.length / 3;
			for (const [rad, v] of [
				[0.73, 0],
				[0.95, 0.15],
				[1, 0.45],
				[0.89, 0.72],
				[0.57, 0.913],
				[0.012, 1],
			] as const) {
				for (let k = 0; k <= 10; k++) {
					const a = (2 * Math.PI * k) / 10,
						dx = rad * Math.cos(a),
						dz = rad * Math.sin(a);
					const i = corner(
						g,
						loaf,
						[dx * r0, rise * v, dz * r0 * 0.79],
						[dx, v * 1.63 - 0.65, dz * 1.27],
						grain,
						[dx, dz],
					);
					if (k && i - first > 10)
						g.index.push(i - 12, i - 1, i, i - 12, i, i - 11);
				}
			}
		}
	}
}

export function shop(
	draw: Drawing,
	site: Site,
	lot: Lot,
	f: Frame,
	footing: Of,
	near: boolean,
	arcade: boolean,
) {
	const { width: w, level: h, key, depth: d, turn } = lot;
	const half = w / 2;
	const r = randomOf(key, 811);
	const trade = Math.floor(r() * 4);
	const early = site.seen < 1650;

	const tint = coats[trim[site.region][Math.floor(r() * 3)]!]!;
	const coat: Of = { stuff: "old-paint", tint, seed: 40 + (key % 95) };
	const { box } = tools(draw.shape, f);
	const wide = Math.min(w - 0.45, 8.56);
	const edge = wide / 2;
	const right = r() < 0.5 ? 1 : -1;
	const bay = 0.5 * (wide - 1.8);
	const entrance = -right * (edge - 0.94);
	const centre = right * 0.71;
	const canopyOut = arcade ? 0 : Math.min(1.63, Math.abs(lot.z) - 1.13);
	const shelter =
		canopyOut > 0.86 && (trade === 2 || r() < (early ? 0.44 : 0.7));
	// In London the public walk stops at an area. Cover its full width for a shop.
	if (site.region === "london" && !site.bend && site.district !== "fork")
		box(0, -1.52, 2.08, w, 1.54, 2.08, stone);
	box(0, -0.8, -1.34, w, h + 0.8, d - 1.34, footing);
	box(0, -0.8, 0.035, w, 0.835, 1.39, stone);
	box(0, 2.6, 0, w, h - 2.6, 1.34, footing);
	for (const sign of [-1, 1])
		box((sign * (half + edge)) / 2, 0, 0, half - edge, 2.6, 1.34, footing);
	box(0, 0.037, -1.314, wide, 2.56, 0.054, dark, "blrtd");
	box(centre, 0.03, 0.086, 2 * bay, 0.755, 0.47, coat);
	box(centre, 0.785, 0.192, 2 * bay + 0.085, 0.098, 0.67, walnut);
	box(0, 2.56, 0.144, wide, 0.426, 0.165, coat);
	box(0, 2.981, 0.23, wide + 0.17, 0.083, 0.25, walnut);
	if (shelter) canopy(draw, f, centre, 2 * bay - 0.18, canopyOut, tint, early);
	if (!near) return;
	const lang = language[site.region];
	if (!early)
		label(
			draw,
			within(f, [0, 2.812, 0.149]),
			Math.min(3.32, wide - 0.53),
			0.313,
			4 * lang + trade,
			coat,
		);
	for (const y of [2.58, 2.961])
		box(0, y, 0.167, wide, 0.018, 0.024, brass, "bd");
	const count = Math.max(1, Math.ceil((2 * bay) / 2.74)),
		span = (2 * bay) / count;
	const jamb = right * (-edge + 1.65);
	for (const x of [-edge + 0.09, edge - 0.09, jamb]) {
		box(x, 0.03, 0.13, 0.205, 2.65, 0.48, coat);
		box(x, 0.02, 0.166, 0.266, 0.255, 0.56, stone);
		box(x, 2.445, 0.171, 0.3, 0.136, 0.58, walnut);
		box(x, 2.41, 0.16, 0.228, 0.046, 0.55, brass);
	}
	box(entrance, 0.035, -0.608, 1.25, 2.55, 0.13, coat);
	box(entrance, 1.04, -0.594, 0.95, 1.03, 0.03, {
		stuff: "glass",
		seed: key % 256,
		tint: dark.tint,
	});
	for (const y of [0.116, 0.89, 2.09, 2.38])
		box(entrance, y, -0.56, 1.16, 0.073, 0.06, walnut);
	box(entrance, 1.03, -0.552, 0.043, 1.09, 0.064, walnut);
	box(entrance, 0.995, -0.496, 0.09, 0.09, 0.13, brass);
	for (let i = 0; i < count; i++) {
		const x = centre + (i + 0.5 - count / 2) * span;
		const left = x - 0.5 * span;
		box(x, 0.09, 0.108, span - 0.14, 0.63, 0.05, walnut, "bd");
		box(x, 0.136, 0.122, span - 0.24, 0.53, 0.04, coat, "bd");
		box(left + 0.04, 0.86, 0.067, 0.083, 1.8, 0.147, walnut);
		box(left + 0.04, 0.86, -0.846, 0.088, 1.8, 0.48, walnut);
		box(x, 2.24, 0.033, span, 0.068, 0.14, walnut);
		for (let k = 0; k < 5; k++)
			box(
				x + ((k - 2) * span) / 5,
				2.296,
				0.036,
				0.033,
				0.261,
				0.067,
				brass,
				"btd",
			);
		for (let k = 0; k < 4; k++) {
			const y = 0.742 + k * 0.438;
			box(x, y, -0.835, span, 0.066, 0.491, walnut, "b");
			goods(
				draw,
				f,
				key + 31 * i + 7 * k,
				trade,
				x,
				y + 0.067,
				-1.04,
				span - 0.14,
			);
		}
		goods(draw, f, key + i, trade, x, 0.885, -0.059, span - 0.147);
		if (i % 2 === 0) {
			box(x, 2.4, -0.766, 0.14, 0.209, 0.563, walnut);
			lantern(draw, within(f, [x, 0, -0.775]), 0, 2.164, 0);
		}
		if (trade === 1 || trade === 3) {
			const cells = Math.floor(span / 0.391),
				dx = (span - 0.213) / cells;
			for (let col = 0; col < cells; col++)
				for (const y of [0.185, 0.448]) {
					const at = x + dx * (col + 0.5 - cells / 2);
					box(at, y, 0.145, dx - 0.019, 0.244, 0.044, walnut, "b");
					box(at, y + 0.098, 0.172, 0.087, 0.039, 0.03, brass, "b");
					box(
						at - 0.112,
						y + 0.091,
						0.152,
						0.092,
						0.067,
						0.01,
						{ stuff: "paint", tint: [0.797, 0.686, 0.475] },
						"blrtd",
					);
				}
		}
	}
	// Clearance along the arcade is measured from its inside wall.
	const space = site.bend ? 3 : Math.abs(lot.z) - 1.02;
	if (space > 0.78) {
		const reach = Math.min(1.43, space);
		if (reach > 1 && !arcade)
			guild(draw, f, -right * (edge - 0.095), trade, coat, reach);
		else if (reach > 0.8)
			guild(draw, f, jamb, trade, coat, Math.min(1.07, reach));
		lantern(draw, f, right * (edge - 0.115), 2.067, 0.139);
		const place = (
			name: "potted" | "cask" | "produce",
			x: number,
			y: number,
			z: number,
		) => {
			draw.fittings.push({ name, at: point(f, [x, y, z]), turn });
		};
		const x = centre + right * (bay - 0.48);
		if (trade === 2 && space > 1.06) {
			place("cask", x, 0, 0.603);
			place("produce", x, 0.638, 0.603);
			if (bay > 1) place("produce", x - right * 0.69, 0, 0.603);
		} else if (space > 1.09) place("potted", x, 0, 0.574);
	}
}
