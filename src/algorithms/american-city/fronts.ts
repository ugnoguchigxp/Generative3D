/** Both sides of the corner, with real reveals and a shallow shop behind the windows. */
import {
	bar,
	board,
	built,
	frame,
	quad,
	turned,
	within,
	type Built,
	type Frame,
	type Of,
	type Rgb,
} from "../house/pieces";
import { highOf, levelOf, type Building } from "../nyc";
import type { Worded } from "../station";
import { randomOf } from "../random";
import { type City, DEPTH, WIDTH } from "./index";
import { blade, storefronts } from "./row";
import { dark, sill, roofTank, streetWalls, fireEscape } from "./upper";
import { pavement } from "./pavement";
import { cityBlocks } from "./blocks";
import { hangingSign, sidewalkSheds } from "./scaffold";

const ivory: Rgb = [0.98, 0.89, 0.69];
const names = ["BAKERY", "WILLOW BOOKS", "TAILOR"];
const paints: Rgb[] = [
	[0.1, 0.31, 0.27],
	[0.47, 0.19, 0.14],
	[0.16, 0.24, 0.32],
	[0.46, 0.33, 0.2],
	[0.18, 0.28, 0.24],
];
const walls: Rgb[] = [
	[0.55, 0.305, 0.228],
	[0.62, 0.44, 0.32],
	[0.42, 0.275, 0.235],
	[0.66, 0.52, 0.41],
];
const goods: Rgb[] = [
	[0.69, 0.29, 0.16],
	[0.83, 0.66, 0.32],
	[0.3, 0.48, 0.36],
	[0.7, 0.67, 0.52],
	[0.34, 0.43, 0.55],
];

type Out = { shape: Built; panes: Built; lines: Worded[]; city: City };

/** The measures of one front, and the hands that build on it. */
function frontOf(
	{ shape, panes, lines, city }: Out,
	f: Frame,
	b: Building,
	span: number,
	k: number,
	side: boolean,
) {
	const { asked, door } = city;
	const random = randomOf(b.seed, 83, side ? 1 : 0);
	const left = -span / 2,
		right = span / 2;
	const shop = k === 0,
		office = !shop && asked.district === "office",
		loft = !shop && asked.district === "loft";
	const covered = !shop && k <= (city.sheds[0]?.fronts ?? 0);
	const colour = paints[k % paints.length]!;
	const paint: Of = { stuff: "paint", tint: colour };
	const wall: Of = office
		? sill
		: {
				stuff: "brick",
				tint: walls[k % walls.length]!,
				seed: Math.floor(random() * 255),
			};
	const g = b.ground,
		top = highOf(b);
	const box = (
		l: number,
		y: number,
		d: number,
		r: number,
		up: number,
		end: number,
		of: Of,
		open = 1,
	) => board(shape, f, [l, y, d], [r, up, end], of, { laid: true, open });
	const row = (y: number, h: number, d: number, of: Of) =>
		box(left, y, -0.23, right, y + h, d, of);
	const label = (
		text: string,
		x: number,
		y: number,
		z: number,
		h: number,
		wide: number,
		ink = ivory,
	) => {
		if (text)
			lines.push({
				in: within(f, [0, 0, z], 0),
				at: [x, y],
				words: text,
				type: "heavy",
				high: h,
				most: wide,
				down: false,
				ink,
				seed: 128,
			});
	};
	const signTop = covered ? Math.min(g, city.sheds[0]!.ceiling - 0.02) : g;
	const base = Math.max(2.45, signTop - 0.81);
	const opening = side ? undefined : shop ? door + WIDTH / 2 : 0;
	const title = shop
		? asked.shopName
		: office
			? ["NORTH & CO", "BELL PLAZA", "UNION BANK"][k - 1]!
			: loft
				? "STUDIO " + (30 + k)
				: names[k - 1]!;
	const edge = 0.41;
	return {
		shape,
		panes,
		lines,
		city,
		f,
		b,
		span,
		k,
		side,
		random,
		left,
		right,
		shop,
		office,
		loft,
		covered,
		colour,
		paint,
		wall,
		g,
		top,
		box,
		row,
		label,
		signTop,
		base,
		opening,
		title,
		edge,
	};
}
type Front = ReturnType<typeof frontOf>;

