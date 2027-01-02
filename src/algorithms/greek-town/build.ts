import {
	board,
	built,
	bar,
	frame,
	quad,
	turned,
	type Of,
	type Rgb,
	type P,
} from "../house/pieces";
import type { HouseStuff } from "../house/stuffs";
import type { V } from "../vector";
import type { Detail } from "./joinery";
import { pavement } from "./floors";
import type { Fitting } from "./plan";

export function surface(stuff: HouseStuff, tint: Rgb): Of {
	return { stuff, tint };
}
export const stone = surface("ashlar", [0.82, 0.755, 0.64]),
	base = surface("rubble", [0.61, 0.55, 0.46]),
	wood = surface("timber", [0.47, 0.298, 0.19]),
	dark = surface("planks", [0.29, 0.193, 0.14]),
	red = surface("paint", [0.635, 0.287, 0.19]),
	blue = surface("paint", [0.258, 0.39, 0.46]),
	cream = surface("plaster", [0.875, 0.814, 0.7]),
	clay = surface("clay", [0.716, 0.398, 0.265]),
	brass = surface("iron", [0.69, 0.49, 0.275]);
const world = frame([0, 0, 0]);
export function workshop() {
	const shape = built();
	const props: Fitting[] = [];
	const details: Detail[] = [];
	const floors: ReturnType<typeof pavement>[] = [];
	const pave = (...args: Parameters<typeof pavement>) =>
		floors.push(pavement(...args));
	function box(
		material: Of,
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
	) {
		board(shape, world, [x, y, z], [x + w, y + h, z + d], material, {
			laid: material.stuff !== "timber",
		});
	}
	function pole(material: Of, foot: V, rows: P[], sides = 10) {
		turned(shape, world, foot, rows, material, sides);
	}
	function beam(material: Of, a: V, b: V, w: number, h: number) {
		bar(shape, world, a, b, w, h, material);
	}
	/** Roof carried from west to east, grain running down the slope. */
	function slope(
		m: Of,
		x: number,
		z: number,
		w: number,
		d: number,
		low: number,
		high: number,
		covered = true,
	) {
		const a: V = [x, low, z],
			b: V = [x, high, z + d],
			c: V = [x + w, high, z + d],
			e: V = [x + w, low, z];
		quad(shape, world, [a, b, c, e], m);
		// The raised cover tiles continue past the edge of the pan tiles.
		if (covered) {
			const courses = Math.floor(w / 0.38);
			const cap = surface("paint", m.tint);
			for (let i = 0; i < courses; i++) {
				const mid = x + ((i + 0.5) * w) / courses;
				const band = (t: number, k: number): V => [
					mid + 0.071 * Math.cos((k * Math.PI) / 4),
					low + t * (high - low) + 0.065 * Math.sin((k * Math.PI) / 4),
					z + t * d,
				];
				for (let j = 0; j < 4; j++)
					quad(
						shape,
						world,
						[band(0, j + 1), band(1, j + 1), band(1, j), band(0, j)],
						cap,
					);
			}
		}
		const under = (p: V): V => [p[0], p[1] - 0.115, p[2]];
		quad(shape, world, [under(e), under(c), under(b), under(a)], wood);
		for (const [l, r] of [
			[a, b],
			[b, c],
			[c, e],
			[e, a],
		] as const)
			quad(shape, world, [r, l, under(l), under(r)], red);
	}
	return {
		shape,
		props,
		box,
		pole,
		beam,
		slope,
		pave,
		details,
		result: { shape, props, floors, details },
	};
}
export type Yard = ReturnType<typeof workshop>;
