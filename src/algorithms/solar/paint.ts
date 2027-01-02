import { bodies, type Name, rad } from "./bodies";
import { fbm2, noise2 } from "../value-noise";
import { clamp, mix, smooth, type V } from "../vector";

function rgb(code: number): V {
	const f = (i: number) => (((code >> i) & 255) / 255) ** 2.2;
	return [f(16), f(8), f(0)];
}
const tint = (a: V, b: V, k: number): V => [
	mix(a[0], b[0], k),
	mix(a[1], b[1], k),
	mix(a[2], b[2], k),
];
const snow = rgb(0xe8ebeb);
const sand = rgb(0xdaba82);
const green = rgb(0x385f42);
const dash = rgb(0xb9ad74);
export function palette(name: Name, seed: number) {
	const { base, high } = bodies[name];
	const lo = rgb(base),
		hi = rgb(high);
	return (lon: number, lat: number, land = false): V => {
		const a = lon * rad,
			b = lat * rad,
			y = Math.sin(b);
		const u = Math.cos(a) * Math.cos(b) + y,
			v = Math.sin(a) * Math.cos(b) - 0.63 * y;
		const n = fbm2(u * 5, v * 5, name === "earth" ? 17 : seed);
		const fine = noise2(u * 58, v * 58, 11);
		if (name === "earth") {
			if (!land) return tint(lo, hi, 0.06 + 0.24 * n);
			const ab = Math.abs(lat);
			const ice = smooth(68, 77, ab + 9 * (n - 0.5) + (lat < 0 ? 9 : 0));
			const rain = clamp(0.48 + 0.26 * Math.cos(y * 13) + 0.83 * (n - 0.5));
			let grass = tint(dash, green, rain);
			// Sahara, Arabia, central Eurasia, Australia, the Andes and the North American west.
			const dry = (x: number, z: number, w: number, h: number) =>
				1 -
				smooth(
					0.62,
					1.18,
					Math.hypot((lon - x) / w, (lat - z) / h) + 0.52 * (n - 0.5),
				);
			const desert = Math.max(
				dry(18, 23, 39, 11),
				dry(49, 23, 14, 11),
				dry(88, 42, 31, 10),
				dry(133, -25, 20, 12),
				dry(-112, 33, 10, 14),
				dry(19, -23, 9, 9),
			);
			grass = tint(grass, sand, desert * 0.96);
			const rock = Math.max(
				dry(-70, -17, 4, 32),
				dry(87, 31, 19, 5),
				dry(-113, 49, 7, 24),
			);
			return tint(
				tint(grass, snow, rock * clamp((n - 0.3) * 1.7) * 0.74 + 0.04 * fine),
				snow,
				ice,
			);
		}
		let f = 0.1 + 0.85 * n + 0.14 * (fine - 0.5);
		if (
			name === "jupiter" ||
			name === "saturn" ||
			name === "venus" ||
			name === "neptune" ||
			name === "uranus"
		) {
			const m = name === "jupiter" ? 1 : name === "saturn" ? 0.58 : 0.3;
			const z = y + 0.037 * (n - 0.5) + 0.008 * (fine - 0.5);
			const stripes =
				0.18 * Math.cos(z * 20) +
				0.12 * Math.cos(34 * z + 0.2) +
				0.075 * Math.sin(z * 77) +
				0.052 * Math.sin(160 * z);
			f = 0.58 + m * (stripes + 0.38 * (n - 0.5)) - 0.21 * Math.abs(y);
			if (name === "jupiter") {
				const d = Math.hypot((lon - 9) / 15, (lat + 22) / 7) + 0.09 * (n - 0.5);
				f +=
					0.32 * (1 - smooth(0.075, 0.21, Math.abs(z))) -
					0.24 * (1 - smooth(0.055, 0.095, Math.abs(Math.abs(z) - 0.27)));
				return tint(
					tint(lo, hi, clamp(f)),
					tint(rgb(0xad472a), hi, 0.2 + 0.1 * Math.cos(15 * d)),
					1 - smooth(0.76, 1.03, d),
				);
			}
		}
		if (name === "mars")
			return tint(
				tint(lo, hi, clamp(f)),
				snow,
				smooth(0.91, 0.98, Math.abs(y) + 0.11 * (n - 0.5)),
			);
		if (name === "io") f = 0.24 + 1.15 * n - 0.4 * smooth(0.8, 0.91, fine);
		if (name === "europa")
			f = 0.86 + 0.16 * n - 0.35 * (1 - smooth(0, 0.035, Math.abs(n - 0.47)));
		if (name === "moon")
			f =
				0.72 +
				0.23 * n -
				0.54 * (1 - smooth(0.29, 0.46, n)) +
				0.2 * (fine - 0.5);
		return tint(lo, hi, clamp(f));
	};
}
export const ringOpacity = (r: number) =>
	r < 1.235 || r > 2.27
		? 0
		: r < 1.525
			? 0.29
			: r < 1.95
				? 0.9
				: r < 2.02
					? 0.075
					: r > 2.208 && r < 2.224
						? 0.12
						: 0.68;
