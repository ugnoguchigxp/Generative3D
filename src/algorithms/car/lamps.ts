/** Headlamps let into the front of the wings: an outline, a bowl with what shines in it, and a clear cover as the skin was there. */
import { block, rounds, spun, type Solid } from "../solid";
import { add, dot, length, mix, sub, unit, type V } from "../vector";
import { K } from "./body";
import type { Frame } from "./frame";
import {
	chord,
	ellipse,
	rounded,
	sight,
	within,
	type inlaid,
	type Opening,
	type P,
	type Ring,
	type Sight,
} from "./inlay";
import { both, type Add, type Find, type StuffName } from "./kit";
import { bar, box, set } from "./panels";

export type Open = ReturnType<typeof inlaid>;
/** Where a place of the car is, as one sees it from there. */
export const seenAt = (s: Sight, at: V): P => {
	const d = sub(at, s.at);
	return [dot(d, s.right), dot(d, s.up)];
};
/** A place in a four-cornered outline, by its shares of the way across and up. */
export const spread =
	([a, b, c, d]: readonly [P, P, P, P]) =>
	(u: number, v: number): P => [
		mix(mix(a[0], b[0], u), mix(d[0], c[0], u), v),
		mix(mix(a[1], b[1], u), mix(d[1], c[1], u), v),
	];
/** Lines from place to place of an outline, for a bar. */
export const from = (at: (u: number, v: number) => P, line: readonly P[]) =>
	line.map(([u, v]) => at(u, v));
/** Level bars in an opening, from edge to edge. */
export function slatted(
	out: Solid,
	o: Opening,
	ring: Ring,
	many: number,
	[wide, thick, under]: readonly [number, number, number],
	steps = 10,
) {
	const ys = ring.map((p) => p[1]);
	const [low, high] = [Math.min(...ys), Math.max(...ys)];
	for (let k = 0; k < many; k++) {
		const y = mix(low, high, (k + 0.5) / many);
		const ends = chord(ring, y);
		if (ends)
			bar(
				out,
				o.on,
				[
					[ends[0], y],
					[ends[1], y],
				],
				wide,
				thick,
				under,
				steps,
			);
	}
}
/** A line along an outline, all the way round. */
export function rimmed(
	out: Solid,
	o: Opening,
	ring: Ring,
	wide: number,
	thick: number,
	under: number,
) {
	bar(out, o.on, [...ring, ring[0]!, ring[1]!], wide, thick, under, 1);
}

/** A round unit that throws light ahead: a bright ring, a dark ball in it, and what shines in that. */
export function thrower(
	to: { metal: Solid; ball: Solid; lit: Solid },
	at: V,
	way: V,
	far: number,
	/** Round it, at so many places. */
	sides = 18,
) {
	const [ring, ball, lit] = [box(), box(), box()];
	spun(
		ring,
		rounds(
			[
				[far, -0.03],
				[far, 0.004, 0.003],
				[far * 0.86, 0.004, 0.003],
				[far * 0.7, -0.02],
			],
			1,
		),
		sides,
	);
	spun(
		ball,
		rounds(
			[
				[far * 0.74, -0.022],
				[far * 0.6, -0.002, far * 0.5],
				[0, 0.006],
			],
			sides > 10 ? 2 : 1,
		),
		sides,
	);
	spun(
		lit,
		rounds([
			[far * 0.3, 0.002],
			[far * 0.24, 0.008, 0.003],
			[0, 0.0095],
		]),
		Math.min(sides, 12),
	);
	for (const [out, piece] of [
		[to.metal, ring],
		[to.ball, ball],
		[to.lit, lit],
	] as const)
		set(out, piece, at, way, [0, 1, 0]);
}

