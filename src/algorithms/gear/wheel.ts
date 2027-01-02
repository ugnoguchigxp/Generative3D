/**
 * Toothed wheels: `gear(asked)`. Their flanks are true involutes, so any two whose teeth are of one size run on each other,
 * however many teeth each has. A wheel lies round the z axis, the middle of its width at z = 0 and the middle of a tooth at +x;
 * of a ring the teeth look inwards, and it is a gap that is there. Metres. How they are set to one another: ./gearing.ts.
 */
import { counted, positive, within } from "../limits";
import type { Mesh } from "../mesh";
import { meshOf, solid, type Solid } from "../solid";
import { corner, four } from "../solid/pieces";
import { mix, type V } from "../vector";

export type GearAsked = {
	/** How many teeth it has. */
	teeth: number;
	/** How large they are: the pitch circle's diameter for each tooth. Wheels that run on each other have the same. */
	module: number;
	/** How wide it is along its axis. */
	wide: number;
	/** Radians by which its teeth lean along its width, as a screw's do; to the right hand if it is more than 0. */
	helix?: number;
	/** Of a bevelled wheel: the angle from its axis to its pitch cone. Its teeth get smaller towards the tip of that, at +z. */
	cone?: number;
	/** The teeth are inside a ring. */
	inside?: boolean;
	/** What it is like between its teeth and its hub. */
	body?: "solid" | "web" | "spokes";
	/** How wide the hole for its shaft is, across. */
	bore?: number;
};
/** The angle at which flanks press on each other, as on nearly all wheels. */
const PRESS = (20 * Math.PI) / 180;
/** How far a tooth goes out of the pitch circle and into it, in modules. */
const [HEAD, FOOT] = [1, 1.25];
/** So much of a tooth is left out for play, in modules. */
const PLAY = 0.03;
const TAU = Math.PI * 2;
/** How far the involute has turned where it is so steep. */
const turned = (angle: number) => Math.tan(angle) - angle;

/** Places of a tooth's edge as angles and distances from the axis, from the middle of a gap to the next; and which of them are corners. */
function toothOf(teeth: number, module: number, inside = false) {
	const pitch = (teeth * module) / 2;
	const base = pitch * Math.cos(PRESS);
	const [head, foot] = inside ? [FOOT, HEAD] : [HEAD, FOOT];
	const [top, low] = [pitch + head * module, pitch - foot * module];
	const half =
		Math.PI / 2 / teeth + ((inside ? 1 : -1) * PLAY * module) / 2 / pitch;
	/** Half as wide as the tooth is there, as an angle. */
	const at = (r: number) =>
		half +
		turned(PRESS) -
		turned(Math.acos(Math.min(1, base / Math.max(r, base))));
	const start = Math.max(low, base);
	const flank = Array.from({ length: 6 }, (_, i) => {
		const r = mix(start, top, (i / 5) ** 0.85);
		return { r, a: Math.max(at(r), 0.02 / teeth) };
	});
	if (low < base - 1e-9) flank.unshift({ r: low, a: at(base) });
	const step = TAU / teeth;
	return {
		pitch,
		top,
		low,
		/** One flank from the foot to the head, at less than the middle of the tooth. */
		flank: flank.map(({ r, a }) => ({ r, a: -a })),
		step,
	};
}
type Edge = { a: number; r: number; look: number }[];
/** The whole edge: pieces that are smooth in themselves, each place with the way that it looks (as an angle). */
function edgeOf(teeth: number, module: number, inside: boolean): Edge[] {
	const { flank, step } = toothOf(teeth, module, inside);
	const placed = (a: number, r: number) =>
		[r * Math.cos(a), r * Math.sin(a)] as const;
	const smoothed = (line: { a: number; r: number }[]): Edge =>
		line.map(({ a, r }, i) => {
			const [p, q] = [
				line[Math.max(0, i - 1)]!,
				line[Math.min(line.length - 1, i + 1)]!,
			].map((it) => placed(it.a, it.r)) as [
				readonly [number, number],
				readonly [number, number],
			];
			return { a, r, look: Math.atan2(-(q[0] - p[0]), q[1] - p[1]) };
		});
	return Array.from({ length: teeth }, (_, k) => {
		const turn = k * step;
		const up = flank.map(({ a, r }) => ({ a: turn + a, r }));
		const down = flank.toReversed().map(({ a, r }) => ({ a: turn - a, r }));
		const [next, end] = [turn + step + flank[0]!.a, down.at(-1)!];
		return [
			smoothed(up),
			smoothed([up.at(-1)!, down[0]!]),
			smoothed(down),
			smoothed([
				end,
				{ a: (end.a + next) / 2, r: end.r },
				{ a: next, r: end.r },
			]),
		];
	}).flat();
}

