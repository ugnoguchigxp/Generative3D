import { architecture, windowSize } from "./architecture";
import { windowBay } from "./windows";
import { roofline } from "./roofline";
import {
	courtyardFront,
	galleryBase,
	courtBeds,
	cupola,
	clockFace,
	pilasters,
	streetShade,
} from "./fronts";
import { forecourt, furnish, squareUse } from "./square";
import { canalOf, quay } from "./quay";
import {
	bar,
	built,
	joined,
	frame,
	point,
	sheet,
	turned,
	within,
	type Of,
} from "../house/pieces";
import type { V } from "../vector";
import { randomOf } from "../random";
import { onSite, portico, type Site } from "./index";
import { pave } from "./paving";
import { promenade } from "./promenade";
import type { Lot } from "./lots";

import { stone, chalk, oak, iron, tools, type Drawing } from "./details";
import { isShop, shop, lantern } from "./shops";
import { creeper, windowGarden } from "./growth";
const slate: Of = { stuff: "slate", tint: [0.267, 0.304, 0.366] };
/** What the drawing of one house goes by, all the way from its foot to its roof. */
function houseOf(draw: Drawing, site: Site, lot: Lot, near: boolean) {
	const { region, seen, district } = site;
	const {
		role,
		key,
		x,
		y,
		z,
		turn,
		width: w,
		depth: d,
		floors,
		level: h,
	} = lot;
	const f = frame([x, y, z], turn),
		out = draw.shape;
	const { box, rail, arch } = tools(out, f);
	const r = randomOf(key, 4);
	const london = region === "london" && Math.abs(Math.sin(turn)) < 0.9,
		dutch = region === "amsterdam";
	const style = architecture(site, lot);
	const spanish = region === "madrid";
	const classical =
		region === "vienna" ||
		(region === "budapest" && seen >= 1800) ||
		region === "paris";
	const madrid = region === "madrid" && district === "square";
	const under = portico(site) && z < 0;
	const arcade =
		under || (madrid && role === "house" && Math.abs(Math.sin(turn)) < 0.1);
	const gallery =
		role === "wing" &&
		district === "court" &&
		(region === "vienna" || (region === "budapest" && seen === 1890)) &&
		Math.abs(z) <= 6;
	const { wall, rim, paint, bays } = style;
	const eaves = h * floors,
		half = w / 2;
	const front = arcade ? (under ? 3.6 : 2.6) : 0;
	const bay = w / bays;
	const door = london ? 0 : Math.floor(r() * bays);

	const through =
		role === "gate" || (role === "wing" && Math.abs(Math.sin(turn)) > 0.9);
	const omit = through ? "fb" : "f";
	const openShop = isShop(site, lot);
	return {
		draw,
		site,
		lot,
		near,
		region,
		seen,
		role,
		key,
		x,
		z,
		turn,
		w,
		d,
		floors,
		h,
		f,
		out,
		box,
		rail,
		arch,
		london,
		dutch,
		style,
		spanish,
		classical,
		madrid,
		arcade,
		gallery,
		wall,
		rim,
		paint,
		bays,
		eaves,
		half,
		front,
		bay,
		door,
		through,
		omit,
		openShop,
	};
}
type House = ReturnType<typeof houseOf>;

