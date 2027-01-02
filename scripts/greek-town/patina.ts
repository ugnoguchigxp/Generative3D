import { Vector3 } from "three";
import { clamp, mix } from "../../src/algorithms/vector";
import type { Plain } from "../megacity/glb";

// A cast has a single finish, including the things held in the hands. Bake shelter
// into the vertices before simplifying so the recesses stay dark in every reader.
export function finishCast({ position, normal, index, color }: Plain) {
	const size = 640,
		count = position.length / 3;
	const depth = new Float32Array(size * size);
	const x = new Float32Array(count),
		y = x.slice(),
		z = x.slice(),
		open = x.slice(),
		weight = x.slice();
	const up = new Vector3(),
		across = new Vector3(),
		sky = new Vector3(),
		q = new Vector3();
	const centre = new Vector3(),
		lo = new Vector3(Infinity, Infinity, Infinity),
		hi = lo.clone().negate();
	for (let k = 0; k < count; k++) {
		q.fromArray(position, 3 * k);
		lo.min(q);
		hi.max(q);
	}
	centre.lerpVectors(lo, hi, 0.5);
	const scale = (size - 4) / hi.distanceTo(lo),
		samples = 32;
	for (let j = 0; j < samples; j++) {
		const a = j * 2.39996323,
			h = (2 * (j + 0.5)) / samples - 1;
		const r = Math.sqrt(1 - h * h);
		sky.set(Math.sin(a) * r, h, Math.cos(a) * r);
		across.set(Math.cos(a), 0, -Math.sin(a));
		up.crossVectors(sky, across);
		for (let k = 0; k < count; k++) {
			q.fromArray(position, 3 * k)
				.sub(centre)
				.multiplyScalar(scale);
			x[k] = q.dot(across) + size / 2;
			y[k] = q.dot(up) + size / 2;
			z[k] = q.dot(sky);
		}
		depth.fill(-Infinity);
		for (let i = 0; i < index.length; i += 3) {
			const a = index[i]!,
				b = index[i + 1]!,
				c = index[i + 2]!;
			const u = x[a]!,
				v = y[a]!,
				du = x[b]! - u,
				dv = y[b]! - v,
				eu = x[c]! - u,
				ev = y[c]! - v;
			const area = du * ev - dv * eu;
			if (Math.abs(area) < 1e-6) continue;
			const left = Math.ceil(Math.min(u, x[b]!, x[c]!)),
				right = Math.floor(Math.max(u, x[b]!, x[c]!));
			const top = Math.ceil(Math.min(v, y[b]!, y[c]!)),
				bottom = Math.floor(Math.max(v, y[b]!, y[c]!));
			for (let row = top; row <= bottom; row++)
				for (let col = left; col <= right; col++) {
					const f = ((col - u) * ev - (row - v) * eu) / area,
						g = (du * (row - v) - dv * (col - u)) / area;
					if (f < 0 || g < 0 || f + g > 1) continue;
					const k = row * size + col;
					depth[k] = Math.max(
						depth[k]!,
						z[a]! * (1 - f - g) + f * z[b]! + g * z[c]!,
					);
				}
		}
		for (let i = 0; i < count; i++) {
			const cosine = q.fromArray(normal, 3 * i).dot(sky);
			if (cosine <= 0) continue;
			const k = Math.round(y[i]!) * size + Math.round(x[i]!);
			weight[i]! += cosine;
			if (depth[k]! < z[i]! + 0.8 / cosine) open[i]! += cosine;
		}
	}
	for (let i = 0; i < count; i++) {
		const exposure = clamp(open[i]! / weight[i]!);
		const [x, y, z] = q.fromArray(position, i * 3).toArray();
		const mottling =
			Math.cos(10 * x - 3 * y + 6 * z) * Math.sin(7 * y + 4 * z) +
			0.4 * Math.cos(25 * z + 13 * y - 28 * x);
		const oxide = clamp(0.66 - 0.51 * exposure + 0.24 * mottling);
		const brightness = 0.32 + 0.78 * exposure;
		for (const [k, tint] of [24, 46, 39].entries()) {
			const at = 4 * i + k;
			color[at] = Math.round(brightness * mix(color[at]!, tint, oxide));
		}
	}
}
