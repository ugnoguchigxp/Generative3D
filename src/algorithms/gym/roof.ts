/** The roof of a hall: how high it is over each place, what carries it, and how it looks from inside and from outside. */
import { away, clipped, type P, shrunk } from "../stadium/ring";
import { clamp, dot, scale, unit, type V } from "../vector";
import { type Of, toned, type Writer } from "../venue/writer";
import { coal, coverings, insideOf, iron, white } from "./looks";
import type { GymAsked } from "./values";

export type Roof = {
	/** What it is over: the walls' outer face. */
	outline: readonly P[];
	middle: P;
	/** How high its underside is over a place, and the lowest beam there. */
	at: (p: P) => number;
	under: (p: P) => number;
	eaves: number;
	top: number;
	/** How deep what carries it is, in the middle. */
	depth: number;
};
/** From one side of a shape to the other, over a line across it. */
export function spanAt(
	shape: readonly P[],
	value: number,
	along: "x" | "z" = "x",
): [number, number] | undefined {
	const [i, k] = along === "x" ? ([0, 1] as const) : ([1, 0] as const);
	const found: number[] = [];
	shape.forEach((a, n) => {
		const b = shape[(n + 1) % shape.length]!;
		if (a[k] === b[k]) return;
		const t = (value - a[k]) / (b[k] - a[k]);
		if (t >= 0 && t <= 1) found.push(a[i] + (b[i] - a[i]) * t);
	});
	return found.length > 1
		? [Math.min(...found), Math.max(...found)]
		: undefined;
}
/** A roof of the kind that is asked for, its eaves so high that what it has to clear is cleared. */
export function roofOf(
	asked: GymAsked,
	outline: readonly P[],
	/** What has to fit under it: places with how high there has to be room. */
	clears: readonly { at: P; high: number }[],
): Roof & { raised: number } {
	const xs = outline.map((p) => p[0]);
	const zs = outline.map((p) => p[1]);
	const middle: P = [
		(Math.min(...xs) + Math.max(...xs)) / 2,
		(Math.min(...zs) + Math.max(...zs)) / 2,
	];
	const half = (Math.max(...xs) - Math.min(...xs)) / 2;
	const deep = (Math.max(...zs) - Math.min(...zs)) / 2;
	const sides = outline.flatMap((a, i) => {
		const b = outline[(i + 1) % outline.length]!;
		const long = away(a, b);
		if (long < 1e-6) return [];
		const n: P = [-(b[1] - a[1]) / long, (b[0] - a[0]) / long];
		return [{ n, far: (a[0] - middle[0]) * n[0] + (a[1] - middle[1]) * n[1] }];
	});
	/** 0 in the middle, 1 at the edge. */
	const out = ([x, z]: P) =>
		sides.reduce(
			(far, side) =>
				Math.max(
					far,
					((x - middle[0]) * side.n[0] + (z - middle[1]) * side.n[1]) /
						side.far,
				),
			0,
		);
	const share = (p: P) => {
		const t = (p[0] - middle[0]) / half;
		switch (asked.roof) {
			case "gable":
				return 1 - Math.abs(t);
			case "arch":
				return 1 - t * t;
			case "pyramid":
				return 1 - out(p);
			case "dome":
				// (Its edge is level all round, whatever the outline is.)
				return 1 - out(p) ** 2;
			default:
				return 1;
		}
	};
	const flat = asked.roof === "flat";
	const span = 2 * Math.min(half, deep);
	// (Steeper than this no hall has one.)
	const rise = flat ? 0 : Math.min(asked.rise, span * 0.4);
	const depth =
		asked.frame === "timber"
			? clamp(span / 30, 0.45, 2.2)
			: clamp(span / 18, 0.7, 4);
	/** Towards the edge less is enough. */
	const own = (p: P) =>
		depth * (flat || asked.roof === "gable" ? 1 : 0.5 + 0.5 * share(p));
	// (Over the middle of the floor, which is not that of the roof where there are seats on one side only.)
	const wanted = asked.clear + own([0, 0]) - rise * share([0, 0]);
	const eaves = Math.max(
		wanted,
		...clears.map(({ at, high }) => high + own(at) - rise * share(at)),
	);
	const at = (p: P) => eaves + rise * share(p);
	return {
		outline,
		middle,
		at,
		under: (p) => at(p) - own(p),
		eaves: flat ? eaves : Math.min(...outline.map(at)),
		top: at(middle),
		depth,
		raised: eaves - wanted,
	};
}

