/** Terrain between the level courts. Cut the same centre lines into the
 * hillside that the mason and walker use. Negative rim distance is inside. */
import { corner, toned, type P } from "../house/pieces";
import { clamp, mix, smooth, unit, type V } from "../vector";
import type { Terrain } from "./castle-terrain";
import type { Builder } from "./build";
import { grass } from "./castle-grounds";
import { odawaraDitches } from "./odawara";

function rimDistance(rim: P[], x: number, z: number, closed = true) {
	let best = Infinity,
		inside = false;
	for (let i = 0; i < (closed ? rim.length : rim.length - 1); i++) {
		const [a, b] = rim[i]!,
			[c, d] = rim[(i + 1) % rim.length]!;
		if (closed && b > z !== d > z && x < a + ((c - a) * (z - b)) / (d - b))
			inside = !inside;
		const dx = c - a,
			dz = d - b;
		const t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz));
		best = Math.min(best, (a + t * dx - x) ** 2 + (b + t * dz - z) ** 2);
	}
	return Math.sqrt(best) * (inside ? -1 : 1);
}

// Open trenches across the ridge and around the lower enclosures. Keep
// earth partitions both along and across the ditch protecting Hachimanyama.
function trenchDistance(x: number, z: number) {
	if (x < -478 || x > 290 || z < -330 || z > 270) return Infinity;
	let d = Infinity;
	for (const line of odawaraDitches)
		d = Math.min(d, rimDistance(line, x, z, false));
	return d;
}
function partitioned(x: number, z: number) {
	return Math.abs(x + 212) < 14 && z > -121 && z < 5;
}
function earthworks(x: number, z: number, h: number) {
	if (partitioned(x, z)) {
		const lateral = Math.abs(x + 212);
		const along = Math.abs(((z + 136) % 16) - 8);
		const partition = smooth(5, 0, Math.min(lateral, along));
		const end = smooth(63, 49, Math.abs(z + 58));
		const bed = mix(24, 33, clamp((-197 - x) / 30)) - 10 + 5.6 * partition;
		return mix(h, bed, end * smooth(14, 6, lateral));
	}
	const d = trenchDistance(x, z);
	return h + 3.1 * smooth(7, 1, Math.abs(d - 14)) - 9.4 * smooth(13, 2, d);
}
export function trails(c: Terrain) {
	const legs: { a: V; b: V; run: number; half: number; name: string }[] = [];
	const routes = [c.primary, ...c.links];
	if (c.branch) routes.push(c.branch);
	for (const path of routes) {
		for (let i = 1; i < path.points.length; i++) {
			const a = path.points[i - 1]!,
				b = path.points[i]!;
			if (legs.some((l) => l.b === b && l.a === a)) continue;
			const run = Math.hypot(b[0] - a[0], b[2] - a[2]);
			const name = path.names[i]!;
			const half =
				name === "大手道"
					? 4.5
					: c.style === "gifu" || name === "脇道"
						? 1.62
						: name === "城下町" || name === "町人地"
							? 3.7
							: 2.35;
			legs.push({ a, b, run, half, name });
		}
	}
	function road(x: number, z: number, groundOnly = false) {
		let dist = Infinity,
			level = 0;
		for (const { a, b, run, half, name } of legs) {
			if (groundOnly && name === "木橋") continue;
			const dx = b[0] - a[0],
				dz = b[2] - a[2];
			const t = clamp(((x - a[0]) * dx + (z - a[2]) * dz) / (run * run));
			const d =
				Math.sqrt((x - a[0] - t * dx) ** 2 + (z - a[2] - t * dz) ** 2) - half;
			if (d < dist) {
				dist = d;
				level = mix(a[1], b[1], t);
			}
		}
		return { dist, level };
	}
	return { legs, road };
}
export type Trails = ReturnType<typeof trails>;

