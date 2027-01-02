/**
 * Where two shapes go through one another, and how far one has to be moved until they do not. Shapes are heaps of
 * triangles, nine numbers each, in metres: they need not be closed. No three.js.
 */
import type { V } from "../../../src/algorithms/vector";

export type Box = { min: V; max: V };
export type Heap = { corners: Float32Array; box: Box };

export function heapOf(corners: Float32Array): Heap {
	let [ax, ay, az] = [Infinity, Infinity, Infinity];
	let [bx, by, bz] = [-Infinity, -Infinity, -Infinity];
	for (let i = 0; i < corners.length; i += 3) {
		const x = corners[i]!;
		const y = corners[i + 1]!;
		const z = corners[i + 2]!;
		if (x < ax) ax = x;
		if (x > bx) bx = x;
		if (y < ay) ay = y;
		if (y > by) by = y;
		if (z < az) az = z;
		if (z > bz) bz = z;
	}
	return { corners, box: { min: [ax, ay, az], max: [bx, by, bz] } };
}
/** Whether two boxes come within so many metres of each other. */
export const near = (a: Box, b: Box, by = 0) =>
	[0, 1, 2].every(
		(k) => a.min[k]! - by <= b.max[k]! && b.min[k]! - by <= a.max[k]!,
	);

/** So many triangles that follow one another are mostly near each other: all of them at once are left out by the box round them. */
const LOT = 64 * 9;
const boxes = new WeakMap<Float32Array, Float32Array>();
/** The boxes round each lot of a heap's triangles: the least and then the most of x, y and z. */
function lotsOf(c: Float32Array): Float32Array {
	const known = boxes.get(c);
	if (known) return known;
	const lots = new Float32Array(Math.ceil(c.length / LOT) * 6);
	for (let lot = 0; lot * LOT < c.length; lot++)
		for (let k = 0; k < 3; k++) {
			let [least, most] = [Infinity, -Infinity];
			const end = Math.min(c.length, (lot + 1) * LOT);
			for (let i = lot * LOT + k; i < end; i += 3) {
				const at = c[i]!;
				if (at < least) least = at;
				if (at > most) most = at;
			}
			lots[lot * 6 + k] = least;
			lots[lot * 6 + 3 + k] = most;
		}
	boxes.set(c, lots);
	return lots;
}

/** Which triangles of a heap come within so many metres of a box. */
function reaching(
	c: Float32Array,
	{ min, max }: Box,
	by: number,
	/** Whether anything is there that a whole lot may come near to. */
	isNear?: (lots: Float32Array, at: number) => boolean,
): number[] {
	const [ax, ay, az] = [min[0] - by, min[1] - by, min[2] - by];
	const [bx, by_, bz] = [max[0] + by, max[1] + by, max[2] + by];
	const kept: number[] = [];
	const lots = lotsOf(c);
	for (let i = 0; i < c.length; i += 9) {
		if (i % LOT === 0) {
			const o = (i / LOT) * 6;
			if (
				lots[o]! > bx ||
				lots[o + 1]! > by_ ||
				lots[o + 2]! > bz ||
				lots[o + 3]! < ax ||
				lots[o + 4]! < ay ||
				lots[o + 5]! < az ||
				isNear?.(lots, o) === false
			) {
				i += LOT - 9;
				continue;
			}
		}
		const [px, qx, rx] = [c[i]!, c[i + 3]!, c[i + 6]!];
		if ((px < ax && qx < ax && rx < ax) || (px > bx && qx > bx && rx > bx))
			continue;
		const [pz, qz, rz] = [c[i + 2]!, c[i + 5]!, c[i + 8]!];
		if ((pz < az && qz < az && rz < az) || (pz > bz && qz > bz && rz > bz))
			continue;
		const [py, qy, ry] = [c[i + 1]!, c[i + 4]!, c[i + 7]!];
		if ((py < ay && qy < ay && ry < ay) || (py > by_ && qy > by_ && ry > by_))
			continue;
		kept.push(i);
	}
	return kept;
}
const some = (corners: Float32Array, kept: readonly number[]): Heap => {
	if (kept.length * 9 === corners.length) return heapOf(corners);
	const own = new Float32Array(kept.length * 9);
	for (const [i, from] of kept.entries())
		for (let k = 0; k < 9; k++) own[i * 9 + k] = corners[from + k]!;
	return heapOf(own);
};
/** The triangles of a heap that come within so many metres of a box. */
export const within = ({ corners }: Heap, box: Box, by: number): Heap =>
	some(corners, reaching(corners, box, by));

