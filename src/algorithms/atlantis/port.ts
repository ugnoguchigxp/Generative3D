/**
 * The town by the sea, but for its houses: its quays and floors, the canal through its middle with a bridge at each lane, the
 * stairs down to the harbour, squares with trees, and towers with a light where it ends at a gap.
 */
import { bar, board, quad, within } from "../house/pieces";
import type { V } from "../vector";
import { ball, heap, trades } from "./goods";
import type { Detail } from "./house";
import {
	BLACK,
	block,
	type Built,
	type Chance,
	cut,
	type Frame,
	frame,
	glow,
	type Look,
	metal,
	type Of,
	type P,
	type Rgb,
	risen,
	slabs,
	timber,
	trailing,
} from "./kit";
import { END, GATE, partsOf } from "./lots";
import { stall } from "./market";
import { around, LANDING, type Plan, RISE, SPAN, TREAD } from "./plan";
import {
	bed,
	bollard,
	curved,
	kerb,
	lampPost,
	on,
	ring,
	ringed,
	seat,
	stairs,
	tower,
	under_,
} from "./works";

/** So far down the walls go that the sea stands against, and those in the harbour and the canal. */
const [DEEP, SHALLOW] = [-11, -3.6];
type Span = readonly [number, number];
type Three = readonly [Rgb, Rgb, Rgb];

