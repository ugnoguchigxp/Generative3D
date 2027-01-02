/** What castles, churches and temples are put together from, over the pieces that houses have (../house/pieces.ts). */
import {
	bar,
	board,
	corner,
	frame,
	quad,
	sheet,
	turned,
	within,
	type Built,
	type Frame,
	type Of,
	type P,
} from "../house/pieces";
import { oblong, swept } from "../house/swept";
import { cross, sub, unit, type V } from "../vector";

/** What a maker gets: where to put what it makes, chance, and how finely, 0 to 2. */
export type Work = { out: Built; chance: () => number; detail: number };
/** What a maker answers: what it could not do as asked. */
export type Told = string[];

export const HOME = frame([0, 0, 0]);
/** The four sides of something oblong with its middle at a place: front, right as one leaves it, back, left; and how wide each is. */
export const sidesOf = (
	f: Frame,
	[x, z]: P,
	wide: number,
	deep: number,
	y = 0,
) =>
	[
		{ own: within(f, [x, y, z + deep / 2]), wide },
		{ own: within(f, [x + wide / 2, y, z], Math.PI / 2), wide: deep },
		{ own: within(f, [x, y, z - deep / 2], Math.PI), wide },
		{ own: within(f, [x - wide / 2, y, z], -Math.PI / 2), wide: deep },
	] as const;
export const seedOf = (chance: () => number) => Math.floor(chance() * 256);
/** So many of a length that is near to `each`, one at least. */
export const manyIn = (long: number, each: number) =>
	Math.max(1, Math.round(long / each));

export type Head = "flat" | "round" | "pointed" | "circle" | "bent";
export type Opening = {
	/** The middle of its foot, and how wide and high it is. */
	x: number;
	y: number;
	wide: number;
	high: number;
	head: Head;
	/** Metres back to what is in it. */
	deep: number;
	fill: "glass" | "dark" | "door" | "louvres" | "paper" | "none";
	/** Lights side by side with stone between them. */
	lights?: number;
	/** What goes round it on the wall's face. */
	round?: Of & { wide: number; out: number };
	/** The door's leaves; else what bars, frames or louvres are of. */
	leaf?: Of;
	/** Upright bars before it, so far apart. */
	bars?: number;
	/** Bars across it, so many, as thin as those of a window of wood. */
	rails?: number;
};
const STEPS = [4, 6, 9];
/** Height of the head over where it springs from. */
const riseOf = ({ wide, head }: Pick<Opening, "wide" | "head">) =>
	head === "round"
		? wide / 2
		: head === "pointed"
			? wide * 0.866
			: head === "bent"
				? wide * 0.2
				: 0;
