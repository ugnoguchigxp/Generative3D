import { stone, soot, type Builder } from "../edo/build";
import { sheet, type P } from "../house/pieces";
import { steps } from "../landmark/kit";
import { plant } from "./planting";
import type { Site } from "./plan";

export function stoneWalk(
	b: Builder,
	site: Site,
	x: number,
	start: number,
	end: number,
	half: number,
) {
	site.path = { x, start, end, half };
	site.floors.push({ area: [x - half, x + half, start, end], height: 0.014 });
	b.box(x - half, x + half, -0.024, 0.001, start, end, soot);
}

/** A bridge across the waist, an island and a stone bank, as seen from the verandah. */
export function pond(
	b: Builder,
	site: Site,
	rx: number,
	rz: number,
	pick: () => number,
) {
	const ring: P[] = [];
	const count = Math.ceil(7 * (rx + rz));
	const x = -rx * 0.39;
	for (let i = 0; i < count; i++) {
		const a = (i * Math.PI * 2) / count;
		const r =
			0.858 +
			0.087 * Math.cos(5 * a) +
			0.056 * Math.sin(3 * a) +
			pick() * 0.035;
		const u = rx * Math.cos(a) * r,
			z = rz * Math.sin(a) * r;
		ring.push([u, -z]);
		const bridge = Math.abs(u - x) < 0.842;
		const shore = b.here([u, 0, z]);
		site.ornaments.push({
			name: bridge ? "stone-flat-b" : i % 3 ? "stone-low-c" : "stone-low-a",
			turn: -a + pick() * 0.36,
			at: shore.here([0, -0.096, 0]).f.at,
			scale: bridge ? 0.868 : 0.86 + pick() * 0.43,
		});
		if (!bridge && i % 3 === 0) {
			plant(
				site.bushes,
				b.here([u * 1.12, 0, z * 1.21]),
				0.605 + pick() * 0.749,
				pick,
				i % 5 === 0,
			);
		}
	}
	const f = b.f;
	sheet(b.out, { ...f, y: [0, 0, -1], z: f.y }, ring, [], 0.062, {
		stuff: "water",
		tint: [0.128, 0.246, 0.232],
	});
	const island = b.here([rx * 0.29, 0, rz * 0.136]);
	for (let j = 0; j < 9; j++) {
		const a = (j * Math.PI * 2) / 9;
		site.ornaments.push({
			name: j % 3 ? "stone-low-a" : "stone-flat-b",
			at: island.here([0.56 * Math.cos(a), -0.09, 0.422 * Math.sin(a)]).f.at,
			turn: -a,
		});
	}
	site.ornaments.push({
		name: "stone-tall-b",
		at: island.here([0.21, -0.055, 0.087]).f.at,
		turn: 1.31,
	});
	plant(site.bushes, island.here([-0.188, 0.065, -0.067]), 0.86, pick);
	site.ornaments.push({
		name: "lantern-planted",
		at: b.here([rx * 0.76, 0, -rz * 0.823]).f.at,
		scale: 1.206,
	});
	for (const s of [-1, 1]) {
		steps(
			b.out,
			b.here([x, 0, s * rz * 1.064], s === 1 ? 0 : Math.PI).f,
			[-0.716, 0.716],
			0.441,
			{ rise: 0.147, tread: 0.326 },
			stone,
		);
	}
	for (let j = -1; j <= 1; j++) {
		const z = j * rz * 0.709;
		b.box(x - 0.72, x + 0.72, 0.254, 0.441, z - rz * 0.3535, z + rz * 0.3535, {
			...stone,
			seed: 234,
		});
		for (const t of [-0.51, 0.51])
			b.box(x + t - 0.111, x + t + 0.111, 0, 0.26, z - 0.22, z + 0.22, stone);
	}
}
