import { panelledDoor } from "./joinery";
import { statue, votiveAltar } from "./dedications";
import { sanctuary } from "./temple";
import { frieze, face } from "./ornament";
import { centre, profiles } from "./districts";
import { hill } from "./hill";
import { ascent } from "./procession";
import { frame, quad, sheet, toned } from "../house/pieces";

import { randomOf } from "../random";
import {
	base,
	blue,
	clay,
	cream,
	dark,
	red,
	stone,
	surface,
	wood,
	workshop,
} from "./build";
import { columnHeight, floor, pitch, type GreekTown } from "./plan";

export function colonnade({ stoa, columns, monuments }: GreekTown) {
	const yard = workshop();
	const { box, slope, props } = yard;
	const { x, z, wide: w, deep: d } = stoa;
	const top = floor + columnHeight;
	props.push(...columns);
	statue(yard, monuments, "orator");
	for (let k = 0; k < 2; k++) box(stone, x, k * 0.15, z, w, 0.15, d - 0.36 * k);
	box(stone, x, 0.3, z, w, 0.13, d - 0.72);
	yard.pave("portico", x, floor, z, w, d - 0.72, 0.02);
	box(cream, x, floor, z, w, top + 0.73 - floor, 0.38);
	for (const side of [x, x + w - 0.3]) {
		box(cream, side, floor, z + 0.38, 0.3, top + 0.72 - floor, 6.98);
		box(red, side - 0.015, floor, z + 0.36, 0.33, 0.85, 7.018);
	}
	box(red, x + 0.3, floor, z + 0.38, w - 0.6, 0.93, 0.06);
	box(stone, x + 0.3, 1.38, z + 0.38, w - 0.6, 0.1, 0.09);
	for (let i = 0; i < columns.length - 1; i += 2) {
		const mid = columns[i]!.x + pitch / 2;
		box(wood, mid - 0.75, floor, z + 0.38, 1.5, 2.36, 0.105);
		box(dark, mid - 0.61, floor, z + 0.485, 1.22, 2.21, 0.04);
		panelledDoor(yard.shape, mid, z + 0.38);
	}
	frieze(
		yard.shape,
		frame([x + w / 2, 0, 8.66]),
		columns.length - 1,
		pitch,
		top,
		0.68,
	);
	for (const edge of [x, x + w - 0.899]) {
		box(stone, edge, top, 8.108, 0.899, 0.32, 0.54);
		box(cream, edge, top + 0.32, 8.108, 0.899, 0.501, 0.54);
		box(stone, edge, top + 0.821, 8.06, 0.899, 0.108, 0.774);
	}
	const pediment = face(yard.shape, frame([x + w / 2, 0, 9.09]));
	for (const c of columns) {
		box(wood, c.x - 0.103, top, z + 0.35, 0.206, 0.32, 6.79);
	}
	// A continuous ceiling and the transverse boards that receive the ends of the rafters.
	box(dark, x, top + 0.33, z + 0.36, w, 0.079, 6.81);
	for (let j = 0; j < 6; j++) {
		box(
			wood,
			x + 0.29,
			top + 0.203,
			z + 0.52 + j * 1.243,
			w - 0.58,
			0.127,
			0.144,
		);
		box(
			red,
			x + 0.29,
			top + 0.178,
			z + 0.542 + j * 1.243,
			w - 0.58,
			0.026,
			0.096,
		);
	}
	for (const side of [x + 0.318, x + w - 0.58]) {
		box(stone, side, 1.29, z + 0.44, 0.263, 0.105, 6.92);
		box(blue, side, 1.398, z + 0.44, 0.263, 0.053, 6.92);
	}
	for (let j = 1; j < columns.length - 1; j += 2) {
		const mid = columns[j]!.x + pitch / 2;
		box(stone, mid - 0.814, 0.871, z + 0.6, 1.628, 0.123, 0.436);
		for (const s of [-1, 1])
			box(stone, mid + s * 0.5 - 0.118, 0.45, z + 0.638, 0.236, 0.421, 0.391);
	}
	const ridge = top + 2.4;
	box(cream, x + 0.16, top + 0.32, z + 0.08, w - 0.32, 0.655, 0.35);
	for (const a of [x, x + w - 0.3]) {
		box(cream, a, top + 0.72, z, 0.3, 0.26, 7.3);
	}
	// West and east tympana.
	for (const sign of [-1, 1]) {
		const a = sign < 0 ? x + 0.15 : x + w - 0.15;
		const f = frame([a, top + 0.96, 4.7], (sign * Math.PI) / 2);
		quad(
			yard.shape,
			f,
			[
				[-3.7, 0, 0],
				[3.7, 0, 0],
				[0.04, 1.33, 0],
				[-0.04, 1.33, 0],
			],
			cream,
		);
	}
	slope(clay, x - 0.4, 0.35, w + 0.8, 4.35, top + 0.9, ridge);
	slope(clay, x - 0.4, 4.7, w + 0.8, 4.35, ridge, top + 0.9);
	box(red, x - 0.47, ridge - 0.06, 4.57, w + 0.94, 0.17, 0.26);
	for (let i = 0; i < Math.floor((w + 0.8) / 0.36); i++) {
		const a = x - 0.27 + i * 0.36;
		box(red, a, top + 0.88, 9.035, 0.094, 0.12, 0.096);
		if (i % 3 === 1)
			pediment.palm(a + 0.047 - x - w / 2, top + 1, 0.05, 0.228, cream, red);
	}
	return yard.result;
}

