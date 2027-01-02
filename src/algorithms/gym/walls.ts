/** The walls of a hall from inside: windows, doors, the walk under the windows, the stage, and the building from outside. */
import { away, type P } from "../stadium/ring";
import { type Span, strip, without } from "../stadium/strips";
import { clamp, type V } from "../vector";
import { facing, type Of, toned, type Writer } from "../venue/writer";
import type { Hall } from "./hall";
import {
	lawn,
	paving,
	black,
	concrete,
	day,
	insideOf,
	iron,
	outsideOf,
	pale,
	pane,
	shade,
	white,
} from "./looks";
import { bends } from "./roof";
import type { Shelf } from "./shelf";
import type { GymAsked } from "./values";

/** The ground outside lies so much lower than the floor. */
export const GROUND = -0.06;
type Edge = { a: P; b: P; long: number; out: P; along: P };
/** The sides of an outline, each with the way out. */
export const edgesOf = (shape: readonly P[]): Edge[] =>
	shape.flatMap((a, i) => {
		const b = shape[(i + 1) % shape.length]!;
		const long = away(a, b);
		if (long < 1e-3) return [];
		const along: P = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
		return [{ a, b, long, along, out: [-along[1], along[0]] as P }];
	});
const spot = ({ a, along, out }: Edge, u: number, off = 0): P => [
	a[0] + along[0] * u + out[0] * off,
	a[1] + along[1] * u + out[1] * off,
];
/** A part of a wall, from one height up to another or to the roof, seen from inside (-1) or outside (1). */
function part(
	out: Writer,
	asked: GymAsked,
	{ roof }: Hall,
	edge: Edge,
	[from, to]: Span,
	[low, high]: readonly [number, number | undefined],
	way: 1 | -1,
	of: Of,
	off = 0,
) {
	if (to - from < 1e-3) return;
	const towards: V = [edge.out[0] * way, 0, edge.out[1] * way];
	const at = (u: number, y: number): V => {
		const p = spot(edge, u, off);
		return [p[0], y, p[1]];
	};
	if (high !== undefined) {
		if (high - low > 1e-3)
			out.face(
				[at(from, low), at(to, low), at(to, high), at(from, high)],
				towards,
				of,
			);
		return;
	}
	const [p, q] = [spot(edge, from), spot(edge, to)];
	const cuts = [
		from,
		...bends(asked, roof, p, q).map((t) => from + (to - from) * t),
		to,
	];
	for (let i = 1; i < cuts.length; i++) {
		const [u, v] = [cuts[i - 1]!, cuts[i]!];
		const [y, z] = [roof.at(spot(edge, u)), roof.at(spot(edge, v))].map((h) =>
			Math.max(low, h + 0.02),
		) as [number, number];
		out.face([at(u, low), at(v, low), at(v, z), at(u, y)], towards, of);
	}
}
/** Where frames of the roof come down on a straight side: what stands between two of them is one bay. */
function baysOf(asked: GymAsked, edge: Edge): Span[] {
	const many = Math.max(1, Math.round(edge.long / asked.bay));
	return Array.from({ length: many }, (_, i) => [
		(edge.long * i) / many,
		(edge.long * (i + 1)) / many,
	]);
}
const isLong = (edge: Edge) => edge.long > 5;
/** Whether a side is one of the two that go along the hall. */
const isSide = ({ out }: Edge) => Math.abs(out[0]) > 0.9;

