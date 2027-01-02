import { randomOf } from "../random";
import { hash2 } from "../value-noise";
import { clamp, mix, smooth } from "../vector";

/**
 * What torn water looks like, as pictures that go on over all their edges: so the fine of it costs a page next to nothing,
 * from near and from afar. `size` to a side, four values to a dot, each 0 to 255.
 */
export type Picture = { size: number; data: Uint8Array };

/** Smooth noise, 0 to 1, that comes round after `many` cells both ways. */
function round(x: number, y: number, many: number, seed: number) {
	const [ix, iy] = [Math.floor(x), Math.floor(y)];
	const [u, v] = [smooth(0, 1, x - ix), smooth(0, 1, y - iy)];
	const at = (a: number, b: number) =>
		hash2(
			(((ix + a) % many) + many) % many,
			(((iy + b) % many) + many) % many,
			seed,
		);
	return mix(mix(at(0, 0), at(1, 0), u), mix(at(0, 1), at(1, 1), u), v);
}

/** Tongues of each size: how many, how wide and how long the largest of them is, as parts of the picture. */
const TONGUES = [
	[60, 0.28, 0.42],
	[110, 0.17, 0.25],
	[200, 0.09, 0.14],
	[260, 0.045, 0.07],
] as const;

/**
 * Water that has come apart as it falls: tongues of it one over the other, each torn to points at its lower end and thinning out
 * behind that. Up the picture is up. How bright each place is, how much water covers it, and the same for finer ones alone.
 */
export function tornPicture(size: number, seed: number): Picture {
	const random = randomOf(seed, 131);
	const light = new Float32Array(size * size).fill(0.12);
	const cover = new Float32Array(size * size);
	const fine = new Float32Array(size * size);
	TONGUES.forEach(([many, wide, long], layer) => {
		for (let k = 0; k < many; k++) {
			const [cx, tip] = [random(), random()];
			const own = 0.45 + 0.55 * random();
			const [w, l] = [wide * own * 0.5, long * own * (0.7 + 0.6 * random())];
			const lit = 0.62 + 0.38 * random();
			const slant = (random() - 0.5) * 0.5;
			const key = seed + layer * 977 + k;
			const from = Math.floor((cx - w * 1.5) * size);
			const to = Math.ceil((cx + w * 1.5) * size);
			const low = Math.floor(tip * size);
			const top = Math.ceil((tip + l) * size);
			for (let i = from; i <= to; i++) {
				const dx = (i / size - cx) / w;
				// Its lower edge is torn to points.
				const n = (many: number, use: number) => {
					const x = (dx + 2) * many;
					const at = Math.floor(x);
					return mix(hash2(at, use, key), hash2(at + 1, use, key), x - at);
				};
				const jag =
					0.34 * Math.abs(2 * n(1.7, 1) - 1) +
					0.26 * Math.abs(2 * n(4, 2) - 1) +
					0.16 * Math.abs(2 * n(9, 3) - 1);
				const threads = 0.45 * n(4, 4) + 0.35 * n(9, 5) + 0.2 * n(21, 6);
				for (let j = low; j <= top; j++) {
					const s = (j / size - tip) / l;
					const d = Math.abs(dx - slant * s);
					const up = s - 0.32 * d ** 1.4 - jag * (0.35 + 0.65 * d);
					if (up <= 0) continue;
					const across = 1 - d / (0.55 + 0.85 * Math.sqrt(s));
					if (across <= 0) continue;
					// (Its threads run together towards its point.)
					const there =
						smooth(0, 0.06, up) *
						smooth(0, 0.5 + 0.3 * s, across) *
						(1 - smooth(0.1, 1, s + 0.5 * (threads - 0.5))) ** 1.3;
					if (there <= 0) continue;
					const at =
						(((j % size) + size) % size) * size + (((i % size) + size) % size);
					// (Bright where it is thick, along its points; behind that one looks into the hollow over it.)
					const bright =
						lit * (1.12 - 0.8 * smooth(0, 0.6, up)) * (0.55 + 0.9 * threads);
					const a = there * (0.55 + 0.45 * lit);
					light[at] = mix(light[at]!, bright, a);
					cover[at] = 1 - (1 - cover[at]!) * (1 - 0.62 * a);
					if (layer > 1) fine[at] = 1 - (1 - fine[at]!) * (1 - 0.8 * a);
				}
			}
		}
	});
	const data = new Uint8Array(size * size * 4);
	for (let k = 0; k < size * size; k++)
		data.set(
			[light[k]!, cover[k]!, fine[k]!, 1].map((v) =>
				Math.round(255 * clamp(v, 0, 1)),
			),
			k * 4,
		);
	return { size, data };
}

/** Spray that hangs in the air: one veil through another, drawn out and curled round. Thin and thick of it, and finer ones. */
export function veilPicture(size: number, seed: number): Picture {
	const data = new Uint8Array(size * size * 4);
	const cloud = (
		x: number,
		y: number,
		use: number,
		from: number,
		octaves: number,
	) => {
		let [sum, much, all, many] = [0, 0.5, 0, from];
		for (let k = 0; k < octaves; k++) {
			sum += much * round(x * many, y * many, many, seed + use * 31 + k);
			all += much;
			much *= 0.55;
			many *= 2;
		}
		return sum / all;
	};
	for (let j = 0; j < size; j++)
		for (let i = 0; i < size; i++) {
			const [x, y] = [i / size, j / size];
			const [a, b] = [cloud(x, y, 1, 3, 3) - 0.5, cloud(x, y, 2, 3, 3) - 0.5];
			const [p, q] = [x + 0.14 * a, y + 0.14 * b];
			const [c, d] = [cloud(p, q, 3, 5, 3) - 0.5, cloud(p, q, 4, 5, 3) - 0.5];
			const thick = cloud(p + 0.07 * c, q + 0.07 * d, 5, 3, 6);
			const threads =
				1 - Math.abs(2 * cloud(p + 0.06 * d, q + 0.06 * c, 6, 5, 4) - 1);
			data.set(
				[
					smooth(0.25, 0.78, thick),
					smooth(0.45, 1, threads),
					smooth(0.25, 0.78, cloud(p, q, 7, 12, 4)),
					1,
				].map((v) => Math.round(255 * clamp(v, 0, 1))),
				(j * size + i) * 4,
			);
		}
	return { size, data };
}
