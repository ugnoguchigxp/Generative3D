/** The ground, the walls with what they are faced with, the doors in them, and what hangs overhead. */
import { hash } from "../random";
import { clamp, mix } from "../vector";
import { stripAt } from "./band";
import { lit, type Palette } from "./looks";
import { cut, type P } from "./outline";
import type { VenuePlan } from "./plan";
import { facing, type Of, toned, type Where, type Writer } from "./writer";

const share = (...keys: number[]) => (hash(...keys) % 1000) / 1000;

/** The ground of the room, with a hole where the pit is. */
export function ground(
	out: Writer,
	plan: VenuePlan,
	look: Palette,
	hole?: readonly P[],
) {
	const from = plan.asked.frame === "proscenium" ? plan.front : -0.05;
	const shape = cut(plan.walls.corners, [0, from], [0, -1]);
	out.level(hole ? [shape, hole] : [shape], 0, true, look.floor);
}

/** Every stretch of wall that one sees from the room, `out` the way out of it. */
type Stretch = { a: P; b: P; out: P };
function stretches(plan: VenuePlan): Stretch[] {
	const { walls, asked, front, around, floor } = plan;
	const opening = asked.frame === "proscenium";
	const all: Stretch[] = [];
	const { corners } = walls;
	const open = opening || !(around || floor?.closed);
	for (let i = 0; i < corners.length; i++) {
		let [a, b] = [corners[i]!, corners[(i + 1) % corners.length]!];
		// Before an opening, and beside a stage in a recess, something else stands.
		if (Math.abs(a[1] - front) < 1e-6 && Math.abs(b[1] - front) < 1e-6 && open)
			continue;
		if (!opening && open) {
			if (a[1] <= 0 && b[1] <= 0) continue;
			const at = (p: P, q: P): P => [mix(p[0], q[0], -p[1] / (q[1] - p[1])), 0];
			if (a[1] < 0) a = at(a, b);
			if (b[1] < 0) b = at(b, a);
		}
		const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
		if (long < 1e-4) continue;
		all.push({ a, b, out: [(b[1] - a[1]) / long, -(b[0] - a[0]) / long] });
	}
	if (!opening && open) {
		// The recess that the stage lies in.
		const [left, right, far, near] = plan.deck as [P, P, P, P];
		const half = walls.half(0);
		if (half - right[0] > 0.02) {
			all.push({ a: [half, 0], b: right, out: [0, -1] });
			all.push({ a: left, b: [-half, 0], out: [0, -1] });
		}
		const side = (a: P, b: P): Stretch => {
			const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
			return { a, b, out: [(b[1] - a[1]) / long, -(b[0] - a[0]) / long] };
		};
		all.push(side(far, right), side(near, far), side(left, near));
	}
	return all;
}