/** One window, as it is seen from one side of a wall: the daylight behind it, or the dark inside. */
function opening(
	out: Writer,
	shelf: Shelf,
	edge: Edge,
	u: number,
	[y, wide, high]: readonly [number, number, number],
	way: 1 | -1,
	off: number,
) {
	const at = spot(edge, u, off + way * 0.012);
	const h = wide / 2 - 0.02;
	const q = (s: number, v: number): V => [
		at[0] + edge.along[0] * s,
		v,
		at[1] + edge.along[1] * s,
	];
	out.face(
		[
			q(-h, y + 0.02),
			q(h, y + 0.02),
			q(h, y + high - 0.02),
			q(-h, y + high - 0.02),
		],
		[edge.out[0] * way, 0, edge.out[1] * way],
		way < 0 ? day : pane,
	);
	const p = spot(edge, u, off + way * 0.05);
	shelf.stand(
		"window",
		{
			kind: "fixed",
			wide: Math.round(wide * 20) / 20,
			high: Math.round(high * 20) / 20,
			across: Math.max(2, Math.round(wide / 0.75)),
			up: high > 1.1 ? 2 : 1,
			stuff: "grey-body",
		},
		way < 0 ? "walls" : "outside",
		[p[0], y, p[1]],
		facing([edge.out[0] * way, edge.out[1] * way]),
		"wall",
	);
}
type Row = { y: number; high: number; low?: true };
/** At which heights the windows of the long sides are. */
function rowsOf(asked: GymAsked, hall: Hall, edge: Edge): Row[] {
	if (asked.windows === "none" || !isSide(edge)) return [];
	const own = hall.regions.find(
		({ name }) => name === (edge.out[0] > 0 ? "main" : "side"),
	);
	const mid = spot(edge, edge.long / 2);
	const over = asked.gallery
		? asked.galleryHigh + 1.05
		: own
			? own.high + 2.85
			: hall.up
				? hall.up + 1.1
				: 2.9;
	const room = hall.roof.under(mid) - 0.35 - over;
	const rows: Row[] = [];
	if (room > 0.55) rows.push({ y: over, high: Math.min(room, 2.2) });
	if (
		asked.windows === "both" &&
		!hall.up &&
		!own &&
		!hall.banks?.regions.some(
			({ name }) => name === (edge.out[0] > 0 ? "main" : "side"),
		)
	)
		rows.push({ y: 0.22, high: 0.65, low: true });
	return rows;
}
/** Where windows are along a side: two to a bay, where it is wide. */
function panes(asked: GymAsked, edge: Edge): { u: number; wide: number }[] {
	return baysOf(asked, edge).flatMap(([a, b]) => {
		const free = b - a - 0.7;
		const many = Math.max(1, Math.ceil(free / 2.6));
		const wide = Math.min(2.5, free / many - 0.08);
		if (wide < 0.5) return [];
		return Array.from({ length: many }, (_, i) => ({
			u: a + 0.35 + (free * (i + 0.5)) / many,
			wide,
		}));
	});
}

