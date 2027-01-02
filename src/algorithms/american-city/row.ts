/** Divide only the street faces of the four neighbouring blocks. Leave the office entrance and corners clear. */
import {
	frame,
	turned,
	within,
	type Frame,
	type Of,
	board,
	bar,
	quad,
	type Built,
	type Rgb,
} from "../house/pieces";
import { wallOf } from "../nyc/writer";
import type { Placed, Side } from "../nyc";
import type { Worded } from "../station";
import type { Streets } from "./index";
import { randomOf } from "../random";

const tenants = [
	["HUDSON COFFEE", "CAFE"],
	["CITY PHARMACY", "RX"],
	["PARK DINER", "DINER"],
	["CENTRAL RECORDS", "VINYL"],
	["LAUNDRY", "WASH"],
	["UNION HOTEL", "HOTEL"],
	["PIAZZA PIZZA", "PIZZA"],
	["NORTH FLOWERS", "FLORA"],
	["BROADWAY SHOES", "SHOES"],
	["PALACE CINEMA", "FILM"],
	["CORNER DELI", "DELI"],
	["OPTICAL", "EYES"],
	["SOUTH BANK", "BANK"],
	["BELL BARBER", "CUTS"],
	["PAPER & INK", "PRINT"],
	["WEST GRILL", "GRILL"],
	["MIDTOWN MUSIC", "MUSIC"],
	["COAST TRAVEL", "TRIPS"],
	["CITY NEWS", "NEWS"],
	["GRAND THEATRE", "SHOW"],
	["MAPLE CAFE", "CAFE"],
	["EAST HARDWARE", "TOOLS"],
	["NIGHT OWL", "BAR"],
	["PARK PHOTO", "PHOTO"],
] as const;
const dyes: Rgb[] = [
	[0.17, 0.32, 0.29],
	[0.49, 0.19, 0.16],
	[0.22, 0.26, 0.35],
	[0.52, 0.33, 0.19],
	[0.24, 0.32, 0.35],
	[0.35, 0.18, 0.19],
];
const brass: Of = { stuff: "iron", tint: [0.64, 0.5, 0.32] },
	steel: Of = { stuff: "iron", tint: [0.16, 0.18, 0.19] },
	lit: Of = { stuff: "lamp", tint: [0.93, 0.81, 0.58] };
const trim: Of = { stuff: "ashlar", tint: [0.61, 0.55, 0.46] };
const sillPaint: Of = { stuff: "paint", tint: [0.78, 0.72, 0.6] };
const milk: Rgb = [0.95, 0.9, 0.73];
const turns: Record<Side, number> = { front: 0, right: 1, back: 2, left: 3 };
/** Classify the lot edge before applying any setback of the ground floor, including a plaza. */
export function frontage(
	{ x, z, quarter, building: b }: Placed,
	side: Side,
	roads: Streets,
) {
	const turn = turns[side];
	const facing = (quarter + turn) % 4;
	const offset = (turn % 2 ? b.width : b.depth) * 0.5;
	const distance = [-z, -x, z - roads.street, x - roads.avenue][facing]!;
	if (Math.abs(distance - offset) > 0.01) return;
	return { facing, turn };
}
type Shop = {
	f: Frame;
	width: number;
	ground: number;
	index: number;
	blade: boolean;
	seed: number;
	side: number;
};
export function shopRow(
	lots: readonly (Placed & { near: boolean; lobby?: boolean })[],
	roads: Streets,
) {
	const stores: Shop[] = [];
	for (const lot of lots) {
		const { near, lobby, x, z, quarter, building: b } = lot;
		if (!near) continue;
		const site = frame([x, 0, z], (quarter * Math.PI) / 2);
		for (const side of Object.keys(b.streets) as Side[]) {
			const view = frontage(lot, side, roads);
			if (!view) continue;
			const { facing, turn } = view;
			const wall = wallOf(b.tiers[0]!, side);
			const f = within(site, wall.at(0, 0, 0), (turn * Math.PI) / 2);
			const end = wall.long - (lobby && side === "front" ? 16.8 : 0.44);
			const space = end - 0.44;
			if (space < 5.6) continue;
			const count = Math.max(1, Math.round(space / 10.2));
			const random = randomOf(b.seed, 79, facing);
			const weights = Array.from(
				{ length: count },
				() => 0.86 + random() * 0.28,
			);
			const sum = weights.reduce((a, v) => a + v, 0);
			let cursor = 0.44;
			for (let i = 0; i < count; i++) {
				const width = (weights[i]! * space) / sum;
				const place = within(f, [cursor + width / 2, 0, 0]);
				cursor += width;
				if (
					Math.hypot(
						place.at[0] - roads.avenue / 2,
						place.at[2] - roads.street / 2,
					) > 85
				)
					continue;
				stores.push({
					f: place,
					width,
					ground: b.ground,
					index: 0,
					blade: false,
					seed: b.seed,
					side: facing,
				});
			}
		}
	}
	// Give the closest corners distinct identities before assigning the shops further away.
	const distance = ({ f }: Shop) =>
		Math.hypot(f.at[0] - roads.avenue / 2, f.at[2] - roads.street / 2);
	stores.sort((a, b) => distance(a) - distance(b));
	const signs: Shop[] = [];
	for (const [i, shop] of stores.entries()) {
		shop.index = i % tenants.length;
		if (
			distance(shop) > 58 ||
			signs.some(
				({ f }) =>
					Math.hypot(shop.f.at[0] - f.at[0], shop.f.at[2] - f.at[2]) < 17,
			)
		)
			continue;
		shop.blade = true;
		signs.push(shop);
	}
	return stores;
}

