import { batter, mitres } from "../grounds/rampart/sections";
import { sidesOf } from "../castle/ground";
import { fits } from "./precincts";
/** Ramparts, houses, relief and crossings outside the main residence. */
import { corner, quad, turned, toned, type Of, type P } from "../house/pieces";
import { triangulated } from "../triangles";
import { HOME, steps, type Work } from "../landmark/kit";
import { hipAndGable, sag } from "../landmark/eaves";
import { stones } from "../landmark/tenshu";
import {
	builder,
	iron,
	roof,
	soot,
	stone,
	tiles,
	wood,
	type Builder,
} from "./build";
import type { Court } from "./castle-layout";
import { gate, parapet, turret } from "./castle-defence";
import { gallery, garden, hall, lantern, plaster, storehouse } from "./palace";
import { pine } from "./garden";

export const grass: Of = { stuff: "earth", tint: [0.386, 0.447, 0.279] };
export const soil: Of = { stuff: "earth", tint: [0.652, 0.566, 0.431] };
const quarter = Math.PI / 2;
type Ring = readonly P[];
export type Cross = (
	b: Builder,
	pick: () => number,
	length: number,
	depth?: number,
) => void;

// One continuous water surface shows only in the openings cut in the land.
// Never span a reentrant corner with a triangle fan.
export function terrace(b: Builder, rim: Ring, of: Of, level = 0, hole?: Ring) {
	const rings = hole ? [rim, hole] : [rim];
	const first = b.out.position.length / 3;
	for (const ring of rings)
		for (const [x, z] of ring)
			corner(b.out, b.f, [x, level, z], [0, 1, 0], of, [x, z]);
	const indices = triangulated(rings.map((r) => r.flatMap((p) => p)));
	for (const i of indices) b.out.index.push(first + i);
}

export function fence(b: Builder, width: number, h = 2.25) {
	const a = width / 2;
	b.box(-a, a, 0, 0.57, -0.53, 0.08, stone);
	b.box(-a, a, 0.53, h, -0.45, 0.02, plaster);
	b.box(-a, a, h - 0.15, h, -0.51, 0.08, soot);
	roof(b, width, 0.46, h + 0.16, 0.48, 0.27, tiles, plaster, false);
}

// Mitred banks: every stone course shares both ends with its neighbours.
// A reversed shoreline faces into the water instead of out of the island.
export function bank(
	b: Builder,
	ring: Ring,
	reverse = false,
	earth = false,
	depth = 7,
	flare = earth ? 0.67 : 0.25,
) {
	const points = reverse ? ring.toReversed() : ring;
	const sides = sidesOf(points);
	const miter = mitres(sides, true);
	const at = (i: number, down: number): [number, number, number] => {
		const [x, z] = points[i]!,
			[nx, nz] = miter[i]!;
		const by = batter(down, depth, flare);
		return [x + nx * by, -down, z + nz * by];
	};
	for (let i = 0; i < points.length; i++) {
		const j = (i + 1) % points.length;
		const [x, z] = points[i]!,
			[u, v] = points[j]!;
		const detailed = !earth && Math.min(z, v) > -100 && Math.max(x, u) > -180;
		if (detailed) {
			// Match each joint to the same batter as the backing, even at
			// an acute corner. Offset alternate courses by half a block.
			const n = Math.ceil(Math.hypot(x - u, z - v) / 1.55);
			const [nx, nz] = sides[i]!.out;
			const rows = Math.ceil(depth / 0.64);
			for (let row = 0; row < rows; row++) {
				const lo = (depth * (row + 1)) / rows - 0.009,
					hi = (depth * row) / rows + 0.009;
				const a = at(i, lo),
					r = at(j, lo),
					p = at(i, hi),
					q = at(j, hi);
				const along = (l: typeof a, k: typeof a, t: number): typeof a => [
					l[0] + t * (k[0] - l[0]) + nx * 0.052,
					l[1],
					l[2] + t * (k[2] - l[2]) + nz * 0.052,
				];
				for (let k = 0; k < n + (row % 2); k++) {
					const start = (k - (row % 2) * 0.5) / n;
					const f = Math.max(0, start + 0.008 / n),
						g = Math.min(1, start + 0.992 / n);
					const tint = toned(
						stone.tint,
						0.96 + 0.084 * Math.sin(i * 9 + k * 14 + row * 34) - row * 0.016,
					);
					quad(
						b.out,
						b.f,
						[along(a, r, g), along(a, r, f), along(p, q, f), along(p, q, g)],
						{ stuff: "concrete", tint },
					);
				}
			}
		}
		// At every stone joint the backing follows the same batter. A
		// coarser chord would stick out through the masonry on tall walls.
		const courses = detailed ? Math.ceil(depth / 0.64) : 6;
		for (let row = 0; row < courses; row++) {
			const top = (depth * row) / courses,
				bottom = (depth * (row + 1)) / courses;
			quad(
				b.out,
				b.f,
				[at(j, bottom), at(i, bottom), at(i, top), at(j, top)],
				earth
					? row < 4
						? grass
						: soil
					: detailed
						? { stuff: "concrete", tint: [0.19, 0.204, 0.19] }
						: stone,
			);
		}
	}
}

