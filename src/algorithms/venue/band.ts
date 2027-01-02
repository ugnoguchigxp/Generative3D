/**
 * All that people sit on is a band: strips side by side outward from a curve, each at its own height, as far as the walls
 * let them. The floor's rows are one, a gallery is one that hangs, and the seats round a stage are one cut into blocks.
 */
import { mix, type V } from "../vector";
import { type Curve, type Outline, type P } from "./outline";
import { type Of, type Where, type Writer, facing } from "./writer";

/** From one distance off the curve to another; `low` and `high`: how high it lies at the one and at the other. */
export type Strip = {
	from: number;
	to: number;
	low: number;
	high: number;
	use: "row" | "walk" | "boxes" | "stand";
	/** Its front is a wall so high, that is climbed only in the aisles. */
	jump?: number;
};
export type Aisle = { u: number; from: number };
/** So much of the curve with strips of its own. */
export type Sector = {
	from: number;
	to: number;
	strips: Strip[];
	/** The floor before its first strip. */
	foot: number;
	/** Where on the curve the aisles go up through it, and from which strip on. */
	aisles: Aisle[];
};
/** What is left of a strip before the wall is no strip, if one could not walk along it: the one before it goes on to there. */
export const LEAST = 0.8;
/** How far floors go into the walls. */
const INTO = 0.1;
export const AISLE = 1.1;
export const STEP = 0.19;

export type Band = {
	name: string;
	curve: Curve;
	walls: Outline;
	/** From each corner of the curve to the wall. */
	reach: number[];
	sectors: Sector[];
	/** How thick it hangs; what has none stands on the ground. */
	thick?: number;
	closed: boolean;
};
export const bandOf = (
	own: Pick<Band, "name" | "curve" | "walls" | "sectors" | "thick"> & {
		closed?: boolean;
	},
): Band => ({
	closed: false,
	...own,
	reach: own.curve.points.map((p, i) =>
		own.walls.reach(p[0], p[1], own.curve.outs[i]!),
	),
});
export const sectorAt = ({ sectors }: Band, u: number) =>
	sectors.find((s) => u >= s.from && u < s.to) ?? sectors.at(-1)!;
/** The number of the last strip there is between corner `i` of the curve and the next; -1 where there is none. */
export function lastStrip(band: Band, i: number) {
	const { strips } = sectorAt(band, i);
	const reach = Math.min(band.reach[i]!, band.reach[i + 1]!);
	return strips.findLastIndex((s) => reach >= s.from + LEAST);
}
const heightIn = (strip: Strip, off: number) =>
	mix(
		strip.low,
		strip.high,
		Math.min(1, Math.max(0, (off - strip.from) / (strip.to - strip.from))),
	);
/** Which strip a place lies on, and how high that is; nothing beside the band. */
export function stripAt(band: Band, p: P) {
	const on = band.curve.under(p);
	if (!on || on.off < 0) return undefined;
	const i = Math.min(Math.floor(on.u), band.curve.last - 1);
	const last = lastStrip(band, i);
	if (
		on.off >
		band.walls.reach(...band.curve.at(on.u).at, band.curve.at(on.u).out) + 0.02
	)
		return undefined;
	const sector = sectorAt(band, on.u);
	const k = sector.strips.findLastIndex(
		(s, n) => n <= last && on.off >= s.from - 1e-6,
	);
	if (k < 0) return undefined;
	return { ...on, k, sector, y: heightIn(sector.strips[k]!, on.off) };
}

/** How high the underside of a gallery is, `off` metres from its front. */
export function under(band: Band, sector: Sector, off: number) {
	const { strips } = sector;
	const thick = band.thick ?? 0;
	const k = Math.max(
		0,
		strips.findLastIndex((s) => off >= s.from),
	);
	const strip = strips[k]!;
	const from = strips[Math.max(0, k - 1)]!.high;
	return (
		mix(
			from,
			strip.high,
			Math.min(1, (off - strip.from) / (strip.to - strip.from)),
		) - thick
	);
}

