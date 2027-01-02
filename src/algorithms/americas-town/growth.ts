import { board, built, quad, turned, type Rgb } from "../house/pieces";
import { randomOf } from "../random";
import { origin, tint } from "./craft";
import { clearing, bank, pier, faceOf, type Town } from "./index";
import type { V } from "../vector";

export type Plant = {
	x: number;
	y: number;
	z: number;
	turn: number;
	size: number;
};
export function planting(t: Town) {
	const corn: Plant[] = [],
		tufts: Plant[] = [],
		agaves: Plant[] = [];
	const y = t.values.site === "mexica" ? 0.39 : 0;
	for (const [i, { x, z, w, d }] of t.fields.entries()) {
		const r = randomOf(182, t.seed, i),
			high = 0.98 + r() * 0.69;
		for (let j = 0; j < Math.floor(w / 0.74); j++)
			for (let k = 0.57; k < d - 0.4; k += 0.62 + r() * 0.18)
				corn.push({
					x: x - w / 2 + 0.45 + j * 0.74 + r() * 0.12,
					y,
					z: z - d / 2 + k,
					turn: r() * 6.28,
					size: high * (0.69 + r() * 0.38),
				});
	}
	const r = randomOf(48, t.seed);
	if (t.values.site === "ceren")
		for (const side of [-1, 1]) {
			for (let i = 0; i < 700; i++) {
				const z = r() * 60;
				if (t.courts.some((c) => Math.abs(c.z - z) < 0.97 && side * c.x > 0))
					continue;
				tufts.push({
					x: side * (t.values.pathWidth / 2 + 0.32 + r() * 2.15),
					y: 0,
					z,
					turn: r() * 6.28,
					size: 0.085 + r() ** 2 * 0.49,
				});
			}
			for (let i = 0; i < 18; i++) {
				const z = i * 3.38;
				if (t.courts.some((c) => Math.abs(z - c.z) < 1.25)) continue;
				agaves.push({
					x: side * (2.7 + r() * 0.82),
					z,
					y: 0,
					turn: r() * 6.28,
					size: 0.55 + r() * 0.57,
				});
			}
		}
	if (t.values.site === "ollantaytambo") {
		for (let j = 0; j < 135; j++) {
			const edge = t.values.lane / 2,
				z = 8.15 + 43.57 * r(),
				side = r() < 0.5 ? 1 : -1;
			if (t.courts.some((c) => Math.abs(c.entry[1] - z) < 1.1)) continue;
			tufts.push({
				x: side < 0 ? -edge + 0.08 : edge - 0.37,
				y: (30 - z) * t.values.grade + 0.013,
				z,
				turn: r() * 6.28,
				size: 0.055 + r() ** 3 * 0.265,
			});
		}
		for (let i = 0; i < 115; i++) {
			const j = i % 6;
			agaves.push({
				x: (i % 2 ? 1 : -1) * (3 + r() * 26),
				z: 5 - j * 6 - r() * 3.2,
				y: 23 * t.values.grade + 1.2 * (j + 1) + 0.04,
				turn: r() * 6.28,
				size: 0.4 + r(),
			});
		}
	}
	if (t.values.site === "mexica") {
		for (let i = 0; i < 200; i++) {
			const x = (r() - 0.5) * 60;
			if (Math.abs(x) < 3.7 || Math.abs(x + 12) < 3.1) continue;
			tufts.push({
				x,
				y: 0.8,
				z: 20.75 + r() * 0.23,
				turn: r() * 6.28,
				size: 0.06 + r() ** 4 * 0.27,
			});
		}
		for (const bed of t.fields)
			for (let j = 0; j < 34; j++) {
				tufts.push({
					x: bed.x + bed.w * (r() - 0.5),
					y: 0.39,
					z: bed.z - bed.d / 2 + 0.21 + r() * 0.19,
					turn: r() * 6.28,
					size: 0.18 + r() * 0.39,
				});
			}
	}
	// Loose stone, torn stalks and clumps of weeds collect at the foot of the walls.
	const gravel: Plant[] = [],
		litter: Plant[] = [];
	const roll = randomOf(t.seed, 654);
	function scatter(x: number, y: number, z: number, height: number) {
		const p = roll();
		const plants = p < 0.32 ? tufts : p < 0.76 ? gravel : litter;
		plants.push({
			x,
			y,
			z,
			turn: roll() * 6.283,
			size: (plants === tufts ? height : 0.083) * (0.42 + roll() ** 2 * 1.39),
		});
	}
	for (const c of t.courts) {
		const y = c.y + (t.values.site === "ceren" ? 0.004 : 0);
		if (t.values.site === "ceren") {
			const patch = clearing(c);
			for (let j = 0; j < 310; j++) {
				const s = j % 2 ? 1 : -1;
				const x =
					patch.x +
					(j % 4 < 2
						? (roll() - 0.5) * patch.w
						: s * (patch.w / 2 - roll() * 0.726));
				const z =
					patch.z +
					(j % 4 < 2
						? s * (patch.d / 2 - roll() * 0.683)
						: (roll() - 0.5) * patch.d);
				if (
					Math.abs(z - c.z) < 1.07 ||
					c.wings.some(
						(w) =>
							Math.abs(x - w.x) < w.w / 2 + 0.1 &&
							Math.abs(z - w.z) < w.d / 2 + 0.1,
					)
				)
					continue;
				scatter(x, y, z, 0.31);
			}
		}
		for (const wing of c.wings) {
			if (wing.roof === "round") continue;
			const { width: w, doors, at } = faceOf(wing);
			for (let j = 0; j < w * 12; j++) {
				const a = (roll() - 0.5) * w;
				if (doors.some((x) => Math.abs(x - a) < 0.74)) continue;
				const k = roll() ** 2;
				const dist = 0.127 + 0.52 * k;
				if (
					wing.fittings.some(
						(f) =>
							Math.abs(f.x - a) < f.width / 2 + 0.05 && dist < f.depth + 0.04,
					)
				)
					continue;
				const [x, z] = at(a, dist);
				scatter(x, y, z, 0.046 + 0.179 * (1 - k));
			}
		}
	}
	if (t.values.site === "ceren") {
		for (const side of [-1, 1])
			for (let j = 0; j < 550; j++) {
				const z = roll() * 60;
				if (t.courts.some((c) => side * c.x > 0 && Math.abs(c.z - z) < 0.86))
					continue;
				const a = t.values.pathWidth / 2;
				scatter(side * (a + 0.08 + roll() * 0.3), 0, z, 0.217);
				scatter(side * (a + 0.426 + roll() * 0.088), 0.069, z, 0.18);
				if (j % 4 === 0)
					gravel.push({
						x: side * (a - 0.06 - roll() * 0.105),
						y: 0.229,
						z,
						turn: roll() * 6.28,
						size: 0.033 + roll() * 0.052,
					});
			}
	}
	if (t.values.site === "ollantaytambo") {
		for (const side of [-1, 1])
			for (let j = 0; j < 260; j++) {
				const z = 8.11 + 43.72 * roll();
				if (t.courts.some((c) => Math.abs(c.entry[1] - z) < 0.97)) continue;
				const edge = t.values.lane / 2;
				const x =
					side === 1
						? edge - 0.37 - roll() * 0.167
						: -edge + 0.103 + roll() * 0.156;
				scatter(x, (30 - z) * t.values.grade + 0.02, z, 0.211);
			}
	}
	if (t.values.site === "mexica") {
		for (const sign of [-1, 1])
			for (let j = 0; j < 145; j++) {
				const along = roll() * 23;
				const x = pier + sign * (2.65 + along);
				if (Math.abs(x) < 2.58) continue;
				scatter(x, bank, 20.55 - roll() ** 3 * 0.815, 0.162);
			}
		for (const s of [-1, 1])
			for (let j = 0; j < 39; j++) {
				const z = 18.6 + roll() * 2.32;
				scatter(pier + s * (2.202 + roll() * 0.127), bank + 0.026, z, 0.22);
			}
	}
	return { corn, agaves, tufts, gravel, litter };
}
/** Blades rise from successive nodes and bend down towards the tip. */
export function foliage(name: string) {
	const corn = name === "corn",
		agave = name === "agaves",
		out = built();
	const r = randomOf(corn ? 61 : agave ? 12 : 3);
	if (name === "gravel" || name === "litter") {
		for (let j = 0; j < 5; j++) {
			const x = (r() - 0.5) * 2,
				z = (r() - 0.5) * 1.87;
			if (name === "gravel") {
				const h = 0.095 + r() * 0.27;
				turned(
					out,
					origin,
					[x, -0.04, z],
					[
						[h * 1.06, 0],
						[h * 1.22, h * 0.52],
						[h * 0.831, h * 0.85],
						[0, h],
					],
					tint("earth", [0.558, 0.494, 0.407], 0.687 + r() * 0.539),
					5,
				);
			} else {
				const d = 0.47 + r() * 0.78;
				quad(
					out,
					origin,
					[
						[x, 0.05, z],
						[x + 0.055, 0.12, z + d],
						[x + 0.12, 0.126, z + d],
						[x + 0.11, 0.045, z],
					],
					tint("straw", [0.731, 0.534, 0.303], 0.68 + 0.44 * r()),
				);
			}
		}
		return out;
	}
	if (corn)
		board(
			out,
			origin,
			[-0.014, 0, -0.014],
			[0.014, 1, 0.014],
			tint("timber", [0.479, 0.492, 0.21]),
		);
	const n = corn ? 8 : agave ? 19 : 11;
	for (let j = 0; j < n; j++) {
		const a = j * 2.401,
			base = corn ? 0.24 + j * 0.087 : 0,
			wide = corn ? 0.044 : agave ? 0.07 : 0.024;
		const rgb: Rgb = corn
			? [0.389, 0.492, 0.199]
			: agave
				? [0.314, 0.478, 0.358]
				: [0.49, 0.529, 0.238];
		const color = tint("leaves", rgb, 0.81 + r() * 0.39);
		const reach = corn
			? 0.42 - j * 0.02
			: agave
				? 0.76 - j * 0.034
				: 0.1 + r() * 0.52;
		const up = corn ? 0.31 : agave ? 0.28 + j * 0.033 : 0.46 + r() * 0.55;
		const p = (f: number, k: number): V => {
			const radius = reach * f,
				across = k * wide * (1 - f ** 2 * 0.98);
			return [
				radius * Math.cos(a) - across * Math.sin(a),
				base + up * f * (corn ? 2.9 - 2.52 * f : 1.3 - 0.3 * f),
				radius * Math.sin(a) + across * Math.cos(a),
			];
		};
		for (let i = 0; i < 3; i++)
			quad(
				out,
				origin,
				[p(i / 3, -1), p(i / 3, 1), p((i + 1) / 3, 1), p((i + 1) / 3, -1)],
				color,
			);
	}
	return out;
}
