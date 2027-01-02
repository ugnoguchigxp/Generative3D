/**
 * The skin of a solid that is told by a field: more than 0 inside it, less outside, and changing by about 1 to a metre near its
 * face. A cave is such a solid with a hollow in it, a beast of stone one of many round pieces. (Surface nets, after S. Gibson.)
 */
import type { Mesh } from "./mesh";
import type { V } from "./vector";

export type Field = (x: number, y: number, z: number) => number;
export type Box = { from: V; to: V; each: number };

/** The face all round what of the solid lies in the box; it is left open where the box ends. `extra.open`: how much room there is before it, 0 to 1, `room` metres off. */
export function skinOf(
	field: Field,
	{ from, to, each }: Box,
	room = each * 3,
): Mesh {
	const [nx, ny, nz] = [0, 1, 2].map(
		(k) => Math.ceil((to[k]! - from[k]!) / each) + 1,
	) as [number, number, number];
	if (nx * ny * nz > 6e6)
		throw new RangeError(`a field of ${nx * ny * nz} places is too large`);
	const at = new Float32Array(nx * ny * nz);
	for (let k = 0, n = 0; k < nz; k++)
		for (let j = 0; j < ny; j++)
			for (let i = 0; i < nx; i++, n++)
				at[n] = field(
					from[0] + i * each,
					from[1] + j * each,
					from[2] + k * each,
				);
	const step = [1, nx, nx * ny] as const;
	const corners = Array.from(
		{ length: 8 },
		(_, c) => (c & 1) * step[0] + ((c >> 1) & 1) * step[1] + (c >> 2) * step[2],
	);
	const place: number[] = [];
	const own = new Int32Array(at.length).fill(-1);
	for (let k = 0; k < nz - 1; k++)
		for (let j = 0; j < ny - 1; j++)
			for (let i = 0; i < nx - 1; i++) {
				const n = i + j * step[1] + k * step[2];
				let inside = 0;
				for (const c of corners) if (at[n + c]! > 0) inside++;
				if (!inside || inside === 8) continue;
				// The middle of where the face crosses the edges of this cell.
				let [x, y, z, many] = [0, 0, 0, 0];
				for (let a = 0; a < 8; a++)
					for (let axis = 0; axis < 3; axis++) {
						if (a & (1 << axis)) continue;
						const [va, vb] = [
							at[n + corners[a]!]!,
							at[n + corners[a | (1 << axis)]!]!,
						];
						if (va > 0 === vb > 0) continue;
						const t = va / (va - vb);
						x += (a & 1) + (axis === 0 ? t : 0);
						y += ((a >> 1) & 1) + (axis === 1 ? t : 0);
						z += (a >> 2) + (axis === 2 ? t : 0);
						many++;
					}
				own[n] = place.length / 3;
				place.push(
					from[0] + (i + x / many) * each,
					from[1] + (j + y / many) * each,
					from[2] + (k + z / many) * each,
				);
			}
	const position = Float32Array.from(place);
	const normal = new Float32Array(position.length);
	const open = new Float32Array(position.length / 3);
	const e = each * 0.5;
	for (let i = 0; i < position.length; i += 3) {
		const [x, y, z] = [position[i]!, position[i + 1]!, position[i + 2]!];
		const d = [
			field(x - e, y, z) - field(x + e, y, z),
			field(x, y - e, z) - field(x, y + e, z),
			field(x, y, z - e) - field(x, y, z + e),
		] as const;
		const long = Math.hypot(...d) || 1;
		for (const k of [0, 1, 2] as const) normal[i + k] = d[k] / long;
		const far = -field(
			x + (d[0] / long) * room,
			y + (d[1] / long) * room,
			z + (d[2] / long) * room,
		);
		open[i / 3] = Math.min(1, Math.max(0, far / room));
	}
	const index: number[] = [];
	for (let k = 1; k < nz - 1; k++)
		for (let j = 1; j < ny - 1; j++)
			for (let i = 1; i < nx - 1; i++) {
				const n = i + j * step[1] + k * step[2];
				const in_ = at[n]! > 0;
				for (let axis = 0; axis < 3; axis++) {
					if (at[n + step[axis]!]! > 0 === in_) continue;
					const [u, v] = [step[(axis + 1) % 3]!, step[(axis + 2) % 3]!];
					const four = [own[n - u - v]!, own[n - v]!, own[n]!, own[n - u]!];
					if (four.some((it) => it < 0)) continue;
					const [a, b, c, d] = (in_ ? four : four.reverse()) as [
						number,
						number,
						number,
						number,
					];
					index.push(a, b, c, a, c, d);
				}
			}
	return {
		position,
		normal,
		index: Uint32Array.from(index),
		extra: { open: { size: 1, data: open } },
	};
}

/** Two solids in one, with so many metres of a hollow between them filled. */
export function merged(a: number, b: number, soft: number) {
	const h = Math.max(soft - Math.abs(a - b), 0) / soft;
	return Math.max(a, b) + h * h * soft * 0.25;
}
