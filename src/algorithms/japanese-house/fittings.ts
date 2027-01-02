import { cedar, shoji, wood, type Builder } from "../edo/build";
import { quad, turned, way, point, type Of } from "../house/pieces";
import { across, scale, length, sub, unit, type V } from "../vector";

export const reed: Of = { ...wood, tint: [0.668, 0.515, 0.295] };
export const ink: Of = { stuff: "paint", tint: [0.128, 0.09, 0.07] };
export function rod(
	b: Builder,
	a: V,
	end: V,
	r: number,
	of: Of,
	tip = r,
	n = 10,
) {
	const d = sub(end, a),
		axis = unit(d),
		[x, z] = across(axis),
		h = length(d);
	turned(
		b.out,
		{
			at: point(b.f, a),
			x: way(b.f, x),
			y: way(b.f, axis),
			z: way(b.f, scale(z, -1)),
		},
		[0, 0, 0],
		[
			[r * 0.005, 0],
			[r, 0],
			[r, h * 0.02],
			[tip, h * 0.98],
			[tip, h],
			[tip * 0.005, h],
		],
		of.stuff === "timber" && !of.seed ? { ...of, seed: 237 } : of,
		n,
	);
}

export function paperWindow(
	b: Builder,
	w: number,
	h: number,
	cols: number,
	rows: number,
	of = wood,
) {
	b.box(0, w, 0, h, -0.007, 0.001, shoji);
	for (let j = 0; j <= cols; j++) {
		const x = (j * w) / cols,
			r = j === 0 || j === cols ? 0.014 : 0.006;
		b.box(x - r, x + r, 0, h, -0.019, 0.016, of);
	}
	for (let j = 0; j <= rows; j++) {
		const y = (j * h) / rows,
			r = j === 0 || j === rows ? 0.014 : 0.006;
		b.box(-0.012, w + 0.012, y - r, y + r, -0.018, 0.017, of);
	}
}

export function painting(
	b: Builder,
	w: number,
	h: number,
	tag: number,
	from = 0,
	to = 1,
) {
	quad(
		b.out,
		b.f,
		[
			[0, 0, 0],
			[w, 0, 0],
			[w, h, 0],
			[0, h, 0],
		],
		{ stuff: "cloth", tint: cedar.tint, seed: tag },
	);
	b.out.grain.splice(-8, 8, from, 0, to, 0, to, 1, from, 1);
}
