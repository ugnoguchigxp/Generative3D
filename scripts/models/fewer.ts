/** Shapes with fewer triangles, for a file: as few as keep within a given distance of what they were. */
import { MeshoptSimplifier } from "meshoptimizer";
import type { Extra } from "../../src/algorithms/mesh";
import type { Shape } from "./shape";

/** The shape with only the corners that `index` goes by. */
export function only(
	{ position, normal, uv, extra }: Shape,
	index: Uint32Array,
): Shape {
	const places = new Map<number, number>();
	const own = index.map((i) => {
		const place = places.get(i) ?? places.size;
		places.set(i, place);
		return place;
	});
	const kept = [...places.keys()];
	const list = (from: Float32Array, size: number) => {
		const to = new Float32Array(kept.length * size);
		for (const [i, k] of kept.entries())
			to.set(from.subarray(k * size, (k + 1) * size), i * size);
		return to;
	};
	return {
		position: list(position, 3),
		normal: list(normal, 3),
		...(uv && { uv: list(uv, 2) }),
		index: own,
		extra: Object.fromEntries(
			Object.entries(extra).map(([name, { size, data }]): [string, Extra] => [
				name,
				{ size, data: list(data, size) },
			]),
		),
	};
}

/**
 * The triangles of `shape` that are left when none may lie further than `slack` metres from where it was. `weighs`: how much what
 * else a corner knows counts for, by its name in `extra`, or `uv`, one number for each of its own: with 0.5, that it is 2 more all
 * over a metre is as bad as a metre's distance. `stays`: corners that are kept as they are.
 */
export async function fewer(
	{ position, normal, uv, index, extra }: Shape,
	slack: number,
	weighs: Readonly<Record<string, readonly number[]>> = {},
	stays?: (i: number) => boolean,
): Promise<Uint32Array<ArrayBuffer>> {
	await MeshoptSimplifier.ready;
	const many = position.length / 3;
	const metres = MeshoptSimplifier.getScale(position, 3);
	const known = Object.entries(weighs).map(([name, own]) => ({
		size: own.length,
		own,
		data: name === "uv" ? uv! : name === "normal" ? normal : extra[name]!.data,
	}));
	const stride = known.reduce((sum, { size }) => sum + size, 0);
	const all = new Float32Array(many * stride);
	for (let i = 0; i < many; i++) {
		let to = i * stride;
		for (const { size, data } of known)
			for (let k = 0; k < size; k++) all[to++] = data[i * size + k]!;
	}
	const [left] = MeshoptSimplifier.simplifyWithAttributes(
		index,
		position,
		3,
		all,
		stride,
		known.flatMap(({ own }) => own),
		stays
			? Uint8Array.from({ length: many }, (_, i) => Number(stays(i)))
			: null,
		0,
		slack / metres,
	);
	return new Uint32Array(left);
}