/** A quay's wall: a wet foot, a course of stones, a pale edge over it. `edges`: where that edge is, as stairs go through it. */
function wall(
	out: Built,
	r: number,
	span: Span,
	y: number,
	{
		inward,
		foot,
		edges = [span],
	}: { inward: boolean; foot: number; edges?: readonly Span[] },
	[low, high, band]: Three,
	look: Look,
) {
	const put = (d: number) => (inward ? r - d : r + d);
	const pale = cut(high, 3);
	const side = (d: number, y0: number, y1: number, of: Of) =>
		curved(out, put(d), span, y0, y1, of, { inward });
	side(0.3, foot, 0.42, cut(BLACK, 2));
	ringed(out, span, put(0.3), put(0.06), 0.42, cut(BLACK, 3));
	side(0.06, 0.42, y - 0.5, cut(low, 2, 5));
	side(0.16, y - 0.5, y - 0.12, pale);
	under_(out, span, put(0.16), put(0), y - 0.5, pale);
	if (look.band) side(0.19, y - 0.42, y - 0.35, metal(band));
	ringed(out, span, put(0.16), put(-0.36), y - 0.12, pale);
	const [e0, e1] = inward ? [put(0.18), put(-0.34)] : [put(-0.34), put(0.18)];
	for (const own of edges)
		kerb(out, e0, e1, y - 0.12, y + 0.26, pale, () => own);
}
/** The wall at a gap, along the radius: `s` -1 where the town begins, 1 where it ends. */
function endWall(
	out: Built,
	a: number,
	s: 1 | -1,
	[ra, rb]: Span,
	y: number,
	[low, high, band]: Three,
	look: Look,
) {
	const f = frame([0, 0, 0], a + (s * Math.PI) / 2);
	const [x0, x1] = s > 0 ? [-rb, -ra] : [ra, rb];
	const box = (z0: number, z1: number, y0: number, y1: number, of: Of) =>
		board(out, f, [x0, y0, z0], [x1, y1, z1], of, { but: "d" });
	box(-0.5, 0.3, DEEP, 0.42, cut(BLACK, 2));
	box(-0.5, 0.06, 0.42, y - 0.5, cut(low, 2, 5));
	box(-0.5, 0.16, y - 0.5, y - 0.12, cut(high, 3));
	if (look.band) box(0, 0.19, y - 0.42, y - 0.35, metal(band));
	box(-0.34, 0.18, y - 0.12, y + 0.26, cut(high, 3));
}
/** A bridge over the canal: steps up, a level piece, steps down, on an arch that a boat goes under. */
function bridge(
	out: Built,
	plan: Plan,
	a: number,
	[low, high, band]: Three,
	look: Look,
) {
	const [c0, c1] = plan.portRows.canal;
	const { y } = plan.lands.port;
	const w = c1 - c0;
	const { half, steps, before } = SPAN;
	const run = steps * TREAD;
	const top = y + steps * RISE;
	const f = frame(on(c0, a, 0), a);
	const pale = cut(high, 3);
	const tread = cut([0.71, 0.685, 0.63], 0, 2);
	const inner = half - 0.26;
	// (They go up as z falls: from the canal's one side turned about, from the other as it is.)
	for (const g of [within(f, [0, 0, 0], Math.PI), within(f, [0, 0, w])])
		stairs(
			out,
			g,
			[-inner, inner],
			{ z0: before, z1: before - run, y0: y, y1: top },
			tread,
		);
	quad(
		out,
		f,
		[
			[-inner, top, w + before - run],
			[inner, top, w + before - run],
			[inner, top, run - before],
			[-inner, top, run - before],
		],
		slabs(),
	);
	const MANY = 12;
	const [from, to] = [-before - 0.2, w + before + 0.2];
	const marks = [
		from,
		...Array.from({ length: MANY + 1 }, (_, n) => (w * n) / MANY),
		to,
	];
	/** Its rail's lower edge, and its arch: that springs from the quays' walls, and past them the bridge stands on the floor. */
	const over = (z: number) =>
		y +
		Math.max(0, Math.min(run, Math.min(z, w - z) + before)) * (RISE / TREAD) +
		0.74;
	const under = (z: number) => plan.archAt(c0 + z);
	for (let n = 1; n < marks.length; n++) {
		const [p, q] = [marks[n - 1]!, marks[n]!];
		const arch = p >= 0 && q <= w;
		const [a_, b_] = arch ? [under(p), under(q)] : [y, y];
		/** A face along it that looks to its right (+x) or to its left. */
		const face = (x: number, right: boolean, low_: P, high_: P, of: Of) => {
			const four: [V, V, V, V] = [
				[x, low_[0], p],
				[x, low_[1], q],
				[x, high_[1], q],
				[x, high_[0], p],
			];
			quad(out, f, right ? [four[1], four[0], four[3], four[2]] : four, of, {
				from: [right ? -q : p, Math.min(...low_)],
			});
		};
		const rail: P = [over(p), over(q)];
		const cap: P = [rail[0] + 0.1, rail[1] + 0.1];
		for (const s of [-1, 1]) {
			face(s * half, s > 0, [a_, b_], rail, cut(low, 1, 7));
			face(s * inner, s < 0, [y, y], rail, cut(low, 1, 7));
			const [x0, x1] = [s * half, s * inner].toSorted((c, d) => c - d) as [
				number,
				number,
			];
			quad(
				out,
				f,
				[
					[x0 - 0.05, cap[1], q],
					[x1 + 0.05, cap[1], q],
					[x1 + 0.05, cap[0], p],
					[x0 - 0.05, cap[0], p],
				],
				pale,
			);
			face(x0 - 0.05, false, rail, cap, pale);
			face(x1 + 0.05, true, rail, cap, pale);
		}
		if (arch)
			quad(
				out,
				f,
				[
					[-half, a_, p],
					[half, a_, p],
					[half, b_, q],
					[-half, b_, q],
				],
				cut(high, 1, 3),
				{ open: [0.8, 0.8, 0.8, 0.8] },
			);
	}
	// A post with a light at each of its four corners' ends.
	for (const [z, s] of [
		[from, -1],
		[to, 1],
	] as const)
		for (const x of [-1, 1]) {
			risen(
				out,
				within(f, [x * (half - 0.13), 0, z]),
				block(0.46, 0.46, 0.1),
				[
					[0.05, y],
					[0, y + 0.3, cut(BLACK, 3)],
					[0, y + 1.02, pale],
					[0.07, y + 1.06, pale],
					[0.07, y + 1.16, look.band ? metal(band) : pale],
				],
				{ lid: pale },
			);
			if (x === s)
				ball(
					out,
					f,
					[x * (half - 0.13), y + 1.32, z],
					0.17,
					glow(true),
					1.1,
					8,
				);
		}
}
/** Stairs from the quay down to a landing on the harbour, where a boat puts one ashore. */
function landing(out: Built, plan: Plan, a: number, [low, high]: Three) {
	const { r0, y } = plan.lands.port;
	const f = frame(on(r0, a, 0), a + Math.PI);
	const { half, steps, long, wall } = LANDING;
	const run = steps * TREAD;
	const down = y - steps * RISE;
	const pale = cut(high, 3);
	stairs(
		out,
		f,
		[-half, half],
		{ z0: run, z1: 0, y0: down, y1: y },
		cut([0.71, 0.685, 0.63], 0, 2),
	);
	board(
		out,
		f,
		[-half - wall, SHALLOW, run],
		[half + wall, down, run + long],
		cut(BLACK, 2),
		{ but: "td" },
	);
	board(
		out,
		f,
		[-half - wall, down - 0.01, run],
		[half + wall, down, run + long],
		slabs(),
		{
			laid: true,
			but: "d",
		},
	);
	board(out, f, [-half - wall, y - 0.12, -0.4], [half + wall, y, 0], slabs(), {
		laid: true,
		but: "d",
	});
	for (const s of [-1, 1]) {
		const [x0, x1] = [
			Math.min(s * half, s * (half + wall)),
			Math.max(s * half, s * (half + wall)),
		];
		// (The walls beside them go down in three pieces.)
		for (let n = 0; n < 3; n++) {
			const h = y + 0.3 - ((steps * RISE) / 3) * n;
			board(
				out,
				f,
				[x0, SHALLOW, (run * n) / 3 - (n ? 0 : 0.2)],
				[x1, h, (run * (n + 1)) / 3],
				cut(low, 2, 5),
				{ but: "td" },
			);
			board(
				out,
				f,
				[x0 - 0.05, h, (run * n) / 3 - (n ? 0 : 0.2)],
				[x1 + 0.05, h + 0.12, (run * (n + 1)) / 3 + 0.05],
				pale,
			);
		}
		bollard(out, within(f, [s * (half + 0.1), down, run + long - 0.4]));
	}
}
/** The towers where that town ends at a gap: where each stands, how it is turned, how wide and how high it is. */
export const towersOf = ({ arcs, k, lands }: Plan) =>
	arcs.flatMap(({ a0, a1, gate }) =>
		([-1, 1] as const).map((s) => {
			const at = gate[s < 0 ? 0 : 1];
			const r = lands.port.r1 - (at ? 11 : 7) * k;
			const a = (s < 0 ? a0 : a1) - (s * (at ? GATE : END) * 0.5 * k) / r;
			const [x, z] = around(r, a);
			return { x, z, a, w: (at ? 8 : 4.6) * k, h: (at ? 17.6 : 9.4) * k };
		}),
	);