/**
 * How high each strip lies, so that whoever sits there sees `over` metres past the eyes in the row before, down to a
 * place at height `focus`. Eyes are 1.15 m above the floor of a row, and nobody climbs more than 0.45 m from row to row.
 * As long as it rises gently the floor slopes; from there on it has steps.
 */
export const EYE = 1.15;
export function raked(
	strips: readonly Omit<Strip, "low" | "high">[],
	from: number,
	{
		over,
		focus,
		away,
		level = false,
		up = 0.45,
	}: {
		over: number;
		focus: number;
		away: (off: number) => number;
		level?: boolean;
		up?: number;
	},
): Strip[] {
	let y = from;
	let eye: { y: number; away: number } | undefined;
	let stepped = false;
	return strips.map((strip, k) => {
		const off = strip.from + 0.55 * (strip.to - strip.from);
		const far = away(off);
		let rise = 0;
		if (strip.jump) [rise, stepped] = [strip.jump, true];
		else if (strip.use === "row" && eye) {
			const wanted = focus + ((eye.y + over - focus) * far) / eye.away;
			rise = Math.min(up, Math.max(0, wanted - EYE - y));
		}
		if (level) rise = 0;
		if (rise > 0.1 * (strip.to - strip.from)) stepped = true;
		// (Whole centimetres, as it would be built.)
		rise = Math.round(rise * 100) / 100;
		const low = stepped || !k ? y + rise : y;
		y += rise;
		if (strip.use === "row") eye = { y: y + EYE, away: far };
		return { ...strip, low, high: y };
	});
}