function curtain(b: Builder, ring: Ring, openings: readonly P[], white = true) {
	for (let i = 0; i < ring.length; i++) {
		const [x, z] = ring[i]!,
			[a, d] = ring[(i + 1) % ring.length]!;
		const w = Math.hypot(x - a, z - d);
		const edge = b.here([a, 0, d], Math.atan2(d - z, x - a));
		const stops: number[] = [];
		for (const [gx, gz] of openings) {
			const t = ((gx - a) * (x - a) + (gz - d) * (z - d)) / w;
			const off = Math.abs((gx - a) * (z - d) - (gz - d) * (x - a)) / w;
			if (off < 0.01 && t >= 3 && t <= w - 3) stops.push(t);
		}
		stops.sort((u, v) => u - v);
		let start = 0;
		for (const p of [...stops, w + 3]) {
			const end = p - 3;
			if (end > start) {
				const at = edge.here([(start + end) / 2, 0, -0.38]);
				if (white) fence(at, end - start);
				else {
					at.box(
						(start - end) / 2,
						(end - start) / 2,
						0,
						0.57,
						-2.35,
						0,
						stone,
					);
					at.box(
						(start - end) / 2,
						(end - start) / 2,
						0.56,
						1.6,
						-2.09,
						-0.3,
						grass,
					);
				}
			}
			start = p + 3;
		}
	}
}

/** Broad crowns in overlapping groups, coarser than the courtyard pines. */
export function tree(b: Builder, h: number, pick: () => number) {
	b.box(-0.2, 0.2, 0, h * 0.75, -0.2, 0.2, soot);
	const tint = toned(
		pick() < 0.069
			? [0.59, 0.293, 0.129]
			: [0.269 + pick() * 0.103, 0.392, 0.221],
		0.75 + pick() * 0.42,
	);
	for (let j = 0; j < 3; j++) {
		const r = h * (0.21 + pick() * 0.124);
		turned(
			b.out,
			b.f,
			[
				Math.cos(j * 2.4) * h * 0.13,
				h * (0.48 + 0.139 * j),
				Math.sin(j * 2.4) * h * 0.13,
			],
			[
				[0.11, -r * 0.64],
				[r, 0],
				[r * 0.76, r * 0.59],
				[0.1, r * 0.9],
			],
			{ stuff: "leaves", tint: toned(tint, 0.75 + 0.13 * j) },
			6,
		);
	}
}
function copse(
	work: Work,
	b: Builder,
	x: number,
	z: number,
	rx: number,
	rz: number,
	n: number,
) {
	for (let i = 0; i < n; i++) {
		const theta = i * 2.39996,
			t = Math.sqrt(work.chance());
		tree(
			b.here([x + rx * t * Math.cos(theta), 0, z + rz * t * Math.sin(theta)]),
			5 + work.chance() * 8.5,
			work.chance,
		);
	}
}
function courtRoad(
	b: Builder,
	x: number,
	z: number,
	width: number,
	length: number,
	turn = 0,
) {
	const at = b.here([x, 0, z], turn);
	const w = width / 2;
	at.box(-w, w, -0.05, 0.023, -length, 0, soil);
	for (const s of [-w, w])
		at.box(s - 0.12, s + 0.12, 0, 0.039, -length, 0, stone);
}

