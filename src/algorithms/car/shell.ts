/**
 * The other way to a car's skin: from sections across it, one behind the other, as shipwrights do. For bodies whose wings,
 * running boards and lamps are pieces of their own, and for those that are a box. Half of it is given; the other half is
 * the same.
 */
import type { V } from "../vector";
import {
	corner,
	crease,
	mirrored,
	net,
	smoothed,
	type Fine,
	type Net,
	type Side,
} from "./cage";
import type { Add, StuffName } from "./kit";
import { box, cut, put, quad, sheets, type Joint } from "./panels";

/** A place of a section: how far out, how high, and how far before the section it lies. */
export type Spot = readonly [out: number, up: number, ahead?: number];
/** A section: from the lower edge of the side up to the middle of the roof, where it is 0 out. */
export type Section = { z: number; at: readonly Spot[] };
export type Shell = {
	sections: readonly Section[];
	/** Which place of every section is the edge where the side ends and the roof begins. */
	rail: number;
	/** Closes an end: how far its middle stands before its corners, at each level up to the edge. */
	front?: readonly number[];
	rear?: readonly number[];
	/** What the part of the side is called from one section to the next, and from one level to the next; nothing: it is open there. */
	side: (section: number, level: number) => string;
	/** The same of an end; `k` counts from its middle to its corner. */
	end?: (which: "front" | "rear", k: number, level: number) => string;
	/** The edges that are sharp: each along a level, from one section to another, or up a section, from level to level. */
	sharp?: readonly (
		| { level: number; from?: number; to?: number; how: number }
		| { section: number; from?: number; to?: number; how: number }
		| { end: "front" | "rear"; level: number; how: number }
	)[];
	/** Another name for a panel on one of the sides; nothing: it is open there. */
	only?: (panel: string, side: Side) => string;
	detail: number;
};
export type Shelled = { fine: Fine; find: ReturnType<typeof sheets> };

export function shelled({
	sections,
	rail,
	front,
	rear,
	side,
	end = () => "body",
	sharp = [],
	only,
	detail,
}: Shell): Shelled {
	const n = net();
	const rows = sections.map(({ z, at }) =>
		at.map(([x, y, dz = 0]) => corner(n, [x, y, z + dz])),
	);
	const last = rows[0]!.length - 1;
	const face = (
		v: [number, number, number, number],
		panel: string,
		patch: string,
		c: number,
		l: number,
	) => {
		if (panel) n.faces.push({ v, panel, cell: { patch, c, l, side: "" } });
	};
	for (let s = 0; s + 1 < rows.length; s++)
		for (let l = 0; l < last; l++)
			face(
				[
					rows[s]![l]!,
					rows[s + 1]![l]!,
					rows[s + 1]![l + 1]!,
					rows[s]![l + 1]!,
				],
				side(s, l),
				"side",
				s,
				l,
			);
	const ends = new Map<string, number[][]>();
	for (const [which, bows] of [
		["front", front],
		["rear", rear],
	] as const) {
		if (!bows) continue;
		const isFront = which === "front";
		const row = isFront ? rows[0]! : rows.at(-1)!;
		const edge = n.at[row[rail]!]!;
		const grid = Array.from({ length: last - rail + 1 }, (_, k) =>
			Array.from({ length: rail + 1 }, (_, l) => {
				if (l === rail) return row[rail + k]!;
				if (!k) return row[l]!;
				const share = n.at[row[rail + k]!]![0] / edge[0];
				const [x, y, z] = n.at[row[l]!]!;
				return corner(n, [
					x * share,
					y,
					z + (isFront ? 1 : -1) * bows[l]! * (1 - share ** 2),
				]);
			}),
		);
		ends.set(which, grid);
		for (let k = 0; k + 1 < grid.length; k++)
			for (let l = 0; l < rail; l++) {
				const [a, b, c, d] = [
					grid[k]![l]!,
					grid[k]![l + 1]!,
					grid[k + 1]![l + 1]!,
					grid[k + 1]![l]!,
				];
				// (In front its addresses count from the middle to the corner, and behind from there to the middle.)
				const out = grid.length - 2 - k;
				face(
					isFront ? [d, a, b, c] : [a, d, c, b],
					end(which, out, l),
					which,
					isFront ? out : k,
					l,
				);
			}
	}
	for (const it of sharp)
		if ("end" in it)
			crease(
				n,
				ends.get(it.end)!.map((line) => line[it.level]!),
				it.how,
			);
		else if ("level" in it)
			crease(
				n,
				rows
					.slice(it.from ?? 0, (it.to ?? rows.length - 1) + 1)
					.map((r) => r[it.level]!),
				it.how,
			);
		else
			crease(
				n,
				rows[it.section]!.slice(it.from ?? 0, (it.to ?? last) + 1),
				it.how,
			);
	return smoothedOf(n, detail, only);
}
/** Both halves of a net as one smooth surface. */
export function smoothedOf(
	half: Net,
	detail: number,
	only?: Shell["only"],
): Shelled {
	const whole = mirrored(half);
	if (only)
		whole.faces = whole.faces
			.map((own) => ({ ...own, panel: only(own.panel, own.cell.side) }))
			.filter(({ panel }) => panel);
	const fine = smoothed(whole, detail);
	return { fine, find: sheets(fine) };
}

