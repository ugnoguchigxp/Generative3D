/** Each side truss and its heel lie outside the end of the approach slab. */
import { type Built, type Of, type P, toned } from "../house/pieces";
import { type Deck, HALF } from "./deck";
import { band, face, places } from "./pieces";
import {
	block,
	member,
	rivet,
	bearing,
	iron,
	steel,
	edge,
	sides,
} from "./hardware";

/** Riveted web with projecting flanges. */
function section(
	out: Built,
	paint: Of,
	a: P,
	b: P,
	z: number,
	h: number,
	w: number,
) {
	const dx = b[0] - a[0],
		dy = b[1] - a[1],
		k = ((h - 0.012) * 0.5) / Math.hypot(dx, dy);
	member(out, paint, a, b, z, h - 0.015, 0.021);
	for (const d of sides) {
		const x = dy * k * d,
			y = -dx * k * d;
		member(out, paint, [a[0] + x, a[1] + y], [b[0] + x, b[1] + y], z, 0.013, w);
	}
}

/** Each node has a pair of gussets, flared towards the diagonal. */
function gusset(
	out: Built,
	paint: Of,
	x: number,
	y: number,
	z: number,
	up: number,
	half: number,
) {
	const head = { ...paint, tint: toned(paint.tint, 1.14) };
	for (const d of sides) {
		const sign = d * up;
		const surface = z + d * 0.074;
		const a = x - sign * half,
			b = x + sign * half;
		const lo = y - 0.054 * up,
			hi = y + 0.162 * up;
		const u = a + sign * half * 0.42,
			v = b - sign * half * 0.42;
		face(
			out,
			[
				[a, lo, surface],
				[b, lo, surface],
				[v, hi, surface],
				[u, hi, surface],
			],
			paint,
		);
		face(
			out,
			[
				[u, hi, surface],
				[v, hi, surface],
				[v, hi, surface - d * 0.014],
				[u, hi, surface - d * 0.014],
			],
			paint,
		);
		for (const s of sides) {
			rivet(out, head, x + s * half * 0.7, y - 0.004 * up, surface, 0.014);
			rivet(out, head, x + s * half * 0.38, y + 0.107 * up, surface, 0.014);
		}
	}
}

export function trusses(
	out: Built,
	fixed: Built,
	deck: Deck,
	at: P,
	paint: Of,
	bed: number,
) {
	const [root, axis] = at,
		dir = -Math.sign(root);
	const run = Math.abs(root) - 0.024;
	const x = (u: number) => root + dir * u;
	const top = deck.at;
	const shade = { ...paint, tint: toned(paint.tint, 0.76) };
	// Keep an open sightline over a short span. Long leaves have a tapering top chord.
	const truss = run >= 4.05;
	const panels = Math.max(2, Math.round(run / 1.47));
	const xs = places(Math.min(root, x(run)), Math.max(root, x(run)));
	for (const d of sides) {
		const z = d * (HALF + 0.146);
		bearing(fixed, root, axis, d, bed, false);
		const height = (u: number) =>
			0.106 + (truss ? 0.025 : 0.24) * (1 - u / run);
		const level = (u: number) => top(x(u)) + height(u);
		const low = (v: number) => top(v) - 0.318;
		const high = (v: number) => level(Math.abs(v - root));
		// The continuous plate, cover strips and their joints at the floor beams.
		band(out, xs, low, high, [z - 0.017, z + 0.017], shade);
		band(out, xs, low, (v) => low(v) + 0.024, [z - 0.082, z + 0.082], paint);
		band(out, xs, (v) => high(v) - 0.019, high, [z - 0.076, z + 0.076], paint);
		const node = (i: number): P => {
			const t = i / panels,
				u = 0.126 + (run - 0.244) * t;
			return [
				x(u),
				top(x(u)) + 0.88 + Math.min(0.74, run * 0.1) * (1 - t) ** 1.65,
			];
		};
		for (let i = 0; i <= panels; i++) {
			const p = node(i),
				u = p[0],
				y = high(u);
			for (const v of sides) {
				block(
					out,
					paint,
					u,
					(y + low(u)) / 2,
					z + v * 0.043,
					0.059,
					y - low(u) - 0.017,
					0.054,
				);
				for (const h of [low(u) + 0.066, y - 0.076])
					rivet(out, paint, u, h, z + v * 0.07, 0.013);
			}
			if (!truss) continue;
			section(out, paint, [u, y], p, z, 0.086, 0.104);
			if (i < panels) {
				const q = node(i + 1);
				section(out, paint, p, q, z, 0.14, 0.148);
				section(
					out,
					paint,
					i % 2 ? [u, y] : p,
					i % 2 ? q : [q[0], high(q[0])],
					z,
					0.076,
					0.08,
				);
			}
			const hw = i === 0 || i === panels ? 0.109 : 0.185;
			gusset(out, paint, u, y, z, 1, hw);
			gusset(out, paint, u, p[1], z, -1, hw);
		}
		// The heel turns down in a narrow recess between the approach and its bearing.
		const back = Math.min(1.42, 0.31 * run + 0.45);
		const foot: P = [x(-back), axis + 0.12];
		const crown: P = truss ? node(0) : [root, high(root)];
		section(out, paint, foot, crown, z, 0.145, 0.133);
		section(out, shade, foot, [x(0.21), axis + 0.052], z, 0.185, 0.122);
		if (truss)
			section(
				out,
				paint,
				[x(-0.53 * back), axis + 0.09],
				[x(0.12), crown[1] - 0.09],
				z,
				0.083,
				0.094,
			);
		for (let i = 0; i < 4; i++)
			block(
				out,
				i % 2 ? steel : iron,
				x(-back * 0.74),
				axis - 0.272 + i * 0.079,
				z,
				0.58 * back,
				0.077,
				0.145,
			);
		for (const r of [0.52, 0.91])
			block(out, iron, x(-back * r), axis - 0.154, z, 0.046, 0.347, 0.156);
		// The centre joint and two halves of the shear lock, entirely behind the meeting faces.
		block(out, iron, x(run - 0.042), top(x(run)) - 0.11, z, 0.084, 0.335, 0.15);
		for (const h of [-0.19, -0.045])
			rivet(out, edge, x(run - 0.046), top(x(run)) + h, z + d * 0.075, 0.018);
	}
}