function building(draw: Drawing, site: Site, lot: Lot, near: boolean) {
	if (lot.role === "gap") return;
	const house = houseOf(draw, site, lot, near);
	const {
		region,
		seen,
		role,
		key,
		z,
		turn,
		w,
		floors,
		h,
		f,
		london,
		style,
		arcade,
		gallery,
		rim,
		bays,
		eaves,
		half,
		front,
		bay,
		door,
		through,
		openShop,
	} = house;
	if (lot.garden)
		forecourt(draw, site, lot, f, (door + 0.5) * bay - half, near);
	if (portico(site) && z > 0 && seen >= 1860 && key % 3 !== 0 && w > 2.9)
		streetShade(draw, f, lot, z - (3.6 - site.left));
	if (
		style.ring &&
		!gallery &&
		!through &&
		!arcade &&
		near &&
		floors >= 3 &&
		bay > 2.36
	)
		pilasters(draw, f, lot, bays, rim);
	groundFloor(house);
	secondFront(house);
	if (
		region === "budapest" &&
		role === "wing" &&
		Math.abs(Math.sin(turn)) < 0.1
	) {
		if (gallery && floors > 1) galleryBase(draw, f, lot, bays, near);
		if (floors === 1 && w > 12 && Math.abs(z) >= 6)
			courtBeds(draw, f, lot, near);
	}
	if (
		near &&
		!arcade &&
		role !== "gate" &&
		role !== "wing" &&
		bay > 1.9 &&
		!london &&
		(!openShop || half > 4.99) &&
		key % 7 < 3
	) {
		const side = door === 0 ? 1 : -1;
		creeper(
			draw,
			f,
			side * (half - 0.358),
			0.124,
			Math.min(eaves - 0.45, 3.8 + (key % 4)),
			key,
		);
		if (!site.bend && Math.abs(z) > 2.5 && !openShop)
			draw.fittings.push({
				name: "potted",
				turn,
				at: point(f, [side * (half - 0.42), 0, 0.451]),
			});
	}
	for (let l = 0; l < floors; l++) {
		const face = l ? front : 0;
		if (role === "gate" && (l === 0 || l * h + 0.92 < 3.96)) continue;
		if (!l && openShop) continue;
		storey(house, l, face);
		openings(house, l, face);
	}
	roofs(house);
}

function groundFloor(house: House) {
	const {
		draw,
		site,
		lot,
		near,
		region,
		seen,
		role,
		w,
		d,
		h,
		f,
		out,
		box,
		arch,
		london,
		arcade,
		wall,
		eaves,
		half,
		front,
		omit,
		openShop,
	} = house;
	if (role === "gate") {
		const wide = Math.min(w - 0.55, 3.78);
		for (const side of [-1, 1])
			box((side * (w + wide)) / 4, -0.6, 0, (w - wide) / 2, 4.56, d, wall);
		arch(0, 2.52, 0, wide, 1.32, d, wall);
		if (w >= 10) {
			courtyardFront(draw, f, lot, wide, near);
			courtyardFront(draw, within(f, [0, 0, -d], Math.PI), lot, wide, near);
		}
		if (near) {
			const backFrame = within(f, [0, 0, -d], Math.PI);
			const back = tools(out, backFrame);
			for (const sign of [-1, 1]) {
				const side = within(
					f,
					[(sign * wide) / 2, 0, -d / 2],
					(-sign * Math.PI) / 2,
				);
				const jamb = tools(out, side);
				jamb.box(0, 0, 0.034, d, 2.5, 0.05, stone);
				jamb.box(0, 0.015, 0.122, d, 0.263, 0.15, stone);
				jamb.box(0, 2.36, 0.132, d, 0.173, 0.14, chalk);
				lantern(draw, side, 0, 1.982, 0.038);
				for (let j = 0; j < 3; j++) {
					const x = (d - 0.427) * (j / 2 - 0.5);
					jamb.box(x, 0.01, 0.094, 0.362, 2.37, 0.097, stone);
					jamb.box(x, 0.04, 0.167, 0.44, 0.41, 0.174, stone);
					jamb.box(x, 2.2, 0.16, 0.47, 0.16, 0.16, stone);
				}
			}
			for (const plane of [f, backFrame])
				for (const side of [-1, 1])
					lantern(draw, plane, side * (wide / 2 + 0.117), 2.01, 0.114);

			for (const face of [tools(out, f), back]) {
				for (const side of [-1, 1]) {
					face.box(
						side * (wide / 2 + 0.115),
						-0.07,
						0.11,
						0.23,
						2.64,
						0.13,
						stone,
					);
					face.box(
						side * (wide / 2 + 0.115),
						2.42,
						0.18,
						0.32,
						0.18,
						0.21,
						chalk,
					);
				}
				face.box(0, 3.68, 0.13, 0.38, 0.45, 0.15, stone);
			}
			for (let i = 0; i <= 12; i++) {
				const a = (i / 12) * Math.PI;
				if (i === 12) break;
				const b = ((i + 1) / 12) * Math.PI;
				bar(
					out,
					f,
					[(Math.cos(a) * wide) / 2, 2.52 + 1.32 * Math.sin(a), -d - 0.055],
					[(Math.cos(b) * wide) / 2, 2.52 + 1.32 * Math.sin(b), -d - 0.055],
					0.18,
					0.16,
					stone,
					[0, 0, 1],
				);
			}
		}
		if (region === "budapest" && seen === 1750 && near)
			for (const sign of [-1, 1]) {
				const side = within(
					f,
					[(sign * wide) / 2, 0, -d / 2],
					(-sign * Math.PI) / 2,
				);
				const seat = tools(out, side);
				seat.box(0, 0.2, 0.36, 2, 0.3, 0.36, stone);
				seat.arch(0, 1.43, 0.18, 1.9, 0.97, 0.17, stone);
			}
		box(0, 3.96, 0, w, eaves - 3.96, d, wall, omit);
	} else {
		if (openShop) shop(draw, site, lot, f, wall, near, arcade);
		else {
			const foot = london ? 1.6 : 0.8;
			box(0, -foot, 0, w, h + foot, d, wall, omit);
			box(0, -foot, 0, w, foot, 0.01, wall, "blrtd");
		}
		if (arcade) {
			const count = Math.max(1, Math.round(w / 3.65)),
				step = w / count;
			for (let j = 0; j <= count; j++) {
				const a = -half + j * step;
				const at = a + (j === 0 ? 0.115 : j === count ? -0.115 : 0);
				const diameter = j === 0 || j === count ? 0.23 : 0.46;
				box(at, -0.26, front, diameter, h + 0.26, 0.44, stone);
				box(at, -0.1, front + 0.07, diameter + 0.06, 0.55, 0.59, stone);
				box(at, h - 1.62, front + 0.06, diameter + 0.06, 0.22, 0.55, stone);
				if (j < count)
					arch(a + step / 2, h - 1.43, front, step - 0.44, 1.18, 0.44, wall);
			}
			box(0, h - 0.28, front, w, 0.28, front, wall);
			if (near)
				for (let i = 0; i < Math.ceil(w / 0.58); i++)
					box(
						-half + 0.27 + i * 0.58,
						h - 0.37,
						front - 0.37,
						0.12,
						0.16,
						front - 0.37,
						oak,
					);
		}
	}
}

