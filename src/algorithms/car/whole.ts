/** A car out of its values: the skin, cut into panels, and what sits on it, in it and under it. */
import { randomOf } from "../random";
import type { Solid } from "../solid";
import { add, cross, mix, scale, smooth, sub, unit, type V } from "../vector";
import { hulled, K, type Hull } from "./body";
import { mirrored, smoothed, type Fine } from "./cage";
import { bumpersOn, extrasOn } from "./extras";
import { framed, type Paint } from "./frame";
import { inside } from "./inside";
import type { Joined, Part, StuffName } from "./kit";
import { loaded } from "./load";
import { inlaid } from "./inlay";
import { lidOf } from "./lamps";
import { noseOn } from "./nose";
import { box, cut, put, quad, sheets } from "./panels";
import { sidesOn } from "./sides";
import { anchorsOf, carPanels, jointOf, stuffOf } from "./skin";
import { tailOn } from "./tail";
import { openingOf, shelled, underneath } from "./under";
import { measured, wheelsOn } from "./fittings";

export type Car = {
	parts: Part[];
	joints: Joined[];
	/** Its colour, for whoever draws it. */
	paint: Paint;
	/** What was asked for and had to give way. */
	told: string[];
	faces: number;
	/** How wide, high and long it is, without its mirrors. */
	size: V;
};

