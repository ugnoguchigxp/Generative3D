/** What is overhead: roofs that reach out over the stands, an arch or pylons that hold them, and whole domes. */
import type { V } from "../vector";
import { truss } from "../venue/rig";
import { facing, type Of, toned, type Writer } from "../venue/writer";
import { partings } from "./decks";
import type { Field } from "./field";
import { chalk, iron, lamp, pane, sheet } from "./looks";
import type { P } from "./ring";
import type { Region, RegionName } from "./stands";
import { across, type Edge, type Span } from "./strips";
import type { StadiumAsked } from "./values";

/** The roof over one side: its back edge, its inner edge, and how high it is between, all along. */
export type Canopy = {
	region: Region;
	from: number;
	to: number;
	back: number;
	inner: number;
	/** At the back, without its swell. */
	high: number;
	slope: number;
};
export type Dome = {
	middle: number;
	half: number;
	round: number;
	top: number;
	rim: number;
	lean: number;
};
export type Roof = { canopies: Canopy[]; dome?: Dome };

const over: Record<StadiumAsked["roofOver"], readonly RegionName[]> = {
	main: ["main"],
	sides: ["main", "side", "left", "right"],
	far: ["far"],
	all: ["main", "side", "left", "right", "far", "near"],
};
const domed = (asked: StadiumAsked) =>
	asked.roof === "air" || asked.roof === "leaves";
export function roofOf(
	asked: StadiumAsked,
	{ ring }: Field,
	regions: readonly Region[],
	tell: (what: string, there: number | string, why: string) => void,
): Roof {
	if (asked.roof === "none") return { canopies: [] };
	if (domed(asked)) {
		const far = Math.max(...regions.map(({ outer }) => outer), 20) + 1.5;
		const line = ring.line(far);
		const [low, high] = [
			Math.min(...line.map((p) => p[1])),
			Math.max(...line.map((p) => p[1])),
		];
		const n = asked.round;
		// Its middle lies where it has to be least wide, and it is as wide as all that stands under it.
		const needed = (middle: number) =>
			Math.max(
				...line.map(
					([x, z]) => (Math.abs(x) ** n + Math.abs(z - middle) ** n) ** (1 / n),
				),
			);
		let middle = (low + high) / 2;
		for (let z = middle - 20; z < middle + 20; z += 0.5)
			if (needed(z) < needed(middle) - 1e-9) middle = z;
		const needs = needed(middle);
		let half = asked.shellWide / 2;
		if (needs > half + 1e-6) {
			half = Math.ceil(needs);
			tell(
				"shellWide",
				half * 2,
				"the stands would reach through the walls of the dome",
			);
		}
		const dome = {
			middle,
			half,
			round: n,
			top: asked.top,
			rim: asked.rim,
			lean: asked.lean,
		};
		// The heads of those in the highest row, and two metres over them.
		let lacks = 0;
		for (const region of regions)
			for (const u of ring.stations(region.from, region.to, 0.2)) {
				const { at } = ring.at(u, region.back);
				lacks = Math.max(lacks, region.high + 4 - domeAt(dome, at));
			}
		if (lacks > 0.05) {
			dome.rim += Math.ceil(lacks);
			if (dome.top < dome.rim + 12) dome.top = dome.rim + 12;
			tell("rim", dome.rim, "the highest row would touch the roof");
		}
		return { canopies: [], dome };
	}
	const covered = regions.filter(({ name }) =>
		over[asked.roof === "canopy" ? asked.roofOver : "all"].includes(name),
	);
	const whole = asked.roof !== "canopy";
	const high = Math.max(...covered.map((it) => it.high)) + 6;
	const back = Math.max(...covered.map(({ outer }) => outer));
	const deep = Math.max(...covered.map((it) => it.back));
	return {
		canopies: covered.map((region) => {
			const end = whole ? back : region.back + 0.4;
			const reach = whole ? deep : region.back;
			return {
				region,
				from: region.decks.at(-1)!.from,
				to: region.decks.at(-1)!.to,
				back: end,
				inner: Math.max(
					-Math.min(6, asked.side - 2),
					reach * (1 - asked.cover),
				),
				high: whole ? high : region.high + (region.back > 20 ? 5.5 : 3.6),
				slope: asked.slope,
			};
		}),
	};
}
/** How high a canopy is over a place. */
export function canopyAt(
	asked: StadiumAsked,
	{ from, to, back, high, slope }: Canopy,
	u: number,
	off: number,
) {
	const t = ((u - from) / (to - from)) * 2 - 1;
	return high + slope * (back - off) + asked.swell * (1 - t * t);
}
const between = (dome: Dome, [x, z]: P) =>
	(Math.abs(x) ** dome.round + Math.abs(z - dome.middle) ** dome.round) **
		(1 / dome.round) /
	dome.half;