/** Where a place of the edge is, at a share of the width: leant as a screw's thread is, or drawn in towards the tip of a cone. */
type Lay = (a: number, r: number, t: number) => V;
/** A place that is `r` out of the axis, at an angle, at a share of the width. */
function strip(
	out: Solid,
	places: readonly { a: number; r: number; look: V }[],
	ends: readonly [number, number],
	lay: Lay,
	many = 1,
) {
	const rows = Array.from({ length: many + 1 }, (_, k) =>
		places.map(({ a, r, look }) =>
			corner(out, lay(a, r, mix(ends[0], ends[1], k / many)), look),
		),
	);
	for (let k = 0; k < many; k++)
		for (let i = 0; i + 1 < places.length; i++)
			four(
				out,
				rows[k]![i]!,
				rows[k]![i + 1]!,
				rows[k + 1]![i + 1]!,
				rows[k + 1]![i]!,
			);
}
const round = (a: number, inward = 1): V => [
	inward * Math.cos(a),
	inward * Math.sin(a),
	0,
];

export function gear(asked: GearAsked): Mesh {
	const {
		teeth,
		module,
		wide,
		helix = 0,
		cone,
		inside = false,
		body = "solid",
	} = asked;
	counted("teeth", teeth, 6, 400);
	positive("module", module);
	positive("wide", wide);
	within("helix", helix, -1.2, 1.2);
	const { pitch, low, top } = toothOf(teeth, module, inside);
	const { bore = Math.min(low * 0.3, pitch * 0.3) } = asked;
	if (!inside) within("bore", bore, 0, (low - module * 0.5) * 2);
	if (cone !== undefined) within("cone", cone, 0.05, Math.PI / 2 - 0.05);
	/** How far the tip of the cone is, along the cone; the teeth end before it. */
	const reach = cone === undefined ? Infinity : pitch / Math.sin(cone);
	if (wide > reach * 0.5)
		throw new RangeError(
			`wide goes to ${(reach * 0.5).toPrecision(3)} on a cone so small, not ${wide}`,
		);
	const out = solid();
	const lay: Lay = (a, r, t) => {
		if (cone !== undefined) {
			// (As on its back cone, square to the pitch cone; and from there smaller all the way to the tip. Within the teeth it is flat.)
			const small = 1 - (t * wide) / reach;
			const own = Math.max(r, low) - pitch;
			const [far, up] = [
				(pitch + own * Math.cos(cone)) * Math.min(1, r / low),
				own * Math.sin(cone),
			];
			const z = (pitch / Math.tan(cone)) * (1 - small) + up * small;
			return [far * small * Math.cos(a), far * small * Math.sin(a), z];
		}
		const own = a + (Math.tan(helix) * (t - 0.5) * wide) / pitch;
		return [r * Math.cos(own), r * Math.sin(own), (t - 0.5) * wide];
	};
	const rows = helix ? Math.max(2, Math.ceil(Math.abs(helix) * 8)) : 1;
	const s = inside ? -1 : 1;
	const edges = edgeOf(teeth, module, inside);
	for (const edge of edges)
		strip(
			out,
			edge.map(({ a, r, look }) => ({ a, r, look: round(look, s) })),
			[0, 1],
			lay,
			rows,
		);
	// Its two faces, from the teeth to a circle.
	const rim = inside
		? top + module * 2.2
		: body === "solid"
			? bore / 2
			: Math.max(low - module * 1.6, low * 0.8);
	// (On a cone the teeth lean, and what is within them does not: so they are two rows there.)
	const inner = cone === undefined ? [rim] : [low, rim];
	for (const t of [0, 1])
		for (const edge of edges) {
			const look: V = [0, 0, t ? 1 : -1];
			for (let i = 0; i + 1 < edge.length; i++) {
				const [p, q] = [edge[i]!, edge[i + 1]!];
				let above: [number, number] = [p.r, q.r];
				for (const to of inner) {
					const from = above;
					above = [to, to];
					if (Math.max(...from) - to < 1e-9 && !inside) continue;
					const own = [
						lay(p.a, from[0], t),
						lay(q.a, from[1], t),
						lay(q.a, to, t),
						lay(p.a, to, t),
					].map((at) => corner(out, at, look));
					four(out, own[0]!, own[1]!, own[2]!, own[3]!);
				}
			}
		}
	const sides = Math.max(24, Math.min(72, teeth * 2));
	const turns = Array.from({ length: sides + 1 }, (_, i) => (i / sides) * TAU);
	const circle = (r: number, inward: 1 | -1, at = turns) =>
		at.map((a) => ({ a, r, look: round(a, inward) }));
	// (Where the faces end that come from the teeth, there are corners at the same places as theirs.)
	const same = edges.flatMap((edge) => edge.slice(1).map(({ a }) => a));
	same.unshift(edges[0]![0]!.a);
	if (inside) {
		strip(out, circle(rim, 1, same), [0, 1], lay);
		return meshOf(out);
	}
	if (rim > 0) strip(out, circle(rim, -1, same), [0, 1], lay);
	if (body === "solid") return meshOf(out);
	const hub = Math.min(rim * 0.62, Math.max(bore * 0.95, rim * 0.24));
	within(`bore of a wheel that is not solid`, bore, 0, rim * 1.1);
	const flat = (from: number, to: number, t: number, look: V) => {
		for (let i = 0; i < sides; i++) {
			const [a, b] = [(i / sides) * TAU, ((i + 1) / sides) * TAU];
			const own = [
				lay(a, from, t),
				lay(b, from, t),
				lay(b, to, t),
				lay(a, to, t),
			].map((at) => corner(out, at, look));
			four(out, own[0]!, own[1]!, own[2]!, own[3]!);
		}
	};
	strip(out, circle(hub, 1), [0, 1], lay);
	if (bore) strip(out, circle(bore / 2, -1), [0, 1], lay);
	for (const t of [0, 1]) flat(bore / 2, hub, t, [0, 0, t ? 1 : -1]);
	const [from, to] = [0.34, 0.66];
	if (body === "web") {
		// (A little way into the rim, whose corners are at other places.)
		const into = rim + module * 0.1;
		flat(hub, into, from, [0, 0, -1]);
		flat(hub, into, to, [0, 0, 1]);
		return meshOf(out);
	}
	const many = teeth < 30 ? 4 : teeth < 60 ? 5 : 6;
	const thick = Math.min(module * 1.5, hub * 0.55);
	for (let k = 0; k < many; k++) {
		const turn = (k / many) * TAU;
		const spot = (r: number, aside: number, t: number): V => {
			const [x, y, z] = lay(0, r, t);
			const far = Math.hypot(x, y);
			return [
				far * Math.cos(turn) - aside * Math.sin(turn),
				far * Math.sin(turn) + aside * Math.cos(turn),
				z,
			];
		};
		const [r0, r1] = [hub * 0.8, rim + module * 0.4];
		const w = (r: number) => mix(thick, thick * 0.72, (r - r0) / (r1 - r0));
		for (const [side, look] of [
			[1, round(turn + Math.PI / 2)],
			[-1, round(turn - Math.PI / 2)],
		] as const) {
			const own = [
				spot(r0, side * w(r0), from),
				spot(r1, side * w(r1), from),
				spot(r1, side * w(r1), to),
				spot(r0, side * w(r0), to),
			].map((at) => corner(out, at, look));
			four(out, own[0]!, own[1]!, own[2]!, own[3]!);
		}
		for (const [t, z] of [
			[from, -1],
			[to, 1],
		] as const) {
			const own = [
				spot(r0, w(r0), t),
				spot(r1, w(r1), t),
				spot(r1, -w(r1), t),
				spot(r0, -w(r0), t),
			].map((at) => corner(out, at, [0, 0, z]));
			four(out, own[0]!, own[1]!, own[2]!, own[3]!);
		}
	}
	return meshOf(out);
}