export function landform(c: Terrain, { road }: Trails) {
	const { style, wards } = c;
	const mountain = style === "gifu";
	const big = style === "odawara";
	const lake = style === "azuchi";
	function height(x: number, z: number) {
		const rumple =
			0.57 * Math.sin(x * 0.059 + z * 0.023) +
			0.24 * Math.sin(z * 0.152 - x * 0.101) +
			0.12 * Math.cos(z * 0.207 + x * 0.213);
		if (big) {
			const d = rimDistance(c.perimeter, x, z);
			const ridge = 52 * smooth(30, -317, x) * smooth(281, -119, z);
			const folded =
				ridge * (1 + 0.22 * rumple + 0.27 * Math.sin(x * 0.026 + z * 0.018));
			const gate = smooth(5, 11, Math.abs(x - 92));
			const bank =
				6.9 * smooth(12, 3, Math.abs(d + 5)) -
				8.7 * smooth(12, 3, Math.abs(d - 12));
			return folded + bank * (z > 380 ? gate : 1) - 0.18;
		}
		if (mountain) {
			const peak = (cx: number, cz: number, w: number, d: number, h: number) =>
				h * clamp(1 - ((x - cx) / w) ** 2 - ((z - cz) / d) ** 2) ** 1.75;
			const main = peak(0, -31, 310, 381, 114);
			const flank = Math.max(
				peak(-145, 70, 190, 235, 74),
				peak(154, -119, 214, 254, 89),
				peak(-278, -218, 224, 240, 84),
			);
			const shoulder = peak(-113, 174, 90, 128, 38);
			const notch =
				17 *
				smooth(16, 3, Math.abs(z + 83 + x * 0.15)) *
				smooth(74, 15, Math.abs(x - 17));
			const hill = Math.max(0, Math.max(main, flank, shoulder) - notch);
			const river = Math.abs(
				x + 288 - 49 * Math.sin(z / 112) - 11 * Math.cos(z / 49),
			);
			const slope =
				hill +
				(7 * rumple + 5 * Math.cos(0.066 * x + 0.023 * z)) *
					smooth(0, 30, hill);
			return (
				slope * c.factor * smooth(39, 116, river) -
				10 * smooth(52, 30, river) -
				0.16
			);
		}
		if (lake) {
			const ridge = clamp(1 - ((x + 24) / 255) ** 2 - ((z + 17) / 330) ** 2);
			const hill = Math.max(
				-0.17,
				(ridge ** 1.8 * (65 + rumple * 5) -
					15 * smooth(30, 119, x) * smooth(5, 158, z)) *
					c.factor -
					0.17,
			);
			// Broader bays to the east and west, with a low strip of town
			// beyond the southern inlet. The lake continues past the map.
			const strand =
				311 +
				smooth(40, 215, Math.abs(x)) *
					(34 * Math.sin(x / 96) + 21 * Math.cos(x / 47));
			const coast = Math.min(rimDistance(c.shore, x, z), strand - z);
			const rough = smooth(34, 109, Math.abs(x)) * rumple;
			const distance = coast + rough * 9;
			const far = Math.hypot(x * 0.85, Math.min(z, 0)) + rough * 75;
			const opposite = smooth(780, 1080, far) * (52 + 43 * rumple);
			return mix(hill, -7, smooth(-8, 13, distance)) + opposite;
		}
		return -0.17;
	}
	function cut(x: number, z: number) {
		let h = height(x, z);
		for (const w of wards) {
			const off = rimDistance(w.rim, x, z);
			const base = w.level - w.depth;
			const shoulder = base - Math.max(0, off - 8) * 0.72;
			h = Math.max(h, shoulder);
			h = Math.min(h, base + Math.max(0, off - 3) * 1.05);
		}
		if (big) h = earthworks(x, z, h);
		if ((mountain || lake) && z >= c.district.marketEnd - 4 && Math.abs(x) < 65)
			return -0.18;
		const { dist, level } = road(x, z, true);
		if (dist < 23)
			h = mix(
				level - (dist < 4 ? 0.52 : 0.75),
				h,
				smooth(4, lake ? 10 : big ? 15 : 23, dist),
			);
		return h;
	}
	const ditch = (x: number, z: number) =>
		big && (partitioned(x, z) || trenchDistance(x, z) < 13);
	return { cut, rimDistance, ditch };
}