function wards(work: Work, b: Builder, c: Court, cross: Cross) {
	const { shore: s, entrance: e, back, rise, side, right } = c;
	const { core, west, grove, north, third, main } = c.district;

	for (const rim of [core, west, grove, north, third]) {
		terrace(b, rim, rim === grove || rim === north ? grass : soil);
		bank(b, rim, false, rim === grove);
	}
	curtain(b, west, [
		[-42, s + 35],
		[-124, 57],
	]);
	cross(b.here([-124, 0, 35]), work.chance, 22);
	curtain(b, north, [[-10, back - 39]]);
	curtain(b, third, [
		[e, s],
		[main, s + 69],
		[e - 41, s + 35],
	]);
	courtRoad(b, main, s + 69, 6.2, 32);
	courtRoad(b, e - 3, s + 40, 6, main - e + 6, -quarter);
	courtRoad(b, e, s + 41, 6.1, 41);
	courtRoad(b, -10, back, 5.4, 16);
	cross(b.here([-10, 0, back - 39]), work.chance, 23);
	gate(work, b.here([-10, 0, back - 39]), true, false);
	// The lateral bridge meets two interruptions in the wall.
	const join = s + 35;
	cross(b.here([-42, 0, join], quarter), work.chance, e + 1);
	gate(work, b.here([main, 0, s + 69]), true, false);
	gate(work, b.here([e, 0, s + 3], Math.PI), false, false);
	for (const x of [main - 18, main + 18]) {
		gallery(b.here([x, 0, s + 66]), 20, 4.4, "white");
		lantern(b.here([x, 0, s + 60]));
	}
	for (const [x, z] of [
		[e - 32, s + 9],
		[e + 110, s + 3],
		[e + 122, s + 38],
		[-56, s + 53],
		[-118, s + 77],
		[-111, 80],
		[75, back - 51],
		[-108, -155],
	] as const)
		turret(work, x, z, 0, 2, false);
	// The guardhouse and receiving rooms behind the third gate.
	gallery(b.here([e + 36, 0, s + 15]), 42, 5.7, "white");
	hall(work, b.here([e + 88, 0, s + 26], -quarter), 26, 10, "study", false);
	gallery(b.here([e + 34, 0, s + 55]), 29, 5, "white");
	for (const dz of [12, 29]) storehouse(b.here([e - 17, 0, s + dz]), 13, 7);
	for (const dx of [-6, 6]) {
		lantern(b.here([e + dx, 0, s + 2]));
		pine(b.here([main + dx, 0, s + 52]), 103 + dx, 9.3);
	}
	pine(b.here([e - 7, 0, s + 21]), 72, 9.1);
	garden(b.here([e + 34, 0, s + 29]), 12, 5, work.chance);
	copse(work, b, e + 104, s + 43, 8, 8, 9);
	copse(work, b, e + 74, s + 5, 8, 6, 6);
	copse(work, b, e + 4, s + 55, 8, 6, 7);
	// The western palace steps up a second ridge; the gardens continue
	// around the head of the inlet, into the much more wooded reserve.
	stones(work, HOME, [-116, s + 18], 64, 60, 3.4, 0.31);
	const upper = b.here([-116, 3.4, s + 18]);
	hall(work, upper.here([0, 0, 7]), 27, 12, "audience");
	hall(work, upper.here([4, 0, -13]), 31, 9, "study");
	gallery(upper.here([4, 0, -3], quarter), 11, 3.7, "open");
	for (const sign of [-1, 1]) {
		gallery(upper.here([sign * 22, 0, 0], quarter), 38, 5.1, "white");
		gallery(upper.here([sign * 16, 0, 7]), 8, 3, "open");
	}
	steps(
		work.out,
		b.here([-84, 0, s + 41], quarter).f,
		[-2.5, 2.5],
		3.4,
		{},
		stone,
	);
	courtRoad(b, -42, s + 35, 4.4, 6, quarter);
	courtRoad(b, -48, s + 41, 4.4, 30, quarter);
	courtRoad(b, e - 41, s + 35, 4.4, 41, -quarter);
	courtRoad(b, -124, 93, 4.2, 36);
	garden(b.here([-67, 0, s + 24]), 11, 11, work.chance);
	gallery(b.here([-115, 0, s + 55]), 39, 5, "white");
	copse(work, b, -163, s + 17, 12, 14, 18);
	copse(work, b, -141, 99, 8, 10, 12);
	copse(work, b, -68, s + 49, 7, 8, 7);
	garden(b.here([-185, 0, -28], 0.64), 34, 15, work.chance);
	garden(b.here([-209, 0, 9], -0.62), 17, 9, work.chance);
	hall(work, b.here([-145, 0, -63], 0.43), 19, 8, "study");
	for (const [x, z, rx, rz] of [
		[-176, -88, 29, 20],
		[-225, -19, 13, 19],
		[-144, -19, 12, 31],
		[-172, 20, 21, 18],
		[-211, 38, 18, 12],
		[-195, -67, 18, 14],
	] as const)
		copse(work, b, x, z, rx, rz, 27);
	for (const [x, z] of [
		[-228, 17],
		[-149, -80],
		[-166, -108],
		[-255, 2],
		[-149, 8],
		[-176, 39],
		[-186, -97],
	] as const)
		if (fits(grove, x, z, 10, true)) copse(work, b, x, z, 9, 8, 12);
	for (let i = 0; i < 100; i++) {
		const x = -270 + work.chance() * 155,
			z = -125 + work.chance() * 174;
		if (
			fits(grove, x, z, 5, true) &&
			Math.hypot((x + 186) / 47, (z + 24) / 34) > 1 &&
			Math.hypot((x + 209) / 25, (z - 9) / 17) > 1 &&
			Math.hypot(x + 145, z + 63) > 16 &&
			Math.abs(x + 124) > 6
		)
			tree(b.here([x, 0, z]), 6 + work.chance() * 10, work.chance);
	}
	// Northern compound, service road and flanking orchards.
	courtRoad(b, -10, back - 39, 5, 45);
	for (const i of [-1, 1]) {
		const at = b.here([-10 + i * 32, 0, back - 76]);
		hall(work, at, 26, 9, "quarters");
		gallery(at.here([0, 0, 17]), 34, 4.7, "white");
		for (const x of [-9, 9]) storehouse(at.here([x, 0, -15]), 13, 6);
	}
	for (const dz of [10, 26])
		storehouse(b.here([-78, 0, back - 42 - dz]), 14, 7);
	copse(work, b, -55, -176, 16, 13, 18);
	copse(work, b, -88, -161, 26, 21, 38);
	copse(work, b, 45, -150, 7, 13, 12);
	copse(work, b, -12, -174, 29, 9, 22);
	copse(work, b, c.left - 9, 14, 4, 14, 12);
	copse(work, b, right + 16, 20, 6, 13, 15);
	copse(work, b, side + 11, back - 1, 11, 2, 9);
	pine(b.here([side + 8, rise, -5]), 97, 7.2);
}

