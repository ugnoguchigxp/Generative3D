/** What stands in the gardens of the inner ring beside the broad way: the market by the water, and the warm baths. */
import { bar, board, quad, toned, within } from "../house/pieces";
import type { V } from "../vector";
import {
	ball,
	banner,
	basket,
	colours,
	display,
	hanging,
	heap,
	pot,
	shelves,
	strip,
	type Trade,
	trades,
} from "./goods";
import { cornice, type Detail, type Style, water, waterPier } from "./house";
import {
	BACK,
	BLACK,
	block,
	BRONZE,
	type Built,
	bush,
	type Chance,
	cloth,
	cut,
	flat,
	type Frame,
	frame,
	FRONT,
	metal,
	opening,
	type P,
	pierced,
	rim,
	risen,
	sideOf,
	sign,
	slabs,
	smooth,
	timber,
	trailing,
	WHITE,
	wider,
} from "./kit";
import { around, LANES, type Plan } from "./plan";

/** One stall: its front is z = 0 and looks along +z. */
export function stall(
	out: Built,
	f: Frame,
	trade: Trade,
	detail: Detail,
	chance: Chance,
) {
	const [w, d, h] = [3.3, 2.3, 2.45];
	for (const x of [-w / 2, w / 2])
		for (const z of [-0.05, -d])
			board(
				out,
				f,
				[x - 0.06, 0, z - 0.06],
				[x + 0.06, h + (z < -1 ? 0.35 : 0), z + 0.06],
				timber,
				{ but: "d" },
			);
	// Its cloth hangs over from back to front, and its edge in tongues.
	const of = cloth(colours[trade], 1);
	const line: V[] = Array.from(
		{ length: detail ? 8 : 3 },
		(_, k, all = detail ? 7 : 2) => {
			const t = k / all;
			return [
				-w / 2 - 0.25,
				h + 0.4 - 0.62 * t - 0.12 * Math.sin(Math.PI * t),
				-d - 0.2 + (d + 1.05) * t,
			];
		},
	);
	strip(out, f, line, [w + 0.5, 0, 0], of);
	const low = line.at(-1)!;
	const tongues = 10;
	for (let k = 0; k < tongues; k++) {
		const [a, b] = [
			low[0] + ((w + 0.5) * k) / tongues,
			low[0] + ((w + 0.5) * (k + 1)) / tongues,
		];
		quad(
			out,
			f,
			[
				[a + 0.02, low[1] - 0.22, low[2] + 0.03],
				[b - 0.02, low[1] - 0.22, low[2] + 0.03],
				[b, low[1], low[2]],
				[a, low[1], low[2]],
			],
			of,
			{ from: [a, 0] },
		);
	}
	if (!detail) {
		board(out, f, [-w / 2 + 0.1, 0, -0.8], [w / 2 - 0.1, 0.8, -0.1], timber, {
			but: "d",
		});
		return;
	}
	for (const s of [-1, 1])
		bar(
			out,
			f,
			[s * (w / 2 + 0.1), h - 0.12, -0.02],
			[s * (w / 2 + 0.1), low[1] - 0.03, low[2] - 0.04],
			0.05,
			0.05,
			timber,
		);
	bar(
		out,
		f,
		[-w / 2 - 0.3, low[1] - 0.03, low[2] - 0.03],
		[w / 2 + 0.3, low[1] - 0.03, low[2] - 0.03],
		0.06,
		0.06,
		timber,
	);
	if (detail < 2) {
		board(
			out,
			f,
			[-w / 2 + 0.1, 0.7, -0.8],
			[w / 2 - 0.1, 0.8, -0.1],
			timber,
			{},
		);
		return;
	}
	display(out, within(f, [0, 0, -0.05]), trade, w - 0.3, chance);
	shelves(
		out,
		within(f, [0, 0, -d + 0.05]),
		trade,
		w - 0.5,
		chance,
		[0.55, 1.05, 1.55],
	);
	hanging(out, f, [-w * 0.22, h + 0.02, -0.5], 0.28, 0.15);
	banner(
		out,
		within(f, [w / 2 + 0.06, 0, -0.5], Math.PI / 2),
		[0, h + 0.15],
		trade,
		{ wide: 0.62, long: 1.3, off: 0.12 },
	);
	heap(out, within(f, [-w / 2 + 0.5, 0, 0.32]), chance, trade, 1);
	if (chance() < 0.6)
		heap(out, within(f, [w / 2 - 0.4, 0, 0.36]), chance, trade, 0.8);
	// What hangs from its beam.
	bar(
		out,
		f,
		[-w / 2, h - 0.12, -0.05],
		[w / 2, h - 0.12, -0.05],
		0.07,
		0.07,
		timber,
	);
	for (let k = 0; k < 7; k++) {
		const x = -w / 2 + 0.3 + ((w - 0.6) * k) / 6;
		if (chance() < 0.25) continue;
		const y = h - 0.18;
		const long = 0.22 + 0.2 * chance();
		bar(
			out,
			f,
			[x, y, -0.05],
			[x, y - long, -0.05],
			0.012,
			0.012,
			timber,
			[0, 0, 1],
		);
		if (trade === "bronze")
			ball(out, f, [x, y - long - 0.09, -0.05], 0.1, metal(BRONZE), 0.7, 8);
		else if (trade === "cloth" || trade === "dye")
			strip(
				out,
				f,
				[
					[x - 0.17, y, -0.05],
					[x - 0.17, y - 0.35, -0.03],
					[x - 0.17, y - 0.72, -0.06],
				],
				[0.34, 0, 0],
				cloth(toned(colours[trades[k % 6]!], 1.05)),
			);
		else if (trade === "fruit")
			for (let i = 0; i < 5; i++)
				ball(
					out,
					f,
					[x + (chance() - 0.5) * 0.08, y - long + 0.09 * i, -0.05],
					0.055,
					{ stuff: "paint", tint: [0.55, 0.36, 0.2], seed: 2 },
					1,
					6,
				);
		else basket(out, f, [x, y - long - 0.2, -0.05], 0.13, chance, "none");
	}
}
/** Where the market's stalls stand: two rows back to back, along the water of the inner ring. */
export function stallsOf(plan: Plan) {
	const { innerRows: I, lands } = plan;
	const all: {
		part: number;
		x: number;
		y: number;
		z: number;
		turn: number;
		trade: Trade;
	}[] = [];
	for (const [n, { r, out }] of [
		{ r: I.garden[1] - 0.9, out: true },
		{ r: I.garden[1] - 6.6, out: false },
	].entries())
		for (let part = 0; part < 2; part++) {
			const [a0, a1] = [
				(part * 2 * Math.PI) / LANES + (part ? 1.9 : 7.6) / r,
				((part + 1) * 2 * Math.PI) / LANES - 1.9 / r,
			];
			const many = Math.floor(((a1 - a0) * r) / 4.6);
			for (let k = 0; k < many; k++) {
				const a = a0 + ((a1 - a0) * (k + 0.5)) / many;
				const [x, z] = around(r, a);
				all.push({
					part,
					x,
					z,
					y: lands.inner.y,
					turn: out ? a : a + Math.PI,
					trade: trades[(k * 5 + part * 2 + n * 3) % trades.length]!,
				});
			}
		}
	return all;
}

