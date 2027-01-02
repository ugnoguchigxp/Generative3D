/** A house of mud and straw about a court: blank to the lane but for its door, with domes and a wind tower on its roof. */
import {
	box,
	deck,
	dome,
	edging,
	facing,
	lining,
	of,
	parapet,
	pick,
	pierced,
	put,
	recess,
	shade,
	stained,
	type At,
	type Hole,
	type Rgb,
	type Yard,
} from "./build";
import { windTower } from "./crowns";
import { apart, far, holds, inset, sidesOf } from "./ground";
import { footing, laneWall, stretchOf, type Lane } from "./lanes";
import type { Medina, Plot } from "./plan";
import { randomOf } from "../random";
import { clear, roomBehind, shops } from "./shops";
import { colours, measures } from "./styles";

export const paleBrick: Rgb = [0.765, 0.675, 0.565];
export const turquoise: Rgb = [0.4, 0.57, 0.57];
const cobalt: Rgb = [0.3, 0.385, 0.48];

/** A rectangle well within a plot, along its longest side; as large as there is room for, up to `share` of it. */
export function courtOf(
	{ line, middle }: Pick<Plot, "line" | "middle">,
	share: number,
	margin: number,
) {
	const [a, b] = sidesOf(line).reduce((best, own) =>
		far(...own) > far(...best) ? own : best,
	);
	const long = far(a, b);
	const u: At = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
	const v: At = [-u[1], u[0]];
	const span = (w: At) => {
		const all = line.map((p) => p[0] * w[0] + p[1] * w[1]);
		return Math.max(...all) - Math.min(...all);
	};
	const [lu, lv] = [span(u), span(v)];
	const at = (x: number, z: number): At => [
		middle[0] + u[0] * x + v[0] * z,
		middle[1] + u[1] * x + v[1] * z,
	];
	for (let s = share; s > 0.12; s -= 0.02) {
		const [w, d] = [(lu * s) / 2, (lv * s) / 2];
		const own = [at(-w, d), at(w, d), at(w, -d), at(-w, -d)];
		if (own.every((p) => holds(line, p, margin)))
			return { line: own, wide: w * 2, deep: d * 2, at };
	}
	return undefined;
}
/** The mean of a neighbour's height, or nothing where there is a lane. */
export const beyond = (t: Medina, plot: Plot, i: number) => {
	const { next } = plot.sides[i]!;
	return next < 0
		? 0
		: t.plots[next]!.use === "house"
			? t.plots[next]!.high
			: 2.2;
};

