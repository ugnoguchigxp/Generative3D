/** What the houses, the mosque and the street are put together with. */
import {
	bar,
	board,
	built,
	corner,
	frame,
	point,
	quad,
	sheet,
	toned,
	turned,
	type Built,
	type Frame,
	type Of,
	type P,
	type Rgb,
} from "../house/pieces";
import type { HouseStuff } from "../house/stuffs";
import { triangulated } from "../triangles";
import type { V } from "../vector";
import { far, inset, outward, sidesOf, type At } from "./ground";

export const fittingNames = [
	"roshan",
	"takhrim",
	"gate",
	"alem",
	"lantern",
	"jar",
	"spice",
	"rugs",
	"copper",
	"crock",
	"bowls",
	"tray",
	"pots",
	"bins",
	"bolts",
	"rug",
	"stool",
	"scales",
	"basket",
	"herb",
	"palm",
] as const;
export type FittingName = (typeof fittingNames)[number];
/** A made thing of a size of its own, and where it is put. `wide`: how much wider than high it is made. */
export type Fitting = {
	name: FittingName;
	x: number;
	y: number;
	z: number;
	turn: number;
	scale: number;
	wide: number;
	tint: Rgb;
	/** Under a roof, where no sun falls on it, and from afar nobody sees it. */
	indoors: boolean;
};
export type Tree = {
	x: number;
	y: number;
	z: number;
	high: number;
	turn: number;
};
export type Yard = { shape: Built; fittings: Fitting[]; trees: Tree[] };
export const yard = (): Yard => ({ shape: built(), fittings: [], trees: [] });

export const HOME = frame([0, 0, 0]);
export const of = (stuff: HouseStuff, tint: Rgb, seed = 0): Of => ({
	stuff,
	tint,
	seed: Math.floor(seed) % 256,
});
const plain: Rgb = [1, 1, 1];
/** The made things of wood are of this tone in their files; what they are given is what makes it another. */
export const teak: Rgb = [0.42, 0.31, 0.22];
export const stained = (wood: Rgb): Rgb => [
	wood[0] / teak[0],
	wood[1] / teak[1],
	wood[2] / teak[2],
];
export const shade = (tint: Rgb, by: number): Rgb =>
	toned(tint, by).map((v) => Math.min(1, v)) as unknown as Rgb;
export const pick = <T>(list: readonly T[], chance: number) =>
	list[Math.min(list.length - 1, Math.floor(chance * list.length))]!;

export function put(
	{ fittings }: Yard,
	name: FittingName,
	f: Frame,
	at: V,
	{
		scale = 1,
		wide = 1,
		tint = plain,
		turn = 0,
		indoors = false,
	}: Partial<
		Pick<Fitting, "scale" | "wide" | "tint" | "turn" | "indoors">
	> = {},
) {
	const [x, y, z] = point(f, at);
	fittings.push({
		name,
		x,
		y,
		z,
		turn: Math.atan2(f.z[0], f.z[2]) + turn,
		scale,
		wide,
		tint,
		indoors,
	});
}
/** The frame of a side: along it from `a`, looking out. */
export function facing(a: At, b: At, y = 0): Frame {
	const n = outward(a, b);
	return frame([a[0], y, a[1]], Math.atan2(n[0], n[1]));
}

export type Head = "flat" | "round" | "pointed";
/** A hole in a wall: the middle of its foot, and how wide and high it is at most. */
export type Hole = {
	x: number;
	y: number;
	wide: number;
	high: number;
	head: Head;
};
const riseOf = ({ wide, head }: Hole) =>
	head === "flat" ? 0 : (wide / 2) * (head === "round" ? 1 : 1.24);