/** Doors and the like in the wall round the floor, and what is hung on it: where there is room for each. */
type Spoken = { u: number; half: number };
function atFloor(
	shelf: Shelf,
	asked: GymAsked,
	hall: Hall,
	lows: readonly Spoken[],
) {
	const { ring, regions, banks, stage } = hall;
	const all = ring.long;
	const taken: Spoken[] = [
		...lows,
		...regions.flatMap(({ decks }) =>
			decks
				.slice(0, 1)
				.flatMap(({ holes }) => holes.filter((it) => it.what === "dock")),
		),
	];
	// (Behind rows that are pulled out nobody gets through, nor where they stand when they are in.)
	for (const { name } of banks?.regions ?? []) {
		const way: P =
			name === "main"
				? [1, 0]
				: name === "side"
					? [-1, 0]
					: [0, name === "near" ? 1 : -1];
		const own = banks!.regions.find((it) => it.name === name)!;
		taken.push({
			u: ring.near([way[0] * 1e4, way[1] * 1e4]),
			half: (own.to - own.from) / 2 + 0.1,
		});
	}
	if (stage)
		taken.push({ u: ring.near([0, -1e4]), half: asked.wide / 2 - 1.8 });
	const head =
		Math.min(
			...regions.map((it) => it.decks[0]!.rows[0]!.y),
			hall.up || Infinity,
		) - 0.2;
	const apart = (a: number, b: number) => {
		const off = (((a - b) % all) + all) % all;
		return Math.min(off, all - off);
	};
	const claim = (u: number, half: number) => {
		if (taken.some((it) => apart(it.u, u) < it.half + half + 0.15))
			return false;
		taken.push({ u, half });
		return true;
	};
	const on = (u: number, off = -0.03): { at: P; turn: number } => {
		const { at, out: way } = ring.at(u, off);
		return { at, turn: facing([-way[0], -way[1]]) };
	};
	const { wide, long } = asked;
	const places: P[] = [
		[wide / 2, long / 2 - 2.4],
		[-wide / 2, long / 2 - 2.4],
		[wide / 2, -long / 2 + 2.4],
		[-wide / 2, -long / 2 + 2.4],
		[0, long / 2],
		[wide * 0.36, long / 2],
		[-wide * 0.36, long / 2],
		[wide * 0.36, -long / 2],
		[-wide * 0.36, -long / 2],
	];
	const stuff = asked.inside === "dark" ? "iron" : "grey-body";
	for (const p of places) {
		const u = ring.near(p);
		if (head < 2.3 || !claim(u, 1.05)) continue;
		for (const s of [1, -1]) {
			const { at, turn } = on(u + s * 0.5);
			shelf.stand(
				"door",
				{ kind: "flush", wide: 0.98, high: 2.1, stuff },
				"walls",
				[at[0], 0, at[1]],
				turn,
				"wall",
			);
		}
	}
	// Where the gear is kept: a shutter that goes up.
	if (head > 2.9)
		for (const x of [0.16, -0.16]) {
			const u = ring.near([wide * x, long / 2]);
			if (!claim(u, 1.7)) continue;
			const { at, turn } = on(u, -0.02);
			shelf.stand(
				"gate",
				{ kind: "shutter", wide: 3, high: 2.6, stuff: "alu" },
				"walls",
				[at[0], 0, at[1]],
				turn,
				"wall",
			);
		}
	for (let i = 0, k = 0; i < asked.bars && k < 90; k++) {
		const z = -long / 2 + 3 + k * 0.5;
		if (z > long / 2 - 3) break;
		const u = ring.near([-wide / 2, z]);
		if (head < 2.7 || !claim(u, 0.5)) continue;
		// (Each claims a little more than it is wide: two of them may touch.)
		taken[taken.length - 1] = { u, half: 0.32 };
		const { at, turn } = on(u, 0);
		shelf.stand("wallbars", {}, "walls", [at[0], 0, at[1]], turn, "wall");
		i++;
	}
}
/** The wall under the first row: of the same stuff as all the walls, but for the ways through it. */
function skirting(out: Writer, asked: GymAsked, hall: Hall) {
	const { ring, regions, up } = hall;
	if (!regions.length) return;
	const { low } = insideOf(asked);
	const holes = regions.flatMap(({ decks }) =>
		decks[0]!.holes
			.filter((it) => it.what === "dock")
			.map((it): Span => [it.u - it.half, it.u + it.half]),
	);
	const both = holes.flatMap((it): Span[] => [
		it,
		[it[0] + ring.long, it[1] + ring.long],
		[it[0] - ring.long, it[1] - ring.long],
	]);
	const first = Math.min(...regions.map((it) => it.decks[0]!.rows[0]!.y));
	const top = Math.max(up, first) - 0.02;
	for (const span of without([0, ring.long], both))
		strip(out, ring, span, [-0.012, 0], [-0.012, top], "in", low, 0.17);
	for (const { decks } of regions)
		for (const hole of decks[0]!.holes)
			if (hole.what === "dock") {
				const end = regions.find((it) => it.decks.includes(decks[0]!))!.outer;
				strip(
					out,
					ring,
					[hole.u - hole.half, hole.u + hole.half],
					[end, 0],
					[end, 3],
					"in",
					shade,
				);
			}
}
/** A rail along an edge that one could fall from: posts, and bars between them. */
function rail(out: Writer, points: readonly P[], y: number, shut: boolean) {
	const many = points.length - (shut ? 0 : 1);
	for (let i = 0; i < many; i++) {
		const [a, b] = [points[i]!, points[(i + 1) % points.length]!];
		const long = away(a, b);
		if (long < 0.05) continue;
		const at = (t: number, h: number): V => [
			a[0] + (b[0] - a[0]) * t,
			y + h,
			a[1] + (b[1] - a[1]) * t,
		];
		out.rod(at(0, 1.05), at(1, 1.05), 0.028, white, 6, false);
		for (const h of [0.16, 0.34, 0.52, 0.7, 0.88])
			out.rod(at(0, h), at(1, h), 0.011, white, 3, false);
		const posts = Math.max(1, Math.round(long / 1.4));
		for (let k = 0; k < posts; k++)
			out.rod(at(k / posts, 0), at(k / posts, 1.05), 0.02, white, 4, false);
	}
}
/** The floor that goes round one floor up, where no seats stand on it. */
function walk(out: Writer, hall: Hall) {
	const { ring, regions, up, skin } = hall;
	if (!up) return;
	const stone: Of = toned(concrete, 1.05);
	out.level([skin, ring.line(0, 0.17)], up - 0.02, true, stone);
	const has: Span[] = regions.flatMap(({ from, to }): Span[] => [
		[from, to],
		[from + ring.long, to + ring.long],
		[from - ring.long, to - ring.long],
	]);
	for (const [from, to] of without([0, ring.long], has)) {
		if (to - from < 0.1) continue;
		strip(out, ring, [from, to], [0, up - 0.35], [0, up], "in", pale, 0.17);
		const line = ring.stations(from, to, 0.17).map((u) => ring.at(u, 0.08).at);
		rail(out, line, up - 0.02, false);
	}
}
/** The walk of a school's gymnasium: along both long walls and over the doors, under the high windows. */
function gallery(out: Writer, asked: GymAsked, hall: Hall) {
	const { gallery: deep, galleryHigh: y, wide, long } = asked;
	if (!deep || asked.plan !== "box" || hall.up) return;
	const [w, l] = [wide / 2, long / 2];
	const far = -l;
	const inner: P[] = [
		[-w + deep, far],
		[-w + deep, l - deep],
		[w - deep, l - deep],
		[w - deep, far],
	];
	const slab: P[] = [[-w, far], ...inner, [w, far], [w, l], [-w, l]];
	const of = insideOf(asked).low;
	out.level([slab], y, true, toned(of, 0.9));
	out.level([slab], y - 0.16, false, toned(pale, 0.95));
	for (let i = 1; i < inner.length; i++) {
		const [a, b] = [inner[i - 1]!, inner[i]!];
		const towards: P =
			Math.abs(a[0] - b[0]) < 1e-6 ? [-Math.sign(a[0]), 0] : [0, -1];
		out.sheet(a, b, [y - 0.16, y], towards, white);
	}
	rail(
		out,
		inner.map(([x, z]): P => [x + Math.sign(x) * 0.05, z > far ? z + 0.05 : z]),
		y,
		false,
	);
	// It is carried by brackets, one at each frame.
	const many = Math.max(1, Math.round(long / asked.bay));
	for (const s of [1, -1])
		for (let i = 0; i <= many; i++) {
			const z = clamp(-l + (long * i) / many, -l + 0.06, l - 0.06);
			for (const t of [1, -1])
				out.face(
					[
						[s * w, y - 0.16, z + t * 0.04],
						[s * (w - deep), y - 0.16, z + t * 0.04],
						[s * (w - deep), y - 0.24, z + t * 0.04],
						[s * w, y - 0.85, z + t * 0.04],
					],
					[0, 0, t],
					iron,
				);
			out.face(
				[
					[s * (w - deep), y - 0.24, z - 0.04],
					[s * (w - deep), y - 0.24, z + 0.04],
					[s * w, y - 0.85, z + 0.04],
					[s * w, y - 0.85, z - 0.04],
				],
				[-s, -1, 0],
				iron,
			);
		}
}
/** A stage at the end of the hall: boards, a wall with an opening before them, curtains, steps, doors to what is under it. */
function stageOf(out: Writer, shelf: Shelf, asked: GymAsked, hall: Hall) {
	const { stage } = hall;
	if (!stage) return;
	const { z, wide, deep, high, top } = stage;
	const h = wide / 2;
	const look = insideOf(asked);
	const wood: Of = ["wood", [0.62, 0.46, 0.31]];
	const back = z - deep;
	const red: Of = ["cloth", [0.42, 0.18, 0.18]];
	// (Its room is wider than the opening: there one waits to come on.)
	const w = Math.min(h + 2.2, asked.wide / 2 - 0.1);
	out.box([-w, high - 0.05, back], [w, high, z], wood, "dlrbf");
	out.sheet([-h, z], [h, z], [0, high - 0.06], [0, 1], toned(look.low, 0.9));
	out.box(
		[-h - 0.1, high - 0.06, z],
		[h + 0.1, high, z + 0.06],
		toned(wood, 0.8),
		"b",
	);
	out.sheet(
		[-w, back],
		[w, back],
		[high, top + 0.6],
		[0, 1],
		toned(pale, 0.94),
	);
	for (const s of [1, -1])
		out.sheet(
			[s * w, back],
			[s * w, z],
			[high, top + 0.6],
			[-s, 0],
			toned(pale, 0.8),
		);
	out.level(
		[
			[
				[-w, back],
				[w, back],
				[w, z],
				[-w, z],
			],
		],
		top + 0.6,
		false,
		shade,
	);
	// Behind the wall with the opening it is dark.
	for (const s of [1, -1])
		out.sheet(
			[s * h, z - 0.02],
			[s * w, z - 0.02],
			[high, top + 0.6],
			[0, -1],
			shade,
		);
	for (const s of [1, -1])
		out.sheet(
			[s * h, z - 0.25],
			[s * h, z],
			[high, top],
			[-s, 0],
			toned(look.low, 1.1),
		);
	// A frame round the opening, and a cloth that hangs over all of its breadth.
	for (const s of [1, -1])
		out.box(
			[Math.min(s * h, s * (h + 0.22)), 0, z],
			[Math.max(s * h, s * (h + 0.22)), top + 0.22, z + 0.06],
			wood,
			"bd",
		);
	out.box([-h, top, z], [h, top + 0.22, z + 0.06], wood, "b");
	const folds = Math.round(wide / 0.4);
	for (let i = 0; i < folds; i++) {
		const [a, b] = [-h + (wide * i) / folds, -h + (wide * (i + 1)) / folds];
		const [p, q] = i % 2 ? [0.02, 0.12] : [0.12, 0.02];
		out.face(
			[
				[a, top - 0.75, z - 0.3 + p],
				[b, top - 0.75, z - 0.3 + q],
				[b, top, z - 0.3 + q],
				[a, top, z - 0.3 + p],
			],
			[0, 0, 1],
			red,
		);
	}
	const tall = Math.min(5, Math.floor((top - high + 0.3) * 20) / 20);
	const side = clamp(Math.round(wide * 0.16 * 10) / 10, 1.2, 3);
	for (const [kind, s] of [
		["left", -1],
		["right", 1],
	] as const)
		shelf.stand(
			"curtain",
			{
				kind,
				wide: side,
				high: tall,
				open: 0,
				stuff: "wool-wine",
				rod: "black-steel",
			},
			"walls",
			[s * (h - side / 2 + 0.1), high, z - 0.55],
			0,
		);
	const cloths = Math.ceil((2 * w - 1) / 5.5);
	const each = (2 * w - 1) / cloths;
	for (let i = 0; i < cloths; i++)
		shelf.stand(
			"curtain",
			{
				kind: "pair",
				wide: Math.round(each * 20) / 20,
				high: tall,
				open: 0,
				stuff: "wool-cream",
				rod: "black-steel",
			},
			"walls",
			[-w + 0.5 + each * (i + 0.5), high, back + 0.35],
			0,
		);
	// Steps at both ends, and the doors behind which the chairs are kept.
	for (const s of [1, -1]) {
		const many = Math.ceil(high / 0.2);
		for (let k = 1; k < many; k++) {
			const x = s * (h - 0.75);
			out.box(
				[x - 0.6, 0, z + 0.06],
				[x + 0.6, high - (high / many) * k, z + 0.06 + k * 0.28],
				wood,
				"bd",
			);
		}
	}
	const doors = Math.floor((wide - 3.4) / 1.8);
	for (let i = 0; i < doors; i++) {
		const x = (i - (doors - 1) / 2) * 1.8;
		out.box(
			[x - 0.86, 0.08, z],
			[x + 0.86, high - 0.14, z + 0.03],
			look.low,
			"b",
		);
		for (const t of [-0.12, 0.12])
			out.box(
				[x + t - 0.05, high * 0.5, z + 0.03],
				[x + t + 0.05, high * 0.5 + 0.03, z + 0.045],
				black,
				"b",
			);
	}
}

