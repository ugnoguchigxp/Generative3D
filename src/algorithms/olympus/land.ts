/** The mountain: cut to the floors that it carries, sheer between them, and worn by weather everywhere else. */
import { heightAt } from "../field";
import type { Crag } from "../crag";
import type { Mesh } from "../mesh";
import { mountain, mountainKinds } from "../mountain";
import { cross, smooth, sub, unit, type V } from "../vector";
import { fbm2, noise2, ridge2 } from "../value-noise";
import { cragsOf } from "./crags";
import { type Fall, ledgesOf, topsOf } from "./ledges";
import type { Plan } from "./plan";

/** Nothing of it is seen under this: there the clouds lie, however low they are asked to. */
const DEEP = -74;
/** What rises from the clouds round about: where, how high, and how many metres its foot is across. */
const peaks = [
	// (Behind the palace, the steepest: his throne.)
	{ x: 6, z: -262, top: 132, wide: 430, turn: 0.4 },
	{ x: -150, z: -330, top: 46, wide: 420, turn: 2.1 },
	{ x: 196, z: -300, top: 28, wide: 380, turn: 4.4 },
	{ x: -390, z: -150, top: 12, wide: 420, turn: 5.3 },
	{ x: 470, z: -90, top: 40, wide: 560, turn: 1.2 },
	{ x: -560, z: 260, top: 26, wide: 520, turn: 3.6 },
	{ x: 330, z: 330, top: -6, wide: 380, turn: 0.9 },
	{ x: -170, z: 520, top: 4, wide: 460, turn: 2.9 },
	{ x: 120, z: 760, top: 38, wide: 640, turn: 5.9 },
	{ x: -760, z: -420, top: 110, wide: 900, turn: 0.2 },
	{ x: 720, z: -560, top: 86, wide: 860, turn: 2.6 },
	{ x: 830, z: 420, top: 30, wide: 700, turn: 4.0 },
] as const;
const FIELD = 420;

/** One patch of ground: so many metres between two of its places. */
export type Patch = Mesh & { across: number };
export type Land = {
	/** How high the rock is, whatever stands on it. */
	at(x: number, z: number): number;
	/** The ground of the city; the peak behind it; and all that rises from the clouds beyond. */
	near: Patch;
	behind: Patch;
	far: Patch;
	/** The ground on the ledges that the city stands on, with how much may grow there in `extra.green`; and their faces. */
	tops: Mesh;
	crags: Crag[];
};

function rockOf(plan: Plan, seed: number, falls: readonly Fall[]) {
	const field = mountain(
		{
			...mountainKinds.horn,
			cells: 256,
			metres: FIELD,
			peak: 200,
			bed: 8,
			ice: 0,
		},
		374 + seed,
	);
	let most = 0;
	for (const h of field.height) most = Math.max(most, h);
	const rising = peaks.map(({ turn, ...own }) => ({
		...own,
		s: Math.sin(turn),
		c: Math.cos(turn),
	}));
	const ledges = ledgesOf(plan, seed, falls);
	/** The mountains, that nothing stands on. */
	const wild = (x: number, z: number) => {
		// The foot of it all, that joins the rocks to one mountain: so deep in the clouds that nothing of it is seen.
		let high =
			-84 +
			16 * fbm2(x / 60, z / 60, seed + 1) -
			0.06 * Math.max(0, Math.hypot(x, z) - 120);
		for (const { x: px, z: pz, top, wide, s, c } of rising) {
			const [dx, dz] = [x - px, z - pz];
			const k = FIELD / wide;
			const [u, v] = [(dx * c - dz * s) * k, (dx * s + dz * c) * k];
			if (Math.max(Math.abs(u), Math.abs(v)) > FIELD / 2) continue;
			const own = heightAt(field, u, v) / most;
			high = Math.max(high, DEEP + own * (top - DEEP));
		}
		const ceiling = ledges.ceiling(x, z, ledges.near(x, z));
		const loose = smooth(0, 7, ceiling === Infinity ? 99 : ceiling - high);
		high +=
			loose *
			(3.4 * (ridge2(x / 7.5, z / 7.5, seed + 9) - 0.45) +
				2.2 * (noise2(x / 3.1, z / 3.1, seed + 3) - 0.5));
		return Math.min(high, ceiling);
	};
	const at = (x: number, z: number) => {
		let high = wild(x, z);
		const all = ledges.near(x, z);
		const ceiling = ledges.ceiling(x, z, all);
		for (const own of all)
			if (ledges.past(own, x, z, all) < 0.3)
				high = Math.max(
					high,
					Math.min(ceiling, ledges.groundOn(own.tract, x, z, own.off)),
				);
		return high;
	};
	return { at, wild, ledges };
}