export function yazdHouse(it: Yard, t: Medina, plot: Plot, detached = false) {
	const { shape } = it;
	const chance = randomOf(plot.key, 20);
	const { parapet: rail } = measures.yazd;
	const mud = pick(colours.mud, chance());
	const wall = of("earth", mud, chance() * 255);
	const brick = of("brick", shade(paleBrick, 0.92 + chance() * 0.12));
	const wood = pick(colours.wood, chance());
	const { high, line, door } = plot;
	const roof = high - rail;
	const dado = chance() < 0.45 ? 0.75 + chance() * 0.7 : 0;
	/** What all the walls on the lanes have alike. */
	const lane: Omit<Lane, "long" | "room" | "taken"> = {
		roof,
		dado,
		wall,
		under: of("brick", shade(paleBrick, 0.84), 9),
		stone: brick,
		wood,
		head: "pointed",
		chance,
	};
	const rooms: (readonly At[])[] = [];
	const gate = plot.sides[door.side]!;
	const niche = nicheOf(plot, far(gate.a, gate.b));
	rooms.push(
		roomBehind(facing(gate.a, gate.b), [niche.x - 1.05, niche.x + 1.05], NICHE),
	);
	for (const [i, side] of plot.sides.entries()) {
		const f = facing(side.a, side.b);
		const long = far(side.a, side.b);
		if (side.next >= 0) {
			const low = detached ? 0 : beyond(t, plot, i);
			if (low < high)
				pierced(shape, f, [0, long], [Math.max(0, low - 0.1), high], [], wall);
			continue;
		}
		const market =
			side.market && plot.near && i !== door.side
				? shops(it, side, line, rooms, {
						wall,
						wood,
						head: "pointed",
						chance,
						high: 3,
					})
				: undefined;
		if (market) {
			const { holes, inside } = market;
			// Over the shops, where the wall is high enough, small rooms look out.
			const upper =
				high - 0.6 > 6
					? holes.flatMap(({ x }) =>
							[-0.55, 0.55].map((off): Hole => ({
								x: x + off,
								y: 4.35,
								wide: 0.72,
								high: 1.5,
								head: "pointed",
							})),
						)
					: [];
			pierced(shape, f, [0, long], [0, 3.9], holes, wall);
			pierced(shape, f, [0, long], [3.9, high], upper, wall);
			for (const hole of holes) edging(shape, f, hole, 0.13, 0.035, brick);
			for (const hole of upper) {
				recess(
					shape,
					f,
					hole,
					0.2,
					wall,
					chance() < 0.4
						? of("dark", [0.1, 0.09, 0.08])
						: of("slats", shade(wood, 1.15), 5),
				);
				edging(shape, f, hole, 0.07, 0.025, brick, 0.07);
			}
			inside();
			continue;
		}
		if (i !== door.side || !plot.near) {
			const holes: Hole[] = [];
			// High up and small: light for a store room, and nobody looks in.
			if (long > 4 && chance() < 0.5)
				holes.push({
					x: long * (0.25 + 0.5 * chance()),
					y: roof - 1.35,
					wide: 0.55,
					high: 0.75,
					head: "round",
				});
			if (!plot.near) {
				pierced(shape, f, [0, long], [0, high], [], wall);
				continue;
			}
			const own = laneWall({
				...lane,
				long,
				room: side.room,
				taken: holes.map((hole) => stretchOf(hole)),
				arches: true,
			});
			pierced(shape, f, [0, long], [0, high], [...holes, ...own.holes], wall);
			for (const hole of holes) {
				recess(shape, f, hole, 0.22, wall, of("dark", [0.1, 0.09, 0.08]));
				for (let x = -0.18; x <= 0.2; x += 0.12)
					box(
						shape,
						f,
						of("timber", wood),
						[hole.x + x - 0.018, hole.y, -0.1],
						[hole.x + x + 0.018, hole.y + 0.72, -0.07],
						"bd",
					);
			}
			own.dress(it, f);
			if (dado) footing(shape, f, long, dado, brick, gapsOf(own.holes));
			continue;
		}
		const own = laneWall({
			...lane,
			long,
			room: side.room,
			taken: [[door.along - 1.75, door.along + 1.75, 0]],
		});
		portal(it, niche, f, long, {
			wall,
			brick,
			wood,
			mud,
			high,
			chance,
			more: own.holes,
		});
		own.dress(it, f);
		if (dado)
			footing(shape, f, long, dado, brick, [
				[door.along - 1.55, door.along + 1.55, 0],
				...gapsOf(own.holes),
			]);
	}
	const top = of("plaster", shade(paleBrick, 1 + chance() * 0.08), 7);
	parapet(shape, line, roof, high, 0.28, wall, top, 0.05, 0.07);
	const inner = inset(line, 0.28);
	const earth = of("earth", shade(mud, 1.06), 40);
	const court = plot.area > 105 ? courtOf(plot, 0.5, 2.7) : undefined;
	deck(shape, inner, court ? [court.line] : [], roof, earth);
	const taken: { at: At; r: number }[] = [];
	if (court) {
		inside(it, court, roof, {
			mud,
			brick: paleBrick,
			wood,
			chance,
			near: plot.near,
			green: chance() < t.values.green,
			rooms,
		});
		// Behind the middle of a long side stands the tower: it brings the wind down into the summer room.
		if (chance() < t.values.crowns) {
			const z = court.deep / 2;
			const side = holds(line, court.at(0, -z - 1.9), 1.1) ? -1 : 1;
			const [w, d] = [1.15 + chance() * 0.75, 0.75 + chance() * 0.35];
			const c = side * (z + d + 0.28);
			if (holds(line, court.at(0, c), d * 0.6)) {
				const own = [
					court.at(-w, c + d),
					court.at(w, c + d),
					court.at(w, c - d),
					court.at(-w, c - d),
				];
				const grand = chance() < 0.35;
				windTower(it, own, {
					foot: roof,
					high: grand ? 5 + chance() * 1.8 : 3 + chance() * 1.2,
					vents: grand ? 2.9 + chance() * 0.7 : 1.6 + chance() * 0.5,
					clay: shade(mud, 1.02),
					brick: paleBrick,
					chance,
					plain: !plot.near,
				});
				taken.push({ at: court.at(0, c), r: Math.hypot(w, d) });
			}
		}
	}
	// A room up here for the cool of the evening, open on one side.
	if (plot.area > 85 && chance() < 0.6)
		for (let k = 0; k < 8; k++) {
			const [a, b] = sidesOf(inner)[Math.floor(chance() * inner.length)]!;
			const long = far(a, b);
			if (long < 5.6) continue;
			const u: At = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
			const [w, d] = [2 + chance() * 0.9, 1.5 + chance() * 0.4];
			const s = w + 0.15 + (long - 2 * w - 0.3) * chance();
			const at = (x: number, z: number): At => [
				a[0] + u[0] * (s + x) + u[1] * z,
				a[1] + u[1] * (s + x) - u[0] * z,
			];
			const own = [at(-w, 0.02), at(w, 0.02), at(w, 2 * d), at(-w, 2 * d)];
			const c = at(0, d);
			const r = Math.hypot(w, d);
			if (
				!own.every((p) => holds(line, p, 0.2)) ||
				taken.some((o) => far(o.at, c) < o.r + r)
			)
				continue;
			if (
				court &&
				(holds(court.line, c, -0.01) || apart(court.line, c) < r * 0.95)
			)
				continue;
			taken.push({ at: c, r });
			for (const [i, [p, q]] of sidesOf(own).entries()) {
				const f = facing(p, q);
				const wide = far(p, q);
				const holes =
					i === 2 && plot.near
						? [0.27, 0.73].map((x): Hole => ({
								x: wide * x,
								y: roof,
								wide: 1.1,
								high: 2,
								head: "pointed",
							}))
						: [];
				pierced(shape, f, [0, wide], [roof, roof + 2.9], holes, wall);
				for (const hole of holes)
					recess(
						shape,
						f,
						hole,
						0.35,
						wall,
						of("planks", shade(wood, 1.1), 20),
					);
			}
			parapet(shape, own, roof + 2.6, roof + 2.9, 0.2, wall, top, 0.05, 0.06);
			deck(shape, inset(own, 0.2), [], roof + 2.6, earth);
			break;
		}
	// Rooms under low domes.
	const wanted = Math.min(5, Math.floor(plot.area / 45));
	for (let k = 0; k < wanted * 6 && taken.length < wanted + 1; k++) {
		const [a, b] = sidesOf(inner)[Math.floor(chance() * inner.length)]!;
		const s = chance();
		const m: At = [
			plot.middle[0] + (chance() - 0.5) * 4,
			plot.middle[1] + (chance() - 0.5) * 4,
		];
		const e: At = [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s];
		const u = 0.2 + chance() * 0.5;
		const at: At = [e[0] + (m[0] - e[0]) * u, e[1] + (m[1] - e[1]) * u];
		const r = 0.95 + chance() * 0.95;
		if (
			!holds(inner, at, r + 0.15) ||
			taken.some((o) => far(o.at, at) < o.r + r + 0.2)
		)
			continue;
		if (
			court &&
			(holds(court.line, at, -0.01) || apart(court.line, at) < r + 0.25)
		)
			continue;
		dome(
			shape,
			at,
			roof - 0.05,
			r,
			r * (0.42 + chance() * 0.2),
			of("earth", shade(mud, 1 + chance() * 0.08), chance() * 255),
			{ sides: plot.near ? 18 : 9, rows: plot.near ? 7 : 3 },
		);
		taken.push({ at, r });
	}
}

