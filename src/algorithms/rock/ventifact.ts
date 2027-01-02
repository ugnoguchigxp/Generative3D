/**
 * A stone that the wind has cut: it stays where it is, let into the ground, and blown sand has ground a few flat faces
 * into it that meet in sharp edges and a point. `ventifact(values, seed)` gives its height over any place, which is exact,
 * and its shape. The faces stand on y = 0 and go on below it.
 */
import type { Mesh } from "../mesh";
import { randomOf } from "../random";
import { positive, seeded } from "../limits";

export type Ventifact = {
	/** Metres across at the ground, and up to its point. */
	metres: number;
	high: number;
	/** How many faces the wind has cut: 3 to 6. */
	faces?: number;
	/** Where the point is, off the middle, as a share of half its width: toward x and z. */
	lean?: readonly [x: number, z: number];
};
/** Of its height: how far it goes on below the ground. */
const ROOT = 0.35;

export function ventifact(
	{ metres, high, faces = 4, lean = [0, 0] }: Ventifact,
	seed: number,
) {
	positive("metres", metres);
	positive("high", high);
	seeded(seed);
	if (!(Number.isInteger(faces) && faces >= 3 && faces <= 6))
		throw new RangeError(`faces is 3 to 6, not ${faces}`);
	const random = randomOf(seed);
	const half = metres / 2;
	const tip = [lean[0] * half, lean[1] * half] as const;
	// Three faces that are not nearly even would leave one side open, and the stone would run on that way.
	const loose = faces === 3 ? 0.1 : 0.5;
	// Each face falls from the point to the ground on its own side; a second, steeper one below it breaks some off.
	const planes = Array.from({ length: faces }, (_, i) => {
		const way = ((i + loose * (random() - 0.5)) / faces) * 2 * Math.PI + 0.7;
		const [x, z] = [Math.cos(way), Math.sin(way)];
		const out = half * (0.86 + 0.28 * random()) - (tip[0] * x + tip[1] * z);
		const steep = high / Math.max(out, 0.25 * half);
		return [
			{ x, z, top: high + steep * (tip[0] * x + tip[1] * z), steep },
			{
				x: Math.cos(way + 0.35 * (random() - 0.5)),
				z: Math.sin(way + 0.35 * (random() - 0.5)),
				top: high * 0.42 + 2.6 * steep * (out * 0.6 + tip[0] * x + tip[1] * z),
				steep: 2.6 * steep,
			},
		];
	}).flat();
	const heightAt = (x: number, z: number) => {
		let low = high;
		for (const it of planes)
			low = Math.min(low, it.top - it.steep * (x * it.x + z * it.z));
		return low;
	};
	/** `extra.open`: how much light finds its way there, less near the ground. */
	function shape(rings = 26, spokes = 72): Mesh {
		const position: number[] = [];
		const normal: number[] = [];
		const open: number[] = [];
		const index: number[] = [];
		const root = -ROOT * high;
		for (let j = 0; j <= rings; j++)
			for (let i = 0; i <= spokes; i++) {
				const a = (2 * Math.PI * i) / spokes;
				const [cx, cz] = [Math.cos(a), Math.sin(a)];
				// How far out the stone reaches that way before it is as deep as its root.
				let far = Infinity;
				for (const it of planes) {
					const down = it.steep * (cx * it.x + cz * it.z);
					if (down > 1e-6)
						far = Math.min(
							far,
							(it.top - it.steep * (tip[0] * it.x + tip[1] * it.z) - root) /
								down,
						);
				}
				const r = far * (j / rings) ** 0.9;
				const [x, z] = [tip[0] + cx * r, tip[1] + cz * r];
				const y = heightAt(x, z);
				position.push(x, y, z);
				const e = 0.004 * metres;
				const [dx, dz] = [
					(heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e),
					(heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e),
				];
				const long = Math.hypot(dx, 1, dz);
				normal.push(-dx / long, 1 / long, -dz / long);
				open.push(Math.min(1, Math.max(0.35, 0.6 + (0.4 * y) / high)));
				if (i < spokes && j < rings) {
					const k = j * (spokes + 1) + i;
					index.push(
						k,
						k + spokes + 2,
						k + spokes + 1,
						k,
						k + 1,
						k + spokes + 2,
					);
				}
			}
		return {
			position: Float32Array.from(position),
			normal: Float32Array.from(normal),
			index: Uint32Array.from(index),
			extra: { open: { size: 1, data: Float32Array.from(open) } },
		};
	}
	return { heightAt, shape };
}