/** What is above the shops: windows, piers and cornices. */
function storeys(front: Front) {
	const {
		shape,
		lines,
		city,
		f,
		b,
		span,
		k,
		side,
		random,
		left,
		right,
		office,
		loft,
		covered,
		paint,
		wall,
		g,
		top,
		box,
		row,
	} = front;
	// Window heads, brick piers, double hung windows and continuous cornices.
	const n = Math.max(2, Math.round(span / (loft ? 4.2 : b.bay)));
	const bay = span / n;
	const width = bay * (office || loft ? 0.79 : 0.56);
	for (let floor = 1; floor < b.floors; floor++) {
		const y = levelOf(b, floor),
			high = levelOf(b, floor + 1);
		const foot = y + (office ? 0.42 : 0.71),
			head = high - (office ? 0.28 : 0.48);
		row(y, foot - y, 0, wall);
		row(head, high - head, 0, wall);
		for (let i = 0; i <= n; i++) {
			const x = left + i * bay,
				pier = (bay - width) / 2;
			box(
				Math.max(left, x - pier),
				foot,
				-0.23,
				Math.min(right, x + pier),
				head,
				0,
				wall,
			);
			if (i === n) break;
			const l = x + pier,
				r = x + bay - pier;
			box(
				l,
				foot,
				-0.22,
				r,
				head,
				-0.17,
				{
					stuff: "glass",
					tint: [0.25, 0.29, 0.33],
					seed: Math.floor(random() * 255),
				},
				0.55,
			);
			if (!office && floor < 6) {
				const kind = random();
				if (kind < 0.23) {
					const y = head - (head - foot) * (0.18 + 0.53 * random());
					box(l + 0.035, y, -0.166, r - 0.035, head, -0.154, {
						stuff: "cloth",
						tint: kind < 0.08 ? [0.37, 0.43, 0.42] : [0.69, 0.63, 0.53],
					});
					box(l + 0.025, y - 0.04, -0.167, r - 0.025, y, -0.127, dark);
				} else if (kind < 0.37 && width > 0.78) {
					// Window air conditioner, its pressed front and dark vents.
					box(l + 0.04, foot, -0.14, l + 0.76, foot + 0.37, 0.29, sill);
					for (let j = 0; j < 7; j++)
						box(
							l + 0.105,
							foot + 0.05 + j * 0.043,
							0.29,
							l + 0.6,
							foot + 0.073 + j * 0.043,
							0.3,
							dark,
						);
					box(
						l + 0.652,
						foot + 0.07,
						0.29,
						l + 0.706,
						foot + 0.147,
						0.307,
						dark,
					);
				}
			}
			for (const u of [l, r - 0.057, (r + l) / 2 - 0.028])
				box(u, foot, -0.17, u + 0.057, head, -0.075, dark);
			const rows = loft ? 4 : 2;
			for (let j = 0; j <= rows; j++) {
				const v = foot + ((head - foot - 0.05) * j) / rows;
				box(l, v, -0.16, r, v + 0.05, -0.07, dark);
			}
			if (!office) {
				box(l - 0.095, foot - 0.092, -0.06, r + 0.095, foot, 0.116, sill);
				box(l - 0.09, head, -0.05, r + 0.09, head + 0.145, 0.06, sill);
			}
		}
	}
	row(top, 0.32, 0.055, wall);
	row(top - 0.16, 0.11, 0.12, sill);
	row(top + 0.3, 0.105, 0.196, sill);
	if (!office)
		for (let x = left + 0.25; x < right - 0.1; x += 0.46)
			box(x, top + 0.045, 0.04, x + 0.1, top + 0.29, 0.15, sill);
	// Projecting iron escape along one of the neighbouring brick fronts.
	if ((k === (city.sheds.length ? 3 : 1) || side) && !office)
		fireEscape(shape, side ? within(f, [3.3, 0, 0]) : f, b);
	if (!office && !side && k > 0 && !covered) {
		blade(
			shape,
			lines,
			f,
			left + 0.32,
			g + 0.45,
			["BREAD", "BOOKS", "SUITS"][k - 1]!,
			paint,
		);
	}
}

