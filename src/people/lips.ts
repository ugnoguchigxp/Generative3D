/** The lips meet in the closed model, so height alone cannot tell the two sides apart. */
import { MathUtils } from "three";
import type { Model } from "./model";

const { smoothstep, clamp } = MathUtils;

function trace(model: Model) {
	const { at, head, same, parts, marks, zones } = model;
	const inside = (v: number) => zones[3 * v + 2]! > 127;
	const neighbours = Array.from({ length: head }, () => new Set<number>());
	const rim = new Set<number>();
	for (let i = 0; i < parts.skin.length; i += 3) {
		for (let j = 0; j < 3; j++) {
			const a = same[parts.skin[i + j]!]!,
				b = same[parts.skin[i + ((j + 1) % 3)]!]!;
			if (a >= head || b >= head) continue;
			if (inside(a) !== inside(b)) rim.add(inside(a) ? b : a);
			neighbours[a]!.add(b);
			neighbours[b]!.add(a);
		}
	}
	// Distances in mm along the surface. A path across the back of the
	// mouth would confuse the lower lip with the upper one.
	function distance(from: number[], internal = false) {
		const d = new Float64Array(head).fill(Infinity);
		const queue = from.map((v) => same[v]!);
		for (const v of queue) d[v] = 0;
		for (let i = 0; i < queue.length; i++) {
			const a = queue[i]!;
			for (const b of neighbours[a]!) {
				if (inside(b) !== internal) continue;
				const length =
					d[a]! +
					1000 *
						Math.hypot(
							at[3 * a]! - at[3 * b]!,
							at[3 * a + 1]! - at[3 * b + 1]!,
							at[3 * a + 2]! - at[3 * b + 2]!,
						);
				if (length < 48 && length < d[b]!) {
					d[b] = length;
					queue.push(b);
				}
			}
		}
		return d;
	}
	const up = distance([marks.lip2!]),
		down = distance([marks.lip3!]);
	const top = [...rim].filter((v) => up[v]! < down[v]!);
	const bottom = [...rim].filter((v) => down[v]! < up[v]!);
	const upper = distance(top),
		lower = distance(bottom);
	const roof = distance(top, true),
		floor = distance(bottom, true);
	const centre = (at[3 * marks.lip2!]! + at[3 * marks.lip3!]!) / 2;
	const radius = (at[3 * marks.mouth_l!]! - at[3 * marks.mouth_r!]!) / 2;
	const vertices = [];
	for (let v = 0; v < head; v++) {
		const u = same[v]!,
			inner = inside(u);
		const a = inner ? roof[u]! : upper[u]!,
			b = inner ? floor[u]! : lower[u]!;
		const far = Math.min(a, b);
		if (far >= 22) continue;
		const x = clamp((at[3 * u]! - centre) / radius, -1, 1);
		const high = a < b;
		const reach = high ? 16 : 22;
		// Carry the entire roll, tapering off into the surrounding skin.
		const roll = 1 - smoothstep(far, high ? 11 : 13, reach);
		vertices.push({
			i: 3 * v,
			x,
			high,
			// Asymmetric heads can put one corner just inside |x| = 1.
			end: u === same[marks.mouth_l!] || u === same[marks.mouth_r!],
			follow: 1 - smoothstep(far, 2.4, reach),
			roll,
			taper: roll * (1 - x ** 6),
			corner: 1 - smoothstep(far, 3, 18),
			depth: inner ? 1 : 0.58 * (1 - smoothstep(far, 0, 4.6)),
		});
	}
	return vertices;
}

const known = new WeakMap<Model, ReturnType<typeof trace>>();
export function lipsOf(model: Model) {
	let lips = known.get(model);
	if (!lips) {
		lips = trace(model);
		known.set(model, lips);
	}
	return lips;
}

/** Final opening after expressions have been blended. Source coordinates
 * are metres, the mouth measurements in the paint uniforms are mm. */
export interface Opening {
	wide: number;
	trim: number;
	upper: number;
	lower: number;
	rise: number;
	gape: number;
	rest: number;
	rounded: number;
	speaks: number;
	balance: number;
}

/** Move the rim by what is still missing after the jaw has moved. Apply
 * that correction to the base positions: the GPU adds the morphs once. */