export function headlamps(
	f: Frame,
	find: Find,
	open: Open,
	put1: Add,
	lampEnd: number,
) {
	const { v } = f;
	const [metal, gloss, lit] = [box(), box(), box()];
	const all = { metal, ball: gloss, lit };
	const done = (o: Opening, deep: number, ground: StuffName = "gloss") => {
		put1("lamp bowl", ground, both(o.ground(deep)));
		put1("lamp edge", "trim", both(o.edge(deep)));
		put1("lamp cover", "lens", both(o.cover(0.003, 0.002)));
	};
	/** Ahead, and as much to the side as it is looked at from there. */
	const ahead = (s: Sight, k = 0.4): V => unit([s.way[0] * k, 0.02, 1]);
	const throwAt = (o: Opening, [x, y]: P, far: number, under: number) =>
		thrower(all, o.on(x, y, under).at, ahead(o.sight), far, f.far ? 8 : 18);

	if (v.lamp === "oval") {
		// In the front of the wing, and leaning back as that does
		const on = find("wall", [K - 1, 3], [K, 4]);
		const { at } = on(0.42, 0.62);
		const s = sight(at, 22, 27);
		const [a, b] = [0.098, 0.128];
		const ring = ellipse(a, b, f.far ? 14 : 30, -0.24);
		const o = open(s, [ring]);
		done(o, 0.05, "bowl");
		rimmed(gloss, o, within(ring, 0.002), 0.006, 0.02, 0.001);
		throwAt(o, [0, 0.004], 0.052, 0.036);
		// Four lights by day, round the one in the middle
		for (const [x, y] of [
			[-0.046, 0.058],
			[0.034, 0.066],
			[-0.036, -0.062],
			[0.046, -0.052],
		] as const)
			bar(
				lit,
				o.on,
				[
					[x - 0.015, y],
					[x + 0.015, y],
				],
				0.017,
				0.02,
				0.022,
				1,
			);
	} else if (v.lamp === "round") {
		const on = find("wall", [K - 1, 3], [K - 1, 3]);
		const [p, q, r, t] = [on(0, 0.5), on(1, 0.5), on(0.5, 0), on(0.5, 1)].map(
			({ at }) => at,
		) as [V, V, V, V];
		const far =
			Math.min(
				Math.hypot(p[0] - q[0], p[2] - q[2]),
				Math.hypot(r[1] - t[1], r[2] - t[2]),
			) * 0.47;
		const s = sight(on(0.46, 0.5).at, 8);
		const ring = ellipse(far, far, f.far ? 14 : 28);
		const o = open(s, [ring]);
		done(o, 0.055, "bowl");
		rimmed(v.clad === "bumpers" ? gloss : metal, o, ring, 0.016, 0.016, -0.004);
		throwAt(o, [0, 0], far * 0.62, 0.03);
		for (const k of [-1, 1])
			bar(
				lit,
				o.on,
				Array.from({ length: 9 }, (_, i): P => {
					const a = (k * Math.PI) / 2 + mix(-1.05, 1.05, i / 8);
					return [Math.cos(a) * far * 0.8, Math.sin(a) * far * 0.8];
				}),
				0.013,
				0.012,
				0.018,
				1,
			);
	} else if (v.lamp === "swept") {
		// Up from the bumper and back along the edge of the wing
		const corner = find(
			"wall",
			[K - 1, 3],
			[K - 1, 3],
		)(1, v.bumper === "ledge" ? 0.62 : 0.45).at;
		const s = sight(corner, 44, 14);
		const room = corner[2] - f.front.z - f.front.r * 0.55;
		// (A door over the wheel begins close behind it.)
		const k = Math.min(1, Math.max(0.55, room / 0.5)) * (f.over ? 0.76 : 1);
		const tall = Math.min(1, f.belt / 0.9);
		const ring: Ring = (
			[
				[-0.155, -0.14],
				[0.04, -0.135],
				[0.175, -0.015],
				[0.34, 0.168],
				[0.332, 0.202],
				[0.14, 0.137],
				[-0.12, 0.005],
			] as const
		).map(([x, y]) => [x * k, y * k * tall]);
		const o = open(s, [
			rounded(
				ring,
				[0.02, 0.05, 0.05, 0.008, 0.01, 0.1, 0.03].map((x) => x * k),
			),
		]);
		done(o, 0.05);
		const at = (x: number, y: number): P => [x * k, y * k * tall];
		throwAt(o, at(-0.068, -0.074), 0.036 * k, 0.026);
		throwAt(o, at(0.04, -0.03), 0.036 * k, 0.026);
		throwAt(o, at(0.142, 0.045), 0.03 * k, 0.026);
		// (Along its upper edge, and down at its front.)
		bar(
			lit,
			o.on,
			[
				at(0.304, 0.176),
				at(0.142, 0.119),
				at(-0.11, -0.01),
				at(-0.142, -0.115),
			],
			0.013,
			0.016,
			0.01,
			5,
		);
		bar(
			metal,
			o.on,
			[at(-0.115, -0.126), at(0.04, -0.12), at(0.165, -0.008)],
			0.008,
			0.012,
			0.014,
			4,
		);
	} else if (v.lamp === "low") {
		// Square ones in the bumper, each with two lamps
		const on = find("wall", [K - 2, 2], [K, 2]);
		const wide = 0.2;
		const s = sight(on(0.52, 0.55).at, 12);
		const [w, h] = [wide, Math.min(0.095, f.belt * 0.05)];
		const four: [P, P, P, P] = [
			[-w * 0.94, -h],
			[w * 0.9, -h],
			[w, h],
			[-w, h],
		];
		const o = open(s, [rounded(four, 0.025)]);
		done(o, 0.06, "bowl");
		const in4 = spread(four);
		throwAt(o, in4(0.22, 0.52), h * 0.66, 0.035);
		throwAt(o, in4(0.56, 0.52), h * 0.66, 0.035);
		bar(
			lit,
			o.on,
			from(in4, [
				[0.07, 0.12],
				[0.76, 0.12],
			]),
			0.014,
			0.012,
			0.012,
			4,
		);
		const amber = box();
		bar(
			amber,
			o.on,
			from(in4, [
				[0.88, 0.1],
				[0.88, 0.9],
			]),
			0.05,
			0.03,
			0.01,
			2,
		);
		put1("lamp amber", "amber", both(amber));
	} else {
		const on = find("wall", [K - 1, 3], [lampEnd - 1, 3]);
		const slim = v.lamp === "slit";
		const s = sight(on(0.42, 0.5).at, mix(34, 44, v.eye), v.lean * 12);
		const four = (
			[
				[0.02, slim ? 0.2 : 0.05],
				[0.97, slim ? 0.42 : 0.12],
				[0.98, 0.95],
				[0.02, slim ? 0.8 : 0.95],
			] as const
		).map(([a, b]) => seenAt(s, on(a, b).at)) as [P, P, P, P];
		const o = open(s, [rounded(four, mix(0.012, 0.04, v.round))]);
		done(o, slim ? 0.04 : 0.055);
		const at = spread(four);
		const tall = Math.abs(four[3][1] - four[0][1]);
		const wide = Math.abs(four[1][0] - four[0][0]);
		if (slim) {
			bar(
				lit,
				o.on,
				from(at, [
					[0.05, 0.8],
					[0.95, 0.84],
				]),
				0.012,
				0.012,
				0.01,
				8,
			);
			for (const u of [0.16, 0.36, 0.56])
				throwAt(o, at(u, 0.38), Math.min(tall * 0.26, wide * 0.08), 0.022);
		} else if (v.lamp === "dots") {
			const far = Math.min(tall * 0.2, wide * 0.09);
			for (const [i, u] of [0.13, 0.31, 0.49, 0.67].entries())
				throwAt(o, at(u, i % 2 ? 0.58 : 0.54), far, 0.026);
			bar(
				lit,
				o.on,
				from(at, [
					[0.06, 0.14],
					[0.9, 0.16],
					[0.93, 0.8],
				]),
				0.012,
				0.012,
				0.012,
				5,
			);
		} else {
			const far = Math.min(tall * 0.3, wide * 0.17);
			throwAt(o, at(0.24, 0.58), far, 0.03);
			throwAt(o, at(0.6, 0.6), far, 0.03);
			// (Its light by day runs along below, and up at the outer end.)
			bar(
				lit,
				o.on,
				from(at, [
					[0.05, 0.13],
					[0.93, 0.13],
					[0.94, 0.86],
				]),
				0.014,
				0.014,
				0.01,
				5,
			);
			bar(
				metal,
				o.on,
				from(at, [
					[0.05, 0.9],
					[0.88, 0.9],
				]),
				0.007,
				0.012,
				0.016,
				4,
			);
		}
	}
	put1("lamp metal", "alu", both(metal));
	put1("lamp ball", "gloss", both(gloss));
	put1("lamp light", "lit", both(lit));
}