/** The band over a shop, with its lamps and its name. */
function fascia(front: Front) {
	const {
		shape,
		f,
		span,
		left,
		right,
		shop,
		office,
		covered,
		paint,
		wall,
		g,
		box,
		row,
		label,
		signTop,
		base,
		title,
	} = front;
	row(base, g - base, 0.026, wall);
	row(g - 0.09, 0.125, 0.16, sill);
	if (!office && !covered)
		for (let i = 0; i < Math.floor(span / 2.7); i++) {
			const x = left + ((i + 0.5) * span) / Math.floor(span / 2.7);
			bar(
				shape,
				f,
				[x, g + 0.12, 0.016],
				[x, g + 0.24, 0.54],
				0.038,
				0.04,
				dark,
			);
			bar(
				shape,
				f,
				[x, g + 0.24, 0.54],
				[x, g + 0.11, 0.66],
				0.038,
				0.04,
				dark,
			);
			turned(
				shape,
				f,
				[x, g + 0.01, 0.66],
				[
					[0.17, 0],
					[0.16, 0.04],
					[0.053, 0.122],
					[0.044, 0.17],
				],
				dark,
			);
			turned(
				shape,
				f,
				[x, g - 0.023, 0.66],
				[
					[0.01, 0],
					[0.135, 0.023],
					[0.125, 0.04],
				],
				{ stuff: "lamp", tint: ivory },
			);
		}
	box(
		left + 0.18,
		base + 0.04,
		0.036,
		right - 0.18,
		signTop - 0.14,
		0.15,
		paint,
	);
	box(left + 0.2, base + 0.085, 0.15, right - 0.2, base + 0.112, 0.17, {
		stuff: "paint",
		tint: ivory,
	});
	label(title, 0, base + 0.36, 0.153, shop ? 0.46 : 0.39, span - 0.95);
}

/** What stands behind the glass. */
function behind(front: Front) {
	const {
		shape,
		f,
		k,
		side,
		random,
		left,
		right,
		shop,
		office,
		paint,
		box,
		base,
	} = front;
	// The shop has a continuous L-shaped floor. Only the display lanes are enclosed by the back walls.
	if (shop) {
		const lo = left + (side ? 1.58 : 0),
			hi = right - (side ? 0 : 1.58);
		box(
			lo,
			0,
			-1.66,
			hi,
			base,
			-1.57,
			{ stuff: "plaster", tint: [0.52, 0.46, 0.36] },
			0.64,
		);
		box(lo, base - 0.15, -1.5, hi, base, -1.35, {
			stuff: "lamp",
			tint: ivory,
		});
	} else {
		box(left, 0, -1.35, right, base, -1.22, {
			stuff: "plaster",
			tint: [0.48, 0.43, 0.36],
		});
		box(left, base - 0.14, -1.17, right, base, -1.04, {
			stuff: "lamp",
			tint: ivory,
		});
		box(left, 0, -1.24, right, 0.01, 0, sill);
		for (let i = 0; i < 2; i++) {
			const a = i === 0 ? left + 0.55 : 0.9,
				b = i === 0 ? -0.9 : right - 0.55;
			box(a, 0, -1.19, b, 0.74, -0.68, paint);
			box(a, 0.74, -1.19, b, 0.79, -0.62, sill);
			if (k === 2 && !office) {
				// Continuous shelves with books of several sizes.
				for (let j = 0; j < 4; j++) {
					const level = 0.8 + j * 0.39;
					box(a, level, -1.04, b, level + 0.032, -0.73, dark);
					for (let x = a + 0.04; x < b - 0.12; x += 0.115) {
						if (random() < 0.07) continue;
						const tint = goods[Math.floor(random() * goods.length)]!;
						box(
							x,
							level + 0.032,
							-1,
							x + 0.108,
							level + 0.29 + random() * 0.1,
							-0.76,
							{ stuff: "paint", tint },
						);
						box(
							x + 0.012,
							level + 0.095,
							-0.76,
							x + 0.095,
							level + 0.118,
							-0.747,
							sill,
						);
					}
				}
			} else if (k === 1 && !office) {
				for (let j = 0; j < 3; j++) {
					const level = 0.79 + j * 0.33;
					box(a, level, -1.16, b, level + 0.045, -0.63, dark);
					for (let x = a + 0.21; x < b - 0.18; x += 0.43) {
						const y = level + 0.045;
						const crust: Of = {
							stuff: "plaster",
							tint: random() > 0.5 ? [0.72, 0.44, 0.21] : [0.61, 0.31, 0.16],
						};
						turned(
							shape,
							f,
							[x, y, -0.88],
							[
								[0.1, 0],
								[0.17, 0.031],
								[0.179, 0.087],
								[0.128, 0.151],
								[0.066, 0.174],
								[0, 0.18],
							],
							crust,
						);
						for (const u of [-0.08, 0, 0.08])
							bar(
								shape,
								f,
								[x + u - 0.024, y + 0.14, -0.78],
								[x + u + 0.022, y + 0.176, -0.93],
								0.02,
								0.016,
								sill,
							);
					}
				}
				for (let x = a + 0.74; x < b; x += 1.62) {
					turned(
						shape,
						f,
						[x, 1.99, -0.78],
						[
							[0.205, 0],
							[0.17, 0.11],
							[0.046, 0.24],
							[0.036, 0.27],
						],
						paint,
					);
					box(x - 0.017, 2.24, -0.795, x + 0.017, base, -0.765, dark);
					box(x - 0.1, 1.95, -0.89, x + 0.1, 2, -0.67, {
						stuff: "lamp",
						tint: ivory,
					});
				}
			} else
				for (let x = a + 0.17; x < b - 0.2; x += 0.48) {
					const tint = goods[Math.floor(random() * goods.length)]!;
					box(x - 0.11, 0.79, -1.06, x + 0.11, 1.08 + random() * 0.18, -0.82, {
						stuff: "paint",
						tint,
					});
				}
		}
	}
}

