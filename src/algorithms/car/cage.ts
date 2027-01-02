/**
 * A coarse net of four-cornered faces, and the smooth surface that it stands for (Catmull and Clark's, with edges that are
 * sharp for some steps, after DeRose). Parts that share the corners of a seam come out as one surface: that is how the parts
 * of a car are put together. Every fine face knows the face of the net that it came from, and where on it: so whatever sits on
 * the car has an address there, and goes along when the car changes.
 */
import type { V } from "../vector";

export type Side = "L" | "R" | "";
export type Cell = { patch: string; c: number; l: number; side: Side };
export type NetFace = {
	v: [number, number, number, number];
	panel: string;
	cell: Cell;
};
export type Net = { at: V[]; faces: NetFace[]; sharp: Map<number, number> };

export const net = (): Net => ({ at: [], faces: [], sharp: new Map() });
const WIDE = 2 ** 26;
export const edgeKey = (a: number, b: number) =>
	a < b ? a * WIDE + b : b * WIDE + a;
export const corner = (n: Net, at: V) => n.at.push(at) - 1;
export const crease = (n: Net, line: readonly number[], how: number) => {
	if (how > 0)
		for (let i = 1; i < line.length; i++)
			n.sharp.set(edgeKey(line[i - 1]!, line[i]!), how);
};

/** The other half: what lies on the middle plane is shared. A panel whose name ends in "." is one of a pair, and gets its side. */
export function mirrored(half: Net): Net {
	const out = net();
	out.at.push(...half.at);
	const twin = half.at.map((p, i) =>
		Math.abs(p[0]) < 1e-9 ? i : corner(out, [-p[0], p[1], p[2]]),
	);
	const named = (panel: string, side: Side) =>
		panel.endsWith(".") ? panel + side : panel;
	for (const { v, panel, cell } of half.faces) {
		out.faces.push({
			v,
			panel: named(panel, "L"),
			cell: { ...cell, side: "L" },
		});
		const [a, b, c, d] = v.map((i) => twin[i]!) as [
			number,
			number,
			number,
			number,
		];
		// (Turned over, and still beginning at the same corner: its address reads the same on both sides.)
		out.faces.push({
			v: [a, d, c, b],
			panel: named(panel, "R"),
			cell: { ...cell, side: "R" },
		});
	}
	for (const [key, how] of half.sharp) {
		const [a, b] = [Math.floor(key / WIDE), key % WIDE];
		out.sharp.set(key, how);
		out.sharp.set(edgeKey(twin[a]!, twin[b]!), how);
	}
	return out;
}

type FineFace = {
	v: [number, number, number, number];
	root: number;
	uv: [number, number][];
};
export type Fine = {
	at: V[];
	look: V[];
	faces: FineFace[];
	roots: NetFace[];
	n: number;
};

