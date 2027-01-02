/** What is done with the smooth skin: it is cut into its panels, with a joint between them, and gives the address of any place on it. */
import type { Solid } from "../solid";
import {
	add,
	cross,
	dot,
	length,
	mix,
	scale,
	sub,
	unit,
	type V,
} from "../vector";
import type { Fine, Side } from "./cage";

export const box = (): Solid => ({ position: [], normal: [], index: [] });
export const put = (out: Solid, at: V, look: V) => {
	out.position.push(at[0], at[1], at[2]);
	out.normal.push(look[0], look[1], look[2]);
	return out.position.length / 3 - 1;
};
export const quad = (out: Solid, a: number, b: number, c: number, d: number) =>
	out.index.push(a, b, c, a, c, d);

export type Cut = { panel: string; skin: Solid; seam: Solid };
/** How a panel meets the next one: half the joint between them, how far it lies below the skin, and how deep the joint is. */
export type Joint = { half: number; sink: number; deep: number };

export function cut(
	fine: Fine,
	how: (panel: string, next: string | undefined) => Joint,
): Map<string, Cut> {
	const many = fine.at.length;
	const owner = new Map<number, string>();
	for (const { v, root } of fine.faces)
		for (let k = 0; k < 4; k++)
			owner.set(v[k]! * many + v[(k + 1) % 4]!, fine.roots[root]!.panel);
	const lists = new Map<string, number[]>();
	for (const [f, { root }] of fine.faces.entries()) {
		const { panel } = fine.roots[root]!;
		const list = lists.get(panel);
		if (list) list.push(f);
		else lists.set(panel, [f]);
	}
	const out = new Map<string, Cut>();
	for (const [panel, faces] of lists) {
		const [skin, seam] = [box(), box()];
		type Rim = { a: number; b: number; inward: V; joint: Joint };
		const rims: Rim[] = [];
		const rimAt = new Map<number, Rim[]>();
		for (const f of faces) {
			const { v } = fine.faces[f]!;
			for (let k = 0; k < 4; k++) {
				const [a, b] = [v[k]!, v[(k + 1) % 4]!];
				const next = owner.get(b * many + a);
				if (next === panel) continue;
				const inward = unit(
					cross(
						add(fine.look[a]!, fine.look[b]!),
						sub(fine.at[b]!, fine.at[a]!),
					),
				);
				const rim = { a, b, inward, joint: how(panel, next) };
				rims.push(rim);
				for (const i of [a, b]) rimAt.set(i, [...(rimAt.get(i) ?? []), rim]);
			}
		}
		const sink = how(panel, undefined).sink;
		const moved = new Map<number, { at: V; way: V; joint: Joint }>();
		for (const [i, own] of rimAt) {
			const joint = own.reduce(
				(best, r) => (r.joint.half > best.half ? r.joint : best),
				own[0]!.joint,
			);
			let way = own.reduce((s, r) => add(s, r.inward), [0, 0, 0] as V);
			const long = length(way);
			// (Square to both edges that meet there, and no further out than twice as far.)
			way = long < 1e-6 ? own[0]!.inward : scale(way, 1 / long);
			const slant = Math.max(
				0.5,
				own.reduce((s, r) => s + dot(way, r.inward), 0) / own.length,
			);
			moved.set(i, {
				at: add(
					add(fine.at[i]!, way, joint.half / slant),
					fine.look[i]!,
					-sink,
				),
				way,
				joint,
			});
		}
		const ids = new Map<number, number>();
		const id = (i: number) => {
			const known = ids.get(i);
			if (known !== undefined) return known;
			const own = put(
				skin,
				moved.get(i)?.at ?? add(fine.at[i]!, fine.look[i]!, -sink),
				fine.look[i]!,
			);
			ids.set(i, own);
			return own;
		};
		for (const f of faces) {
			const { v } = fine.faces[f]!;
			quad(skin, id(v[0]), id(v[1]), id(v[2]), id(v[3]));
		}
		for (const { a, b, joint } of rims) {
			const [p, q] = [moved.get(a)!, moved.get(b)!];
			const deep = (m: typeof p, i: number) =>
				add(m.at, fine.look[i]!, -joint.deep);
			const out1 = [scale(p.way, -1), scale(q.way, -1)] as const;
			quad(
				seam,
				put(seam, deep(p, a), out1[0]),
				put(seam, deep(q, b), out1[1]),
				put(seam, q.at, out1[1]),
				put(seam, p.at, out1[0]),
			);
			if (!joint.half) continue;
			const foot = (m: typeof p, i: number) =>
				add(deep(m, i), m.way, -joint.half * 2.4);
			quad(
				seam,
				put(seam, foot(p, a), fine.look[a]!),
				put(seam, foot(q, b), fine.look[b]!),
				put(seam, deep(q, b), fine.look[b]!),
				put(seam, deep(p, a), fine.look[a]!),
			);
		}
		out.set(panel, { panel, skin, seam });
	}
	return out;
}

