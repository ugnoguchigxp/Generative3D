import {
	BufferAttribute,
	BufferGeometry,
	DynamicDrawUsage,
	ShapeUtils,
	Vector2,
} from "three";
import { across, dot, mix, type V } from "../../src/algorithms/vector";
import type { Cavity } from "./tilt";

/** Keep the original wet triangles and clip the crossing ones. Each cut
 * edge supplies a pair of vertices: the wall normal and the free surface. */
export function cut(wall: Cavity) {
	const { position, normal, index, height } = wall;
	const count = height.length;
	// A triangle contributes at most one edge to a closed contour.
	const space = count + (2 * index.length) / 3;
	const geometry = new BufferGeometry();
	function attribute(name: string, length: number, initial?: Float32Array) {
		const attr = new BufferAttribute(new Float32Array(space * length), length);
		if (initial) attr.array.set(initial);
		geometry.setAttribute(name, attr.setUsage(DynamicDrawUsage));
		return attr;
	}
	const p = attribute("position", 3, position);
	const n = attribute("normal", 3, normal);
	const face = attribute("surface", 1);
	const drawn = new BufferAttribute(new Uint32Array(3 * index.length), 1);
	geometry.setIndex(drawn.setUsage(DynamicDrawUsage));
	const edges = new Map<number, number>();
	const next = new Map<number, number>();
	let size = 0;
	function triangle(a: number, b: number, c: number) {
		drawn.array[size++] = a;
		drawn.array[size++] = b;
		drawn.array[size++] = c;
	}

	function fill(first: number, level: number, up: V) {
		size = 0;
		edges.clear();
		next.clear();
		function crossing(a: number, b: number) {
			const key = Math.min(a, b) * count + Math.max(a, b);
			const saved = edges.get(key);
			if (saved !== undefined) return saved;
			const i = count + edges.size * 2;
			edges.set(key, i);
			const t = (level - height[a]!) / (height[b]! - height[a]!);
			for (let j = 0; j < 3; j++) {
				p.array[3 * i + j] = p.array[3 * (i + 1) + j] = mix(
					position[3 * a + j]!,
					position[3 * b + j]!,
					t,
				);
				n.array[3 * i + j] = mix(normal[3 * a + j]!, normal[3 * b + j]!, t);
			}
			n.setXYZ(i + 1, ...up);
			face.setX(i + 1, 1);
			return i;
		}
		// a is on the opposite side to b and c. Keep the winding of the glass cavity.
		function split(a: number, b: number, c: number, wet: boolean) {
			const ab = crossing(a, b),
				ca = crossing(c, a);
			if (wet) {
				triangle(a, ab, ca);
				next.set(ca, ab);
			} else {
				triangle(ab, b, c);
				triangle(ab, c, ca);
				next.set(ab, ca);
			}
		}
		for (let i = 0; i < index.length; i += 3) {
			const a = index[i]!,
				b = index[i + 1]!,
				c = index[i + 2]!;
			if (Math.min(a, b, c) < first) continue;
			const wa = height[a]! < level,
				wb = height[b]! < level,
				wc = height[c]! < level;
			if (wa === wb && wb === wc) {
				if (wa) triangle(a, b, c);
			} else if (wb === wc) split(a, b, c, wa);
			else if (wc === wa) split(b, c, a, wb);
			else split(c, a, b, wc);
		}
		// A flask can have a concave section through the shoulder. A fan from
		// the middle would put the surface outside the neck.
		const [u, v] = across(up);
		for (const start of next.keys()) {
			const points: Vector2[] = [],
				vertices: number[] = [];
			let i = start;
			do {
				const point: V = [p.getX(i), p.getY(i), p.getZ(i)];
				points.push(new Vector2(dot(point, u), dot(point, v)));
				vertices.push(i + 1);
				const following = next.get(i)!;
				next.delete(i);
				i = following;
			} while (i !== start);
			for (const [a, b, c] of ShapeUtils.triangulateShape(points, []))
				triangle(vertices[a!]!, vertices[b!]!, vertices[c!]!);
		}
		geometry.setDrawRange(0, size);
		p.needsUpdate = n.needsUpdate = face.needsUpdate = drawn.needsUpdate = true;
	}
	return { geometry, fill };
}
