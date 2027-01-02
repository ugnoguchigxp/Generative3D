import { quad, turned, toned, type Of } from "../house/pieces";
import { randomOf } from "../random";
import { add, type V } from "../vector";
import { soot, type Builder } from "./build";

const green: Of = { stuff: "leaves", tint: [0.298, 0.394, 0.221] };
const stalk: Of = { stuff: "timber", tint: [0.507, 0.502, 0.248] };

/** Slender canes in a space of radius 0.49 m. The leaves hang off the nodes. */
export function bamboo(b: Builder, seed: number, height: number) {
	const pick = randomOf(seed, 23);
	for (let i = 0; i < 5; i++) {
		const stem = b.here([0, 0, 0], i * 2.4);
		const h = height * (0.71 + pick() * 0.29);
		const foot: V = [0.048, 0, 0.032];
		const tip: V = [0.152, h, 0];
		stem.bar(foot, tip, 0.021, 0.021, stalk);
		for (let j = 1; j <= 8; j++) {
			const t = j / 8,
				x = 0.048 + 0.104 * t,
				y = h * t,
				z = 0.032 * (1 - t);
			stem.box(x - 0.014, x + 0.014, y - 0.017, y, z - 0.014, z + 0.014, soot);
			if (j < 4) continue;
			const arm = stem.here([x, y, z], pick() * 6.28);
			arm.bar([0, 0, 0], [0.137, 0.088, 0], 0.009, 0.009, stalk);
			for (let k = -2; k <= 2; k++) {
				const leaf = arm.here([0.131, 0.084, 0], k * 0.667);
				const end = 0.13 + 0.067 * pick(),
					a = 0.051 - pick() * 0.136;
				const of = { ...green, tint: toned(green.tint, 0.73 + 0.65 * pick()) };
				quad(
					leaf.out,
					leaf.f,
					[
						[0, 0, 0],
						[0.086, 0.018, 0.025],
						[end, a - 0.038, 0],
						[0.077, 0.047, -0.018],
					],
					of,
				);
			}
		}
	}
}

/** A crooked pine, its branches carrying flattened sprays at different heights. */
export function pine(b: Builder, seed: number, height: number, spread = 1) {
	const pick = randomOf(seed, 18);
	const trunk: V[] = [
		[0, 0, 0],
		[-0.45, height * 0.37, 0.082],
		[0.528, height * 0.67, 0.266],
		[-0.105, height * 0.86, 0.207],
		[0.238, height, 0],
	];
	for (let i = 0; i < 4; i++)
		b.bar(trunk[i]!, trunk[i + 1]!, 0.37 - i * 0.079, 0.379 - i * 0.078, soot);
	for (let i = 0; i < 14; i++) {
		const t = i / 14,
			a = i * 2.399 + seed;
		const start = trunk[i < 6 ? 1 : i < 10 ? 2 : 3]!;
		const len = (0.21 + pick() * 0.104) * height * (1 - 0.77 * t) * spread;
		const tip: V = [
			Math.cos(a) * len,
			height * (0.61 + 0.392 * t),
			Math.sin(a) * len,
		];
		const hinge: V = [0.6 * tip[0], tip[1] - 0.46, 0.6 * tip[2]];
		b.bar(start, hinge, 0.12, 0.14, soot);
		b.bar(hinge, tip, 0.077, 0.086, soot);
		for (let k = 0; k < 7; k++) {
			const angle = 2.39 * k;
			const span = k === 0 ? 0 : (0.59 + pick() * 0.497) * spread;
			const p = add(tip, [
				Math.cos(angle) * span,
				0.27 * pick() - 0.23 * span,
				Math.sin(angle) * span,
			]);
			b.bar(hinge, p, 0.043, 0.05, soot);
			const of = { ...green, tint: toned(green.tint, 0.51 + 0.5 * pick()) };
			const r = (0.42 + 0.36 * pick()) * spread;
			turned(
				b.out,
				b.f,
				p,
				[
					[0.016, -0.1],
					[r, 0.036],
					[0.51 * r, 0.29],
					[0.016, 0.309],
				],
				of,
				7,
			);
			for (let n = 0; n < 17; n++) {
				const sprig = b.here(p, 2.4 * n);
				const end = r * (0.733 + 0.73 * pick()),
					h = 0.266 * pick();
				quad(
					sprig.out,
					sprig.f,
					[
						[0.24, 0, 0],
						[r, 0.01, -0.18],
						[end, h + 0.113, 0],
						[0.36, h, 0.189],
					],
					of,
				);
			}
		}
	}
}
