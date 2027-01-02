/**
 * What holds land and water apart: quays and floors that go round with the rings, the channels in them, the broad way with its
 * stairs and bridges and the water that runs beside it, the walls with their towers, and the passages for boats.
 */
import { board, quad, toned, within } from "../house/pieces";
import type { V } from "../vector";
import { ball, festoon, hanging, pot } from "./goods";
import { shed } from "./harbour";
import { water } from "./house";
import {
	BLACK,
	block,
	type Built,
	bush,
	type Chance,
	cut,
	dark,
	type Frame,
	frame,
	glow,
	type Look,
	metal,
	type Of,
	opening,
	type P,
	type Rgb,
	raised,
	rim,
	risen,
	slabs,
	smooth,
	timber,
	turned,
	WHITE,
} from "./kit";
import {
	around,
	beside,
	LANES,
	PAVED,
	type Passage,
	type Plan,
	type Stretch,
	WAY,
} from "./plan";

const HERE = frame([0, 0, 0]);
/** How far under the water its beds and the feet of its walls go. */
const BED = 3.6;

/** The angles of a run round a circle, in steps no longer than so many metres. */
function stepsOf(a0: number, a1: number, r: number, long: number) {
	const n = Math.max(1, Math.ceil((Math.abs(a1 - a0) * r) / long));
	return Array.from({ length: n + 1 }, (_, k) => a0 + ((a1 - a0) * k) / n);
}
export const on = (r: number, a: number, y: number): V => {
	const [x, z] = around(r, a);
	return [x, y, z];
};
/** A wall that goes round, from `y0` up to `y1`, seen from outside or from within; `lean`: so much further back above. */
export function curved(
	out: Built,
	r: number,
	[a0, a1]: readonly [number, number],
	y0: number,
	y1: number,
	of: Of,
	{
		inward = false,
		lean = 0,
		long = 5,
	}: { inward?: boolean; lean?: number; long?: number } = {},
) {
	const top = r + (inward ? lean : -lean);
	const list = stepsOf(a0, a1, r, long);
	for (let k = 1; k < list.length; k++) {
		const [a, b] = inward ? [list[k]!, list[k - 1]!] : [list[k - 1]!, list[k]!];
		quad(
			out,
			HERE,
			[on(r, a, y0), on(r, b, y0), on(top, b, y1), on(top, a, y1)],
			of,
			{ from: [(inward ? -a : a) * r, y0] },
		);
	}
}
/** A level ring; its slabs go round with it. */
export function ring(
	out: Built,
	r0: number,
	r1: number,
	y: number,
	of: Of,
	span: (r: number) => readonly [number, number] = beside,
	long = 6,
) {
	const [s0, s1] = [span(r0), span(r1)];
	const n = Math.max(1, Math.ceil(((s1[1] - s1[0]) * r1) / long));
	const at = (s: readonly [number, number], k: number) =>
		s[0] + ((s[1] - s[0]) * k) / n;
	const middle = (r0 + r1) / 2;
	for (let k = 0; k < n; k++) {
		const [a, b, c, d] = [at(s1, k), at(s1, k + 1), at(s0, k + 1), at(s0, k)];
		const first = out.position.length / 3;
		quad(
			out,
			HERE,
			[on(r1, a, y), on(r1, b, y), on(r0, c, y), on(r0, d, y)],
			of,
		);
		for (const [i, [r, angle]] of (
			[
				[r1, a],
				[r1, b],
				[r0, c],
				[r0, d],
			] as const
		).entries()) {
			out.grain[(first + i) * 2] = angle * middle;
			out.grain[(first + i) * 2 + 1] = r;
		}
	}
}
/** Stones along an edge that goes round: from `r0` to `r1`, up to `y`. */
export function kerb(
	out: Built,
	r0: number,
	r1: number,
	y0: number,
	y1: number,
	of: Of,
	span: (r: number) => readonly [number, number] = beside,
) {
	curved(out, r1, span(r1), y0, y1, of);
	curved(out, r0, span(r0), y0, y1, of, { inward: true });
	ring(out, r0, r1, y1, of, span);
}