/** A place on the skin by its address, so far under it (less than 0: over it). */
export type On = (u: number, v: number, under?: number) => { at: V; look: V };
/** Finds stretches of the skin: faces of the net from one corner to the other, as one sheet from 0 to 1 both ways. */
export function sheets(fine: Fine) {
	const grids = new Map<string, Int32Array>();
	const m = fine.n + 1;
	for (const { v, root, uv } of fine.faces) {
		const { patch, c, l, side } = fine.roots[root]!.cell;
		const key = `${patch}:${side}:${c}:${l}`;
		let grid = grids.get(key);
		if (!grid) grids.set(key, (grid = new Int32Array(m * m)));
		for (const [k, [a, b]] of uv.entries())
			grid[Math.round(b * fine.n) * m + Math.round(a * fine.n)] = v[k]!;
	}
	return (
		patch: string,
		[c0, l0]: readonly [number, number],
		[c1, l1]: readonly [number, number],
		side: Side = "L",
	): On => {
		const spot = (i: number, j: number) => {
			const [c, l] = [
				Math.min(c1 - c0, Math.floor(i / fine.n)),
				Math.min(l1 - l0, Math.floor(j / fine.n)),
			];
			const grid = grids.get(`${patch}:${side}:${c0 + c}:${l0 + l}`);
			if (!grid)
				throw new Error(
					`there is no place ${patch} ${side} ${c0 + c} ${l0 + l}`,
				);
			return grid[(j - l * fine.n) * m + (i - c * fine.n)]!;
		};
		const [wide, high] = [(c1 - c0 + 1) * fine.n, (l1 - l0 + 1) * fine.n];
		/** Where a share of the way across is, by how long that is and not by how many faces it has. */
		const ruled = (many: number, at: (i: number) => V) => {
			const gone = [0];
			for (let i = 1; i <= many; i++)
				gone.push(gone[i - 1]! + length(sub(at(i), at(i - 1))));
			return (t: number) => {
				const far = Math.min(1, Math.max(0, t)) * gone[many]!;
				let i = 0;
				while (i < many - 1 && gone[i + 1]! < far) i++;
				return i + (far - gone[i]!) / Math.max(1e-9, gone[i + 1]! - gone[i]!);
			};
		};
		const [mi, mj] = [Math.floor(wide / 2), Math.floor(high / 2)];
		const [toX, toY] = [
			ruled(wide, (i) => fine.at[spot(i, mj)]!),
			ruled(high, (j) => fine.at[spot(mi, j)]!),
		];
		return (u, v, under = 0) => {
			const [x, y] = [toX(u), toY(v)];
			const [i, j] = [
				Math.min(wide - 1, Math.floor(x)),
				Math.min(high - 1, Math.floor(y)),
			];
			const [s, t] = [x - i, y - j];
			const four = [
				spot(i, j),
				spot(i + 1, j),
				spot(i, j + 1),
				spot(i + 1, j + 1),
			] as const;
			const blend = (list: readonly V[]): V =>
				[0, 1, 2].map((k) =>
					mix(
						mix(list[four[0]]![k]!, list[four[1]]![k]!, s),
						mix(list[four[2]]![k]!, list[four[3]]![k]!, s),
						t,
					),
				) as unknown as V;
			const look = unit(blend(fine.look));
			return { at: add(blend(fine.at), look, -under), look };
		};
	};
}