/** The edge of a dome in that direction. */
const rimAt = (dome: Dome, z: number) =>
	dome.rim + (dome.lean * (z - dome.middle)) / (2 * dome.half);
export const domeAt = (dome: Dome, p: P) => {
	const t = between(dome, p);
	const edge = rimAt(dome, p[1]);
	return t >= 1 ? edge : edge + (dome.top - edge) * (1 - t ** 2.1);
};

export function drawCanopies(
	out: Writer,
	asked: StadiumAsked,
	{ ring }: Field,
	{ canopies }: Roof,
) {
	const skin: Of =
		asked.finish === "brick" || asked.finish === "ivy"
			? ["metal", [0.5, 0.56, 0.55]]
			: ["metal", [0.78, 0.79, 0.79]];
	const below: Of = ["metal", [0.58, 0.59, 0.6]];
	const fine = asked.detail === "fine";
	for (const one of canopies) {
		if (fine) ribs(out, asked, ring, one);
		const span: Span = [one.from, one.to];
		const folds = asked.folds > 0;
		const us = folds
			? partings(ring, span, one.back, 4.5)
			: asked.swell > 0
				? partings(ring, span, one.back, 7).flatMap((u, i, all) =>
						i ? ring.stations(all[i - 1]!, u, 0.085).slice(1) : [u],
					)
				: ring.stations(one.from, one.to);
		const y = (i: number, off: number) =>
			canopyAt(asked, one, us[i]!, off) +
			(folds && i % 2 ? asked.folds * 0.5 : folds ? -asked.folds * 0.5 : 0);
		const p = (i: number, off: number, by = 0): V => {
			const { at } = ring.at(us[i]!, off);
			return [at[0], y(i, off) + by, at[1]];
		};
		const thick = folds ? 0.15 : 0.5;
		for (let i = 1; i < us.length; i++) {
			const n = ring.at((us[i - 1]! + us[i]!) / 2, 0).out;
			// (Near its edge a great roof lets the light through.)
			const clear =
				fine && asked.roof !== "canopy"
					? one.inner + (one.back - one.inner) * 0.2
					: one.inner;
			for (const [a, b, of] of [
				[one.inner, clear, ["film", [0.8, 0.84, 0.86]]],
				[clear, one.back, fine && i % 2 ? toned(skin, 0.96) : skin],
			] as const)
				out.face([p(i - 1, a), p(i, a), p(i, b), p(i - 1, b)], [0, 1, 0], of);
			out.face(
				[
					p(i - 1, one.inner, -thick),
					p(i, one.inner, -thick),
					p(i, one.back, -thick),
					p(i - 1, one.back, -thick),
				],
				[0, -1, 0],
				below,
			);
			out.face(
				[
					p(i - 1, one.inner, -thick * 1.6),
					p(i, one.inner, -thick * 1.6),
					p(i, one.inner, 0.1),
					p(i - 1, one.inner, 0.1),
				],
				[-n[0], 0, -n[1]],
				chalk,
			);
			out.face(
				[
					p(i - 1, one.back, -thick),
					p(i, one.back, -thick),
					p(i, one.back),
					p(i - 1, one.back),
				],
				[n[0], 0, n[1]],
				skin,
			);
		}
		for (const [i, s] of [
			[0, -1],
			[us.length - 1, 1],
		] as const) {
			const edges: Edge[] = [
				[one.inner, y(i, one.inner) - thick],
				[one.back, y(i, one.back) - thick],
				[one.back, y(i, one.back)],
				[one.inner, y(i, one.inner)],
			];
			across(out, ring, us[i]!, s, edges, skin);
		}
		// Beams beneath, from the posts at the back to the edge, thinner as they go; lights along the edge.
		const foot = one.region.high;
		for (const u of partings(
			ring,
			span,
			one.back,
			asked.roof === "canopy" && one.back < 30 ? 9 : 12,
		)) {
			const { out: way } = ring.at(u, 0);
			const [a, b] = [
				ring.at(u, one.back - 0.6).at,
				ring.at(u, one.inner + 0.5).at,
			];
			const [h, k] = [
				canopyAt(asked, one, u, one.back - 0.6),
				canopyAt(asked, one, u, one.inner + 0.5),
			];
			const low = asked.folds * 0.5 + thick;
			const big = Math.min(3, (one.back - one.inner) * 0.06 + 0.5);
			const [x, z] = [way[1] * 0.14, -way[0] * 0.14];
			for (const s of [1, -1])
				out.face(
					[
						[a[0] + s * x, h - low, a[1] + s * z],
						[b[0] + s * x, k - low, b[1] + s * z],
						[b[0] + s * x, k - low - 0.25, b[1] + s * z],
						[a[0] + s * x, h - low - big, a[1] + s * z],
					],
					[s * x, 0, s * z],
					iron,
				);
			out.face(
				[
					[a[0] + x, h - low - big, a[1] + z],
					[a[0] - x, h - low - big, a[1] - z],
					[b[0] - x, k - low - 0.25, b[1] - z],
					[b[0] + x, k - low - 0.25, b[1] + z],
				],
				[0, -1, 0],
				iron,
			);
			const post = ring.at(
				u,
				Math.min(one.back - 0.6, one.region.back + 0.1),
			).at;
			out.rod(
				[post[0], foot, post[1]],
				[post[0], canopyAt(asked, one, u, one.back) - low, post[1]],
				0.22,
				iron,
				8,
				false,
			);
			if (!asked.towers || asked.roof !== "canopy") {
				const at: V = [b[0], k - low - 0.6, b[1]];
				out.block(
					{ at, turn: facing([-way[0], -way[1]]) },
					[-2.2, -0.3, 0],
					[2.2, 0.3, 0.3],
					iron,
					"f",
				);
				out.block(
					{ at, turn: facing([-way[0], -way[1]]) },
					[-2.1, -0.24, 0.3],
					[2.1, 0.24, 0.34],
					lamp,
					"b",
				);
			}
		}
	}
	if (!canopies.length) return;
	if (asked.roof === "arch") arch(out, asked, ring, canopies);
	if (asked.roof === "pylons") pylons(out, asked, ring, canopies);
}
type RingLike = Field["ring"];
/** A bar that is seen from above only (1), or only from beneath (-1): two sides that meet there. */
function spar(out: Writer, a: V, b: V, radius: number, of: Of, way: 1 | -1) {
	const long = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
	const [x, z] = [(b[2] - a[2]) / long, -(b[0] - a[0]) / long];
	const p = (at: V, s: number): V => [
		at[0] + s * x * radius * 0.87,
		at[1] + way * radius * (s ? -0.5 : 1),
		at[2] + s * z * radius * 0.87,
	];
	for (const s of [1, -1])
		out.face(
			[p(a, 0), p(b, 0), p(b, s), p(a, s)],
			[s * x, way * 0.4, s * z],
			of,
		);
}
/** Seams on top of a canopy, rails from beam to beam beneath it with ties across, and a way for who looks after the lamps. */
function ribs(out: Writer, asked: StadiumAsked, ring: RingLike, one: Canopy) {
	const span: Span = [one.from, one.to];
	const p = (u: number, off: number, by: number): V => {
		const { at } = ring.at(u, off);
		return [at[0], canopyAt(asked, one, u, off) + by, at[1]];
	};
	if (!asked.folds)
		for (const u of partings(ring, span, one.back, 2.6).slice(1, -1)) {
			const { out: way } = ring.at(u, 0);
			for (const s of [1, -1])
				out.face(
					[
						p(u, one.inner, 0),
						p(u, one.back, 0),
						p(u, one.back, 0.14),
						p(u, one.inner, 0.14),
					],
					[s * way[1], 0, -s * way[0]],
					toned(iron, 0.92),
				);
		}
	const low = asked.folds * 0.5 + 0.62;
	const us = partings(
		ring,
		span,
		one.back,
		asked.roof === "canopy" && one.back < 30 ? 9 : 12,
	);
	const deep = one.back - one.inner;
	const many = Math.max(2, Math.round(deep / 6));
	for (let i = 1; i < us.length; i++) {
		const [u, v] = [us[i - 1]!, us[i]!];
		for (let k = 0; k < many; k++) {
			const off = one.inner + 0.5 + ((deep - 1.1) * k) / (many - 1);
			spar(out, p(u, off, -low), p(v, off, -low), 0.08, iron, -1);
			if (k && (i + k) % 2)
				spar(
					out,
					p(u, off, -low),
					p(v, off - (deep - 1.1) / (many - 1), -low),
					0.04,
					iron,
					-1,
				);
		}
		if (deep < 16) continue;
		const way = one.inner + 3;
		for (const [off, by] of [
			[way, -low - 1.6],
			[way + 0.8, -low - 1.6],
			[way, -low - 0.6],
		] as const)
			spar(out, p(u, off, by), p(v, off, by), 0.035, iron, -1);
		for (const side of [1, -1])
			out.face(
				[
					p(u, way, -low - 1.62),
					p(v, way, -low - 1.62),
					p(v, way + 0.8, -low - 1.62),
					p(u, way + 0.8, -low - 1.62),
				],
				[0, side, 0],
				toned(iron, 0.6),
			);
		for (const off of [way, way + 0.8])
			out.rod(p(u, off, -low), p(u, off, -low - 1.6), 0.03, iron, 3, false);
	}
}
/** A tube of rods in a great curve over one side, leaning outward, that ropes hang the roof from. */
function arch(
	out: Writer,
	asked: StadiumAsked,
	ring: RingLike,
	canopies: readonly Canopy[],
) {
	const one =
		canopies.find(({ region }) => region.name === "side") ?? canopies[0]!;
	const top = asked.top;
	const half = top * 1.185;
	const lean = Math.tan((22 * Math.PI) / 180);
	const foot = ring.at(
		(one.from + one.to) / 2,
		one.inner + (one.back - one.inner) * 0.35,
	).at;
	const s = Math.sign(foot[0]) || -1;
	const n = 44;
	const middle = (t: number): V => {
		// (A parabola, as a rope hangs, upside down.)
		const y = top * (1 - t * t);
		return [foot[0] - s * 8 + s * (y * lean * 0.55), y, t * half];
	};
	const white: Of = ["metal", [0.88, 0.88, 0.87]];
	const r = 3.4;
	const round = (i: number, k: number): V => {
		const t = (i / n) * 2 - 1;
		const [a, b] = [middle(t - 0.01), middle(t + 0.01)];
		const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
		const long = Math.hypot(...d);
		const along: V = [d[0] / long, d[1] / long, d[2] / long];
		const side: V = [1, 0, 0];
		const v: V = [
			side[1] * along[2] - side[2] * along[1],
			side[2] * along[0] - side[0] * along[2],
			side[0] * along[1] - side[1] * along[0],
		];
		const angle = (k / 8) * Math.PI * 2;
		// (It comes to a point at each foot.)
		const own = r * Math.min(1, 0.12 + (1 - Math.abs(t)) * 9);
		const p = middle(t);
		return [0, 1, 2].map(
			(j) =>
				p[j]! + own * (Math.cos(angle) * side[j]! + Math.sin(angle) * v[j]!),
		) as unknown as V;
	};
	for (let i = 0; i < n; i++)
		for (let k = 0; k < 8; k++) {
			out.rod(round(i, k), round(i + 1, k), 0.28, white, 5, false);
			out.rod(round(i, k), round(i + 1, (k + 1) % 8), 0.15, white, 3, false);
			if (i) out.rod(round(i, k), round(i, (k + 1) % 8), 0.15, white, 3, false);
		}
	for (let i = 6; i <= n - 6; i += 2) {
		const t = (i / n) * 2 - 1;
		const near = ring.near([
			foot[0],
			Math.max(-58, Math.min(58, t * half * 0.62)),
		]);
		// (The roof may begin before one begins to count, and end before the arch does.)
		const lap = Math.round(((one.from + one.to) / 2 - near) / ring.long);
		const u = Math.min(one.to, Math.max(one.from, near + lap * ring.long));
		const off = one.inner + 1;
		const { at } = ring.at(u, off);
		out.rod(
			middle(t),
			[at[0], canopyAt(asked, one, u, off), at[1]],
			0.07,
			iron,
			4,
			false,
		);
	}
}
/** Where a roof has its feet outside the building: those of the arch, those of the masts. */
export function feetOf(
	asked: StadiumAsked,
	ring: RingLike,
	{ canopies }: Roof,
): P[] {
	if (!canopies.length) return [];
	if (asked.roof === "pylons")
		return corners.flatMap(([x, z]) =>
			[0.22, 0.78].map((turn) => {
				const a = (turn * Math.PI) / 2;
				const u = ring.near([x * 1e4 * Math.sin(a), z * 1e4 * Math.cos(a)]);
				return ring.at(u, canopies[0]!.back + 5).at;
			}),
		);
	if (asked.roof !== "arch") return [];
	const one =
		canopies.find(({ region }) => region.name === "side") ?? canopies[0]!;
	const { at } = ring.at(
		(one.from + one.to) / 2,
		one.inner + (one.back - one.inner) * 0.35,
	);
	const s = Math.sign(at[0]) || -1;
	return [1, -1].map((t): P => [at[0] - s * 8, t * asked.top * 1.185]);
}
const corners = [
	[1, 1],
	[1, -1],
	[-1, -1],
	[-1, 1],
] as const;
/** Masts that stand outside at the corners, two at each, with ropes to the roof. */
function pylons(
	out: Writer,
	asked: StadiumAsked,
	ring: RingLike,
	canopies: readonly Canopy[],
) {
	const back = canopies[0]!.back;
	const yellow: Of = ["metal", [0.78, 0.66, 0.26]];
	for (const [x, z] of [
		[1, 1],
		[1, -1],
		[-1, -1],
		[-1, 1],
	] as const)
		for (const turn of [0.22, 0.78]) {
			const a = (turn * Math.PI) / 2;
			const u = ring.near([x * 1e4 * Math.sin(a), z * 1e4 * Math.cos(a)]);
			const { at } = ring.at(u, back + 5);
			const top: V = [at[0], asked.top, at[1]];
			for (const [i, j] of [
				[1, 1],
				[1, -1],
				[-1, -1],
				[-1, 1],
			] as const)
				out.rod(
					[at[0] + i * 2, asked.sunk, at[1] + j * 2],
					[at[0] + i * 0.7, asked.top, at[1] + j * 0.7],
					0.3,
					yellow,
					6,
					false,
				);
			for (let k = 0; k < 8; k++) {
				const [y0, y1] = [k, k + 1].map(
					(q) => asked.sunk + ((asked.top - asked.sunk) * q) / 8,
				) as [number, number];
				const [w0, w1] = [k, k + 1].map((q) => 2 - (1.3 * q) / 8) as [
					number,
					number,
				];
				for (const [i, j, m, o] of [
					[1, 1, -1, 1],
					[-1, 1, -1, -1],
					[-1, -1, 1, -1],
					[1, -1, 1, 1],
				] as const)
					out.rod(
						[at[0] + i * w0, y0, at[1] + j * w0],
						[at[0] + m * w1, y1, at[1] + o * w1],
						0.13,
						yellow,
						4,
						false,
					);
			}
			const one =
				canopies.find((it) =>
					[0, ring.long, -ring.long].some(
						(lap) => u + lap >= it.from - 1e-6 && u + lap <= it.to + 1e-6,
					),
				) ?? canopies[0]!;
			for (const by of [-16, 0, 16]) {
				const v = u + by;
				const end = ring.at(v, one.inner + 1).at;
				out.rod(
					top,
					[
						end[0],
						canopyAt(
							asked,
							one,
							Math.min(one.to, Math.max(one.from, u)),
							one.inner + 1,
						) + 0.2,
						end[1],
					],
					0.07,
					iron,
					4,
					false,
				);
			}
		}
}