/** Its edge, `by` metres outside of it, from the lower left corner round to the left as seen from before it. */
export function edgeOf(
	it: Pick<Opening, "x" | "y" | "wide" | "high" | "head">,
	by = 0,
	detail = 1,
	foot = by,
): P[] {
	const { x, y, wide, high, head } = it;
	const half = wide / 2;
	const steps = STEPS[detail]!;
	if (head === "circle")
		return Array.from({ length: steps * 4 }, (_, k): P => {
			const a = ((k + 0.5) / (steps * 4)) * Math.PI * 2 - Math.PI / 2;
			return [
				x + Math.cos(a) * (half + by),
				y + high / 2 + Math.sin(a) * (half + by),
			];
		});
	const low: P[] = [
		[x - half - by, y - foot],
		[x + half + by, y - foot],
	];
	const rise = riseOf(it);
	const spring = y + high - rise;
	if (head === "flat")
		return [
			...low,
			[x + half + by, y + high + by],
			[x - half - by, y + high + by],
		];
	if (head === "pointed") {
		// (Each side is drawn about the foot of the other.)
		const side = (way: 1 | -1) =>
			Array.from({ length: steps + 1 }, (_, k): P => {
				const a = (Math.acos((half + 0) / (wide + by)) * k) / steps;
				return [
					x + way * (-half + Math.cos(a) * (wide + by)),
					spring + Math.sin(a) * (wide + by),
				];
			});
		return [...low, ...side(1), ...side(-1).toReversed().slice(1)];
	}
	const r = (half * half + rise * rise) / (2 * rise);
	const middle = spring + rise - r;
	const most = Math.asin(Math.min(1, half / r));
	return [
		...low,
		...Array.from({ length: steps * 2 + 1 }, (_, k): P => {
			const a = most * (1 - k / steps);
			return [x + Math.sin(a) * (r + by), middle + Math.cos(a) * (r + by)];
		}),
	];
}
/** The band between two edges with as many corners, and its outer side down to the wall. */
export function band(
	out: Built,
	f: Frame,
	outer: readonly P[],
	inner: readonly P[],
	z: number,
	of: Of,
	{ from, open = false }: { from?: number; open?: boolean } = {},
) {
	let gone = 0;
	for (let i = open ? 1 : 0; i < outer.length; i++) {
		const n = (i + 1) % outer.length;
		const [a, b, c, d] = [outer[i]!, outer[n]!, inner[n]!, inner[i]!];
		const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
		if (long < 1e-6) continue;
		quad(
			out,
			f,
			[
				[a[0], a[1], z],
				[b[0], b[1], z],
				[c[0], c[1], z],
				[d[0], d[1], z],
			],
			of,
			{ from: [gone, 0] },
		);
		if (from !== undefined)
			quad(
				out,
				f,
				[
					[b[0], b[1], z],
					[a[0], a[1], z],
					[a[0], a[1], from],
					[b[0], b[1], from],
				],
				of,
				{ from: [gone, 0] },
			);
		gone += long;
	}
}
/** The sides of a hole, from `front` back to `z`, the darker the deeper. */
export function reveal(
	out: Built,
	f: Frame,
	edge: readonly P[],
	front: number,
	z: number,
	of: Of,
	{ sill = true, dark = 0.5 }: { sill?: boolean; dark?: number } = {},
) {
	for (let i = sill ? 0 : 1; i < edge.length; i++) {
		const [a, b] = [edge[i]!, edge[(i + 1) % edge.length]!];
		if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-6) continue;
		quad(
			out,
			f,
			[
				[a[0], a[1], front],
				[b[0], b[1], front],
				[b[0], b[1], z],
				[a[0], a[1], z],
			],
			of,
			{ open: [0.95, 0.95, dark, dark] },
		);
	}
}
/** How high a hole is at a place across it. */
export function topAt(it: Opening, x: number) {
	const top = it.y + it.high;
	const off = Math.min(Math.abs(x - it.x), it.wide / 2);
	const rise = riseOf(it);
	if (it.head === "pointed")
		return top - rise + Math.sqrt(it.wide ** 2 - (it.wide / 2 + off) ** 2);
	if (!rise) return top;
	const half = it.wide / 2;
	const r = (half * half + rise * rise) / (2 * rise);
	return top - r + Math.sqrt(Math.max(0, r * r - off * off));
}
/** Stone between the lights of a window: bars up to the head, a small arch over each light, and a ring in the head. */
function tracery(
	{ out, detail }: Work,
	f: Frame,
	it: Opening,
	z: number,
	of: Of,
) {
	const { lights = 1, wide, x } = it;
	if (lights < 2) return;
	const thin = Math.min(0.2, 0.05 + wide * 0.032);
	const each = wide / lights;
	const spring = it.y + it.high - riseOf(it);
	const arched = it.head === "pointed" || it.head === "round";
	for (let i = 1; i < lights; i++) {
		const at = x - wide / 2 + each * i;
		board(
			out,
			f,
			[at - thin / 2, it.y, z],
			[
				at + thin / 2,
				arched && detail ? spring : topAt(it, at) - 0.01,
				z + thin,
			],
			of,
			{ but: "bd" },
		);
	}
	if (!arched || !detail) return;
	const line = (points: readonly P[]) =>
		swept(
			out,
			f,
			points.map(([a, b]): V => [a, b, z + thin / 2]),
			oblong(thin, thin),
			of,
			{ up: [0, 0, 1] },
		);
	for (let i = 0; i < lights; i++) {
		const own = {
			x: x - wide / 2 + each * (i + 0.5),
			y: spring - 0.01,
			wide: each,
			high: each * 0.866 + 0.01,
			head: "pointed",
		} as const;
		line(edgeOf(own, 0, detail).slice(2));
	}
	// What is left of the head over the lights: the largest ring that goes in it.
	const low = spring + each * 0.72;
	const high = it.y + it.high;
	const r = Math.min((high - low) * 0.42, wide * 0.24);
	if (r < 0.12) return;
	const middle = low + (high - low) * 0.46;
	const round = (radius: number, at: P, steps: number) =>
		line(
			Array.from({ length: steps + 1 }, (_, k): P => {
				const a = (k / steps) * Math.PI * 2;
				return [at[0] + Math.sin(a) * radius, at[1] - Math.cos(a) * radius];
			}),
		);
	round(r, [x, middle], 12 + detail * 4);
	if (detail > 1 && r > 0.5)
		for (let k = 0; k < 4; k++) {
			const a = (k / 4) * Math.PI * 2;
			round(
				r * 0.4,
				[x + Math.sin(a) * r * 0.5, middle + Math.cos(a) * r * 0.5],
				10,
			);
		}
}
/** What is in a hole: its sides, its pane or its door, and what stands before that. */
export function filled(work: Work, f: Frame, it: Opening, wall: Of) {
	const { out, chance, detail } = work;
	const { deep, fill, round, bars } = it;
	const back = -deep;
	const edge = edgeOf(it, 0, detail);
	const door = fill === "door" || (fill === "none" && it.y < 0.5);
	const leaf: Of = it.leaf ?? {
		stuff: "planks",
		tint: [0.36, 0.28, 0.21],
		seed: seedOf(chance),
	};
	if (round)
		band(
			out,
			f,
			edgeOf(it, round.wide, detail, door ? 0 : round.wide),
			edge,
			round.out,
			round,
			{ from: 0, open: door },
		);
	reveal(out, f, edge, round?.out ?? 0, back, round ?? wall, {
		sill: !door || it.y > 0.05,
	});
	if (fill === "none") return;
	const inside = edgeOf(it, 0.006, detail);
	if (fill === "door") {
		sheet(out, f, inside, [], back, leaf);
		const iron: Of = { stuff: "iron", tint: [0.17, 0.165, 0.16] };
		board(
			out,
			f,
			[it.x - 0.02, it.y, back],
			[it.x + 0.02, topAt(it, it.x) - 0.02, back + 0.035],
			iron,
			{ but: "bd" },
		);
		const straight = it.high - riseOf(it);
		for (const share of [0.16, 0.52, 0.86])
			for (const side of [-1, 1]) {
				const [a, b] = [0.09, 0.46].map((k) => it.x + side * it.wide * k) as [
					number,
					number,
				];
				board(
					out,
					f,
					[Math.min(a, b), it.y + straight * share - 0.045, back],
					[Math.max(a, b), it.y + straight * share + 0.045, back + 0.025],
					iron,
					{ but: "b" },
				);
			}
		return;
	}
	sheet(
		out,
		f,
		inside,
		[],
		back,
		fill === "glass" || fill === "paper"
			? { stuff: fill, tint: [1, 1, 1], seed: seedOf(chance) }
			: { stuff: "dark", tint: [0.09, 0.085, 0.08] },
		() => (fill === "glass" ? 1 : 0.4),
	);
	if (fill === "louvres") {
		const each = detail > 1 ? 0.24 : 0.42;
		for (let y = it.y + each * 0.5; y < it.y + it.high - 0.1; y += each) {
			// (It goes as far across as the hole is wide there.)
			let half = it.wide / 2;
			while (half > 0.1 && topAt(it, it.x + half) < y + each * 0.5)
				half -= 0.05;
			bar(
				out,
				f,
				[it.x - half, y, back + 0.09],
				[it.x + half, y, back + 0.09],
				0.03,
				each * 0.95,
				leaf,
				unit([0, 1, -0.75]),
			);
		}
	}
	tracery(work, f, it, back, round ?? wall);
	for (let i = 1; i <= (detail ? (it.rails ?? 0) : 0); i++) {
		const y = it.y + ((it.high - riseOf(it)) * i) / it.rails!;
		board(
			out,
			f,
			[it.x - it.wide / 2, y - 0.02, back],
			[it.x + it.wide / 2, y + 0.02, back + 0.04],
			round ?? wall,
			{ but: "blr" },
		);
	}
	if (bars && detail)
		for (
			let x = it.x - it.wide / 2 + bars / 2;
			x < it.x + it.wide / 2;
			x += bars
		)
			board(
				out,
				f,
				[x - bars * 0.23, it.y, back + 0.06],
				[x + bars * 0.23, topAt(it, x) - 0.005, back + 0.13],
				leaf,
				{ but: "bd" },
			);
}
/**
 * An outline with holes in it, for a sheet. What goes down to the wall's foot is no hole: the outline goes up round it. (Its
 * first two corners are those of its foot.)
 */
