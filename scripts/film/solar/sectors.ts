import type { Surface } from "../../../src/algorithms/solar";

/** Keep every triangle in its original winding. Meridians already follow
 * triangle edges. A shared edge has a copy of the same colour on either side. */
export function sectors(source: Surface, count: number): Surface[] {
	const uv = source.uv!;
	const pieces = Array.from({ length: count }, () => ({
		vertices: new Map<number, number>(),
		index: [] as number[],
	}));
	for (let i = 0; i < source.index.length; i += 3) {
		const a = source.index[i]!,
			b = source.index[i + 1]!,
			c = source.index[i + 2]!;
		const u = Math.min(uv[2 * a]!, uv[2 * b]!, uv[2 * c]!);
		const { vertices, index } = pieces[Math.floor(count * u)]!;
		for (const id of [a, b, c]) {
			if (!vertices.has(id)) vertices.set(id, vertices.size);
			index.push(vertices.get(id)!);
		}
	}
	return pieces.map(({ vertices, index }) => {
		function copy(data: Float32Array, n: number) {
			const out = new Float32Array(n * vertices.size);
			for (const [from, to] of vertices)
				for (let k = 0; k < n; k++) out[to * n + k] = data[from * n + k]!;
			return out;
		}
		return {
			position: copy(source.position, 3),
			normal: copy(source.normal, 3),
			uv: copy(uv, 2),
			color: copy(source.color, 4),
			index: new Uint32Array(index),
			extra: {},
		};
	});
}
// Use the two sectors on either side of a cardinal axis as templates.
// A single template can rotate its bounding box beyond the equator, so
// viewers that frame using transformed boxes would shrink the planet.
export function template(i: number, count: number) {
	const quarter = count / 4;
	return i % quarter < quarter / 2 ? 0 : quarter - 1;
}
export function rotation(
	i: number,
	count: number,
): [number, number, number, number] {
	const half = ((i - template(i, count)) * Math.PI) / count;
	return [0, Math.sin(half), 0, Math.cos(half)];
}

/** Compare every decoded point (or normal) in the body's frame, after
 * placement. No tolerance for a changed index, colour or UV is needed. */
export function placed(
	actual: ArrayLike<number> | null | undefined,
	reference: Float32Array,
	matrix: readonly number[],
	position: boolean,
) {
	if (actual?.length !== reference.length) return false;
	for (let i = 0; i < actual.length; i += 3) {
		for (let k = 0; k < 3; k++) {
			const value =
				matrix[k]! * actual[i]! +
				matrix[k + 4]! * actual[i + 1]! +
				matrix[k + 8]! * actual[i + 2]! +
				(position ? matrix[k + 12]! : 0);
			if (!(Math.abs(value - reference[i + k]!) <= 1e-6)) return false;
		}
	}
	return true;
}
