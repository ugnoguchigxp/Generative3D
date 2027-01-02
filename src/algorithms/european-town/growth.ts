import { bar, corner, toned, type Frame, type Of } from "../house/pieces";
import { randomOf } from "../random";
import type { V } from "../vector";
import type { Drawing } from "./details";

const vine: Of = { stuff: "timber", tint: [0.284, 0.202, 0.132] };

// A bent leaf with a raised midrib. The near and far sides of that ridge
// face different parts of the sky. The material colours them through the seasons.
function leaf(
	draw: Drawing,
	f: Frame,
	tip: V,
	roll: number,
	size: number,
	of: Of,
) {
	const g = draw.trim;
	const c = Math.cos(roll),
		s = Math.sin(roll);
	const vertex = (u: number, v: number, z: number, n: number) => {
		const x = (u - 0.5) * size,
			y = (v - 1) * size * 1.47;
		return corner(
			g,
			f,
			[tip[0] + c * x - s * y, tip[1] + c * y + s * x, tip[2] + z * size],
			[c * n, s * n, 0.85],
			of,
			[u, v],
		);
	};
	const i = vertex(0.5, 0, 0.41, 0);
	vertex(0.5, 0.76, 0.52, 0);
	vertex(0, 0.63, 0.22, -0.53);
	vertex(0.14, 0.965, 0.054, -0.37);
	vertex(0.5, 1, 0, 0);
	vertex(0.86, 0.965, 0.054, 0.37);
	vertex(1, 0.63, 0.22, 0.53);
	g.index.push(
		i,
		i + 1,
		i + 2,
		i + 2,
		i + 1,
		i + 3,
		i + 3,
		i + 1,
		i + 4,
		i + 1,
		i + 5,
		i + 4,
		i + 1,
		i + 6,
		i + 5,
		i,
		i + 6,
		i + 1,
	);
}

export function creeper(
	draw: Drawing,
	f: Frame,
	x: number,
	z: number,
	high: number,
	key: number,
) {
	const r = randomOf(key, 512);
	let old: V = [x, 0.01, z];
	for (let i = 1; i <= high / 0.167; i++) {
		const y = i * 0.167;
		const at: V = [
			x + 0.079 * Math.sin(y * 3.3) + 0.052 * Math.sin(y * 5),
			y,
			z + 0.051 * r(),
		];
		bar(draw.shape, f, old, at, 0.028, 0.025, vine);
		old = at;
		for (const side of [-1, 1]) {
			const reach = side * (0.113 + r() * 0.156) * (1 - (0.44 * y) / high);
			const end: V = [at[0] + reach, y + 0.055, at[2] + r() * 0.06];
			bar(draw.shape, f, at, end, 0.014, 0.011, vine);
			for (let j = 0; j < 5; j++) {
				const t = j * 0.25;
				const edge: V = [
					at[0] + t * reach,
					y + t * 0.055,
					end[2] + r() * 0.088,
				];
				leaf(draw, f, edge, side * (r() * 2.66 - 0.44), 0.1 + 0.098 * r(), {
					stuff: "leaves",
					seed: Math.floor(r() * 255),
					tint: toned([0.217, 0.38, 0.176], 0.72 + 0.46 * r()),
				});
			}
		}
	}
}
export function windowGarden(
	draw: Drawing,
	f: Frame,
	x: number,
	y: number,
	z: number,
	w: number,
	key: number,
) {
	const r = randomOf(key, 578);
	const red = r() < 0.55;
	for (let j = 0; j < 16; j++) {
		const a = x + (w * (j + 0.45)) / 16 - w / 2;
		const at: V = [a, y + 0.04 + r() * 0.044, z + r() * 0.107];
		leaf(draw, f, at, r() * 2 - 1, 0.103 + r() * 0.125, {
			stuff: "leaves",
			tint: toned([0.244, 0.412, 0.159], 0.86 + 0.32 * r()),
			seed: j * 13,
		});
		leaf(draw, f, at, Math.PI + r() - 0.5, 0.089 + r() * 0.068, {
			stuff: "leaves",
			tint: [0.265, 0.383, 0.151],
			seed: j * 7,
		});
		if (r() < 0.48) {
			const of: Of = {
				stuff: "plaster",
				tint: red ? [0.85, 0.248, 0.19] : [0.968, 0.753, 0.364],
				seed: j,
			};
			for (let k = 0; k < 6; k++)
				leaf(draw, f, [a, at[1] + 0.116, at[2] + 0.051], k * 1.047, 0.048, of);
		}
	}
}
