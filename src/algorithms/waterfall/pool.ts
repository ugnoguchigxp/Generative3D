import type { Mesh } from "../mesh";
import { clamp } from "../vector";
import type { WaterfallForm } from "./kinds";
import type { Along } from "./line";
import { type Column, spread, upstream } from "./sheet";

/** Where the water comes down, and how hard: 1 where the most of it does. */
export type Foot = {
	x: number;
	z: number;
	nx: number;
	nz: number;
	hard: number;
	/** Metres a second. */
	fast: number;
	u: number;
};

/** `most`: how much comes over a metre where the most of it does, if that is not among these. */
export function footOf(
	columns: readonly Column[],
	high: number,
	most = Math.max(...columns.map(({ brink }) => brink.q)),
): Foot[] {
	const wide = columns.at(-1)!.at.u;
	return columns.map(({ at, brink, way, to }) => {
		const last = way.at(-1)!;
		const { x, z, nx, nz } = to(high - last.y);
		const aside = spread(at, wide, high, last);
		return {
			x: x + nx * last.out + nz * aside,
			z: z + nz * last.out - nx * aside,
			nx,
			nz,
			u: at.u,
			hard: Math.min(1, brink.q / most),
			fast: Math.hypot(...last.fast),
		};
	});
}

/** Lines across a net from `from` to `to`: `step` apart between `a` and `b`, and beyond those ever further. */
function lines(from: number, to: number, a: number, b: number, step: number) {
	const at: number[] = [];
	const many = Math.max(1, Math.round((b - a) / step));
	for (let i = 0; i <= many; i++) at.push(a + ((b - a) * i) / many);
	for (let s = step * 1.3, p = a - s; ; s *= 1.3, p -= s) {
		at.unshift(Math.max(from, p));
		if (p <= from) break;
	}
	for (let s = step * 1.3, p = b + s; ; s *= 1.3, p += s) {
		at.push(Math.min(to, p));
		if (p >= to) break;
	}
	return at;
}

/** Those of `some` where a run of them ends, on either side, and no other run goes on: all that comes down ends there. */
function endsOf(
	runs: readonly (readonly Foot[])[],
	some: readonly Foot[],
): ReadonlySet<Foot> {
	const among = new Set(some);
	const all = runs.map((run) => run.filter((it) => among.has(it)));
	const ends = all.flatMap((run) => {
		const near = Math.min(4, run.length - 1);
		// (One that is bent goes on beyond its own ends, on its other side.)
		const others = all.filter((it) => it !== run).flat();
		return [
			[run[0], run[near]],
			[run.at(-1), run.at(-1 - near)],
		].flatMap(([end, next]) => {
			if (!end || !next) return [];
			const [dx, dz] = [end.x - next.x, end.z - next.z];
			const goesOn = others.some(
				({ x, z }) => (x - end.x) * dx + (z - end.z) * dz > 0,
			);
			return goesOn ? [] : [end];
		});
	});
	return new Set(ends);
}
/**
 * The face of the pool at y = 0, no further than `form.pool` from the foot, and under the cliffs: they hide its edge.
 * `extra.water`: how fast it goes along x and z, how thick foam lies on it, and metres to where the water comes down.
 */
export function* pool(
	line: readonly Along[],
	runs: readonly (readonly Foot[])[],
	{
		high,
		pool: far,
		rock,
		flow,
	}: Pick<WaterfallForm, "high" | "pool" | "rock" | "flow">,
): Generator<void, Mesh> {
	const foot = runs.flat();
	const [mx, mz] = upstream(line);
	const [left, right] = [
		Math.min(...foot.map(({ x }) => x)),
		Math.max(...foot.map(({ x }) => x)),
	];
	const [back, front] = [
		Math.min(...foot.map(({ z }) => z)),
		Math.max(...foot.map(({ z }) => z)),
	];
	const reach = Math.min(far, high * 1.4);
	const size = Math.max(right - left, front - back) + 2 * reach;
	const step = size / 84;
	const aside = far * 1.3;
	const xs = lines(
		left - aside,
		right + aside,
		left - reach,
		right + reach,
		step,
	);
	const zs = lines(back - far, front + far, back - reach, front + reach, step);
	const each = foot.length > 160 ? Math.ceil(foot.length / 160) : 1;
	const some = foot.filter((_, i) => i % each === 0 && foot[i]!.hard > 0);
	const ends = endsOf(runs, some);
	const position: number[] = [];
	const water: number[] = [];
	/** What is under the cliff, or beyond all of the pool. */
	const none: boolean[] = [];
	/** So far from there it is white: the further the more comes down on a metre. */
	const spread = Math.min(
		high * 0.9,
		0.6 + 13 * Math.sqrt(flow / Math.max(1e-3, line.at(-1)!.u)),
	);
	/** So far it goes on under the cliff, and through all of a hollow in that. */
	const under = Math.max(high * 0.35, rock.under * 1.4);
	for (const [row, z] of zs.entries()) {
		if (row % 12 === 0) yield;
		for (const x of xs) {
			let near = Infinity;
			let side = 0;
			let last = false;
			let [vx, vz, foam] = [0, 0, 0];
			for (const f of some) {
				const [dx, dz] = [x - f.x, z - f.z];
				const off = Math.hypot(dx, dz);
				if (off < near) {
					near = off;
					last = ends.has(f);
					side = dx * f.nx + dz * f.nz;
				}
				const w = f.hard / (off + high * 0.08) ** 2;
				vx += w * f.nx;
				vz += w * f.nz;
				foam = Math.max(
					foam,
					f.hard ** 0.5 * Math.exp(-((off / spread) ** 1.2)),
				);
			}
			const strong = Math.exp(-near / (high * 1.1));
			const long = Math.hypot(vx, vz) || 1;
			// Away from where it comes down, and further off with the river: that goes on the way it came.
			const fast = Math.sqrt(high) * (0.1 + 0.62 * strong);
			const [wx, wz] = [
				(vx / long) * strong - mx * (1 - strong * 0.6),
				(vz / long) * strong - mz * (1 - strong * 0.6),
			];
			const own = Math.hypot(wx, wz) || 1;
			position.push(x, 0, z);
			water.push(
				(wx / own) * fast,
				(wz / own) * fast,
				clamp(foam, 0, 1),
				side < 0 ? -near : near,
			);
			// (Beyond where the last of it comes down the cliff may go any way: there it goes on until that hides it.)
			const hidden = last ? far * 0.5 : under;
			const most = last && side < far * 0.3 ? 1.42 : 1.01;
			none.push((side < -hidden && near < far * 0.5) || near > far * most);
		}
	}
	const index: number[] = [];
	const wide = xs.length;
	for (let j = 0; j + 1 < zs.length; j++)
		for (let i = 0; i + 1 < wide; i++) {
			const k = j * wide + i;
			if ([k, k + 1, k + wide, k + wide + 1].every((n) => none[n])) continue;
			index.push(k, k + wide, k + 1, k + 1, k + wide, k + wide + 1);
		}
	return {
		position: Float32Array.from(position),
		normal: Float32Array.from(position, (_, i) => +(i % 3 === 1)),
		index: Uint32Array.from(index),
		extra: { water: { size: 4, data: Float32Array.from(water) } },
	};
}