/** The glass of a shop, its door and what is set out in it. */
function glass(front: Front) {
	const {
		city,
		shape,
		panes,
		f,
		k,
		side,
		random,
		left,
		right,
		shop,
		office,
		paint,
		wall,
		box,
		label,
		base,
		opening,
		edge,
	} = front;
	const { entrance } = city;
	for (const x of [left, right - edge])
		box(x, 0, -0.34, x + edge, base, 0.04, wall);
	const glazing = (
		l: number,
		r: number,
		bottom: number,
		high: number,
		z: number,
	) => {
		quad(
			panes,
			f,
			[
				[l, bottom, z],
				[r, bottom, z],
				[r, high, z],
				[l, high, z],
			],
			{ stuff: "pane", tint: [0.43, 0.52, 0.51] },
		);
	};
	const display = (l: number, r: number) => {
		const count = Math.max(1, Math.round((r - l) / 1.45));
		box(l, 0, -0.24, r, 0.43, 0.053, paint);
		box(l, 0.41, -0.18, r, 0.475, 0.107, sill);
		glazing(l, r, 0.46, base, -0.105);
		for (let i = 0; i <= count; i++) {
			const x = l + ((r - l) * i) / count;
			box(x - 0.036, 0.45, -0.15, x + 0.036, base, 0.006, dark);
		}
		box(l, base - 0.36, -0.149, r, base - 0.305, 0.012, dark);
		if (!shop) {
			if (k === 1 && !office && r - l > 2.4)
				label(
					"BREAD   &   COFFEE",
					(l + r) / 2,
					1.76,
					-0.09,
					0.165,
					r - l - 0.46,
				);
			return;
		}
		if (r - l > 2.55) {
			// Price cards taped to the inside of a single pane. Leave the view into the store open.
			const x =
				l + ((r - l) / count) * (side ? 3.5 : l < 0 ? count - 0.5 : 0.5);
			const paper: Of = { stuff: "paint", tint: [0.93, 0.836, 0.648] };
			const ink: Rgb = [0.42, 0.14, 0.108];
			box(x - 0.305, 1.036, -0.13, x + 0.305, 1.852, -0.114, paper);
			box(x - 0.294, 1.608, -0.114, x + 0.294, 1.841, -0.11, {
				stuff: "paint",
				tint: ink,
			});
			label(
				side ? "LUNCH" : l < 0 ? "ORANGES" : "APPLES",
				x,
				1.729,
				-0.088,
				0.106,
				0.526,
			);
			label(
				side ? "$6.50" : l < 0 ? "3 / $2" : "$1.49",
				x,
				1.378,
				-0.088,
				0.199,
				0.522,
				ink,
			);
			label(
				side ? "SOUP + ROLL" : l < 0 ? "FRESH" : "PER LB",
				x,
				1.149,
				-0.088,
				0.07,
				0.494,
				dark.tint,
			);
		}
		if (r - l > 3) {
			const x = side ? l + 2.2 : (l + r) / 2;
			box(x - 1.03, 1.88, -0.138, x + 1.03, 2.25, -0.112, paint);
			label(
				side ? "DELI   &   COFFEE" : "FRESH PRODUCE",
				x,
				2.07,
				-0.085,
				0.17,
				1.92,
			);
		}
		const a = Math.max(l, side ? left + 1.75 : l),
			b = Math.min(r, side ? r : right - 1.75);
		if (b - a < 0.2) return;
		for (let j = 0; j < 4; j++) {
			const y = 0.51 + j * 0.38;
			box(a, y, -1.47, b, y + 0.047, -0.83, dark);
			for (let x = a + 0.03; x < b - 0.16; x += 0.19) {
				const tint = goods[Math.floor(random() * goods.length)]!;
				const high = 0.16 + random() * 0.138;
				if ((j === 1 || j === 3) && random() < 0.68) {
					turned(
						shape,
						f,
						[x + 0.08, y + 0.047, -0.984],
						[
							[0.07, 0],
							[0.07, 0.139],
							[0.032, 0.18],
							[0.032, 0.225],
						],
						{ stuff: "paint", tint },
						8,
					);
					turned(
						shape,
						f,
						[x + 0.08, y + 0.266, -0.984],
						[
							[0.035, 0],
							[0.035, 0.03],
							[0, 0.03],
						],
						sill,
						8,
					);
				} else
					box(x, y + 0.05, -1.15, x + 0.16, y + high, -0.89, {
						stuff: "paint",
						tint,
					});
				box(x + 0.016, y + 0.008, -0.84, x + 0.13, y + 0.041, -0.822, {
					stuff: "paper",
					tint: ivory,
				});
			}
		}
		for (let x = a + 0.1; x < b; x += 2.1)
			box(x - 0.033, 0.48, -1.13, x + 0.033, 2.04, -0.81, dark);
	};
	if (opening === undefined) display(left + edge, right - edge);
	else {
		const l = opening - entrance.width / 2,
			r = opening + entrance.width / 2;
		display(left + edge, l);
		display(r, right - edge);
		glazing(l, r, 0.04, base, -0.22);
		for (const x of [l, r])
			box(x - 0.08, 0, -0.285, x + 0.08, base, 0.052, paint);
		for (const y of [0.04, 2.22]) box(l, y, -0.24, r, y + 0.09, -0.11, dark);
		box(r - 0.28, 0.87, -0.21, r - 0.24, 1.29, -0.128, sill);
		if (shop) {
			box(l + 0.32, 1.43, -0.21, r - 0.32, 1.73, -0.19, paint);
			label("OPEN", opening, 1.58, -0.188, 0.17, 0.73);
			box(l + 0.04, 2.31, -0.25, r - 0.04, 2.56, -0.21, paint);
			label("184", opening, 2.435, -0.192, 0.15, 0.58);
		}
	}
}