/** A straight row of the same teeth along x, the middle of one at x = 0; its pitch line is y = 0, and the teeth look up. */
export function rack(teeth: number, module: number, wide: number, back = 2.2) {
	counted("teeth", teeth, 2, 400);
	positive("module", module);
	positive("wide", wide);
	const out = solid();
	const step = Math.PI * module;
	const slant = Math.tan(PRESS);
	const half = step / 4 - (PLAY * module) / 2;
	const [top, low] = [HEAD * module, -FOOT * module];
	const line: [number, number][] = [];
	const first = -Math.floor(teeth / 2);
	for (let k = 0; k < teeth; k++) {
		const x = (first + k) * step;
		if (!k) line.push([x - step / 2, low]);
		line.push(
			[x - half + low * slant, low],
			[x - half + top * slant, top],
			[x + half - top * slant, top],
			[x + half - low * slant, low],
			[x + step / 2, low],
		);
	}
	const under = low - back * module;
	const z = wide / 2;
	for (let i = 0; i + 1 < line.length; i++) {
		const [[x0, y0], [x1, y1]] = [line[i]!, line[i + 1]!];
		if (Math.hypot(x1 - x0, y1 - y0) < 1e-9) continue;
		const look: V = [y0 - y1, x1 - x0, 0];
		const own = [
			[x0, y0, -z],
			[x1, y1, -z],
			[x1, y1, z],
			[x0, y0, z],
		].map((at) => corner(out, at as unknown as V, look));
		four(out, own[0]!, own[1]!, own[2]!, own[3]!);
		for (const s of [-1, 1]) {
			const face = [
				[x0, y0, s * z],
				[x1, y1, s * z],
				[x1, under, s * z],
				[x0, under, s * z],
			].map((at) => corner(out, at as unknown as V, [0, 0, s]));
			four(out, face[0]!, face[1]!, face[2]!, face[3]!);
		}
	}
	const [a, b] = [line[0]![0], line.at(-1)![0]];
	for (const [places, look] of [
		[
			[
				[a, under, -z],
				[b, under, -z],
				[b, under, z],
				[a, under, z],
			],
			[0, -1, 0],
		],
		...([
			[a, -1],
			[b, 1],
		].map(([x, s]) => [
			[
				[x, under, -z],
				[x, low, -z],
				[x, low, z],
				[x, under, z],
			],
			[s, 0, 0],
		]) as [V[], V][]),
	] as [V[], V][]) {
		const own = places.map((at) => corner(out, at, look));
		four(out, own[0]!, own[1]!, own[2]!, own[3]!);
	}
	return meshOf(out);
}