export function fountain({ water, outlets, vessels, monuments }: GreekTown) {
	const yard = workshop();
	const { x, z, wide: w } = water;
	const { box, slope, props } = yard;
	yard.details.push({ piece: "basin", colour: "blue", x, y: 0, z, turn: 0 });
	box(blue, x + 0.16, 2.29, z + 0.69, w - 0.32, 0.22, 0.74);
	box(cream, x + 0.07, 2.51, z + 0.65, w - 0.14, 0.24, 0.87);
	for (const a of [x + 0.48, x + w - 0.87]) {
		box(stone, a, 0.15, z + 1.35, 0.39, 2.48, 1.67);
		box(cream, a - 0.05, 2.63, z + 1.35, 0.49, 0.15, 1.72);
	}
	slope(clay, x - 0.07, z + 0.31, w + 0.14, 3.17, 3.47, 2.75);
	for (const a of [x + 3.72, x + 7.28]) {
		box(stone, a - 0.12, 0.66, z + 2.72, 0.24, 1.96, 0.24);
		box(cream, a - 0.19, 2.51, z + 2.67, 0.38, 0.11, 0.34);
	}
	for (let i = 0; i < 9; i++)
		yard.beam(
			wood,
			[x + 0.61 + i * 1.22, 3.18, z + 0.75],
			[x + 0.61 + i * 1.22, 2.62, z + 3.2],
			0.122,
			0.16,
		);
	box(wood, x + 0.34, 2.615, z + 2.71, w - 0.68, 0.29, 0.3);
	props.push(...outlets, ...vessels);
	statue(yard, monuments, "poseidon");
	return yard.result;
}