/** What keeps the rain off the pavement. */
function canopy(front: Front) {
	const {
		shape,
		lines,
		city,
		f,
		k,
		left,
		right,
		shop,
		office,
		covered,
		colour,
		paint,
		box,
		base,
		title,
	} = front;
	// A striped sloping canopy and its narrow valance. The side leaves the corner post free.
	if (covered) {
		hangingSign(shape, lines, f, city.sheds[0]!.ceiling, title, paint);
		return;
	}
	const start = left + 0.19,
		end = right - 0.19,
		reach = shop ? 1.03 : 0.78;
	const y = Math.min(2.57, base - 0.28);
	if (!shop && (k === 2 || office)) {
		box(start, y, -0.04, end, y + 0.15, reach, dark);
		box(start, y + 0.06, reach, end, y + 0.1, reach + 0.026, sill);
		for (let x = start + 0.5; x < end; x += 2)
			bar(
				shape,
				f,
				[x, base, 0.1],
				[x, y + 0.15, reach - 0.05],
				0.023,
				0.024,
				dark,
			);
		return;
	}
	const stripes = Math.max(4, Math.ceil((end - start) / 0.295));
	for (let i = 0; i < stripes; i++) {
		const a = start + ((end - start) * i) / stripes,
			b = start + ((end - start) * (i + 1)) / stripes;
		const of: Of = office
			? dark
			: { stuff: "cloth", tint: i % 5 === 0 ? ivory : colour };
		const corners = [
			[a, y, reach],
			[b, y, reach],
			[b, base, 0.12],
			[a, base, 0.12],
		] as const;
		quad(shape, f, corners, of);
		quad(shape, f, [corners[3], corners[2], corners[1], corners[0]], of, {
			open: [0.48, 0.48, 0.48, 0.48],
		});
		box(a, y - 0.15, reach - 0.028, b, y, reach, of);
	}
	for (let x = start + 0.12; x < end; x += 2.3)
		bar(shape, f, [x, y - 0.12, 0], [x, y, reach - 0.04], 0.042, 0.045, dark);
}