/** A double-faced enamel blade with metal brackets and a lit rim. */
export function blade(
	out: Built,
	lines: Worded[],
	face: Frame,
	x: number,
	y: number,
	title: string,
	of: Of,
) {
	const h = 0.63 * title.length + 0.44;
	const f = within(face, [x, y, 0]);
	for (const up of [0.28, h - 0.28])
		board(out, f, [-0.062, up, 0], [0.062, up + 0.085, 0.72], steel);
	board(out, f, [-0.11, 0, 0.5], [0.11, h, 1.67], steel);
	for (const side of [-1, 1]) {
		const own = within(f, [side * 0.11, 0, 1.085], (side * Math.PI) / 2);
		board(out, own, [-0.55, 0.04, 0], [0.55, h - 0.04, 0.036], of);
		for (const u of [-0.49, 0.49])
			board(
				out,
				own,
				[u - 0.013, 0.09, 0.037],
				[u + 0.013, h - 0.09, 0.056],
				lit,
			);
		for (const [j, ch] of [...title].entries())
			lines.push({
				in: within(own, [0, 0, 0.046]),
				at: [0, h - 0.53 - j * 0.63],
				words: ch,
				type: "heavy",
				high: 0.47,
				most: 0.72,
				down: false,
				ink: milk,
				seed: 128,
			});
	}
}
export function shopDoor({ width, index }: Shop) {
	return (index % 2 ? 1 : -1) * Math.min(width * 0.25, width * 0.5 - 1.55);
}
export function storefronts(
	out: Built,
	panes: Built,
	lines: Worded[],
	stores: Shop[],
) {
	for (const shop of stores) {
		const { f, width, ground, index, blade: hasBlade, seed } = shop;
		const [name, short] = tenants[index]!;
		const random = randomOf(seed, 314, index);
		const close = Math.hypot(f.at[0], f.at[2]) < 48;
		const colour: Of = { stuff: "paint", tint: dyes[index % dyes.length]! };
		const half = width / 2;
		const h = Math.min(ground - 0.19, 4.36);
		const sign = h - 0.78;
		const box = (
			l: number,
			y: number,
			z: number,
			r: number,
			t: number,
			d: number,
			of: Of,
		) => board(out, f, [l, y, z], [r, t, d], of, { laid: true });
		const label = (
			words: string,
			x: number,
			y: number,
			z: number,
			high: number,
			most: number,
			ink: Rgb = milk,
		) =>
			lines.push({
				in: within(f, [0, 0, z]),
				at: [x, y],
				words,
				type: "heavy",
				high,
				most,
				down: false,
				ink,
				seed: 128,
			});
		const door = shopDoor(shop);
		const glass: Of = {
			stuff: "glass",
			seed: seed % 219,
			tint: [0.23, 0.27, 0.29],
		};
		box(
			-half,
			0,
			0.012,
			half,
			sign,
			0.047,
			close ? { stuff: "plaster", tint: [0.29, 0.265, 0.235] } : glass,
		);
		if (close) {
			box(door - 0.89, 0, 0.047, door + 0.89, 2.33, 0.054, glass);
			for (const u of [door - 0.1, door + 0.1])
				box(u - 0.026, 0.94, 0.181, u + 0.026, 1.37, 0.229, brass);
			box(door - 0.39, 1.58, 0.109, door + 0.39, 1.94, 0.125, colour);
			label("OPEN", door, 1.76, 0.132, 0.173, 0.68);
			for (const x of [door - 0.58, door + 0.58])
				box(x - 0.17, 2.35, 0.058, x + 0.17, 2.54, 0.106, lit);
		}
		for (const x of [-half, half - 0.27]) {
			box(x, 0, -0.04, x + 0.27, h, 0.34, trim);
			box(x - 0.02, 0, 0.02, x + 0.29, 0.42, 0.39, steel);
		}
		// Glazed door, brass push rails and transom.
		for (const x of [door - 0.89, door, door + 0.89])
			box(x - 0.04, 0, 0.047, x + 0.04, sign, 0.134, steel);
		for (const y of [0.13, 1.04, 2.34])
			box(door - 0.92, y, 0.088, door + 0.92, y + 0.079, 0.19, brass);
		for (const [l, r] of [
			[-half + 0.27, door - 0.92],
			[door + 0.92, half - 0.27],
		] as const) {
			box(l, 0, 0.046, r, 0.42, 0.19, colour);
			box(l, 0.41, 0.045, r, 0.5, 0.24, brass);
			box(l, 2.22, 0.048, r, 2.29, 0.25, steel);
			if (close) {
				quad(
					panes,
					f,
					[
						[l, 0.51, 0.217],
						[r, 0.51, 0.217],
						[r, sign, 0.217],
						[l, sign, 0.217],
					],
					{ stuff: "pane", tint: [0.33, 0.46, 0.48] },
				);
				box(l, sign - 0.09, 0.052, r, sign - 0.045, 0.14, lit);
				box(l, 0.52, 0.05, r, 0.78, 0.199, colour);
				const wide = r - l;
				if (wide > 1.04) {
					if (index === 3) {
						// Album covers and LPs in two window racks. Turn the axis of the records towards the street.
						const disc: Frame = {
							...f,
							y: f.z,
							z: [-f.y[0], -f.y[1], -f.y[2]],
						};
						for (const level of [0.8, 1.44]) {
							box(l, level - 0.039, 0.052, r, level, 0.193, brass);
							for (let u = l + 0.32; u < r - 0.26; u += 0.583) {
								const sleeve: Of = {
									stuff: "paint",
									tint: dyes[Math.floor(random() * dyes.length)]!,
								};
								box(
									u - 0.26,
									level,
									0.068,
									u + 0.26,
									level + 0.52,
									0.092,
									sleeve,
								);
								turned(
									out,
									disc,
									[u, 0.093, -level - 0.26],
									[
										[0.214, 0],
										[0.214, 0.014],
										[0, 0.014],
									],
									steel,
									16,
								);
								turned(
									out,
									disc,
									[u, 0.109, -level - 0.26],
									[
										[0.068, 0],
										[0.068, 0.01],
										[0, 0.01],
									],
									random() > 0.5 ? brass : lit,
									12,
								);
							}
						}
					} else if ([0, 2, 6, 15, 20, 22].includes(index)) {
						for (let u = l + 0.42; u < r - 0.32; u += 1.13) {
							box(u - 0.013, 1.85, 0.112, u + 0.013, sign, 0.139, steel);
							turned(
								out,
								f,
								[u, 1.71, 0.134],
								[
									[0.114, 0],
									[0.12, 0.065],
									[0.05, 0.21],
									[0, 0.21],
								],
								brass,
							);
							box(u - 0.072, 1.65, 0.077, u + 0.072, 1.725, 0.184, lit);
						}
						box(l, 0.77, 0.05, r, 0.884, 0.19, brass);
						if (wide > 2.25)
							label(
								index === 0 ? "ESPRESSO" : "OPEN DAILY",
								(l + r) / 2,
								1.28,
								0.224,
								0.207,
								wide - 0.48,
							);
					} else {
						for (const y of [0.79, 1.38]) {
							box(l, y - 0.04, 0.047, r, y, 0.184, brass);
							for (let u = l + 0.1; u < r - 0.36; u += 0.385) {
								const tint = dyes[Math.floor(random() * dyes.length)]!;
								const h = 0.22 + random() * 0.24;
								box(u, y, 0.051, u + 0.32, y + h, 0.116, {
									stuff: "paint",
									tint,
								});
								box(
									u + 0.042,
									y + 0.06,
									0.116,
									u + 0.278,
									y + 0.102,
									0.125,
									sillPaint,
								);
							}
						}
					}
				}
			}
			const n = Math.ceil((r - l) / 1.7);
			for (let j = 1; j < n; j++) {
				const u = l + ((r - l) * j) / n;
				box(u - 0.032, 0.46, 0.044, u + 0.032, sign, 0.246, steel);
			}
			if (!close && r - l > 3.3) {
				for (let j = 0; j < 2; j++) {
					const a = l + 0.29 + j * 0.73;
					box(a, 0.73, 0.052, a + 0.59, 1.68, 0.097, {
						stuff: "paint",
						tint: dyes[(index + j + 1) % dyes.length]!,
					});
					box(a + 0.05, 1.1, 0.097, a + 0.54, 1.56, 0.119, j ? brass : trim);
					for (let k = 0; k < 3; k++)
						box(
							a + 0.06,
							0.8 + 0.084 * k,
							0.097,
							a + 0.48,
							0.83 + 0.084 * k,
							0.119,
							lit,
						);
				}
			}
		}
		box(-half + 0.21, sign, -0.04, half - 0.21, h, 0.28, colour);
		for (const y of [sign, h - 0.06])
			box(-half + 0.14, y, 0.23, half - 0.14, y + 0.065, 0.38, brass);
		if (index === 3 || index === 0) {
			// Enamel roundel, framed separately from the lettering.
			const x = -half + 0.85,
				y = sign + 0.39;
			const disc: Frame = { ...f, y: f.z, z: [0, -1, 0] };
			const badge = (r: number, d: number, of: Of) =>
				turned(
					out,
					disc,
					[x, 0.28, -y],
					[
						[r, 0],
						[r, d],
						[0, d],
					],
					of,
					32,
				);
			badge(0.475, 0.13, brass);
			badge(0.43, 0.151, steel);
			if (index === 3) {
				badge(0.351, 0.169, brass);
				badge(0.328, 0.188, steel);
				badge(0.149, 0.198, lit);
				badge(0.034, 0.201, steel);
			} else {
				box(x - 0.2, y - 0.135, 0.43, x + 0.139, y + 0.088, 0.462, lit);
				box(x - 0.258, y - 0.205, 0.43, x + 0.216, y - 0.162, 0.462, lit);
				for (const u of [-0.125, 0, 0.106])
					bar(
						out,
						f,
						[x + u, y + 0.14, 0.445],
						[x + u - 0.041, y + 0.28, 0.445],
						0.025,
						0.028,
						sillPaint,
					);
				box(x + 0.138, y - 0.072, 0.43, x + 0.238, y + 0.051, 0.46, brass);
			}
			label(name, 0.54, y, 0.293, 0.392, width - 2.33);
		} else if (index === 1) {
			for (const x of [-half + 0.81, half - 0.81]) {
				box(x - 0.29, sign + 0.307, 0.28, x + 0.29, sign + 0.473, 0.323, lit);
				box(x - 0.084, sign + 0.105, 0.28, x + 0.084, sign + 0.675, 0.326, lit);
			}
			label(name, 0, sign + 0.39, 0.294, 0.401, width - 2.67);
		} else label(name, 0, sign + 0.39, 0.291, 0.415, width - 0.83);
		box(-half, ground - 0.19, -0.03, half, ground, 0.43, trim);
		if (index === 3) {
			// Projecting marquee and a row of individual lamps over the record shop.
			const y = Math.min(2.68, sign - 0.35);
			box(-half + 0.21, y, -0.03, half - 0.21, y + 0.23, 1.056, steel);
			for (const dy of [0.013, 0.204])
				box(
					-half + 0.17,
					y + dy,
					1.038,
					half - 0.17,
					y + dy + 0.043,
					1.125,
					brass,
				);
			label(
				"NEW RELEASES   /   USED VINYL",
				0,
				y + 0.129,
				1.066,
				0.121,
				width - 2.48,
			);
			for (let x = 0.48 - half; x < half - 0.38; x += 0.386)
				box(x - 0.038, y - 0.031, 0.913, x + 0.038, y, 0.985, lit);
			for (const x of [-half + 0.36, 0, half - 0.36])
				bar(
					out,
					f,
					[x, sign + 0.028, 0.248],
					[x, y + 0.21, 1.033],
					0.034,
					0.036,
					steel,
				);
		} else if (index % 3 === 0) {
			for (const x of [door - 1.23, door + 1.23])
				bar(out, f, [x, sign, 0.32], [x, 2.6, 1.53], 0.038, 0.038, steel);
			box(door - 1.4, 2.56, 0.105, door + 1.4, 2.68, 1.65, steel);
			box(door - 1.37, 2.525, 1.45, door + 1.37, 2.56, 1.61, lit);
		} else if (index % 3 === 2) {
			const y = Math.min(sign - 0.37, 2.6);
			const cloth: Of = { stuff: "cloth", tint: [0.85, 0.76, 0.57] };
			const count = Math.round(width / 0.315);
			for (let i = 0; i < count; i++) {
				const a = -half + 0.2 + ((width - 0.4) * i) / count,
					b = a + (width - 0.4) / count;
				const canvas = i % 4 === 0 ? cloth : colour;
				quad(
					out,
					f,
					[
						[a, y, 1.06],
						[b, y, 1.06],
						[b, sign, 0.27],
						[a, sign, 0.27],
					],
					canvas,
				);
				box(a, y - 0.18, 1.015, b, y, 1.06, canvas);
			}
		} else {
			for (const x of [-half + 0.53, half - 0.53]) {
				box(x - 0.07, 1.81, 0.076, x + 0.07, 2.39, 0.25, lit);
				box(x - 0.11, 2.37, 0.084, x + 0.11, 2.45, 0.29, steel);
			}
		}
		if (hasBlade) blade(out, lines, f, half - 0.45, h + 0.29, short, colour);
	}
}
