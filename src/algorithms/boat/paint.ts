import { block, post, solid, type Solid } from "../solid";
import { add, cross, scale, sub, unit, type V } from "../vector";

/** Linear vertex colours. One mesh per moving piece, independent of the number of paints. */
export type Surface = Solid & { tint: number[] };
export function paint() {
	const out: Surface = { ...solid(), tint: [] };
	function colour(tint: V) {
		while (out.tint.length < out.position.length) out.tint.push(...tint);
	}
	function box(tint: V, at: V, size: V, bevel = 0) {
		block(out, add(at, size, -0.5), add(at, size, 0.5), bevel);
		colour(tint);
	}
	function pipe(
		tint: V,
		a: V,
		b: V,
		diameter: number,
		sides = 8,
		end = diameter,
	) {
		post(out, a, b, [diameter, end], { sides, bevel: 0 });
		colour(tint);
	}
	function panel(tint: V, a: V, b: V, c: V, d: V) {
		const i = out.position.length / 3;
		const normal = unit(cross(sub(b, a), sub(d, a)));
		out.position.push(...a, ...b, ...c, ...d);
		for (let j = 0; j < 4; j++) out.normal.push(...normal);
		out.index.push(i, i + 1, i + 2, i, i + 2, i + 3);
		colour(tint);
	}
	return { out, box, pipe, panel, colour };
}
export type Painter = ReturnType<typeof paint>;
export function dulled(tint: V, factor: number) {
	return scale(tint, factor);
}
export const iron: V = [0.065, 0.084, 0.095],
	steel: V = [0.24, 0.31, 0.34],
	brass: V = [0.58, 0.335, 0.115],
	teak: V = [0.36, 0.18, 0.082],
	bone: V = [0.79, 0.765, 0.68],
	red: V = [0.44, 0.096, 0.059],
	glass: V = [0.051, 0.13, 0.17];
