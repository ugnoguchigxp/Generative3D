import {
	wood,
	soot,
	cedar,
	stone,
	tiles,
	roof,
	type Builder,
} from "../edo/build";
import { quad, turned, toned } from "../house/pieces";
import { randomOf } from "../random";

// Hold split boards down with battens and scattered stones. The front wall is at z=0.
export function plankRoof(
	b: Builder,
	width: number,
	d: number,
	y: number,
	over: number,
	seed: number,
) {
	const pitch = 0.316,
		half = width / 2,
		height = y + 0.16;
	roof(b, width, d, height, pitch, over, wood, wood);
	const rand = randomOf(seed, 14);
	for (const end of [b, b.here([0, 0, -d], Math.PI)]) {
		for (let x = -half; x < half;) {
			const next = Math.min(x + 0.157 + rand() * 0.153, half);
			const low = height - pitch * over + 0.018;
			quad(
				b.out,
				end.f,
				[
					[x, low, over],
					[next, low, over],
					[next, height + (d / 2) * pitch + 0.018, -d / 2],
					[x, height + (d / 2) * pitch + 0.018, -d / 2],
				],
				{ ...wood, tint: toned([0.425, 0.355, 0.293], 0.83 + 0.27 * rand()) },
			);
			x = next;
		}
		for (let z = over - 0.31; z > -d / 2 + 0.14; z -= 0.91) {
			const h = height - pitch * z + 0.044;
			end.box(-half, half, h - 0.033, h + 0.033, z - 0.033, z + 0.033, soot);
			for (
				let x = -half + 0.26 + rand() * 0.4;
				x < half - 0.14;
				x += 0.72 + rand() * 0.45
			) {
				const r = 0.086 + rand() * 0.078;
				turned(
					b.out,
					end.here([x, h + 0.02, z], rand() * 4).f,
					[0, 0, 0],
					[
						[r * 0.72, 0],
						[r, r * 0.29],
						[r * 0.6, r * 0.59],
						[0.008, r * 0.63],
					],
					{ ...stone, tint: toned(stone.tint, 0.68 + rand() * 0.45) },
					6,
				);
			}
		}
	}
}

// All four gutters are level. Shorten the tile courses and rafters against each hip.
export function tiledSkirt(b: Builder, w: number, t: number, top: number) {
	const depth = 1.42,
		y = top - 0.58;
	for (let j = 0; j < 4; j++) {
		const a = (j % 2 ? t : w) + depth,
			z = (j % 2 ? w : t) + depth;
		const side = b.here([0, 0, 0], (Math.PI / 2) * j);
		for (const dy of [0, -0.113])
			quad(
				b.out,
				side.f,
				[
					[-a, y + dy, z],
					[a, y + dy, z],
					[a - depth, top + dy, z - depth],
					[depth - a, top + dy, z - depth],
				],
				dy ? wood : tiles,
			);
		side.box(-a, a, y - 0.159, y, z - 0.114, z, soot);
		side.box(-a, a, y - 0.05, y + 0.01, z - 0.048, z + 0.021, tiles);
		for (let x = -a + 0.126; x < a - 0.035; x += 0.222) {
			const run = Math.min(depth, a - Math.abs(x)),
				h = y + (0.58 * run) / depth;
			side.bar(
				[x, y - 0.135, z - 0.04],
				[x, h - 0.135, z - run],
				0.052,
				0.061,
				cedar,
			);
			for (let k = 0; k < 5; k++) {
				const theta = (k * Math.PI) / 5,
					theta2 = theta + Math.PI / 5;
				const p = (angle: number, r: number, height: number) =>
					[
						x + 0.054 * Math.cos(angle),
						height + 0.061 * Math.sin(angle),
						z - r,
					] as const;
				quad(
					b.out,
					side.f,
					[
						p(theta, -0.045, y),
						p(theta, run, h),
						p(theta2, run, h),
						p(theta2, -0.045, y),
					],
					tiles,
				);
			}
			const f = side.here([x, y, z + 0.048]).f;
			turned(
				b.out,
				{ ...f, y: f.z, z: [0, -1, 0] },
				[0, 0, 0],
				[
					[0.062, -0.052],
					[0.063, 0],
					[0.049, 0.009],
					[0.041, 0.002],
					[0.001, 0.008],
				],
				tiles,
				12,
			);
		}
		side.bar([a, y, z], [a - depth, top, z - depth], 0.14, 0.15, tiles);
	}
}