function secondFront(house: House) {
	const {
		draw,
		lot,
		near,
		role,
		w,
		d,
		floors,
		h,
		f,
		out,
		box,
		style,
		classical,
		wall,
		rim,
		bays,
		eaves,
		half,
		bay,
		through,
		openShop,
	} = house;
	// The same window reveals face the street and the inner court.
	if (through) {
		const reverse = within(f, [0, 0, -d], Math.PI);
		const back = tools(out, reverse);
		if (role !== "gate") back.box(0, -0.8, 0, w, 0.8, 0.01, wall, "blrtd");
		back.box(0, eaves - 0.264, 0.259, w, 0.241, 0.264, rim, "b");
		for (let l = role === "gate" ? 1 : 0; l < floors; l++) {
			const base = l * h;
			if (l > 0 && (role !== "gate" || l > 1))
				back.box(0, base + 0.04, 0.11, w, 0.15, 0.14, rim);
			const { ww, wh, sill, arch } = windowSize(
				style,
				lot,
				l,
				bay,
				false,
				false,
			);
			for (let j = 0; j < bays; j++)
				windowBay(
					draw,
					reverse,
					style,
					lot,
					{
						x: bay * (j + 0.5) - half,
						bottom: base + sill,
						z: 0,
						w: ww,
						h: wh,
						bay,
						l,
						j,
						balcony: false,
						arch,
						gallery: false,
					},
					near,
				);
		}
	}
	if (near && role !== "gate" && !openShop) {
		const base = classical ? stone : oak;
		box(0, 0.015, 0.085, w, 0.18, 0.093, base);
		if (classical)
			for (const sign of [-1, 1]) {
				for (let j = 0; j < 8; j++) {
					const width = j % 2 ? 0.34 : 0.54;
					box(sign * (half - width / 2), j * 0.4, 0.09, width, 0.382, 0.1, rim);
				}
			}
	}
}