/** The edge of a hole, `out` metres outside it, from its lower left corner round to the left as seen from before it. */
export function ring(hole: Hole, out = 0, foot = 0, steps = 6): P[] {
	const { x, y, wide, high } = hole;
	const half = wide / 2;
	const rise = riseOf(hole);
	const low: P[] = [
		[x - half - out, y - foot],
		[x + half + out, y - foot],
	];
	if (!rise)
		return [
			...low,
			[x + half + out, y + high + out],
			[x - half - out, y + high + out],
		];
	// Two bows that meet at the top, each about a middle on the far side.
	const r = (half * half + rise * rise) / (2 * half);
	const off = half - r;
	const most = Math.acos(Math.min(1, -off / (r + out)));
	const right = Array.from({ length: steps + 1 }, (_, k): P => {
		const a = (most * k) / steps;
		return [
			off + (r + out) * Math.cos(a),
			y + high - rise + (r + out) * Math.sin(a),
		];
	});
	return [
		...low,
		...right.map(([u, v]): P => [x + u, v]),
		...right
			.slice(0, -1)
			.toReversed()
			.map(([u, v]): P => [x - u, v]),
	];
}
/** A stretch of wall with holes side by side in it. Those that stand on its foot are open below. */
export function pierced(
	out: Built,
	f: Frame,
	[left, right]: P,
	[low, high]: P,
	holes: readonly Hole[],
	stuff: Of,
	z = 0,
	steps = 6,
) {
	if (right - left < 0.01 || high - low < 0.01) return;
	const all = holes.toSorted((a, b) => a.x - b.x);
	let begin = left;
	for (let i = 0; i < Math.max(1, all.length); i++) {
		const [own, next] = [all[i], all[i + 1]];
		const end =
			own && next ? (own.x + own.wide / 2 + next.x - next.wide / 2) / 2 : right;
		const edge = own && ring(own, 0, 0, steps);
		const stands = own && own.y <= low + 0.001;
		sheet(
			out,
			f,
			[
				[begin, low],
				...(edge && stands
					? [edge[0]!, ...edge.slice(2).toReversed(), edge[1]!]
					: []),
				[end, low],
				[end, high],
				[begin, high],
			],
			edge && !stands ? [edge] : [],
			z,
			stuff,
		);
		begin = end;
	}
}
/** The sides of a hole and what closes it, `deep` behind the wall's face. */
export function recess(
	out: Built,
	f: Frame,
	hole: Hole,
	deep: number,
	side: Of,
	back?: Of,
	z = 0,
	steps = 6,
) {
	const edge = ring(hole, 0, 0, steps);
	for (const [i, a] of edge.entries()) {
		const b = edge[(i + 1) % edge.length]!;
		quad(
			out,
			f,
			[
				[a[0], a[1], z],
				[b[0], b[1], z],
				[b[0], b[1], z - deep],
				[a[0], a[1], z - deep],
			],
			side,
			{ open: [0.95, 0.95, 0.55, 0.55] },
		);
	}
	if (back)
		sheet(out, f, ring(hole, 0.004, 0, steps), [], z - deep, back, () => 0.8);
}
/** A band round a hole that stands out of the wall. `foot`: how far below it goes; none, and it stands on the ground. */
export function edging(
	out: Built,
	f: Frame,
	hole: Hole,
	wide: number,
	proud: number,
	stuff: Of,
	foot = 0,
	steps = 6,
) {
	const [outer, inner] = [
		ring(hole, wide, foot, steps),
		ring(hole, 0, 0, steps),
	];
	for (let i = foot ? 0 : 1; i < outer.length; i++) {
		const n = (i + 1) % outer.length;
		const [a, b, c, d] = [outer[i]!, outer[n]!, inner[n]!, inner[i]!];
		const at = ([x, y]: P, z: number): V => [x, y, z];
		quad(
			out,
			f,
			[at(a, proud), at(b, proud), at(c, proud), at(d, proud)],
			stuff,
		);
		quad(out, f, [at(b, proud), at(a, proud), at(a, 0), at(b, 0)], stuff, {
			open: [1, 1, 0.8, 0.8],
		});
		quad(out, f, [at(d, proud), at(c, proud), at(c, 0), at(d, 0)], stuff, {
			open: [1, 1, 0.7, 0.7],
		});
	}
}
/** A level face over an outline on the ground, seen from above or from below. */
export function deck(
	out: Built,
	line: readonly At[],
	holes: readonly (readonly At[])[],
	y: number,
	stuff: Of,
	up = true,
	open = 1,
	grain = 1,
) {
	const rings = [line, ...holes];
	const first = out.position.length / 3;
	for (const own of rings)
		for (const [x, z] of own)
			corner(
				out,
				HOME,
				[x, y, z],
				[0, up ? 1 : -1, 0],
				stuff,
				[x * grain, z * grain],
				open,
			);
	const index = triangulated(rings.map((own) => own.flat()));
	for (let i = 0; i < index.length; i += 3) {
		const [a, b, c] = [index[i]!, index[i + 1]!, index[i + 2]!];
		out.index.push(first + a, first + (up ? b : c), first + (up ? c : b));
	}
}
/** A plain wall round the inside of an outline, looking inward. */
export function lining(
	out: Built,
	line: readonly At[],
	low: number,
	high: number,
	stuff: Of,
	open: readonly number[] = [0.8, 0.8, 1, 1],
) {
	for (const [a, b] of sidesOf(line)) {
		const long = far(a, b);
		quad(
			out,
			facing(b, a),
			[
				[0, low, 0],
				[long, low, 0],
				[long, high, 0],
				[0, high, 0],
			],
			stuff,
			{ open, from: [a[0] + a[1], low] },
		);
	}
}
/** What stands about a flat roof: its inner side, and a course laid along its top that stands out a little. */
export function parapet(
	out: Built,
	line: readonly At[],
	roof: number,
	high: number,
	thick: number,
	wall: Of,
	top: Of,
	proud = 0.05,
	course = 0.08,
) {
	const inner = inset(line, thick);
	lining(out, inner, roof, high, wall);
	const outer = proud ? inset(line, -proud) : line;
	deck(out, outer, [inner], high + course, top);
	for (const [a, b] of sidesOf(outer))
		quad(
			out,
			facing(a, b),
			[
				[0, high - 0.02, 0],
				[far(a, b), high - 0.02, 0],
				[far(a, b), high + course, 0],
				[0, high + course, 0],
			],
			top,
		);
	if (proud)
		deck(out, outer, [line.map((p): At => p)], high - 0.02, top, false, 0.7);
	lining(out, inner, high, high + course, top);
	return inner;
}
/** A box in a frame, by its corners. Its grain lies as a wall's does, but that of a beam or a post runs along it. */
export const box = (
	out: Built,
	f: Frame,
	stuff: Of,
	low: V,
	high: V,
	but = "",
	open = 1,
) =>
	board(out, f, low, high, stuff, {
		but,
		open,
		laid: stuff.stuff !== "timber",
	});