export function paving(t: GreekTown, linked = false) {
	const yard = workshop();
	const { box } = yard;
	const border = t.square.x;
	const seafront = linked && t.values.polis === "syracuse";
	const earth = surface("earth", [0.735, 0.634, 0.492]);
	box(
		earth,
		linked ? centre.west : -240,
		-0.21,
		-220,
		linked ? centre.east - centre.west : 620,
		0.204,
		seafront ? 278 : 510,
	);
	for (const { x, z, wide, deep } of t.streets) {
		yard.pave("street", x, 0, z, wide, deep);
	}
	if (linked) {
		if (seafront) {
			// On either side of the bath peninsula, leave a view of the harbour from the acropolis.
			box(earth, 60, -0.21, 58, 62, 0.204, 73);
			for (const x of [60, 121.65]) box(base, x, -2.1, 58, 0.35, 2.16, 73);
			box(base, 60, -2.1, 131, 62, 2.16, 0.34);
			for (const [x, w] of [
				[centre.west, 60 - centre.west],
				[122, centre.east - 122],
			] as const) {
				box(base, x, -2.1, 58, w, 2.12, 0.36);
				box(stone, x, -0.04, 57.63, w, 0.13, 0.83);
			}
			box(
				surface("water", [0.161, 0.439, 0.526]),
				centre.west,
				-2,
				49,
				centre.east - centre.west,
				1.3,
				394,
			);
			for (const x of [centre.west, centre.east - 0.35])
				box(base, x, -2.1, 48, 0.35, 2.09, 10);
		}
		const street = t.streets[1]!;
		const end = street.x + street.wide;
		yard.pave(
			"street",
			centre.west,
			0,
			street.z,
			street.x - centre.west,
			street.deep,
		);
		yard.pave("street", end, 0, street.z, centre.east - end, street.deep);
	}
	yard.pave("agora", border, 0, 0, 47, 36);
	yard.pave("street", ascent.axis - 3, 0, ascent.start, 6, -5 - ascent.start);
	box(base, 0, -0.12, t.alley.z, 86, 0.12, 1.5);
	for (const z of [-0.54, 36]) box(stone, 0, -0.03, z, 86, 0.054, 0.54);
	for (const x of [86, border - 0.6]) box(stone, x, -0.03, 0, 0.6, 0.054, 36);
	for (const { x, z } of t.gardens) {
		yard.pole(
			base,
			[x, 0, z],
			[
				[1.12, 0],
				[1.12, 0.31],
				[0.88, 0.31],
				[0.88, 0.04],
			],
			16,
		);
		yard.pole(
			stone,
			[x, 0, z],
			[
				[1.24, 0.31],
				[1.24, 0.425],
				[0.79, 0.425],
				[0.79, 0.31],
			],
			16,
		);
		yard.pole(
			surface("earth", [0.43, 0.33, 0.22]),
			[x, 0, z],
			[
				[0.88, 0],
				[0.88, 0.23],
				[0.012, 0.23],
			],
			16,
		);
	}
	const b = t.home.entry[1];
	// Buildings along the two cross streets move with the edge of the grid.
	const chance = randomOf(257);
	for (const x of [-20, border + t.square.wide + 6])
		for (let i = 0; i < 3; i++) {
			const h = 3 + chance() * 2;
			box(cream, x, 0, i * 12, 14, h, 12);
			box(red, x - 0.16, h, i * 12, 14.32, 0.28, 12);
		}
	box(
		wood,
		t.home.entry[0] - 0.93,
		0,
		b === 0 ? -0.08 : b - 0.26,
		1.86,
		0.032,
		0.34,
	);
	return yard.result;
}