/** The face of a ring's wall, `clad` of it under plates of metal from its top down. `put`: how far out a depth is. */
export function faced(
	out: Built,
	span: readonly [number, number],
	put: (dr: number) => number,
	inward: boolean,
	[dr, y0, y1, lean]: readonly [number, number, number, number],
	stone: Of,
	band: Rgb | undefined,
	clad: number,
) {
	const share = (y: number) => (y - y0) / (y1 - y0);
	const edge = band ? y1 - (y1 - y0) * clad : y1;
	const side = (more: number, a: number, b: number, of: Of) =>
		curved(out, put(dr + more - lean * share(a)), span, a, b, of, {
			inward,
			lean: lean * (share(b) - share(a)),
		});
	if (edge > y0) side(0, y0, edge, stone);
	if (!band || edge === y1) return;
	side(0.03, edge, y1, metal(band));
	// Where one row of plates laps over the next.
	const rows = Math.max(1, Math.round((y1 - edge) / 1.15));
	for (let k = 0; k < rows; k++) {
		const y = edge + ((y1 - edge) * k) / rows;
		side(0.07, y, y + 0.09, metal(toned(band, 0.8)));
	}
}
/** A quay's wall in the city's three stones, with a wet foot, bands and an edge to sit on. `towards`: where the water is. */
function quay(
	out: Built,
	r: number,
	y: number,
	inward: boolean,
	tones: readonly [Rgb, Rgb],
	band: Rgb | undefined,
	gaps: readonly (readonly [number, number, number])[],
	clad = 0,
) {
	const [low, high] = tones;
	// (Where a passage or a stair goes through it the wall ends, at its own angles.)
	const [a0, a1] = beside(r);
	const cuts = gaps
		.map(
			([angle, half]) =>
				[angle < 0 ? angle + 2 * Math.PI : angle, half / r] as const,
		)
		.toSorted((p, q) => p[0] - q[0]);
	const spans: [number, number][] = [];
	let from = a0;
	for (const [angle, half] of cuts) {
		spans.push([from, angle - half]);
		from = angle + half;
	}
	spans.push([from, a1]);
	const sign_ = inward ? -1 : 1;
	const put = (dr: number) => r + sign_ * dr;
	const side = (
		span: readonly [number, number],
		dr: number,
		y0: number,
		y1: number,
		of: Of,
		lean = 0,
	) => curved(out, put(dr), span, y0, y1, of, { inward, lean });
	const tall = y > 5;
	for (const span of spans) {
		side(span, 0.34, -BED, 0.42, cut(BLACK, 2), 0);
		ringed(out, span, put(0.34), put(0.1), 0.42, cut(BLACK, 3));
		const rows = [0.1, 0.42, y - 0.62, tall ? 0.3 : 0.1] as const;
		faced(out, span, put, inward, rows, cut(low, 2, 5), band, clad);
		if (tall) {
			side(span, 0.0, y * 0.52, y * 0.52 + 0.5, cut(high, 3));
			ringed(out, span, put(0), put(-0.2), y * 0.52 + 0.5, cut(high, 3));
		}
	}
	// What a passage leaves of the wall over it.
	for (const [angle, half, top] of gaps) {
		const span = [
			(angle < 0 ? angle + 2 * Math.PI : angle) - half / r,
			(angle < 0 ? angle + 2 * Math.PI : angle) + half / r,
		] as const;
		if (top < y - 0.62) {
			const rows = [0.1, top, y - 0.62, 0] as const;
			const own = Math.min(1, (clad * (y - 1.04)) / (y - 0.62 - top));
			faced(out, span, put, inward, rows, cut(low, 2, 5), band, own);
		}
	}
	const all = beside(r);
	side(all, 0.2, y - 0.62, y - 0.2, cut(high, 3));
	under_(out, all, put(0.2), put(0), y - 0.62, cut(high, 3));
	if (band) {
		side(all, 0.23, y - 0.52, y - 0.44, metal(band));
	}
	// The edge: one can sit on it, or tie a boat to it.
	const [e0, e1] = inward ? [put(0.2), put(-0.36)] : [put(-0.36), put(0.2)];
	kerb(out, e0, e1, y - 0.2, y + 0.3, cut(high, 3));
}
/** A narrow level ring between two radii whichever comes first. */
export const ringed = (
	out: Built,
	span: readonly [number, number],
	ra: number,
	rb: number,
	y: number,
	of: Of,
) => ring(out, Math.min(ra, rb), Math.max(ra, rb), y, of, () => span);
export function under_(
	out: Built,
	span: readonly [number, number],
	ra: number,
	rb: number,
	y: number,
	of: Of,
) {
	const [r0, r1] = [Math.min(ra, rb), Math.max(ra, rb)];
	const list = stepsOf(span[0], span[1], r1, 5);
	for (let k = 1; k < list.length; k++)
		quad(
			out,
			HERE,
			[
				on(r0, list[k - 1]!, y),
				on(r0, list[k]!, y),
				on(r1, list[k]!, y),
				on(r1, list[k - 1]!, y),
			],
			of,
		);
}
/** A channel in a floor: its walls, its edges and the water in it. `ends`: what it comes out from under at the broad way. */
function channel(
	out: Built,
	{ r0, r1, y, floor }: Plan["channels"]["outer"],
	look: Look,
	edge = 0.34,
) {
	const deep = Math.min(0.75, (r1 - r0) * 0.6);
	const pale = cut(WHITE, 3);
	curved(out, r0, beside(r0), floor - deep - 0.3, floor, cut(BLACK, 1));
	curved(out, r1, beside(r1), floor - deep - 0.3, floor, cut(BLACK, 1), {
		inward: true,
	});
	ring(
		out,
		r0,
		r1,
		look.flow > 0 ? y : floor - deep,
		look.flow > 0 ? water(1) : slabs(),
	);
	const lip = edge > 0.3 ? 0.12 : 0.05;
	kerb(out, r0 - edge, r0 + 0.05, floor, floor + lip, pale);
	kerb(out, r1 - 0.05, r1 + edge, floor, floor + lip, pale);
	// At the broad way it goes into the dark under the paving. (Not in the plane of the wall there, that would flicker with it.)
	for (const s of [-1, 1]) {
		const [x, z0, z1] = [
			s * (PAVED + 0.04),
			Math.sqrt(r0 * r0 - PAVED * PAVED),
			Math.sqrt(r1 * r1 - PAVED * PAVED),
		];
		const four: [V, V, V, V] = [
			[x, floor - deep - 0.3, z0],
			[x, floor - deep - 0.3, z1],
			[x, floor, z1],
			[x, floor, z0],
		];
		quad(out, HERE, s < 0 ? four : [four[1], four[0], four[3], four[2]], dark);
	}
}
/** A channel over the floor from one place to the next: its two edges, and the water that runs in it. */
export function rill(
	out: Built,
	[ax, az]: P,
	[bx, bz]: P,
	y: number,
	wide: number,
	look: Look,
) {
	const long = Math.hypot(bx - ax, bz - az);
	const f = frame([ax, y, az], Math.atan2(bx - ax, bz - az));
	const stone = cut(WHITE, 3);
	for (const s of [-1, 1])
		board(
			out,
			f,
			[s * (wide / 2 + 0.09) - 0.09, -0.1, 0],
			[s * (wide / 2 + 0.09) + 0.09, 0.07, long],
			stone,
			{ but: "d" },
		);
	const first = out.position.length / 3;
	const own: [V, V, V, V] = [
		[-wide / 2, 0.025, long],
		[wide / 2, 0.025, long],
		[wide / 2, 0.025, 0],
		[-wide / 2, 0.025, 0],
	];
	quad(out, f, own, look.flow > 0 ? water(1) : slabs());
	for (const [i, [g, h]] of (
		[
			[long, 0],
			[long, 1],
			[0, 1],
			[0, 0],
		] as const
	).entries()) {
		out.grain[(first + i) * 2] = g;
		out.grain[(first + i) * 2 + 1] = h * wide;
	}
}
/** A slab over a channel where a lane crosses it, with low sides. */
function footbridge(
	out: Built,
	a: number,
	r0: number,
	r1: number,
	y: number,
	wide: number,
	of: Of,
) {
	const f = frame(on(r0 - 0.75, a, y), a);
	const long = r1 - r0 + 1.5;
	const steps = [0.13, 0.26];
	for (const [k, h] of steps.entries()) {
		const in_ = k * 0.34;
		board(
			out,
			f,
			[-wide / 2, k ? steps[k - 1]! : 0, in_],
			[wide / 2, h, long - in_],
			k ? slabs() : of,
			{ laid: true, but: k ? "d" : "" },
		);
	}
	for (const s of [-1, 1]) {
		const x = s * (wide / 2 - 0.1);
		board(
			out,
			f,
			[x - 0.13, 0.13, 0.1],
			[x + 0.13, 0.72, long - 0.1],
			cut(WHITE, 3),
			{ but: "d" },
		);
	}
}