/** What parts two gaps, all of it that is always drawn. */
export function portOf(out: Built, plan: Plan, tones: Three, look: Look) {
	const { arcs, lands, landings, portRows: R, spans } = plan;
	const { r0, r1, y } = lands.port;
	const [low, pale] = tones;
	const [c0, c1] = R.canal;
	for (const arc of arcs) {
		const span: Span = [arc.a0, arc.a1];
		const own = landings.filter((a) => a > arc.a0 && a < arc.a1);
		// (The quay's edge is left out where stairs go down.)
		const ends = [
			arc.a0,
			...own.flatMap((a) => {
				const half = (LANDING.half + 0.1) / r0;
				return [a - half, a + half];
			}),
			arc.a1,
		];
		const edges = own
			.map((_, n) => n)
			.concat(own.length)
			.map((n): Span => [ends[n * 2]!, ends[n * 2 + 1]!]);
		wall(out, r0, span, y, { inward: true, foot: SHALLOW, edges }, tones, look);
		wall(out, c0, span, y, { inward: false, foot: SHALLOW }, tones, look);
		wall(out, c1, span, y, { inward: true, foot: SHALLOW }, tones, look);
		// The sea's side: a thick wall that the waves break on, and over it one looks out.
		curved(out, r1 - 1.2, span, y, y + 0.72, cut(low, 2, 9), { inward: true });
		ringed(out, span, r1 - 1.32, r1 + 0.1, y + 0.72, cut(pale, 3));
		curved(out, r1 + 0.1, span, y + 0.5, y + 0.72, cut(pale, 3));
		curved(out, r1 + 1.5, span, DEEP, y + 0.5, cut(BLACK, 2, 7), { lean: 1.4 });
		for (const [a, s] of [
			[arc.a0, -1],
			[arc.a1, 1],
		] as const) {
			endWall(out, a, s, [r0, c0], y, tones, look);
			endWall(out, a, s, [c1, r1], y, tones, look);
			// (The thick wall's own end.)
			const f = frame([0, 0, 0], a + (s * Math.PI) / 2);
			const [x0, x1] = s > 0 ? [-r1 - 0.1, -r1 + 1.32] : [r1 - 1.32, r1 + 0.1];
			board(out, f, [x0, y, -0.5], [x1, y + 0.72, 0.12], cut(pale, 3), {
				but: "d",
			});
			const x = s > 0 ? -r1 : r1;
			const slope: [V, V, V, V] = [
				[x - (s > 0 ? 1.5 : 0), DEEP, 0.05],
				[x + (s > 0 ? 0 : 1.5), DEEP, 0.05],
				[x + (s > 0 ? 0 : 0.1), y + 0.5, 0.05],
				[x - (s > 0 ? 0.1 : 0), y + 0.5, 0.05],
			];
			quad(out, f, slope, cut(BLACK, 2, 7), { from: [slope[0][0], DEEP] });
		}
		// Its floors go round with it; between the backs of the houses they are of smaller stones.
		const floor = (a: number, b: number, of: Of) =>
			ring(out, a, b, y, of, () => span);
		const small = slabs([0.55, 0.515, 0.455]);
		floor(r0 + 0.3, R.first[0], slabs());
		floor(R.first[0], R.second[1], small);
		floor(R.second[1], c0 - 0.3, slabs());
		floor(c1 + 0.3, R.third[0], slabs());
		floor(R.third[0], R.fourth[1], small);
		floor(R.fourth[1], r1 - 1.2, slabs());
	}
	for (const { x, z, a, w, h } of towersOf(plan))
		tower(out, frame([x, 0, z], a), w, h, tones, look, y);
	for (const a of spans) bridge(out, plan, a, tones, look);
	for (const a of landings) landing(out, plan, a, tones);
}

