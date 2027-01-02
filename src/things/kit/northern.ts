/** Gold wire, inlay and collars. The caller supplies a surface in the local frame of the object. */
import { line, post, swept, type Solid } from "../../algorithms/solid";
import type { V } from "../../algorithms/vector";

/** Two strands trade places twice per turn of the pattern. The raised one crosses above the other. */
export function plait(
	out: Solid,
	place: (around: number, across: number, raised: number) => V,
	up: V,
	width: number,
	wire: number,
	waves: number,
) {
	const count = waves * 8;
	for (const sign of [-1, 1]) {
		const points = Array.from({ length: count + 1 }, (_, i) => {
			const a = (Math.PI * 2 * i) / count;
			return place(
				a,
				sign * width * Math.sin(waves * a),
				sign * wire * 0.52 * Math.cos(waves * a),
			);
		});
		swept(out, line(points), [wire, wire], {
			up,
			rows: count,
			sides: 6,
			even: 1,
		});
	}
}

/** A raised stave, with two angled branches and a lozenge. The strokes are decorative. */
export function stave(
	out: Solid,
	point: (u: number, v: number) => V,
	width: number,
) {
	const stroke = (x: number, z: number, u: number, v: number) =>
		post(out, point(x, z), point(u, v), [width, width], { sides: 5, bevel: 0 });
	stroke(-1, 0, 1, 0);
	for (const sign of [-1, 1]) {
		stroke(-0.85, 0, -0.49, sign);
		stroke(-0.35, 0, 0.14, sign);
		stroke(0.14, sign, 0.66, 0);
	}
}

/** Beaded edges to a ferrule along the shaft. */
export function ferrule(out: Solid, at: V, long: number, diameter: number) {
	const [x, y, z] = at;
	for (const sign of [-1, 1]) {
		const end = x + sign * (long / 2 - 0.002);
		post(out, [end - 0.002, y, z], [end + 0.002, y, z], [diameter, diameter], {
			sides: 10,
			bevel: 0.0007,
		});
	}
	plait(
		out,
		(a, w, h) => [
			x + w,
			y + (diameter / 2 - 0.001 + h) * Math.cos(a),
			z + (diameter / 2 - 0.001 + h) * Math.sin(a),
		],
		[1, 0, 0],
		long / 2 - 0.005,
		0.002,
		3,
	);
}

/** A row of incised-looking strokes. Each path is in one letter's own square. */
const paths = {
	ᚠ: [
		[0, 1, 0, -1],
		[0, -0.25, 1, -1],
		[0, 0.4, 1, -0.35],
	],
	ᚢ: [
		[0, 1, 0, -1],
		[0, -1, 1, -0.4],
		[1, -0.4, 1, 1],
	],
	ᚦ: [
		[0, 1, 0, -1],
		[0, -0.62, 1, 0],
		[1, 0, 0, 0.62],
	],
	ᚨ: [
		[0, 1, 0, -1],
		[0, -1, 1, -0.25],
		[0, -0.35, 1, 0.4],
	],
	ᚱ: [
		[0, 1, 0, -1],
		[0, -1, 1, -0.5],
		[1, -0.5, 0, 0],
		[0, 0, 1, 1],
	],
	ᚲ: [
		[1, -1, 0, 0],
		[0, 0, 1, 1],
	],
} as const;

export function runes(
	out: Solid,
	signs: readonly (keyof typeof paths)[],
	point: (across: number, down: number) => V,
	width: number,
) {
	const step = 2 / signs.length;
	const cell = (i: number, x: number, z: number) =>
		point(-1 + step * (i + 0.2 + 0.6 * x), z);
	for (const [i, sign] of signs.entries()) {
		for (const [x, z, u, v] of paths[sign])
			post(out, cell(i, x, z), cell(i, u, v), [width, width], {
				sides: 4,
				bevel: 0,
			});
	}
}