function row(
	b: Builder,
	w: number,
	d: number,
	h: number,
	colour: Of,
	front = false,
) {
	const half = w / 2;
	b.box(-half, half, 0, h, -d, 0, colour);
	b.box(-half, half, 0, 0.48, -d - 0.05, 0.05, stone);
	roof(b, w + 0.88, d, h, 0.49, 0.63, tiles, plaster, false);
	if (front) {
		for (let x = 2 - half; x < half - 1; x += 2.54) {
			b.box(x - 0.65, x + 0.65, 1.34, 2.32, 0, 0.09, iron);
			for (let j = -2; j <= 2; j++)
				b.box(
					x + j * 0.217 - 0.035,
					x + j * 0.217 + 0.035,
					1.33,
					2.34,
					0.089,
					0.16,
					soot,
				);
		}
		b.box(-half, half, 0.89, 1.11, 0, 0.18, soot);
	}
}

function residence(work: Work, b: Builder, close: boolean) {
	const pick = work.chance;
	// Perimeter wall and the two wings of a long gatehouse.
	for (const sign of [-1, 1]) {
		fence(b.here([sign * 17, 0, 0], sign * quarter), 26);
		row(b.here([sign * 9.55, 0, 13]), 14.68, 4, 3.2, plaster, close);
	}
	fence(b.here([0, 0, -13], Math.PI), 34);
	const door = b.here([0, 0, 13]);
	for (const sign of [-1, 1]) {
		door.box(sign * 2 - 0.16, sign * 2 + 0.16, 0, 3.62, -0.49, 0.1, soot);
		door.box(sign - 0.99, sign + 0.99, 0, 3.21, -0.29, -0.1, wood);
	}
	for (const y of [0.42, 2.33, 3.1])
		door.box(-2.18, 2.18, y, y + 0.172, -0.27, 0.048, iron);
	roof(door, 5.5, 3.3, 3.73, 0.54, 0.85, tiles, plaster, false);
	row(
		b.here([-3 + 6 * pick(), 0, -2.8]),
		16 + pick() * 6,
		7,
		3.5 + pick(),
		plaster,
	);
	if (pick() < 0.65) row(b.here([9, 0, 2], -quarter), 9, 5, 3.45, soot);
	else row(b.here([-9, 0, 2], quarter), 9, 5, 3.45, plaster);
	tree(b.here([0, 0, 3.5]), 5 + pick() * 5, pick);
}

