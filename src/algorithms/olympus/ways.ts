/** Floors of slabs with the walls that hold them, the stairs, the bridges, and low kerbs wherever the ground falls away. */
import { bridge } from "../bridge";
import { bar, board, frame, joined, quad, within } from "../house/pieces";
import {
	ashlar,
	darker,
	grey,
	marble,
	pale,
	slabs,
	smoothStone,
	type Yard,
} from "./yard";
import { drawn, strip } from "./paint";
import type { Plan } from "./plan";
import {
	COUNT,
	type Floor,
	heightOn,
	offOf,
	outsideOf,
	REST,
	RISE,
	type Span,
	type Stair,
	type Tract,
	TREAD,
} from "./tracts";

const KERB = { wide: 0.4, high: 0.46 } as const;
/** The masonry goes on so far into the rock. */
const BEDDED = 2.6;
const frameOf = (it: Tract) => frame([it.x, it.y, it.z], it.turn);

/** Whether one can go on from there onto another floor of the same height. */
export function goesOn(
	plan: Plan,
	own: Tract,
	x: number,
	z: number,
	y: number,
) {
	return plan.tracts.some(
		(it) =>
			it !== own &&
			it.name !== "clouds" &&
			offOf(it, x, z) <= 0.02 &&
			Math.abs(heightOn(it, x, z) - y) < 0.32,
	);
}
/** Where along a side, `from` to `to`, a kerb has to stand: `at` gives the place on its edge, `by` metres out. */
export function closed(
	from: number,
	to: number,
	open: (along: number) => boolean,
) {
	const each = 0.2;
	const many = Math.max(1, Math.round((to - from) / each));
	const runs: [number, number][] = [];
	let start: number | undefined;
	for (let k = 0; k <= many; k++) {
		const along = from + ((to - from) * k) / many;
		if (open(along)) {
			if (start !== undefined) runs.push([start, along]);
			start = undefined;
		} else start ??= along;
	}
	if (start !== undefined) runs.push([start, to]);
	return runs.filter(([a, b]) => b - a > 0.5);
}

function level({ out, chance }: Yard, plan: Plan, it: Floor) {
	const f = frameOf(it);
	const { half, from, to, wall } = it;
	const way = it.what === "way";
	// (A way lies a hair under the floors that it runs into.)
	const top = way ? -0.012 : 0;
	const wide =
		it.what === "square" || it.what === "terrace" || it.name === "zeus";
	// (From 240 on, a floor is one of inlaid panels.)
	const paving = slabs(wide ? marble : pale, 128 + Math.floor(chance() * 112));
	board(out, f, [-half, top - 0.3, from], [half, top, to], paving, {
		but: "dfblr",
	});
	const [stone, coping] = [ashlar(grey, 40), smoothStone(pale)];
	board(
		out,
		f,
		[-half + 0.1, -wall - BEDDED, from + 0.1],
		[half - 0.1, top - 0.28, to - 0.1],
		stone,
		{ but: "td", laid: true },
	);
	board(
		out,
		f,
		[-half - 0.06, top - 0.32, from - 0.06],
		[half + 0.06, top - 0.004, to + 0.06],
		coping,
		{ but: "td", laid: true },
	);
	board(
		out,
		f,
		[-half - 0.06, top - 0.32, from - 0.06],
		[half + 0.06, top - 0.012, to + 0.06],
		coping,
		{ but: "tfblr" },
	);
	if (it.name === "clouds") return;
	/** (Its own place, and one a step out from there: neither may be on another floor.) */
	const open = (side: "x" | "z", sign: 1 | -1) => (along: number) =>
		[-0.03, 0.4].some((by) => {
			const [a, b] =
				side === "x"
					? [sign * (half + by), along]
					: [along, (sign > 0 ? to : from) + sign * by];
			const [x, z] = outsideOf(it, a, b);
			return goesOn(plan, it, x, z, it.y);
		});
	const { wide: w, high: h } = KERB;
	const kerb = (a: readonly [number, number], b: readonly [number, number]) => {
		board(out, f, [a[0], top, a[1]], [b[0], h - 0.12, b[1]], stone, {
			but: "d",
			laid: true,
		});
		board(
			out,
			f,
			[a[0] - 0.05, h - 0.12, a[1] - 0.05],
			[b[0] + 0.05, h, b[1] + 0.05],
			coping,
			{ laid: true },
		);
	};
	for (const sign of [1, -1] as const) {
		for (const [a, b] of closed(from, to, open("x", sign)))
			kerb(
				sign > 0 ? [half - w, a] : [-half, a],
				sign > 0 ? [half, b] : [-half + w, b],
			);
		if (way) continue;
		const edge = sign > 0 ? [to - w, to] : [from, from + w];
		for (const [a, b] of closed(-half, half, open("z", sign)))
			kerb([a, edge[0]!], [b, edge[1]!]);
	}
}