/** The front of the baths: how far its four openings are from each other, and how wide the piers between them are. */
export const bayOf = (w: number) => (w - 1.6) / 4;
export const PIER = 1.05;
/** Where the baths are: the middle of their front, how wide and deep they are, and the pool's middle, out of which it steams. */
export function bathOf(plan: Plan) {
	const { innerRows: I, lands } = plan;
	const r = I.garden[1] - 1;
	const a = -15.2 / r;
	const [x, z] = around(r * Math.cos(7.2 / r), a);
	const [px, pz] = around(r - 5, a);
	return {
		x,
		y: lands.inner.y,
		z,
		turn: a,
		w: 13.6,
		d: 8.8,
		pool: [px, lands.inner.y + 0.5, pz] as V,
	};
}
/** The baths: a hall of heavy piers, open to the street, round a warm pool under an opening in the roof. */
export function baths(
	out: Built,
	f: Frame,
	{ w, d }: { w: number; d: number },
	style: Style,
	chance: Chance,
) {
	const { low, high, band, detail, green, flow } = style;
	const h = 4.9;
	const stone = cut(high, 1, 6);
	const bound = band ? metal(band) : cut(high, 3);
	const outline = block(w, d, 0.6, 0, -d / 2);
	risen(
		out,
		f,
		outline,
		[
			[0.16, 0],
			[0.16, 0.55, cut(BLACK, 2)],
			[0, 0.66, cut(BLACK, 3)],
		],
		{ but: (k) => k === FRONT },
	);
	risen(
		out,
		f,
		outline,
		[
			[0, 0],
			[-0.14, h, stone],
		],
		{ but: (k) => k === FRONT || (detail > 0 && k === BACK) },
	);
	const back = sideOf(f, outline, BACK, [0, 0], [-0.14, h]);
	if (detail) {
		const slots = [-0.36, -0.12, 0.12, 0.36].map((u) => ({
			line: opening(u * w, 1.5, 1, 2.3, 0.2, 0.05),
			deep: 0.5,
		}));
		pierced(out, back, slots, stone);
		for (const it of slots) rim(out, back.f, it.line, 0.2, 0.08, cut(high, 3));
	}
	// Its front is four openings between piers, and over the middle one its sign.
	const front = sideOf(f, outline, FRONT, [0, 0], [-0.14, h]);
	const bay = bayOf(w);
	const doors = [-1.5, -0.5, 0.5, 1.5].map((u) => ({
		line: opening(u * bay, 0, bay - PIER, 3.65, 0.62, 0.1),
		deep: 0.7,
	}));
	pierced(out, front, doors, stone);
	for (const { line } of doors) {
		rim(out, front.f, line, 0.26, 0.14, cut(high, 3), true);
		if (detail) rim(out, front.f, line, 0.055, 0.17, bound, true, 0.14);
	}
	// (Its slabs lie on the edge that the cornice has there.)
	const top =
		cornice(out, f, wider(outline, -0.14), h, style, { proud: 0.34 }) + 0.015;
	// The roof, open over the pool.
	const [rw, rd] = [w * 0.29, d * 0.25];
	const [cx, cz] = [0, -d * 0.52];
	const roof = (y: number, up: boolean, of: ReturnType<typeof cut>) => {
		const [a, b, c, e] = [-w / 2 + 0.15, w / 2 - 0.15, -d + 0.15, -0.15];
		for (const [x0, x1, z0, z1] of [
			[a, cx - rw, c, e],
			[cx + rw, b, c, e],
			[cx - rw, cx + rw, cz + rd, e],
			[cx - rw, cx + rw, c, cz - rd],
		] as const) {
			const four: [V, V, V, V] = [
				[x0, y, z1],
				[x1, y, z1],
				[x1, y, z0],
				[x0, y, z0],
			];
			quad(out, f, up ? four : [four[3], four[2], four[1], four[0]], of, {
				open: up ? [1, 1, 1, 1] : [0.45, 0.45, 0.45, 0.45],
			});
		}
	};
	roof(top, true, slabs());
	roof(h - 0.35, false, cut(high, 3));
	const hole = block(rw * 2, rd * 2, 0.001, cx, cz);
	hole.forEach((p, k) => {
		const q = hole[(k + 1) % hole.length]!;
		if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.1) return;
		quad(
			out,
			f,
			[
				[q[0], h - 0.35, q[1]],
				[p[0], h - 0.35, p[1]],
				[p[0], top, p[1]],
				[q[0], top, q[1]],
			],
			cut(high, 3),
		);
	});
	// The pool: two steps down into warm water, all in pale stone, with a line of metal at its edge.
	const pool = block(rw * 2 + 1.4, rd * 2 + 1, 0.5, cx, cz);
	flat(out, f, wider(outline, -0.05), 0.04, slabs([0.61, 0.565, 0.49]), 0.7);
	risen(out, f, pool, [
		[0.5, 0.04],
		[0.5, 0.2, slabs()],
		[0.16, 0.2, slabs()],
		[0.16, 0.5, smooth(toned(WHITE, 0.95), 5)],
		[0.19, 0.51, bound],
		[0.19, 0.57, bound],
		[-0.16, 0.57, smooth(WHITE)],
		[-0.16, 0.2, smooth(WHITE)],
	]);
	flat(out, f, wider(pool, -0.16), 0.46, water(0), 0.95);
	if (!detail) return;
	for (const s of [-1, 1]) {
		waterPier(out, f, s * (w / 2 - 0.95), 3.9, style, 1.1);
		// Within, water falls into the pool out of a pier on either side.
		const own = within(f, [cx + s * (rw + 1.75), 0, cz], (-s * Math.PI) / 2);
		risen(
			out,
			own,
			block(1.5, 0.7, 0.2),
			[
				[0, 0.04],
				[-0.04, 2.5, cut(low, 2, 3)],
				[0.1, 2.6, cut(high, 3)],
				[0.1, 2.85, cut(high, 3)],
			],
			{ lid: cut(high, 3) },
		);
		sign(out, own, [0, 2.05], 0.3, bound, 0.36);
		if (flow > 0)
			quad(
				out,
				own,
				[
					[-0.4, 0.46, 0.86],
					[0.4, 0.46, 0.86],
					[0.4, 1.5, 0.52],
					[-0.4, 1.5, 0.52],
				],
				water(2),
			);
		board(out, own, [-0.52, 1.44, 0.3], [0.52, 1.56, 0.56], cut(high, 3));
		board(out, own, [-0.52, 0.04, 0.3], [0.52, 0.45, 0.42], cut(low, 3), {
			but: "bd",
		});
	}
	if (detail < 2) return;
	for (const s of [-1, 1]) {
		for (const z of [-1.35, -d + 1.2])
			hanging(out, f, [s * w * 0.31, h - 0.35, z], 0.9, 0.2);
		board(
			out,
			f,
			[s * (w / 2 - 1.1) - 0.42, 0.38, -d + 1.6],
			[s * (w / 2 - 1.1) + 0.42, 0.5, -2.1],
			smooth(WHITE),
			{},
		);
		for (const z of [-d + 2, -2.6])
			board(
				out,
				f,
				[s * (w / 2 - 1.1) - 0.32, 0.04, z - 0.14],
				[s * (w / 2 - 1.1) + 0.32, 0.38, z + 0.14],
				cut(BLACK, 3),
				{ but: "td" },
			);
		pot(out, f, [s * bay * 1, 0.04, 0.55], 0.38);
		bush(
			out,
			f,
			[s * bay * 1, 0.55, 0.55],
			{
				r: 0.46,
				h: 0.9,
				many: Math.round(230 * green),
				flowers: 0.16,
				long: 0.12,
			},
			chance,
		);
		// Folded linen on the bench.
		for (let k = 0; k < 4; k++)
			board(
				out,
				f,
				[s * (w / 2 - 1.1) - 0.2, 0.5, -d + 2.1 + k * 0.9],
				[s * (w / 2 - 1.1) + 0.2, 0.6 + 0.05 * (k % 3), -d + 2.6 + k * 0.9],
				cloth([0.7, 0.66, 0.58]),
				{ but: "d" },
			);
	}
	trailing(
		out,
		front.f,
		[-w / 2 + 0.4, h + 0.35, 0.42],
		[w / 2 - 0.4, h + 0.35, 0.42],
		1.5 * green,
		chance,
		[0, 0, 1],
		green * 0.8,
	);
	sign(out, front.f, [0, 4.32], 0.36, bound, 0.03);
}
/** A long basin between the two rows of stalls, that the market has its water from. */
export function fountainRow(out: Built, plan: Plan, flow: number, band: Of_) {
	const { innerRows: I, lands } = plan;
	const r = I.garden[1] - 3.75;
	for (let part = 0; part < 2; part++) {
		const a = ((part + 0.5) * 2 * Math.PI) / LANES + (part ? 0 : 2.9 / r);
		const [x, z] = around(r, a);
		const f = frame([x, lands.inner.y, z], a);
		const line: P[] = block(part ? 12 : 8, 1, 0.28);
		risen(out, f, line, [
			[0.05, 0],
			[0.05, 0.6, cut(BLACK, 3)],
			[0.09, 0.62, band],
			[0.09, 0.7, band],
			[-0.13, 0.7, smooth(WHITE)],
			[-0.13, 0.4, smooth(WHITE)],
		]);
		flat(out, f, wider(line, -0.13), 0.6, flow > 0 ? water(1) : slabs());
	}
}
type Of_ = ReturnType<typeof metal>;