/** The walls, faced as their finish has it; behind raised floors there is nothing to see. */
export function walls(out: Writer, plan: VenuePlan, look: Palette) {
	const { asked, high, doors } = plan;
	const way = doors.find((d) => d.open);
	stretches(plan).forEach(({ a, b, out: o }, n) => {
		const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
		const d: P = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
		const p = (u: number): P => [a[0] + d[0] * u, a[1] + d[1] * u];
		const into: P = [-o[0], -o[1]];
		const inRecess =
			asked.frame === "open" &&
			!plan.around &&
			!plan.floor?.closed &&
			(a[1] < -0.01 || b[1] < -0.01);
		const foot = inRecess ? asked.stageHigh : 0;
		// Where the way in from the street is, the wall is left out.
		const hole =
			way &&
			Math.abs((way.at[0] - a[0]) * o[0] + (way.at[2] - a[1]) * o[1]) < 0.02 &&
			way.into[0] * into[0] + way.into[1] * into[1] > 0.99
				? (way.at[0] - a[0]) * d[0] + (way.at[2] - a[1]) * d[1]
				: undefined;
		const sheet = (u0: number, u1: number, y0: number, y1: number) =>
			u1 - u0 > 0.001 && out.sheet(p(u0), p(u1), [y0, y1], into, look.wall);
		if (hole === undefined || !way) sheet(0, long, foot, high);
		else {
			const [l, r] = [hole - way.wide / 2, hole + way.wide / 2];
			sheet(0, l, 0, high);
			sheet(r, long, 0, high);
			sheet(l, r, way.at[1] + way.high, high);
		}
		/** Whether something is faced there: no door, and not all of it behind a floor. */
		const free = (u0: number, u1: number, y0: number, y1: number) => {
			const [x, z] = p((u0 + u1) / 2);
			for (const door of doors) {
				const [dx, dz] = [door.at[0] - x, door.at[2] - z];
				if (Math.abs(dx * o[0] + dz * o[1]) > 0.3) continue;
				if (
					Math.abs(dx * d[0] + dz * d[1]) < (u1 - u0 + door.wide) / 2 + 0.14 &&
					y0 < door.at[1] + door.high + 0.45 &&
					y1 > door.at[1] - 0.05
				)
					return false;
			}
			if (plan.floor) {
				const on = stripAt(plan.floor, [x - o[0] * 0.05, z - o[1] * 0.05]);
				if (on && y1 < on.y + 0.02) return false;
			}
			return true;
		};
		/** A panel that stands `deep` out from the wall. */
		const panel = (
			u0: number,
			u1: number,
			y0: number,
			y1: number,
			deep: number,
			of: Of,
		) => {
			const where: Where = {
				at: [...p0(p((u0 + u1) / 2))],
				turn: facing(into),
			};
			const half = (u1 - u0) / 2;
			out.block(where, [-half, y0, 0], [half, y1, deep], of, "b");
		};
		facings[asked.finish]({
			long,
			foot,
			high,
			n,
			look,
			panel,
			free,
			seed: plan.seed,
		});
	});
}
const p0 = ([x, z]: P): [number, number, number] => [x, 0, z];
type Facing = (own: {
	long: number;
	foot: number;
	high: number;
	n: number;
	seed: number;
	look: Palette;
	panel: (
		u0: number,
		u1: number,
		y0: number,
		y1: number,
		deep: number,
		of: Of,
	) => void;
	free: (u0: number, u1: number, y0: number, y1: number) => boolean;
}) => void;
/** So many of a breadth near `each` in a length. */
const shared = (long: number, each: number) => {
	const many = Math.max(1, Math.round(long / each));
	return { many, each: long / many };
};
const facings: Record<VenuePlan["asked"]["finish"], Facing> = {
	black({ long, foot, high, n, seed, look, panel, free }) {
		// Dark pads against the echo, with gaps between them, and a rail at the foot.
		const wide = shared(long, high > 6 ? 2.4 : 1.2);
		const tall = shared(high - foot - 1.1, high > 6 ? 2.4 : 0.9);
		for (let i = 0; i < wide.many; i++)
			for (let j = 0; j < tall.many; j++) {
				const [u, y] = [i * wide.each, foot + 1 + j * tall.each];
				if (share(seed, n, i, j) < 0.2) continue;
				if (free(u, u + wide.each, y, y + tall.each))
					panel(
						u + 0.05,
						u + wide.each - 0.05,
						y + 0.05,
						y + tall.each - 0.05,
						0.05,
						toned(look.other, 0.85 + 0.45 * share(seed, n, i, j, 2)),
					);
			}
		for (let i = 0; i < wide.many; i++)
			if (free(i * wide.each, (i + 1) * wide.each, foot, foot + 0.9))
				panel(
					i * wide.each,
					(i + 1) * wide.each,
					foot + 0.82,
					foot + 0.9,
					0.03,
					look.trim,
				);
	},
	brick({ long, foot, high, n, seed, look, panel, free }) {
		// (In a large room the bricks are larger, so that there are not too many to draw.)
		const big = Math.max(1, Math.sqrt((long * high) / 28));
		const [wide, tall] = [
			shared(long, 0.215 * big),
			shared(high - foot, 0.075 * big),
		];
		for (let j = 0; j < tall.many; j++)
			for (let i = -1; i < wide.many; i++) {
				const from = Math.max(0, (i + (j % 2 ? 0.5 : 1)) * wide.each);
				const to = Math.min(long, (i + (j % 2 ? 1.5 : 2)) * wide.each);
				if (to - from < 0.03) continue;
				const y = foot + j * tall.each;
				if (!free(from, to, y, y + tall.each)) continue;
				const s = share(seed, n, i, j);
				panel(
					from + 0.006,
					to - 0.006,
					y + 0.006,
					y + tall.each - 0.006,
					0.012 + 0.01 * s,
					toned(
						s < 0.25 ? look.other : look.wall,
						0.78 + 0.45 * share(seed, n, i, j, 3),
					),
				);
			}
	},
	wood({ long, foot, high, n, seed, look, panel, free }) {
		// Upright boards of several breadths and depths: what lies uneven scatters the sound.
		let u = 0;
		for (let i = 0; u < long - 0.02; i++) {
			const wide = Math.min(long - u, 0.55 + 0.9 * share(seed, n, i));
			const tall = shared(high - foot, 3.2);
			for (let j = 0; j < tall.many; j++) {
				const y = foot + j * tall.each;
				const s = share(seed, n, i, j, 5);
				if (free(u, u + wide, y, y + tall.each))
					panel(
						u + 0.015,
						u + wide - 0.015,
						y + 0.015,
						y + tall.each - 0.015,
						0.05 + 0.16 * s,
						toned(
							s < 0.35 ? look.other : look.wall,
							0.86 + 0.26 * share(seed, n, i, j),
						),
					);
			}
			u += wide;
		}
	},
	white({ long, foot, high, n, seed, look, panel, free }) {
		// Wood as high as a door and a half, over it plaster in shallow waves.
		const wide = shared(long, 1.5);
		const tall = shared(high - foot - 0.1, 2.9);
		for (let i = 0; i < wide.many; i++)
			for (let j = 0; j < tall.many; j++) {
				const [u, y] = [i * wide.each, foot + j * tall.each];
				if (!free(u, u + wide.each, y, y + tall.each)) continue;
				if (!j)
					panel(
						u + 0.01,
						u + wide.each - 0.01,
						y,
						y + tall.each - 0.08,
						0.07,
						toned(look.other, 0.9 + 0.2 * share(seed, n, i)),
					);
				else
					for (let k = 0; k < 3; k++)
						panel(
							u + (k * wide.each) / 3,
							u + ((k + 1) * wide.each) / 3,
							y,
							y + tall.each - 0.05,
							0.05 + (0.09 * ((k + i + j) % 3)) / 2,
							toned(look.wall, 0.95 + 0.08 * share(seed, n, i, j)),
						);
			}
	},
	gilt({ long, foot, high, look, panel, free }) {
		const wide = shared(long, 1.9);
		if (long < 1.2) return;
		for (let i = 0; i <= wide.many; i++) {
			const u = clamp(i * wide.each, 0.16, long - 0.16);
			if (free(u - 0.16, u + 0.16, foot, high)) {
				panel(u - 0.16, u + 0.16, foot, high - 0.4, 0.09, look.other);
				panel(u - 0.22, u + 0.22, high - 0.75, high - 0.4, 0.15, look.trim);
			}
		}
		for (const y of [0.95, high - 0.4])
			if (free(0, long, y, y + 0.1))
				panel(0, long, y, y + 0.12, 0.12, look.trim);
	},
	concrete({ long, foot, high, n, seed, look, panel, free }) {
		const [wide, tall] = [shared(long, 1.8), shared(high - foot, 0.9)];
		for (let i = 0; i < wide.many; i++)
			for (let j = 0; j < tall.many; j++) {
				const [u, y] = [i * wide.each, foot + j * tall.each];
				if (free(u, u + wide.each, y, y + tall.each))
					panel(
						u + 0.012,
						u + wide.each - 0.012,
						y + 0.012,
						y + tall.each - 0.012,
						0.02,
						toned(look.wall, 0.88 + 0.2 * share(seed, n, i, j)),
					);
			}
	},
};

