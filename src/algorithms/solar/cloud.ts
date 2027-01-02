import { mix, smooth } from "../vector";

/** Point sample of the cloud layer for labels. Same repeating trilinear
 * 64-cube and texture coordinates as veil() in the fragment shader. */
export function coverage(
	data: Uint8Array,
	x: number,
	y: number,
	z: number,
	seed: number,
	drift: number,
	clouds: number,
) {
	if (!clouds) return 0;
	const field = (u: number, v: number, w: number) => {
		const a = Math.floor(u - 0.5),
			b = Math.floor(v - 0.5),
			c = Math.floor(w - 0.5);
		const get = (i: number, j: number, k: number) =>
			data[(i & 63) + 64 * (j & 63) + 4096 * (k & 63)]! / 255;
		const row = (j: number, k: number) =>
			mix(get(a, j, k), get(a + 1, j, k), u - 0.5 - a);
		const slice = (k: number) => mix(row(b, k), row(b + 1, k), v - 0.5 - b);
		return mix(slice(c), slice(c + 1), w - 0.5 - c);
	};
	const fbm = (u: number, v: number, w: number) => {
		let t = 0,
			weight = 0.54;
		for (let i = 0; i < 5; i++) {
			t += weight * field(u, v, w);
			const old = u;
			u = 2.07 * v + 7.34;
			v = 2.07 * w + 3.32;
			w = 2.07 * old + 13.21;
			weight *= 0.48;
		}
		return t;
	};
	const s = Math.sin(drift),
		c = Math.cos(drift),
		a = x * c + z * s,
		b = z * c - x * s;
	let u = a * 4.8 + seed,
		v = y * 7 + seed,
		w = b * 4.8 + seed;
	const curl = (k: number) => field(u + k, v + k, w + k) - 0.5;
	const i = curl(11),
		j = curl(17),
		k = curl(31);
	const twist = 0.52 * Math.sin(3.3 * y + j * 1.2);
	u += i * 1.36 + twist;
	v += j * 1.36;
	w += k * 1.36 + twist;
	const t =
		0.64 * fbm(u, v, w) +
		0.28 * fbm(u * 4.75 + i * 1.7, v * 4.75 + j * 1.7, w * 4.75 + k * 1.7) +
		0.08 * fbm(a * 140, y * 140, b * 140) +
		0.053 * Math.cos(y * 9) -
		0.028;
	const edge = 0.605 - 0.31 * clouds;
	return smooth(edge, edge + 0.16, t) * Math.min(1, clouds * 3.6);
}
