import { counted, positive, seeded, within } from "../limits";
import type { Mesh } from "../mesh";
import type { V } from "../vector";
import { bodies, type Name, direction, point } from "./bodies";
import { palette, ringOpacity } from "./paint";

type Options = {
	name: Name;
	radius?: number;
	polar?: number;
	detail?: 0 | 1 | 2;
	ring?: boolean;
};
export type Surface = Mesh & { color: Float32Array<ArrayBuffer> };
function build() {
	const p: number[] = [],
		n: number[] = [],
		uv: number[] = [],
		color: number[] = [],
		index: number[] = [];
	return {
		index,
		vertex(pos: V, normal: V, u: number, v: number, rgb: V, alpha = 1) {
			const k = p.length / 3;
			p.push(...pos);
			n.push(...normal);
			uv.push(u, v);
			color.push(...rgb, alpha);
			return k;
		},
		done(): Surface {
			return {
				position: new Float32Array(p),
				normal: new Float32Array(n),
				uv: new Float32Array(uv),
				index: new Uint32Array(index),
				color: new Float32Array(color),
				extra: {},
			};
		},
	};
}
function rings(radius: number, around: number) {
	const m = build();
	for (let j = 0; j <= 40; j++) {
		const r = 1.235 + (j * (2.27 - 1.235)) / 40;
		const light = 0.63 + 0.09 * Math.sin(j * 0.76) + 0.055 * Math.sin(j * 2.81);
		for (let i = 0; i <= around; i++) {
			const [x, , z] = direction((i * 360) / around, 0);
			const k = m.vertex(
				[x * r * radius, 0, z * r * radius],
				[0, 1, 0],
				i / around,
				j / 40,
				[light, light * 0.79, light * 0.54],
				ringOpacity(r),
			);
			if (i && j) {
				const a = k - around - 2;
				m.index.push(a, k, a + 1, a, k - 1, k);
			}
		}
	}
	return m.done();
}
/** A regular ellipsoid with one UV seam. Coastlines are sampled from the surface map. */
export function body(
	{
		name,
		radius = 1,
		polar = bodies[name]?.polar,
		detail = 1,
		ring = name === "saturn",
	}: Options,
	seed = 7,
) {
	if (!Object.hasOwn(bodies, name)) throw new RangeError("body: " + name);
	seeded(seed);
	positive("radius", radius);
	within("polar", polar, 0.5, 1);
	counted("detail", detail, 0, 2);
	const around = [64, 128, 256][detail]!;
	const high = around / 2,
		m = build(),
		paint = palette(name, seed);
	// Keep the vertex and face order used by the exported meridian sectors.
	const vertices = new Map<number, number>();
	function vertex(x: number, y: number) {
		const key = y * (around + 1) + x;
		const found = vertices.get(key);
		if (found !== undefined) return found;
		const u = x / around,
			v = y / high,
			lon = u * 360 - 180,
			lat = v * 180 - 90;
		const [a, b, c] = point(lon, lat, polar);
		const at = m.vertex(
			[a * radius, b * radius, c * radius],
			direction(lon, lat),
			u,
			v,
			paint(lon, lat, name === "earth"),
		);
		vertices.set(key, at);
		return at;
	}
	for (let y = 0; y < high; y++)
		for (let x = 0; x < around; x++) {
			if (y > 0)
				m.index.push(vertex(x, y), vertex(x + 1, y), vertex(x + 1, y + 1));
			if (y + 1 < high)
				m.index.push(vertex(x, y), vertex(x + 1, y + 1), vertex(x, y + 1));
		}
	return {
		name,
		seed,
		radius,
		polar,
		ground: m.done(),
		ring: ring ? rings(radius, around) : undefined,
	};
}
export type Planet = ReturnType<typeof body>;
