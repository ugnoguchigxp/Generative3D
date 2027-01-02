/** What years of nights leave behind: bills on the walls and the pillars, stickers, marks and tape on the floor, cables on the boards. */
import { randomOf } from "../random";
import { mix, type V } from "../vector";
import { stripAt } from "./band";
import type { Palette } from "./looks";
import type { P } from "./outline";
import type { VenuePlan } from "./plan";
import { roomOf } from "./stage";
import { facing, type Of, type Where, type Writer } from "./writer";

type Chance = () => number;
/** Paper of a colour that has faded. */
const paper = (chance: Chance): Of => {
	const base = mix(0.32, 0.84, chance());
	const hue = chance() * 3;
	const own = [0, 1, 2].map(
		(k) =>
			base *
			mix(0.62, 1, Math.min(1, Math.abs(((hue - k + 3) % 3) - 1.5) / 1.5)),
	);
	return ["plaster", [own[0]!, own[1]!, own[2]!]];
};
/** A bill: a sheet, a picture on it that says nothing, and lines where the words would be. */
function bill(
	out: Writer,
	where: Where,
	[w, h]: P,
	off: number,
	chance: Chance,
) {
	const ground = paper(chance);
	const ink = paper(chance);
	out.block(where, [-w / 2, 0, 0], [w / 2, h, off], ground, "b");
	const kind = Math.floor(chance() * 3);
	const at = off + 0.0025;
	const put = (x0: number, x1: number, y0: number, y1: number, of: Of) =>
		out.block(where, [x0 * w, y0 * h, off], [x1 * w, y1 * h, at], of, "blrtd");
	if (kind === 0) put(-0.4, 0.4, 0.38, 0.92, ink);
	else if (kind === 1)
		for (let k = 0; k < 3; k++)
			put(-0.4 + k * 0.28, -0.18 + k * 0.28, 0.42, 0.9 - 0.12 * k, ink);
	else put(-0.5, 0.5, 0.55, 0.8, ink);
	for (let k = 0; k < 3; k++)
		put(-0.4, mix(-0.05, 0.4, chance()), 0.08 + k * 0.09, 0.12 + k * 0.09, [
			"plaster",
			[0.16, 0.15, 0.16],
		]);
}

