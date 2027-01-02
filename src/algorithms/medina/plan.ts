/** The ground of the town: a market street, a mosque, a square, lanes that grow narrower, blind alleys, and who lives where. */
import { seeded } from "../limits";
import { hash, randomOf } from "../random";
import {
	apart,
	areaOf,
	bending,
	between,
	far,
	frontage,
	from,
	middleOf,
	oblong,
	outward,
	parted,
	reach,
	sidesOf,
	turned,
	within,
	type At,
	type Region,
} from "./ground";
import {
	measures,
	settled,
	type MedinaOptions,
	type StyleName,
} from "./styles";

/** One side of a plot: what lies beyond it is a neighbour's number, or nobody's and `room` metres to the next wall. */
export type Side = {
	a: At;
	b: At;
	next: number;
	room: number;
	market: boolean;
	/** When the neighbouring market frontages share a trade. */
	trade?: "spice" | "copper" | "cloth" | "clay";
};
export type Plot = {
	id: number;
	/** What its chances are drawn from: it stays as it is while other things change. */
	key: number;
	use: "house" | "garden" | "mosque";
	line: At[];
	sides: Side[];
	middle: At;
	area: number;
	/** Whether it stands in the part that is built in full. */
	near: boolean;
	storeys: number;
	/** Metres to the top of its parapet. */
	high: number;
	/** The side its door is on, and how far along it. */
	door: { side: number; along: number };
};
/** What lies across a lane: from one wall to the other. */
export type Span = {
	a: At;
	b: At;
	way: At;
	low: number;
	key: number;
	market: boolean;
};
/** What stands about in the square, and so far round it nobody walks. */
export type Stand = {
	kind: "stall" | "palm" | "tree" | "well" | "cistern";
	x: number;
	z: number;
	turn: number;
	r: number;
};

type Raw = Region & { key: number; use: Plot["use"] };

/** Shares out what lies between lanes: every plot keeps a side to go in by. */
function shared(
	block: Region,
	key: number,
	{ lot, least }: { lot: number; least: number },
	out: Raw[],
) {
	const chance = randomOf(key, 1);
	const area = areaOf(block.line);
	if (area > lot * 1.55) {
		const { way, long, wide, middle } = reach(block);
		const over: At = [-way[1], way[0]];
		const deep = wide > least * 2.3 && wide > long * 0.55;
		for (const [ahead, much] of deep
			? ([
					[over, wide],
					[way, long],
				] as const)
			: ([
					[way, long],
					[over, wide],
				] as const)) {
			if (much < least * 1.7) continue;
			for (const t of [0.5 + (chance() - 0.5) * 0.24, 0.5, 0.38, 0.62]) {
				const at: At = [
					middle[0] + ahead[0] * much * (t - 0.5),
					middle[1] + ahead[1] * much * (t - 0.5),
				];
				const two = parted(
					block,
					at,
					turned(ahead, (chance() - 0.5) * 0.12),
					0,
				);
				if (
					!two.every((it) => frontage(it) > 3.4 && areaOf(it.line) > lot * 0.5)
				)
					continue;
				two.forEach((it, i) =>
					shared(it, hash(key, i + 2), { lot, least }, out),
				);
				return;
			}
		}
	}
	out.push({ ...block, key, use: "house" });
}
/** An alley that goes in from the longest open side and ends before the houses at the back. */
function blind(
	block: Region,
	lane: number,
	chance: () => number,
): Region[] | undefined {
	const sides = sidesOf(block.line);
	const t = 0.4 + chance() * 0.2;
	const best = sides
		.flatMap(([a, b], i) => {
			const n = outward(a, b);
			const mouth = between(a, b, t);
			const deep = Math.max(
				...block.line.map(
					(p) => (mouth[0] - p[0]) * n[0] + (mouth[1] - p[1]) * n[1],
				),
			);
			return block.open[i] && far(a, b) > lane + 12 && deep > 17
				? [{ side: [a, b] as const, n, mouth, deep, long: far(a, b) }]
				: [];
		})
		.toSorted((a, b) => b.deep - a.deep)[0];
	if (!best) return;
	const { n, mouth, deep } = best;
	const [a, b] = best.side;
	const long = deep * (0.5 + chance() * 0.12);
	const end: At = [mouth[0] - n[0] * long, mouth[1] - n[1] * long];
	const [front, back] = parted(block, end, [-n[0], -n[1]], 0);
	const along = turned(
		[(b[0] - a[0]) / best.long, (b[1] - a[1]) / best.long],
		(chance() - 0.5) * 0.24,
	);
	const [left, right] = parted(front, mouth, along, lane);
	// (Where it ends, whoever lives at the back has a door.)
	const line: At[] = [];
	const open: boolean[] = [];
	for (const [i, [p, q]] of sidesOf(back.line).entries()) {
		line.push(p);
		open.push(back.open[i]!);
		const o = outward(p, q);
		if (back.open[i] || o[0] * n[0] + o[1] * n[1] < 0.98) continue;
		const cuts = [left!, right!]
			.flatMap((it) => it.line)
			.filter(
				(v) => Math.abs((v[0] - p[0]) * o[0] + (v[1] - p[1]) * o[1]) < 0.01,
			)
			.map((v) => far(p, v) / far(p, q))
			.toSorted((s, t) => s - t);
		const [s, t] = [cuts[1], cuts[2]];
		if (cuts.length !== 4 || s === undefined || t === undefined) return;
		line.push(between(p, q, s), between(p, q, t));
		open.push(true, false);
	}
	return [left!, right!, { line, open }];
}
function grown(
	region: Region,
	key: number,
	{ block, lane }: { block: number; lane: number },
	done: (block: Region, key: number) => void,
) {
	const area = areaOf(region.line);
	const chance = randomOf(key, 0);
	if (area < block * (0.8 + chance() * 0.5) || frontage(region) < 8) {
		done(region, key);
		return;
	}
	const { way, long, middle } = reach(region);
	const t = 0.33 + chance() * 0.34 - 0.5;
	const at: At = [middle[0] + way[0] * long * t, middle[1] + way[1] * long * t];
	const gap = lane * (area > 5000 ? 1.35 : area > 2200 ? 1.1 : 1);
	parted(region, at, turned(way, (chance() - 0.5) * 0.62), gap).forEach(
		(it, i) => grown(it, hash(key, i + 1), { block, lane }, done),
	);
}

