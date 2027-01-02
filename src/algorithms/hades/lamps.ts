/**
 * The light of all lamps as one picture of the town seen from above, so that however many there are a pixel reads it once: how
 * strong the light is at a place, which way it comes from, and how high the lamps stand that it comes from. Lamps do not move.
 */
import { groundAt } from "./plan";
import type { Block, Lamp } from "./stone";

/** What of the town the picture shows, and how many metres one of its places is wide. */
export const field = {
	x: -104,
	z: -72,
	wide: 208,
	deep: 260,
	each: 0.5,
} as const;
/** Strength at that distance; half of it a metre and a half away, nothing where it ends. */
export const falling = (far: number, reach: number) =>
	far >= reach ? 0 : (1 - far / reach) ** 2 / (1 + (far / 2.1) ** 2);

export function lampPicture(lamps: readonly Lamp[], blocks: readonly Block[]) {
	const { x: x0, z: z0, each } = field;
	const [nx, nz] = [field.wide / each, field.deep / each];
	const ground = new Float32Array(nx * nz);
	for (let k = 0, n = 0; k < nz; k++)
		for (let i = 0; i < nx; i++, n++)
			ground[n] = groundAt(x0 + (i + 0.5) * each, z0 + (k + 0.5) * each);
	const top = ground.slice();
	for (const { x, z, wide, deep, low, high, open } of blocks) {
		if (open) continue;
		const [i0, i1] = [
			Math.max(0, Math.round((x - x0) / each)),
			Math.min(
				nx,
				Math.max(
					Math.round((x - x0) / each) + 1,
					Math.round((x + wide - x0) / each),
				),
			),
		];
		const [k0, k1] = [
			Math.max(0, Math.round((z - z0) / each)),
			Math.min(
				nz,
				Math.max(
					Math.round((z - z0) / each) + 1,
					Math.round((z + deep - z0) / each),
				),
			),
		];
		for (let k = k0; k < k1; k++)
			for (let i = i0; i < i1; i++)
				top[k * nx + i] = Math.max(top[k * nx + i]!, low + high);
	}
	/** Strength, strength times the way to the lamp along x and z, and strength times its height. */
	const data = new Float32Array(nx * nz * 4);
	for (const {
		at: [x, y, z],
		much,
		reach,
	} of lamps) {
		if (much <= 0) continue;
		const [u, v, r] = [
			(x - x0) / each - 0.5,
			(z - z0) / each - 0.5,
			reach / each,
		];
		for (
			let k = Math.max(0, Math.ceil(v - r));
			k <= Math.min(nz - 1, v + r);
			k++
		)
			for (
				let i = Math.max(0, Math.ceil(u - r));
				i <= Math.min(nx - 1, u + r);
				i++
			) {
				const [dx, dz] = [u - i, v - k];
				const far = Math.hypot(dx, dz);
				const strong = much * falling(far * each, reach);
				if (strong < 0.002) continue;
				// From the lamp to a man's height there: whatever stands higher than that line on the way stops it, but not the
				// wall itself on which it falls.
				const to = ground[k * nx + i]! + 1.2;
				let free = 1;
				for (let s = 2; s < far - 2.2; s++) {
					const t = s / far;
					const over =
						top[Math.round(v - dz * t) * nx + Math.round(u - dx * t)]! -
						(y + (to - y) * t);
					if (over > 0.15) {
						free = 0;
						break;
					}
				}
				if (!free) continue;
				const n = (k * nx + i) * 4;
				const long = Math.hypot(far * each, 0.8);
				data[n]! += strong;
				data[n + 1]! += (strong * dx * each) / long;
				data[n + 2]! += (strong * dz * each) / long;
				data[n + 3]! += strong * y;
			}
	}
	return { wide: nx, deep: nz, data };
}