/** Which way a roof looks, over a place. */
function normal(roof: Roof, [x, z]: P): V {
	const h = 0.05;
	const dx = (roof.at([x + h, z]) - roof.at([x - h, z])) / (2 * h);
	const dz = (roof.at([x, z + h]) - roof.at([x, z - h])) / (2 * h);
	const long = Math.hypot(dx, 1, dz);
	return [-dx / long, 1 / long, -dz / long];
}
/** Which way a piece of a round roof looks at its corners, so that one sees no seam: but not where a steep one has a ridge. */
function looks(roof: Roof, shape: readonly P[]): V[] {
	// (Of the piece as a whole: what all its edges come to.)
	const all: [number, number, number] = [0, 0, 0];
	shape.forEach((a, i) => {
		const b = shape[(i + 1) % shape.length]!;
		const [y0, y1] = [roof.at(a), roof.at(b)];
		all[0] += (y0 - y1) * (a[1] + b[1]);
		all[1] += (a[1] - b[1]) * (a[0] + b[0]);
		all[2] += (a[0] - b[0]) * (y0 + y1);
	});
	const own = unit(scale(all, Math.sign(all[1]) || 1));
	return shape.map((p) => {
		const look = normal(roof, p);
		return dot(look, own) > 0.8 ? look : own;
	});
}
/** The roof in pieces so small that each is as good as flat, out to a line beyond the walls. */
function pieces(asked: GymAsked, roof: Roof, over: number): P[][] {
	const line = over ? shrunk(roof.outline, -over) : [...roof.outline];
	const xs = line.map((p) => p[0]);
	const zs = line.map((p) => p[1]);
	const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
	const [z0, z1] = [Math.min(...zs), Math.max(...zs)];
	const bands = (shape: P[], axis: 0 | 1, cuts: readonly number[]): P[][] =>
		cuts.slice(1).flatMap((to, i) => {
			const [plus, minus]: [P, P] = axis
				? [
						[0, 1],
						[0, -1],
					]
				: [
						[1, 0],
						[-1, 0],
					];
			const part = clipped(clipped(shape, plus, to), minus, -cuts[i]!).filter(
				(p, k, all) => away(p, all[(k + 1) % all.length]!) > 1e-4,
			);
			return part.length > 2 ? [part] : [];
		});
	const even = (a: number, b: number, n: number) =>
		Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
	switch (asked.roof) {
		case "flat":
			return [line];
		case "gable":
			return bands(line, 0, [x0, roof.middle[0], x1]);
		case "arch":
			return bands(line, 0, even(x0, x1, 14));
		case "pyramid":
			return line.map((a, i) => [a, line[(i + 1) % line.length]!, roof.middle]);
		default:
			return bands(line, 0, even(x0, x1, 12)).flatMap((part) =>
				bands(part, 1, even(z0, z1, 12)),
			);
	}
}
const THICK = 0.35;
export function drawRoof(out: Writer, asked: GymAsked, roof: Roof) {
	const round = asked.roof === "arch" || asked.roof === "dome";
	const over = asked.roof === "flat" ? 0 : asked.kind === "octagon" ? 2.4 : 0.9;
	const cover = coverings[asked.cover];
	const { under } = insideOf(asked);
	const lift = (shape: readonly P[], by: number) =>
		shape.map((p): V => [p[0], roof.at(p) + by, p[1]]);
	for (const shape of pieces(asked, roof, 0))
		out.face(
			lift(shape, 0),
			[0, -1, 0],
			under,
			round
				? looks(roof, shape).map(([x, y, z]): V => [-x, -y, -z])
				: undefined,
		);
	for (const shape of pieces(asked, roof, over))
		out.face(
			lift(shape, THICK),
			[0, 1, 0],
			cover,
			round ? looks(roof, shape) : undefined,
		);
	// The edge, and what one sees of its underside from the ground.
	const inner = [...roof.outline];
	const outer = over ? shrunk(roof.outline, -over) : inner;
	const high = asked.roof === "flat" ? THICK + 0.9 : THICK;
	const edge = toned(cover, 0.82);
	const thick =
		0.3 /
		Math.min(
			...[0, 1].map((k) =>
				Math.max(...inner.map((p) => Math.abs(p[k]! - roof.middle[k]!))),
			),
		);
	const within = ([x, z]: P): P => [
		x + (roof.middle[0] - x) * thick,
		z + (roof.middle[1] - z) * thick,
	];
	outer.forEach((a, i) => {
		const b = outer[(i + 1) % outer.length]!;
		const cuts = [0, ...bends(asked, roof, a, b), 1];
		for (let k = 1; k < cuts.length; k++) {
			const spot = (t: number): P => [
				a[0] + (b[0] - a[0]) * t,
				a[1] + (b[1] - a[1]) * t,
			];
			const [p, q] = [spot(cuts[k - 1]!), spot(cuts[k]!)];
			const low = (r: P): V => [
				r[0],
				roof.at(r) - (asked.roof === "flat" ? 0 : 0.1),
				r[1],
			];
			const up = (r: P): V => [r[0], roof.at(r) + high, r[1]];
			out.face(
				[low(p), low(q), up(q), up(p)],
				[b[1] - a[1] ? -(b[1] - a[1]) : 0, 0, b[0] - a[0]],
				edge,
			);
			// (Round a flat one the wall goes on above it, as thick as this.)
			if (asked.roof === "flat") {
				const [c, d] = [within(p), within(q)];
				const foot = (r: P): V => [r[0], roof.at(r) + THICK, r[1]];
				out.face([up(p), up(q), up(d), up(c)], [0, 1, 0], edge);
				out.face(
					[foot(c), foot(d), up(d), up(c)],
					[b[1] - a[1], 0, -(b[0] - a[0])],
					edge,
				);
			}
		}
	});
	if (over && inner.length === outer.length)
		inner.forEach((a, i) => {
			const j = (i + 1) % inner.length;
			const [b, c, d] = [inner[j]!, outer[j]!, outer[i]!];
			const cuts = [0, ...bends(asked, roof, a, b), 1];
			for (let k = 1; k < cuts.length; k++) {
				const mix = (p: P, q: P, t: number): V => {
					const r: P = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
					return [r[0], roof.at(r) - 0.1, r[1]];
				};
				const [s, t] = [cuts[k - 1]!, cuts[k]!];
				out.face(
					[mix(a, b, s), mix(a, b, t), mix(d, c, t), mix(d, c, s)],
					[0, -1, 0],
					toned(white, 0.9),
				);
			}
		});
	frames(out, asked, roof);
}
/** Where a roof bends over an edge between two places: shares of the way. */
export function bends(asked: GymAsked, roof: Roof, a: P, b: P): number[] {
	const wide = b[0] - a[0];
	if (Math.abs(wide) < 0.5) return [];
	if (asked.roof === "gable") {
		const t = (roof.middle[0] - a[0]) / wide;
		return t > 0.001 && t < 0.999 ? [t] : [];
	}
	if (asked.roof !== "arch" && asked.roof !== "dome") return [];
	const many = Math.max(2, Math.round(away(a, b) / 4));
	return Array.from({ length: many - 1 }, (_, i) => (i + 1) / many);
}