/** The ground over an oblong, `each` metres between two places; what lies too deep to be seen is left out. */
function patch(
	at: Land["at"],
	[x0, z0, x1, z1]: readonly [number, number, number, number],
	each: number,
	hidden: (x: number, z: number) => boolean = () => false,
): Patch {
	const [nx, nz] = [Math.round((x1 - x0) / each), Math.round((z1 - z0) / each)];
	const row = nx + 3;
	const heights = new Float32Array(row * (nz + 3));
	for (let j = 0; j < nz + 3; j++)
		for (let i = 0; i < row; i++)
			heights[j * row + i] = at(x0 + (i - 1) * each, z0 + (j - 1) * each);
	const number = new Int32Array((nx + 1) * (nz + 1)).fill(-1);
	const position: number[] = [];
	const normal: number[] = [];
	const index: number[] = [];
	const corner = (i: number, j: number) => {
		const own = j * (nx + 1) + i;
		if (number[own]! >= 0) return number[own]!;
		const k = (j + 1) * row + i + 1;
		const y = heights[k]!;
		// (Its edge hangs a little under its neighbour's, so that no light shows between them.)
		const edge = i === 0 || j === 0 || i === nx || j === nz;
		position.push(x0 + i * each, y - (edge ? each * 0.6 : 0), z0 + j * each);
		normal.push(
			...unit([
				heights[k - 1]! - heights[k + 1]!,
				2 * each,
				heights[k - row]! - heights[k + row]!,
			]),
		);
		return (number[own] = position.length / 3 - 1);
	};
	for (let j = 0; j < nz; j++)
		for (let i = 0; i < nx; i++) {
			const k = (j + 1) * row + i + 1;
			const [a, b, c, d] = [
				heights[k]!,
				heights[k + 1]!,
				heights[k + row]!,
				heights[k + row + 1]!,
			];
			if (Math.max(a, b, c, d) < DEEP + 16) continue;
			if (hidden(x0 + (i + 0.5) * each, z0 + (j + 0.5) * each)) continue;
			const own = [
				corner(i, j),
				corner(i + 1, j),
				corner(i, j + 1),
				corner(i + 1, j + 1),
			] as const;
			// (The shorter diagonal, so that crests stay whole.)
			if (Math.abs(a - d) < Math.abs(b - c))
				index.push(own[0], own[2], own[3], own[0], own[3], own[1]);
			else index.push(own[0], own[2], own[1], own[1], own[2], own[3]);
		}
	return {
		position: Float32Array.from(position),
		normal: Float32Array.from(normal),
		index: Uint32Array.from(index),
		extra: {},
		across: each,
	};
}

const CITY = [-152, -150, 152, 200] as const;
const BEHIND = [-260, -480, 270, -150] as const;
export function landOf(plan: Plan, seed: number, falls: readonly Fall[]): Land {
	const { at, wild, ledges } = rockOf(plan, seed, falls);
	const within = (
		[x0, z0, x1, z1]: typeof CITY | typeof BEHIND,
		x: number,
		z: number,
		by: number,
	) => x > x0 + by && x < x1 - by && z > z0 + by && z < z1 - by;
	return {
		at,
		tops: meshOf(topsOf(ledges)),
		crags: cragsOf(ledges, at, falls, seed + 5000),
		near: patch(wild, CITY, 1.5),
		behind: patch(wild, BEHIND, 3),
		far: patch(
			wild,
			[-1240, -1040, 1240, 1160],
			10,
			(x, z) => within(CITY, x, z, 10) || within(BEHIND, x, z, 10),
		),
	};
}
/** One mesh of it, with its normals. */
function meshOf({ position, index, green }: ReturnType<typeof topsOf>): Mesh {
	const normal = new Float32Array(position.length);
	for (let i = 0; i < index.length; i += 3) {
		const [a, b, c] = [index[i]! * 3, index[i + 1]! * 3, index[i + 2]! * 3];
		const [p, q, r] = [a, b, c].map((k): V => [
			position[k]!,
			position[k + 1]!,
			position[k + 2]!,
		]) as [V, V, V];
		const n = cross(sub(q, p), sub(r, p));
		for (const k of [a, b, c])
			for (let e = 0; e < 3; e++) normal[k + e]! += n[e]!;
	}
	for (let i = 0; i < normal.length; i += 3) {
		const long = Math.hypot(normal[i]!, normal[i + 1]!, normal[i + 2]!) || 1;
		for (let e = 0; e < 3; e++) normal[i + e]! /= long;
	}
	return {
		position: Float32Array.from(position),
		normal,
		index: Uint32Array.from(index),
		extra: { green: { size: 1, data: Float32Array.from(green) } },
	};
}