// A town block contains strips of varied frontage facing two alleys.
// The footprint is kept within the plot even at the turns in the street.
export function block(b: Builder, pick: () => number) {
	const choice = pick();
	b.box(-18.7, 18.7, -0.2, 0.042, -18.7, 18.7, {
		...soil,
		tint: toned(soil.tint, 0.79 + 0.17 * pick()),
	});
	if (choice < 0.092) {
		tree(b.here([6, 0, 4]), 13, pick);
		tree(b.here([-4, 0, -2]), 9, pick);
		row(b.here([0, 0, -8]), 23, 7, 4.4, plaster);
		return;
	}
	for (const sign of [-1, 1]) {
		const line = b.here([0, 0, sign * 16], sign < 0 ? Math.PI : 0);
		let start = -17;
		const wide = pick() < 0.27;
		while (start < 10) {
			const w = Math.min(17 - start, wide ? 16 + pick() * 4 : 7 + pick() * 6);
			const house = line.here([start + w / 2, 0, -pick() * 1.45]);
			const h = 3.15 + pick() * 3.32,
				d = 6.5 + pick() * 5;
			const cover = { ...tiles, tint: toned(tiles.tint, 0.67 + pick() * 0.57) };
			house.box(
				-w / 2 + 0.4,
				w / 2 - 0.4,
				0,
				h,
				-d,
				0,
				pick() > 0.58 ? plaster : wood,
			);
			roof(
				house,
				w - 0.12,
				d,
				h,
				0.42 + 0.17 * pick(),
				0.45,
				cover,
				plaster,
				false,
			);
			start += w + (pick() < 0.3 ? 2.1 : 0.36);
		}
	}
	if (choice < 0.59) {
		const a = b.here([pick() * 18 - 9, 0, 0]);
		tree(a, 5 + pick() * 6, pick);
	} else row(b.here([0, 0, 1.65]), 21, 3.3, 3.2, soot);
}