/** Those of the holes that go down to the ground. */
const gapsOf = (holes: readonly Hole[]) =>
	holes.filter((it) => it.y < 0.5).map((it) => stretchOf(it));
/** How deep the niche before the door is. */
const NICHE = 0.62;
const nicheOf = ({ door, high }: Plot, long: number): Hole => {
	const narrow = long < 3;
	return {
		x: narrow ? long / 2 : Math.min(long - 1.25, Math.max(1.25, door.along)),
		y: 0,
		wide: narrow ? 1.3 : 1.9,
		high: Math.min(3.7, high - 1),
		head: "pointed",
	};
};
/** The one place where a house shows itself to the lane: a deep pointed niche of brick with seats, and a door of two leaves. */
function portal(
	it: Yard,
	niche: Hole,
	f: ReturnType<typeof facing>,
	long: number,
	{
		wall,
		brick,
		wood,
		mud,
		high,
		chance,
		more,
	}: {
		more: readonly Hole[];
		wall: ReturnType<typeof of>;
		brick: ReturnType<typeof of>;
		wood: Rgb;
		mud: Rgb;
		high: number;
		chance: () => number;
	},
) {
	const { shape } = it;
	pierced(shape, f, [0, long], [0, high], [niche, ...more], wall);
	recess(shape, f, niche, NICHE, wall);
	edging(shape, f, niche, 0.16, 0.05, brick);
	const own: Hole = {
		x: niche.x,
		y: 0.12,
		wide: 1.24,
		high: 2.12,
		head: "flat",
	};
	const back =
		chance() < 0.4
			? of("tile", shade(turquoise, 0.95), 3)
			: of("plaster", shade(mud, 1.14));
	pierced(
		shape,
		f,
		[niche.x - 1.05, niche.x + 1.05],
		[0, 2.35],
		[],
		wall,
		-NICHE,
	);
	pierced(
		shape,
		f,
		[niche.x - 1.05, niche.x + 1.05],
		[2.35, niche.high + 0.05],
		[],
		back,
		-NICHE,
	);
	box(
		shape,
		f,
		of("timber", shade(wood, 0.9)),
		[niche.x - 0.85, 2.27, -NICHE],
		[niche.x + 0.85, 2.43, -0.5],
		"b",
	);
	put(it, "gate", f, [own.x, own.y, -NICHE], { tint: stained(wood) });
	box(
		shape,
		f,
		of("ashlar", [0.66, 0.58, 0.47]),
		[niche.x - niche.wide / 2, 0, -NICHE],
		[niche.x + niche.wide / 2, 0.125, 0.12],
		"bd",
	);
	if (long >= 3)
		for (const s of [-1, 1]) {
			const a = niche.x + s * (niche.wide / 2 + 0.34);
			if (a - 0.28 < 0.05 || a + 0.28 > long - 0.05) continue;
			box(shape, f, brick, [a - 0.28, 0, 0], [a + 0.28, 0.44, 0.42], "bd");
			if (chance() < 0.3)
				put(it, "herb", f, [a + s * 0.08, 0.44, 0.18], {
					scale: 0.75,
					turn: chance() * 6,
				});
		}
	if (chance() < 0.5) put(it, "lantern", f, [niche.x, niche.high - 0.12, 0.14]);
}