/** A girder that follows a line under the roof: two chords and the ties between them, or one beam of wood. */
function girder(
	out: Writer,
	asked: GymAsked,
	roof: Roof,
	a: P,
	b: P,
	/** The lesser ones go across the great ones, and have fewer ties. */
	size: number,
) {
	const long = away(a, b);
	if (long < 2) return;
	const dark = asked.inside === "dark";
	const wood = asked.frame === "timber";
	const depth = (p: P) => roof.at(p) - roof.under(p);
	const many = Math.max(2, Math.round(long / clamp(roof.depth * 1.25, 1.1, 4)));
	const n = Math.max(2, many + (many % 2));
	const spots = Array.from({ length: n + 1 }, (_, i): P => [
		a[0] + ((b[0] - a[0]) * i) / n,
		a[1] + ((b[1] - a[1]) * i) / n,
	]);
	const d: P = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
	const side: P = [-d[1], d[0]];
	if (wood) {
		const of: Of = ["wood", [0.7, 0.55, 0.38]];
		const w = clamp(roof.depth * 0.26, 0.14, 0.4) * size;
		const put = (p: P, s: number, y: number): V => [
			p[0] + side[0] * s * w,
			y,
			p[1] + side[1] * s * w,
		];
		for (let i = 1; i < spots.length; i++) {
			const [p, q] = [spots[i - 1]!, spots[i]!];
			const [pt, qt] = [roof.at(p) - 0.04, roof.at(q) - 0.04];
			const [pl, ql] = [
				roof.at(p) - depth(p) * size,
				roof.at(q) - depth(q) * size,
			];
			for (const s of [1, -1])
				out.face(
					[put(p, s, pl), put(q, s, ql), put(q, s, qt), put(p, s, pt)],
					[side[0] * s, 0, side[1] * s],
					of,
				);
			out.face(
				[put(p, -1, pl), put(q, -1, ql), put(q, 1, ql), put(p, 1, pl)],
				[0, -1, 0],
				toned(of, 0.86),
			);
		}
		return;
	}
	const of: Of = dark ? coal : toned(iron, 1.12);
	const thick = clamp(roof.depth * 0.05, 0.05, 0.15) * size;
	const top = (p: P): V => [p[0], roof.at(p) - thick - 0.03, p[1]];
	const low = (p: P): V => [p[0], roof.at(p) - depth(p) * size, p[1]];
	const ends = asked.roof === "flat";
	for (let i = 1; i < spots.length; i++) {
		const [p, q] = [spots[i - 1]!, spots[i]!];
		out.rod(top(p), top(q), thick, of, 4, false);
		out.rod(low(p), low(q), thick, of, 4, false);
		// A zigzag: up to the middle and down again.
		const [from, to] = i % 2 ? [low(p), top(q)] : [top(p), low(q)];
		out.rod(from, to, thick * 0.62, of, 4, false);
		if (size === 1 && i < spots.length - 1 && i % 2)
			out.rod(low(q), top(q), thick * 0.5, of, 4, false);
	}
	if (ends || size === 1)
		for (const p of [spots[0]!, spots.at(-1)!])
			out.rod(low(p), top(p), thick, of, 4, false);
}
/** All that carries the roof. */
function frames(out: Writer, asked: GymAsked, roof: Roof) {
	const line = shrunk(roof.outline, 0.3);
	const zs = line.map((p) => p[1]);
	const xs = line.map((p) => p[0]);
	const [z0, z1] = [Math.min(...zs), Math.max(...zs)];
	const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
	if (asked.roof === "pyramid") {
		// Ribs from the corners and the middles of the sides to a ring under the point.
		const spots = line.flatMap((a, i): P[] => {
			const b = line[(i + 1) % line.length]!;
			const many = Math.max(1, Math.round(away(a, b) / (asked.bay * 1.3)));
			return Array.from({ length: many }, (_, k) => [
				a[0] + ((b[0] - a[0]) * k) / many,
				a[1] + ((b[1] - a[1]) * k) / many,
			]);
		});
		const mix = (p: P, t: number): P => [
			roof.middle[0] + (p[0] - roof.middle[0]) * t,
			roof.middle[1] + (p[1] - roof.middle[1]) * t,
		];
		for (const p of spots) girder(out, asked, roof, p, mix(p, 0.08), 1);
		for (const t of [0.08, 0.36, 0.68])
			line.forEach((p, i) =>
				girder(
					out,
					asked,
					roof,
					mix(p, t),
					mix(line[(i + 1) % line.length]!, t),
					t < 0.1 ? 1 : 0.55,
				),
			);
		return;
	}
	const many = Math.max(2, Math.round((z1 - z0) / asked.bay));
	for (let i = 0; i <= many; i++) {
		const z = z0 + ((z1 - z0) * i) / many;
		const span = spanAt(line, clamp(z, z0 + 0.02, z1 - 0.02));
		if (span) girder(out, asked, roof, [span[0], z], [span[1], z], 1);
	}
	// Lighter ones along the hall, and between them the bars that the sheets lie on.
	const wide = x1 - x0;
	const ties = wide > 45 ? 4 : wide > 24 ? 2 : 0;
	for (let i = 1; i <= ties; i++) {
		const x = x0 + (wide * i) / (ties + 1);
		const span = spanAt(line, x, "z");
		if (span) girder(out, asked, roof, [x, span[0]], [x, span[1]], 0.5);
	}
	if (asked.frame === "timber" || wide > 60) return;
	const rows = Math.round(wide / 3);
	const bar: Of = toned(insideOf(asked).under, 0.8);
	for (let i = 1; i < rows; i++) {
		const x = x0 + (wide * i) / rows;
		const span = spanAt(line, x, "z");
		const y = roof.at([x, roof.middle[1]]);
		if (span && asked.roof !== "dome")
			out.box(
				[x - 0.05, y - 0.16, span[0]],
				[x + 0.05, y, span[1]],
				bar,
				"tbf",
			);
	}
}
