import type { Mesh } from "./mesh";
import type { V } from "./vector";

/** A shape somewhere else, and turned: `axes` are where its own x, y and z go. */
export function moved(
	shape: Mesh,
	at: V,
	axes: readonly [V, V, V] = [
		[1, 0, 0],
		[0, 1, 0],
		[0, 0, 1],
	],
): Mesh {
	const [x, y, z] = axes;
	const all = (list: Float32Array<ArrayBuffer>, by: V) => {
		const out = new Float32Array(list.length);
		for (let i = 0; i < list.length; i += 3) {
			const [a, b, c] = [list[i]!, list[i + 1]!, list[i + 2]!];
			for (const k of [0, 1, 2] as const)
				out[i + k] = by[k] + a * x[k] + b * y[k] + c * z[k];
		}
		return out;
	};
	return {
		...shape,
		position: all(shape.position, at),
		normal: all(shape.normal, [0, 0, 0]),
	};
}