export type Looks = {
	tread: Of;
	riser: Of;
	soffit: Of;
	rail: Of;
	cap: Of;
};
export const RAIL = 0.8;
/** The floors of a band, their fronts, and its walls towards what lies lower. */
export function drawBand(
	out: Writer,
	band: Band,
	looks: Looks,
	{ bare = false }: { bare?: boolean } = {},
) {
	const { curve, reach, closed } = band;
	const at = (i: number, off: number, y: number): V => {
		const [p, o] = [curve.points[i]!, curve.outs[i]!];
		return [p[0] + o[0] * off, y, p[1] + o[1] * off];
	};
	const round = (i: number, s: 1 | -1): V => {
		const o = curve.outs[i]!;
		return [o[0] * s, 0, o[1] * s];
	};
	for (let i = 0; i < curve.last; i++) {
		const { strips, foot } = sectorAt(band, i);
		const last = lastStrip(band, i);
		const o = curve.outs[i]!;
		for (let k = 0; k <= last; k++) {
			const strip = strips[k]!;
			const end = (j: number) => (k === last ? reach[j]! + INTO : strip.to);
			// (What lies on the ground is drawn with the ground.)
			if (band.thick || strip.low > 0.004 || strip.high > 0.004)
				out.face(
					[
						at(i, strip.from, strip.low),
						at(i + 1, strip.from, strip.low),
						at(i + 1, end(i + 1), strip.high),
						at(i, end(i), strip.high),
					],
					[0, 1, 0],
					looks.tread,
				);
			const before = k ? strips[k - 1]!.high : foot;
			if (strip.low - before > 0.004 && (k || !band.thick))
				out.face(
					[
						at(i, strip.from, before),
						at(i + 1, strip.from, before),
						at(i + 1, strip.from, strip.low),
						at(i, strip.from, strip.low),
					],
					[-o[0], 0, -o[1]],
					k ? looks.riser : looks.rail,
					[round(i, -1), round(i + 1, -1), round(i + 1, -1), round(i, -1)],
				);
			if (band.thick) {
				const sector = sectorAt(band, i);
				out.face(
					[
						at(i, strip.from, under(band, sector, strip.from)),
						at(i + 1, strip.from, under(band, sector, strip.from)),
						at(i + 1, end(i + 1), under(band, sector, end(i + 1))),
						at(i, end(i), under(band, sector, end(i))),
					],
					[0, -1, 0],
					looks.soffit,
				);
			}
		}
	}
	// Where strips begin, end or change along the curve: upright faces, along the way outward.
	for (let i = 0; i <= curve.last; i++) {
		if (closed && i === curve.last) continue;
		const sides = [
			i ? i - 1 : closed ? curve.last - 1 : -1,
			i < curve.last ? i : -1,
		];
		const [a, b] = sides.map((j) =>
			j < 0
				? undefined
				: {
						sector: sectorAt(band, j),
						strips: sectorAt(band, j).strips.slice(0, lastStrip(band, j) + 1),
					},
		);
		if (!a || !b) {
			const own = (a ?? b)!;
			if (!own.strips.length || reach[i]! < LEAST) continue;
			const way = a ? 1 : -1;
			endOf(out, band, i, own.sector, own.strips, way, looks);
			continue;
		}
		const same = a.sector === b.sector && a.strips.length === b.strips.length;
		if (same) continue;
		const cuts = [
			...new Set([...a.strips, ...b.strips].flatMap((s) => [s.from, s.to])),
		]
			.concat(reach[i]!)
			.filter((d) => d <= reach[i]! + 1e-6)
			.toSorted((x, y) => x - y);
		const heightOf = (own: typeof a, d: number) => {
			const strip = own.strips.findLast((s) => d >= s.from);
			return strip
				? { y: heightIn(strip, d), use: strip.use }
				: {
						y: band.thick ? Number.NaN : own.sector.foot,
						use: "walk" as const,
					};
		};
		const o = curve.outs[i]!;
		const along: V = [-o[1], 0, o[0]];
		for (let k = 1; k < cuts.length; k++) {
			const [d0, d1] = [cuts[k - 1]!, cuts[k]!];
			if (d1 - d0 < 0.01) continue;
			const middle = (d0 + d1) / 2;
			const [l, r] = [heightOf(a, middle), heightOf(b, middle)];
			if (!(Math.abs(l.y - r.y) > 0.004)) continue;
			const [low, high] = [Math.min(l.y, r.y), Math.max(l.y, r.y)];
			const s = l.y > r.y ? 1 : -1;
			out.face(
				[at(i, d0, low), at(i, d1, low), at(i, d1, high), at(i, d0, high)],
				[along[0] * s, 0, along[2] * s],
				looks.riser,
			);
			if (a.sector !== b.sector && !bare)
				partition(out, at(i, d0, 0), at(i, d1, 0), low, high + RAIL, looks);
		}
	}
}
/** A low wall between two places. */
function partition(
	out: Writer,
	a: V,
	b: V,
	low: number,
	high: number,
	looks: Looks,
) {
	const long = Math.hypot(b[0] - a[0], b[2] - a[2]);
	const where: Where = {
		at: [a[0], 0, a[2]],
		turn: facing([b[0] - a[0], b[2] - a[2]]),
	};
	out.block(where, [-0.06, low, 0], [0.06, high, long], looks.rail, "dbf");
	out.block(
		where,
		[-0.09, high, 0],
		[0.09, high + 0.04, long],
		looks.cap,
		"bf",
	);
}
/** The end of a band that stops short of a wall. */
function endOf(
	out: Writer,
	band: Band,
	i: number,
	sector: Sector,
	strips: readonly Strip[],
	way: 1 | -1,
	looks: Looks,
) {
	const [p, o] = [band.curve.points[i]!, band.curve.outs[i]!];
	const along: P = [-o[1] * way, o[0] * way];
	// Nothing is seen of an end that lies in a wall.
	if (band.walls.reach(p[0] + o[0] * 0.2, p[1] + o[1] * 0.2, along) < 0.05)
		return;
	const at = (off: number, y: number): V => [
		p[0] + o[0] * off,
		y,
		p[1] + o[1] * off,
	];
	const reach = band.reach[i]! + INTO;
	strips.forEach((strip, k) => {
		const to = k === strips.length - 1 ? reach : strip.to;
		const low = (off: number) =>
			band.thick ? under(band, sector, off) : sector.foot;
		out.face(
			[
				at(strip.from, low(strip.from)),
				at(to, low(to)),
				at(to, strip.high),
				at(strip.from, strip.low),
			],
			[along[0], 0, along[1]],
			looks.rail,
		);
		partition(
			out,
			at(strip.from, 0),
			at(to, 0),
			strip.high,
			strip.high + RAIL + 0.1,
			looks,
		);
	});
}