function storey(house: House, l: number, face: number) {
	const {
		near,
		region,
		role,
		z,
		w,
		d,
		h,
		f,
		out,
		box,
		rail,
		london,
		classical,
		madrid,
		gallery,
		wall,
		rim,
		bays,
		half,
		bay,
		omit,
	} = house;
	const a = l * h;
	if (l > 0 && role !== "gate") box(0, a, face, w, h, d + face, wall, omit);

	if (role !== "gate" && l > 0 && (classical || madrid || london))
		box(0, a - 0.13, face + 0.12, w, 0.19, 0.25, rim);
	if (gallery && l > 0) {
		box(0, a - 0.21, 1.08, w, 0.21, 1.08, stone);
		const stairs = Math.abs(z) > 3.9 && w > 9 && region === "vienna";
		if (stairs) {
			const steps = Math.ceil(h / 0.18),
				run = steps * 0.28;
			const x = -half + 0.25;
			for (let i = 0; i < steps; i++) {
				const at = x + 0.28 * i;
				box(
					at,
					a - h + ((i + 1) * h) / steps - 0.1,
					1.98,
					0.287,
					0.1,
					0.9,
					stone,
				);
			}
			for (const outZ of [1.12, 1.93])
				bar(
					out,
					f,
					[x, a - h - 0.1, outZ],
					[x + run, a - 0.1, outZ],
					0.11,
					0.17,
					iron,
				);
			box(x + run + 0.42, a - 0.16, 1.98, 1.14, 0.16, 0.92, stone);
			bar(
				out,
				f,
				[x, a - h + 0.9, 1.93],
				[x + run, a + 0.9, 1.93],
				0.067,
				0.065,
				iron,
			);
			for (let i = 0; i <= steps; i += 2)
				box(
					x + 0.28 * i,
					a - h + (i * h) / steps,
					1.95,
					0.042,
					0.9,
					0.042,
					iron,
				);
			if (near) rail(0.6 + run / 2, a, 1.02, w - run - 1.2);
		} else if (near) rail(0, a, 1.02, w);
		else box(0, a + 0.83, 1.04, w, 0.08, 0.08, iron);
		// In Pest the stone piers carry the first gallery. The posts above
		// them must line up with the piers and leave the arches open.
		if (region === "budapest") {
			if (l > 1)
				for (let j = 0; j <= bays; j++)
					box((w - 0.19) * (j / bays - 0.5), a - h, 1, 0.11, h, 0.11, iron);
		} else {
			for (let j = 0; j < bays; j++)
				box(-half + bay * (j + 0.5), a - h, 1, 0.11, h, 0.11, iron);
		}
	}
}