const outlineOf = (dome: Dome, t: number, angle: number): P => {
	const [c, s] = [Math.cos(angle), Math.sin(angle)];
	const far =
		(t * dome.half) /
		(Math.abs(c) ** dome.round + Math.abs(s) ** dome.round) ** (1 / dome.round);
	return [far * s, dome.middle + far * c];
};
export function drawDome(
	out: Writer,
	walls: Writer,
	asked: StadiumAsked,
	dome: Dome,
	holes: readonly P[],
) {
	const around = 96;
	const at = (t: number, angle: number, by = 0): V => {
		const p = outlineOf(dome, t, angle);
		return [p[0], domeAt(dome, [p[0], p[1]]) + by, p[1]];
	};
	const normal = (t: number, angle: number): V => {
		const e = 0.01;
		const [a, b] = [
			at(Math.max(0, t - e), angle),
			at(Math.min(1, t + e), angle),
		];
		const [c, d] = [
			at(Math.max(t, 0.02), angle - e),
			at(Math.max(t, 0.02), angle + e),
		];
		const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
		const v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]] as const;
		const n = [
			u[1] * v[2] - u[2] * v[1],
			u[2] * v[0] - u[0] * v[2],
			u[0] * v[1] - u[1] * v[0],
		];
		const long = Math.hypot(...n) * (n[1]! < 0 ? -1 : 1);
		return [n[0]! / long, n[1]! / long, n[2]! / long];
	};
	const minus = (v: V): V => [-v[0], -v[1], -v[2]];
	const cap = (
		from: number,
		to: number,
		by: number,
		turn: number,
		of: Of,
		inner: Of,
		thick: number,
	) => {
		const many = Math.max(
			1,
			Math.round(((to - from) / (Math.PI * 2)) * around),
		);
		const rings = 14;
		for (let i = 0; i < many; i++)
			for (let k = 0; k < rings; k++) {
				const [a0, a1] = [i, i + 1].map(
					(q) => from + ((to - from) * q) / many + turn,
				) as [number, number];
				const [t0, t1] = [k / rings, (k + 1) / rings] as const;
				const four = [
					[t0, a0],
					[t0, a1],
					[t1, a1],
					[t1, a0],
				] as const;
				const ns = four.map(([t, a]) => normal(t, a));
				const middle = ns[2]!;
				out.face(
					four.map(([t, a]) => at(t, a, by)),
					middle,
					of,
					ns,
				);
				out.face(
					four.map(([t, a]) => at(t, a, by - thick)),
					minus(middle),
					inner,
					ns.map(minus),
				);
			}
		if (to - from > 6.2) return;
		for (const [angle, s] of [
			[from + turn, -1],
			[to + turn, 1],
		] as const)
			for (let k = 0; k < rings; k++) {
				const [t0, t1] = [k / rings, (k + 1) / rings] as const;
				out.face(
					[
						at(t0, angle, by - thick),
						at(t1, angle, by - thick),
						at(t1, angle, by),
						at(t0, angle, by),
					],
					[s * Math.cos(angle), 0, -s * Math.sin(angle)],
					toned(of, 0.9),
				);
			}
	};
	const rope: Of = ["metal", [0.72, 0.72, 0.71]];
	if (asked.roof === "air") {
		if (asked.detail === "fine") quilt(out, dome);
		else cap(0, Math.PI * 2, 0, 0, sheet, toned(sheet, 0.94), 0.35);
		// Ropes in two directions, 8.5 m apart, hold the sheet down.
		for (const cross of [false, true])
			for (let i = -7; i < 7; i++) {
				const off = (i + 0.5) * 8.5;
				const places: V[] = [];
				for (let k = 0; k <= 26; k++) {
					const along = (k / 13 - 1) * dome.half;
					const p: P = cross
						? [off, dome.middle + along]
						: [along, dome.middle + off];
					const t = between(dome, p);
					if (t <= 0.995) places.push([p[0], domeAt(dome, p), p[1]]);
				}
				for (let k = 1; k < places.length; k++)
					for (const [by, way] of [
						[0.12, 1],
						[-0.5, -1],
					] as const)
						spar(
							out,
							[places[k - 1]![0], places[k - 1]![1] + by, places[k - 1]![2]],
							[places[k]![0], places[k]![1] + by, places[k]![2]],
							0.12,
							rope,
							way,
						);
			}
	} else {
		const third = (Math.PI * 2) / 3;
		const skin: Of = ["metal", [0.68, 0.7, 0.71]];
		const inner: Of = ["metal", [0.5, 0.51, 0.52]];
		// The lowest leaf stays; the two others turn over it, each to its own side.
		const leaves = [
			[-third / 2, 0, 0],
			[third / 2, 4.6, third * asked.open],
			[-third * 1.5, 9.2, -third * asked.open],
		] as const;
		for (const [from, by, turn] of leaves) {
			// (It opens towards the sea, over the far end: the first leaf lies over home.)
			cap(from, from + third, by, turn * -1, skin, inner, 3.4);
			// It runs on a rail of its own over the rim: a skirt shuts the gap beneath it.
			if (by)
				for (let i = 0; i < 32; i++) {
					const [a0, a1] = [i, i + 1].map(
						(q) => from + (third * q) / 32 - turn,
					) as [number, number];
					const four: V[] = [
						at(1, a0),
						at(1, a1),
						at(1, a1, by),
						at(1, a0, by),
					];
					const [x, z] = shellAt(dome, (a0 + a1) / 2).out;
					out.face(four, [x, 0, z], toned(skin, 0.85));
					out.face(four, [-x, 0, -z], toned(inner, 0.85));
				}
			if (asked.detail === "fine") {
				// Seams on its back, from the top to the rim and across.
				for (let i = 1; i < 16; i++) {
					const angle = from + (third * i) / 16 - turn;
					for (let k = i % 2 ? 3 : 1; k < 14; k++)
						spar(
							out,
							at(k / 14, angle, by + 0.05),
							at((k + 1) / 14, angle, by + 0.05),
							0.13,
							rope,
							1,
						);
				}
				for (const t of [0.3, 0.55, 0.78, 0.985])
					for (let i = 0; i < 32; i++)
						out.rod(
							at(t, from + (third * i) / 32 - turn, by + 0.05),
							at(t, from + (third * (i + 1)) / 32 - turn, by + 0.05),
							t > 0.9 ? 0.4 : 0.1,
							rope,
							4,
							false,
						);
			}
			for (let i = 0; i <= 6; i++) {
				const angle =
					from + third * Math.min(0.995, Math.max(0.005, i / 6)) - turn;
				for (let k = 1; k < 14; k++) {
					const [a, b] = [
						at(k / 14, angle, by - 3.5),
						at((k + 1) / 14, angle, by - 3.5),
					];
					out.rod(a, b, 0.3, rope, 5, false);
				}
			}
		}
	}
	// The wall that it rests on.
	const band: Of = ["plaster", [0.8, 0.79, 0.77]];
	const low: Of = ["stone", [0.68, 0.67, 0.65]];
	const ring = (t: number, i: number): P =>
		outlineOf(dome, t, (i / around) * Math.PI * 2);
	for (let i = 0; i < around; i++) {
		const [a, b] = [ring(1, i), ring(1, i + 1)];
		const middle = ring(1, i + 0.5);
		const towards: P = [middle[0], middle[1] - dome.middle];
		const n = (k: number) => shellWay(dome, ring(1, k));
		// (The rim is never lower than the glass of the wall.)
		const least = asked.sunk + 13.1;
		const [h0, h1] = [a, b].map((p) => Math.max(least, rimAt(dome, p[1]))) as [
			number,
			number,
		];
		const open = holes.some(
			(h) => Math.hypot(h[0] - middle[0], h[1] - middle[1]) < 5,
		);
		const ground = asked.sunk + (open ? 5 : 0);
		const wall = (
			y0: number,
			y1: number,
			z1: number,
			of: Of,
			inside: boolean,
		) =>
			walls.face(
				// (It is as thick as a wall: what is seen from within lies behind what is seen from without.)
				(
					[
						[a, y0],
						[b, y0],
						[b, z1],
						[a, y1],
					] as const
				).map(([p, y]): V => {
					const by = inside ? 1 - 0.5 / dome.half : 1;
					return [p[0] * by, y, dome.middle + (p[1] - dome.middle) * by];
				}),
				inside ? [-towards[0], 0, -towards[1]] : [towards[0], 0, towards[1]],
				of,
				[n(i), n(i + 1), n(i + 1), n(i)].map(([x, z]): V =>
					inside ? [-x, 0, -z] : [x, 0, z],
				),
			);
		// A dark foot, a band of glass at the height of the ways round, and above it plain panels with a fin at each fourth.
		const [foot, sill, head] = [3.9, 9.5, 13].map((y) => asked.sunk + y) as [
			number,
			number,
			number,
		];
		if (!open) wall(ground, foot, foot, toned(low, 0.9), false);
		wall(Math.max(ground, foot), sill, sill, low, false);
		wall(sill, head, head, pane, false);
		wall(head, h0, h1, i % 4 < 2 ? band : toned(band, 0.95), false);
		if (i % 4 === 0) {
			const [x, z] = n(i);
			walls.block(
				{ at: [a[0], foot, a[1]], turn: Math.atan2(x, z) },
				[-0.35, 0, -0.1],
				[0.35, h0 - foot - 1.2, 0.9],
				band,
				"b",
			);
		}
		wall(Math.min(0, asked.sunk), h0 - 0.4, h1 - 0.4, toned(low, 0.72), true);
		if (asked.detail === "fine") {
			panels(walls, asked, [a, b], shellWay(dome, middle), [h0, h1], !open);
		}
		const [c, d] = [ring(1.018, i), ring(1.018, i + 1)];
		const lip = (y: number, up: boolean) =>
			walls.face(
				[
					[a[0], h0 + y, a[1]],
					[b[0], h1 + y, b[1]],
					[d[0], h1 + y, d[1]],
					[c[0], h0 + y, c[1]],
				],
				[0, up ? 1 : -1, 0],
				band,
			);
		lip(0.5, true);
		lip(-1.2, false);
		walls.face(
			[
				[c[0], h0 - 1.2, c[1]],
				[d[0], h1 - 1.2, d[1]],
				[d[0], h1 + 0.5, d[1]],
				[c[0], h0 + 0.5, c[1]],
			],
			[towards[0], 0, towards[1]],
			band,
		);
	}
	// Two rings of lights under it, and trusses between for what is hung there.
	for (const [t, many] of [
		[0.44, 24],
		[0.68, 36],
	] as const)
		for (let i = 0; i < many; i++) {
			const [a, b] = [
				at(t, (i / many) * Math.PI * 2, -5.5),
				at(t, ((i + 1) / many) * Math.PI * 2, -5.5),
			];
			truss(out, a, [b[0], a[1], b[2]], 0.7, undefined, true);
			out.block(
				{ at: a, turn: (i / many) * Math.PI * 2 },
				[-1.5, -0.7, -0.5],
				[1.5, -0.45, 0.5],
				lamp,
				"t",
			);
		}
}
/** The sheet of a dome that air holds up: between its ropes it swells, square by square. */
function quilt(out: Writer, dome: Dome) {
	const each = 8.5;
	const [around, rings] = [216, 54];
	const high = (p: P) => {
		const t = between(dome, p);
		const puff = (v: number) => Math.abs(Math.cos((Math.PI * v) / each));
		const room = Math.min(1, Math.max(0, (0.985 - t) * 9));
		return (
			domeAt(dome, p) +
			1.9 * room * (puff(p[0]) * puff(p[1] - dome.middle)) ** 0.85
		);
	};
	const at = (i: number, k: number): { at: V; n: V } => {
		const p = outlineOf(
			dome,
			Math.min(0.9999, k / rings),
			(i / around) * Math.PI * 2,
		);
		const e = 0.9;
		const own = high(p);
		const [a, b] = [
			(high([p[0] + e, p[1]]) - high([p[0] - e, p[1]])) / (2 * e),
			(high([p[0], p[1] + e]) - high([p[0], p[1] - e])) / (2 * e),
		];
		const long = Math.hypot(a, 1, b);
		return { at: [p[0], own, p[1]], n: [-a / long, 1 / long, -b / long] };
	};
	const low = toned(sheet, 0.94);
	// (Towards the top the squares would grow ever narrower: there are fewer of them, four times and then twice.)
	const every = (k: number) => (k < 10 ? 4 : k < 24 ? 2 : 1);
	for (let k = 0; k < rings; k++) {
		const [step, next] = [every(k), every(k + 1)];
		const own = Array.from({ length: around + 1 }, (_, i) =>
			i % next
				? undefined
				: [at(i % around, k), at(i % around, Math.min(rings, k + 1))],
		);
		for (let i = 0; i < around; i++) {
			if (i % step === 0) {
				// Where there are more in the next ring, each of its corners is one here too.
				const [first, last] = [own[i]![0]!, own[i + step]![0]!];
				const outer = Array.from(
					{ length: step / next + 1 },
					(_, q) => own[i + step - q * next]![1]!,
				);
				for (const part of step === next
					? [[first, last, ...outer]]
					: [
							[first, last, outer[0]!],
							...outer.slice(1).map((it, q) => [first, outer[q]!, it]),
						])
					out.face(
						part.map((it) => it.at),
						[0, 1, 0],
						sheet,
						part.map((it) => it.n),
					);
			}
			// (From beneath it is smooth enough with every third.)
			if (i % 3 || k % 3) continue;
			const [p, q, r, s] = [
				at(i, k),
				at((i + 3) % around, k),
				at((i + 3) % around, k + 3),
				at(i, k + 3),
			];
			const under = [p!, q!, r!, s!].map(({ at: [x, , z] }): V => [
				x,
				domeAt(dome, [x, z]) - 0.35,
				z,
			]);
			out.face(under, [0, -1, 0], low);
		}
	}
}
/** What the walls of a dome have from near by: bars in the band of glass, joints between the panels, a gutter and its pipes. */
function panels(
	walls: Writer,
	asked: StadiumAsked,
	[a, b]: readonly [P, P],
	way: P,
	[h0, h1]: readonly [number, number],
	shut: boolean,
) {
	const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
	const where = {
		at: [(a[0] + b[0]) / 2, asked.sunk, (a[1] + b[1]) / 2] as V,
		turn: facing(way),
	};
	const h = long / 2;
	const top = Math.min(h0, h1) - asked.sunk - 1.3;
	const line: Of = ["stone", [0.5, 0.5, 0.49]];
	for (let k = 1; k < 5; k++)
		walls.block(
			where,
			[-h + (k * long) / 5 - 0.05, 9.5, 0],
			[-h + (k * long) / 5 + 0.05, 13, 0.12],
			iron,
			"btd",
		);
	for (const y of [9.42, 11.2, 12.96])
		walls.block(where, [-h, y, 0], [h, y + 0.1, 0.14], iron, "blr");
	for (let y = 15.4; y < top; y += 2.4)
		walls.block(where, [-h, y, 0], [h, y + 0.06, 0.025], line, "blr");
	for (const x of [-h / 3, h / 3])
		walls.block(
			where,
			[x - 0.03, 13.1, 0],
			[x + 0.03, top, 0.025],
			line,
			"btd",
		);
	if (shut)
		for (const [y, t] of [
			[3.9, 0.3],
			[6.7, 0.06],
		] as const)
			walls.block(where, [-h, y, 0], [h, y + t, t * 0.6], line, "blr");
}
/** Which way the wall of a dome looks at a place on it. */
function shellWay(dome: Dome, [x, z]: P): P {
	const own = (v: number) =>
		Math.sign(v) * (Math.abs(v) / dome.half) ** (dome.round - 1);
	const [a, b] = [own(x), own(z - dome.middle)];
	const long = Math.hypot(a, b) || 1;
	return [a / long, b / long];
}
/** The place on the wall of a dome that is that way from its middle, and which way it looks there. */
export function shellAt(dome: Dome, angle: number): { at: P; out: P } {
	const at = outlineOf(dome, 1, angle);
	return { at, out: shellWay(dome, at) };
}
export const shellOutline = (dome: Dome, by = 0) =>
	Array.from({ length: 96 }, (_, i) =>
		outlineOf(dome, 1 + by / dome.half, (i / 96) * Math.PI * 2),
	);