/** A wall along the curve, `off` metres from it, between two places on it: the front of a gallery, or of a block. */
export function parapet(
	out: Writer,
	{ curve }: Pick<Band, "curve">,
	[from, to]: readonly [number, number],
	off: number,
	[low, high]: readonly [number, number],
	looks: Pick<Looks, "rail" | "cap">,
	{ thick = 0.12, bulge = 0 }: { thick?: number; bulge?: number } = {},
) {
	const line = curve.between(from, to, off);
	const p = (
		{ at, out: o }: (typeof line)[number],
		by: number,
		y: number,
	): V => [at[0] + o[0] * by, y, at[1] + o[1] * by];
	// Its outer side, from below: straight, or swelling as those of the old houses do.
	const side: readonly [number, number][] = bulge
		? [
				[-thick, low],
				[-thick - bulge * 0.8, low + (high - low) * 0.3],
				[-thick - bulge, low + (high - low) * 0.55],
				[-thick - bulge * 0.3, low + (high - low) * 0.88],
				[-thick, high],
			]
		: [
				[-thick, low],
				[-thick, high],
			];
	for (let i = 1; i < line.length; i++) {
		const [a, b] = [line[i - 1]!, line[i]!];
		const [n, m] = [a.out, b.out];
		for (let k = 1; k < side.length; k++) {
			const [[d0, y0], [d1, y1]] = [side[k - 1]!, side[k]!];
			out.face(
				[p(a, d0, y0), p(b, d0, y0), p(b, d1, y1), p(a, d1, y1)],
				[-n[0], 0, -n[1]],
				looks.rail,
				bulge
					? undefined
					: [
							[-n[0], 0, -n[1]],
							[-m[0], 0, -m[1]],
							[-m[0], 0, -m[1]],
							[-n[0], 0, -n[1]],
						],
			);
		}
		out.face(
			[p(a, 0, low), p(b, 0, low), p(b, 0, high), p(a, 0, high)],
			[n[0], 0, n[1]],
			looks.rail,
		);
		out.face(
			[p(a, -thick, low), p(b, -thick, low), p(b, 0, low), p(a, 0, low)],
			[0, -1, 0],
			looks.rail,
		);
		const [d0, d1, y] = [-thick - 0.03, 0.03, high + 0.05];
		out.face(
			[p(a, d0, y), p(b, d0, y), p(b, d1, y), p(a, d1, y)],
			[0, 1, 0],
			looks.cap,
		);
		out.face(
			[p(a, d0, high), p(b, d0, high), p(b, d0, y), p(a, d0, y)],
			[-n[0], 0, -n[1]],
			looks.cap,
		);
		out.face(
			[p(a, d1, high), p(b, d1, high), p(b, d1, y), p(a, d1, y)],
			[n[0], 0, n[1]],
			looks.cap,
		);
	}
	for (const [end, s] of [
		[line[0]!, -1],
		[line.at(-1)!, 1],
	] as const)
		out.face(
			[
				p(end, -thick, low),
				p(end, 0, low),
				p(end, 0, high + 0.05),
				p(end, -thick, high + 0.05),
			],
			[-end.out[1] * s, 0, end.out[0] * s],
			looks.rail,
		);
}