export function cut(
	outline: readonly P[],
	openings: readonly Opening[],
	detail: number,
): readonly [readonly P[], P[][]] {
	const foot = outline[0]![1];
	const down = (it: Opening) => it.y <= foot + 1e-6 && it.head !== "circle";
	const doors = openings
		.filter(down)
		.toSorted((a, b) => a.x - b.x)
		.flatMap((it) => {
			const [left, right, ...over] = edgeOf(it, 0, detail);
			return [left!, ...over.toReversed(), right!];
		});
	return [
		[outline[0]!, ...doors, ...outline.slice(1)],
		openings.filter((it) => !down(it)).map((it) => edgeOf(it, 0, detail)),
	];
}
/** A flat wall in its frame at z = 0 with holes in it, and what is in them. */
export function pierced(
	work: Work,
	f: Frame,
	outline: readonly P[],
	openings: readonly Opening[],
	wall: Of,
) {
	sheet(work.out, f, ...cut(outline, openings, work.detail), 0, wall);
	for (const it of openings) filled(work, f, it, wall);
}
export const oblongOf = (
	x0: number,
	x1: number,
	y0: number,
	y1: number,
): P[] => [
	[x0, y0],
	[x1, y0],
	[x1, y1],
	[x0, y1],
];

/** Places round a middle, each x and z, going to the right as seen from before it; the first ones on either side of the front. */
export const ringOf = (
	sides: number,
	radius: number,
	[x, z]: P = [0, 0],
	start = -0.5,
): P[] =>
	Array.from({ length: sides }, (_, k): P => {
		const a = ((k + start) / sides) * Math.PI * 2;
		return [x + Math.sin(a) * radius, z + Math.cos(a) * radius];
	});