export function drawInside(
	out: Writer,
	shelf: Shelf,
	asked: GymAsked,
	hall: Hall,
) {
	const { skin, roof, up, stage } = hall;
	const look = insideOf(asked);
	const lows: Spoken[] = [];
	for (const edge of edgesOf(skin)) {
		const far = !!stage && edge.out[1] < -0.9 && isLong(edge);
		const spans: Span[] = far
			? [
					[0, edge.long / 2 - stage.wide / 2],
					[edge.long / 2 + stage.wide / 2, edge.long],
				]
			: [[0, edge.long]];
		const base = up ? up - 0.02 : 0;
		// (Wood as high as one reaches from the floor that one stands on.)
		const wood = base + (up ? 1.1 : asked.inside === "wood" ? 2.9 : 2.3);
		for (const span of spans) {
			part(out, asked, hall, edge, span, [base, wood], -1, look.low);
			part(out, asked, hall, edge, span, [wood, undefined], -1, look.high);
		}
		if (far)
			part(
				out,
				asked,
				hall,
				edge,
				[edge.long / 2 - stage.wide / 2, edge.long / 2 + stage.wide / 2],
				[stage.top, undefined],
				-1,
				look.high,
			);
		if (!isLong(edge)) continue;
		// A post under each frame of the roof, on the long sides.
		const of = asked.inside === "dark" ? toned(look.high, 1.15) : pale;
		if (isSide(edge))
			for (const [a, b] of baysOf(asked, edge))
				for (const u of b > edge.long - 0.01 ? [a, b] : [a]) {
					const at = spot(edge, clamp(u, 0.2, edge.long - 0.2));
					out.block(
						{
							at: [at[0], 0, at[1]],
							turn: facing([-edge.out[0], -edge.out[1]]),
						},
						[-0.16, base, 0],
						// (A little before the back of the seats, which is 0.2 m from the wall.)
						[0.16, roof.under(at) + 0.1, 0.24],
						of,
						"bdt",
					);
				}
		for (const { y, high, low } of rowsOf(asked, hall, edge)) {
			for (const { u, wide } of panes(asked, edge)) {
				const own = low ? Math.min(wide, 1.7) : wide;
				opening(out, shelf, edge, u, [y, own, high], -1, 0);
				if (low) {
					const at = spot(edge, u);
					lows.push({ u: hall.ring.near(at), half: own / 2 });
				}
			}
			if (low || asked.curtains === "none") continue;
			for (const [a, b] of baysOf(asked, edge)) {
				const at = spot(edge, (a + b) / 2, -0.24);
				shelf.stand(
					"curtain",
					{
						kind: "pair",
						wide: Math.round(Math.min(6, b - a - 0.5) * 20) / 20,
						high: Math.round(Math.min(5, high + 0.35) * 20) / 20,
						open: asked.curtains === "drawn" ? 0 : 0.86,
						stuff: "wool-green",
						rod: "alu",
					},
					"walls",
					[at[0], y - 0.15, at[1]],
					facing([-edge.out[0], -edge.out[1]]),
					"wall",
				);
			}
		}
	}
	skirting(out, asked, hall);
	walk(out, hall);
	gallery(out, asked, hall);
	stageOf(out, shelf, asked, hall);
	atFloor(shelf, asked, hall, lows);
}