/** The triangles of a heap that are higher than so much, all of each. */
export function above({ corners }: Heap, high: number): Heap {
	const kept: number[] = [];
	for (let i = 0; i < corners.length; i += 9)
		if (Math.min(corners[i + 1]!, corners[i + 4]!, corners[i + 7]!) > high)
			kept.push(i);
	return some(corners, kept);
}

/** Calls for each cell with such a side that the box round a triangle is in, until told that it is enough. */
function inCells(
	c: Float32Array,
	i: number,
	side: number,
	is: (x: number, y: number, z: number) => boolean,
): boolean {
	const from = (k: number) =>
		Math.floor(Math.min(c[i + k]!, c[i + 3 + k]!, c[i + 6 + k]!) / side);
	const to = (k: number) =>
		Math.floor(Math.max(c[i + k]!, c[i + 3 + k]!, c[i + 6 + k]!) / side);
	const [x1, y0, y1, z0, z1] = [to(0), from(1), to(1), from(2), to(2)];
	for (let x = from(0); x <= x1; x++)
		for (let y = y0; y <= y1; y++)
			for (let z = z0; z <= z1; z++) if (is(x, y, z)) return true;
	return false;
}
/** The same of a heap that is spread wide: those that come near to any one of its triangles, or a little further off. */
function beside({ corners }: Heap, { corners: other }: Heap, by: number) {
	const SIDE = 0.25;
	const own = new Map<number, V>();
	const add = (x: number, y: number, z: number) => {
		const cell = cellOf(x, y, z);
		if (!own.has(cell)) own.set(cell, [x, y, z]);
		return false;
	};
	for (let i = 0; i < other.length; i += 9) inCells(other, i, SIDE, add);
	const round = Math.ceil(by / SIDE);
	const cells = new Set<number>();
	for (const [x, y, z] of own.values())
		for (let i = -round; i <= round; i++)
			for (let j = -round; j <= round; j++)
				for (let k = -round; k <= round; k++)
					cells.add(cellOf(x + i, y + j, z + k));
	const has = (x: number, y: number, z: number) => cells.has(cellOf(x, y, z));
	const kept: number[] = [];
	for (let i = 0; i < corners.length; i += 9)
		if (inCells(corners, i, SIDE, has)) kept.push(i);
	return some(corners, kept);
}

/** Metres along the side of a cell. */
const CELL = 0.06;
const BIG = 1 << 20;
const cellOf = (x: number, y: number, z: number) =>
	((x + 512) * 1024 + (y + 512)) * 1024 + (z + 512);

/** Finds, for a triangle, which of a heap's are near it. */
function gridOf({ corners }: Heap) {
	const cells = new Map<number, number[]>();
	/** Those that would lie in very many. */
	const large: number[] = [];
	for (let i = 0; i < corners.length; i += 9) {
		const [lo, hi] = spanOf(corners, i, 0, 0, 0);
		const many =
			(hi[0] - lo[0] + 1) * (hi[1] - lo[1] + 1) * (hi[2] - lo[2] + 1);
		if (many > 400) {
			large.push(i);
			continue;
		}
		for (let x = lo[0]; x <= hi[0]; x++)
			for (let y = lo[1]; y <= hi[1]; y++)
				for (let z = lo[2]; z <= hi[2]; z++) {
					const key = cellOf(x, y, z);
					const own = cells.get(key);
					if (own) own.push(i);
					else cells.set(key, [i]);
				}
	}
	return { cells, large };
}
function spanOf(
	c: Float32Array,
	i: number,
	dx: number,
	dy: number,
	dz: number,
) {
	const least = (k: number, d: number) =>
		Math.floor((Math.min(c[i + k]!, c[i + 3 + k]!, c[i + 6 + k]!) + d) / CELL);
	const most = (k: number, d: number) =>
		Math.floor((Math.max(c[i + k]!, c[i + 3 + k]!, c[i + 6 + k]!) + d) / CELL);
	return [
		[least(0, dx), least(1, dy), least(2, dz)],
		[most(0, dx), most(1, dy), most(2, dz)],
	] as [[number, number, number], [number, number, number]];
}

/** Metres along the side of a larger cell: what is in none that the other is in does not touch it. */
const ROUGH = 0.2;
/** Whether a heap is anywhere near a box that is moved by so much. */
function roughly({ corners }: Heap) {
	const cells = new Set<number>();
	const add = (x: number, y: number, z: number) => {
		cells.add(cellOf(x, y, z));
		return false;
	};
	for (let i = 0; i < corners.length; i += 9) inCells(corners, i, ROUGH, add);
	return (lots: Float32Array, o: number, [dx, dy, dz]: V) => {
		const cell = (k: number, d: number) =>
			Math.floor((lots[o + k]! + d) / ROUGH);
		// (A little more than is needed: numbers are cut off.)
		const [x1, y1, z1] = [
			cell(3, dx + 1e-4),
			cell(4, dy + 1e-4),
			cell(5, dz + 1e-4),
		];
		const [y0, z0] = [cell(1, dy - 1e-4), cell(2, dz - 1e-4)];
		for (let x = cell(0, dx - 1e-4); x <= x1; x++)
			for (let y = y0; y <= y1; y++)
				for (let z = z0; z <= z1; z++)
					if (cells.has(cellOf(x, y, z))) return true;
		return false;
	};
}