export function partLips(
	model: Model,
	base: Float32Array,
	out: Float32Array,
	lip: Opening,
	differ: readonly Float32Array[] = [],
	much: readonly number[] = [],
) {
	const { lip1, lip2, lip3, lip4, mouth_l, mouth_r, subnasale } = model.marks;
	const posed = (v: number, axis: number) => {
		const i = 3 * v + axis;
		let value = base[i]!;
		for (let j = 0; j < differ.length; j++)
			if (much[j]) value += much[j]! * differ[j]![i]!;
		return value;
	};
	const upper = posed(lip2!, 1),
		lower = posed(lip3!, 1);
	const middle = (upper + lower) / 2;
	const ends = (posed(mouth_l!, 1) + posed(mouth_r!, 1)) / 2;
	const rise = clamp(0.001 * lip.rise - (ends - middle), -0.003, 0.006);
	const gap = clamp(lip.gape * 0.001, 0, 0.022);
	const correction = gap - (upper - lower);
	// Blend a projecting lip back into the profile, leaving flatter
	// profiles and the bridge of skin under the nose alone.
	const inset = clamp(
		(Math.max(posed(lip1!, 2), posed(lip4!, 2)) -
			posed(subnasale!, 2) -
			0.002) *
			0.54,
		0,
		0.0022,
	);
	// A vowel changes the width of the opening, not the resting corners.
	// Even on a rounded vowel the ends meet in a long, shallow crease.
	const width = clamp(
		0.84 + 0.43 * (lip.wide / lip.rest - 0.8) - 0.045 * lip.rounded,
		0.65,
		0.97,
	);
	const lift = 0.46 - 0.25 * lip.speaks;
	// A thin lip can fold inside out when its inner edge travels farther
	// than its thickness. Move the outside along with it in that case.
	const carry = (height: number, travel: number) =>
		travel > 0 ? 1 - smoothstep(height, 0, 1.3 * travel) : 0;
	const above = posed(lip1!, 1) - upper;
	const below = lower - posed(lip4!, 1);
	const top = carry(above, lift * correction);
	const bottom = carry(below, (1 - lift) * correction);
	// Limit the thickness of the lips without counting the opening.
	// The upper range for a broad mouth is about 21 mm high by 72 mm
	// wide. Narrower mouths also need a limit in proportion to the span.
	const span = posed(mouth_l!, 0) - posed(mouth_r!, 0);
	const height = above + below;
	// In the painter 4 + 6 mm gives the default border. A fuller tint
	// extends beyond that border even with the same underlying shape.
	const painted = 1 + 0.24 * smoothstep(lip.upper + lip.lower, 10, 17);
	const limit = Math.min(0.021, 0.335 * span, 0.0015 / (span * painted));
	const ease = 0.002;
	const excess = height - Math.max(0, limit - ease);
	const capped =
		excess > 0 ? (excess - ease * Math.tanh(excess / ease)) / height : 0;
	// Trim the remaining thickness after the limit. Both rolls move towards
	// their own rim, so the distance between the rims stays the same.
	const shrink = capped + (1 - capped) * lip.trim;
	for (const { i, x, high, end, follow, roll, taper, corner } of lipsOf(
		model,
	)) {
		const u = Math.abs(x) / width;
		const opening = Math.max(0, 1 - u * u);
		const weight = opening * (1 + 0.24 * u * u);
		const vertical = follow + (roll - follow) * (high ? top : bottom);
		const trim = shrink
			? (end ? capped : shrink) *
				taper *
				(posed(i / 3, 1) - (high ? upper : lower))
			: 0;
		const bow = high
			? 0.042 * gap * Math.sin(Math.PI * Math.min(1, 2 * u)) ** 2
			: 0;
		out[i + 1] =
			base[i + 1]! -
			trim +
			weight * vertical * ((high ? lift : lift - 1) * correction + bow) +
			corner * (rise * x * x + 0.001 * lip.balance * x);
		// The lower lip rolls back under the upper one. Do not push the
		// middle forward on "oh" or pull the corners into a small circle.
		out[i + 2] =
			base[i + 2]! -
			weight * follow * gap * (high ? 0.045 : 0.14) -
			follow * (1 - x * x) * inset * (high ? 1 : 1.23);
	}
	return {
		x: (posed(lip2!, 0) + posed(lip3!, 0)) / 2,
		y: middle,
		z: Math.min(posed(lip2!, 2), posed(lip3!, 2)) - inset,
		gap,
		width: span,
	};
}
