/**
 * The hill that the temple stands on: four terraces of dark, red and pale stone, each a flight of the broad way higher than the
 * last, wide before the city and steep behind; and the water of the two springs, that comes down them beside the stairs from basin to basin.
 */
import { board, quad, toned } from "../house/pieces";
import type { V } from "../vector";
import { ball, bowl } from "./goods";
import { water } from "./house";
import {
	BLACK,
	block,
	type Built,
	cut,
	frame,
	glow,
	type Look,
	metal,
	type Of,
	RED,
	type Rgb,
	risen,
	slabs,
	smooth,
	WHITE,
} from "./kit";
import { PAVED, type Plan } from "./plan";
import {
	curved,
	faced,
	kerb,
	rill,
	ring,
	ringed,
	type Tones,
	under_,
} from "./works";

const GRASS = { stuff: "earth", tint: [0.3, 0.345, 0.2] } as const;
const HERE = frame([0, 0, 0]);
type Circle = { c: number; r: number };
/** So wide is the walk along the edge of a terrace. */
const WALK = 2.2;

/** What `make` builds about the origin, moved along z to a middle of its own. */
function about(out: Built, c: number, make: () => void) {
	const first = out.position.length;
	make();
	for (let i = first + 2; i < out.position.length; i += 3)
		out.position[i]! += c;
}
const on = ({ c, r }: Circle, a: number): readonly [number, number] => [
	r * Math.sin(a),
	c + r * Math.cos(a),
];

/** The wall of a terrace and its edge, but for where the stairs and the cascades go through it. */
function edge(
	out: Built,
	r: number,
	[y0, y1]: readonly [number, number],
	spans: readonly (readonly [number, number])[],
	[low, high, band]: readonly [Rgb, Rgb, Rgb | undefined],
	clad: number,
) {
	const pale = cut(high, 3);
	for (const span of spans) {
		const side = (d: number, a: number, b: number, of: Of) =>
			curved(out, r + d, span, a, b, of);
		side(0.3, y0 - 0.3, y0 + 0.36, cut(BLACK, 2));
		ringed(out, span, r + 0.3, r + 0.1, y0 + 0.36, cut(BLACK, 3));
		const rows = [0.1, y0 + 0.36, y1 - 0.62, 0.12] as const;
		faced(
			out,
			span,
			(d) => r + d,
			false,
			rows,
			cut(low, 2, Math.round(y1)),
			band,
			clad,
		);
		side(0.2, y1 - 0.62, y1 - 0.2, pale);
		under_(out, span, r + 0.2, r - 0.1, y1 - 0.62, pale);
		if (band) side(0.23, y1 - 0.52, y1 - 0.44, metal(band));
		kerb(out, r - 0.36, r + 0.2, y1 - 0.2, y1 + 0.3, pale, () => span);
	}
}
/** The floor between the edge of a terrace and the wall of the next: slabs by the stairs and along the edge, and earth where things grow. */
function between(
	out: Built,
	outer: Circle,
	inner: Circle,
	y: number,
	paved: number,
) {
	const MANY = 72;
	const angles = ({ r }: Circle) => {
		const [a, b] = [Math.asin(PAVED / r), Math.asin(paved / r)];
		const rest = Array.from(
			{ length: MANY + 1 },
			(_, k) => b + ((2 * Math.PI - 2 * b) * k) / MANY,
		);
		return [a, ...rest, 2 * Math.PI - a];
	};
	const [p, q] = [
		angles(outer).map((a) => on(outer, a)),
		angles(inner).map((a) => on(inner, a)),
	];
	const middle = p.map(([x, z], k) => {
		const [u, v] = q[k]!;
		const t = Math.min(0.95, WALK / Math.hypot(u - x, v - z));
		return [x + (u - x) * t, z + (v - z) * t] as const;
	});
	const lay = (
		a: readonly (readonly [number, number])[],
		b: typeof a,
		k: number,
		of: Of,
	) => {
		const four = [a[k - 1]!, a[k]!, b[k]!, b[k - 1]!].map(([x, z]): V => [
			x,
			y,
			z,
		]) as [V, V, V, V];
		quad(out, HERE, four, of, { from: [k * 3.1, 0] });
	};
	const walk = slabs([0.61, 0.565, 0.49]);
	for (let k = 1; k < p.length; k++) {
		lay(p, middle, k, walk);
		lay(middle, q, k, k === 1 || k === p.length - 1 ? walk : GRASS);
	}
}
/** The floor on the top, with the stairs left out of it: paved before the temple, and earth behind that. */
function top(out: Built, { c, r }: Circle, y: number, plan: Plan) {
	const { court, temple } = plan;
	const paved = temple.z0 - 4;
	const marks = [c - r + 0.03, paved, court, c + r - 0.03];
	const wide = (z: number) => Math.sqrt(Math.max(0, r * r - (z - c) ** 2));
	for (let m = 1; m < marks.length; m++) {
		const [from, to] = [marks[m - 1]!, marks[m]!];
		const many = Math.ceil((to - from) / 1.2);
		for (let k = 0; k < many; k++) {
			const [z1, z0] = [
				from + ((to - from) * k) / many,
				from + ((to - from) * (k + 1)) / many,
			];
			const of = m === 1 ? GRASS : slabs();
			for (const s of m === 3 ? [-1, 1] : [0]) {
				const [a, b] = [wide(z0), wide(z1)];
				if (s && Math.min(a, b) <= PAVED) continue;
				const [l0, r0] = s ? (s < 0 ? [-a, -PAVED] : [PAVED, a]) : [-a, a];
				const [l1, r1] = s ? (s < 0 ? [-b, -PAVED] : [PAVED, b]) : [-b, b];
				quad(
					out,
					HERE,
					[
						[l0, y, z0],
						[r0, y, z0],
						[r1, y, z1],
						[l1, y, z1],
					],
					of,
					{ from: [l0, -z0] },
				);
			}
		}
	}
}
/** How wide the piers on the corners by the stairs are, and where they stand. */
export const CORNER = 1.25;
export const piersBy = ({ front }: Plan["hill"][number]) =>
	[-1, 1].map((s) => [s * (PAVED + 0.52), front - 0.22] as const);