/** Walls between two rings with as many corners, one over the other. */
export function walls(
	out: Built,
	f: Frame,
	low: readonly P[],
	y0: number,
	high: readonly P[],
	y1: number,
	of: Of,
	open: readonly [number, number] = [1, 1],
) {
	let gone = 0;
	for (let i = 0; i < low.length; i++) {
		const n = (i + 1) % low.length;
		const [a, b, c, d] = [low[i]!, low[n]!, high[n]!, high[i]!];
		quad(
			out,
			f,
			[
				[a[0], y0, a[1]],
				[b[0], y0, b[1]],
				[c[0], y1, c[1]],
				[d[0], y1, d[1]],
			],
			of,
			{ open: [open[0], open[0], open[1], open[1]], from: [gone, y0] },
		);
		gone += Math.hypot(b[0] - a[0], b[1] - a[1]);
	}
}
/** A ring filled in, looking up, or down. */
export function lid(
	out: Built,
	f: Frame,
	ring: readonly P[],
	y: number,
	of: Of,
	up = true,
	open = 1,
) {
	const own = ring.map(([x, z]) =>
		corner(out, f, [x, y, z], [0, up ? 1 : -1, 0], of, [x, z], open),
	);
	for (let k = 2; k < own.length; k++)
		out.index.push(own[0]!, own[up ? k - 1 : k]!, own[up ? k : k - 1]!);
}
/** A pointed roof over a ring: flat faces up to one place. */
export function spire(
	out: Built,
	f: Frame,
	ring: readonly P[],
	low: number,
	top: V,
	of: Of,
) {
	ring.forEach(([x, z], i) => {
		const [u, w] = ring[(i + 1) % ring.length]!;
		const [a, b]: [V, V] = [
			[x, low, z],
			[u, low, w],
		];
		const normal = unit(cross(sub(b, a), sub(top, a)));
		const wide = Math.hypot(u - x, w - z);
		const high = Math.hypot(...sub(top, [(x + u) / 2, low, (z + w) / 2]));
		const own = [
			corner(out, f, a, normal, of, [0, 0]),
			corner(out, f, b, normal, of, [wide, 0]),
			corner(out, f, top, normal, of, [wide / 2, high]),
		];
		out.index.push(...own);
	});
}
/** A slab with its upper side at four corners, the eaves first and to the left as seen from outside. */
export function slab(
	out: Built,
	f: Frame,
	four: readonly [V, V, V, V],
	thick: number,
	of: Of,
	under: Of,
	from: P = [0, 0],
) {
	const n = unit(cross(sub(four[1], four[0]), sub(four[3], four[0])));
	const low = four.map((p): V => [
		p[0] - n[0] * thick,
		p[1] - n[1] * thick,
		p[2] - n[2] * thick,
	]) as [V, V, V, V];
	quad(out, f, four, of, { from });
	quad(out, f, [low[1], low[0], low[3], low[2]], under, {
		open: [0.5, 0.5, 0.35, 0.35],
	});
	for (let i = 0; i < 4; i++) {
		const n = (i + 1) % 4;
		if (Math.hypot(...sub(four[i]!, four[n]!)) < 1e-6) continue;
		quad(out, f, [low[i]!, low[n]!, four[n]!, four[i]!], i ? under : of);
	}
}
/**
 * A roof of two slopes over something oblong, its ridge along z and its eaves at `low`; the walls under its ends go up to
 * it if `wall` is given. Answers how high the ridge is.
 */