function stairs({ out, chance }: Yard, plan: Plan, it: Stair) {
	const f = frameOf(it);
	const { half, edges, to, wall } = it;
	const great = half > 2;
	const tread = smoothStone(great ? marble : pale);
	edges.forEach((edge, k) => {
		const y = (k + 1) * RISE;
		const next = edges[k + 1] ?? to;
		const deep = next - edge;
		// Each step is of a few blocks, no two of quite the same marble.
		const blocks = (z0: number, z1: number, top: number) => {
			const many = great ? 4 : 1;
			let from = -half;
			for (let n = 0; n < many; n++) {
				const to_ =
					n === many - 1
						? half
						: -half + (2 * half * (n + 0.75 + 0.5 * chance())) / many;
				board(
					out,
					f,
					[from + (n ? 0.004 : 0), top - RISE, z0],
					[to_, top, z1],
					darker(tread, 0.92 + 0.13 * chance()),
					{ but: "df" },
				);
				from = to_;
			}
		};
		if (deep > TREAD * 1.5) {
			blocks(edge, edge + TREAD, y);
			board(
				out,
				f,
				[-half, y - 0.3, edge + TREAD],
				[half, y - 0.002, next],
				slabs(great ? marble : pale, 180),
				{ but: "dfblr" },
			);
		} else blocks(edge, next + 0.03, y);
		// The first of each flight has a pattern cut into its face.
		if (great && k % COUNT === 0)
			strip(
				{ out },
				within(f, [0, y - RISE, edge - 0.004], Math.PI),
				[-half + 0.5, half - 0.5],
				[RISE * 0.18, RISE * 0.8],
				0,
				drawn("wave", "blue", marble),
			);
	});
	// Its sides: a wall under each flight, and a kerb that goes up with it and lies level at each rest.
	const [stone, coping] = [ashlar(grey, 40), smoothStone(pale)];
	const flights = edges.length / COUNT;
	const { wide: w, high: h } = KERB;
	for (let flight = 0; flight < flights; flight++) {
		const [a, y0] = [edges[flight * COUNT]!, flight * COUNT * RISE];
		const [b, y1] = [a + COUNT * TREAD, y0 + COUNT * RISE];
		const rest = flight < flights - 1 ? edges[(flight + 1) * COUNT]! : b;
		for (const side of [1, -1] as const) {
			const x = side * (half - 0.02);
			const wallTo = (z0: number, low: number, z1: number, high: number) => {
				const corners = [
					[x, low - wall - BEDDED, z0],
					[x, high - wall - BEDDED, z1],
					[x, high, z1],
					[x, low, z0],
				] as const;
				quad(
					out,
					f,
					side < 0
						? [corners[0], corners[1], corners[2], corners[3]]
						: [corners[1], corners[0], corners[3], corners[2]],
					stone,
				);
			};
			wallTo(a, y0, b, y1);
			if (rest > b) wallTo(b, y1, rest, y1);
			const middle = side * (half - w / 2 + 0.02);
			bar(
				out,
				f,
				[middle, y0 + h / 2 + 0.02, a - 0.1],
				[middle, y1 + h / 2 + 0.02, b],
				w,
				h + 0.16,
				stone,
			);
			bar(
				out,
				f,
				[middle, y0 + h + 0.16, a - 0.1],
				[middle, y1 + h + 0.16, b],
				w + 0.1,
				0.12,
				coping,
			);
			if (rest <= b) continue;
			const open = closed(b, rest, (along) => {
				const [px, pz] = outsideOf(it, side * (half + 0.4), along);
				return goesOn(plan, it, px, pz, it.y + y1);
			});
			for (const [c, d] of rest - b <= REST + 0.01
				? [[b, rest] as const]
				: open) {
				board(
					out,
					f,
					[middle - w / 2, y1 - 0.1, c],
					[middle + w / 2, y1 + h, d],
					stone,
					{ but: "d", laid: true },
				);
				board(
					out,
					f,
					[middle - w / 2 - 0.05, y1 + h, c - 0.04],
					[middle + w / 2 + 0.05, y1 + h + 0.12, d + 0.04],
					coping,
					{ laid: true },
				);
			}
		}
	}
}

function over({ out }: Yard, it: Span, seed: number) {
	const own = bridge(
		{ style: "stone", span: it.span, round: it.round, water: 3.2, bed: 9 },
		seed,
	);
	// (It is made along x; here all lie along z. Its ends lie as high as the ways that lead there.)
	joined(
		out,
		frame(
			[it.x, it.y - it.deck.at(it.to) - 0.004, it.z],
			it.turn + Math.PI / 2,
		),
		own.shape,
	);
}

export function ways(yard: Yard, plan: Plan, seed: number) {
	for (const it of plan.tracts)
		if (it.kind === "floor") level(yard, plan, it);
		else if (it.kind === "stair") stairs(yard, plan, it);
		else over(yard, it, seed);
}
