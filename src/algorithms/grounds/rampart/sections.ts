/** Planar operations shared by fixed city plans, wards and free-standing walls. */
import { areaOf, sidesOf, type P, type Side } from "../../castle/ground";

export type Interval = { from: number; to: number };
export function betweenOpenings(
	from: number,
	end: number,
	holes: readonly Interval[],
) {
	const runs: Interval[] = [];
	for (const h of holes.toSorted((a, b) => a.from - b.from)) {
		if (h.from >= end) break;
		if (h.from > from) runs.push({ from, to: h.from });
		from = Math.max(from, h.to);
	}
	if (from < end) runs.push({ from, to: end });
	return runs;
}
export const opening = (at: number, width: number) => ({
	from: at - width / 2,
	to: at + width / 2,
});

export function rectangle([x, z]: P, w: number, d: number): P[] {
	return [
		[x - w / 2, z + d / 2],
		[x + w / 2, z + d / 2],
		[x + w / 2, z - d / 2],
		[x - w / 2, z - d / 2],
	];
}
export function wallSides(points: readonly P[], closed: boolean, left = false) {
	const sides = sidesOf(points);
	if (!closed) sides.pop();
	if (closed ? areaOf(points) < 0 : !left)
		for (const s of sides) s.out = [-s.out[0], -s.out[1]];
	return sides;
}

/** Offset a whole course. The last section of one face is the first of the next. */
export function mitres(sides: readonly Side[], closed: boolean): P[] {
	const joints = sides.map(({ out: [nx, nz] }, i): P => {
		if (!i && !closed) return [nx, nz];
		const [u, v] = sides.at(i - 1)!.out;
		const k = 1 + nx * u + nz * v;
		if (k < 1e-8) throw new RangeError("wall doubles back");
		return [(nx + u) / k, (nz + v) / k];
	});
	if (!closed) joints.push(sides.at(-1)!.out);
	return joints;
}
export const batter = (down: number, depth: number, flare: number) =>
	down * (0.18 + flare * (down / depth) ** 1.6);
export function frontage(
	{ a, b, out }: Pick<Side, "a" | "b" | "out">,
	y: number,
) {
	return {
		x: (a[0] + b[0]) / 2,
		y,
		z: (a[1] + b[1]) / 2,
		turn: Math.atan2(out[0], out[1]),
	};
}

/** Existing walled towns. All distances on a face are measured along local +X,
 * from its middle, as viewed from outside. Butt joints stop short on both flanks. */
export function cityWalls(
	w: number,
	d: number,
	gates: readonly { at: P; width: number }[],
	inset = 0,
) {
	const corners = rectangle([0, 0], w, d);
	const faces = wallSides(corners, true).map((side, i) => {
		const { x, z, turn } = frontage(side, 0);
		const half = side.long / 2 - (i % 2 ? inset : 0);
		const holes = gates
			.filter(
				({ at: [a, b] }) => (a - x) * side.out[0] + (b - z) * side.out[1] === 0,
			)
			.map(({ at: [a, b], width }) =>
				opening((a - x) * side.on[0] + (b - z) * side.on[1], width),
			);
		return {
			x,
			z,
			turn: turn === -Math.PI ? Math.PI : turn,
			runs: betweenOpenings(-half, half, holes),
		};
	});
	const [south, east, north, west] = faces;
	return {
		south: south!,
		east: east!,
		north: north!,
		west: west!,
		gates,
		corners: [corners[3]!, corners[0]!, corners[2]!, corners[1]!],
	};
}