/** A screw that turns a wheel by one tooth each time it goes round: its thread has a rack's teeth, along its axis (z). */
export function worm(turns: number, module: number, pitch: number) {
	within("turns", turns, 1, 20);
	positive("module", module);
	within("pitch", pitch, module * 1.8, module * 40);
	const out = solid();
	const step = Math.PI * module;
	const slant = Math.tan(PRESS);
	const half = step / 4 - (PLAY * module) / 2;
	const [head, foot] = [HEAD * module, -FOOT * module];
	/** Its section along the axis, from one gap to the next. */
	const section: [number, number][] = [
		[-step / 2, foot],
		[-half + foot * slant, foot],
		[-half + head * slant, head],
		[half - head * slant, head],
		[half - foot * slant, foot],
		[step / 2, foot],
	];
	const round_ = 28;
	const many = Math.ceil(turns * round_);
	/** It runs out at both ends: there its thread sinks into the shaft. */
	const at = (i: number, [z, up]: [number, number]): V => {
		const a = (i / round_) * TAU;
		const end = Math.min(1, Math.min(i, many - i) / (round_ * 0.45));
		const r = pitch + mix(foot, up, end);
		return [
			r * Math.cos(a),
			r * Math.sin(a),
			z + (i / round_ - turns / 2) * step,
		];
	};
	for (let k = 0; k + 1 < section.length; k++) {
		const [p, q] = [section[k]!, section[k + 1]!];
		if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-9) continue;
		const rows = Array.from({ length: many + 1 }, (_, i) => {
			const a = (i / round_) * TAU;
			const [along, up] = [q[0] - p[0], q[1] - p[1]];
			const look: V = [along * Math.cos(a), along * Math.sin(a), -up];
			return [corner(out, at(i, p), look), corner(out, at(i, q), look)];
		});
		for (let i = 0; i < many; i++)
			four(out, rows[i]![0]!, rows[i]![1]!, rows[i + 1]![1]!, rows[i + 1]![0]!);
	}
	// The shaft that it is cut from
	const long = (turns / 2 + 1.1) * step;
	const r = pitch + foot;
	const ring = (z: number, far: number, look: (a: number) => V) =>
		Array.from({ length: round_ }, (_, i) => {
			const a = (i / round_) * TAU;
			return corner(out, [far * Math.cos(a), far * Math.sin(a), z], look(a));
		});
	const sides = [-long, long].map((z) => ring(z, r * 0.995, (a) => round(a)));
	for (let i = 0; i < round_; i++) {
		const j = (i + 1) % round_;
		four(out, sides[0]![i]!, sides[0]![j]!, sides[1]![j]!, sides[1]![i]!);
	}
	for (const s of [-1, 1] as const) {
		const edge = ring(s * long, r * 0.995, () => [0, 0, s]);
		const middle = corner(out, [0, 0, s * long], [0, 0, s]);
		for (let i = 0; i < round_; i += 2)
			four(
				out,
				middle,
				edge[i]!,
				edge[(i + 1) % round_]!,
				edge[(i + 2) % round_]!,
			);
	}
	return meshOf(out);
}