function openings(house: House, l: number, face: number) {
	const {
		draw,
		lot,
		near,
		seen,
		role,
		key,
		turn,
		w,
		floors,
		h,
		f,
		out,
		box,
		rail,
		london,
		dutch,
		style,
		spanish,
		classical,
		madrid,
		arcade,
		gallery,
		wall,
		rim,
		paint,
		bays,
		half,
		bay,
		door,
	} = house;
	const a = l * h;
	for (let j = 0; j < bays; j++) {
		const at = bay * (j + 0.5) - half;
		const entry = l === 0 && door === j;
		const balcony =
			l > 0 &&
			role !== "gate" &&
			!gallery &&
			(madrid ||
				(spanish && (l === 1 || (l + 1 < floors && key % 3 !== 1))) ||
				(classical && l === 1 && j === Math.floor(bays / 2)));
		const { ww, sill, wh, arch } = entry
			? {
					ww: Math.min(bay * 0.705, 1.32),
					sill: london ? 0.64 : dutch ? 0.45 : 0.03,
					wh: london ? 1.98 : 2.21,
					arch: false,
				}
			: windowSize(style, lot, l, bay, balcony, gallery);
		const b = a + sill,
			top = b + wh;
		const of: Of = { ...paint, stuff: "planks" };
		if (entry) {
			box(at, a, face, bay, h, 0.01, wall, "blrtd");
			box(at, b, face + 0.042, ww, wh, 0.047, of, "blrtd");
			for (const side of [-1, 1]) {
				box(
					at + side * (ww * 0.5 + 0.078),
					b - 0.06,
					face + 0.137,
					0.159,
					wh + 0.16,
					0.168,
					rim,
					"b",
				);
				box(
					at + side * (ww * 0.5 + 0.078),
					b - 0.063,
					face + 0.174,
					0.214,
					0.335,
					0.188,
					stone,
					"b",
				);
			}
			if (!london && !dutch) {
				box(at, top, 0.16, ww + 0.33, 0.14, 0.17, rim, "b");
				box(at, top + 0.14, 0.22, ww + 0.45, 0.085, 0.245, rim);
			}
		} else
			windowBay(
				draw,
				f,
				style,
				lot,
				{
					x: at,
					bottom: b,
					z: face,
					w: ww,
					h: wh,
					bay,
					l,
					j,
					balcony,
					arch,
					gallery,
				},
				near,
			);
		if (near) {
			if (!entry) {
				if (
					!balcony &&
					l < 3 &&
					!gallery &&
					bay > 1.9 &&
					(key + j * 13 + l * 17) % (london ? 7 : 5) < (london ? 1 : 2)
				) {
					const width = ww * 0.92;
					const bed: Of = { stuff: "old-wood", tint: [0.428, 0.247, 0.126] };
					box(at, b + 0.006, face + 0.404, width, 0.182, 0.308, bed);
					box(at, b + 0.153, face + 0.424, width + 0.05, 0.048, 0.346, oak);
					for (const sign of [-1, 1])
						box(
							at + sign * width * 0.373,
							b - 0.087,
							face + 0.431,
							0.038,
							0.263,
							0.335,
							iron,
						);
					windowGarden(
						draw,
						f,
						at,
						b + 0.2,
						face + 0.312,
						width,
						key + j * 17 + l,
					);
				}
			} else {
				for (const sign of [-1, 1])
					for (const off of [0.2, 1.03])
						box(
							at + sign * ww * 0.224,
							b + off,
							0.071,
							ww * 0.355,
							off === 0.2 ? 0.66 : 0.83,
							0.042,
							paint,
						);
				draw.fittings.push({
					name: "ringKnocker",
					at: point(f, [at - 0.12, b + 1.42, 0.076]),
					turn,
				});
				if (spanish && bay > 2.28 && !arcade)
					draw.fittings.push({
						name: "urn",
						at: point(f, [at + 0.94, 0, 0.31]),
						turn,
					});
				if (seen >= 1650 || arcade || key % 3 === 0)
					lantern(draw, f, at + Math.min(bay * 0.42, 0.913), 2.135, 0.11);
			}
		}
		if (entry && near && (london || dutch)) {
			const light = within(f, [at, b + wh, 0]);
			const fan = Array.from({ length: 17 }, (_, i): [number, number] => [
				ww * 0.5 * Math.cos((i * Math.PI) / 16),
				0.39 * Math.sin((i * Math.PI) / 16),
			]);
			sheet(out, light, fan, [], 0.171, {
				stuff: "glass",
				tint: paint.tint,
				seed: key % 255,
			});
			for (let i = 1; i < 8; i++) {
				const [a, b] = fan[i * 2]!;
				bar(
					out,
					light,
					[0, 0, 0.18],
					[a, b, 0.18],
					0.022,
					0.026,
					iron,
					[0, 0, 1],
				);
			}
		}
		if (entry && (london || dutch)) {
			const steps = london ? 4 : 3;
			for (let i = 0; i < steps; i++)
				box(
					at,
					(sill * i) / steps,
					0.31 * (steps - i),
					1.53,
					sill / steps,
					0.31 * (steps - i),
					stone,
				);
			if (london) {
				box(at, -1.46, 1.94, 1.54, 1.47, 0.71, stone);
				for (const sign of [-1, 1]) {
					bar(
						out,
						f,
						[at + sign * 0.74, 0.91, 1.41],
						[at + sign * 0.74, 1.59, 0.08],
						0.05,
						0.06,
						iron,
					);
					box(at + sign * 0.74, 0, 1.4, 0.06, 0.92, 0.06, iron);
				}
				box(0, -1.5, 1.96, w, 1.51, 0.09, stone);
				box(0, -1.5, 1.94, w, 0.1, 1.94, stone);
				box(at, -1.44, 1.25, 1.54, 1.44, 1.26, stone);
				if (near) {
					const remain = half - at - 0.8;
					const other = half + at - 0.8;
					if (other > 0) rail(-half + other / 2, 0, 1.96, other);
					if (remain > 0) rail(half - remain / 2, 0, 1.96, remain);
					for (let k = 1; k < bays; k++)
						box(at + k * bay, -1.22, 0.06, 0.93, 0.78, 0.09, {
							...of,
							stuff: "glass",
						});
				}
			}
		}
		if (balcony) {
			const bw = Math.min(1.78, bay - 0.1);
			box(at, a - 0.05, face + 0.72, bw, 0.14, 0.73, rim);
			if (near) {
				rail(at, a + 0.08, face + 0.7, bw);
				for (const s of [-1, 1]) {
					box(
						at + s * (bw / 2 - 0.025),
						a + 0.9,
						face + 0.7,
						0.043,
						0.074,
						0.7,
						iron,
					);
					bar(
						out,
						f,
						[at + s * bw * 0.32, a - 0.52, face],
						[at + s * bw * 0.32, a - 0.07, face + 0.6],
						0.105,
						0.12,
						iron,
					);
				}
			} else box(at, a + 0.9, face + 0.7, bw, 0.08, 0.08, iron);
		}
	}
}