/** A pier with a light on it, from the floor below an edge to over that. */
function pier(
	out: Built,
	[x, z]: readonly [number, number],
	[w, d]: readonly [number, number],
	[y0, y1]: readonly [number, number],
	high: Rgb,
	band: Rgb | undefined,
) {
	const f = frame([x, 0, z]);
	const pale = cut(high, 3);
	const bound = band ? metal(band) : pale;
	risen(
		out,
		f,
		block(w, d, 0.16),
		[
			[0.12, y0 - 0.1],
			[0.12, y0 + 0.5, cut(BLACK, 3)],
			[0, y0 + 0.6, cut(BLACK, 3)],
			[-0.06, y1 - 0.2, cut(high, 1, 4)],
			[0.08, y1 - 0.1, bound],
			[0.08, y1 + 0.02, bound],
			[-0.02, y1 + 0.12, pale],
		],
		{ lid: pale },
	);
	bowl(out, f, [0, y1 + 0.12, 0], 0.36, bound);
	ball(out, f, [0, y1 + 0.5, 0], 0.17, glow(true), 1.2, 7);
}
/** One fall of a cascade: what stands out of the terrace's wall to carry it, two piers with lights, and the basin at its foot. */
function step(
	out: Built,
	x: number,
	{ half, wide }: Plan["cascades"][number],
	it: Plan["cascades"][number]["steps"][number],
	[low, high, band]: readonly [Rgb, Rgb, Rgb | undefined],
	look: Look,
) {
	const f = frame([x, 0, 0]);
	const { y, foot, back, lip, basin } = it;
	const pale = cut(high, 3);
	const box = (a: V, b: V, of: Of, but = "d") =>
		board(out, f, a, b, of, { but });
	const inner = wide / 2;
	box([-half, foot - 0.2, back], [half, y + 0.04, lip], cut(low, 2, 3), "db");
	// Dark and smooth stone, and what clings to it of the water: from afar one sees of the fall no more than that.
	box(
		[-inner, foot, lip - 0.02],
		[inner, y - 0.1, lip + 0.1],
		look.flow > 0 ? water(2) : smooth(toned(BLACK, 0.95), 4),
		"dbt",
	);
	box([-inner, y - 0.14, lip - 0.1], [inner, y + 0.05, lip + 0.34], pale, "b");
	if (look.flow > 0) {
		const run = water(1);
		const first = out.position.length / 3;
		quad(
			out,
			f,
			[
				[-inner, y + 0.1, lip + 0.33],
				[inner, y + 0.1, lip + 0.33],
				[inner, y + 0.1, back],
				[-inner, y + 0.1, back],
			],
			run,
		);
		// (Its grain runs with it.)
		for (const [i, [g, h]] of (
			[
				[lip - back, 0],
				[lip - back, wide],
				[0, wide],
				[0, 0],
			] as const
		).entries()) {
			out.grain[(first + i) * 2] = g;
			out.grain[(first + i) * 2 + 1] = h;
		}
	}
	for (const s of [-1, 1]) {
		const [a, b] = [s * inner, s * half].toSorted((p, q) => p - q) as [
			number,
			number,
		];
		box([a, y, back], [b, y + 0.42, lip - 0.4], pale);
		pier(
			out,
			[x + (a + b) / 2, lip + 0.05],
			[half - inner + 0.16, 1.1],
			[foot, y + 0.8],
			high,
			band,
		);
	}
	// The basin, open in the middle of its front where the water goes on.
	const [edge_, far] = [0.4, basin];
	const mouth = it.run / 2;
	for (const s of [-1, 1]) {
		const [a, b] = [s * (half - 0.1 - edge_), s * (half - 0.1)].toSorted(
			(p, q) => p - q,
		) as [number, number];
		box([a, foot, lip + 0.5], [b, foot + 0.46, far], pale);
		const [c, d] = [s * mouth, s * (half - 0.1)].toSorted((p, q) => p - q) as [
			number,
			number,
		];
		box([c, foot, far - edge_], [d, foot + 0.46, far], pale);
	}
	box([-mouth, foot, far - edge_], [mouth, foot + 0.24, far], pale);
	quad(
		out,
		f,
		[
			[-half + 0.3, foot + 0.28, far - 0.02],
			[half - 0.3, foot + 0.28, far - 0.02],
			[half - 0.3, foot + 0.28, lip],
			[-half + 0.3, foot + 0.28, lip],
		],
		look.flow > 0 ? water(3) : slabs(),
	);
	if (look.flow > 0)
		quad(
			out,
			f,
			[
				[-mouth, foot + 0.02, far + 0.1],
				[mouth, foot + 0.02, far + 0.1],
				[mouth, foot + 0.29, far - 0.03],
				[-mouth, foot + 0.29, far - 0.03],
			],
			water(2),
		);
	rill(out, [x, far], [x, it.end], foot, it.run, look);
	if (it.over)
		board(
			out,
			frame([x, foot, it.over]),
			[-it.run / 2 - 0.7, 0.02, -0.65],
			[it.run / 2 + 0.7, 0.13, 0.65],
			slabs(),
			{ but: "d" },
		);
}
export function hillOf(out: Built, plan: Plan, tones: Tones, look: Look) {
	const { hill, lands, channels, cascades, paved } = plan;
	const [, high, metal_] = tones.island;
	const band = look.band && metal_;
	/** From the foot to the top: the dark stone, the red, and the pale ones. */
	const own: Rgb[] = [BLACK, RED, toned(WHITE, 0.94), high];
	const { half, x: off } = cascades.at(-1)!;
	for (const [n, it] of hill.entries()) {
		const y0 = n ? hill[n - 1]!.y : lands.island.y;
		const [a, b, c] = [PAVED, off - half, off + half].map((x) =>
			Math.asin(x / it.r),
		) as [number, number, number];
		const whole = 2 * Math.PI;
		about(out, it.c, () =>
			edge(
				out,
				it.r,
				[y0, it.y],
				[
					[a, b],
					[c, whole - c],
					[whole - b, whole - a],
				],
				[own[n]!, high, band],
				look.clad,
			),
		);
		// A pier on each corner, where the stairs go up into the terrace.
		for (const [x, z] of piersBy(it))
			pier(out, [x, z], [CORNER, CORNER], [y0, it.y + 0.75], high, band);
		const next = hill[n + 1];
		if (next) between(out, it, next, it.y, paved);
		else top(out, it, it.y, plan);
	}
	const rim = { c: 0, r: channels.island.r0 };
	between(out, rim, hill[0]!, lands.island.y, paved);
	ring(
		out,
		channels.island.r1,
		lands.island.r1 - 0.3,
		lands.island.y,
		slabs([0.61, 0.565, 0.49]),
	);
	for (const it of cascades)
		for (const [k, one] of it.steps.entries())
			step(out, it.x, it, one, [own[hill.length - 1 - k]!, high, band], look);
}
