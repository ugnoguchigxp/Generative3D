import { pond, stoneWalk } from "./garden";
import { plant } from "./planting";
import {
	cedar,
	iron,
	lattice,
	lime,
	roof,
	shadow,
	soot,
	stone,
	tiles,
	wood,
	type Builder,
} from "../edo/build";
import { fence } from "../edo/castle-grounds";
import { pine } from "../edo/garden";
import { storehouse } from "../edo/palace";
import { randomOf } from "../random";
import { tiledSkirt } from "./roofs";
import type { Site } from "./plan";

/** The axis of the six-bay gate is the axis of the guest step. */
export function estate(b: Builder, site: Site) {
	const { p, ornaments, bushes, blocks } = site;
	const { u, guest: c, l, r, seed } = p;
	const z = 14.81,
		w = 3 * u,
		top = 4.26;
	const end = -p.d - p.walk;
	const depth = z - end + 10;
	const g = b.here([c, 0, z]);
	g.box(-w, w, 2.55, top, -u, u, lime);
	for (const s of [-1, 1]) {
		const wing = g.here([s * 2 * u, 0, 0]);
		wing.box(-u, u, 0.35, 2.61, -u, u, lime);
		wing.box(-u - 0.03, u + 0.03, 0, 0.37, -u - 0.045, u + 0.045, stone);
		const x = c + s * 2 * u;
		blocks.push([x - u - 0.16, x + u + 0.16, z - u - 0.13, z + u + 0.13]);
		const jamb = g.here([s * u, 0, u - 0.19], Math.PI / 2);
		for (let i = 0; i < 12; i++)
			jamb.box(
				(i * u) / 12,
				((i + 1) * u) / 12 - 0.005,
				0.043,
				2.52,
				-0.063,
				0.063,
				wood,
			);
		for (const h of [0.26, 1.16, 2.17])
			jamb.box(0, u, h, h + 0.116, -0.081, 0.081, iron);
		for (const k of [-1, 1]) {
			const face = g.here([0, 0, k * u], k < 0 ? Math.PI : 0);
			if (s === 1) {
				for (const y of [2.54, 2.72, 4.09])
					face.box(-w - 0.09, w + 0.09, y, y + 0.14, -0.07, 0.107, soot);
				for (let i = -3; i <= 3; i++) {
					const x = i * u;
					face.box(
						x - 0.093,
						x + 0.093,
						i === 0 ? 2.71 : 0,
						top,
						-0.089,
						0.091,
						soot,
					);
					if (i !== 0)
						face.box(x - 0.116, x + 0.116, 0.04, 0.448, -0.12, 0.11, iron);
				}
			}
			const room = face.here([s * 2 * u, 0, 0]);
			room.box(-u, u, 0.37, 1.11, 0, 0.055, wood);
			for (let i = -u; i < u; i += 0.173)
				room.box(i, i + 0.017, 0.371, 1.13, 0.052, 0.085, cedar);
			for (const dx of [-u / 2, u / 2])
				lattice(
					room.here([dx, 0, 0]),
					u * 0.342,
					1.21,
					2.21,
					0.112,
					0.113,
					soot,
					shadow,
				);
			lattice(room, u * 0.48, 3.09, 3.74, 0.112, 0.124, wood, shadow);
			room.box(-u * 0.6, u * 0.6, 3.73, 3.814, 0.06, 0.34, tiles);
		}
		fence(b.here([c + s * (w + 9), 0, z]), 18, 2.11);
		blocks.push([
			s < 0 ? c - w - 18 : c + w,
			s < 0 ? c - w : c + w + 18,
			z - 0.23,
			z + 0.23,
		]);
		fence(b.here([s * 15.1, 0, z - depth / 2], (s * Math.PI) / 2), depth, 2.07);
	}
	tiledSkirt(g, w - 0.79, u - 0.79, top + 0.38);
	roof(
		g.here([0, 0, u - 0.79]),
		2 * w - 1.58,
		2 * u - 1.58,
		top + 0.396,
		0.71,
		0,
		tiles,
		lime,
	);
	stoneWalk(b, site, c, 0.808, 18.076, 0.82);
	const pick = randomOf(seed, 73);
	pond(b.here([c, 0, end - 4.87]), site, 3.64, 2.17, pick);
	ornaments.push({ name: "lantern-tall", at: [c + 2.15, 0, end - 2.03] });
	pine(b.here([l - 1, 0, end - 1.6]), seed, 4.41, 0.91);
	storehouse(b.here([p.door, 0, end - 6.22]), 5.65, 4.8);
	storehouse(b.here([r + 3.81, 0, -3.62], -Math.PI / 2), 7.35, 4.74);
	fence(b.here([0, 0, end - 10]), 30.2, 2.18);
	for (const [x, t] of [
		[l - 0.51, 4.08],
		[r - 0.45, 5.98],
		[r - 2.54, 11],
	] as const) {
		const own = b.here([x, 0, t]);
		pine(own, seed + Math.round(t), 5.21, 0.86);
		for (let i = 0; i < 8; i++)
			plant(
				bushes,
				own.here([pick() * 2 - 1, 0, pick() * 1.51 - 0.71]),
				pick() * 0.78 + 0.51,
				pick,
				i === 3,
			);
		blocks.push([x - 1.42, x + 1.42, t - 1.35, t + 1.35]);
	}
	ornaments.push({ name: "lantern-tall", at: [l + 0.47, 0, 2.17] });
	blocks.push([l + 0.18, l + 0.76, 1.84, 2.5]);
}