/** A bar that lies along the skin, from place to place of a sheet: so wide, so thick, its face so far under the skin. */
export function bar(
	out: Solid,
	on: On,
	line: readonly (readonly [number, number])[],
	wide: number,
	thick: number,
	under = 0,
	steps = 6,
) {
	const places: { at: V; look: V }[] = [];
	for (let i = 0; i + 1 < line.length; i++)
		for (let k = i ? 1 : 0; k <= steps; k++)
			places.push(
				on(
					mix(line[i]![0], line[i + 1]![0], k / steps),
					mix(line[i]![1], line[i + 1]![1], k / steps),
					under,
				),
			);
	const e = Math.min(wide, thick) * 0.3;
	const h = wide / 2;
	// (Its section: the back is left out, for nobody sees it.)
	const section = [
		[-h, -thick, -1, 0],
		[-h, -e, -1, 0],
		[-h + e, 0, -0.4, 1],
		[h - e, 0, 0.4, 1],
		[h, -e, 1, 0],
		[h, -thick, 1, 0],
	] as const;
	let last: number[] = [];
	for (const [i, { at, look }] of places.entries()) {
		const ahead = unit(
			sub(
				places[Math.min(places.length - 1, i + 1)]!.at,
				places[Math.max(0, i - 1)]!.at,
			),
		);
		const side = unit(cross(look, ahead));
		const ring = section.map(([s, d, ls, ll]) =>
			put(
				out,
				add(add(at, side, s), look, d),
				unit(add(scale(side, ls), look, ll)),
			),
		);
		if (i)
			for (let k = 0; k + 1 < ring.length; k++)
				quad(out, last[k]!, ring[k]!, ring[k + 1]!, last[k + 1]!);
		else {
			// (Where it goes on in its twin on the other side, it has no end.)
			const cap =
				Math.abs(at[0]) < 1e-6
					? []
					: section.map(([s, d]) =>
							put(out, add(add(at, side, s), look, d), scale(ahead, -1)),
						);
			for (let k = 2; k < cap.length; k++)
				out.index.push(cap[0]!, cap[k - 1]!, cap[k]!);
		}
		if (i === places.length - 1) {
			const cap = section.map(([s, d]) =>
				put(out, add(add(at, side, s), look, d), ahead),
			);
			for (let k = 2; k < cap.length; k++)
				out.index.push(cap[0]!, cap[k]!, cap[k - 1]!);
		}
		last = ring;
	}
}
/** A piece that was made upright round the middle, set at a place with its top looking `up`. */
export function set(
	out: Solid,
	piece: Solid,
	at: V,
	up: V,
	ahead: V = [0, 0, 1],
) {
	const y = unit(up);
	const x = unit(
		cross(y, Math.abs(dot(y, unit(ahead))) > 0.99 ? [1, 0, 0] : ahead),
	);
	const z = cross(x, y);
	const turned = (p: V): V => add(add(scale(x, p[0]), y, p[1]), z, p[2]);
	const first = out.position.length / 3;
	for (let i = 0; i < piece.position.length; i += 3)
		put(
			out,
			add(
				at,
				turned([
					piece.position[i]!,
					piece.position[i + 1]!,
					piece.position[i + 2]!,
				]),
			),
			turned([piece.normal[i]!, piece.normal[i + 1]!, piece.normal[i + 2]!]),
		);
	for (const i of piece.index) out.index.push(first + i);
}
/** The same on the other side as well. */
export function twice(out: Solid, piece: Solid) {
	for (const s of [1, -1]) {
		const first = out.position.length / 3;
		for (let i = 0; i < piece.position.length; i += 3)
			put(
				out,
				[
					s * piece.position[i]!,
					piece.position[i + 1]!,
					piece.position[i + 2]!,
				],
				[s * piece.normal[i]!, piece.normal[i + 1]!, piece.normal[i + 2]!],
			);
		for (let i = 0; i < piece.index.length; i += 3) {
			const [a, b, c] = [
				piece.index[i]!,
				piece.index[i + 1]!,
				piece.index[i + 2]!,
			];
			out.index.push(
				first + a,
				first + (s > 0 ? b : c),
				first + (s > 0 ? c : b),
			);
		}
	}
}