/** The doors, shut: two leaves in a frame, a bar to push, a lit sign over them. */
export function drawDoors(out: Writer, plan: VenuePlan, look: Palette) {
	for (const { at, into, wide, high, open, to, shutter } of plan.doors) {
		const where: Where = { at, turn: facing(into) };
		const half = wide / 2;
		if (shutter) {
			// Slats that roll up into a box over it, between two rails.
			const slats = Math.round(high / 0.11);
			for (let i = 0; i < slats; i++)
				out.block(
					where,
					[-half, (i * high) / slats, 0],
					[half, ((i + 0.86) * high) / slats, 0.22 + 0.02 * (i % 2)],
					["metal", [0.42, 0.43, 0.44]],
					"b",
				);
			for (const s of [-1, 1])
				out.block(
					where,
					[s * (half + 0.06) - 0.06, 0, 0],
					[s * (half + 0.06) + 0.06, high, 0.28],
					["metal", [0.6, 0.52, 0.24]],
					"b",
				);
			out.block(
				where,
				[-half - 0.15, high, 0],
				[half + 0.15, high + 0.42, 0.5],
				["metal", [0.34, 0.35, 0.36]],
				"b",
			);
			continue;
		}
		const [x, y] = [half + 0.09, high + 0.09];
		out.block(where, [-x, 0, -0.02], [-half, y, 0.26], look.trim, "bd");
		out.block(where, [half, 0, -0.02], [x, y, 0.26], look.trim, "bd");
		out.block(where, [-half, high, -0.02], [half, y, 0.26], look.trim, "b");
		if (!open) {
			const leaves = wide > 1.15 ? 2 : 1;
			for (let k = 0; k < leaves; k++) {
				const [l, r] = [
					-half + (k * wide) / leaves + 0.01,
					-half + ((k + 1) * wide) / leaves - 0.01,
				];
				out.block(where, [l, 0.01, 0], [r, high, 0.2], look.door, "bd");
				const inner = k === 0 ? r : l;
				const s = k === 0 && leaves === 2 ? -1 : 1;
				const [p, q] = [inner + s * 0.1, inner + s * (wide / leaves - 0.14)];
				out.block(
					where,
					[Math.min(p, q), 0.98, 0.2],
					[Math.max(p, q), 1.04, 0.25],
					look.trim,
					"b",
				);
			}
		}
		if (to !== "backstage")
			out.block(
				where,
				[-0.2, high + 0.13, 0.03],
				[0.2, high + 0.3, 0.29],
				lit.exit,
				"b",
			);
	}
}