function face(
	out: Out,
	f: Frame,
	b: Building,
	span: number,
	k: number,
	side = false,
) {
	const front = frontOf(out, f, b, span, k, side);
	storeys(front);
	fascia(front);
	behind(front);
	glass(front);
	canopy(front);
}

/** The other walls of a building, its roof and what stands on that. */
function finish(
	shape: Built,
	anchor: Building,
	b: Building,
	x: number,
	z: number,
	wall: Of,
) {
	const w = b.width / 2,
		h = highOf(b);
	const f = frame([x, 0, z]);
	board(shape, f, [-w, 0, -b.depth], [w, h, -b.depth + 0.18], wall);
	board(shape, f, [-w, 0, -b.depth], [-w + 0.15, h, 0], wall);
	if (b !== anchor) board(shape, f, [w - 0.15, 0, -b.depth], [w, h, 0], wall);
	board(shape, f, [-w, h - 0.14, -b.depth], [w, h, 0], {
		stuff: "concrete",
		tint: [0.33, 0.33, 0.32],
	});
	board(shape, f, [-2, h, -11], [2, h + 2.36, -7], wall);
	board(shape, f, [-2.14, h + 2.36, -11.14], [2.14, h + 2.49, -6.86], sill);
	const count = 1 + (b.seed % 3);
	const vent = within(frame([x, h, -4.73]), [b.seed % 2 ? 1 : -1, 0, 0]);
	for (let i = 0; i < count; i++) {
		const u = (i - (count - 1) / 2) * 1.32;
		board(shape, vent, [u - 0.51, 0, -0.57], [u + 0.51, 0.37, 0.57], sill);
		turned(
			shape,
			vent,
			[u, 0, 0],
			[
				[0.34, 0.37],
				[0.34, 0.57],
				[0.49, 0.75],
				[0.49, 0.88],
				[0, 0.96],
			],
			dark,
		);
	}
	const chim = frame([x - w + 0.69, h, -11.83]);
	const top = 2.16 + 0.29 * (b.seed % 5);
	board(shape, chim, [-0.42, 0, -0.81], [0.42, top, 0.81], wall);
	board(shape, chim, [-0.52, top, -0.91], [0.52, top + 0.17, 0.91], sill);
	for (const z of [-0.48, 0, 0.48])
		turned(
			shape,
			chim,
			[0, top + 0.17, z],
			[
				[0.164, 0],
				[0.164, 0.53],
				[0.192, 0.55],
				[0.192, 0.64],
				[0.132, 0.64],
				[0.132, 0.37],
			],
			dark,
		);
}