export function skinned(
	given: Readonly<Record<string, unknown>> = {},
	seed = 0,
	detail = 2,
): Car {
	const f = framed(given, detail < 1);
	const { v } = f;
	const chance = randomOf(seed, 77);
	const parts: Part[] = [];
	const joints: Joined[] = [];
	const add1 = (name: string, stuff: StuffName, shape: Solid, on?: string) => {
		if (shape.index.length)
			parts.push({ name, stuff, shape, ...(on && { on }) });
	};

	const wall = {
		from: f.zf,
		to: f.end,
		arches: f.loaded ? [f.front] : [f.front, f.rear],
		bows: [f.bow, f.loaded ? 0.02 : f.tailBow] as const,
	};
	const hull = hulled(
		f,
		{ ...wall, anchors: anchorsOf(f, wall) },
		"wall",
		(h) => carPanels(f, h),
		"car",
	);
	const whole = mirrored(hull.net);
	const fine = smoothed(whole, detail);
	const find = sheets(fine);
	const has = (name: string) => hull.columns.some((c) => c.name === name);
	const [A, D] = [hull.at("A"), hull.at("D")];
	const last = hull.count - K;

	// Doors, bonnet and lid turn: each about its own edge.
	const d0 = has("door") ? hull.at("door") : A;
	const b = has("B") ? hull.at("B") : D;
	const placeOf = (c: number) =>
		fine.at[
			whole.faces.find(
				({ cell }) =>
					cell.patch === "wall" &&
					cell.side === "L" &&
					cell.c === c &&
					cell.l === 3,
			)!.v[0]
		]!;
	const moves = (panel: string): string | undefined => {
		const m = /^(door|glass)([12])\.([LR])$/.exec(panel);
		if (m) return `door${m[2]}.${m[3]}`;
		return panel === "bonnet"
			? "bonnet"
			: panel === "lid" || panel === "lidglass"
				? "lid"
				: undefined;
	};
	for (const [name, c] of [
		["door1", d0],
		["door2", b],
	] as const) {
		if (name === "door2" && !(has("C") && has("B"))) continue;
		const p = placeOf(c);
		// (On a rail along its side it goes back, and out a little.)
		const slides = name === "door2" && v.slide === "rail";
		for (const s of [1, -1])
			joints.push({
				name: `${name}.${s > 0 ? "L" : "R"}`,
				at: [s * (p[0] - 0.02), p[1], p[2] - 0.02],
				...(slides
					? { about: unit([s * 0.11, 0, -1]), most: 0.72, slides }
					: { about: [0, -s, 0] as const, most: 1.05 }),
			});
	}
	if (v.lamp === "hidden" && A > K) {
		const { at, most } = lidOf(find, A - K);
		joints.push({ name: "lamps", at, about: [-1, 0, 0], most });
	}
	if (A > K)
		joints.push({
			name: "bonnet",
			at: [0, f.belt + 0.02, f.a + 0.1],
			about: [-1, 0, 0],
			most: 0.95,
		});
	if (!f.loaded)
		joints.push({
			name: "lid",
			at: f.boot
				? [0, f.top(f.d) + 0.02, f.d - 0.06]
				: [0, f.high - 0.04, f.roof.d + 0.04],
			about: [1, 0, 0],
			most: f.boot ? 1.1 : 1.25,
		});

	/** Cuts a skin into its panels, and gives what lets things into them. */
	const skins = (own: Fine, prefix = "") => {
		const cuts = [...cut(own, jointOf).values()];
		for (const { panel, skin, seam } of cuts) {
			add1(prefix + panel, stuffOf(f, panel), skin, moves(panel));
			add1(`${prefix + panel} seam`, "dark", seam, moves(panel));
		}
		return inlaid(
			own,
			cuts.map(({ skin }) => skin),
			cuts.map(({ seam }) => seam),
		);
	};
	const open = skins(fine);
	// What is seen of the skin from inside
	const inner = box();
	// (Its faces are those of the first step, and their corners where the last step has them: the first ones keep their numbers.)
	const rough = smoothed(whole, Math.min(1, detail));
	/** Whether there is room for a second skin so far inside: where the first one turns more sharply than that, there is not. */
	const roomy = (q: readonly number[], off: number) => {
		const turned = (own: readonly V[]) =>
			cross(sub(own[2]!, own[0]!), sub(own[3]!, own[1]!));
		const [was, now] = [
			turned(q.map((i) => fine.at[i]!)),
			turned(q.map((i) => add(fine.at[i]!, fine.look[i]!, -off))),
		];
		return was[0] * now[0] + was[1] * now[1] + was[2] * now[2] > 0;
	};
	/** How far inside a corner has to lie at least, where the skin is hollow between it and the next ones. (A step makes four faces of each, in their order.) */
	const least = new Float32Array(rough.at.length);
	const each = fine.faces.length / rough.faces.length;
	for (const [
		i,
		{
			v: q,
			uv: [o, u, , w],
		},
	] of rough.faces.entries()) {
		const [du, dw] = [
			[u![0] - o![0], u![1] - o![1]],
			[w![0] - o![0], w![1] - o![1]],
		] as [[number, number], [number, number]];
		let off = 0.012;
		// How far down its four corners have to go until every corner of the skin above it is outside.
		for (let turn = 0; turn < 5; turn++) {
			const four = q.map((k) => add(fine.at[k]!, fine.look[k]!, -off)) as [
				V,
				V,
				V,
				V,
			];
			let short = 0;
			for (let k = i * each; k < (i + 1) * each; k++)
				for (const [n, p] of fine.faces[k]!.v.entries()) {
					const [a, b] = fine.faces[k]!.uv[n]!;
					const s =
						((a - o![0]) * du[0] + (b - o![1]) * du[1]) /
						(du[0] ** 2 + du[1] ** 2);
					const t =
						((a - o![0]) * dw[0] + (b - o![1]) * dw[1]) /
						(dw[0] ** 2 + dw[1] ** 2);
					const at = add(
						add(scale(four[0], (1 - s) * (1 - t)), scale(four[1], s * (1 - t))),
						add(scale(four[2], s * t), scale(four[3], (1 - s) * t)),
					);
					const d = sub(at, fine.at[p]!);
					const l = fine.look[p]!;
					short = Math.max(
						short,
						d[0] * l[0] + d[1] * l[1] + d[2] * l[2] + 0.005,
					);
				}
			if (short <= 0) break;
			off += short * 1.15;
		}
		for (const k of q) least[k] = Math.max(least[k]!, off);
	}
	const behind = f.loaded
		? 99
		: hull.columns.findIndex((c) => c.b >= 4 - 1e-6) + K - 1;
	/** Round the nose, the wheels and the tail the skin turns too sharply for a second one inside it. There it is dark behind: the same faces, turned round. */
	const ended = (cell: Hull["net"]["faces"][number]["cell"]) =>
		cell.patch === "wall"
			? cell.c < d0 || cell.c >= behind - 1
			: cell.patch === "cabin" && cell.l === 0;
	const back = box();
	const known = new Map<number, number>();
	// (Seen only from inside, it does with the faces of the first step.)
	for (const { v: q, root } of rough.faces) {
		const { panel, cell } = whole.faces[root]!;
		if (!ended(cell) || /glass|screen/.test(panel) || moves(panel)) continue;
		const [p0, p1, p2, p3] = q.map(
			(i) =>
				known.get(i) ??
				(known.set(i, put(back, fine.at[i]!, scale(fine.look[i]!, -1))),
				known.get(i)!),
		) as [number, number, number, number];
		quad(back, p0, p3, p2, p1);
	}
	add1("backs", "trim", back);
	for (const { v: q, root } of rough.faces) {
		const { panel, cell } = whole.faces[root]!;
		if (
			/glass|screen/.test(panel) ||
			cell.patch === "bonnet" ||
			cell.patch === "lid" ||
			cell.patch === "ledge" ||
			moves(panel)
		)
			continue;
		if (ended(cell)) continue;
		const off = cell.patch === "wall" && cell.l < 2 ? 0.03 : 0.055;
		// (A face so narrow turns over before it is inside.)
		if (
			Math.min(
				...q.map((i, k) =>
					Math.hypot(...sub(fine.at[i]!, fine.at[q[(k + 1) % 4]!]!)),
				),
			) < 0.035
		)
			continue;
		const at = q.map((i) =>
			add(fine.at[i]!, fine.look[i]!, -Math.max(off, least[i]!)),
		);
		if (
			!roomy(q, off) ||
			at.some((p) =>
				wall.arches.some(
					(w) => Math.hypot(p[1] - w.y, p[2] - w.z) < w.r + 0.02,
				),
			)
		)
			continue;
		const [p0, p1, p2, p3] = q.map((i, k) =>
			put(inner, at[k]!, scale(fine.look[i]!, -1)),
		) as [number, number, number, number];
		quad(inner, p0, p3, p2, p1);
	}
	add1("lining", "dark", inner);
	// The lids are seen from below when they are open.
	for (const lid of ["bonnet", "lid"] as const) {
		const under = box();
		for (const { v: q, root } of rough.faces) {
			if (whole.faces[root]!.panel !== lid) continue;
			if (!roomy(q, 0.018)) continue;
			const [p0, p1, p2, p3] = q.map((i) =>
				put(
					under,
					add(fine.at[i]!, fine.look[i]!, -0.018),
					scale(fine.look[i]!, -1),
				),
			) as [number, number, number, number];
			quad(under, p0, p3, p2, p1);
		}
		add1(`${lid} lining`, "trim", under, lid);
	}
	for (const side of ["L", "R"] as const)
		for (const door of ["door1.", "door2."]) {
			const pad = box();
			for (const { v: q, root } of rough.faces) {
				if (whole.faces[root]!.panel !== door + side) continue;
				const [p0, p1, p2, p3] = q.map((i) =>
					put(
						pad,
						add(fine.at[i]!, fine.look[i]!, -0.05),
						scale(fine.look[i]!, -1),
					),
				) as [number, number, number, number];
				quad(pad, p0, p3, p2, p1);
			}
			add1(`${door + side} lining`, "seat", pad, door + side);
		}

	noseOn(f, hull, find, open, add1, chance);
	sidesOn(f, hull, find, add1, { d0, b });
	if (!f.loaded) tailOn(f, hull, find, open, add1, last);
	bumpersOn(f, hull, find, add1);
	extrasOn(f, hull, find, open, add1);
	underneath(f, add1);
	for (const [k, arch] of wall.arches.entries())
		for (const [i, shape] of shelled(
			find("wall", ...openingOf(hull, 2 * k + 1)),
			arch,
			f.half - 0.4,
		).entries())
			add1(`${i ? "lips" : "wells"} ${k ? "rear" : "front"}`, "dark", shape);
	inside(f, add1);
	loaded(f, add1, skins, detail);
	if (v.load === "dump")
		joints.push({
			name: "bed",
			at: [0, f.wheel * 2 + 0.08, f.zr + 0.32],
			about: [-1, 0, 0],
			most: 0.9,
		});

	// Its wheels
	const wide =
		mix(0.175, 0.27, smooth(1.2, 0.5, v.high / v.wide)) +
		smooth(0.68, 0.95, f.wheel * 2) * 0.05;
	const heavy = v.load !== "none" && v.load !== "bed";
	const share =
		v.wheel === "steel"
			? heavy
				? 0.58
				: 0.6
			: mix(0.62, 0.74, smooth(1.75, 1.2, v.high));
	const out = f.half - (heavy ? 0.075 : 0.022) - wide / 2;
	for (const [name, z, twin] of [
		["front", f.front.z, false] as const,
		...f.axles.map((z, i) => [i ? `rear${i + 1}` : "rear", z, heavy] as const),
	])
		wheelsOn(add1, joints, name, {
			kind: v.wheel,
			round: f.wheel,
			wide: wide * (twin ? 0.9 : 1),
			share,
			twin,
			out,
			z,
			detail,
		});
	const { faces, size } = measured(parts);
	return { parts, joints, paint: v.paint, told: f.told, faces, size };
}
