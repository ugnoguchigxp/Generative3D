import { heightAt } from "../../algorithms/field";
import { randomOf } from "../../algorithms/random";
import { noise2 } from "../../algorithms/value-noise";
import { approach, type Group, type Palm } from "../../algorithms/archipelago";

// Irregular, overlapping crowns under the palms and on the slopes. Part 2 uses the crown transform.
export function canopy() {
	const corners: number[] = [],
		triangles: number[] = [],
		r = randomOf(40);
	const sides = 8;
	for (let b = 0; b < 5; b++) {
		const a = b * 2.4,
			off = b === 0 ? 0 : 0.62,
			scale = b === 0 ? 0.83 : 0.51 + r() * 0.22;
		const cx = Math.cos(a) * off,
			cz = Math.sin(a) * off,
			cy = b === 0 ? 0.25 : r() * 0.4 - 0.27;
		const fresh = 0.19 + 0.77 * r();
		const k = corners.length / 8;
		for (let i = 0; i <= 4; i++)
			for (let j = 0; j < sides; j++) {
				const phi = Math.PI * (i / 4 - 0.5),
					theta = (Math.PI * 2 * (j + 0.4 * (i % 2))) / sides;
				const x = Math.cos(theta) * Math.cos(phi),
					y = Math.sin(phi),
					z = Math.sin(theta) * Math.cos(phi);
				const s = scale * (i === 0 || i === 4 ? 1 : 0.78 + 0.5 * r());
				corners.push(
					cx + s * x,
					cy + s * y * 0.91,
					cz + s * z,
					2,
					x + 0.33 * cx,
					y + 0.15,
					z + 0.33 * cz,
					fresh,
				);
				if (i === 4) continue;
				const p = k + i * sides + j,
					q = k + i * sides + ((j + 1) % sides);
				triangles.push(p, p + sides, q, q, p + sides, q + sides);
			}
	}
	return {
		corners: new Float32Array(corners),
		triangles: new Uint16Array(triangles),
	};
}
export function thickets(group: Group, seed: number) {
	const { bed, stages } = group,
		plants: Palm[] = [],
		random = randomOf(seed, 134);
	for (let i = -300; i < 300; i++)
		for (let j = -300; j < 300; j++) {
			const x = (i + random()) * 5.5,
				z = (j + random()) * 5.5;
			const y = heightAt(bed, x, z);
			if (y < 1.96) continue;
			const place = noise2(x / 42, z / 42, seed + 40),
				grove = noise2(x / 112, z / 112, seed + 14);
			if (
				y < 5 &&
				(place + 0.4 * grove + 0.2 * random() < 0.72 || y < 3.2 - place)
			)
				continue;
			if (approach(stages, x, z, true)) continue;
			if (
				stages.some(
					(s) =>
						Math.abs(x - s.x) < s.width / 2 + 17 &&
						Math.abs(z - s.z) < s.depth / 2 + 12,
				)
			)
				continue;
			const slope =
				Math.hypot(
					heightAt(bed, x + 2, z) - heightAt(bed, x - 2, z),
					heightAt(bed, x, z + 2) - heightAt(bed, x, z - 2),
				) / 4;
			if (slope > 0.63 + 0.28 * place || y > 58 + grove * 65) continue;
			const crown = y < 5 ? 0.83 + random() * 1.74 : 1.93 + random() * 2.92;
			plants.push({
				x,
				y,
				z,
				size: 0.3 * crown,
				yaw: random() * 6.28,
				lean: 0,
				crown,
			});
		}
	return plants;
}