/** The entrances of the office buildings across the streets. */
function lobbies(shape: Built, lines: Worded[], city: City) {
	for (const { building: b, x, z, lobby } of city.lots) {
		if (!lobby) continue;
		const ground = b.tiers[0]!;
		const width = ground.x1 - ground.x0;
		if (width < 7) continue;
		const half = Math.min(4.3, width * 0.35),
			y = Math.min(3.56, b.ground - 0.55);
		const f = frame(
			[x - ground.z1, 0, z + ground.x1 - Math.min(11, width / 2)],
			-Math.PI / 2,
		);
		board(shape, f, [-half, y, -0.08], [half, y + 0.36, 2.3], dark);
		board(shape, f, [-half + 0.15, y - 0.04, 0.06], [half - 0.15, y, 2.2], {
			stuff: "lamp",
			tint: ivory,
		});
		lines.push({
			in: within(f, [0, 0, 2.316]),
			at: [0, y + 0.18],
			words: "280   LINDEN   PLAZA",
			type: "heavy",
			high: 0.219,
			most: 2 * half - 0.4,
			down: false,
			ink: ivory,
			seed: 128,
		});
		if (width > 19) {
			// The stone end pier anchors the entrance canopy.
			for (const p of [half + 0.22, 9.9]) {
				board(shape, f, [p - 0.34, 0, -0.14], [p + 0.34, b.ground, 0.32], sill);
				for (let y = 0.22; y < b.ground; y += 0.6)
					board(
						shape,
						f,
						[p - 0.35, y, 0.315],
						[p + 0.35, y + 0.027, 0.33],
						dark,
					);
			}
			board(shape, f, [5.07, 0.08, 0], [9.2, 0.74, 0.49], sill);
			for (let j = 0; j < 10; j++)
				turned(
					shape,
					f,
					[5.31 + 0.4 * j, 0.74, 0.26],
					[
						[0.18, 0],
						[0.22, 0.22],
						[0.13, 0.47],
						[0.018, 0.55],
					],
					{ stuff: "leaves", tint: [0.24, 0.34, 0.18] },
					8,
				);
			board(shape, f, [5.24, 2.48, 0], [9.22, 3.19, 0.14], dark);
			lines.push({
				in: within(f, [0, 0, 0.145]),
				at: [7.22, 2.825],
				words: "PLAZA   280",
				type: "heavy",
				high: 0.35,
				most: 3.64,
				down: false,
				ink: ivory,
				seed: 128,
			});
		}
		for (const s of [-1, 1]) {
			const a = s * (half - 0.32);
			board(shape, f, [a - 0.18, 0, 1.56], [a + 0.18, y, 1.93], sill);
			board(shape, f, [a - 0.24, 0, 1.51], [a + 0.24, 0.42, 1.98], dark);
		}
		for (let i = -2; i <= 2; i++)
			board(shape, f, [i - 0.05, 0, -0.17], [i + 0.05, y, 0.07], dark);
		board(shape, f, [-2, 2.55, -0.15], [2, 2.65, 0.09], dark);
		for (const u of [-0.16, 0.16])
			bar(shape, f, [u, 0.75, 0.1], [u, 1.5, 0.1], 0.036, 0.04, sill);
	}
}

export function cityShape(city: City) {
	const shape = built(),
		net = built(),
		panes = built(),
		lines: Worded[] = [];
	const { anchor, asked, shops } = city;
	const out: Out = { shape, panes, lines, city };
	pavement(shape, lines, city);
	sidewalkSheds(shape, net, lines, city.sheds, asked.streetName);
	storefronts(shape, panes, lines, city.stores);
	streetWalls(shape, city);
	lobbies(shape, lines, city);
	const brick: Of = { stuff: "brick", tint: [0.48, 0.29, 0.23] };
	finish(shape, anchor, anchor, -WIDTH / 2, 0, brick);
	board(shape, frame([0, 0, 0]), [-WIDTH, -0.045, -DEPTH], [0, 0, 0], sill);
	face(out, frame([-WIDTH / 2, 0, 0]), anchor, WIDTH, 0);
	face(out, frame([0, 0, -DEPTH / 2], Math.PI / 2), anchor, DEPTH, 0, true);
	shops.forEach(({ building: b, x }, i) => {
		if (i >= 3) return;
		finish(shape, anchor, b, x, 0, brick);
		if (i === 0 && asked.district !== "office")
			roofTank(shape, frame([x, highOf(b), -13.93]));
		face(out, frame([x, 0, 0]), b, b.width, i + 1);
	});
	return { shape, panes, net, lines, blocks: cityBlocks(city, shape) };
}