const jointOf = (panel: string, next: string | undefined): Joint => {
	const clear = (name: string) => /glass|screen/.test(name);
	if (/^(grille|hollow)/.test(panel))
		return { half: 0, sink: 0.04, deep: 0.004 };
	if (clear(panel)) return { half: 0.005, sink: 0.006, deep: 0.012 };
	if (!next) return { half: 0, sink: 0, deep: 0.02 };
	if (/^(grille|hollow)/.test(next)) return { half: 0, sink: 0, deep: 0.045 };
	if (clear(next)) return { half: 0.002, sink: 0, deep: 0.02 };
	return { half: 0.0022, sink: 0, deep: 0.014 };
};
/**
 * The skin cut into its panels, with a second one inside that is seen through the windows and when a door is open. `stuffOf`:
 * what a panel is of; `moves`: the joint that it turns on.
 */
export function skinOf(
	{ fine }: Shelled,
	add: Add,
	stuffOf: (panel: string) => StuffName,
	moves: (panel: string) => string | undefined = () => undefined,
	lined: StuffName = "seat",
	prefix = "",
) {
	for (const { panel, skin, seam } of cut(fine, jointOf).values()) {
		add(prefix + panel, stuffOf(panel), skin, moves(panel));
		add(`${prefix + panel} seam`, "dark", seam, moves(panel));
	}
	const linings = new Map<
		string,
		{ out: ReturnType<typeof box>; ids: Map<number, number> }
	>();
	for (const { v, root } of fine.faces) {
		const { panel } = fine.roots[root]!;
		if (/glass|screen/.test(panel)) continue;
		const on = moves(panel) ?? "";
		let own = linings.get(on);
		if (!own) linings.set(on, (own = { out: box(), ids: new Map() }));
		const { out, ids } = own;
		const [a, b, c, d] = v.map((i) => {
			const known = ids.get(i);
			if (known !== undefined) return known;
			const l = fine.look[i]!;
			const at = fine.at[i]!;
			// (A little inside, for its edge not to lie in the joints.)
			const id = put(
				out,
				[at[0] - l[0] * 0.012, at[1] - l[1] * 0.012, at[2] - l[2] * 0.012],
				[-l[0], -l[1], -l[2]] as V,
			);
			ids.set(i, id);
			return id;
		}) as [number, number, number, number];
		quad(out, a, d, c, b);
	}
	for (const [on, { out }] of linings)
		add(`${prefix}lining${on && ` ${on}`}`, lined, out, on || undefined);
}

/** A place along a wing: where its top is, how far in and out it goes there, and how far its outer edge hangs down. */
export type Rib = {
	z: number;
	y: number;
	in: number;
	out: number;
	hangs: number;
};
/**
 * A wing over a wheel, that stands off the body: a sheet that is bent over along its outer edge, from its front end to its
 * rear one. `crown`: how far it bulges between its edges; `soft`: how round it goes over into
 * what hangs down; `sunk`: how much lower its inner edge is, to lie within the body.
 */
export function winged(
	add: Add,
	name: string,
	stuff: StuffName,
	ribs: readonly Rib[],
	{ crown = 0.03, soft = 0.4, sunk = 0, detail = 2 } = {},
): Shelled {
	const n = net();
	const rows = ribs.map((rib, i) => {
		const [p, q] = [
			ribs[Math.max(0, i - 1)]!,
			ribs[Math.min(ribs.length - 1, i + 1)]!,
		];
		// (Square to its line and away from the wheel, which it goes round from the front to the rear.)
		const [dz, dy] = [q.z - p.z, q.y - p.y];
		const long = Math.hypot(dz, dy) || 1;
		const [nz, ny] = [dy / long, -dz / long];
		const wide = rib.out - rib.in;
		const bent = Math.min(rib.hangs, wide * soft);
		return (
			[
				[rib.in, -sunk],
				[rib.in + wide * 0.35, crown],
				[rib.out - bent, crown * 0.6],
				[rib.out, -bent],
				[rib.out, -rib.hangs],
			] as const
		).map(([x, off]) => corner(n, [x, rib.y + ny * off, rib.z + nz * off]));
	});
	for (let i = 0; i + 1 < rows.length; i++)
		for (let k = 0; k < 4; k++)
			n.faces.push({
				v: [
					rows[i]![k + 1]!,
					rows[i + 1]![k + 1]!,
					rows[i + 1]![k]!,
					rows[i]![k]!,
				],
				panel: "wing.",
				cell: { patch: "wing", c: i, l: 3 - k, side: "" },
			});
	const own = smoothedOf(n, detail);
	skinOf(own, add, () => stuff, undefined, "dark", `${name} `);
	return own;
}
