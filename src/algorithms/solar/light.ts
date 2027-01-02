import {
	across,
	add,
	clamp,
	cross,
	dot,
	length,
	sub,
	unit,
	type V,
} from "../vector";
import { counted, within } from "../limits";
import { ringOpacity } from "./paint";

/** Fraction of one apparent disc left by another, including annular eclipses. */
export function uncovered(sun: number, block: number, d: number) {
	if (d >= sun + block) return 1;
	if (d <= Math.abs(sun - block))
		return block >= sun ? 0 : 1 - (block / sun) ** 2;
	const x = (d * d + sun * sun - block * block) / (2 * d);
	const y = Math.sqrt(Math.max(0, sun * sun - x * x));
	const area =
		sun * sun * Math.acos(clamp(x / sun, -1, 1)) +
		block * block * Math.acos(clamp((d - x) / block, -1, 1)) -
		d * y;
	return clamp(1 - area / (Math.PI * sun * sun));
}
export type Disc = { at: V; r: number; polar?: number; rings?: boolean };
function hits(ray: V, { at, r, polar = 1 }: Disc, max: number) {
	const a: V = [at[0], at[1] / polar, at[2]],
		v: V = [ray[0], ray[1] / polar, ray[2]];
	const t = dot(a, v) / dot(v, v);
	return t > 0 && t < max && length(cross(v, a)) < r * length(v);
}
/** Uniform samples on the apparent solar disc. A ray blocked twice still counts once. */
export function sunlight(
	from: V,
	sun: Disc,
	casters: readonly Disc[],
	samples = 4096,
) {
	counted("samples", samples, 1, 10_000_000);
	const pos = sub(sun.at, from),
		far = length(pos),
		axis = unit(pos);
	within("observer outside sun", sun.r, 1e-12, far);
	const angle = Math.asin(sun.r / far);
	const near = casters
		.map((it) => ({ ...it, at: sub(it.at, from) }))
		.filter(({ at }) => dot(at, axis) > 0 && dot(at, axis) < far);
	if (!near.length) return 1;
	const first = near[0]!;
	if (
		near.length === 1 &&
		!first.rings &&
		(first.polar ?? 1) === 1 &&
		first.r / length(first.at) < 0.1
	) {
		const d = Math.atan2(length(cross(axis, first.at)), dot(axis, first.at));
		return uncovered(angle, Math.asin(first.r / length(first.at)), d);
	}
	const [x, y] = across(axis);
	let lit = 0;
	for (let k = 0; k < samples; k++) {
		const a = k * 2.399963229728653,
			b = Math.sqrt((k + 0.5) / samples) * Math.tan(angle);
		const v = add(add(axis, x, b * Math.cos(a)), y, b * Math.sin(a));
		let transmission = 1;
		for (const o of near) {
			if (hits(v, o, far)) {
				transmission = 0;
				break;
			}
			if (o.rings && v[1]) {
				const t = o.at[1] / v[1];
				if (t > 0 && t < far)
					transmission *= 1 - ringOpacity(length(add(o.at, v, -t)) / o.r);
			}
		}
		lit += transmission;
	}
	return lit / samples;
}
