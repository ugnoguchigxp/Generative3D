import {
	adjacent,
	directions,
	district,
	keyOf,
	local,
	opposite,
	size,
	type Address,
	type Block,
	type Direction,
	type World,
} from "./district";
import { between, far, type At } from "./ground";
import { randomOf } from "../random";

const gap = 0.38;
/** A segment swept by a square body. The same test is used by the player, a search and the camera. */
export function clearWay(b: Block, [x, z]: At, [u, v]: At, r = gap) {
	const x0 = Math.min(x, u) - r,
		x1 = Math.max(x, u) + r,
		z0 = Math.min(z, v) - r,
		z1 = Math.max(z, v) + r;
	for (const [l, t, h, k] of b.walls) {
		if (x0 >= h || x1 <= l || z0 >= k || z1 <= t) continue;
		if (x === u || z === v) return false;
		const a = (l - r - x) / (u - x),
			c = (h + r - x) / (u - x),
			d = (t - r - z) / (v - z),
			e = (k + r - z) / (v - z);
		if (
			Math.max(Math.min(a, c), Math.min(d, e)) <=
			Math.min(Math.max(a, c), Math.max(d, e))
		)
			return false;
	}
	return true;
}
export const walkable = (b: Block, p: At) =>
	p.every((x) => x >= 0 && x <= size) && clearWay(b, p, p);