function roofs(house: House) {
	const {
		draw,
		lot,
		near,
		region,
		w,
		d,
		f,
		out,
		dutch,
		style,
		madrid,
		wall,
		eaves,
		front,
	} = house;
	const up = roofline(out, f, lot, style, front, near);
	if (lot.tower) {
		const tower = within(f, [0, eaves, -d / 2]),
			t = tools(out, tower);
		const level = up + (madrid ? 3.7 : 7.6),
			span = Math.min(w - 0.34, 4.75);
		t.box(0, 0, span / 2, span, level, span, wall);
		for (const dy of [-2.9, -0.22])
			t.box(
				0,
				level + dy,
				span / 2 + 0.13,
				span + 0.26,
				0.22,
				span + 0.26,
				stone,
			);
		for (let j = 0; j < 4; j++) {
			const wallFrame = within(tower, [0, 0, 0], (j * Math.PI) / 2);
			const side = tools(out, wallFrame);
			if (!madrid && !dutch)
				clockFace(draw, within(wallFrame, [0, level - 4.96, span / 2]), near);
			for (const sign of [-1, 1]) {
				side.box(
					0.65 * sign,
					level - 2.48,
					span / 2 + 0.04,
					0.72,
					1.68,
					0.08,
					iron,
				);
				side.box(
					0.65 * sign,
					level - 2.58,
					span / 2 + 0.15,
					0.96,
					0.12,
					0.21,
					chalk,
				);
			}
		}
		if (region === "vienna" || region === "budapest") {
			cupola(draw, tower, level, span);
			return;
		}
		const crown = within(tower, [0, level, 0], Math.PI / 4);
		turned(
			out,
			crown,
			[0, 0, 0],
			[
				[span * 0.76, 0],
				[1.5, 1.87],
				[0.69, 2.54],
				[0.53, 3.24],
				[0.93, 3.54],
				[0.27, 4.96],
				[0.04, 7.2],
			],
			slate,
			4,
		);
		turned(
			out,
			crown,
			[0, 7.2, 0],
			[
				[0, -0.21],
				[0.26, 0],
				[0, 0.32],
			],
			{ stuff: "iron", tint: [0.76, 0.55, 0.27] },
			10,
		);
	}
}

function drawing(): Drawing {
	return {
		shape: built(),
		fittings: [],
		lamps: [],
		trees: [],
		roadEnd: 0,
		trim: built(),
		trimStart: 0,
	};
}

/** A batch of neighbouring lots. The detailed and distant forms share a lot and frame. */
export function buildings(site: Site, lots: Lot[], near: boolean): Drawing {
	const draw = drawing();
	for (const lot of lots) building(draw, site, lot, near);
	if (draw.trim.index.length) {
		draw.trimStart = draw.shape.index.length;
		joined(draw.shape, frame([0, 0, 0]), draw.trim);
	}
	return draw;
}
/** In the frame of the first tangent. A continuous strip across every joint,
 * even where there are stairs or a sunken area beside it. */