/** A crane on the quay: a post that is stayed, a boom over the water, and a jar in a sling. */
function crane(out: Built, f: Frame) {
	const post: V = [0, 5.2, 0];
	bar(out, f, [0, 0, 0], post, 0.24, 0.24, timber, [0, 0, 1]);
	for (const s of [-1, 1])
		bar(out, f, [s * 1.3, 0, -1.5], [0, 4.2, -0.05], 0.14, 0.14, timber);
	bar(out, f, [0, 3.9, -1.7], [0, 6.3, 3.6], 0.18, 0.2, timber);
	board(out, f, [-0.4, 3.2, -2.1], [0.4, 3.9, -1.3], cut(BLACK, 3), {});
	bar(out, f, post, [0, 6.28, 3.5], 0.04, 0.04, timber);
	bar(out, f, [0, 6.2, 3.5], [0, 3.3, 3.5], 0.035, 0.035, timber, [0, 0, 1]);
	board(out, f, [-0.35, 2.7, 3.15], [0.35, 3.3, 3.85], timber, {});
}
/** Where trees stand in the town by the sea: on its squares, and along its canal between the bridges. */
export function treesOf(
	plan: Plan,
): readonly (readonly [x: number, z: number, square: boolean])[] {
	const { arcs, k, portRows: R } = plan;
	const all: [number, number, boolean][] = [];
	for (const arc of arcs)
		for (const { a0, a1, n, square } of partsOf(arc, k)) {
			if (square) {
				const [from, to] =
					square === "in"
						? [R.first[0], R.second[1]]
						: [R.third[0], R.fourth[1]];
				for (const t of [0.14, 0.36, 0.64, 0.86])
					for (const u of [0.24, 0.76])
						all.push([
							...around(from + (to - from) * u, a0 + (a1 - a0) * t),
							true,
						]);
			}
			for (const [r, t] of [
				[R.canal[0] - 1.5, 0.3 + 0.08 * (n % 3)],
				[R.canal[1] + 1.5, 0.7 - 0.08 * (n % 3)],
			] as const)
				all.push([...around(r, a0 + (a1 - a0) * t), false]);
		}
	return all;
}
/** What stands in the middle of a square: a tall stone with a light on it that ships steer by. */
export const needleOf = (plan: Plan) =>
	plan.arcs.flatMap((arc) =>
		partsOf(arc, plan.k)
			.filter(({ square }) => square)
			.map(({ a0, a1, square }) => {
				const { first, second, third, fourth } = plan.portRows;
				const a = (a0 + a1) / 2;
				const r =
					square === "in"
						? (first[0] + second[1]) / 2
						: (third[0] + fourth[1]) / 2;
				const [x, z] = around(r, a);
				return { x, z, r, a };
			}),
	);
