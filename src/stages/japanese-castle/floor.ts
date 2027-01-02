import type { castleSite } from "./plan";

type Landing = {
	x0: number;
	x1: number;
	z0: number;
	z1: number;
	y: number;
	contains: (x: number, z: number) => boolean;
};

/** Store just the horizontal faces under the acting area. A flight is a set of individual treads,
 * including the timber nosings on the Gifu trail. Exclude overhanging floors by the road grade. */
export function castleFloor(
	site: ReturnType<typeof castleSite>,
	shapes: readonly { position: ArrayLike<number>; index: ArrayLike<number> }[],
) {
	const { put, flight, end } = site;
	const co = Math.cos(put.turn),
		si = Math.sin(put.turn);
	const grade = (z: number) =>
		flight
			? flight.rise * Math.min(1, Math.max(0, (-z - flight.foot) / flight.run))
			: 0;
	const strips = new Map<number, Landing[]>();
	for (const { index, position: p } of shapes) {
		for (let k = 0; k < index.length; k += 3) {
			const a = index[k]! * 3,
				b = index[k + 1]! * 3,
				c = index[k + 2]! * 3;
			const y = p[a + 1]! + put.y;
			if (
				y < -0.1 ||
				y > (flight?.rise ?? 0) + 0.22 ||
				p[a + 1] !== p[b + 1] ||
				p[a + 1] !== p[c + 1]
			)
				continue;
			const ax = put.x + co * p[a]! + si * p[a + 2]!,
				bx = put.x + co * p[b]! + si * p[b + 2]!,
				cx = put.x + co * p[c]! + si * p[c + 2]!;
			const x0 = Math.min(ax, bx, cx),
				x1 = Math.max(ax, bx, cx);
			if (x0 > 4 || x1 < -4) continue;
			const az = put.z - si * p[a]! + co * p[a + 2]!,
				bz = put.z - si * p[b]! + co * p[b + 2]!,
				cz = put.z - si * p[c]! + co * p[c + 2]!;
			const z0 = Math.min(az, bz, cz),
				z1 = Math.max(az, bz, cz);
			if (z0 > 7 || z1 < end - 3 || y > grade(z0) + 0.22 || y < grade(z1) - 0.1)
				continue;
			const u = bx - ax,
				v = bz - az,
				w = cx - ax,
				t = cz - az;
			const area = u * t - v * w;
			if (area >= -1e-10) continue;
			const face = {
				x0,
				x1,
				z0,
				z1,
				y,
				contains(x: number, z: number) {
					const i = ((x - ax) * t - (z - az) * w) / area,
						j = ((z - az) * u - (x - ax) * v) / area;
					return i >= -1e-6 && j >= -1e-6 && i + j <= 1.000001;
				},
			};
			for (
				let row = Math.floor(Math.max(end - 3, z0));
				row <= Math.min(7, z1);
				row++
			) {
				if (!strips.has(row)) strips.set(row, []);
				strips.get(row)!.push(face);
			}
		}
	}
	return (x: number, z: number) => {
		const g = grade(z);
		let top = -Infinity;
		for (const f of strips.get(Math.floor(z)) ?? []) {
			if (
				f.y <= top ||
				f.y > g + 0.215 ||
				f.y < g - 0.1 ||
				x < f.x0 - 1e-6 ||
				x > f.x1 + 1e-6 ||
				z < f.z0 - 1e-6 ||
				z > f.z1 + 1e-6
			)
				continue;
			if (f.contains(x, z)) top = f.y;
		}
		// A 3 mm joint between planks is narrower than a foot.
		if (top === -Infinity) return site.bridge ? 0.025 : g;
		return top;
	};
}
