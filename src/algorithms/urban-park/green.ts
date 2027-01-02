/** Low, three-dimensional planting and leaf litter along the walks. */
import { built, frame, quad, turned, toned, type Rgb } from "../house/pieces";
import { randomOf } from "../random";
import type { Park } from "./index";

const home = frame([0, 0, 0]);
const tau = Math.PI * 2;
export function crown() {
	const out = built(),
		random = randomOf(73);
	turned(
		out,
		home,
		[0, 0, 0],
		[
			[0.023, 0],
			[0.011, 0.62],
		],
		{ stuff: "timber", tint: [0.243, 0.215, 0.18] },
		5,
	);
	for (let j = 0; j < 11; j++) {
		const angle = j * 2.4,
			d = j === 0 ? 0 : 0.12 + random() * 0.127;
		const h = j === 0 ? 0.58 : 0.284 + 0.24 * random();
		turned(
			out,
			home,
			[d * Math.sin(angle), h, d * Math.cos(angle)],
			[
				[0.048, 0],
				[0.168, 0.114],
				[0.16, 0.312],
				[0.09, 0.391],
				[0, 0.425],
			],
			{
				stuff: "leaves",
				tint: toned([0.282, 0.419, 0.151], 0.811 + 0.28 * random()),
			},
			5,
		);
	}
	return out;
}
export function greens(p: Park) {
	const bushes = built(),
		blades = built(),
		leaves = built(),
		r = randomOf(p.seed, 871);
	const bush = (x: number, z: number, size: number, flowers: boolean) => {
		if (
			p.sight(x, z) ||
			p.pathAt(x, z) < size ||
			p.fittings.some((it) => Math.hypot(it.x - x, it.z - z) < size + 0.56)
		)
			return;
		const y = p.bedAt(x, z);
		const tint: Rgb = [0.216, 0.353, 0.135];
		for (let j = 0; j < 5; j++) {
			const u = x + (r() - 0.5) * size,
				v = z + (r() - 0.5) * size,
				a = size * (0.26 + 0.27 * r());
			turned(
				bushes,
				home,
				[u, y - 0.18, v],
				[
					[a * 0.68, 0],
					[a, 0.79 * a],
					[0.81 * a, 1.51 * a],
					[0.24 * a, 1.93 * a],
					[0, 2.01 * a],
				],
				{ stuff: "leaves", tint: toned(tint, 0.67 + 0.44 * r()), seed: j },
				6,
			);
			if (flowers)
				for (let k = 0; k < 6; k++) {
					const b = u + (r() - 0.5) * a,
						c = v + (r() - 0.5) * a;
					turned(
						bushes,
						home,
						[b, y + 1.58 * a - 0.14, c],
						[
							[0.018, 0],
							[0.085, 0.069],
							[0.025, 0.103],
							[0, 0.1],
						],
						{
							stuff: "leaves",
							tint: k % 3 ? [0.79, 0.465, 0.622] : [0.903, 0.836, 0.658],
						},
						4,
					);
				}
		}
	};
	function tuft(x: number, z: number, size: number, wet: boolean) {
		const y = p.bedAt(x, z) - 0.054;
		for (let i = 0; i < (wet ? 15 : 6); i++) {
			const a = tau * r(),
				dx = Math.cos(a),
				dz = Math.sin(a),
				h = size * (0.55 + 0.74 * r());
			const w = wet ? 0.031 : 0.023;
			const u = x + dx * r() * 0.175,
				v = z + dz * r() * 0.175;
			const b = u + dx * h * 0.49,
				c = v + dz * h * 0.49;
			quad(
				blades,
				home,
				[
					[u + dz * w, y, v - dx * w],
					[u - dz * w, y, v + dx * w],
					[b - dz * w * 0.05, y + h, c + dx * w * 0.05],
					[b + dz * w * 0.05, y + h, c - dx * w * 0.05],
				],
				{
					stuff: "leaves",
					tint: toned(
						wet ? [0.373, 0.441, 0.199] : [0.337, 0.459, 0.178],
						0.73 + 0.42 * r(),
					),
				},
			);
		}
	}

	for (const tree of p.trees) {
		const { x, z } = tree;

		if (p.pathAt(x, z) > 4 && r() < 0.32) bush(x + 1.4, z, 1.58 + r(), false);
		for (let i = 0; i < (tree.kind === "avenue" ? 65 : 12); i++) {
			const a = tau * r(),
				d = 0.4 + 4.49 * r(),
				u = x + d * Math.cos(a),
				v = z + d * Math.sin(a);
			if (p.dry(u, v) < 0.4 || Math.abs(u) > p.w || Math.abs(v) > p.h) continue;
			const y = p.bedAt(u, v) + 0.012;
			const f = frame([u, y, v], r() * tau),
				l = 0.049 + r() * 0.098;
			quad(
				leaves,
				f,
				[
					[-l, 0.003, 0],
					[0, 0.012, l * 0.6],
					[l, 0, 0],
					[0, 0.008, -l * 0.54],
				],
				{
					stuff: "leaves",
					tint: toned(
						i % 3 ? [0.62, 0.384, 0.113] : [0.482, 0.258, 0.098],
						0.69 + 0.47 * r(),
					),
				},
			);
		}
	}
	for (const edge of p.system.links) {
		if (edge.kind === "bridge") continue;
		for (let s = 1; s < edge.length; s += 0.26 + r() * 0.42) {
			const { x, z, dx, dz } = edge.at(s);
			const off = (r() > 0.5 ? 1 : -1) * (edge.width / 2 + 0.18 + 0.79 * r());
			const u = x + dz * off,
				v = z - dx * off;
			if (p.pathAt(u, v) > 0.14 && p.dry(u, v) > 2.5)
				tuft(u, v, 0.15 + r() * 0.34, false);
		}
	}
	for (const side of [-1, 1]) {
		for (let i = 0; i < 23; i++)
			bush(side * (6.52 + i * 0.787), p.h - 1.56, 0.93 + r() * 0.418, true);
		for (let i = 0; i < 20; i++)
			bush(side * 11.6, 20 + i * 1.03, 0.9 + r() * 0.461, true);
		for (let x = -p.west; x < p.east; x += 0.225) {
			const { centre, extent } = p.bays(x),
				z = centre + side * (extent + 0.42 * r() - 0.245);
			if (
				Math.abs(x - p.pins.lookout[0]) < 5 ||
				Math.abs(x - p.bx) < 4.48 ||
				p.pathAt(x, z) < 1.3
			)
				continue;
			if (Math.sin(x * 0.54) + Math.sin(x * 0.232) > 0.18)
				tuft(x, z, 0.51 + 0.537 * r(), true);
			if (r() < 0.102 && Math.abs(x) > 21)
				bush(x, z + side * 3.7, 1.35 + r() * 0.68, false);
		}
	}
	return { bushes, blades, leaves };
}