/** Steps up from `z0` to `z1`, as wide as from `x0` to `x1`. */
export function stairs(
	out: Built,
	f: Frame,
	[x0, x1]: P,
	{ z0, z1, y0, y1 }: Pick<Stretch, "z0" | "z1" | "y0" | "y1">,
	of: Of,
) {
	const many = Math.round((y1 - y0) / 0.14);
	const [run, rise] = [(z0 - z1) / many, (y1 - y0) / many];
	for (let k = 0; k < many; k++) {
		const [z, y] = [z0 - run * k, y0 + rise * k];
		quad(
			out,
			f,
			[
				[x0, y, z],
				[x1, y, z],
				[x1, y + rise, z],
				[x0, y + rise, z],
			],
			of,
			{ from: [x0, y], open: [0.75, 0.75, 1, 1] },
		);
		quad(
			out,
			f,
			[
				[x0, y + rise, z],
				[x1, y + rise, z],
				[x1, y + rise, z - run],
				[x0, y + rise, z - run],
			],
			of,
			{ from: [x0, k * run], open: [1, 1, 0.8, 0.8] },
		);
	}
}
/** A stone trough with water in it, its faces along a line in the plane of z and y: `line` tells where the water's face is. */
function trough(
	out: Built,
	x0: number,
	x1: number,
	line: readonly P[],
	foot: readonly number[],
	of: Of,
	how: Of,
	edge = 0.16,
	lip = 0.1,
) {
	for (let k = 1; k < line.length; k++) {
		const [[za, ya], [zb, yb]] = [line[k - 1]!, line[k]!];
		const [fa, fb] = [foot[k - 1]!, foot[k]!];
		const at = (x: number, z: number, y: number): V => [x, y, z];
		const [ta, tb] = [ya + lip, yb + lip];
		// (z falls from a to b.)
		quad(
			out,
			HERE,
			[at(x1, za, fa), at(x1, zb, fb), at(x1, zb, tb), at(x1, za, ta)],
			of,
			{ from: [-za, 0] },
		);
		quad(
			out,
			HERE,
			[at(x0, zb, fb), at(x0, za, fa), at(x0, za, ta), at(x0, zb, tb)],
			of,
			{ from: [za, 0] },
		);
		for (const [a, b] of [
			[x0, x0 + edge],
			[x1 - edge, x1],
		] as const)
			quad(
				out,
				HERE,
				[at(a, za, ta), at(b, za, ta), at(b, zb, tb), at(a, zb, tb)],
				of,
			);
		quad(
			out,
			HERE,
			[
				at(x0 + edge, zb, yb - 0.1),
				at(x0 + edge, za, ya - 0.1),
				at(x0 + edge, za, ta),
				at(x0 + edge, zb, tb),
			].toReversed() as [V, V, V, V],
			of,
		);
		quad(
			out,
			HERE,
			[
				at(x1 - edge, za, ya - 0.1),
				at(x1 - edge, zb, yb - 0.1),
				at(x1 - edge, zb, tb),
				at(x1 - edge, za, ta),
			].toReversed() as [V, V, V, V],
			of,
		);
		// The water's grain runs with it, down from the island.
		const far = Math.hypot(za - zb, ya - yb);
		const first = out.position.length / 3;
		quad(
			out,
			HERE,
			[
				at(x0 + edge, za, ya),
				at(x1 - edge, za, ya),
				at(x1 - edge, zb, yb),
				at(x0 + edge, zb, yb),
			],
			how,
		);
		for (const [i, [g, h]] of (
			[
				[0, 0],
				[0, 1],
				[far, 1],
				[far, 0],
			] as const
		).entries()) {
			out.grain[(first + i) * 2] = za + g * -1;
			out.grain[(first + i) * 2 + 1] = h * (x1 - x0);
		}
	}
}
/** An opening of a bridge: nearly round, of straight pieces, as its stones are heavy. */
const span = (w: number, y0: number, y1: number): P[] => {
	const h = y1 - y0;
	return [
		[-w / 2, y0 + h * 0.3],
		[-w * 0.4, y0 + h * 0.66],
		[-w * 0.2, y0 + h * 0.93],
		[0, y1],
		[w * 0.2, y0 + h * 0.93],
		[w * 0.4, y0 + h * 0.66],
		[w / 2, y0 + h * 0.3],
	];
};
/** A bridge of the broad way: arches on piers, the way, and on both sides a trough that carries water across. */
function bridge(
	out: Built,
	{ z0, z1, y0: y }: Stretch,
	arches: number,
	[low, high]: readonly [Rgb, Rgb],
	look: Look,
) {
	const long = z0 - z1;
	const pier = 1.5;
	const w = (long - pier * (arches - 1)) / arches;
	const [xa, xb] = [-PAVED, PAVED];
	const [crown, spring] = [y - 0.62, 0.2];
	const wall = cut(low, 2, 7);
	const stone = cut(high, 3);
	const line = span(w, spring, crown);
	for (let k = 0; k < arches; k++) {
		const middle = z0 - w / 2 - k * (w + pier);
		// Over the opening the wall goes up to the way; under it one sees the stones of the arch.
		for (const s of [-1, 1]) {
			const f = frame([s * xb, 0, middle], (s * Math.PI) / 2);
			for (let i = 1; i < line.length; i++) {
				const [[ax, ay], [bx, by]] = [line[i - 1]!, line[i]!];
				quad(
					out,
					f,
					[
						[ax, ay, 0],
						[bx, by, 0],
						[bx, y - 0.1, 0],
						[ax, y - 0.1, 0],
					],
					wall,
					{ from: [ax, ay] },
				);
				// (Its edge of pale stones.)
				const up = 0.36;
				raised(
					out,
					f,
					[
						[ax, ay],
						[bx, by],
						[bx * 1.03, by + up],
						[ax * 1.03, ay + up],
					],
					0.09,
					stone,
				);
			}
			if (look.band) {
				const key: P[] = [
					[-0.28, crown - 0.05],
					[0.28, crown - 0.05],
					[0.38, y - 0.14],
					[-0.38, y - 0.14],
				];
				raised(out, f, key, 0.16, stone);
				raised(
					out,
					f,
					[
						[-0.13, crown + 0.12],
						[0.13, crown + 0.12],
						[0.16, y - 0.24],
						[-0.16, y - 0.24],
					],
					0.03,
					metal(look.band),
					undefined,
					0.16,
				);
			}
		}
		for (let i = 1; i < line.length; i++) {
			const [[a, ay], [b, by]] = [line[i - 1]!, line[i]!];
			quad(
				out,
				HERE,
				[
					[xa, ay, middle + a],
					[xa, by, middle + b],
					[xb, by, middle + b],
					[xb, ay, middle + a],
				],
				cut(high, 1, 3),
				{ open: [0.8, 0.8, 0.8, 0.8] },
			);
		}
		if (k === arches - 1) continue;
		// The pier: pointed both ways, for the water; and a pilaster over it.
		const at = middle - w / 2 - pier / 2;
		const outline: P[] = [
			[xa + 0.1, at + pier / 2],
			[xb - 0.1, at + pier / 2],
			[xb + 0.95, at],
			[xb - 0.1, at - pier / 2],
			[xa + 0.1, at - pier / 2],
			[xa - 0.95, at],
		];
		risen(
			out,
			HERE,
			outline,
			[
				[0.18, -BED],
				[0.18, 0.34, cut(BLACK, 2)],
				[0, 0.44, cut(BLACK, 3)],
				[0, spring + (crown - spring) * 0.42, cut(low, 1)],
				[0.1, spring + (crown - spring) * 0.45, stone],
				[0.1, spring + (crown - spring) * 0.52, stone],
			],
			{ lid: stone },
		);
		for (const s of [-1, 1]) {
			const f = frame([s * xb, 0, at], (s * Math.PI) / 2);
			quad(
				out,
				f,
				[
					[-pier / 2, 0, 0],
					[pier / 2, 0, 0],
					[pier / 2, y - 0.1, 0],
					[-pier / 2, y - 0.1, 0],
				],
				wall,
			);
			risen(
				out,
				f,
				block(0.9, 0.5, 0.14, 0, 0.1),
				[
					[0, spring + (crown - spring) * 0.5],
					[-0.04, y - 0.1, stone],
				],
				{ but: (n) => n === 4 },
			);
		}
	}
	// A ledge along the way, the way itself, and the troughs at its sides.
	for (const s of [-1, 1])
		board(
			out,
			HERE,
			[s * xb - (s > 0 ? 0.1 : 0.16), y - 0.12, z1],
			[s * xb + (s > 0 ? 0.16 : 0.1), y + 0.1, z0],
			stone,
		);
	way(out, z0, z1, y);
	for (const s of [-1, 1]) {
		const [a, b] = s < 0 ? [-PAVED, -WAY] : [WAY, PAVED];
		trough(
			out,
			a,
			b,
			[
				[z0, y + 0.62],
				[z1, y + 0.66],
			],
			[y, y],
			cut(high, 1, 11),
			look.flow > 0 ? water(1) : slabs(),
			0.22,
			0.14,
		);
	}
}
/** The paving of the broad way: large slabs, and down its middle a band in another stone. */
function way(out: Built, z0: number, z1: number, y: number, to = WAY) {
	const lay = (x0: number, x1: number, of: Of) =>
		quad(
			out,
			HERE,
			[
				[x0, y, z0],
				[x1, y, z0],
				[x1, y, z1],
				[x0, y, z1],
			],
			of,
			{ from: [x0, -z0] },
		);
	const pale = slabs();
	const rose = slabs([0.5, 0.415, 0.375], true);
	lay(-to, -1.5, pale);
	lay(-1.5, -1.1, rose);
	lay(-1.1, 1.1, slabs([0.61, 0.565, 0.49]));
	lay(1.1, 1.5, rose);
	lay(1.5, to, pale);
}
/** All of the broad way, from the landing on the harbour to the court. */
function broadWay(
	out: Built,
	plan: Plan,
	tones: Record<"outer" | "inner" | "island", readonly [Rgb, Rgb, Rgb]>,
	look: Look,
	chance: Chance,
) {
	const flows = look.flow > 0 ? water(1) : slabs();
	const falls = look.flow > 0 ? water(2) : slabs();
	for (const it of plan.ways) {
		const { kind, z0, z1, y0, y1, top } = it;
		const [low, high, band] =
			z0 <= plan.lands.island.r1 + 0.1
				? tones.island
				: z0 <= plan.lands.inner.r1 + 0.1
					? tones.inner
					: tones.outer;
		const rich = { ...look, band: look.band && band };
		if (kind === "bridge") {
			bridge(out, it, Math.round((z0 - z1) / 10), [low, high], rich);
			continue;
		}
		const wall = (from: number, to: number) => {
			for (const s of [-1, 1]) {
				const x = s * PAVED;
				const four: [V, V, V, V] = [
					[x, from, z0],
					[x, from, z1],
					[x, to, z1],
					[x, to, z0],
				];
				quad(
					out,
					HERE,
					s < 0
						? ([four[1], four[0], four[3], four[2]].toReversed() as [
								V,
								V,
								V,
								V,
							])
						: (four.toReversed() as [V, V, V, V]),
					cut(low, 2, 3),
				);
				// Its edge, on the floor over it.
				board(
					out,
					HERE,
					[Math.min(x - s * 0.05, x + s * 0.5), to - 0.28, z1],
					[Math.max(x - s * 0.05, x + s * 0.5), to + 0.32, z0],
					cut(high, 3),
					{ but: "d" },
				);
			}
		};
		if (y0 < top - 0.1) wall(Math.min(y0, y1) - 0.2, top);
		if (kind === "floor") {
			way(out, z0, z1, y0);
			for (const s of [-1, 1]) {
				const [a, b] = s < 0 ? [-PAVED, -WAY] : [WAY, PAVED];
				if (y0 < top - 0.1)
					trough(
						out,
						a,
						b,
						[
							[z0, y0 + 0.62],
							[z1, y0 + 0.62],
						],
						[y0 - 0.2, y0 - 0.2],
						cut(high, 1, 11),
						flows,
						0.2,
					);
				else {
					// On the level it runs in a gutter that one can step over.
					trough(
						out,
						a + 0.12,
						b - 0.12,
						[
							[z0, y0 - 0.05],
							[z1, y0 - 0.05],
						],
						[y0 - 0.4, y0 - 0.4],
						cut(high, 3),
						flows,
						0.16,
						0.11,
					);
					for (const x of [a, b - 0.12])
						quad(
							out,
							HERE,
							[
								[x, y0, z0],
								[x + 0.12, y0, z0],
								[x + 0.12, y0, z1],
								[x, y0, z1],
							],
							slabs(),
						);
				}
			}
			continue;
		}
		stairs(out, HERE, [-WAY, WAY], it, cut([0.71, 0.685, 0.63], 0, 2));
		// Beside them the water comes down from basin to basin.
		for (const s of [-1, 1]) {
			const [a, b] = s < 0 ? [-PAVED, -WAY] : [WAY, PAVED];
			const pools = 4;
			for (let k = 0; k < pools; k++) {
				const [za, zb] = [
					z0 + ((z1 - z0) * k) / pools,
					z0 + ((z1 - z0) * (k + 1)) / pools,
				];
				const at = y0 + ((y1 - y0) * (k + 1)) / pools + 0.34;
				const down = y0 + ((y1 - y0) * k) / pools + 0.34;
				trough(
					out,
					a,
					b,
					[
						[za, at],
						[zb, at],
					],
					[
						y0 - 0.1 + ((y1 - y0) * k) / pools,
						y0 - 0.1 + ((y1 - y0) * k) / pools,
					],
					cut(high, 1, 11),
					flows,
					0.2,
					0.12,
				);
				const [lip, x] = [za + 0.03, (a + b) / 2];
				quad(
					out,
					HERE,
					[
						[a, down - 0.5, za],
						[b, down - 0.5, za],
						[b, at + 0.12, za],
						[a, at + 0.12, za],
					],
					cut(high, 3),
				);
				quad(
					out,
					HERE,
					[
						[x - 0.36, down - 0.02, lip + 0.05],
						[x + 0.36, down - 0.02, lip + 0.05],
						[x + 0.36, at + 0.03, lip],
						[x - 0.36, at + 0.03, lip],
					],
					falls,
				);
				if (look.green > 0 && chance() < 0.5)
					bush(
						out,
						HERE,
						[x - s * 0.1, at + 0.1, zb + 0.3],
						{ r: 0.3, h: 0.45, many: 90, flowers: 0.1, long: 0.11 },
						chance,
					);
			}
		}
	}
}