function graph(b: Block) {
	const nodes: At[] = [],
		links: number[][] = [];
	const add = (p: At) => {
		const found = nodes.findIndex(([x, z]) => x === p[0] && z === p[1]);
		if (found >= 0) return found;
		links.push([]);
		return nodes.push(p) - 1;
	};
	const on = (x: number, a: number, c: number) =>
		x >= Math.min(a, c) && x <= Math.max(a, c);
	const crosses = b.streets.map(([a, c]) => [add(a), add(c)]);
	for (const [i, [a, c]] of b.streets.entries()) {
		if (a[0] !== c[0]) continue;
		for (const [j, [p, q]] of b.streets.entries()) {
			if (p[1] !== q[1] || !on(a[0], p[0], q[0]) || !on(p[1], a[1], c[1]))
				continue;
			const n = add([a[0], p[1]]);
			crosses[i]!.push(n);
			crosses[j]!.push(n);
		}
	}
	for (const line of crosses) {
		line.sort(
			(a, c) => nodes[a]![0] - nodes[c]![0] || nodes[a]![1] - nodes[c]![1],
		);
		for (let i = 1; i < line.length; i++) {
			const p = line[i - 1]!,
				q = line[i]!;
			if (p !== q) {
				links[p]!.push(q);
				links[q]!.push(p);
			}
		}
	}
	return { nodes, links };
}
const graphs = new WeakMap<Block, ReturnType<typeof graph>>();
/** Attach arbitrary points, including a walker who has just left the automatic path. */
export function pathIn(b: Block, from: At, to: At): At[] | undefined {
	if (!walkable(b, from) || !walkable(b, to)) return;
	if (clearWay(b, from, to)) return [from, to];
	let g = graphs.get(b);
	if (!g) {
		g = graph(b);
		graphs.set(b, g);
	}
	const nodes = [...g.nodes, from, to],
		links = g.links.map((row) => row.slice());
	const start = g.nodes.length,
		end = start + 1;
	links.push([], []);
	function join(i: number) {
		for (let j = 0; j < nodes.length; j++) {
			if (i === j || !clearWay(b, nodes[i]!, nodes[j]!)) continue;
			links[i]!.push(j);
			links[j]!.push(i);
		}
	}
	join(start);
	join(end);
	// Behind a pool, the street centre line may be entirely out of sight.
	function solve() {
		const cost = nodes.map(() => Infinity),
			prev: number[] = [],
			open = new Set([start]);
		cost[start] = 0;
		while (open.size) {
			let best = -1;
			for (const i of open) if (best === -1 || cost[i]! < cost[best]!) best = i;
			if (best === end) {
				const path: At[] = [];
				for (let i: number | undefined = end; i !== undefined; i = prev[i])
					path.unshift(nodes[i]!);
				return path;
			}
			open.delete(best);
			for (const j of links[best]!) {
				const d = cost[best]! + far(nodes[best]!, nodes[j]!);
				if (cost[j]! <= d) continue;
				cost[j] = d;
				prev[j] = best;
				open.add(j);
			}
		}
	}
	const direct = solve();
	if (direct) return direct;
	for (const c of b.courts) {
		const [l, t, r, h] = c.box;
		for (const x of [l + 4.2, l + 6.7, c.gate, r - 8.8])
			for (const z of [t + 4.6, c.z - 6, c.z, c.z + 6, h - 5.6]) {
				const p: At = [x, z];
				if (walkable(b, p)) {
					links.push([]);
					join(nodes.push(p) - 1);
				}
			}
	}
	return solve();
}
export function lengthOf(path: At[]) {
	return path.slice(1).reduce((m, p, i) => m + far(p, path[i]!), 0);
}
export type Walk = {
	at: Address;
	point: At;
	toward: Direction;
	seed: number;
	via: At[];
};
/** One advance always leaves by the forward edge. A detour is bounded to this block. */
export function leg(b: Block, walk: Walk) {
	const dest = b.ports[walk.toward];
	const chance = randomOf(b.town.seed, walk.seed, 34);
	const c = b.courts[Math.floor(chance() * b.courts.length)]!;
	const aim: At =
		chance() < 0.48 ? [c.gate, c.z] : chance() < 0.5 ? b.lane : b.market;
	const path: At[] = [walk.point];
	for (const p of chance() < 0.23 ? [dest] : [aim, dest]) {
		const route = pathIn(b, path.at(-1)!, p);
		if (!route) throw new RangeError("次の通りに出られません");
		path.push(...route.slice(1));
	}
	return path.slice(1);
}
export function routeCache(w: World) {
	const kept = new Map<string, Block>();
	return (a: Address) => {
		const key = keyOf(a);
		let b = kept.get(key);
		if (!b) {
			b = district(w, a);
			if (kept.size >= 9) kept.delete(kept.keys().next().value!);
			kept.set(key, b);
		}
		return b;
	};
}
type Blocks = ReturnType<typeof routeCache>;
/** Keep the current leg only. Half-open coordinates are canonical, including at west and north exits. */
export function advance(get: Blocks, walk: Walk, metres: number) {
	if (!Number.isFinite(metres) || metres < 0)
		throw new RangeError("距離が不正です");
	let { at, point } = walk;
	let via = walk.via.slice();
	while (metres > 0) {
		if (!via.length) via = leg(get(at), { ...walk, at, point });
		const p = via[0]!,
			d = far(point, p);
		if (d > metres) {
			point = between(point, p, metres / d);
			break;
		}
		metres -= d;
		point = p;
		via.shift();
		if (!via.length) {
			const dir = walk.toward;
			at = adjacent(at, dir);
			const next = get(at).ports[opposite[dir]],
				[dx, dz] = directions[dir];
			point = [next[0] + dx * 1e-9, next[1] + dz * 1e-9];
		}
	}
	return { ...walk, at, point, via };
}
/** Sliding along a wall is allowed. A single input event can never skip a wall. */
export function step(get: Blocks, walk: Walk, dx: number, dz: number) {
	if (!Number.isFinite(dx) || !Number.isFinite(dz))
		throw new RangeError("移動量が不正です");
	let { at, point } = walk;
	const count = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12));
	for (let i = 0; i < count; i++)
		for (const [x, z] of [
			[dx / count, 0],
			[0, dz / count],
		] as const) {
			const p = local(at, [point[0] + x, point[1] + z]);
			if (walkable(get(p.at), p.point)) ({ at, point } = p);
		}
	return { ...walk, at, point, via: [] };
}