/** The stalls on the squares near the way in. */
export function squareStalls(plan: Plan) {
	return plan.arcs.flatMap((arc, i) =>
		partsOf(arc, plan.k)
			.filter(({ square }) => square && !arc.back)
			.flatMap(({ a0, a1, square }) => {
				const { first, second, third, fourth } = plan.portRows;
				const [r, turn] =
					square === "in"
						? [(first[1] + second[0]) / 2, 0]
						: [(third[1] + fourth[0]) / 2, Math.PI];
				return [0.2, 0.3, 0.7, 0.8].map((t, k) => {
					const a = a0 + (a1 - a0) * t;
					const [x, z] = around(r, a);
					return {
						arc: i,
						x,
						z,
						y: plan.lands.port.y,
						turn: a + turn + (k % 2 ? Math.PI : 0),
						trade: trades[(k + i * 2) % trades.length]!,
					};
				});
			}),
	);
}
/** What stands about in one part of that town, on one side of its canal: lamps, seats, beds of trees, a crane, goods; and all of a square. */
export function furnished(
	out: Built,
	plan: Plan,
	arc: number,
	part: number,
	side: "in" | "out",
	look: Look,
	detail: Detail,
	chance: Chance,
	[, high, band]: Three,
) {
	const { k, lands, landings, portRows: R } = plan;
	const own = partsOf(plan.arcs[arc]!, k)[part]!;
	const { y } = lands.port;
	const put = (r: number, t: number, turn = 0) => {
		const a = own.a0 + (own.a1 - own.a0) * t;
		return frame(on(r, a, y), a + turn);
	};
	const inside = side === "in";
	const mid = own.a0 + (own.a1 - own.a0) / 2;
	const water = inside ? R.canal[0] - 1 : R.canal[1] + 1;
	const along = inside ? R.quay[0] + 1.1 : lands.port.r1 - 2.2;
	const stairs_ = inside && landings.some((a) => Math.abs(a - mid) < 1e-6);
	if (own.square === side) {
		const { x, z, a } = needleOf(plan).find(
			(it) => Math.abs(it.a - mid) < 1e-6,
		)!;
		const f = frame([x, y, z], a);
		const pale = cut(high, 3);
		const bound = look.band ? metal(band) : pale;
		risen(
			out,
			f,
			block(3.4, 3.4, 0.6),
			[
				[0.35, 0],
				[0.35, 0.18, cut(BLACK, 3)],
				[0, 0.19, slabs()],
				[0, 0.4, cut(BLACK, 3)],
				[-0.5, 0.41, slabs()],
				[-0.5, 1.5, cut(BLACK, 1)],
				[-0.42, 1.52, pale],
				[-0.42, 1.8, pale],
				[-0.95, 1.86, pale],
				[-1.2, 8.6, cut(high, 1, 4)],
				[-1.14, 8.62, bound],
				[-1.14, 8.9, bound],
				[-1.62, 9.7, bound],
			],
			{ lid: bound },
		);
		ball(out, f, [0, 9.95, 0], 0.32, glow(true), 1.2, 8);
	}
	if (!detail) return;
	for (const t of [0.12, 0.5, 0.88]) lampPost(out, put(water, t), look, 2.7);
	for (const t of stairs_ ? [0.2, 0.8] : [0.25, 0.75])
		lampPost(out, put(along, t), look, 2.9);
	for (const [r, t] of [
		[R.canal[0] - 1.5, 0.3 + 0.08 * (part % 3)],
		[R.canal[1] + 1.5, 0.7 - 0.08 * (part % 3)],
	] as const)
		if (r < (R.canal[0] + R.canal[1]) / 2 === inside)
			bed(out, put(r, t), chance, look, 1.5);
	if (inside) {
		for (const t of [0.08, 0.32, 0.68, 0.92])
			bollard(out, put(R.quay[0] + 0.7, t), look.band);
		if (part % 2 === 0) crane(out, put(R.quay[0] + 1.9, 0.62, Math.PI));
	}
	if (own.square === side) {
		const [from, to] = inside
			? [R.first[0], R.second[1]]
			: [R.third[0], R.fourth[1]];
		for (const t of [0.14, 0.36, 0.64, 0.86])
			for (const u of [0.24, 0.76])
				bed(out, put(from + (to - from) * u, t), chance, look, 1.9);
		for (const t of [0.25, 0.75]) seat(out, put(from + (to - from) * 0.24, t));
		for (const it of squareStalls(plan).filter(
			({ x, z }) =>
				Math.hypot(
					x - around((from + to) / 2, mid)[0],
					z - around((from + to) / 2, mid)[1],
				) < 40,
		))
			stall(out, frame([it.x, it.y, it.z], it.turn), it.trade, detail, chance);
	}
	for (const t of [0.4, 0.6])
		if (!stairs_) seat(out, put(along + (inside ? 0.4 : -0.3), t));
	if (detail < 2) return;
	// Green hangs over the edge of the canal, here and there.
	const edge = inside ? R.canal[0] : R.canal[1];
	for (const t of [0.13, 0.4, 0.6, 0.82])
		if (chance() < 0.75 * look.green)
			trailing(
				out,
				put(edge, t + 0.05 * chance(), inside ? 0 : Math.PI),
				[-1.8, 0.24, 0.2],
				[1.8, 0.24, 0.2],
				1.5 * look.green,
				chance,
				[0, 0, 1],
				0.8,
			);
	for (const t of inside ? [0.14, 0.44, 0.7, 0.84] : [0.16, 0.66])
		if (chance() < 0.8)
			heap(
				out,
				put(
					inside ? R.quay[0] + 2.7 : R.front[0] + 1.6,
					t + 0.03 * chance(),
					inside ? Math.PI : 0,
				),
				chance,
				trades[Math.floor(chance() * trades.length)],
				1.9,
			);
}