/** Flat sides about an upright line, narrower or wider above: `sides` of them. */
export function prism(
	out: Built,
	[x, z]: At,
	sides: number,
	[r0, r1]: P,
	[y0, y1]: P,
	stuff: Of,
	turn = 0,
) {
	const at = (k: number, r: number, y: number): V => {
		const a = turn + ((k + 0.5) / sides) * Math.PI * 2;
		return [x + r * Math.cos(a), y, z - r * Math.sin(a)];
	};
	for (let k = 0; k < sides; k++)
		quad(
			out,
			HOME,
			[at(k, r0, y0), at(k + 1, r0, y0), at(k + 1, r1, y1), at(k, r1, y1)],
			stuff,
			{
				from: [(k * 2 * Math.PI * r0) / sides, y0],
			},
		);
}
/** The corners of the same, on the ground. */
export const polygon = ([x, z]: At, sides: number, r: number, turn = 0): At[] =>
	Array.from({ length: sides }, (_, k): At => {
		const a = turn + ((k + 0.5) / sides) * Math.PI * 2;
		return [x + r * Math.cos(a), z - r * Math.sin(a)];
	});
/** A dome: `keel` draws it up to a point. */
export function dome(
	out: Built,
	[x, z]: At,
	y: number,
	r: number,
	high: number,
	stuff: Of,
	{ sides = 20, rows = 8, keel = 0 } = {},
) {
	const first = out.position.length / 3;
	turned(
		out,
		HOME,
		[x, y, z],
		Array.from({ length: rows + 1 }, (_, k): P => {
			const a = ((k / rows) * Math.PI) / 2;
			const swell = 1 + keel * 0.35 * Math.sin(2 * a);
			return [
				Math.max(0.001, r * Math.cos(a) * swell),
				high * (Math.sin(a) + keel * 0.18 * (k / rows) ** 3),
			];
		}),
		stuff,
		sides,
	);
	// What is laid on by hand has no courses: its grain lies as if from above, and not drawn together at the top.
	if (stuff.stuff !== "earth" && stuff.stuff !== "plaster") return;
	for (let i = first; i < out.position.length / 3; i++) {
		out.grain[2 * i] = out.position[3 * i]!;
		out.grain[2 * i + 1] =
			out.position[3 * i + 2]! * 0.8 + out.position[3 * i + 1]!;
	}
}
/** A cloth that hangs between four corners, seen from both sides. */
export function sail(
	out: Built,
	[a, b, c, d]: readonly [V, V, V, V],
	sag: number,
	stuff: Of,
	[n, m] = [6, 4],
) {
	const at = (i: number, j: number): V => {
		const [s, t] = [i / n, j / m];
		const mix = (k: 0 | 1 | 2) =>
			(a[k] * (1 - s) + b[k] * s) * (1 - t) + (d[k] * (1 - s) + c[k] * s) * t;
		return [
			mix(0),
			mix(1) - sag * (1 - (2 * s - 1) ** 2) * (0.55 + 0.45 * (2 * t - 1) ** 2),
			mix(2),
		];
	};
	const e = 0.01;
	for (const side of [1, -1]) {
		const first = out.position.length / 3;
		for (let j = 0; j <= m; j++)
			for (let i = 0; i <= n; i++) {
				const p = at(i, j);
				const [u, v] = [at(i + e, j), at(i, j + e)];
				const w: V = [
					(v[1] - p[1]) * (u[2] - p[2]) - (v[2] - p[2]) * (u[1] - p[1]),
					(v[2] - p[2]) * (u[0] - p[0]) - (v[0] - p[0]) * (u[2] - p[2]),
					(v[0] - p[0]) * (u[1] - p[1]) - (v[1] - p[1]) * (u[0] - p[0]),
				];
				const s = (Math.sign(w[1]) || 1) * side;
				const long = Math.hypot(...w) || 1;
				corner(
					out,
					HOME,
					p,
					[(w[0] * s) / long, (w[1] * s) / long, (w[2] * s) / long],
					stuff,
					[(i / n) * 4, (j / m) * 3],
					side > 0 ? 1 : 0.9,
				);
			}
		const [p, q, r] = [at(0, 0), at(1, 0), at(0, 1)];
		const left =
			(q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]) > 0;
		for (let j = 0; j < m; j++)
			for (let i = 0; i < n; i++) {
				const k = first + j * (n + 1) + i;
				const [k1, k2, k3] = [k + 1, k + n + 2, k + n + 1];
				if (left === side > 0) out.index.push(k, k1, k2, k, k2, k3);
				else out.index.push(k, k2, k1, k, k3, k2);
			}
	}
}
export { bar, frame, turned };
export type { Built, Frame, Of, P, Rgb, V, At };