export function smoothed(from: Net, times: number): Fine {
	let at: V[] = from.at.slice();
	let sharp = from.sharp;
	let faces: FineFace[] = from.faces.map(({ v, cell }, root) => ({
		v,
		root,
		uv:
			cell.side === "R"
				? [
						[0, 0],
						[0, 1],
						[1, 1],
						[1, 0],
					]
				: [
						[0, 0],
						[1, 0],
						[1, 1],
						[0, 1],
					],
	}));
	for (let step = 0; step < times; step++) {
		const many = at.length;
		const next: V[] = Array.from({ length: many });
		type Edge = {
			a: number;
			b: number;
			faces: number[];
			id: number;
			sharp: number;
		};
		const edges = new Map<number, Edge>();
		const keyOf = edgeKey;
		const centres = faces.map(({ v }): V => {
			const s = [0, 0, 0];
			for (const i of v) for (let k = 0; k < 3; k++) s[k]! += at[i]![k]! / 4;
			return s as unknown as V;
		});
		for (const [f, { v }] of faces.entries())
			for (let k = 0; k < 4; k++) {
				const [a, b] = [v[k]!, v[(k + 1) % 4]!];
				const key = keyOf(a, b);
				const own = edges.get(key);
				if (own) own.faces.push(f);
				else
					edges.set(key, {
						a,
						b,
						faces: [f],
						id: 0,
						sharp: sharp.get(key) ?? 0,
					});
			}
		const around: Edge[][] = Array.from({ length: many }, () => []);
		const facesAt: number[][] = Array.from({ length: many }, () => []);
		for (const [f, { v }] of faces.entries())
			for (const i of v) facesAt[i]!.push(f);
		const later = new Map<number, number>();
		const fresh: V[] = [];
		const put = (p: V) => many + fresh.push(p) - 1;
		const hard = (e: Edge) => (e.faces.length < 2 ? 99 : e.sharp);
		for (const e of edges.values()) {
			around[e.a]!.push(e);
			around[e.b]!.push(e);
			const [p, q] = [at[e.a]!, at[e.b]!];
			const mid: V = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
			const s = Math.min(1, hard(e));
			if (s === 1) e.id = put(mid);
			else {
				const [f, g] = [centres[e.faces[0]!]!, centres[e.faces[1]!]!];
				e.id = put(
					mid.map(
						(m, k) => m * s + (1 - s) * (m / 2 + (f[k]! + g[k]!) / 4),
					) as unknown as V,
				);
			}
		}
		for (let i = 0; i < many; i++) {
			const own = around[i]!;
			const p = at[i]!;
			const hards = own.filter((e) => hard(e) > 0);
			const n = own.length;
			const smooth = [0, 0, 0];
			for (let k = 0; k < 3; k++) {
				let [f, r] = [0, 0];
				for (const g of facesAt[i]!) f += centres[g]![k]!;
				for (const e of own) r += (at[e.a]![k]! + at[e.b]![k]!) / 2;
				smooth[k] =
					(f / facesAt[i]!.length + (2 * r) / n + (n - 3) * p[k]!) / n;
			}
			if (hards.length < 2) next[i] = smooth as unknown as V;
			else {
				const how = Math.min(
					1,
					hards.reduce((s, e) => s + hard(e), 0) / hards.length,
				);
				const kept =
					hards.length > 2
						? p
						: (p.map((v, k) => {
								const [x, y] = hards.map(
									(e) => at[e.a === i ? e.b : e.a]![k]!,
								) as [number, number];
								return (6 * v + x + y) / 8;
							}) as unknown as V);
				next[i] = kept.map(
					(v, k) => v * how + smooth[k]! * (1 - how),
				) as unknown as V;
			}
		}
		const middles = centres.map(put);
		for (const e of edges.values())
			if (e.faces.length > 1 && e.sharp > 1) {
				later.set(edgeKey(e.a, e.id), e.sharp - 1);
				later.set(edgeKey(e.id, e.b), e.sharp - 1);
			}
		const half = (
			a: readonly number[],
			b: readonly number[],
		): [number, number] => [(a[0]! + b[0]!) / 2, (a[1]! + b[1]!) / 2];
		faces = faces.flatMap(({ v, root, uv }, f) => {
			const ids = v.map((a, k) => edges.get(keyOf(a, v[(k + 1) % 4]!))!.id);
			const mid = half(uv[0]!, uv[2]!);
			return v.map((a, k): FineFace => {
				const j = (k + 3) % 4;
				return {
					v: [a, ids[k]!, middles[f]!, ids[j]!],
					root,
					uv: [
						uv[k]!,
						half(uv[k]!, uv[(k + 1) % 4]!),
						mid,
						half(uv[j]!, uv[k]!),
					],
				};
			});
		});
		at = next.concat(fresh);
		sharp = later;
	}
	const look = at.map(() => [0, 0, 0]);
	for (const { v } of faces) {
		const [a, b, c, d] = v.map((i) => at[i]!) as [V, V, V, V];
		const [p, q] = [c.map((x, k) => x - a[k]!), d.map((x, k) => x - b[k]!)] as [
			number[],
			number[],
		];
		const way = [
			p[1]! * q[2]! - p[2]! * q[1]!,
			p[2]! * q[0]! - p[0]! * q[2]!,
			p[0]! * q[1]! - p[1]! * q[0]!,
		];
		const long = Math.hypot(way[0]!, way[1]!, way[2]!) || 1;
		// (By their directions more than by their sizes: a wide face beside a narrow round one would flatten it.)
		const w = Math.sqrt(long) / long;
		for (const i of v) for (let k = 0; k < 3; k++) look[i]![k]! += way[k]! * w;
	}
	return {
		at,
		look: look.map((l) => {
			const long = Math.hypot(l[0]!, l[1]!, l[2]!) || 1;
			return [l[0]! / long, l[1]! / long, l[2]! / long] as V;
		}),
		faces,
		roots: from.faces,
		n: 2 ** times,
	};
}