export function gabled(
	out: Built,
	f: Frame,
	{
		wide,
		from,
		to,
		low,
		pitch,
		over,
		reach = over,
		thick = 0.14,
		cover,
		under,
		wall,
	}: {
		wide: number;
		/** Along z. */
		from: number;
		to: number;
		low: number;
		/** Metres up for each across. */
		pitch: number;
		/** Metres past the walls at the eaves, and at the ends. */
		over: number;
		reach?: number;
		thick?: number;
		cover: Of;
		under: Of;
		wall?: Of;
	},
) {
	const half = wide / 2;
	const top = low + half * pitch;
	const lift = thick * Math.hypot(1, pitch);
	const [a, b] = [from - reach, to + reach];
	const eave = low - over * pitch + lift;
	for (const side of [1, -1] as const) {
		const [p, q] = side > 0 ? [b, a] : [a, b];
		slab(
			out,
			f,
			[
				[side * (half + over), eave, p],
				[side * (half + over), eave, q],
				[0, top + lift, q],
				[0, top + lift, p],
			],
			thick,
			cover,
			under,
		);
	}
	bar(
		out,
		f,
		[0, top + lift + 0.01, a - 0.01],
		[0, top + lift + 0.01, b + 0.01],
		thick * 1.7,
		thick * 0.9,
		{ ...cover, stuff: cover.stuff === "slate" ? "iron" : cover.stuff },
	);
	if (wall)
		for (const [z, turn] of [
			[to, 0],
			[from, Math.PI],
		] as const)
			sheet(
				out,
				within(f, [0, 0, z], turn),
				[
					[-half, low],
					[half, low],
					[0, top],
				],
				[],
				0,
				wall,
			);
	return top + lift + thick * 0.46;
}
/** Stones on top of a wall, with gaps between them to look through: along x from x0 to x1, `thick` back from z = 0. */
export function battlements(
	out: Built,
	f: Frame,
	[x0, x1]: P,
	y: number,
	{
		thick,
		high = 1.7,
		low = 0.85,
		merlon = 1.25,
		gap = 0.75,
		caps = false,
	}: {
		thick: number;
		high?: number;
		low?: number;
		merlon?: number;
		gap?: number;
		/** A point of stone on each. */
		caps?: boolean;
	},
	of: Of,
) {
	const long = x1 - x0;
	board(out, f, [x0, y, -thick], [x1, y + low, 0], of, {
		but: "d",
		laid: true,
	});
	// (It begins and ends with a stone.)
	const many = Math.max(1, Math.round((long + gap) / (merlon + gap)));
	const wide = (long - gap * (many - 1)) / many;
	if (wide < 0.2) return;
	for (let i = 0; i < many; i++) {
		const x = x0 + i * (wide + gap);
		board(out, f, [x, y + low, -thick], [x + wide, y + high, 0], of, {
			but: "d",
			laid: true,
		});
		if (caps)
			spire(
				out,
				f,
				[
					[x, 0],
					[x + wide, 0],
					[x + wide, -thick],
					[x, -thick],
				],
				y + high,
				[x + wide / 2, y + high + 0.55, -thick / 2],
				of,
			);
	}
}
/** The same round the top of a round tower. */
export function crowned(
	out: Built,
	f: Frame,
	radius: number,
	y: number,
	{
		thick,
		high = 1.7,
		low = 0.85,
		sides,
		caps = false,
	}: {
		thick: number;
		high?: number;
		low?: number;
		sides: number;
		caps?: boolean;
	},
	of: Of,
) {
	const inner = radius - thick;
	turned(
		out,
		f,
		[0, y, 0],
		[
			[radius, 0],
			[radius, low],
		],
		of,
		sides * 2,
	);
	const [near, far] = [ringOf(sides * 2, radius), ringOf(sides * 2, inner)];
	walls(out, f, far.toReversed(), y, far.toReversed(), y + low, of, [0.7, 0.9]);
	for (let i = 0; i < near.length; i++) {
		const n = (i + 1) % near.length;
		const [a, b, c, d] = [near[i]!, near[n]!, far[n]!, far[i]!];
		const at = i % 2 ? y + low : y + high;
		lid(out, f, [a, b, c, d], at, of);
		if (i % 2) continue;
		walls(out, f, [a, b, c, d], y + low, [a, b, c, d], at, of);
		if (caps)
			spire(
				out,
				f,
				[a, b, c, d],
				at,
				[(a[0] + c[0]) / 2, at + 0.55, (a[1] + c[1]) / 2],
				of,
			);
	}
}
/** Stones that stand out of a wall to carry what goes over it: along x at the face z = 0. */
export function corbels(
	out: Built,
	f: Frame,
	[x0, x1]: P,
	top: number,
	{
		by,
		high,
		wide = 0.4,
		apart = 1,
	}: { by: number; high: number; wide?: number; apart?: number },
	of: Of,
) {
	const many = manyIn(x1 - x0, apart);
	const each = (x1 - x0) / many;
	for (let i = 0; i < many; i++) {
		const x = x0 + each * (i + 0.5);
		for (const [k, share] of [
			[0, 0.5],
			[1, 1],
		] as const)
			board(
				out,
				f,
				[x - wide / 2, top - high * (1 - k / 2), 0],
				[x + wide / 2, top - (high * (1 - k)) / 2, by * share],
				of,
				{ but: "b", laid: true },
			);
	}
}
/** Steps up to a height, along x, their upper edge at z = 0 and each one lower further out. */
export function steps(
	out: Built,
	f: Frame,
	[x0, x1]: P,
	high: number,
	{ rise = 0.17, tread = 0.32 }: { rise?: number; tread?: number },
	of: Of,
) {
	const many = Math.max(1, Math.round(high / rise));
	for (let i = 1; i < many; i++)
		board(
			out,
			f,
			[x0, 0, (many - 1 - i) * tread],
			[x1, (high * i) / many, (many - i) * tread],
			of,
			{ but: "bd" },
		);
	return (many - 1) * tread;
}
/** A cross that stands up. */
export function crossOn(
	out: Built,
	f: Frame,
	[x, y, z]: V,
	high: number,
	of: Of,
) {
	const w = high * 0.045;
	board(out, f, [x - w, y, z - w], [x + w, y + high, z + w], of);
	board(
		out,
		f,
		[x - high * 0.27, y + high * 0.62, z - w],
		[x + high * 0.27, y + high * 0.71, z + w],
		of,
	);
}
/** A small roof with a point, on a block that is square: what stands on buttresses. Answers how high it goes. */
export function pinnacle(
	out: Built,
	f: Frame,
	[x, y, z]: V,
	wide: number,
	high: number,
	of: Of,
	detail: number,
) {
	const half = wide / 2;
	const low = high * 0.42;
	board(out, f, [x - half, y, z - half], [x + half, y + low, z + half], of, {
		but: "td",
		laid: true,
	});
	const ring = ringOf(4, half * 1.25 * Math.SQRT2, [x, z]);
	lid(out, f, ring, y + low, of, false, 0.6);
	spire(out, f, ring, y + low, [x, y + high, z], of);
	if (detail > 1)
		turned(
			out,
			f,
			[x, y + high - wide * 0.5, z],
			[
				[0.01, 0],
				[wide * 0.2, wide * 0.16],
				[wide * 0.2, wide * 0.3],
				[0.005, wide * 0.5],
			],
			of,
			6,
		);
}
/** Stones at an upright corner, long and short by turns, a little out of both walls: the corner at 0, the walls towards -x and -z. */
export function quoins(
	out: Built,
	f: Frame,
	[y0, y1]: P,
	of: Of,
	size: readonly [number, number, number] = [0.62, 0.34, 0.33],
) {
	const many = manyIn(y1 - y0, size[2]);
	const each = (y1 - y0) / many;
	for (let i = 0; i < many; i++) {
		const [a, b] = i % 2 ? [size[0], size[1]] : [size[1], size[0]];
		board(
			out,
			f,
			[-a, y0 + i * each + 0.006, -b],
			[0.03, y0 + (i + 1) * each - 0.006, 0.03],
			of,
			{ but: "bl", laid: true },
		);
	}
}
