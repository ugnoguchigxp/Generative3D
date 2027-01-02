/** Metres, +Y up. The four sets have independent local origins. */
export const sites = {
	calcutta: "カルカッタ",
	laboratory: "実験室",
	gwalior: "グワーリヤル",
	kerala: "ケーララ",
};
export type Site = keyof typeof sites;
export type Point = readonly [number, number];
export const posts = [-18, -6, 6, 18];
export const colonnade = [-4.65, -1.55, 1.55, 4.65];
export const pillars: Point[] = [];
for (const i of [-2.7, -0.9, 0.9, 2.7]) {
	for (const j of [-2.7, 2.7]) {
		pillars.push([i, j]);
		if (Math.abs(i) < 2) pillars.push([j, i]);
	}
}
export const stairs = { front: -7, run: 0.34, rise: 0.15, count: 7, half: 3.4 };
export const podium = stairs.rise * stairs.count;
export const courtLamp: Point = [-1.85, -1.9];
export const shrinePosts: Point[] = [
	[-1.42, -0.2],
	[1.42, -0.2],
	[-1.42, -2.22],
	[1.42, -2.22],
];
// The second inscription is on the left on entering (Epigraphia Indica I, p.154).
export const inscription = {
	x: -1.865,
	y: 1.46,
	z: -3.45,
	width: 1.397,
	height: 1.53,
};
export const lane = { x: 24, z: 21 };
export const circuit: Point[] = [
	[-21, 1.8],
	[19, 1.8],
	[22, 2],
	[24, 4],
	[24, 17],
	[23.6, 19.7],
	[21.5, 21],
	[-21.5, 21],
	[-23.6, 19.7],
	[-24, 17],
	[-24, 5],
	[-23, 3],
	[-21, 1.8],
];
export const lengthOfWalk = circuit
	.slice(1)
	.reduce(
		(n, [x, z], i) => n + Math.hypot(x - circuit[i]![0], z - circuit[i]![1]),
		0,
	);
export function along(metres: number): Point {
	let d = ((metres % lengthOfWalk) + lengthOfWalk) % lengthOfWalk;
	for (let i = 1; i < circuit.length; i++) {
		const [x, z] = circuit[i - 1]!,
			[ex, ez] = circuit[i]!,
			s = Math.hypot(ex - x, ez - z);
		if (d <= s) return [x + ((ex - x) * d) / s, z + ((ez - z) * d) / s];
		d -= s;
	}
	return circuit[0]!;
}
export function indiaFloor(
	site: Site,
	x: number,
	z: number,
): number | undefined {
	const a = Math.abs(x),
		b = Math.abs(z);
	if (!Number.isFinite(a + b)) return;
	const near = ([cx, cz]: Point, r: number) => Math.hypot(x - cx, z - cz) < r;
	switch (site) {
		case "calcutta": {
			if (a > 34.8 || z < -12.7 || z > 23.15) return;
			// Clearance at the shop counters, open shutters, wall seats and flower pots.
			if (a > 10.42 && z < -4.17) return;
			if (z < -4.92) {
				if (a < 1.31 && z > -7) return 0;
				if (a < stairs.half - 0.28 && z <= stairs.front) {
					if (z < -11.55 && a > 1.06) return;
					if (colonnade.some((cx) => near([cx, -10], 0.68))) return;
					return (
						Math.min(
							stairs.count,
							1 + Math.floor((stairs.front - z) / stairs.run),
						) * stairs.rise
					);
				}
				return;
			}
			if (
				z > 4.5 &&
				!(
					(Math.abs(a - lane.x) < 1.9 && z < 22.8) ||
					(a < 26.15 && Math.abs(z - lane.z) < 1.81)
				)
			)
				return;
			if (posts.some((px) => near([px, -4.1], 0.46) || near([px, 4.1], 0.46)))
				return;
			return 0;
		}
		case "laboratory":
			if (
				a > 2.66 ||
				b > 2.16 ||
				(a < 1.52 && b < 0.88) ||
				(x > 2.16 && b > 1.2)
			)
				return;
			return 0;
		case "gwalior":
			if (x < -14 || x > 7 || z > 5.3 || z < -4.52) return;
			if (
				(z < 1.03 && a > 2) ||
				(z < 0.31 && a > 1.14 && z > -2.45) ||
				(z < -2.45 && a > 1.57)
			)
				return;
			if (shrinePosts.some((p) => near(p, 0.56))) return;
			return z <= 0 ? 0.3 : z <= 0.42 ? 0.15 : 0;
		case "kerala":
			if (
				a > 4.04 ||
				b > 4.04 ||
				pillars.some((p) => near(p, 0.43)) ||
				near(courtLamp, 0.53) ||
				(Math.min(Math.abs(a - 1.37), Math.abs(b - 1.37)) < 0.44 &&
					Math.max(a, b) > 3.34) ||
				Math.hypot(x, z) < 0.8
			)
				return;
			return Math.max(a, b) > 2.5 ? 0.12 : 0;
	}
}
/** Slide along walls and risers in small steps, even after a long frame. */
export function advance(
	site: Site,
	[x, z]: Point,
	dx: number,
	dz: number,
): Point {
	const n = Math.ceil(Math.hypot(dx, dz) / 0.065);
	if (!Number.isFinite(n)) throw new RangeError("walk distance");
	let h = indiaFloor(site, x, z);
	if (h === undefined) throw new RangeError("outside walking surface");
	const tryStep = (u: number, v: number) => {
		const y = indiaFloor(site, u, v);
		if (y !== undefined && Math.abs(y - h!) < 0.17) {
			x = u;
			z = v;
			h = y;
		}
	};
	for (let i = 0; i < n; i++) {
		tryStep(x + dx / n, z);
		tryStep(x, z + dz / n);
	}
	return [x, z];
}