/** A tower beside a gate or on a wall: three blocks, each narrower, with a band of metal and a light on top. */
export function tower(
	out: Built,
	f: Frame,
	w: number,
	h: number,
	[low, high, band]: readonly [Rgb, Rgb, Rgb],
	look: Look,
	foot = 0,
) {
	const line = block(w, w, w * 0.2);
	const [a, b] = [h * 0.55, h * 0.86];
	const stone = cut(high, 3);
	const bound = look.band ? metal(band) : stone;
	risen(
		out,
		f,
		line,
		[
			[0.25, foot],
			[0.2, foot + 0.9, cut(BLACK, 2)],
			[0.05, foot + 1, cut(BLACK, 3)],
			[-0.12, a, cut(low, 2, 9)],
			[0.14, a + 0.16, stone],
			[0.14, a + 0.46, stone],
			[0.18, a + 0.47, bound],
			[0.18, a + 0.6, bound],
			[-0.32, a + 0.68, stone],
			[-0.44, b, cut(high, 1, 4)],
			[-0.12, b + 0.2, stone],
			[-0.12, b + 0.5, stone],
			[-0.08, b + 0.51, bound],
			[-0.08, b + 0.72, bound],
			[-0.7, b + 0.8, stone],
			[-0.78, h, stone],
		],
		{ lid: stone },
	);
	for (let k = 0; k < 4; k++) {
		const side = within(f, [0, 0, 0], (k * Math.PI) / 2);
		const face = within(side, [0, 0, w / 2 - 0.1]);
		// A slot with a light behind it, high up on each side.
		const slot = opening(0, a * 0.58, w * 0.14, a * 0.3, 0.1);
		raised(out, face, slot, 0.012, {
			stuff: "paper",
			tint: [0.66, 0.6, 0.48],
			seed: 5,
		});
		rim(out, face, slot, 0.18, 0.12, stone);
	}
	turned(
		out,
		f,
		[0, h, 0],
		[
			[w * 0.2, 0],
			[w * 0.14, 0.25],
			[w * 0.3, 0.6],
			[w * 0.32, 0.75],
			[w * 0.27, 0.75],
			[w * 0.2, 0.62],
		],
		bound,
		10,
	);
	ball(out, f, [0, h + 0.8, 0], w * 0.17, glow(true), 1.25, 8);
}
/** A city's wall on a ring: thick, leaning, with its band of metal, and towers on it. */
function cityWall(
	out: Built,
	r0: number,
	r1: number,
	y: number,
	h: number,
	[low, high, band]: readonly [Rgb, Rgb, Rgb],
	look: Look,
) {
	const off = PAVED + 3.6;
	const spans = (r: number) => beside(r, off);
	const stone = cut(high, 3);
	const bound = look.band ? metal(band) : stone;
	for (const inward of [false, true]) {
		const r = inward ? r0 : r1;
		const put = (d: number) => r + (inward ? -d : d);
		const side = (d: number, a: number, b: number, of: Of, lean = 0) =>
			curved(out, put(d), spans(r), a, b, of, { inward, lean });
		side(0.12, y - 0.4, y + 0.7, cut(BLACK, 2));
		ringed(out, spans(r), put(0.12), put(0), y + 0.7, cut(BLACK, 3));
		faced(
			out,
			spans(r),
			put,
			inward,
			[0, y + 0.7, y + h - 0.9, 0.16],
			cut(low, 2, 13),
			look.band && band,
			look.clad,
		);
		side(0.06, y + h - 0.9, y + h - 0.5, stone);
		under_(out, spans(r), put(0.06), put(-0.2), y + h - 0.9, stone);
		side(0.1, y + h - 0.5, y + h - 0.04, bound);
		under_(out, spans(r), put(0.1), put(0), y + h - 0.5, bound);
		side(0.18, y + h - 0.04, y + h + 0.2, stone);
	}
	ring(out, r0 - 0.18, r1 + 0.18, y + h + 0.2, slabs(), spans);
	for (const s of [-1, 1]) {
		const r = (r0 + r1) / 2;
		const [x, z] = [s * (off + 0.1), Math.sqrt(r * r - off * off)];
		tower(out, frame([x, 0, z]), 5.6, y + h * 1.95, [low, high, band], look, y);
	}
	for (let k = 1; k < LANES / 2; k++) {
		const a = (k * 2 * Math.PI * 2) / LANES;
		tower(
			out,
			frame(on((r0 + r1) / 2, a, 0), a),
			4.6,
			y + h * 1.45,
			[low, high, band],
			look,
			y,
		);
	}
}
/** A way for boats through a ring: walls, a vault of heavy slabs, lamps along it and its mouths. */
function passage(
	out: Built,
	{ angle, half, r0, r1, high }: Passage,
	[low, high_, band]: readonly [Rgb, Rgb, Rgb],
	look: Look,
) {
	const f = frame([0, 0, 0], angle);
	const line: P[] = [
		[-half, -BED],
		[-half, high * 0.62],
		[-half * 0.62, high],
		[half * 0.62, high],
		[half, high * 0.62],
		[half, -BED],
	];
	const [z0, z1] = [r0 - 0.32, r1 + 0.32];
	const parts = Math.round((z1 - z0) / 5);
	const ofs = [
		cut(low, 2, 17),
		cut(high_, 1, 19),
		cut(high_, 3),
		cut(high_, 1, 19),
		cut(low, 2, 17),
	];
	for (let k = 0; k < parts; k++) {
		const [a, b] = [
			z0 + ((z1 - z0) * k) / parts,
			z0 + ((z1 - z0) * (k + 1)) / parts,
		];
		const dim = (z: number) =>
			0.35 + 0.65 * Math.max(0, 1 - Math.min(z - z0, z1 - z) / 9) ** 2;
		for (let i = 1; i < line.length; i++) {
			const [p, q] = [line[i - 1]!, line[i]!];
			quad(
				out,
				f,
				[
					[...p, b],
					[...p, a],
					[...q, a],
					[...q, b],
				],
				ofs[i - 1]!,
				{
					from: [-b, i === 1 || i === 5 ? p[1] : 0],
					open: [dim(b), dim(a), dim(a), dim(b)],
				},
			);
		}
		// Ribs, and a lamp on each second one.
		if (!k) continue;
		for (let i = 2; i < line.length - 1; i++) {
			const [p, q] = [line[i - 1]!, line[i]!];
			const in_ = ([x, y]: P): P => [x * 0.93, y - 0.24];
			const [pp, qq] = [in_(p), in_(q)];
			quad(
				out,
				f,
				[
					[...pp, a + 0.3],
					[...pp, a - 0.3],
					[...qq, a - 0.3],
					[...qq, a + 0.3],
				],
				cut(high_, 3),
				{ open: Array(4).fill(dim(a)) },
			);
			for (const s of [-1, 1]) {
				const four: [V, V, V, V] = [
					[...p, a + s * 0.3],
					[...pp, a + s * 0.3],
					[...qq, a + s * 0.3],
					[...q, a + s * 0.3],
				];
				quad(
					out,
					f,
					s > 0 ? four : (four.toReversed() as [V, V, V, V]),
					cut(high_, 3),
					{ open: Array(4).fill(dim(a)) },
				);
			}
		}
		if (k % 2)
			for (const s of [-1, 1])
				hanging(out, f, [s * half * 0.72, high * 0.82, a], 0.2, 0.17);
	}
	// Its mouths are framed as a door is.
	for (const s of [-1, 1]) {
		const mouth =
			s > 0
				? within(f, [0, 0, r1 + 0.32])
				: within(f, [0, 0, r0 - 0.32], Math.PI);
		const hole: P[] = [
			[-half, -1],
			[half, -1],
			[half, high * 0.62],
			[half * 0.62, high],
			[-half * 0.62, high],
			[-half, high * 0.62],
		];
		rim(out, mouth, hole, 0.62, 0.3, cut(high_, 3), true);
		if (look.band) rim(out, mouth, hole, 0.09, 0.34, metal(band), true, 0.3);
	}
}
/** A bollard to tie a boat to, a lamp on a post, and a seat: what stands along a quay. */
export function bollard(out: Built, f: Frame, band?: Rgb) {
	turned(
		out,
		f,
		[0, 0, 0],
		[
			[0.2, 0],
			[0.17, 0.1],
			[0.13, 0.4],
			[0.2, 0.5],
			[0.2, 0.6],
			[0.001, 0.68],
		],
		cut(BLACK, 3),
		9,
	);
	if (band)
		turned(
			out,
			f,
			[0, 0.41, 0],
			[
				[0.145, 0],
				[0.2, 0.08],
				[0.21, 0.12],
			],
			metal(band),
			9,
		);
}
export function lampPost(out: Built, f: Frame, look: Look, h = 2.9) {
	const stone = cut(WHITE, 3);
	const bound = look.band ? metal(look.band) : stone;
	risen(
		out,
		f,
		block(0.5, 0.5, 0.1),
		[
			[0.08, 0],
			[0.08, 0.3, cut(BLACK, 3)],
			[0, 0.36, cut(BLACK, 3)],
			[-0.09, h - 0.55, stone],
			[0.03, h - 0.45, stone],
			[0.03, h - 0.36, bound],
			[-0.1, h - 0.3, stone],
		],
		{ lid: stone },
	);
	turned(
		out,
		f,
		[0, h - 0.3, 0],
		[
			[0.1, 0],
			[0.08, 0.06],
			[0.26, 0.24],
			[0.28, 0.3],
			[0.24, 0.3],
			[0.1, 0.2],
		],
		bound,
		10,
	);
	ball(out, f, [0, h + 0.13, 0], 0.17, glow(true), 1.15, 9);
}
export function seat(out: Built, f: Frame, long = 1.9) {
	board(
		out,
		f,
		[-long / 2, 0.36, -0.24],
		[long / 2, 0.47, 0.24],
		smooth(WHITE),
		{},
	);
	for (const s of [-1, 1])
		board(
			out,
			f,
			[s * (long / 2 - 0.28) - 0.12, 0, -0.18],
			[s * (long / 2 - 0.28) + 0.12, 0.36, 0.18],
			cut(BLACK, 3),
			{ but: "td" },
		);
}
/** A tree's bed in a quay, with a low wall round it that one can sit on. */
export function bed(out: Built, f: Frame, chance: Chance, look: Look, w = 1.7) {
	const line = block(w, w, 0.3);
	risen(
		out,
		f,
		line,
		[
			[0, 0],
			[0, 0.36, cut(BLACK, 3)],
			[0.05, 0.37, smooth(WHITE)],
			[0.05, 0.47, smooth(WHITE)],
		],
		{ lid: { stuff: "earth", tint: [0.25, 0.21, 0.165] } },
	);
	for (let k = 0; k < 3; k++)
		bush(
			out,
			f,
			[(chance() - 0.5) * w * 0.6, 0.45, (chance() - 0.5) * w * 0.6],
			{
				r: 0.34,
				h: 0.28,
				many: Math.round(80 * look.green),
				flowers: 0.25,
				long: 0.1,
				tone: k,
			},
			chance,
		);
}