export const mosqueSize = {
	yazd: [30, 34],
	jeddah: [24, 24],
	sanaa: [30, 28],
} as const;
export const squareSize = [26, 24] as const;
const BEYOND = 84;

export function medina(options: MedinaOptions = {}, seed = 7) {
	seeded(seed);
	const values = settled(options);
	const { style, street, lane } = values;
	const own = measures[style];
	const [w, d] = [values.wide / 2 + BEYOND, values.deep / 2 + BEYOND];
	const s = street / 2;
	const [mw, md] = mosqueSize[style];
	const [qw, qd] = squareSize;
	const raws: Raw[] = [];
	const settle = (block: Region, key: number) => {
		const chance = randomOf(key, 3);
		const area = areaOf(block.line);
		const [cx, cz] = middleOf(block.line);
		const near =
			Math.abs(cx) < values.wide / 2 && Math.abs(cz) < values.deep / 2;
		if (
			near &&
			area > own.lot * 1.2 &&
			area < own.block &&
			chance() < values.green * 0.22
		) {
			raws.push({ ...block, key, use: "garden" });
			return;
		}
		const pieces = (area > own.lot * 3.2 &&
			chance() < own.blind &&
			blind(block, lane * 0.86, chance)) || [block];
		pieces.forEach((it, i) => shared(it, hash(key, 11 + i), own, raws));
	};
	const quarter = (region: Region, k: number) =>
		grown(region, hash(seed, k), { block: own.block, lane }, settle);
	const north = lane * 1.25;
	raws.push({
		...oblong(-mw / 2, -s - md, mw / 2, -s),
		key: hash(seed, 5),
		use: "mosque",
	});
	quarter(oblong(-w, -d, -mw / 2 - north, -s), 11);
	quarter(oblong(mw / 2 + north, -d, w, -s), 12);
	quarter(oblong(-mw / 2, -d, mw / 2, -s - md - north), 13);
	quarter(oblong(-w, s, -qw / 2, d), 14);
	quarter(oblong(qw / 2, s, w, d), 15);
	quarter(oblong(-qw / 2 + lane, s + qd, qw / 2 - lane, d), 16);

	// Where a neighbour's corner stands on a wall, the wall may bend: both have a corner there.
	const boxes = raws.map(({ line }) => {
		const [xs, zs] = [line.map((p) => p[0]), line.map((p) => p[1])];
		return [
			Math.min(...xs),
			Math.min(...zs),
			Math.max(...xs),
			Math.max(...zs),
		] as const;
	});
	/** Which plots reach into each square of the ground: one asks only those. */
	const squares = new Map<string, number[]>();
	const each = 12;
	const into = ([x0, z0, x1, z1]: (typeof boxes)[number]) => {
		const out: string[] = [];
		for (let i = Math.floor(x0 / each); i <= Math.floor(x1 / each); i++)
			for (let k = Math.floor(z0 / each); k <= Math.floor(z1 / each); k++)
				out.push(`${i} ${k}`);
		return out;
	};
	for (const [i, [x0, z0, x1, z1]] of boxes.entries())
		for (const name of into([x0 - 0.1, z0 - 0.1, x1 + 0.1, z1 + 0.1]))
			squares.set(name, [...(squares.get(name) ?? []), i]);
	// The mosque and the square stand square, with all their corners.
	const bend = bending(
		seed,
		values.crooked,
		[0, (qd - md) / 2],
		Math.hypot(Math.max(mw, qw) / 2, (md + qd) / 2 + s) + 1,
	);
	/** Where a long wall is broken, so that it follows the bend of the lane: the same from either end, for whoever shares it. */
	const bent = (a: At, b: At): At[] => {
		const [p, q] = [bend(a), bend(b)];
		const off = [0.25, 0.5, 0.75].map((t) =>
			far(bend(between(a, b, t)), between(p, q, t)),
		);
		if (far(a, b) < 5 || Math.max(...off) < 0.12) return [];
		const mid = between(a, b, 0.5);
		return [...bent(a, mid), mid, ...bent(mid, b)];
	};
	const lines = raws.map(({ line }, i) => {
		const corners = [
			...new Set(into(boxes[i]!).flatMap((name) => squares.get(name)!)),
		].flatMap((k) => (k === i ? [] : raws[k]!.line));
		return sidesOf(line).flatMap(([a, b]) => {
			const long = far(a, b);
			const way = from(a, b);
			const on = corners
				.map((p) => ({
					p,
					t: ((p[0] - a[0]) * way[0] + (p[1] - a[1]) * way[1]) / long ** 2,
				}))
				.filter(
					({ p, t }) =>
						t * long > 0.05 &&
						(1 - t) * long > 0.05 &&
						far(p, between(a, b, t)) < 0.01,
				)
				.toSorted((p, q) => p.t - q.t);
			const cuts = [a];
			for (const { p } of on) if (far(cuts.at(-1)!, p) > 0.05) cuts.push(p);
			return cuts.flatMap((p, k) => [p, ...bent(p, cuts[k + 1] ?? b)]);
		});
	});

	const owner = (p: At) =>
		squares
			.get(`${Math.floor(p[0] / each)} ${Math.floor(p[1] / each)}`)
			?.find((i) => within(raws[i]!.line, p)) ?? -1;
	const plots = raws.map(({ key, use }, id): Plot => {
		const flat = lines[id]!;
		const line = flat.map(bend);
		const middle = middleOf(line);
		const near =
			Math.abs(middle[0]) < values.wide / 2 &&
			Math.abs(middle[1]) < values.deep / 2;
		const chance = randomOf(key, 4);
		const storeys =
			values.low + Math.floor(chance() * (values.high - values.low + 1));
		const sides = sidesOf(flat).map(([p, q], i): Side => {
			const o = outward(p, q);
			const mid = between(p, q, 0.5);
			const off = (by: number): At => [mid[0] + o[0] * by, mid[1] + o[1] * by];
			const next = owner(off(0.07));
			let room = 0;
			if (next < 0) {
				room = 0.5;
				while (room < 9 && owner(off(room)) < 0) room += near ? 0.4 : 1.5;
			}
			// (What looks on the square is as good as on the market.)
			const market =
				next < 0 &&
				(Math.abs(mid[1]) < s + 0.2 ||
					(Math.abs(mid[0]) < qw / 2 + 0.2 &&
						mid[1] > 0 &&
						mid[1] < s + qd + 0.2 &&
						room > 5));
			return {
				a: line[i]!,
				b: line[(i + 1) % line.length]!,
				next,
				room,
				market,
			};
		});
		const wall =
			own.first +
			own.storey * (storeys - 1) +
			own.parapet +
			(chance() - 0.5) * 0.5;
		// The door: on a lane rather than on the market, and where there is most room for it.
		const worth = ({ a, b, next, market }: Side) =>
			next >= 0
				? -1
				: Math.min(far(a, b), 9) * (market ? 0.6 : 1) * (0.8 + 0.4 * chance());
		const side = sides.reduce(
			(best, it, i) => (worth(it) > worth(sides[best]!) ? i : best),
			0,
		);
		const long = far(sides[side]!.a, sides[side]!.b);
		return {
			id,
			key,
			use,
			line,
			sides,
			middle,
			area: areaOf(line),
			near: near || use === "mosque",
			storeys,
			high: use === "garden" ? 2.3 : use === "mosque" ? 5 : wall,
			door: { side, along: long * (long > 6 ? 0.3 + 0.4 * chance() : 0.5) },
		};
	});
	return {
		seed,
		values,
		plots,
		spans: spansOf(plots, values),
		square: { x: 0, z: s + qd / 2, wide: qw, deep: qd },
		stands: standsOf(style, s, qd, seed),
	};
}
/** The middle of the square is left free: from its far side one sees the whole of the mosque. */
function standsOf(
	style: StyleName,
	s: number,
	deep: number,
	seed: number,
): Stand[] {
	const chance = randomOf(seed, 32);
	const jog = () => (chance() - 0.5) * 0.9;
	const stall = (x: number, z: number, turn: number): Stand => ({
		kind: "stall",
		x: x + jog(),
		z: s + z + jog(),
		turn: turn + jog() * 0.15,
		r: 1.9,
	});
	const east = Math.PI / 2;
	const all = [
		stall(-9.6, 4, east),
		stall(-9.8, 8.4, east),
		stall(9.7, 5, -east),
		stall(9.5, 9.6, -east),
	];
	if (style === "yazd")
		return [
			...all,
			{ kind: "cistern", x: -5.6, z: s + deep - 6.4, turn: 0, r: 6.3 },
			{ kind: "tree", x: 9.6, z: s + 16, turn: 0, r: 0.9 },
		];
	const green = (x: number, z: number): Stand => ({
		kind: style === "jeddah" ? "palm" : "tree",
		x: x + jog(),
		z: s + z + jog(),
		turn: 0,
		r: 0.7,
	});
	return [
		...all,
		{ kind: "well", x: -6, z: s + 16.5, turn: 0, r: 2.1 },
		green(-10.4, 13),
		green(-10, 20),
		green(10.4, 14),
		green(8.6, 20.4),
		green(4.6, 21.4),
	];
}
export type Medina = ReturnType<typeof medina>;

