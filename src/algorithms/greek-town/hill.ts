import { mountain, mountainKinds, heightAt, type Field } from "../mountain";
import { smooth, mix, unit, type V } from "../vector";
import { frame, corner, toned } from "../house/pieces";
import { randomOf } from "../random";
import { gradePrecinct, inPrecinct } from "./precincts";
import { ascent, stairHeight } from "./procession";
import { base, stone, surface, type Yard } from "./build";

const { axis, level, west, east, end, north, start, width } = ascent;
const origin = frame([0, 0, 0]);
const cx = 94,
	cz = -101;
const cells = 161;
let heights: Field | undefined;

// Blend the weathered ridges into the graded stair bed. Only the paved summit is level.
function relief() {
	if (heights) return heights;
	const land = mountain(
		{
			...mountainKinds.range,
			cells: 128,
			metres: 176,
			peak: 24,
			bed: 2.5,
			ice: 0,
			single: 0.43,
			round: 0.18,
		},
		374,
	);
	const height = new Float32Array(cells * cells);
	for (let i = 0; i < height.length; i++) {
		const dx = (i % cells) - 80,
			dz = Math.floor(i / cells) - 80;
		const x = cx + dx,
			z = cz + dz;
		const edge = Math.max(west - x, x - east, north - z, z - end);
		const len = Math.hypot(dx + Math.sin(dz * 0.105) * 5, dz * 0.89);
		const ridge = heightAt(land, dx, dz);
		const rills = heightAt(land, dx * 1.3 + 12, dz * 1.6 - 41);
		const rocky =
			0.59 * ridge + 0.26 * rills + 0.62 * Math.sin(dx * 0.39 + dz * 0.28);
		const rise = smooth(74, 28, len);
		let y = Math.min(level + 1, rise * 15 + rocky * smooth(79, 56, len));
		y *= smooth(80, 56, Math.max(Math.abs(dx), Math.abs(dz)));
		y = mix(level, y, smooth(0, 21 + 6 * Math.sin(0.24 * (dx + dz)), edge));
		const path = stairHeight(z, false);
		const distance = Math.abs(x - axis);
		if (z < end - 1) y -= 0.15;
		else {
			const cut = mix(path - 0.33, y, smooth(2.8, 14, distance));
			y = mix(y - 0.15, cut, smooth(end - 1, end + 2, z));
		}
		y = gradePrecinct(x, z, y);
		height[i] = Math.max(-0.18, y * smooth(start + 1, start - 1, z) - 0.075);
	}
	heights = { cells, metres: cells, height };
	return heights;
}
export function hillside(x: number, z: number) {
	return heightAt(relief(), x - cx, z - cz);
}
export const templeGardens: readonly V[] = [73.6, 114.4].flatMap((x) =>
	[-80, -86, -99, -116, -126].map((z): V => [x, level - 0.32, z]),
);

function terrain({ shape }: Yard, linked: boolean) {
	const field = relief();
	const start = shape.position.length / 3;
	const soil = surface("earth", [0.655, 0.576, 0.421]);
	for (let i = 0; i < field.height.length; i++) {
		const a = i % cells,
			b = Math.floor(i / cells);
		const x = cx + a - 80,
			z = cz + b - 80;
		const y = field.height[i]!;
		const h = (k: number) => field.height[i + k] ?? y;
		const normal = unit([h(-1) - h(1), 2, h(-cells) - h(cells)]);
		corner(shape, origin, [x, y, z], normal, soil, [x, z]);
		if (a === 0 || b === 0) continue;
		const p = start + i;
		shape.index.push(p - cells - 1, p - 1, p, p - cells - 1, p, p - cells);
	}
	if (linked) return;
	// A second, much more distant line of ridges behind the foothills.
	const distant = surface("leaves", [0.347, 0.42, 0.354]);
	for (let j = 0; j < 3; j++) {
		const first = shape.position.length / 3;
		for (let i = 0; i <= 384; i++) {
			const angle = (i * Math.PI) / 192;
			const u = Math.cos(angle),
				v = Math.sin(angle);
			const rad = 155 + 58 * j;
			const altitude =
				j === 0
					? -2
					: 4 +
						j *
							(7 +
								1.32 *
									hillside(cx + u * (79 - 14 * j), cz + v * (79 - 14 * j))) +
						3.7 * Math.sin(angle * 13 + 0.7 * j) +
						2.7 * Math.sin(angle * 31 - j) +
						1.34 * Math.sin(angle * 66 + 2 * j);
			corner(
				shape,
				origin,
				[65 + u * rad, altitude, v * rad],
				unit([-u, 2.8, -v]),
				distant,
				[u * rad, v * rad],
			);
			if (j > 0 && i > 0) {
				const p = first + i;
				shape.index.push(p - 386, p, p - 1, p - 386, p - 385, p);
			}
		}
	}
}