// Keep larger courtyards for elite houses, storeyards and garden compounds.
export function estate(work: Work, b: Builder) {
	const pick = work.chance;
	b.box(-18, 18, -0.12, 0.007, -14, 14, {
		...soil,
		tint: toned(soil.tint, 0.85 + 0.18 * pick()),
	});
	const kind = pick();
	if (kind < 0.48) {
		residence(work, b, false);
		return;
	}
	if (kind < 0.7) {
		for (const i of [-1, 0, 1])
			row(b.here([i * 11 - 3, 0, 0], -quarter), 21, 6.5, 4 + pick(), plaster);
		fence(b.here([0, 0, -13], Math.PI), 34);
		return;
	}
	fence(b.here([0, 0, -13], Math.PI), 34);
	for (const s of [-1, 1]) {
		fence(b.here([s * 17, 0, 0], s * quarter), 26);
		fence(b.here([s * 10, 0, 13]), 14);
	}
	if (kind > 0.89) {
		const at = b.here([0, 0, -3]);
		at.box(-8, 8, 0, 0.98, -6, 6, stone);
		at.box(-6.5, 6.5, 0.98, 6.2, -4.5, 4.5, plaster);
		hipAndGable(
			{ ...work, detail: 0 },
			at.f,
			{ out: [9.6, 7], eaves: 6.1, rise: sag(0.67, 7), lift: 0.88, over: 1.75 },
			{ tile: tiles, ridge: iron, under: soot },
			plaster,
			soot,
		);
		for (const s of [-1, 1])
			tree(b.here([12 * s, 0, 6]), 10 + 4 * pick(), pick);
	} else {
		row(b.here([-4, 0, -3]), 19, 7, 4.78, plaster);
		row(b.here([8, 0, 0], -quarter), 19, 5, 3.8, wood);
		for (let i = 0; i < 4; i++)
			tree(b.here([pick() * 12 - 12, 0, 3 + 6 * pick()]), 4 + pick() * 6, pick);
	}
}

function streets(work: Work, b: Builder, c: Court) {
	const { inner, outer, field, main, outerGate: g } = c.district;
	const s = c.shore,
		pick = work.chance;
	// The street grid is broken at the water. Reserve the avenue, the
	// gatehouse apron and the shops, including their rear service lanes.
	for (let j = -19; j <= 5; j++) {
		const z = s + 119 + j * 34;
		for (let i = -13; i <= 9; i++) {
			const x = main + (i + 0.5) * 44 + Math.sin(0.53 * j) * 12;
			if (x > 220 && Math.abs(z - 15) < 24) continue;
			if (z > s + 90 && z < s + 260 && x > -29 && x < 203) continue;
			if (fits(outer, x, z, 23, true) && fits(inner, x, z, 23, false)) {
				const angle = Math.cos(0.53 * j) * 0.106 + (pick() < 0.5 ? 0 : Math.PI);
				estate(work, b.here([x, 0, z], angle));
			}
		}
	}
	// Small groves follow the banks rather than the street grid.
	for (const [rim, inside] of [
		[outer, true],
		[inner, false],
		[field, false],
	] as const) {
		for (let i = 0; i < rim.length; i++) {
			const [x, z] = rim[i]!,
				[a, d] = rim[(i + 1) % rim.length]!;
			const w = Math.hypot(a - x, d - z);
			for (let k = 5; k < w; k += 4 + pick() * 7) {
				const offset = (inside ? 1 : -1) * (4 + pick() * 4);
				const u = x + ((a - x) * k - (d - z) * offset) / w;
				const v = z + ((d - z) * k + (a - x) * offset) / w;
				if (u > 190 && Math.abs(v - 15) < 9) continue;
				if (v > s + 83 && u > g - 27 && u < main + 13) continue;
				if (!fits(rim, u, v, 2, inside) || pick() < 0.13) continue;
				tree(b.here([u, 0, v]), 4 + pick() * 8, pick);
			}
		}
	}
	// Town roofs beyond the perimeter. The occupied merchant street is
	// inserted by the same renderer as the standalone Edo walk.
	for (let j = -14; j <= 14; j++) {
		const z = j * 45 + 12;
		for (let i = -16; i <= 16; i++) {
			const x = i * 45 + Math.sin(j * 0.54) * 24;
			if (
				(Math.abs(x - g) < 74 && z > s + 246) ||
				!fits(field, x, z, 28, false)
			)
				continue;
			const angle =
				Math.cos(j * 0.54) * 0.155 + quarter * Math.floor(pick() * 4);
			block(b.here([x, -0.07, z], angle), pick);
		}
	}
	// Bigger, detailed residences face the path between the two moats.
	for (const sign of [-1, 1]) {
		for (const dz of [130, 171, 212]) {
			if (sign < 0 && dz === 212) continue;
			const house = b.here([main + sign * 22, 0, s + dz], -sign * quarter);
			residence(work, house, true);
			lantern(b.here([main + sign * 6.1, 0, s + dz + 8]));
			pine(
				b.here([main + sign * 7.2, 0, s + dz - 14]),
				Math.floor(pick() * 999),
				7.6,
			);
		}
		for (const dz of sign < 0 ? [134, 173] : [134, 173, 212])
			residence(
				work,
				b.here([main + sign * 59, 0, s + dz], -sign * quarter),
				false,
			);
	}
}

