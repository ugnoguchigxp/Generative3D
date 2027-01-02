import { cross, sub, add, unit, scale, mix, type V } from "../vector";
import { randomOf } from "../random";
import { corner, face } from "../solid/pieces";
import { type Kit, type Paint, quad, radial, pi, tau, skin } from "./kit";

// A stitched rectangle of insulation. Pin the edge, gather folds near the
// corners and change the surface normal of each triangular facet.
export function blanket(
	k: Kit,
	start: V,
	across: V,
	along: V,
	depth: number,
	seed: number,
	gold = true,
) {
	const normal = unit(cross(across, along)),
		rng = randomOf(seed, 493);
	const m = k.detail === 2 ? 18 : 5,
		n = k.detail === 2 ? 22 : 6;
	const grid: V[][] = [];
	for (let y = 0; y <= n; y++) {
		const row: V[] = [];
		for (let x = 0; x <= m; x++) {
			const edge = x === 0 || x === m || y === 0 || y === n;
			const u = (x + (edge ? 0 : 0.62 * (rng() - 0.5))) / m,
				v = (y + (edge ? 0 : 0.62 * (rng() - 0.5))) / n;
			const wrinkle =
				0.43 * Math.sin(15 * u + 3 * Math.cos(v * 8)) +
				0.21 * Math.sin(36 * (v - u)) +
				0.88 * rng();
			const point = add(add(start, across, u), along, v);
			row.push(add(point, normal, edge ? 0 : depth * (0.69 + wrinkle)));
		}
		grid.push(row);
	}
	const out = k.get(gold ? "foil" : "blanket");
	function facet(a: V, b: V, c: V) {
		const look = cross(sub(b, a), sub(c, a));
		face(out, corner(out, a, look), corner(out, b, look), corner(out, c, look));
	}
	for (let y = 1; y <= n; y++)
		for (let x = 1; x <= m; x++) {
			const a = grid[y - 1]![x - 1]!,
				b = grid[y - 1]![x]!,
				c = grid[y]![x]!,
				d = grid[y]![x - 1]!;
			if (rng() < 0.5) {
				facet(a, b, c);
				facet(a, c, d);
			} else {
				facet(a, b, d);
				facet(b, c, d);
			}
		}
	if (k.detail === 2)
		pipe(
			k,
			gold ? "brass" : "pearl",
			[
				start,
				add(start, across),
				add(add(start, across), along),
				add(start, along),
				start,
			],
			depth * 0.8,
		);
}

// Follow the control points with a sleeve on each leg. The diameter and
// sleeve locations scale with the part, independent of the world transform.
export function pipe(
	k: Kit,
	paint: Paint,
	points: V[],
	diameter: number,
	collars = 0,
) {
	for (let i = 1; i < points.length; i++) {
		const a = points[i - 1]!,
			b = points[i]!,
			span = sub(b, a),
			end = scale(unit(span), diameter * 0.25);
		k.rod(
			paint,
			i === 1 ? a : sub(a, end),
			i === points.length - 1 ? b : add(b, end),
			diameter,
		);
		if (k.detail < 2) continue;
		for (let j = 0; j < collars; j++) {
			const at = add(a, span, (j + 0.5) / collars);
			k.rod("dark", sub(at, end), add(at, end), diameter * 1.31);
			k.rod("bright", sub(at, end), at, diameter * 1.37);
		}
	}
}

// Annular plate courses with a shallow weld and staggered vertical butt seams.
export function plating(
	k: Kit,
	r: number,
	h: number,
	seed: number,
	half = false,
) {
	const start = half ? -pi / 2 : 0,
		span = half ? pi : tau;
	const rng = randomOf(seed, half ? 431 : 173);
	const count = Math.min(160, Math.max(1, Math.round(h / (r * 0.41))));
	const steps = k.sides / (half ? 2 : 1);
	for (let i = 0; i < count; i++) {
		const y = (h * i) / count,
			z = (h * (i + 1)) / count;
		const value = rng();
		if (value < 0.56)
			skin(
				k.get(value < 0.28 ? "satin" : "alloy"),
				[
					[r * 1.002, y],
					[r * 1.002, z],
				],
				start,
				start + span,
				steps,
			);
		if (!k.detail) continue;
		const t = Math.min(0.004 * r, (z - y) * 0.045);
		skin(
			k.get("dark"),
			[
				[r * 1.004, y],
				[r * 1.004, y + t * 1.65],
			],
			start,
			start + span,
			steps,
		);
		if (k.detail < 2) continue;
		skin(
			k.get("bright"),
			[
				[r * 1.004, y + t],
				[r * 1.005, y + t * 1.65],
				[r * 1.002, y + t * 2.7],
			],
			start,
			start + span,
			steps,
		);
		const sections = half ? 4 : 8;
		for (let j = 0; j < sections; j++) {
			const a = start + (span * (j + ((i % 3) + 0.5) / 3)) / sections;
			k.patch("dark", r * 1.004, a, a + 0.0025, y, z);
			if ((j + i) % 5 === 0) {
				const b = a + 0.016;
				for (let n = 0; n < 6; n++) {
					const u = mix(y, z, (n + 0.5) / 6);
					k.patch("bright", r * 1.006, b, b + 0.009, u, u + t * 2.1);
				}
			}
		}
	}
}

