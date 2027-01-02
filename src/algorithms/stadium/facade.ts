/** What the outer walls have when one stands before them: bars in the glass, blades, frames round windows, leaves of ivy. */
import { randomOf } from "../random";
import type { Mesh } from "../mesh";
import type { V } from "../vector";
import { facing, type Of, toned, type Writer } from "../venue/writer";
import { Writer as Pen } from "../venue/writer";
import type { Building } from "./building";
import { partings } from "./decks";
import { gateShape, stallShape } from "./gate";
import type { Many } from "./index";
import { iron, outsideOf } from "./looks";
import type { Ring } from "./ring";
import { DOCK } from "./stands";
import { bar, type Span } from "./strips";
import type { StadiumAsked } from "./values";

/** A part of a wall: how far out it is, its foot, its floors and how high each is. */
export type Wall = {
	span: Span;
	outer: number;
	ground: number;
	each: number;
	many: number;
};

/** Upright bars, blades or a cornice on a part of the outer wall. */
export function dressed(
	out: Writer,
	asked: StadiumAsked,
	ring: Ring,
	{ span, outer, ground, each, many }: Wall,
) {
	const { wall, band, post } = outsideOf(asked);
	const top = ground + each * many;
	if (asked.finish === "steel") {
		// (Each bay of 9 m has six panes side by side and two one over the other.)
		for (const u of partings(ring, span, outer, 1.5).slice(1, -1)) {
			const { at, out: way } = ring.at(u, outer - 0.1);
			out.block(
				{ at: [at[0], ground + each, at[1]], turn: facing(way) },
				[-0.035, 0, 0],
				[0.035, top - ground - each, 0.16],
				toned(post, 1.1),
				"dtb",
			);
		}
		for (let k = 1; k < many; k++)
			bar(
				out,
				ring,
				span,
				[outer - 0.1, ground + (k + 0.44) * each],
				[outer - 0.01, ground + (k + 0.44) * each + 0.07],
				toned(post, 1.1),
				"ie",
			);
	}
	if (asked.finish === "white")
		for (let k = 1; k <= many; k++)
			for (const t of [0.17, 0.51])
				bar(
					out,
					ring,
					span,
					[outer + 0.28, ground + k * each - 0.32 - t * each],
					[outer + 0.36, ground + k * each - 0.1 - t * each],
					toned(wall, 0.95),
					"e",
				);
	if (asked.finish === "concrete")
		for (let k = 1; k <= many; k++) {
			// A rail on the wall of each floor, and the joints of its slabs.
			const y = ground + k * each;
			bar(
				out,
				ring,
				span,
				[outer - 0.06, y + 0.2],
				[outer, y + 0.26],
				iron,
				"e",
			);
			for (const u of partings(ring, span, outer, 3).slice(1, -1)) {
				const { at, out: way } = ring.at(u, outer + 0.1);
				const where = { at: [at[0], y - 0.9, at[1]] as V, turn: facing(way) };
				out.block(
					where,
					[-0.025, 0, 0],
					[0.025, 0.9, 0.012],
					toned(band, 0.62),
					"btd",
				);
				out.block(where, [-0.025, 0.9, -0.15], [0.025, 1.12, -0.1], iron, "dt");
			}
		}
	if (asked.finish === "brick") {
		for (const [y, h, far] of [
			[top - 0.95, 0.22, 0.14],
			[top - 0.3, 0.32, 0.3],
		] as const)
			bar(out, ring, span, [outer, y], [outer + far, y + h], band, "ie");
		for (const u of partings(ring, span, outer, 0.9).slice(1, -1)) {
			const { at, out: way } = ring.at(u, outer);
			out.block(
				{ at: [at[0], top - 0.55, at[1]], turn: facing(way) },
				[-0.14, 0, 0],
				[0.14, 0.25, 0.2],
				band,
				"btd",
			);
		}
		bar(
			out,
			ring,
			span,
			[outer, ground + each - 0.35],
			[outer + 0.12, ground + each - 0.1],
			band,
			"ie",
		);
	}
}
/** A window's frame, to stand on the wall: its sill, its head, the bars in it. `low` to `high` is the opening. */
function frame(high: number, round: boolean, of: Of, near = true): Mesh {
	const out = new Pen();
	const w = 2.3;
	// (From across the street one sees no more than how it stands out.)
	const but = near ? "" : "lr";
	out.box([-w - 0.15, -0.16, 0], [w + 0.15, 0, 0.22], of, `b${but}`);
	for (const s of [-1, 1])
		out.box(
			[s * (w + 0.06) - 0.09, 0, 0],
			[s * (w + 0.06) + 0.09, high - (round ? 0.9 : 0), 0.12],
			of,
			near ? "db" : s < 0 ? "dbtl" : "dbtr",
		);
	if (round) {
		const p = (a: number, r: number, z: number): V => [
			(w + r) * Math.cos(a),
			high - 0.9 + (0.9 + r) * Math.sin(a),
			z,
		];
		const n = near ? 9 : 6;
		for (let i = 0; i < n; i++) {
			const [a, b] = [(i / n) * Math.PI, ((i + 1) / n) * Math.PI];
			out.face(
				[p(a, 0, 0.12), p(b, 0, 0.12), p(b, 0.26, 0.12), p(a, 0.26, 0.12)],
				[0, 0, 1],
				toned(of, i % 2 ? 1 : 0.93),
			);
			if (!near) continue;
			out.face(
				[p(a, 0.26, 0), p(b, 0.26, 0), p(b, 0.26, 0.12), p(a, 0.26, 0.12)],
				[Math.cos((a + b) / 2), Math.sin((a + b) / 2), 0],
				of,
			);
		}
	} else
		out.box([-w - 0.15, high, 0], [w + 0.15, high + 0.18, 0.2], of, `b${but}`);
	for (const x of [-w / 3, w / 3])
		out.box(
			[x - 0.03, 0, 0.005],
			[x + 0.03, high - (round ? 0.07 : 0), 0.05],
			iron,
			near ? "db" : "dbtlr",
		);
	out.box(
		[-w, high * 0.5 - 0.03, 0.005],
		[w, high * 0.5 + 0.03, 0.045],
		iron,
		near ? "b" : "bdtlr",
	);
	return out.mesh();
}
/** A patch of ivy, two metres across: leaves that hang one over the other, each turned a little. */
function ivy(seed: number, near = true): Mesh {
	const out = new Pen();
	const chance = randomOf(seed, 5);
	// (From afar every third leaf, as large as three.)
	for (let i = 0; i < 26; i++) {
		const [x, y] = [(chance() - 0.5) * 2.1, (chance() - 0.5) * 2];
		const size = (0.16 + chance() * 0.14) * (near ? 1 : 1.68);
		const z = 0.05 + chance() * 0.16;
		const turn = (chance() - 0.5) * 1.6;
		const [c, s] = [Math.cos(turn) * size, Math.sin(turn) * size];
		const tilt = 0.4 + chance() * 0.5;
		const tint = [
			0.24 + chance() * 0.09,
			0.36 + chance() * 0.1,
			0.2 + chance() * 0.05,
		] as const;
		if (!near && i % 3) continue;
		out.face(
			[
				[x + s * 1.3, y - c * 1.3, z + size * tilt],
				[x + c, y + s, z],
				[x - s * 0.8, y + c * 0.8, z - 0.03],
				[x - c, y - s, z + 0.02],
			],
			[0, 0.3, 1],
			["grass", tint],
		);
	}
	return out.mesh();
}
/** All that stands at the walls more than once. */
export function atWalls(
	asked: StadiumAsked,
	ring: Ring,

	{ gates, floors, ground }: Building,
	walls: readonly Wall[],
	seed: number,
): Many[] {
	const many: Many[] = [];
	const add = (
		name: string,
		shape: Mesh,
		at: number[],
		near: number,
		far?: Mesh,
	) => {
		if (at.length)
			many.push({
				name,
				layer: "building",
				shape,
				at: new Float32Array(at),
				near,
				...(far && { far }),
				// (A gate reaches out so far that one sees it from the side too.)
				...(name !== "gate" && { front: true }),
			});
	};
	add(
		"gate",
		gateShape(asked),
		gates
			.filter(({ big }) => big)
			.flatMap(({ at, out, y }) => [
				at[0] + out[0] * 0.42,
				y,
				at[1] + out[1] * 0.42,
				facing(out),
			]),
		70,
		gateShape(asked, false),
	);
	const open = !outsideOf(asked).shut;
	if (open) {
		const stalls: number[] = [];
		for (const { region, y, from, to } of floors) {
			if (to - from < 5 || y - ground < 1) continue;
			for (const u of partings(
				ring,
				[region.from + 6, region.to - 6],
				from,
				21,
			)) {
				const { at, out } = ring.at(u, from + 0.3);
				if (
					region.decks[0]!.holes.some(
						(it) =>
							it.what === "dock" && Math.abs(it.u - u) < it.half + DOCK.wide,
					)
				)
					continue;
				stalls.push(at[0], y, at[1], facing(out));
			}
		}
		add("stall", stallShape(), stalls, 160);
	}
	if (asked.finish === "brick" || asked.finish === "ivy") {
		const round = asked.finish === "brick";
		const byHigh = new Map<string, number[]>();
		for (const { span, outer, ground: foot, each, many: n } of walls) {
			const us = partings(ring, span, outer, 9);
			for (let i = 1; i < us.length; i++) {
				const u = (us[i - 1]! + us[i]!) / 2;
				const { at, out } = ring.at(u, outer + 0.04);
				for (let k = 0; k < n; k++) {
					const [low, high] = [
						foot + k * each + (k ? 1 : 0.1),
						foot + (k + 1) * each - 1,
					];
					if (high - low < 1.3) continue;
					const key = (high - low).toFixed(2);
					const list = byHigh.get(key) ?? [];
					byHigh.set(key, list);
					list.push(at[0], low, at[1], facing(out));
				}
			}
		}
		const { band } = outsideOf(asked);
		for (const [high, at] of byHigh)
			add(
				`frame-${high}`,
				frame(Number(high), round, band),
				at,
				60,
				frame(Number(high), round, band, false),
			);
	}
	if (asked.finish === "ivy") {
		const chance = randomOf(seed, 13);
		const lists: number[][] = [[], [], []];
		for (const { span, outer, ground: foot, each, many: n } of walls)
			for (const u of partings(ring, span, outer, 1.9)) {
				const { at, out } = ring.at(u, outer + 0.02);
				for (let y = foot + 0.9; y < foot + n * each - 0.4; y += 1.7) {
					// (Not over the windows: they lie in the middle of each bay of 9 m, and in the middle of each floor.)
					const t = (((ring.between(span[0], u, outer) / 9) % 1) + 1) % 1;
					const h = ((y - foot) / each) % 1;
					if (Math.abs(t - 0.5) < 0.3 && h > 0.08 && h < 0.86) continue;
					lists[Math.floor(chance() * 3)]!.push(
						at[0],
						y + (chance() - 0.5) * 0.5,
						at[1],
						facing(out),
					);
				}
			}
		for (const [k, at] of lists.entries())
			add(`ivy-${k}`, ivy(k + 1), at, 45, ivy(k + 1, false));
	}
	return many;
}