/** The first wall that one meets from `at` on the way `n`, whoever's it is but one's own. */
function across(plots: readonly Plot[], own: Plot, at: At, n: At) {
	let best: { far: number; high: number; use: Plot["use"] } | undefined;
	for (const { id, middle, line, high, use } of plots) {
		if (id === own.id || far(middle, at) > 60) continue;
		for (const [p, q] of sidesOf(line)) {
			const w = from(p, q);
			const det = n[0] * w[1] - n[1] * w[0];
			if (Math.abs(det) < 1e-6) continue;
			const t = ((p[0] - at[0]) * w[1] - (p[1] - at[1]) * w[0]) / det;
			const u = ((p[0] - at[0]) * n[1] - (p[1] - at[1]) * n[0]) / det;
			if (t > 0.5 && u >= 0 && u <= 1 && (!best || t < best.far))
				best = { far: t, high, use };
		}
	}
	return best;
}
/** How high the lower of two houses is at least, for what ./street.ts builds over the lane between them. */
const headroom: Record<StyleName, (wide: number) => number> = {
	yazd: (wide) => 2.8 + wide / 2,
	jeddah: () => 6.5,
	sanaa: (wide) => 4 + wide * 0.62,
};
/** Where a house may reach over the lane to the one across from it. */
function spansOf(
	plots: readonly Plot[],
	{ style, spans, shade }: { style: StyleName; spans: number; shade: number },
) {
	const out: Span[] = [];
	for (const plot of plots) {
		if (!plot.near || plot.use !== "house") continue;
		for (const [i, { a, b, next, room, market }] of plot.sides.entries()) {
			const long = far(a, b);
			if (next >= 0 || long < 3.4 || room > (market ? 9 : 5)) continue;
			const chance = randomOf(plot.key, 5, i);
			if (chance() > (market ? shade * 0.9 : spans * 0.42)) continue;
			const n = outward(a, b);
			const at = between(
				a,
				b,
				i === plot.door.side
					? plot.door.along < long / 2
						? 0.84
						: 0.16
					: 0.35 + 0.3 * chance(),
			);
			// What is built needs a house across, whose wall runs on to either side much as this one does.
			const best = across(plots, plot, at, n);
			const ends = [-1.4, 1.4].map((off) =>
				across(plots, plot, [at[0] - n[1] * off, at[1] + n[0] * off], n),
			);
			if (
				best?.use !== "house" ||
				best.far > (market ? 10 : 6) ||
				ends.some((it) => !it || Math.abs(it.far - best.far) > 1)
			)
				continue;
			const low = Math.min(plot.high, best.high);
			if (!market && low < headroom[style](best.far)) continue;
			const b2: At = [at[0] + n[0] * best.far, at[1] + n[1] * best.far];
			if (
				out.some(
					(it) => far(between(it.a, it.b, 0.5), between(at, b2, 0.5)) < 7,
				)
			)
				continue;
			out.push({
				a: at,
				b: b2,
				way: n,
				low,
				key: hash(plot.key, 9, i),
				market,
			});
		}
	}
	return out;
}