// Dark hexagons laid out on a cylindrical or tapered surface in arc length.
// Subdivision along the circumference keeps narrow joints in the same place.
export function heatShield(
	k: Kit,
	r: number,
	end: number,
	seed: number,
	wear = 0,
) {
	if (k.detail !== 2) return;
	const rng = randomOf(seed, 327);
	const n = 36,
		step = (pi * r) / n,
		edge = step / Math.sqrt(3);
	const rows = Math.min(165, Math.floor(end / (1.5 * edge)));
	const metals = ["tile", "carbon", "graphite"] as const;
	for (let row = 0; row < rows; row++) {
		const y = edge * (1 + row * 1.5);
		if (y + edge > end) break;
		for (let col = 0; col < n - (row % 2); col++) {
			const a = pi / 2 + (pi * (col + 0.5 + (row % 2) * 0.5)) / n;
			const v = rng(),
				out = k.get(
					v < wear * (0.32 + 0.2 * Math.sin(5 * a))
						? "fired"
						: metals[v < 0.12 ? 0 : v < 0.88 ? 1 : 2],
				);
			const points: number[] = [];
			for (let j = 0; j < 6; j++) {
				const angle = (j * tau) / 6;
				const t = a + (0.965 * edge * Math.sin(angle)) / r;
				points.push(
					corner(
						out,
						radial(
							r * (1.002 + 0.0008 * v),
							t,
							y + 0.965 * edge * Math.cos(angle),
						),
						radial(1, t + 0.018 * (v - 0.5), 0.024 * (v - 0.5)),
					),
				);
			}
			for (let j = 1; j < 5; j++)
				face(out, points[0]!, points[j]!, points[j + 1]!);
		}
	}
}

// Inset panels on a flat surface. The sides need not be parallel.
export function panel(
	k: Kit,
	paint: Paint,
	a: V,
	b: V,
	c: V,
	d: V,
	normal: V,
	trim: number,
) {
	quad(k.get(paint), a, b, c, d, normal);
	if (trim > 0) pipe(k, "seam", [a, b, c, d, a], trim);
}

export function engineDress(k: Kit, r: number, h: number) {
	if (k.detail < 2) return;
	for (let j = 0; j < 6; j++) {
		const a = (j * tau) / 6;
		pipe(
			k,
			j % 2 ? "satin" : "copper",
			[
				radial(0.39 * r, a, h * 0.96),
				radial(0.59 * r, a, h * 0.89),
				radial(0.57 * r, a, h * 0.724),
				radial(0.45 * r, a, h * 0.69),
			],
			r * 0.047,
			1,
		);
		k.rod(
			"steel",
			radial(0.445 * r, a, h * 0.93),
			radial(0.754 * r, a, h * 0.99),
			r * 0.085,
		);
	}
	for (let j = 0; j < 9; j++) {
		const t = 0.045 + j * 0.03;
		k.rim("satin", r * (1.004 - t * 0.5), t * h, 0.005 * h, r * 0.021);
	}
	for (let i = 0; i < 16; i++) {
		const a = (i * tau) / 16;
		k.patch("copper", r * 0.99, a, a + 0.024, 0.022 * h, 0.041 * h);
	}
}

// Narrow each successive row as the nose curves in. Use the same piecewise
// profile as the cap so that only a thin gap remains between tiles.
export function noseTiles(
	k: Kit,
	rows: readonly (readonly [number, number])[],
	seed: number,
) {
	const random = randomOf(seed, 721);
	for (let i = 1; i < rows.length - 1; i++) {
		const [a, y] = rows[i - 1]!,
			[b, z] = rows[i]!;
		const count = Math.max(4, Math.round((18 * (a + b)) / (2 * rows[0]![0])));
		for (let col = 0; col < count; col++) {
			const mid = -pi / 2 + (pi * (col + 0.5)) / count;
			const out = k.get(random() > 0.78 ? "graphite" : "carbon");
			const pts: number[] = [];
			for (let side = 0; side < 6; side++) {
				const angle = (side * tau) / 6;
				const t = 0.5 + 0.494 * Math.cos(angle);
				const az = mid + (pi * 0.55 * Math.sin(angle)) / count;
				pts.push(
					corner(
						out,
						radial(mix(a, b, t) * 1.019, az, mix(y, z, t)),
						radial(z - y, az, a - b),
					),
				);
			}
			for (let j = 1; j < 5; j++) face(out, pts[0]!, pts[j]!, pts[j + 1]!);
		}
	}
}

// Small changes in the reflection along a rolled sheet, without shifting its edges.
export function sheetNormals(k: Kit, seed: number, r: number) {
	const rng = randomOf(seed, 417);
	for (const paint of ["steel", "alloy"] as const) {
		const { normal, position } = k.get(paint);
		for (let i = 0; i < normal.length; i += 3) {
			const angle = Math.atan2(position[i]!, position[i + 2]!),
				band = position[i + 1]! / r;
			const ripple =
				0.027 * Math.sin(15 * angle + 2.3 * band + seed) +
				0.009 * Math.cos(31 * band);
			const [x, y, z] = unit([
				normal[i]! + ripple * Math.cos(angle) + (rng() - 0.5) * 0.045,
				normal[i + 1]! + (rng() - 0.5) * 0.066,
				normal[i + 2]! - ripple * Math.sin(angle) + (rng() - 0.5) * 0.045,
			]);
			normal[i] = x;
			normal[i + 1] = y;
			normal[i + 2] = z;
		}
	}
}
