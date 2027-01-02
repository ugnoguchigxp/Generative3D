import * as T from "three";
import { ease, mix } from "../ease";
import { hash, noise, type Section } from "./section";
import { Surface } from "./surface";

export const span = 4;
const clay = new T.Color(0x524c4a),
	shale = new T.Color(0x565964),
	dust = new T.Color(0x736559);
// A bed continues around the corners. The mining direction cuts across it.
function bed(seed: number, x: number, y: number, s: number, dip: number) {
	const a = x * 0.81 + s * 0.59,
		b = y + x * 0.59 - s * 0.81;
	const warp = noise(seed, a * 1.2, b * 1.2);
	const fine = noise(seed + 5, a * 11, b * 11);
	const layer =
		(y + (x * 0.34 + s * 0.93) * Math.tan(dip) + 0.13 * warp + 0.02 * fine) *
		4.8;
	const f = layer - Math.floor(layer);
	const edge = ease(f, 0, 0.17) * (1 - ease(f, 0.74, 1));
	const cleft = noise(seed + 1, 2.3 * a + 0.39 * warp, 1.35 * b);
	const crack = 1 - ease(Math.abs(cleft - 0.54), 0.008, 0.045);
	const step = hash(seed + 7, Math.floor(layer), 0);
	return {
		swell:
			0.085 * warp + 0.038 * fine + 0.049 * edge + 0.058 * step - 0.038 * crack,
		shade:
			(0.49 + 0.27 * fine + 0.24 * warp + 0.26 * step) *
			(0.48 + 0.52 * edge) *
			(1 - 0.45 * crack),
	};
}

export function lining(p: Section, seed: number, start: number) {
	const body = new Surface(),
		rows = 64,
		side = 44,
		across = 48,
		count = 2 * (side + across);
	const points: T.Vector3[] = [];
	const tint = new T.Color();
	const from = !p.through && start === 0 ? -5 : 0;
	for (let j = from - 1; j <= rows + 1; j++) {
		const s = start + (span * j) / rows;
		for (let i = 0; i < count; i++) {
			const wall = i < side || (i >= side + across && i < 2 * side + across);
			const floor = i >= 2 * side + across;
			const v =
				i < side
					? i / side
					: i < side + across
						? 1
						: floor
							? 0
							: 1 - (i - side - across) / side;
			const u =
				i < side
					? -1
					: i < side + across
						? (2 * (i - side)) / across - 1
						: floor
							? 1 - (2 * (i - 2 * side - across)) / across
							: 1;
			let y = v * (p.height + p.timber + 0.06);
			let x = u * (mix(p.base, p.top, v) * 0.5 + p.timber + 0.035);
			const { swell, shade } = bed(seed, x, y, s, p.dip);
			const loose = noise(seed + 42, x * 3 + s * 0.56, y * 3 - s * 2.2);
			const soft = p.through
				? 0
				: 1 -
					ease(
						s + 0.7 * (noise(seed + 47, x, y) - 0.5),
						p.clay - 0.2,
						p.clay + 0.2,
					);
			const ridge = mix(swell, 0.09 * loose + 0.04, soft);
			x += u ** 5 * ridge;
			y += v ** 6 * ridge;
			if (floor)
				y =
					-0.014 +
					0.058 * loose * ease(Math.abs(x), p.track * 0.5 + 0.16, p.base * 0.5);
			const tone = floor
				? 0.59 + 0.52 * loose
				: mix(shade, 0.63 + 0.37 * loose, soft);
			const contact =
				0.65 +
				0.35 * ease(v, 0.01, 0.31) * (1 - ease(v, 0.86, 1) * Math.abs(u) ** 4);
			const sooty =
				0.64 +
				0.36 *
					ease(
						Math.abs(
							(s - p.first) / p.spacing - Math.round((s - p.first) / p.spacing),
						),
						0,
						0.24,
					);
			tint.copy(shale).lerp(clay, soft);
			if (floor) tint.copy(dust).multiplyScalar(0.88 - 0.27 * Math.abs(u));
			points.push(new T.Vector3(x, y, s - start));
			if (j < from || j > rows) continue;
			const k = body.vertex(
				x,
				y,
				s - start,
				((start % 2) + s - start) * 0.5,
				i / 37,
				tint,
				tone * (floor ? 0.93 : contact * sooty) * (wall ? 1 : 0.88),
			);
			if (j > from) {
				const next = i + 1 === count ? k - count + 1 : k + 1;
				body.quad(k - count, next - count, next, k);
			}
		}
	}
	const result = body.geometry();
	// Centre the derivative at every ring, including the two borders. A neighbour
	// can be discarded or generated independently without changing these normals.
	const normals = result.getAttribute("normal"),
		t = new T.Vector3(),
		r = new T.Vector3();
	for (let i = count; i < points.length - count; i++) {
		const col = i % count;
		r.subVectors(
			points[col === count - 1 ? i - count + 1 : i + 1]!,
			points[col === 0 ? i + count - 1 : i - 1]!,
		);
		t.subVectors(points[i + count]!, points[i - count]!);
		r.cross(t).normalize();
		normals.setXYZ(i - count, r.x, r.y, r.z);
	}
	return result;
}

type Relief = (
	x: number,
	y: number,
	rough: number,
) => { z: number; light: number };
/** A weathered face in the XY plane. Relief can open a recess around an object. */
export function clayWall(
	w: number,
	h: number,
	nx: number,
	ny: number,
	seed: number,
	relief: Relief,
) {
	const f = new Surface();
	for (let j = 0; j <= ny; j++)
		for (let i = 0; i <= nx; i++) {
			const x = w * (i / nx - 0.5),
				y = h * (j / ny - 0.5);
			const broad = noise(seed, x * 1.13, y * 1.85);
			const a = x + 0.078 * noise(seed + 4, x * 3, y * 4) + 0.036 * broad;
			const b =
				y + 0.17 * x + 0.087 * broad + 0.015 * noise(seed + 9, x * 7, y * 11);
			// Torn polygon edges, stretched along the bedding. The dark grooves are
			// actual depressions and also receive less light where the two lips meet.
			const u = a * 2.27,
				v = b * 4.07;
			let near = 9,
				next = 9,
				level = 0;
			for (let m = Math.floor(u) - 1; m <= Math.floor(u) + 1; m++)
				for (let n = Math.floor(v) - 1; n <= Math.floor(v) + 1; n++) {
					const d =
						(m + 0.1 + 0.8 * hash(seed, m, n) - u) ** 2 +
						(n + 0.1 + 0.8 * hash(seed + 2, m, n) - v) ** 2;
					if (d < near) {
						next = near;
						near = d;
						level = hash(seed + 3, m, n);
					} else if (d < next) next = d;
				}
			const lip = ease(next - near, 0.003, 0.13);
			const flake = noise(seed + 14, a * 8, b * 28);
			const tool = noise(seed + 8, 16 * a, 48 * (b - 0.42 * a));
			const rough =
				0.122 * (broad - 0.5) +
				0.045 * (flake - 0.5) +
				0.035 * (tool - 0.5) +
				0.058 * (lip * (0.63 + 0.37 * level) - 0.72);
			const { z, light } = relief(x, y, rough);
			const q = f.vertex(
				x,
				y,
				z,
				a * 1.25,
				b * 1.34,
				clay,
				light *
					(0.54 + 0.46 * lip) *
					(0.48 + 0.36 * level + 0.28 * flake + 0.28 * tool),
			);
			if (i && j) f.quad(q - nx - 2, q - nx - 1, q, q - 1);
		}
	return f.geometry();
}