/** The height of what one walks on, or nothing where there is a wall, or no room for the shoulders beside it. */
export function medinaFloor(
	t: Medina,
	x: number,
	z: number,
): number | undefined {
	if (!Number.isFinite(x) || !Number.isFinite(z)) return;
	const p: At = [x, z];
	if (
		Math.abs(x) > t.values.wide / 2 + 6 ||
		Math.abs(z) > t.values.deep / 2 + 6
	)
		return;
	if (t.stands.some((it) => far([it.x, it.z], p) < it.r)) return;
	for (const { line, middle } of t.plots)
		if (far(middle, p) < 40 && (within(line, p) || apart(line, p) < 0.38))
			return;
	return 0;
}
/** Steps of a walk from the square to the place in the lanes that is furthest from it. */
export function stroll(t: Medina): At[] {
	const step = 0.4;
	const [nx, nz] = [
		Math.floor(t.values.wide / step),
		Math.floor(t.values.deep / step),
	];
	const at = (i: number): At => [
		((i % nx) + 0.5 - nx / 2) * step,
		(Math.floor(i / nx) + 0.5 - nz / 2) * step,
	];
	const free = new Uint8Array(nx * nz).fill(1);
	for (const { line } of t.plots) {
		const [xs, zs] = [line.map((p) => p[0]), line.map((p) => p[1])];
		const cell = (v: number, n: number) =>
			Math.max(0, Math.min(n - 1, Math.floor(v / step + n / 2)));
		for (
			let j = cell(Math.min(...zs) - 1, nz);
			j <= cell(Math.max(...zs) + 1, nz);
			j++
		)
			for (
				let i = cell(Math.min(...xs) - 1, nx);
				i <= cell(Math.max(...xs) + 1, nx);
				i++
			) {
				const p = at(j * nx + i);
				if (free[j * nx + i] && (within(line, p) || apart(line, p) < 0.67))
					free[j * nx + i] = 0;
			}
	}
	for (const { x, z, r } of t.stands)
		for (let i = 0; i < free.length; i++)
			if (free[i] && far(at(i), [x, z]) < r + 0.3) free[i] = 0;
	const start =
		Math.floor((t.square.z + 2) / step + nz / 2) * nx +
		Math.floor(3 / step + nx / 2);
	const before = new Int32Array(nx * nz).fill(-1);
	before[start] = start;
	const queue = [start];
	for (let k = 0; k < queue.length; k++) {
		const i = queue[k]!;
		const x = i % nx;
		for (const [dx, dz] of [
			[1, 0],
			[-1, 0],
			[0, 1],
			[0, -1],
		] as const) {
			const n = i + dx + dz * nx;
			if (
				x + dx < 0 ||
				x + dx >= nx ||
				n < 0 ||
				n >= nx * nz ||
				!free[n] ||
				before[n] !== -1
			)
				continue;
			before[n] = i;
			queue.push(n);
		}
	}
	const back: At[] = [];
	for (let i = queue.at(-1)!; i !== start; i = before[i]!) back.push(at(i));
	back.push(at(start));
	const all = back.toReversed();
	// Straight on as far as there is nothing in the way.
	const clear = (a: At, b: At) => {
		const many = Math.ceil(far(a, b) / 0.15);
		for (let k = 1; k < many; k++) {
			const [x, z] = between(a, b, k / many);
			if (
				!free[
					Math.floor(z / step + nz / 2) * nx + Math.floor(x / step + nx / 2)
				]
			)
				return false;
		}
		return true;
	};
	const route = [all[0]!];
	for (let i = 0; i < all.length - 1;) {
		let k = Math.min(all.length - 1, i + 105);
		while (k > i + 1 && !clear(all[i]!, all[k]!)) k--;
		route.push(all[(i = k)]!);
	}
	return route;
}