export type Tones = Record<
	"outer" | "inner" | "island" | "port",
	readonly [Rgb, Rgb, Rgb]
>;
/** All that goes round with the rings and across them, but for the houses. */
export function works(
	out: Built,
	plan: Plan,
	tones: Tones,
	look: Look,
	chance: Chance,
) {
	const { lands, outerRows: O, innerRows: I, channels, passages } = plan;
	const { island, inner, outer } = lands;
	const gaps = (ring_: Passage["name"]) =>
		passages
			.filter(({ name }) => name === ring_)
			.map(({ angle, half, high }) => [angle, half, high] as const);
	const pick = (name: keyof Tones): readonly [Rgb, Rgb] => [
		tones[name][0],
		tones[name][1],
	];
	const bound = (name: keyof Tones) => (look.band ? tones[name][2] : undefined);
	quay(
		out,
		outer.r1,
		outer.y,
		false,
		pick("outer"),
		bound("outer"),
		[
			...gaps("outer"),
			...plan.sheds.map(
				({ angle, half, high }) => [angle, half, high] as const,
			),
		],
		look.clad,
	);
	quay(
		out,
		outer.r0,
		outer.y,
		true,
		pick("outer"),
		bound("outer"),
		gaps("outer"),
		look.clad,
	);
	quay(
		out,
		inner.r1,
		inner.y,
		false,
		pick("inner"),
		bound("inner"),
		gaps("inner"),
		look.clad,
	);
	quay(
		out,
		inner.r0,
		inner.y,
		true,
		pick("inner"),
		bound("inner"),
		gaps("inner"),
		look.clad,
	);
	quay(
		out,
		island.r1,
		island.y,
		false,
		pick("island"),
		bound("island"),
		[],
		look.clad,
	);
	// The floors, with the channels left out of them.
	const floor = (r0: number, r1: number, y: number, of: Of) =>
		ring(out, r0, r1, y, of);
	const { outer: co, alley: ca, inner: ci } = channels;
	floor(outer.r0 + 0.3, O.first[0], outer.y, slabs());
	floor(O.first[0], ca.r0, outer.y, slabs([0.55, 0.515, 0.455]));
	floor(ca.r1, O.second[1], outer.y, slabs([0.55, 0.515, 0.455]));
	floor(O.second[1], co.r0, outer.y, slabs());
	floor(co.r1, O.third[0], outer.y, slabs());
	floor(O.third[0], outer.r1 - 0.3, outer.y, slabs([0.55, 0.515, 0.455]));
	floor(inner.r0 + 0.3, I.garden[1], inner.y, slabs([0.565, 0.5, 0.445]));
	floor(I.garden[1], ci.r0, inner.y, slabs());
	floor(ci.r1, I.houses[0], inner.y, slabs());
	floor(I.houses[0], inner.r1 - 0.3, inner.y, slabs([0.565, 0.5, 0.445]));
	channel(out, co, look);
	channel(out, ca, look, 0.18);
	channel(out, ci, look);
	for (let k = 1; k < LANES; k++) {
		const a = (k * 2 * Math.PI) / LANES;
		footbridge(out, a, co.r0, co.r1, outer.y, 2.6, cut(BLACK, 1));
		footbridge(out, a, ci.r0, ci.r1, inner.y, 2.4, cut(BLACK, 1));
		// (A slab is enough over the alley's.)
		board(
			out,
			frame(on(ca.r0 - 0.3, a, outer.y), a),
			[-0.9, 0.02, 0],
			[0.9, 0.12, ca.r1 - ca.r0 + 0.6],
			slabs(),
		);
	}
	broadWay(out, plan, tones, look, chance);
	cityWall(out, O.wall[0], O.wall[1], outer.y, 5.2, tones.outer, look);
	cityWall(out, I.wall[0], I.wall[1], inner.y, 4.2, tones.inner, look);
	for (const it of passages) passage(out, it, tones[it.name], look);
	for (const it of plan.sheds) shed(out, plan, it, tones.outer, look);
	channel(out, channels.island, look, 0.2);
}
/** What stands along the quays and the streets near the broad way: lamps, seats, bollards, trees in beds. */
export function furniture(
	out: Built,
	plan: Plan,
	look: Look,
	chance: Chance,
	trees: (x: number, z: number, y: number, tall: number) => void,
) {
	const { lands, outerRows: O, innerRows: I, channels } = plan;
	const put = (r: number, a: number, y: number, turn = 0) =>
		frame(on(r, a, y), a + turn);
	const row = (
		r: number,
		y: number,
		gap: number,
		to: number,
		make: (a: number, k: number) => void,
	) => {
		for (const s of [-1, 1])
			for (let k = 0; (k + 0.5) * gap + PAVED + 1.2 < to; k++)
				make((s * ((k + 0.5) * gap + PAVED + 1.2)) / r, k);
		return y;
	};
	const y = lands.outer.y;
	row(lands.outer.r0 + 1.5, y, 5.2, 60, (a, k) => {
		if (k % 3 === 0) lampPost(out, put(lands.outer.r0 + 1.1, a, y), look);
		else if (k % 3 === 1) {
			bed(out, put(lands.outer.r0 + 2, a, y), chance, look);
			const [x, z] = around(lands.outer.r0 + 2, a);
			trees(x, z, y + 0.4, 5.2 + 1.6 * chance());
		} else seat(out, put(lands.outer.r0 + 1.25, a, y));
		bollard(
			out,
			put(lands.outer.r0 + 0.75, a + 1.9 / lands.outer.r0, y),
			look.band,
		);
	});
	for (const [r, turn] of [
		[channels.outer.r0 - 1.1, 0],
		[channels.outer.r1 + 1.1, Math.PI],
	] as const)
		row(r, y, 6.4, 62, (a, k) => {
			if (k % 2) lampPost(out, put(r, a, y), look);
			else {
				bed(out, put(r, a, y, turn), chance, look, 1.4);
				const [x, z] = around(r, a);
				if (k % 4 === 0) trees(x, z, y + 0.4, 4.6 + 1.4 * chance());
			}
		});
	// Across the street's channel ropes hang from mast to mast, with pennants on them.
	for (const s of [-1, 1])
		for (let k = 1; k < 5; k++) {
			const a = (s * k * 12.8) / channels.outer.r0;
			const tops = [channels.outer.r0 - 0.7, channels.outer.r1 + 0.7].map(
				(r, i): V => {
					const f = put(r, a + (s * i * 1.6) / r, y);
					turned(
						out,
						f,
						[0, 0, 0],
						[
							[0.13, 0],
							[0.13, 0.35],
							[0.06, 0.42],
							[0.045, 4.5],
							[0.07, 4.56],
							[0.07, 4.64],
							[0.001, 4.72],
						],
						look.band ? metal(look.band) : timber,
						7,
					);
					return on(r, a + (s * i * 1.6) / r, y + 4.45);
				},
			);
			festoon(out, tops[0]!, tops[1]!, 0.5, chance);
		}
	const up = lands.inner.y;
	row(I.garden[0] + 1.2, up, 5.4, 60, (a, k) =>
		k % 2
			? lampPost(out, put(I.garden[0] + 1.1, a, up), look, 2.6)
			: seat(out, put(I.garden[0] + 1.3, a, up)),
	);
	for (const s of [-1, 1])
		for (let z = O.first[0] + 3; z < O.second[1]; z += 6.5) {
			lampPost(out, frame([s * (PAVED + 0.55), y, z]), look, 3.2);
			pot(out, frame([s * (PAVED + 0.6), y, z + 3.2]), [0, 0, 0], 0.36);
			bush(
				out,
				frame([s * (PAVED + 0.6), y, z + 3.2]),
				[0, 0.48, 0],
				{ r: 0.42, h: 0.7, many: 210, flowers: 0.12, long: 0.13 },
				chance,
			);
		}
}