/** The walls of a court, with a deep open room on one side, a pool and beds of earth. */
function inside(
	it: Yard,
	court: NonNullable<ReturnType<typeof courtOf>>,
	roof: number,
	{
		mud,
		brick,
		wood,
		chance,
		near,
		green,
		rooms,
	}: {
		mud: Rgb;
		brick: Rgb;
		wood: Rgb;
		chance: () => number;
		near: boolean;
		green: boolean;
		/** The ground that the shops on the street have taken. */
		rooms: readonly (readonly At[])[];
	},
) {
	const { shape } = it;
	const { line, wide, deep, at } = court;
	const wall = of("plaster", shade(mud, 1.12), 4);
	const pale = of("plaster", [0.87, 0.82, 0.72]);
	if (!near) {
		lining(shape, line, 0, roof, wall, [0.4, 0.4, 1, 1]);
		deck(shape, line, [], 0.02, of("brick", shade(brick, 0.9)));
		return;
	}
	for (const [i, [a, b]] of sidesOf(line).entries()) {
		const f = facing(b, a);
		const long = far(a, b);
		const holes: Hole[] = [];
		if (i === 0 && long > 4.4) {
			// The summer room: open to the court from the ground nearly to the roof.
			holes.push({
				x: long / 2,
				y: 0,
				wide: Math.min(3.6, long * 0.42),
				high: roof - 0.45,
				head: "pointed",
			});
			const w = (long - holes[0]!.wide) / 2;
			if (w > 1.5)
				for (const x of [w / 2, long - w / 2])
					holes.push({
						x,
						y: 0,
						wide: Math.min(1.1, w - 0.6),
						high: 2.4,
						head: "pointed",
					});
		} else {
			const many = Math.max(1, Math.round(long / 1.75));
			for (let k = 0; k < many; k++)
				holes.push({
					x: ((k + 0.5) * long) / many,
					y: 0,
					wide: Math.min(1.12, long / many - 0.45),
					high: Math.min(2.65, roof - 0.7),
					head: "pointed",
				});
		}
		pierced(shape, f, [0, long], [0, roof], holes, wall);
		for (const [k, hole] of holes.entries()) {
			const great = i === 0 && k === 0 && holes.length > 1 && hole.wide > 1.5;
			// It gives way to a shop that lies behind it.
			const w = hole.wide / 2;
			const depth = great
				? ([2, 1.5, 1, 0.6].find((deep) => {
						const own = roomBehind(f, [hole.x - w, hole.x + w], deep);
						return rooms.every((other) => clear(own, other));
					}) ?? 0.28)
				: 0.28;
			recess(
				shape,
				f,
				hole,
				depth,
				great ? pale : wall,
				great ? pale : of("planks", shade(wood, 1.05), k * 40),
			);
			edging(shape, f, hole, 0.07, 0.025, pale, 0);
			if (!great)
				box(
					shape,
					f,
					of("timber", shade(wood, 0.8)),
					[hole.x - hole.wide / 2, 1.85, -0.28],
					[hole.x + hole.wide / 2, 1.95, -0.22],
					"b",
				);
		}
		box(
			shape,
			f,
			of("brick", brick),
			[0, roof - 0.16, 0],
			[long, roof + 0.1, 0.06],
			"blr",
		);
	}
	const pool = [wide * 0.16, Math.min(deep * 0.24, 1.9)] as const;
	const rect = (x: number, z: number, w: number, d: number) => [
		at(x - w, z + d),
		at(x + w, z + d),
		at(x + w, z - d),
		at(x - w, z - d),
	];
	deck(
		shape,
		line,
		[rect(0, 0, pool[0], pool[1])],
		0.02,
		of("brick", shade(brick, 0.96), 3),
	);
	const rim = of("tile", turquoise, 3);
	const basin = rect(0, 0, pool[0], pool[1]);
	const outer = inset(basin, -0.2);
	for (const [a, b] of sidesOf(outer))
		pierced(
			shape,
			facing(a, b),
			[0, far(a, b)],
			[0, 0.26],
			[],
			of("ashlar", [0.72, 0.64, 0.52]),
		);
	deck(shape, outer, [basin], 0.26, rim);
	lining(shape, basin, 0, 0.26, of("tile", cobalt));
	deck(shape, basin, [], 0.17, of("water", [0.3, 0.45, 0.45]));
	if (green)
		for (const s of [-1, 1]) {
			const [x, w] = [s * wide * 0.33, wide * 0.09];
			const bed = rect(x, 0, w, pool[1]);
			for (const [a, b] of sidesOf(bed))
				pierced(
					shape,
					facing(a, b),
					[0, far(a, b)],
					[0, 0.16],
					[],
					of("brick", shade(brick, 0.85)),
				);
			deck(shape, bed, [], 0.16, of("earth", [0.4, 0.31, 0.23]));
			const [px, pz] = at(x, (chance() - 0.5) * pool[1]);
			it.trees.push({
				x: px,
				y: 0.14,
				z: pz,
				high: Math.min(roof + 0.8, 3.4 + chance() * 1.8),
				turn: chance() * 6.28,
			});
		}
}
