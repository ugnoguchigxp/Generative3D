import { sides } from "./index";
import { Kit, tile, dye, beam, wood } from "./kit";
import type { V } from "../../vector";
const ridge = dye(0x3d4143, "clay"),
	roll = dye(0x606262, "clay");
/** The hip, the sheathing, the end of every roll and the upturned eave share the same four planes.
 * The upper rectangle collapses to the main ridge unless this is the lower skirt of a tower. */
export function roof(
	k: Kit,
	width: number,
	depth: number,
	eave: number,
	rise: number,
	topWidth: number,
	topDepth = 0,
	ornate = false,
	far = false,
) {
	const y = eave + rise;
	for (let i = 0; i < 4; i++) {
		const f = k.local(0, 0, 0, (i * Math.PI) / 2);
		const w = (i % 2 ? depth : width) / 2,
			d = (i % 2 ? width : depth) / 2,
			u = (i % 2 ? topDepth : topWidth) / 2,
			v = (i % 2 ? topWidth : topDepth) / 2;
		const lift = far ? 0 : ornate ? 0.19 : 0.095;
		const start = (x: number) =>
			eave + lift * Math.max(0, (Math.abs(x) - u) / (w - u));
		const end = (x: number) => Math.min(1, (w - Math.abs(x)) / (w - u));
		const at = (x: number, t: number, dy = 0): V => [
			x,
			eave + rise * t + lift * Math.max(0, (Math.abs(x) - u) / (w - u)) + dy,
			d - (d - v) * t,
		];
		const cuts = u > 0 ? [-w, -u, u, w] : [-w, 0, w];
		for (let m = 1; m < cuts.length; m++) {
			const a = cuts[m - 1]!,
				b = cuts[m]!;
			const l = at(a, 0),
				r = at(b, 0);
			const inner = (x: number, dy: number): V => [
				Math.max(-u, Math.min(u, x)),
				y + dy,
				v,
			];
			f.face(tile, l, r, inner(b, 0), inner(a, 0));
			if (!far) {
				f.face(
					beam,
					at(b, 0, -0.115),
					at(a, 0, -0.115),
					inner(a, -0.115),
					inner(b, -0.115),
				);
				f.rod(ridge, at(a, 0, -0.063), at(b, 0, -0.063), 0.13, 0.13);
				f.rod(wood, at(a, 0, -0.174), at(b, 0, -0.174), 0.145, 0.098);
			}
		}
		f.pole(ridge, at(w, 0, 0.046), [u, y + 0.046, v], far ? 0.14 : 0.18);
		if (far) continue;
		const count = Math.round((2 * w) / 0.303);
		for (let j = 1; j < count; j++) {
			const x = w * ((2 * j) / count - 1),
				stop = end(x);
			f.pole(roll, at(x, 0, 0.014), at(x, stop, 0.014), 0.124, 7);
			const edge = start(x);
			if (ornate) f.prop("tile", [x, edge - 0.013, d + 0.095]);
			else
				f.pole(
					tile,
					[x, edge - 0.012, d + 0.038],
					[x, edge - 0.012, d + 0.091],
					0.146,
					9,
				);
			// Project the rafters beneath the clay and leave their end grain visible.
			f.rod(beam, at(x, 0, -0.232), at(x, stop, -0.232), 0.097, 0.103);
		}
	}
	if (!topDepth) {
		k.block(ridge, 0, y + 0.094, 0, topWidth + 0.27, 0.215, 0.25);
		for (const i of sides) {
			k.rod(
				ridge,
				[i * (topWidth / 2 - 0.17), y + 0.105, 0],
				[i * (topWidth / 2 + 0.41), y + 0.259, 0],
				0.246,
				0.176,
			);
			if (ornate)
				k.block(
					roll,
					i * (topWidth / 2 + 0.38),
					y + 0.285,
					0,
					0.155,
					0.225,
					0.274,
				);
		}
	}
}
