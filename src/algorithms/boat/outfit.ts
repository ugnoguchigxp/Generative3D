import type { V } from "../vector";
import { add, mix } from "../vector";
import {
	bone,
	brass,
	dulled,
	glass,
	iron,
	steel,
	teak,
	type Painter,
} from "./paint";
import type { ShipPlan } from "./ship";

export const enamel: V = [0.87, 0.851, 0.78],
	orange: V = [0.85, 0.183, 0.038],
	ochre: V = [0.72, 0.415, 0.066],
	ocean: V = [0.025, 0.094, 0.157],
	alloy: V = [0.57, 0.62, 0.61];
export const both = [-1, 1] as const;

/** A rounded horizontal section. The same outline is used for the skin, trim and guard rails. */
export type Ring = { at: V; wide: number; long: number; corner: number };
function rim({ at: [x, y, z], wide, long, corner }: Ring) {
	const r = Math.min(corner, wide * 0.49, long * 0.49);
	const points: V[] = [];
	for (let j = 0; j < 4; j++) {
		const a = (j * Math.PI) / 2;
		const cx = x + (j === 0 || j === 3 ? 1 : -1) * (wide / 2 - r),
			cz = z + (j < 2 ? 1 : -1) * (long / 2 - r);
		for (let k = 0; k <= 3; k++) {
			const theta = a + (k * Math.PI) / 6;
			points.push([cx + r * Math.cos(theta), y, cz + r * Math.sin(theta)]);
		}
	}
	return points;
}
export function tier(p: Painter, colour: V, low: Ring, high: Ring) {
	const a = rim(low),
		b = rim(high);
	for (let i = 0; i < a.length; i++) {
		const j = (i + 1) % a.length;
		p.panel(colour, a[i]!, b[i]!, b[j]!, a[j]!);
	}
	// A fan of quadrilaterals across each convex lid, with no coincident centre vertices.
	for (let i = 1; i < a.length - 1; i += 2) {
		p.panel(dulled(colour, 0.76), a[0]!, a[i]!, a[i + 1]!, a[i + 2]!);
		p.panel(colour, b[0]!, b[i + 2]!, b[i + 1]!, b[i]!);
	}
}
export function slab(
	p: Painter,
	colour: V,
	at: V,
	wide: number,
	long: number,
	height: number,
	corner: number,
) {
	const lower = { at, wide, long, corner };
	tier(p, colour, lower, { ...lower, at: add(at, [0, height, 0]) });
}

export function rail(p: Painter, a: V, b: V, tint: V) {
	const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.65));
	const top = (v: V, h: number): V => add(v, [0, h, 0]);
	for (let k = 0; k < n; k++) {
		const foot: V = [
			mix(a[0], b[0], k / n),
			mix(a[1], b[1], k / n),
			mix(a[2], b[2], k / n),
		];
		p.pipe(tint, foot, top(foot, 1.04), 0.046, 5);
	}
	for (const h of [0.34, 0.68, 1.04])
		p.pipe(
			h === 1.04 ? tint : steel,
			top(a, h),
			top(b, h),
			h === 1.04 ? 0.062 : 0.029,
			6,
		);
}

/** An enclosed launch or a clinker lifeboat in its cradle. */
export function launch(p: Painter, at: V, length: number, enclosed: boolean) {
	const [x, y, z] = at,
		u = length / 9;
	const line = (h: number, w: number, l: number): Ring => ({
		at: [x, y + h * u, z],
		wide: w * u,
		long: l * u,
		corner: w * u * 0.47,
	});
	const chine = line(0.22, 1.1, 6.5),
		gunwale = line(1.06, 2.21, 9);
	tier(p, enamel, chine, gunwale);
	const edge = line(1.19, 2.23, 9);
	tier(p, enclosed ? iron : teak, gunwale, edge);
	if (enclosed) {
		tier(p, orange, edge, line(1.66, 1.96, 8.51));
		tier(p, orange, line(1.66, 1.96, 8.51), line(1.95, 1.33, 7.26));
		p.box(orange, [x, y + 2 * u, z], [1.4 * u, 0.4 * u, 2 * u], 0.12 * u);
		p.box(glass, [x, y + 2.03 * u, z], [1.43 * u, 0.16 * u, 1.87 * u]);
		for (const side of both)
			for (let k = -2; k <= 2; k++)
				p.box(
					iron,
					[x + side * u, y + 1.51 * u, z + k * 1.42 * u],
					[0.128 * u, 0.24 * u, 0.49 * u],
				);
	} else {
		slab(p, teak, [x, y + 1.19 * u, z], 1.88 * u, 8.6 * u, 0.05 * u, u * 0.8);
		for (let i = -2; i <= 2; i++)
			p.box(
				bone,
				[x, y + 1.26 * u, z + i * u * 1.25],
				[1.91 * u, 0.08 * u, 0.29 * u],
			);
	}
	for (const side of both) {
		const a = z + side * length * 0.29;
		p.box(iron, [x, y + 0.15 * u, a], [1.66 * u, 0.3 * u, 0.16 * u]);
		for (const v of both)
			p.pipe(
				steel,
				[x + v * 0.6 * u, y, a],
				[x + v * 1.17 * u, y + 1.1 * u, a],
				0.12 * u,
				6,
			);
	}
}

