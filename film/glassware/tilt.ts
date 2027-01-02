import { clamp, type V } from "../../src/algorithms/vector";
import {
	glassSides as sides,
	type GlassShape,
} from "../../src/things/kit/glassware";

/** The actual inside of the glass, including the bent spout. Reverse its
 * faces for the liquid. Weld the many vertices at the centre of the floor. */
export function cavity(shape: GlassShape, sealed: boolean) {
	const { glass, outerVertices, capacityMl } = shape;
	let start = outerVertices;
	if (sealed) {
		// The straight section ends against the underside of the cork or cap.
		while (glass.position[start * 3 + 1]! > shape.measure.top + 1e-7)
			start += sides;
	}
	const floor = glass.position.length / 3 - start - sides;
	const count = floor + (sealed ? 2 : 1);
	const position = glass.position.slice(start * 3, (start + count) * 3);
	const normal = glass.normal
		.slice(start * 3, (start + count) * 3)
		.map((x) => -x);
	const triangles: number[] = [];
	for (let i = 0; i < glass.index.length; i += 3) {
		const a = glass.index[i]! - start,
			b = glass.index[i + 1]! - start,
			c = glass.index[i + 2]! - start;
		if (Math.min(a, b, c) >= 0)
			triangles.push(
				Math.min(a, floor),
				Math.min(c, floor),
				Math.min(b, floor),
			);
	}
	if (sealed) {
		const cap = floor + 1;
		const y = shape.cap ? shape.measure.top : shape.cork!.position[1]!;
		position[3 * cap + 1] = y;
		normal.set([0, 1, 0], 3 * cap);
		for (let i = 0; i < sides; i++) {
			position[i * 3 + 1] = y;
			triangles.push(cap, (i + 1) % sides, i);
		}
	}
	const index = Uint32Array.from(triangles);
	const height = new Float64Array(count);
	// Sorted vertex heights and signed area projected on the horizontal plane.
	const bands = new Float64Array((index.length / 3) * 4);
	let size = 0,
		first = 0,
		low = 0,
		high = 0,
		retained = 0;
	function volume(h: number) {
		// Integrate (height - h) over projected wet triangles. The closing
		// surface contributes zero. A cut-off corner scales as the cube of its height.
		let total = 0;
		for (let j = 0; j < size; j += 4) {
			const a = bands[j]!;
			if (h <= a) continue;
			const b = bands[j + 1]!,
				c = bands[j + 2]!,
				area = bands[j + 3]!;
			if (h < b) total -= (area * (h - a) ** 3) / ((b - a) * (c - a));
			else {
				total += area * (a + b + c - 3 * h);
				if (h < c) total -= (area * (c - h) ** 3) / ((c - a) * (c - b));
			}
		}
		return (total * 1e6) / 3;
	}
	function project([x, y, z]: V) {
		high = -Infinity;
		low = Infinity;
		first = 0;
		let rim = -Infinity,
			crest = 0;
		for (let i = 0; i < count; i++)
			height[i] =
				x * position[3 * i]! +
				y * position[3 * i + 1]! +
				z * position[3 * i + 2]!;
		// A rolled lip can slope downhill towards the exit. Find the highest
		// sill along the low side, so nothing floats in the spout beyond it.
		if (!sealed) {
			for (
				let i = 0;
				i < floor && position[i * 3 + 1]! >= shape.flowBase - 1e-7;
				i += sides
			) {
				let k = i;
				for (let j = i + 1; j < i + sides; j++)
					if (height[j]! < height[k]!) k = j;
				if (height[k]! > rim) {
					crest = k;
					first = i;
					rim = height[k]!;
				}
			}
		}
		for (let i = first; i < count; i++) {
			low = Math.min(low, height[i]!);
			high = Math.max(high, height[i]!);
		}
		if (!sealed) high = rim;
		size = 0;
		for (let i = 0; i < index.length; i += 3) {
			const a = index[i]!,
				b = index[i + 1]!,
				c = index[i + 2]!;
			if (Math.min(a, b, c) < first) continue;
			const ax = position[a * 3]!,
				ay = position[a * 3 + 1]!,
				az = position[a * 3 + 2]!;
			const bx = position[b * 3]! - ax,
				by = position[b * 3 + 1]! - ay,
				bz = position[b * 3 + 2]! - az;
			const cx = position[c * 3]! - ax,
				cy = position[c * 3 + 1]! - ay,
				cz = position[c * 3 + 2]! - az;
			const u = height[a]!,
				v = height[b]!,
				w = height[c]!;
			const min = Math.min(u, v, w),
				max = Math.max(u, v, w);
			if (min >= high) continue;
			bands[size++] = min;
			bands[size++] = Math.max(Math.min(u, v), Math.min(Math.max(u, v), w));
			bands[size++] = max;
			bands[size++] =
				(x * (by * cz - bz * cy) +
					y * (bz * cx - bx * cz) +
					z * (bx * cy - by * cx)) /
				2;
		}
		// At a right angle cos(π/2) can leave a sub-ulp wedge on the wall.
		retained = sealed ? capacityMl : clamp(volume(high), 0, capacityMl);
		if (retained < 1e-12 * capacityMl) retained = 0;
		return { retained, crest, first };
	}
	function level(ml: number) {
		if (ml <= 0 || retained === 0) return low;
		if (!sealed && ml >= retained && retained < capacityMl) return high;
		let from = low,
			to = high;
		for (let i = 0; i < 33; i++) {
			const mid = (from + to) / 2;
			if (volume(mid) < ml) from = mid;
			else to = mid;
		}
		return (from + to) / 2;
	}
	return { position, normal, index, height, project, level };
}
export type Cavity = ReturnType<typeof cavity>;