/** How steeply the lids over lamps stand when they are up that are folded away. */
const RISE = 0.54;
/** Those lids: how long they are, where they lie on the bonnet of `rows` rows, and how far they turn about their rear edge. */
export function lidOf(find: Find, rows: number) {
	const on = find("bonnet", [2, 0], [3, Math.min(2, rows - 1)]);
	const deep = length(sub(on(0.5, 1).at, on(0.5, 0).at));
	const [front, rear] = [0.018 / deep, Math.min(0.94, 0.168 / deep)];
	const [toe, hinge] = [on(0.5, front).at, on(0.5, rear).at];
	const down = unit([0, toe[1] - hinge[1], toe[2] - hinge[2]]);
	return {
		on,
		front,
		rear,
		toe,
		down,
		long: length(sub(toe, hinge)),
		at: [0, hinge[1], hinge[2]] as V,
		most: RISE + Math.asin(-down[1]),
	};
}
/** Lamps that are under a lid by day: it is cut out of the bonnet, and has them on its underside. */
export function foldedAway(find: Find, rows: number, open: Open, put1: Add) {
	const { on, front, rear, toe, down, long, most } = lidOf(find, rows);
	const { at: mid, look } = on(0.5, (front + rear) / 2);
	const s = sight(mid, 0, (Math.asin(look[1]) * 180) / Math.PI);
	const ring = (
		[
			[0.12, front],
			[0.88, front],
			[0.88, rear],
			[0.12, rear],
		] as const
	).map(([a, b]) => seenAt(s, on(a, b).at));
	const o = open(s, [rounded(ring, 0.008)]);
	put1("lamp lid edge", "dark", both(o.edge(0.07)));
	put1("lamp well", "dark", both(o.ground(0.07)));
	put1("lamp lid", "paint", both(o.cover(0.0025, 0)), "lamps");
	const back = o.cover(0.004, 0.012);
	back.index.reverse();
	back.normal = back.normal.map((n) => -n);
	put1("lamp lid back", "paint", both(back), "lamps");

	// They look straight ahead when they are up, and hang from the front edge of the lid then, down to where that lay.
	const way: V = [0, -Math.sin(most), Math.cos(most)];
	const up: V = [0, Math.cos(most), Math.sin(most)];
	const over: V = [0, down[2], -down[1]];
	const high =
		Math.min(0.12, long * (Math.sin(RISE) + Math.sin(most - RISE))) / 2;
	const wide = Math.abs(on(0.865, 0.5).at[0] - on(0.135, 0.5).at[0]) * 0.47;
	const [behind, ahead] = [-0.02, 0.023];
	let middle = add(
		add(
			[mid[0], toe[1], toe[2]],
			down,
			-(ahead * Math.cos(RISE) + high * Math.sin(RISE) + 0.006),
		),
		over,
		-(high * Math.cos(RISE) - behind * Math.sin(RISE) + 0.007),
	);
	// (Under the skin all over, where that is round)
	let short = 0;
	for (const x of [-wide, 0, wide])
		for (const y of [behind, ahead])
			for (const z of [-high, high]) {
				const at = add(
					add([middle[0] + x, middle[1], middle[2]], way, y),
					up,
					z,
				);
				const skin = o.on(...seenAt(s, at)).at;
				short = Math.max(short, 0.006 - dot(sub(skin, at), s.way));
			}
	middle = add(middle, s.way, -short);
	for (const [name, stuff, share, tall, from1, to] of [
		["lamp box", "paint", 1, 1, behind, 0.014],
		["lamp frame", "trim", 0.94, 0.89, 0.01, 0.018],
		["lamp light", "lit", 0.86, 0.72, 0.014, ahead],
	] as const) {
		const [piece, own] = [box(), box()];
		const w = wide * share;
		block(piece, [-w, from1, -high * tall], [w, to, high * tall], 0.003);
		set(own, piece, middle, way, [0, 1, 0]);
		put1(name, stuff, both(own), "lamps");
	}
}