export function landscape(work: Work, c: Court, cross: Cross) {
	const { inner, outer, field, main, outerGate: g, marketEnd } = c.district;
	const b = builder(work.out, HOME);
	const s = c.shore;
	wards(work, b, c, cross);
	terrace(b, outer, { ...soil, tint: [0.543, 0.507, 0.374] }, 0, inner);
	bank(b, inner, true);
	bank(b, outer, false, true);
	curtain(
		b,
		outer,
		[
			[outer[11]![0], 15],
			[g, s + 248],
		],
		false,
	);
	const east = outer[11]![0],
		outside = field[11]![0];
	cross(b.here([east, 0, 15], quarter), work.chance, outside - east);
	gate(work, b.here([east, 0, 15], quarter), true, false);
	courtRoad(b, east, 15, 6, east - inner[12]![0], quarter);
	for (const sign of [-1, 1]) {
		turret(work, east - 7, 15 + sign * 32, 0, 2, false);
		gallery(b.here([east - 3, 0, 15 + sign * 17], quarter), 17, 5, "white");
	}
	terrace(
		b,
		[
			[-1540, -1540],
			[1540, -1540],
			[1540, 1540],
			[-1540, 1540],
		],
		grass,
		-0.075,
		field,
	);
	bank(b, field, true, true);
	streets(work, b, c);
	cross(b.here([main, 0, s + 69]), work.chance, 30);
	cross(b.here([g, 0, s + 248]), work.chance, 36);
	courtRoad(b, main, s + 238, 8.2, 139);
	courtRoad(b, g - 3, s + 235, 6, main - g + 3, -quarter);
	courtRoad(b, g, s + 248, 6.2, 13);
	b.box(g - 3.1, g + 3.1, -0.22, 0, s + 284, marketEnd, soil);
	// On entering the outer gate the visitor must turn east before the
	// inner avenue opens. A transverse rampart screens the palace.
	gate(work, b.here([g, 0, s + 248]), false, false);
	gate(work, b.here([g + 12, 0, s + 235], -quarter), true, false);
	stones(work, HOME, [g - 2, s + 224], 34, 6.4, 4.41, 0.21, true);
	stones(work, HOME, [g - 16, s + 236.5], 6.2, 19, 4.41, 0.21, true);
	gallery(b.here([g - 2, 4.41, s + 224]), 34, 6, "white");
	gallery(b.here([g - 16, 4.41, s + 236.5], quarter), 19, 6, "white");
	parapet(work, b.here([g + 12, 0, s + 245.5], quarter), 5);
	for (const sign of [-1, 1]) {
		const post = b.here([g + sign * 4.24, 0, s + 285]);
		lantern(post);
		pine(b.here([g + sign * 14, 0, s + 291]), 81 + sign, 10);
		turret(work, g + sign * 54, s + 240, 0, sign < 0 ? 3 : 2, false);
		gallery(b.here([g + sign * 24, 0, s + 244]), 41, 4.8, "white");
		parapet(work, b.here([g + sign * 85, 0, s + 247]), 54);
		lantern(b.here([main + sign * 4, 0, s + 100]));
	}
}