/** A round lamp set into a ceiling. */
export const pot = (out: Writer, x: number, y: number, z: number, r = 0.11) =>
	out.rod([x, y + 0.02, z], [x, y - 0.02, z], r, lit.warm, 8);

export type Hung = { lamps: P[]; y: number };
/** The ceiling, of its own sort. Gives back where its lamps are. */
export function ceiling(out: Writer, plan: VenuePlan, look: Palette): Hung {
	const { asked, walls: room, high, front } = plan;
	const { long, stageHigh, openHigh, stageWide, stageDeep } = asked;
	const opening = asked.frame === "proscenium";
	const recess = !opening && !plan.around && !plan.floor?.closed;
	const shape = recess ? cut(room.corners, [0, 0], [0, -1]) : room.corners;
	const lamps: P[] = [];
	const inner = (x: number, z: number, by = 0.6) => room.depth(x, z) > by;
	if (recess) out.level([plan.deck], high, false, look.ceiling);
	const from = recess ? 0 : front;
	/** Bars from wall to wall, and along the room. */
	const beams = (each: number, deep: number, wide: number, of: Of) => {
		const n = shared(long - from, each);
		for (let i = 1; i < n.many; i++) {
			const z = from + i * n.each;
			const x = room.half(z);
			out.box(
				[-x, high - deep, z - wide / 2],
				[x, high, z + wide / 2],
				of,
				"tlr",
			);
		}
		return n;
	};
	switch (asked.ceiling) {
		case "rig": {
			out.level([shape], high, false, look.ceiling);
			const big = high > 6;
			beams(
				big ? 5 : 2.6,
				big ? 0.6 : 0.22,
				big ? 0.3 : 0.18,
				toned(look.ceiling, 1.25),
			);
			// A duct for the air along each side, and pipes.
			const r = big ? 0.45 : 0.16;
			for (const s of [-1, 1]) {
				if (s > 0 && !big) continue;
				const x = s * (room.half(long * 0.4) * 0.72);
				const y = high - r - (big ? 0.65 : 0.24);
				out.rod([x, y, big ? 3 : 0.6], [x, y, long - 0.3], r, look.hung, 12);
				for (let z = big ? 4 : 1.6; z < long - 0.8; z += 1.9)
					out.rod(
						[x, y, z],
						[x, y, z + 0.06],
						r + 0.02,
						toned(look.hung, 0.8),
						12,
					);
			}
			for (const x of [0.35, 0.5])
				out.rod(
					[x * room.half(1), high - 0.1, 0.2],
					[x * room.half(1), high - 0.1, long - 0.1],
					0.03,
					toned(look.hung, 1.3),
					6,
				);
			const n = shared(long, big ? 6 : 2.6);
			for (let i = 0; i < n.many; i++)
				for (const s of big ? [-0.5, 0, 0.5] : [-0.35, 0.35])
					lamps.push([s * room.half(1), (i + 0.5) * n.each]);
			return { lamps, y: high - (big ? 0.6 : 0.24) };
		}
		case "coffer": {
			out.level([shape], high, false, look.ceiling);
			const n = beams(2.6, 0.5, 0.42, look.hung);
			const w = shared(asked.wide, 2.6);
			for (let i = 1; i < w.many; i++) {
				const x = -asked.wide / 2 + i * w.each;
				const reach = room.reach(x, (from + long) / 2, [0, 1]);
				const back = room.reach(x, (from + long) / 2, [0, -1]);
				const middle = (from + long) / 2;
				out.box(
					[x - 0.16, high - 0.42, Math.max(from, middle - back)],
					[x + 0.16, high, middle + reach],
					look.hung,
					"tfb",
				);
			}
			for (let i = 0; i < n.many; i++)
				for (let j = 0; j < w.many; j++) {
					const [x, z] = [
						-asked.wide / 2 + (j + 0.5) * w.each,
						from + (i + 0.5) * n.each,
					];
					if (!inner(x, z)) continue;
					lamps.push([x, z]);
					pot(out, x, high, z, 0.16);
				}
			return { lamps, y: high };
		}
		case "waves": {
			out.level([shape], high, false, toned(look.ceiling, 0.55));
			// Shells one behind the other, the first right over the opening, each throwing the sound further back.
			const start = opening ? front + 0.05 : 0.3;
			const n = shared(long - start - 0.1, 4.6);
			const low = Math.min(
				high - 0.9,
				opening ? stageHigh + openHigh + 1 : high - 1.6,
			);
			for (let i = 0; i < n.many; i++) {
				const t = i / Math.max(1, n.many - 1);
				const y = mix(low, high - 0.6, Math.min(1, t * 1.8));
				const [z0, z1] = [start + i * n.each, start + (i + 1) * n.each + 0.5];
				const steps = 7;
				for (let k = 0; k < steps; k++) {
					const at = (j: number) => {
						const s = j / steps;
						const z = Math.min(long - 0.02, mix(z0, z1, s));
						return {
							z,
							y: y + 0.75 * (s * s - 0.25 * Math.sin(Math.PI * s)),
							x: room.half(z) - 0.02,
						};
					};
					const [a, b] = [at(k), at(k + 1)];
					out.face(
						[
							[-a.x, a.y, a.z],
							[a.x, a.y, a.z],
							[b.x, b.y, b.z],
							[-b.x, b.y, b.z],
						],
						[0, -1, 0],
						look.ceiling,
					);
				}
				const x = room.half(z0) - 0.02;
				if (i)
					out.face(
						[
							[-x, y, z0],
							[x, y, z0],
							[x, y + 1.1, z0],
							[-x, y + 1.1, z0],
						],
						[0, 0, -1],
						look.hung,
					);
				const across = shared(2 * x, 3.2);
				for (let j = 0; j < across.many; j++) {
					const px = -x + (j + 0.5) * across.each;
					const pz = z0 + n.each * 0.45;
					lamps.push([px, pz]);
					pot(out, px, y + 0.02, pz, 0.12);
				}
			}
			return { lamps, y: low };
		}
		case "dome": {
			const middle = (Math.max(from, 0) + long) / 2;
			const ring =
				Math.min(room.half(middle), (long - Math.max(from, 0)) / 2) * 0.62;
			const sides = 40;
			const round = (r: number): P[] =>
				Array.from({ length: sides }, (_, i) => [
					r * Math.cos((i / sides) * 2 * Math.PI),
					middle + r * Math.sin((i / sides) * 2 * Math.PI),
				]);
			out.level([shape, round(ring)], high, false, look.ceiling);
			const tall = Math.min(ring * 0.42, 3.4);
			const rows = 8;
			for (let k = 0; k < rows; k++) {
				const at = (j: number) => ({
					r: ring * Math.cos((j / rows) * (Math.PI / 2)),
					y: high + 0.35 + tall * Math.sin((j / rows) * (Math.PI / 2)),
				});
				const [a, b] = [at(k), at(k + 1)];
				const [p, q] = [round(a.r), round(b.r)];
				for (let i = 0; i < sides; i++) {
					const j = (i + 1) % sides;
					const rib = i % 5 === 0;
					out.face(
						[
							[p[i]![0], a.y, p[i]![1]],
							[p[j]![0], a.y, p[j]![1]],
							[q[j]![0], b.y, q[j]![1]],
							[q[i]![0], b.y, q[i]![1]],
						],
						[-p[i]![0], -1, middle - p[i]![1]],
						rib ? look.trim : toned(look.ceiling, k % 2 ? 0.94 : 1.04),
					);
				}
			}
			// The rim, a wreath of gold with lamps in it.
			for (const [r, y0, y1, of] of [
				[ring, high, high + 0.35, look.trim],
				[ring + 0.35, high - 0.12, high - 0.12, look.trim],
			] as const) {
				const [p, q] = [round(r), round(ring)];
				for (let i = 0; i < sides; i++) {
					const j = (i + 1) % sides;
					if (y0 === y1)
						out.face(
							[
								[p[i]![0], y0, p[i]![1]],
								[p[j]![0], y0, p[j]![1]],
								[q[j]![0], y0, q[j]![1]],
								[q[i]![0], y0, q[i]![1]],
							],
							[0, -1, 0],
							of,
						);
					else
						out.face(
							[
								[p[i]![0], y0 - 0.12, p[i]![1]],
								[p[j]![0], y0 - 0.12, p[j]![1]],
								[p[j]![0], y1, p[j]![1]],
								[p[i]![0], y1, p[i]![1]],
							],
							[-p[i]![0], 0, middle - p[i]![1]],
							of,
						);
					if (y0 === y1)
						out.face(
							[
								[p[i]![0], y0, p[i]![1]],
								[p[j]![0], y0, p[j]![1]],
								[p[j]![0], high, p[j]![1]],
								[p[i]![0], high, p[i]![1]],
							],
							[p[i]![0], 0, p[i]![1] - middle],
							of,
						);
					if (y0 === y1 && i % 2 === 0)
						pot(
							out,
							(p[i]![0] + q[i]![0]) / 2,
							y0,
							(p[i]![1] + q[i]![1]) / 2,
							0.07,
						);
				}
			}
			chandelier(
				out,
				[0, high + 0.35 + tall, middle],
				high - Math.min(3.4, high * 0.17),
				ring * 0.3,
				look,
			);
			lamps.push([0, middle]);
			return { lamps, y: high - Math.min(3.4, high * 0.17) };
		}
		default: {
			out.level([shape], high, false, look.ceiling);
			beams(3.4, 0.6, 0.5, toned(look.ceiling, 0.9));
			// Bowed shields over the stage give the players back what they play; more hang over the room.
			const over = clamp(high * 0.68, stageHigh + 6.5, high - 1.9);
			const [wide, deep] = [stageWide / 3.4, stageDeep / 3];
			const shield = (
				x: number,
				y: number,
				z: number,
				w: number,
				d: number,
			) => {
				const cells = 4;
				const at = (i: number, j: number) => {
					const [s, t] = [i / cells - 0.5, j / cells - 0.5];
					return [x + s * w, y + 1.1 * (s * s + t * t), z + t * d] as const;
				};
				for (let i = 0; i < cells; i++)
					for (let j = 0; j < cells; j++) {
						const four = [
							at(i, j),
							at(i + 1, j),
							at(i + 1, j + 1),
							at(i, j + 1),
						];
						out.face(four, [0, -1, 0], look.hung);
						out.face(
							four.map(([a, b, c]) => [a, b + 0.06, c] as const),
							[0, 1, 0],
							look.hung,
						);
					}
				for (const [i, j] of [
					[0, 0],
					[cells, 0],
					[cells, cells],
					[0, cells],
				] as const) {
					const [a, b, c] = at(i, j);
					out.rod(
						[a, b, c],
						[a, high, c],
						0.012,
						["metal", [0.6, 0.6, 0.6]],
						4,
						false,
					);
				}
			};
			for (let i = -1; i <= 1; i++)
				for (let j = 0; j < 3; j++) {
					const z = -stageDeep + (j + 0.5) * deep;
					const y = over + (2 - j) * 0.35 - Math.abs(i) * 0.25;
					if (
						y < high - 0.6 &&
						inner(Math.abs(i * wide * 1.1) + wide / 2, z, 0.2)
					)
						shield(i * wide * 1.1, y, z, wide, deep * 0.88);
				}
			const n = shared(long - 3, 5.2);
			for (let k = 0; k < n.many; k++)
				for (const s of [-1, 0, 1]) {
					const [x, z] = [s * asked.wide * 0.27, 1.5 + (k + 0.5) * n.each];
					if (inner(Math.abs(x) + asked.wide * 0.12, z))
						shield(
							x,
							high - 1.5 + 0.2 * Math.abs(s),
							z,
							asked.wide * 0.23,
							n.each * 0.72,
						);
					if (inner(x, z)) lamps.push([x, z]);
					if (inner(x, z))
						pot(out, x, high - 1.52 + 0.2 * Math.abs(s), z, 0.13);
				}
			return { lamps, y: high - 1.5 };
		}
	}
}
function chandelier(
	out: Writer,
	from: readonly [number, number, number],
	y: number,
	r: number,
	look: Palette,
) {
	const [x, top, z] = from;
	out.rod([x, y, z], [x, top, z], 0.035, look.trim, 6, false);
	const spin = 24;
	for (const [k, [ring, up]] of (
		[
			[1, 0],
			[0.72, 0.42],
			[0.42, 0.85],
		] as const
	).entries()) {
		const at = (i: number, by = r * ring): [number, number, number] => [
			x + by * Math.cos((i / spin) * 2 * Math.PI),
			y + up,
			z + by * Math.sin((i / spin) * 2 * Math.PI),
		];
		for (let i = 0; i < spin; i++) {
			out.rod(at(i), at(i + 1), 0.035, look.trim, 4, false);
			if (i % (k + 1) === 0) {
				const [a, b, c] = at(i);
				out.rod([a, b, c], [a, b + 0.2, c], [0.055, 0.03], lit.warm, 6);
			}
			if (i % 6 === 0)
				out.rod(at(i), [x, y + up + 0.5, z], 0.018, look.trim, 4, false);
		}
	}
	out.rod([x, y - 0.35, z], [x, y + 0.5, z], [0.03, r * 0.2], look.trim, 10);
}