export function surface(plan: ShipPlan, z: number) {
	const i = plan.sections.findIndex((s) => s.z >= z);
	const a = plan.sections[i - 1]!,
		b = plan.sections[i]!;
	return mix(a.top, b.top, (z - a.z) / (b.z - a.z));
}

/** Deck machinery forward of the foremast. Centre drums and their chain runs follow the sheer. */
export function groundTackle(p: Painter, plan: ShipPlan) {
	const { long, wide } = plan.asked;
	const small = plan.rig === "paddle",
		u = small ? 0.48 : Math.min(1.55, wide / 19),
		at = (t: number) => long * (t - 0.5);
	const z = at(small ? 0.894 : 0.912),
		y = surface(plan, z);
	const barrel = plan.rig === "oil" ? ochre : steel;
	if (plan.rig === "oil" || plan.rig === "balcony") {
		// Mooring winches on the broad after deck and either side of the foremast.
		for (const t of [0.048, 0.89]) {
			const a = at(t),
				b = surface(plan, a);
			for (const s of both) {
				const x = s * wide * (t > 0.5 ? 0.328 : 0.194);
				p.box(iron, [x, b + 0.31, a], [2.51, 0.82, 3.26]);
				p.pipe(
					steel,
					[x, b + 1.45, a - 1.51],
					[x, b + 1.45, a + 1.51],
					1.52,
					14,
				);
				for (const v of [-1.39, -0.24, 0.24, 1.39])
					p.pipe(
						barrel,
						[x, b + 1.45, a + v],
						[x, b + 1.45, a + v + 0.14],
						2.08,
						14,
					);
				for (const v of both)
					p.pipe(
						bone,
						[x, b + 0.52, a + v * 1.46],
						[x, b + 1.43, a + v * 1.46],
						0.48,
					);
				p.box(bone, [x - s * 1.26, b + 0.86, a], [0.79, 1.87, 1.39], 0.076);
			}
		}
	}
	for (const s of both) {
		const x = s * wide * 0.089;
		p.box(iron, [x, y + 0.15 * u, z], [2.48 * u, 0.53 * u, 2.35 * u]);
		p.pipe(
			iron,
			[x - u, y + 1.11 * u, z],
			[x + u, y + 1.11 * u, z],
			1.27 * u,
			16,
		);
		for (const v of [-1, -0.47, 0.49, 1])
			p.pipe(
				barrel,
				[x + v * u, y + 1.11 * u, z],
				[x + (v + 0.11) * u, y + 1.11 * u, z],
				1.73 * u,
				16,
			);
		const end = at(0.964),
			h = surface(plan, end),
			ex = x * 0.7;
		p.pipe(iron, [x, y + 1.62 * u, z], [ex, h + 0.22 * u, end], 0.245 * u, 7);
		p.pipe(
			steel,
			[ex, h - 0.23 * u, end],
			[ex, h + 0.27 * u, end],
			1.1 * u,
			12,
		);
		p.pipe(iron, [ex, h + 0.26 * u, end], [ex, h + 0.3 * u, end], 0.76 * u, 12);
		for (const t of [0.048, 0.875]) {
			const X = s * wide * (t < 0.5 ? 0.094 : 0.22),
				Z = at(t),
				H = surface(plan, Z);
			p.pipe(iron, [X, H - 0.1 * u, Z], [X, H + u, Z], 0.64 * u, 12);
			p.pipe(barrel, [X, H + 0.82 * u, Z], [X, H + 1.14 * u, Z], 0.93 * u, 12);
		}
	}
}

/** Framed searchlight with a hood, barrel and fork. */
export function lamp(p: Painter, [x, y, z]: V, u: number) {
	p.pipe(iron, [x, y, z], [x, y + 0.83 * u, z], 0.27 * u, 8);
	for (const s of both)
		p.pipe(
			steel,
			[x, y + 0.54 * u, z],
			[x + s * 0.47 * u, y + 1.02 * u, z],
			0.112 * u,
		);
	const barrel = (colour: V, a: number, b: number, d: number) =>
		p.pipe(colour, [x, y + u, z + a * u], [x, y + u, z + b * u], u * d, 14);
	barrel(steel, -0.36, 0.42, 0.81);
	barrel(brass, 0.34, 0.49, 0.84);
	barrel([0.77, 0.815, 0.73], 0.48, 0.51, 0.7);
}