// One vertex per sample, shared normals on slopes. Continue with level
// fields at the edge of the hills. Water shows through the river bed.
export function relief(
	b: Builder,
	c: Terrain,
	{ cut, ditch }: ReturnType<typeof landform>,
) {
	const big = c.style === "odawara";
	const step = big ? 4 : 2.5;
	const size = big ? 760 : 470;
	const inner = Math.ceil((size * 2) / step) + 1;
	// Coarser samples across the lake and beyond both ends of the river.
	const side = c.style === "azuchi" ? 44 : 0;
	const tail = c.style === "gifu" ? 44 : side;
	const coord = (d: number) => {
		if (d < 0) return -size + d * 24;
		if (d >= inner) return size + (d - inner + 1) * 24;
		return d * step - size;
	};
	// Two-metre samples resolve the grid of earthen ridges at the dry moat.
	const axis = (margin: number, start: number, end: number) =>
		Array.from({ length: inner + margin * 2 }, (_, i) =>
			coord(i - margin),
		).flatMap((v) => (big && v >= start && v < end ? [v, v + 2] : [v]));
	const xs = axis(side, -228, -196),
		zs = axis(tail, -120, 4);
	const columns = xs.length,
		rows = zs.length;
	const first = b.out.position.length / 3;
	const heights = new Float32Array(columns * rows);
	for (let j = 0; j < rows; j++)
		for (let i = 0; i < columns; i++) {
			const x = xs[i]!,
				z = zs[j]!;
			heights[j * columns + i] = mix(
				cut(x, z),
				-0.18,
				smooth(
					size - 64,
					size,
					Math.max(
						Math.abs(x) - side * 24,
						tail && !side ? 0 : Math.abs(z) - tail * 24,
					),
				),
			);
		}
	for (let j = 0; j < rows; j++)
		for (let i = 0; i < columns; i++) {
			const k = j * columns + i,
				y = heights[k]!;
			const x = xs[i]!,
				z = zs[j]!;
			const n = unit([
				(heights[i ? k - 1 : k]! - heights[i < columns - 1 ? k + 1 : k]!) /
					((xs[i + 1] ?? x + step) - (xs[i - 1] ?? x - step)),
				1,
				(heights[j ? k - columns : k]! -
					heights[j < rows - 1 ? k + columns : k]!) /
					((zs[j + 1] ?? z + step) - (zs[j - 1] ?? z - step)),
			]);
			const variation =
				0.035 * Math.sin(x * 0.042 + z * 0.023) +
				0.022 * Math.cos(z * 0.038 - x * 0.061);
			const colour =
				big && partitioned(x, z) && y < 22
					? ([0.287, 0.248, 0.187] as const)
					: ditch(x, z) || n[1] < 0.74
						? ([0.409, 0.371, 0.292] as const)
						: y < -2
							? ([0.29, 0.264, 0.21] as const)
							: grass.tint;
			corner(
				b.out,
				b.f,
				[x, y, z],
				n,
				{ ...grass, tint: toned(colour, 0.96 + variation) },
				[x, z],
				0.76 + 0.23 * n[1],
			);
			if (i && j) {
				const p = first + k;
				b.out.index.push(
					p - columns - 1,
					p - 1,
					p,
					p - columns - 1,
					p,
					p - columns,
				);
			}
		}
	const edge = size + tail * 24,
		width = size + side * 24;
	return [
		[-width, -edge],
		[width, -edge],
		[width, edge],
		[-width, edge],
	] as P[];
}