export function streetscape(site: Site): Drawing {
	const draw = drawing();
	const { shape } = draw;
	const { region, from, to, bend, district, key, open } = site;
	const length = to - from;
	const origin = frame([0, 0, 0]);
	const pointAt = (s: number, t: number): V => {
		const a = s * bend;
		return [
			bend ? Math.sin(a) * (1 / bend - t) : s,
			onSite(site, from + s).y - site.y,
			bend ? (1 - Math.cos(a)) / bend + t * Math.cos(a) : t,
		];
	};
	pave(shape, site, pointAt);
	draw.roadEnd = shape.index.length;
	const canal = canalOf(site);
	if (canal) quay(draw, canal);
	else promenade(draw, site, pointAt);
	const rng = randomOf(key, 6);
	const use = squareUse(site);
	const south = region === "madrid";
	function tree(s: number, z: number) {
		const at = pointAt(s, z);
		const garden = district === "garden" || site.reference;
		const sort = south
			? garden && (site.reference || rng() < 0.55)
				? "olive"
				: "cypress"
			: garden && rng() < 0.48
				? "oak"
				: "ash";
		const w = z < 0 ? site.left : site.right;
		const height =
			sort === "cypress"
				? 9
				: sort === "olive"
					? 5.9
					: sort === "oak"
						? 7.6
						: 11;
		const tall = Math.min(
			height * (0.87 + rng() * 0.22),
			(w - Math.abs(z) - 0.18) /
				(sort === "oak"
					? 0.52
					: sort === "cypress"
						? 0.09
						: sort === "olive"
							? 0.46
							: 0.32),
		);
		const bed = use?.kind === "railings" && Math.sign(z) === use.side;
		draw.trees.push({
			at: [at[0], at[1] + (site.reference || bed ? 0.18 : 0.015), at[2]],
			sort,
			tall,
			seed: rng() * 950,
			turn: rng() * Math.PI * 2,
			shade: 0.86 + 0.2 * rng(),
		});
		if (site.reference || bed) return;
		const { box } = tools(shape, frame(at));
		box(0, -0.07, 0.84, 1.68, 0.16, 1.68, stone);
		box(0, 0.09, 0.72, 1.44, 0.018, 1.44, {
			stuff: "earth",
			tint: [0.31, 0.258, 0.196],
		});
	}
	furnish(draw, site, pointAt, tree);
	const planted = site.reference && region === "madrid" && site.seen === 1860;
	if (planted) {
		// Four parterres leave the centre walk and the routes from the side gates open.
		for (const sign of [-1, 1])
			for (const side of [-1, 1]) {
				const x = length / 2 + sign * 13,
					z = side * 10;
				const { box } = tools(shape, frame(pointAt(x, z)));
				box(0, -0.24, 6, 17, 0.47, 12, stone);
				box(0, 0.23, 5.74, 16.5, 0.045, 11.48, {
					stuff: "earth",
					tint: [0.285, 0.31, 0.17],
				});
				for (const e of [-1, 1]) {
					const hedge: Of = { stuff: "leaves", tint: [0.22, 0.31, 0.15] };
					box(0, 0.25, e * 5.19 + 0.25, 15.7, 0.6, 0.5, hedge);
					box(e * 7.6, 0.25, 5, 0.5, 0.6, 10, hedge);
					for (const row of [-1, 1]) tree(x + e * 5.75, z + row * 3.45);
				}
			}
	}
	if (
		district === "garden" ||
		district === "avenue" ||
		district === "edge" ||
		(district === "square" && region !== "madrid")
	) {
		for (const side of [-1, 1]) {
			const wide = side === 1 ? site.right : site.left;
			if (wide < 7 || (use?.side === side && use.kind === "railings")) continue;
			for (let s = 9.8; s < length - 9.6; s += 7.5 + rng() * 2.5) {
				if (
					(district === "edge" || district === "square") &&
					side === open &&
					Math.abs(s - length / 2) < 3
				)
					continue;
				if (
					use?.side === side &&
					use.kind === "pavilion" &&
					Math.abs(s - length / 2) < 5
				)
					continue;
				if (canal) {
					tree(s, side * 16.42);
					continue;
				}
				tree(s, side * (wide - Math.min(wide * 0.45, 4.2)));
				if (wide > 16 && (use?.side !== side || use.kind !== "market"))
					tree(s, side * 5);
			}
		}
	}
	if (
		(district === "edge" && !canal) ||
		(district === "square" && region !== "madrid" && use?.kind !== "railings")
	) {
		const foot = pointAt(length / 2, (portico(site) ? 1 : open) * 8);
		turned(
			shape,
			origin,
			foot,
			[
				[0, -0.2],
				[1.88, -0.2],
				[1.88, 0.39],
				[1.97, 0.45],
				[1.97, 0.6],
				[1.74, 0.6],
				[1.74, 0.21],
				[0, 0.21],
			],
			stone,
			24,
		);
		turned(
			shape,
			origin,
			foot,
			[
				[0, 0.44],
				[1.74, 0.44],
			],
			{ stuff: "water", tint: [0.32, 0.48, 0.49] },
			24,
		);
		turned(
			shape,
			origin,
			foot,
			[
				[0.46, 0.21],
				[0.27, 1.5],
				[0.84, 1.65],
				[0.94, 1.88],
				[0.19, 1.94],
				[0.19, 2.36],
				[0, 2.54],
			],
			stone,
			16,
		);
	}
	return draw;
}
