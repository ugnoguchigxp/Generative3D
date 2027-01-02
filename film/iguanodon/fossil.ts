import * as T from "three";
import { add, rand, tau, type P } from "./kit";

// Radii in the plane of the silhouette and across it. Vary the sections
// independently, e.g. the blade of the scapula is deep but very thin.
type Section = [x: number, y: number, z: number, r: number, depth?: number];
const width = 128;
function patina() {
	const pixels = new Uint8Array(width * width * 4);
	// Periodic, so that the mineral stains continue across tile boundaries.
	function layer(x: number, y: number, n: number) {
		const a = (x * n) / width,
			b = (y * n) / width,
			i = Math.floor(a),
			j = Math.floor(b);
		const sample = (u: number, v: number) =>
			rand(n * n + (u % n) + (v % n) * n);
		const row = (v: number) =>
			T.MathUtils.lerp(sample(i, v), sample(i + 1, v), a - i);
		return T.MathUtils.lerp(row(j), row(j + 1), b - j);
	}
	for (let y = 0, k = 0; y < width; y++)
		for (let x = 0; x < width; x++) {
			const grain = rand(k);
			const vein =
				layer(x, y, 5) * 0.42 +
				layer(x, y, 13) * 0.31 +
				layer(x, y, 32) * 0.18 +
				grain * 0.09;
			const stain = Math.max(0, 1 - Math.abs(vein - 0.46) * 56);
			const v = Math.min(
				255,
				105 + 184 * vein + 46 * grain - 75 * stain - (grain < 0.023 ? 63 : 0),
			);
			pixels.set([v, v * (0.87 + 0.13 * vein), v * (0.8 + 0.2 * vein), 255], k);
			k += 4;
		}
	const map = new T.DataTexture(pixels, width, width);
	map.wrapS = map.wrapT = T.RepeatWrapping;
	map.magFilter = T.LinearFilter;
	map.minFilter = T.LinearMipmapLinearFilter;
	map.generateMipmaps = true;
	map.needsUpdate = true;
	return map;
}
export const fossilMaterial = new T.MeshStandardMaterial({
	map: patina(),
	vertexColors: true,
	roughness: 0.76,
});
export const ochre = 0xc19466,
	ivory = 0xe0bd88,
	umber = 0x936545;

export class Fossil {
	private positions: number[] = [];
	private indices: number[] = [];
	private colours: number[] = [];

	// A section follows the centre line. No split seams or doubled vertices at the caps.
	sweep(tint: number, n: number, ...rings: Section[]) {
		const colour = new T.Color(tint);
		const first = this.positions.length / 3;
		const seed = rings[0]![0] * 127 + rings[0]![1] * 274 + rings[0]![2] * 31;
		const phase = rand(seed) * tau;
		for (const [row, [x, y, z, r, d = r]] of rings.entries()) {
			const a = rings[Math.max(0, row - 1)]!,
				b = rings[Math.min(row + 1, rings.length - 1)]!;
			const axis = new T.Vector3(
				b[0] - a[0],
				b[1] - a[1],
				b[2] - a[2],
			).normalize();
			const u = new T.Vector3(-axis.y, axis.x, 0);
			if (u.lengthSq() < 1e-8) u.set(1, 0, 0);
			u.normalize();
			const v = new T.Vector3().crossVectors(axis, u);
			const end = row === 0 || row === rings.length - 1;
			for (let j = 0; j < n; j++) {
				const t = (tau * j) / n;
				const worn =
					1 +
					0.048 * Math.cos(3 * t + phase) +
					0.036 * Math.sin(t * 4 + row * 0.67) +
					0.05 * (rand(seed + row * 31 + j) - 0.5);
				const h = r * Math.cos(t) * worn,
					w = d * Math.sin(t) * worn;
				this.positions.push(
					x + u.x * h + v.x * w,
					y + u.y * h + v.y * w,
					z + v.z * w,
				);
				const light =
					(1 -
						0.32 *
							Math.max(0, -Math.sin(t)) *
							Math.min(1, Math.max(0, z / 0.09))) *
					(end ? 0.63 : 1) *
					(0.79 + 0.22 * rand(seed + j * 7 + row * 37));
				this.colours.push(
					...[colour.r, colour.g, colour.b].map((c) =>
						Math.round(c * light * 255),
					),
				);
				const i = first + row * n + j,
					next = first + row * n + ((j + 1) % n);
				if (row) this.indices.push(i - n, next - n, i, i, next - n, next);
				if (end && j > 0 && j < n - 1) {
					if (row) this.indices.push(i - j, i, next);
					else this.indices.push(first, next, i);
				}
			}
		}
	}

	// Expanded articular surfaces, with a bowed shaft between them.
	shaft(a: P, b: P, r: number, flare = 1.45, bow = 0, tint = ivory, n = 9) {
		const section = (
			t: number,
			size: number,
			curve = 0,
			depth = size,
		): Section => [
			a[0] + (b[0] - a[0]) * t - (b[1] - a[1]) * curve,
			a[1] + (b[1] - a[1]) * t + (b[0] - a[0]) * curve,
			a[2] + (b[2] - a[2]) * t,
			r * size,
			r * depth,
		];
		this.sweep(
			tint,
			n,
			section(0, flare * 0.79),
			section(0.058, flare),
			section(0.2, 1.08, bow * 0.6),
			section(0.51, 0.91, bow),
			section(0.77, 1, bow * 0.56),
			section(0.944, flare * 0.95, 0, flare * 1.1),
			section(1, flare * 0.81),
		);
	}

	mesh(parent: T.Object3D) {
		const geo = new T.BufferGeometry();
		const p = new T.Float32BufferAttribute(this.positions, 3);
		const uv = new Float32Array(p.count * 2);
		for (let i = 0; i < p.count; i++) {
			uv[2 * i] = 3.1 * (p.getX(i) + p.getZ(i) * 0.56);
			uv[2 * i + 1] = 3.1 * (p.getY(i) - p.getZ(i) * 0.47);
		}
		geo.setAttribute("position", p);
		geo.setAttribute(
			"color",
			new T.Uint8BufferAttribute(this.colours, 3, true),
		);
		geo.setAttribute("uv", new T.BufferAttribute(uv, 2));
		geo.setIndex(this.indices);
		geo.computeVertexNormals();
		// Fixed-point normals halve attribute storage and retain the smooth edges.
		geo.setAttribute(
			"normal",
			new T.Int16BufferAttribute(
				Int16Array.from(geo.getAttribute("normal").array, (v) =>
					Math.round(32767 * v),
				),
				3,
				true,
			),
		);
		return add(parent, new T.Mesh(geo, fossilMaterial));
	}
}