/** Where the way from p to q goes through a triangle, as a part of that way; or -1. */
function through(
	px: number,
	py: number,
	pz: number,
	qx: number,
	qy: number,
	qz: number,
	c: Float32Array,
	i: number,
): number {
	const ax = c[i]!,
		ay = c[i + 1]!,
		az = c[i + 2]!;
	const ux = c[i + 3]! - ax,
		uy = c[i + 4]! - ay,
		uz = c[i + 5]! - az;
	const vx = c[i + 6]! - ax,
		vy = c[i + 7]! - ay,
		vz = c[i + 8]! - az;
	const dx = qx - px,
		dy = qy - py,
		dz = qz - pz;
	const hx = dy * vz - dz * vy,
		hy = dz * vx - dx * vz,
		hz = dx * vy - dy * vx;
	const det = ux * hx + uy * hy + uz * hz;
	if (det > -1e-12 && det < 1e-12) return -1;
	const f = 1 / det;
	const sx = px - ax,
		sy = py - ay,
		sz = pz - az;
	const u = f * (sx * hx + sy * hy + sz * hz);
	if (u < 0 || u > 1) return -1;
	const gx = sy * uz - sz * uy,
		gy = sz * ux - sx * uz,
		gz = sx * uy - sy * ux;
	const v = f * (dx * gx + dy * gy + dz * gz);
	if (v < 0 || u + v > 1) return -1;
	const t = f * (vx * gx + vy * gy + vz * gz);
	return t >= 0 && t <= 1 ? t : -1;
}

/** The box round each triangle: the least and then the most of x, y and z. */
function spansOf(c: Float32Array): Float32Array {
	const spans = new Float32Array((c.length / 9) * 6);
	for (let i = 0, o = 0; i < c.length; i += 9, o += 6)
		for (let k = 0; k < 3; k++) {
			spans[o + k] = Math.min(c[i + k]!, c[i + 3 + k]!, c[i + 6 + k]!);
			spans[o + 3 + k] = Math.max(c[i + k]!, c[i + 3 + k]!, c[i + 6 + k]!);
		}
	return spans;
}

/** Asks where a heap goes through another, that being moved by so much first; `most`: it is enough to know so many places. */
export function crossings(b: Heap) {
	const { cells, large } = gridOf(b);
	const seen = new Int32Array(b.corners.length / 9).fill(-1);
	const spans = spansOf(b.corners);
	const isNear = roughly(b);
	let turn = 0;
	return (a: Heap, [dx, dy, dz]: V = [0, 0, 0], most = BIG): V[] => {
		const [c, e] = [a.corners, b.corners];
		const t = new Float32Array(9);
		const found: V[] = [];
		const moved = [-dx, -dy, -dz] as const;
		const box = {
			min: b.box.min.map((v, k) => v + moved[k]!) as unknown as V,
			max: b.box.max.map((v, k) => v + moved[k]!) as unknown as V,
		};
		// (A little more than is needed: numbers are cut off.)
		const by: V = [dx, dy, dz];
		const rough = (lots: Float32Array, at: number) => isNear(lots, at, by);
		for (const i of reaching(c, box, 1e-4, rough)) {
			for (let k = 0; k < 9; k += 3) {
				t[k] = c[i + k]! + dx;
				t[k + 1] = c[i + k + 1]! + dy;
				t[k + 2] = c[i + k + 2]! + dz;
			}
			turn++;
			const ax = Math.min(t[0]!, t[3]!, t[6]!);
			const ay = Math.min(t[1]!, t[4]!, t[7]!);
			const az = Math.min(t[2]!, t[5]!, t[8]!);
			const bx = Math.max(t[0]!, t[3]!, t[6]!);
			const by_ = Math.max(t[1]!, t[4]!, t[7]!);
			const bz = Math.max(t[2]!, t[5]!, t[8]!);
			const look = (j: number) => {
				const own = j / 9;
				if (seen[own] === turn) return;
				seen[own] = turn;
				const o = own * 6;
				if (
					spans[o]! > bx ||
					spans[o + 3]! < ax ||
					spans[o + 1]! > by_ ||
					spans[o + 4]! < ay ||
					spans[o + 2]! > bz ||
					spans[o + 5]! < az
				)
					return;
				for (let k = 0; k < 9; k += 3) {
					const n = (k + 3) % 9;
					let at = through(
						t[k]!,
						t[k + 1]!,
						t[k + 2]!,
						t[n]!,
						t[n + 1]!,
						t[n + 2]!,
						e,
						j,
					);
					if (at >= 0)
						found.push([
							t[k]! + at * (t[n]! - t[k]!),
							t[k + 1]! + at * (t[n + 1]! - t[k + 1]!),
							t[k + 2]! + at * (t[n + 2]! - t[k + 2]!),
						]);
					const [p, q] = [j + k, j + n];
					at = through(
						e[p]!,
						e[p + 1]!,
						e[p + 2]!,
						e[q]!,
						e[q + 1]!,
						e[q + 2]!,
						t,
						0,
					);
					if (at >= 0)
						found.push([
							e[p]! + at * (e[q]! - e[p]!),
							e[p + 1]! + at * (e[q + 1]! - e[p + 1]!),
							e[p + 2]! + at * (e[q + 2]! - e[p + 2]!),
						]);
				}
			};
			const [lo, hi] = spanOf(t, 0, 0, 0, 0);
			const many =
				(hi[0] - lo[0] + 1) * (hi[1] - lo[1] + 1) * (hi[2] - lo[2] + 1);
			if (many > 4000) for (let j = 0; j < e.length; j += 9) look(j);
			else {
				for (let x = lo[0]; x <= hi[0]; x++)
					for (let y = lo[1]; y <= hi[1]; y++)
						for (let z = lo[2]; z <= hi[2]; z++) {
							const own = cells.get(cellOf(x, y, z));
							if (own) for (let n = 0; n < own.length; n++) look(own[n]!);
						}
				for (const j of large) look(j);
			}
			if (found.length >= most) return found;
		}
		return found;
	};
}