// Sun-bleached tussocks interrupt the edge of the cut. The mat underneath continues up the hill.
function verge({ shape }: Yard) {
	const random = randomOf(3325);
	for (let i = 0; i < 670; i++) {
		const side = i % 2 ? -1 : 1;
		const x = axis + side * (2.94 + random() ** 2 * 14);
		const z = start - 1 - random() * (start - end - 2);
		const y = hillside(x, z);
		if (y < 0.1 || inPrecinct(x, z, 0.38)) continue;
		const length = 0.17 + random() ** 2 * 0.43;
		const tint =
			random() < 0.62
				? ([0.432, 0.456, 0.226] as const)
				: ([0.769, 0.644, 0.359] as const);
		const root = surface("leaves", toned(tint, 0.51));
		const tip = surface("leaves", toned(tint, 1.23));
		for (let k = 0; k < 19; k++) {
			const a = random() * Math.PI * 2;
			const u = Math.sin(a),
				v = Math.cos(a);
			const h = length * (0.5 + 0.6 * random()),
				r = length * random() * 0.6;
			const w = 0.014 + random() * 0.018;
			const px = x + u * r * 0.55,
				pz = z + v * r * 0.55;
			const n = unit([u, 1.7, v]);
			const start = corner(
				shape,
				origin,
				[px - v * w, y - 0.125, pz + u * w],
				n,
				root,
				[px, pz],
			);
			corner(shape, origin, [px + v * w, y - 0.125, pz - u * w], n, root, [
				px + w,
				pz,
			]);
			corner(
				shape,
				origin,
				[px + u * r, y + h - r * 0.45, pz + v * r],
				n,
				tip,
				[px, pz + h],
			);
			shape.index.push(
				start,
				start + 1,
				start + 2,
				start + 2,
				start + 1,
				start,
			);
		}
	}
}

export function hill(yard: Yard, linked = false) {
	terrain(yard, linked);
	verge(yard);
	const { count, flights, rise, run, tread, rest } = ascent;
	const { box } = yard;
	const random = randomOf(329);
	yard.pave("portico", west, level, north, east - west, end - north, 0.55);
	for (let flight = 0; flight < flights; flight++) {
		const z = start - flight * run;
		const top = (flight + 1) * count * rise;
		for (let j = 0; j < count; j++) {
			const y = (flight * count + j + 1) * rise;
			const edge = z - (j + 1) * tread;
			// Lapped stones with a projecting nose. Each flight is bedded into the slope.
			box(base, axis - width / 2, y - 0.85, edge, width, 0.74, tread - 0.021);
			const grain = yard.shape.grain;
			const from = grain.length,
				shift = random() * 8;
			box(
				surface("ashlar", toned(stone.tint, 0.94 + 0.1 * random())),
				axis - width / 2,
				y - 0.11,
				edge,
				width,
				0.11,
				tread,
			);
			for (let k = from; k < grain.length; k += 2) grain[k]! += shift;
		}
		for (const sign of [-1, 1]) {
			const x = axis + sign * (width / 2 + 0.16);
			const edge = z - count * tread;
			for (const [off, d, w] of [
				[-0.23, 1.08, 0.33],
				[0.24, 0.14, 0.41],
			] as const)
				yard.beam(
					stone,
					[x, top - count * rise + off, z],
					[x, top + off, edge],
					w,
					d,
				);
			if (flight < flights - 1) {
				box(stone, x - 0.18, top - 0.84, edge - rest, 0.36, 1.11, rest);
				box(stone, x - 0.276, top, edge - rest / 2 - 0.276, 0.552, 0.66, 0.552);
				box(
					stone,
					x - 0.33,
					top + 0.66,
					edge - rest / 2 - 0.33,
					0.66,
					0.12,
					0.66,
				);
			}
		}
		if (flight < flights - 1)
			box(stone, axis - width / 2, top - 0.82, z - run, width, 0.82, rest);
	}
}
