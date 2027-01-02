import {
	board,
	built,
	point,
	turned,
	within,
	type Built,
	type Frame,
	type Of,
	type Rgb,
} from "../house/pieces";
import type { V } from "../vector";
import { canalShift, skew, type Bend } from "./plan";

export const limestone: Of = { stuff: "plaster", tint: [0.86, 0.814, 0.72] };
export const stone: Of = { stuff: "ashlar", tint: [0.72, 0.683, 0.59] };
export const iron: Of = { stuff: "iron", tint: [0.205, 0.225, 0.21] };
export const bronze: Of = { stuff: "iron", tint: [0.56, 0.407, 0.22] };
export const timber: Of = { stuff: "old-wood", tint: [0.39, 0.265, 0.185] };
export const oak: Of = { stuff: "planks", tint: [0.46, 0.291, 0.17] };
export const brick: Of = { stuff: "brick", tint: [0.65, 0.368, 0.265] };
export const light: Of = { stuff: "lamp", tint: [0.98, 0.81, 0.56] };
export const dark: Of = { stuff: "dark", tint: [0.12, 0.09, 0.065] };
export const models = [
	"well",
	"pot",
	"orange",
	"lemon",
	"apple",
	"bottle",
	"goblet",
	"lantern",
	"capital",
	"ring",
	"basket",
	"jug",
	"rosette",
] as const;
export type Model = (typeof models)[number];
export type Place = { name: Model; at: V; turn: number; scale: number };
export type Batch = { shape: Built; props: Place[]; lights: V[] };
export const batch = (): Batch => ({ shape: built(), props: [], lights: [] });
export function prop(
	b: Batch,
	f: Frame,
	name: Model,
	at: V,
	scale = 1,
	turn = 0,
) {
	b.props.push({
		at: point(f, at),
		turn: Math.atan2(f.z[0], f.z[2]) + turn,
		name,
		scale,
	});
}
export function lamp(b: Batch, f: Frame, x: number, y: number) {
	const a = within(f, [x, y, 0]);
	board(b.shape, a, [-0.032, 0.012, 0.01], [0.032, 0.07, 0.62], iron, {
		but: "d",
	});
	board(b.shape, a, [-0.063, -0.39, 0], [0.063, 0.16, 0.08], iron);
	board(b.shape, a, [-0.019, -0.2, 0.47], [0.019, 0.025, 0.51], iron);
	prop(b, a, "lantern", [0, -0.83, 0.49]);
	turned(
		b.shape,
		a,
		[0, -0.81, 0.49],
		[
			[0.084, 0.087],
			[0.117, 0.412],
			[0.08, 0.435],
		],
		light,
		6,
	);
	b.lights.push(point(a, [0, -0.52, 0.59]));
}
export function pillar(
	out: Built,
	f: Frame,
	x: number,
	y: number,
	z: number,
	h: number,
	w: number,
	of = limestone,
) {
	const k = w / 2;
	turned(
		out,
		f,
		[x, y, z],
		[
			[1.45 * k, 0],
			[1.45 * k, 0.105],
			[k, 0.17],
			[k, h - 0.17],
			[1.32 * k, h - 0.115],
			[1.48 * k, h],
		],
		of,
		10,
	);
}
export const lime = (tint: Rgb, seed: number): Of => ({
	stuff: "plaster",
	tint,
	seed: seed & 255,
});
/** Bend only the outer reaches. The road, the river and the ground query use this same change of coordinates. */
export function bent(t: Bend, b: Batch) {
	const { position: p, normal: n } = b.shape;
	for (let j = 0; j < p.length; j += 3) {
		const z = p[j + 2]!,
			s = skew(t, z);
		p[j] = p[j]! + canalShift(t, z);
		if (!s) continue;
		const a = n[j]!,
			c = n[j + 1]!,
			d = n[j + 2]! - s * a;
		const h = Math.hypot(a, c, d) || 1;
		n[j] = a / h;
		n[j + 1] = c / h;
		n[j + 2] = d / h;
	}
	const moved = ([x, y, z]: V): V => [x + canalShift(t, z), y, z];
	for (const o of b.props) {
		const s = skew(t, o.at[2]);
		o.at = moved(o.at);
		o.turn = Math.atan2(
			Math.sin(o.turn),
			Math.cos(o.turn) - s * Math.sin(o.turn),
		);
	}
	b.lights = b.lights.map(moved);
	return b;
}