const AROUND = Array.from({ length: 8 }, (_, i): V => {
	const a = (i * Math.PI) / 4;
	return [Math.sin(a), 0, Math.cos(a)];
});
const WAYS: readonly V[] = [...AROUND, [0, 1, 0], [0, -1, 0]];
/** It is out of the other when nothing touches for so many steps on: what is hollow has walls that are thin. */
const CLEAR = 4;
/**
 * The shortest way out: which way `a` has to go, and how many metres, until it no longer goes through `b`. Nothing, if
 * `far` is not enough.
 */
export function wayOut(
	a: Heap,
	b: Heap,
	{ step = 0.015, far = 0.51 } = {},
): { by: number; way: V } | undefined {
	const reach = far + CLEAR * step;
	const [near, others] = [within(a, b.box, reach), within(b, a.box, reach)];
	const other = beside(others, near, reach);
	const own = beside(near, other, reach);
	const cross = crossings(other);
	const free = WAYS.map(() => 0);
	for (let i = 0; i * step <= reach; i++)
		for (const [k, way] of WAYS.entries()) {
			const by = i * step;
			const moved: V = [way[0] * by, way[1] * by, way[2] * by];
			free[k] = cross(own, moved, 1).length ? 0 : free[k]! + 1;
			if (free[k] === CLEAR) return { by: (i - CLEAR + 1) * step, way };
		}
	return undefined;
}

/** Whether a straight way goes through a box, or right by it. */
function across(from: V, to: V, { min, max }: Box): boolean {
	let [first, last] = [0, 1];
	for (const k of [0, 1, 2] as const) {
		const [a, d] = [from[k], to[k] - from[k]];
		const [lo, hi] = [min[k] - 1e-4, max[k] + 1e-4];
		if (Math.abs(d) < 1e-9) {
			if (a < lo || a > hi) return false;
			continue;
		}
		const [p, q] = [(lo - a) / d, (hi - a) / d];
		first = Math.max(first, Math.min(p, q));
		last = Math.min(last, Math.max(p, q));
	}
	return first <= last;
}
/** Whether nothing of these is between an eye and a place, but for what is right at the place. */
export function seen(eye: V, at: V, heaps: readonly Heap[]): boolean {
	// (What goes through something else there is itself around it.)
	const NEAR = 0.015;
	const far = Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]);
	const most = (far - NEAR) / far;
	const way: Box = {
		min: eye.map((v, k) => Math.min(v, at[k]!)) as unknown as V,
		max: eye.map((v, k) => Math.max(v, at[k]!)) as unknown as V,
	};
	return heaps.every(({ corners, box }) => {
		if (!near(box, way, 1e-4) || !across(eye, at, box)) return true;
		for (let i = 0; i < corners.length; i += 9) {
			const t = through(...eye, ...at, corners, i);
			if (t > 0 && t < most) return false;
		}
		return true;
	});
}