/** Houses beyond the streets, the hill and its temple. */
export function landscape(t: GreekTown, linked = false) {
	const yard = workshop();
	const { box, slope, details } = yard;
	const chance = randomOf(392);
	for (const z of [t.streets[0]!.z - 15, t.streets[1]!.z + 6])
		for (let i = -2; i <= 11; i++) {
			const x = i * 14;
			if (i === 6 && z < 0) continue;
			const hi =
				2.98 +
				chance() * 0.72 +
				(chance() < profiles[t.values.polis].upper ? 2.34 : 0);
			const plaster = surface(
				"plaster",
				toned(cream.tint, 0.79 + 0.2 * chance()),
			);
			const front = z < 0 ? z + 13 : z,
				dir = z < 0 ? 1 : -1,
				turn = z < 0 ? 0 : Math.PI;
			const door = x + 1.6 + chance() * 4.7;
			// The south avenue passes through this lot. Keep the other roofs on their original seed.
			if (
				(i === 6 && z > 0) ||
				(z < 0 && [t.theatre, t.assembly].some((site) => site.gate === x + 7))
			) {
				chance();
				continue;
			}
			if (t.values.polis === "sparta" && i % 3 === 1) {
				// Reserve small enclosures outside the residential core.
				box(surface("leaves", [0.511, 0.552, 0.316]), x, 0, z, 14, 0.022, 13);
				box(base, x, 0, front - dir * 0.32, 14, 0.78, 0.39);
				for (let j = 0; j < 6; j++)
					box(
						surface("earth", [0.51, 0.406, 0.274]),
						x + 0.85 + j * 2.12,
						0,
						z + 1,
						1.48,
						0.16,
						11,
					);
				continue;
			}
			if (
				linked &&
				t.values.polis === "syracuse" &&
				z > 0 &&
				[0, 2, 9, 10].includes(i)
			) {
				yard.pave("street", x, 0, z, 14, 15.5);
				for (let j = 0; j < 4; j++)
					box(wood, x + 1 + j * 3.6, 0, z + 12, 0.27, 0.89, 0.27);
				continue;
			}
			box(plaster, x, 0, z, 14, hi, 13);
			const colour = i % 3 ? "red" : "blue";
			if (i % 2 === 0)
				details.push({
					piece: "drying",
					colour,
					turn,
					x: x + 10.218,
					z: front,
					y: 0,
				});
			details.push({
				piece: i % 3 === 0 ? "herbs" : "stores",
				colour: "wood",
				turn,
				x: door + 1.948,
				z: front + 0.435 * dir,
				y: 0,
			});
			const trim = colour === "blue" ? blue : red;
			box(base, x, 0, front - 0.051, door - x - 0.91, 0.58, 0.112);
			box(
				base,
				door + 0.91,
				0,
				front - 0.051,
				x + 14 - door - 0.91,
				0.58,
				0.112,
			);
			box(wood, door - 0.91, 0, front - 0.036, 1.82, 2.36, 0.072);
			box(wood, door - 1.13, 2.29, front - 0.149, 2.26, 0.14, 0.298);
			for (const dx of [-0.44, 0.44])
				box(dark, door + dx - 0.377, 0.11, front - 0.058, 0.754, 2.04, 0.116);
			details.push({
				piece: "door",
				colour,
				x: door,
				y: 0,
				z: front + 0.111 * dir,
				turn,
			});
			for (const dx of [8.55, 11.86]) {
				details.push({
					piece: "shutter",
					colour: "wood",
					x: x + dx,
					y: 1.85,
					z: front,
					turn,
				});
			}
			if (hi > 4.5)
				for (const dx of [2.7, 6.5, 10.3])
					details.push({
						piece: "shutter",
						colour,
						x: x + dx,
						y: hi - 1.43,
						z: front,
						turn,
					});
			box(trim, x, hi - 0.304, front - 0.055, 14, 0.136, 0.11);
			box(wood, x, hi - 0.156, front - 0.146, 14, 0.157, 0.292);
			for (let a = 0; a < 12; a++)
				box(
					wood,
					x + 0.5 + 1.18 * a,
					hi - 0.229,
					front - 0.354,
					0.12,
					0.141,
					0.708,
				);
			const roof = surface("clay", toned(clay.tint, 0.79 + 0.24 * chance()));
			for (const sign of [-1, 1])
				sheet(
					yard.shape,
					frame([x + 7 + 6.99 * sign, hi, z + 6.5], (sign * Math.PI) / 2),
					[
						[-6.5, 0],
						[6.5, 0],
						[0, 1.73],
					],
					[],
					0,
					plaster,
				);
			slope(roof, x, z - 0.31, 14, 6.81, hi + 0.06, hi + 1.74);
			slope(roof, x, z + 6.5, 14, 6.81, hi + 1.74, hi + 0.06);
		}
	// Beyond the two cross streets, the next lots close the long sightline west.
	for (const z of linked ? [-4.21] : [-4.21, 38.558]) {
		box(cream, -19, 0, z - 2.06, 12.73, 4.36, 5.24);
		box(base, -6.28, 0, z - 2.06, 0.06, 0.611, 5.24);
		box(red, -6.29, 4.019, z - 2.06, 0.105, 0.162, 5.24);
		details.push({
			piece: "shutter",
			colour: "blue",
			x: -6.27,
			y: 2.48,
			z,
			turn: Math.PI / 2,
		});
		slope(clay, -19, z - 2.231, 12.96, 2.794, 4.4, 5.34);
		slope(clay, -19, z + 0.563, 12.96, 2.8, 5.34, 4.4);
		sheet(
			yard.shape,
			frame([-6.04, 4.31, z + 0.56], Math.PI / 2),
			[
				[-2.733, 0],
				[2.733, 0],
				[0, 1.03],
			],
			[],
			0,
			cream,
		);
	}
	hill(yard, linked);
	sanctuary(yard);
	for (const name of [
		"athena",
		"zeus",
		"ares",
		"apollo",
		"nike",
		"heracles",
	] as const)
		statue(yard, t.monuments, name);
	votiveAltar(yard, t.monuments.altar);
	return yard.result;
}
