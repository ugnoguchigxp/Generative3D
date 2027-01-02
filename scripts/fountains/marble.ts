/** Offline, cosine-weighted ambient occlusion. Rasterize the cast from an even
 * distribution on the sphere and see which directions reach each vertex. */
import {
	BufferGeometry,
	Float32BufferAttribute,
	Uint8BufferAttribute,
	Vector3,
} from "three";
import { MeshoptSimplifier } from "meshoptimizer";
await MeshoptSimplifier.ready;
function occlusion(g: BufferGeometry) {
	const p = g.getAttribute("position"),
		n = g.getAttribute("normal"),
		idx = g.getIndex()!.array;
	const resolution = 576;
	const buffer = new Float32Array(resolution * resolution);
	const x = new Float32Array(p.count),
		y = x.slice(),
		z = x.slice(),
		total = x.slice(),
		lit = x.slice();
	const d = new Vector3(),
		u = new Vector3(),
		v = new Vector3(),
		q = new Vector3();
	const samples = 64;
	for (let j = 0; j < samples; j++) {
		const angle = j * 2.39996323,
			t = (2 * (j + 0.5)) / samples - 1,
			r = Math.sqrt(1 - t * t);
		d.set(r * Math.cos(angle), t, r * Math.sin(angle));
		u.set(d.z, 0, -d.x).normalize();
		v.crossVectors(d, u);
		const scale = resolution * 0.72;
		for (let i = 0; i < p.count; i++) {
			q.fromBufferAttribute(p, i);
			q.y -= 0.5;
			x[i] = q.dot(u) * scale + resolution / 2;
			y[i] = q.dot(v) * scale + resolution / 2;
			z[i] = q.dot(d) * scale;
		}
		buffer.fill(-Infinity);
		for (let k = 0; k < idx.length; k += 3) {
			const a = idx[k]!,
				b = idx[k + 1]!,
				c = idx[k + 2]!;
			const ax = x[a]!,
				ay = y[a]!,
				bx = x[b]! - ax,
				by = y[b]! - ay,
				cx = x[c]! - ax,
				cy = y[c]! - ay;
			const area = bx * cy - cx * by;
			if (Math.abs(area) < 1e-5) continue;
			const lowX = Math.max(0, Math.ceil(Math.min(ax, x[b]!, x[c]!))),
				highX = Math.min(resolution - 1, Math.max(ax, x[b]!, x[c]!));
			const lowY = Math.max(0, Math.ceil(Math.min(ay, y[b]!, y[c]!))),
				highY = Math.min(resolution - 1, Math.max(ay, y[b]!, y[c]!));
			for (let row = lowY; row <= highY; row++)
				for (let col = lowX; col <= highX; col++) {
					const f = ((col - ax) * cy - (row - ay) * cx) / area,
						h = ((row - ay) * bx - (col - ax) * by) / area;
					if (f < 0 || h < 0 || f + h > 1) continue;
					const l = col + row * resolution;
					buffer[l] = Math.max(
						buffer[l]!,
						z[a]! * (1 - f - h) + f * z[b]! + h * z[c]!,
					);
				}
		}
		for (let i = 0; i < p.count; i++) {
			q.fromBufferAttribute(n, i);
			const amount = q.dot(d);
			if (amount <= 0) continue;
			const depth =
				buffer[Math.round(x[i]!) + Math.round(y[i]!) * resolution] ?? -Infinity;
			total[i]! += amount;
			if (depth < z[i]! + 1.2) lit[i]! += amount;
		}
	}
	const rgb = new Uint8Array(3 * p.count);
	for (let i = 0; i < p.count; i++) {
		const a = Math.max(0, Math.min(1, lit[i]! / (total[i] || 1)));
		const value = 0.24 + 0.76 * a ** 1.31;
		rgb[3 * i] = Math.round(255 * value);
		rgb[3 * i + 1] = Math.round(255 * value * (0.94 + 0.06 * a));
		rgb[3 * i + 2] = Math.round(255 * value * (0.89 + 0.11 * a));
	}
	g.setAttribute("color", new Uint8BufferAttribute(rgb, 3, true));
}
export function finishMarble(source: BufferGeometry, name: string) {
	source.computeBoundingBox();
	const box = source.boundingBox!;
	const size = box.max.y - box.min.y;
	source.translate(0, -box.min.y, 0).scale(1 / size, 1 / size, 1 / size);
	const target =
		name === "ocean"
			? 46000
			: name === "sheaf" || name === "laurel"
				? 6200
				: 17500;
	const xyz = Float32Array.from(source.getAttribute("position").array);
	const [index] = MeshoptSimplifier.simplify(
		Uint32Array.from(source.getIndex()!.array),
		xyz,
		3,
		Math.min(target * 3, source.getIndex()!.count),
		0.006,
		["Permissive", "Prune"],
	);
	const out = new BufferGeometry(),
		indices: number[] = [],
		points: number[] = [];
	const remap = new Map<number, number>();
	for (const i of index) {
		if (!remap.has(i)) {
			remap.set(i, remap.size);
			points.push(xyz[i * 3]!, xyz[i * 3 + 1]!, xyz[i * 3 + 2]!);
		}
		indices.push(remap.get(i)!);
	}
	out.setAttribute("position", new Float32BufferAttribute(points, 3));
	out.setIndex(indices);
	out.computeVertexNormals();
	// A pinched tip may have only coplanar faces after decimation.
	const normal = out.getAttribute("normal");
	for (let i = 0; i < normal.count; i++)
		if (normal.getX(i) === 0 && normal.getY(i) === 0 && normal.getZ(i) === 0)
			normal.setXYZ(i, 0, 1, 0);
	occlusion(out);
	return out;
}