export function traces(out: Writer, plan: VenuePlan, look: Palette) {
	const { asked, walls, things, doors, seed } = plan;
	const { wear, long, high, stageWide, stageDeep, stageHigh, set, finish } =
		asked;
	if (wear < 0.02) return;
	const chance = randomOf(seed, 23);
	const room = roomOf(plan);
	const top = Math.min(high - 0.35, 2.35);

	// On the walls of the room, thickest towards the back; not where a floor rises, a door is or the bar stands.
	if (
		(finish === "black" || finish === "brick") &&
		asked.plan === "box" &&
		asked.floor !== "fixed"
	) {
		const half = walls.half(1);
		const reach = Math.min(long, 14);
		const many = Math.round(wear * (reach * 2 + half * 2) * 2.4);
		for (let i = 0; i < many; i++) {
			const back = chance() < 0.4;
			const s = chance() < 0.5 ? -1 : 1;
			const t = Math.sqrt(chance());
			const p: P = back
				? [mix(-half + 0.3, half - 0.3, chance()), long]
				: [s * half, mix(long - reach + 0.6, long - 0.3, t)];
			const into: P = back ? [0, -1] : [-s, 0];
			const size: P = chance() < 0.7 ? [0.21, 0.297] : [0.297, 0.42];
			const lift = plan.floor
				? (stripAt(plan.floor, [p[0] + into[0] * 0.1, p[1] + into[1] * 0.1])
						?.y ?? 0)
				: 0;
			const y = lift + mix(0.95, top - size[1], chance());
			if (
				doors.some(
					(d) => Math.hypot(d.at[0] - p[0], d.at[2] - p[1]) < d.wide / 2 + 0.42,
				)
			)
				continue;
			if (
				things.some(
					(it) =>
						it.what === "bar" &&
						Math.abs(p[1] - it.at[1]) < it.half[1] + 0.25 &&
						Math.abs(p[0] - it.at[0]) < it.half[0] + 0.25,
				)
			)
				continue;
			if (
				things.some(
					(it) =>
						it.what === "stair" &&
						Math.abs(p[0] - it.at[0]) < 0.8 &&
						Math.abs(p[1] - it.at[1]) < it.half[1] + 0.3,
				)
			)
				continue;
			bill(
				out,
				{ at: [p[0], y, p[1]], turn: facing(into) },
				size,
				0.054 + 0.012 * chance(),
				chance,
			);
		}
	}
	for (const { what, at, y: foot = 0 } of things) {
		if (what !== "pillar") continue;
		for (let i = 0; i < Math.round(wear * 14); i++) {
			const turn = Math.floor(chance() * 4) * (Math.PI / 2);
			const small = chance() < 0.6;
			const size: P = small
				? [0.05 + 0.07 * chance(), 0.04 + 0.06 * chance()]
				: [0.18, 0.255];
			const y =
				foot +
				(small
					? mix(0.5, 1.45, chance())
					: mix(1.5, Math.max(1.55, top - 0.3), chance()));
			const [c, n] = [Math.cos(turn), Math.sin(turn)];
			const side = (chance() - 0.5) * (small ? 0.24 : 0.12);
			const off = small ? 0.2 : 0.17;
			const where: Where = {
				at: [at[0] + n * off + c * side, y, at[1] + c * off - n * side],
				turn,
			};
			if (small)
				out.block(
					where,
					[-size[0] / 2, 0, 0],
					[size[0] / 2, size[1], 0.003 + 0.002 * chance()],
					paper(chance),
					"b",
				);
			else bill(out, where, size, 0.004 + 0.004 * chance(), chance);
		}
	}
	// Stickers on what stands at the back.
	for (const { what, at, half, y: foot = 0 } of things) {
		if (what !== "booth" && what !== "bar") continue;
		for (let i = 0; i < Math.round(wear * 26); i++) {
			const [w, h] = [0.05 + 0.1 * chance(), 0.04 + 0.07 * chance()];
			const y = foot + mix(0.3, 0.78, chance());
			const depth = 0.004 + 0.002 * chance();
			if (what === "booth")
				out.block(
					{
						at: [
							at[0] + (chance() - 0.5) * (half[0] * 2 - 0.3),
							y,
							at[1] - half[1],
						],
						turn: Math.PI,
					},
					[-w / 2, 0, 0],
					[w / 2, h, depth],
					paper(chance),
					"b",
				);
			else if (half[0] > half[1])
				out.block(
					{
						at: [
							at[0] + (chance() - 0.5) * (half[0] * 2 - 0.3),
							y,
							at[1] - half[1],
						],
						turn: Math.PI,
					},
					[-w / 2, 0, 0],
					[w / 2, h, depth],
					paper(chance),
					"b",
				);
			else
				out.block(
					{
						at: [
							at[0] - half[0],
							y,
							at[1] + (chance() - 0.5) * (half[1] * 2 - 0.3),
						],
						turn: -Math.PI / 2,
					},
					[-w / 2, 0, 0],
					[w / 2, h, depth],
					paper(chance),
					"b",
				);
		}
	}
	// The floor: what was spilt, what was trodden in, tape that marks where the stage begins.
	if (asked.floor !== "fixed") {
		const [, tint] = look.floor;
		const spots = Math.round(wear * Math.min(180, long * asked.wide * 0.9));
		for (let i = 0; i < spots; i++) {
			const z = mix(0.3, long - 0.2, chance());
			const x = mix(-1, 1, chance()) * (walls.half(z) - 0.2);
			const level = plan.floor ? (stripAt(plan.floor, [x, z])?.y ?? 0) : 0;
			const r =
				chance() < 0.75 ? 0.02 + 0.03 * chance() : 0.08 + 0.26 * chance();
			const by = r > 0.06 ? mix(0.8, 0.93, chance()) : mix(0.35, 0.7, chance());
			const turn = chance() * 3;
			const ring = Array.from({ length: 9 }, (_, k): V => {
				const a = (k / 9) * 2 * Math.PI;
				const own = r * mix(0.7, 1.1, chance());
				return [
					x + own * Math.cos(a + turn),
					level + 0.002 + i * 0.00001,
					z + own * Math.sin(a + turn) * 0.8,
				];
			});
			const hub: V = [x, ring[0]![1], z];
			ring.forEach((p, k) =>
				out.face(
					[hub, p, ring[(k + 1) % ring.length]!],
					[0, 1, 0],
					[look.floor[0], [tint[0] * by, tint[1] * by, tint[2] * by]],
				),
			);
		}
	}
	if (stageHigh > 0.05 && asked.frame === "open") {
		const y = stageHigh + 0.002;
		const tape: Of = ["plaster", [0.72, 0.66, 0.42]];
		for (let x = -stageWide / 2 + 0.05; x < stageWide / 2 - 0.2; x += 0.34)
			if (chance() > wear * 0.25)
				out.box([x, y, -0.09], [x + 0.32, y + 0.002, -0.04], tape, "d");
		for (const [x, z] of [
			[0, -1.2],
			[-1.4, -1],
			[1.4, -1],
		] as const) {
			if (Math.abs(x) > stageWide / 2 - 0.6) continue;
			for (const turn of [0.75, -0.8])
				out.block(
					{ at: [x, y, z], turn },
					[-0.1, 0, -0.02],
					[0.1, 0.002, 0.02],
					["plaster", [0.78, 0.76, 0.7]],
					"d",
				);
		}
	}
	// Cables from the singers and the wedges to the back, where they were let fall.
	if (set === "band") {
		const lines = Math.round(3 + wear * 7);
		for (let i = 0; i < lines; i++) {
			const from: V = [
				mix(-1, 1, (i + 0.5) / lines) * (room.half - 0.6),
				room.y + 0.01,
				room.from - 0.25 - 0.6 * chance(),
			];
			const s = chance() < 0.5 ? -1 : 1;
			const to: V = [
				s * (room.half - 0.25),
				room.y + 0.01,
				mix(room.back + 0.4, room.from - stageDeep * 0.4, chance()),
			];
			const swing = (chance() - 0.5) * 1.3;
			const steps = 12;
			const at = (k: number): V => {
				const t = k / steps;
				const wave =
					Math.sin(t * Math.PI) * swing + 0.09 * Math.sin(t * 17 + i);
				const x = mix(from[0], to[0], t);
				const z = mix(from[2], to[2], t) + wave * 0.6;
				return [
					Math.max(-room.half + 0.1, Math.min(room.half - 0.1, x)),
					from[1],
					Math.max(room.back + 0.15, Math.min(room.from - 0.05, z)),
				];
			};
			for (let k = 0; k < steps; k++)
				out.rod(
					at(k),
					at(k + 1),
					0.008,
					["plaster", i % 4 ? [0.07, 0.07, 0.08] : [0.35, 0.16, 0.15]],
					5,
					false,
				);
		}
	}
}
