import type { P } from "../house/pieces";
import { clearing, bank, branch, pier, faceOf, type Town } from "./index";

// 8 samples per metre. The first texel is centred just inside (-32, -2).
export const extent = 64,
	resolution = extent * 8,
	left = -32,
	top = -2;
const scale = resolution / extent;
export function groundWear(
	t: Town,
	pixels = new Uint8Array(resolution * resolution * 4),
) {
	pixels.fill(0);
	// Red is contact shade, green is traffic, blue is moisture, alpha is cleared earth. Keep the strongest mark at crossings.
	function mark(
		channel: number,
		x: number,
		z: number,
		w: number,
		d: number,
		reach: number,
		distance: (x: number, z: number) => number,
	) {
		const low = (u: number) => Math.max(0, Math.floor((u - reach) * scale));
		const high = (u: number) =>
			Math.min(resolution, Math.ceil((u + reach) * scale));
		const a = low(x - left),
			b = high(x + w - left),
			end = high(z + d - top);
		for (let j = low(z - top); j < end; j++)
			for (let i = a; i < b; i++) {
				const u = (i + 0.5) / scale + left - x,
					v = (j + 0.5) / scale + top - z;
				const p = (j * resolution + i) * 4 + channel;
				const k = Math.max(0, 1 - distance(u, v) / reach);
				pixels[p] = Math.max(
					pixels[p]!,
					Math.round(255 * k * k * (channel === 0 ? 1 : 3 - 2 * k)),
				);
			}
	}
	for (const { x, z, w, d } of t.solid) {
		mark(
			0,
			x - w / 2,
			z - d / 2,
			w,
			d,
			Math.min(0.87, 0.31 + Math.min(w, d) * 0.31),
			(u, v) => Math.hypot(Math.max(-u, u - w, 0), Math.max(-v, v - d, 0)),
		);
	}
	function trail(a: P, b: P, r: number, channel = 1) {
		const x = Math.min(a[0], b[0]),
			z = Math.min(a[1], b[1]);
		const dx = b[0] - a[0],
			dz = b[1] - a[1],
			length = dx * dx + dz * dz;
		if (length === 0) return;
		mark(channel, x, z, Math.abs(dx), Math.abs(dz), r, (u, v) => {
			u += x - a[0];
			v += z - a[1];
			const k = Math.max(0, Math.min(1, (u * dx + v * dz) / length));
			return Math.hypot(u - k * dx, v - k * dz);
		});
	}
	for (const c of t.courts) {
		if (t.values.site === "ceren") {
			const q = clearing(c);
			// Fade the last metre and round the corners of the plot.
			mark(
				3,
				q.x - q.w / 2 + 1.37,
				q.z - q.d / 2 + 1.37,
				q.w - 2.74,
				q.d - 2.74,
				1.37,
				(x, z) =>
					Math.hypot(
						Math.max(0, -x, x - q.w + 2.74),
						Math.max(0, -z, z - q.d + 2.74),
					),
			);
		}
		for (let j = 1; j < c.path.length; j++)
			trail(c.path[j - 1]!, c.path[j]!, 0.93);
		for (const wing of c.wings) {
			const { doors, at } = faceOf(wing);
			for (const x of doors) {
				const near = at(x, 1.25);
				trail(at(x, 0), near, 0.84);
				trail(near, [c.x, c.z], 0.69);
			}
		}
	}
	const v = t.values;
	if (v.site === "mexica") {
		trail([-32, 17.63], [32, 17.63], 1.77);
		trail([pier, 17], [pier, 20], 1.39);
		trail([-32, 21], [32, 21], bank * 2.35, 2);
		for (const s of [-1, 1])
			trail([(s * branch) / 2, -2], [(s * branch) / 2, 21], 1.02, 2);
	} else {
		trail(
			[0, -2],
			[0, 62],
			v.site === "ceren" ? v.pathWidth * 0.47 : v.lane * 0.49,
		);
		if (v.site === "ollantaytambo")
			trail([v.lane / 2 - 0.21, -2], [v.lane / 2 - 0.21, 62], 0.82, 2);
		else
			for (const s of [-1, 1])
				trail(
					[s * (v.pathWidth / 2 + 0.22), -2],
					[s * (v.pathWidth / 2 + 0.22), 62],
					0.53,
					2,
				);
	}
	return pixels;
}