/** The building from outside: its walls, what they are of, the windows, and the way in. */
export function drawOutside(
	out: Writer,
	ground: Writer,
	shelf: Shelf,
	asked: GymAsked,
	hall: Hall,
): { gates: { at: P; out: P }[] } {
	const { outer, roof } = hall;
	const look = outsideOf(asked);
	const grand = asked.kind === "arena" || asked.kind === "octagon";
	const thin = !grand && asked.kind !== "town";
	const edges = edgesOf(outer);
	let along = 0;
	const glass = asked.finish === "glass";
	for (const edge of edges) {
		const whole: Span = [0, edge.long];
		const put = (low: number, high: number | undefined, of: Of, off = 0) =>
			part(out, asked, hall, edge, whole, [low, high], 1, of, off);
		if (grand) {
			// Below all glass and set back a little, above it the walls.
			const top = roof.at(spot(edge, edge.long / 2));
			put(GROUND, 4.4, pane, -0.02);
			put(4.4, 5.1, look.band);
			put(5.1, top - 1.4, look.wall);
			put(top - 1.4, undefined, look.band);
			if (glass)
				for (let y = 8.2; y < top - 2.4; y += 3.4)
					out.block(
						{
							at: [edge.a[0], 0, edge.a[1]],
							turn: facing(edge.out),
						},
						// (Seen from outside its length goes to the left.)
						[0, y, 0],
						[edge.long * lefts(edge), y + 0.35, 0.12],
						look.band,
						"blr",
					);
		} else {
			put(GROUND, 0.5, toned(concrete, 0.86));
			put(0.5, undefined, look.wall);
			if (glass) put(0.5, 3.6, pane, 0.01);
			else if (asked.finish === "timber" || asked.finish === "white")
				put(
					roof.at(spot(edge, 0.01)) - 1.1,
					roof.at(spot(edge, 0.01)) - 0.1,
					look.band,
					0.012,
				);
		}
		// Ribs that stand out of the walls: at each frame, or closer where it is all glass.
		const step = grand ? (glass ? 2.4 : 4.2) : asked.bay;
		if (edge.long > 1.2 * step) {
			const many = Math.round(edge.long / step);
			for (let i = 0; i <= many; i++)
				rib(out, asked, hall, edge, (edge.long * i) / many, grand, look.post);
			along = 0;
		} else
			for (along += edge.long; along > step; along -= step)
				rib(
					out,
					asked,
					hall,
					edge,
					clamp(edge.long - along + step, 0, edge.long),
					grand,
					look.post,
				);
		if (!isLong(edge) || grand) continue;
		if (thin)
			for (const { y, high, low } of rowsOf(asked, hall, edge))
				for (const { u, wide } of panes(asked, edge))
					opening(
						out,
						shelf,
						edge,
						u,
						[y, low ? Math.min(wide, 1.7) : wide, high],
						1,
						0,
					);
		else if (asked.windows !== "none" && isSide(edge))
			for (const y of [1, 5.2])
				for (const { u, wide } of panes(asked, edge))
					if (y + 2 < roof.under(spot(edge, u)))
						opening(out, shelf, edge, u, [y, wide, 1.7], 1, 0);
	}
	// The ways in: one at the near end, and at a great hall others at the sides.
	const ways: P[] = grand
		? [
				[0, 1],
				[1, 0],
				[-1, 0],
				...(asked.stage === "none" ? ([[0, -1]] as P[]) : []),
			]
		: [asked.stage === "end" || thin ? [1, 0] : [0, 1]];
	const gates = ways.map((way) => {
		const edge = edges
			.filter((it) => it.out[0] * way[0] + it.out[1] * way[1] > 0.7)
			.reduce((a, b) => {
				const off = (it: Edge) => {
					const m = spot(it, it.long / 2);
					return Math.abs(m[0] * way[1] - m[1] * way[0]) - it.long / 4;
				};
				return off(b) < off(a) ? b : a;
			});
		const u =
			thin && way[0]
				? edge.long * (edge.out[0] > 0 ? 0.13 : 0.87)
				: edge.long / 2;
		const at = spot(edge, clamp(u, Math.min(4, edge.long / 2), edge.long));
		porch(out, shelf, { at, out: edge.out }, grand ? 9 : thin ? 3 : 6, grand);
		return { at, out: edge.out };
	});
	// What lies round it: paving, and grass beyond.
	const far = (by: number): P[] => {
		const xs = outer.map((p) => p[0]);
		const zs = outer.map((p) => p[1]);
		const [x0, x1, z0, z1] = [
			Math.min(...xs) - by,
			Math.max(...xs) + by,
			Math.min(...zs) - by,
			Math.max(...zs) + by,
		];
		return [
			[x0, z1],
			[x1, z1],
			[x1, z0],
			[x0, z0],
		];
	};
	const apron = grand ? 16 : thin ? 3.5 : 8;
	// (Under the building too: one looks down between its two walls when the roof is off.)
	ground.level([outer], GROUND, true, shade);
	ground.level([far(apron), [...outer].reverse()], GROUND, true, paving);
	ground.level(
		[far(apron + (grand ? 26 : 12)), far(apron).reverse()],
		GROUND,
		true,
		lawn,
	);
	return { gates };
}
const lefts = (edge: Edge) => {
	// A block that looks along `out` has +x to its left: which way the edge goes from its first corner.
	const turn = facing(edge.out);
	const x: P = [Math.cos(turn), -Math.sin(turn)];
	return x[0] * edge.along[0] + x[1] * edge.along[1] > 0 ? 1 : -1;
};
function rib(
	out: Writer,
	asked: GymAsked,
	{ roof }: Hall,
	edge: Edge,
	u: number,
	grand: boolean,
	of: Of,
) {
	const at = spot(edge, u);
	const thin = asked.finish === "glass" || asked.finish === "steel";
	const [w, d] = grand ? (thin ? [0.07, 0.45] : [0.3, 0.6]) : [0.2, 0.22];
	out.block(
		{ at: [at[0], 0, at[1]], turn: facing(edge.out) },
		[-w, grand ? 4.4 : GROUND, 0],
		[w, roof.at(at) - (grand ? 0.6 : 0.15), d],
		of,
		"bt",
	);
}
/** Glass doors under a roof of their own. */
function porch(
	out: Writer,
	shelf: Shelf,
	{ at, out: way }: { at: P; out: P },
	wide: number,
	grand: boolean,
) {
	const where = { at: [at[0], 0, at[1]] as V, turn: facing(way) };
	const [h, deep, high] = [wide / 2, grand ? 5 : 2.6, grand ? 3.9 : 2.75];
	out.block(
		where,
		[-h - 0.5, high, 0],
		[h + 0.5, high + 0.28, deep],
		pale,
		"b",
	);
	for (const x of [-h, h])
		out.block(
			where,
			[x - 0.09, GROUND, deep - 0.45],
			[x + 0.09, high, deep - 0.27],
			iron,
			"dt",
		);
	out.block(
		where,
		[-h, GROUND, 0],
		[h, 0, deep - 0.6],
		toned(concrete, 0.94),
		"bd",
	);
	out.block(where, [-h, 0, 0.005], [h, high, 0.02], pane, "bd");
	const many = Math.max(2, Math.floor(wide / 1.1));
	const [c, s] = [Math.cos(where.turn), Math.sin(where.turn)];
	for (let i = 0; i < many; i++) {
		const x = (i - (many - 1) / 2) * 1.02;
		shelf.stand(
			"door",
			{ kind: "glazed", wide: 1, high: 2.2, stuff: "iron" },
			"outside",
			[at[0] + x * c + 0.13 * s, 0, at[1] - x * s + 0.13 * c],
			where.turn,
			"wall",
		);
	}
}
