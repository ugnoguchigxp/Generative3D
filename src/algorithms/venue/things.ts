/** What stands in the room, and the ways into it: pillars, the bar, the sound desk, the organ, the stair from the street, the seats' shapes. */
import { randomOf } from "../random";
import { mix, type V } from "../vector";
import { dark, lit, type Palette, steel } from "./looks";
import { LEAST, stripAt, under as underside } from "./band";
import { LOFT, type VenuePlan } from "./plan";
import type { SeatKind } from "./seating";
import { facing, type Of, put, toned, type Where, Writer } from "./writer";

export function pillars(out: Writer, plan: VenuePlan, look: Palette) {
	for (const { what, at, half, y = 0, top = plan.high } of plan.things) {
		const [x, z] = at;
		if (what === "column") {
			out.rod([x, y, z], [x, top, z], half[0], look.trim, 12, false);
			out.rod([x, y, z], [x, y + 0.02, z], half[0] * 1.8, look.trim, 12);
			out.rod(
				[x, top - 0.12, z],
				[x, top, z],
				[half[0], half[0] * 2],
				look.trim,
				12,
			);
			out.rod(
				[x, y + 0.1, z],
				[x, y + 1.35, z],
				half[0] + 0.035,
				["cloth", [0.2, 0.19, 0.2]],
				12,
			);
		}
		if (what !== "pillar") continue;
		out.box(
			[x - half[0], y, z - half[1]],
			[x + half[0], top, z + half[1]],
			toned(look.wall, 1.12),
			"td",
		);
		// Padded as high as people reach, and scuffed there.
		out.box(
			[x - half[0] - 0.03, y + 0.12, z - half[1] - 0.03],
			[x + half[0] + 0.03, y + 1.55, z + half[1] + 0.03],
			["cloth", [0.2, 0.19, 0.2]],
		);
	}
}
/** A counter with shelves of bottles behind it, stools before it, a lit board over it. */
export function bar(out: Writer, plan: VenuePlan, look: Palette) {
	const own = plan.things.find(({ what }) => what === "bar");
	if (!own) return;
	const chance = randomOf(plan.seed, 9);
	const { y: foot = 0 } = own;
	// Along the wall on the right, or along the one at the back: its keeper looks out into the room.
	const back = own.half[0] > own.half[1];
	const half = back ? own.half[0] : own.half[1];
	const reach = back ? own.half[1] : own.half[0];
	const where: Where = {
		at: [own.at[0], foot, own.at[1]],
		turn: back ? Math.PI : -Math.PI / 2,
	};
	const box = (low: V, high: V, of: Of, but = "") =>
		out.block(where, low, high, of, but);
	const rod = (
		a: V,
		b: V,
		r: number | readonly [number, number],
		of: Of,
		sides = 8,
		ends = true,
	) => out.rod(put(where, a), put(where, b), r, of, sides, ends);
	const wood = look.cap;
	const front = reach;
	box([-half, 0, front - 0.5], [half, 1.02, front], toned(wood, 0.7), "d");
	box(
		[-half - 0.04, 1.02, front - 0.56],
		[half + 0.04, 1.07, front + 0.06],
		wood,
	);
	rod([-half, 0.2, front + 0.12], [half, 0.2, front + 0.12], 0.02, steel, 6);
	const under = overhead(plan, own.at) - foot;
	const top = Math.min(2.2, under - 0.35);
	for (const y of [0.9, 1.3, 1.7]) {
		if (y + 0.35 > top + 0.2) continue;
		box([-half, y, -reach + 0.02], [half, y + 0.03, -reach + 0.3], wood);
		for (let s = -half + 0.1; s < half - 0.08; s += 0.1 + 0.05 * chance()) {
			const h = 0.2 + 0.1 * chance();
			const tints: Of[] = [
				["plaster", [0.3, 0.42, 0.32]],
				["plaster", [0.55, 0.38, 0.22]],
				["plaster", [0.72, 0.72, 0.68]],
				["plaster", [0.36, 0.22, 0.2]],
			];
			const of = tints[Math.floor(chance() * tints.length)]!;
			const z = -reach + 0.17;
			rod([s, y + 0.03, z], [s, y + 0.03 + h * 0.65, z], 0.035, of, 7);
			rod(
				[s, y + 0.03 + h * 0.65, z],
				[s, y + 0.03 + h, z],
				[0.03, 0.013],
				of,
				7,
			);
		}
	}
	box(
		[half - 0.7, 0, -reach + 0.02],
		[half, 0.86, -reach + 0.62],
		["metal", [0.6, 0.61, 0.62]],
		"d",
	);
	box(
		[-half * 0.7, top - 0.02, -reach + 0.03],
		[half * 0.7, top + 0.2, -reach + 0.06],
		lit.warm,
	);
	for (let s = -half + 0.5; s < half - 0.2; s += 0.75) {
		const z = front + 0.42;
		rod([s, 0.68, z], [s, 0.74, z], 0.16, toned(look.seat, 1.1), 12);
		rod([s, 0, z], [s, 0.68, z], 0.022, steel, 6, false);
		rod([s, 0, z], [s, 0.02, z], 0.18, steel, 12);
		// A lamp over it.
		rod(
			[s, Math.min(under, 4), front - 0.2],
			[s, 2.02, front - 0.2],
			0.006,
			dark,
			4,
			false,
		);
		rod(
			[s, 1.9, front - 0.2],
			[s, 2.04, front - 0.2],
			[0.09, 0.03],
			lit.warm,
			8,
		);
	}
}
/** How high the room is over a place on the floor: to the gallery there, or to the ceiling. */
function overhead(plan: VenuePlan, p: readonly [number, number]) {
	const own = plan.galleries.flatMap(({ band }) => {
		const on = stripAt(band, p);
		return on ? [underside(band, on.sector, on.off)] : [];
	});
	return Math.min(plan.high, ...own);
}
/** The flight in the room that goes up to a loft: open treads between two beams, a rail towards the room. */
export function loftSteps(out: Writer, plan: VenuePlan, look: Palette) {
	for (const { what, at, half, y = 0, top = 0 } of plan.things) {
		if (what !== "stair") continue;
		const many = Math.round((2 * half[1]) / LOFT.going);
		const [from, to] = [at[1] - half[1], at[1] + half[1]];
		const rise = (top - y) / many;
		for (let k = 1; k <= many; k++) {
			const z = from + (k - 1) * LOFT.going;
			out.box(
				[at[0] - half[0], y + k * rise - 0.04, z],
				[at[0] + half[0], y + k * rise, z + LOFT.going + 0.03],
				look.cap,
			);
		}
		for (const s of [-1, 1]) {
			const x = at[0] + s * (half[0] + 0.01);
			for (const [h, r] of [[-0.12, 0.045]] as const)
				out.rod([x, y + h + rise, from], [x, top + h, to], r, dark, 6);
			if (s < 0) continue;
			out.rod([x, y + rise + 0.95, from], [x, top + 0.95, to], 0.022, steel, 6);
			for (let k = 0; k <= many; k += 3) {
				const [z, h] = [
					from + k * LOFT.going,
					y + rise + ((top - y - rise) * k) / many,
				];
				out.rod([x, h - 0.1, z], [x, h + 0.95, z], 0.014, steel, 5, false);
			}
		}
	}
}
/** The sound desk at the back, a rail round it. */
export function booth(out: Writer, plan: VenuePlan, look: Palette) {
	const own = plan.things.find(({ what }) => what === "booth");
	if (!own) return;
	const [x, z] = own.at;
	const [w, d] = own.half;
	const foot = own.y ?? 0;
	const lift = foot + (plan.asked.wide > 14 ? 0.3 : 0.12);
	out.box([x - w, foot, z - d], [x + w, lift, z + d - 0.02], look.riser, "d");
	out.box(
		[x - w, lift, z - d],
		[x + w, lift + 0.78, z - d + 0.06],
		look.rail,
		"d",
	);
	for (const s of [-1, 1])
		out.box(
			[x + s * (w - 0.03) - 0.03, lift, z - d],
			[x + s * (w - 0.03) + 0.03, lift + 0.78, z + d * 0.3],
			look.rail,
			"d",
		);
	const where: Where = { at: [x, lift, z - d + 0.14], turn: 0 };
	out.block(where, [-w + 0.1, 0.7, 0], [w - 0.1, 0.76, 0.62], look.cap);
	const wide = Math.min(1.3, w - 0.15);
	const p = (a: number, b: number, c: number) => put(where, [a, b, c]);
	out.face(
		[
			p(-wide, 0.93, 0.02),
			p(wide, 0.93, 0.02),
			p(wide, 0.79, 0.52),
			p(-wide, 0.79, 0.52),
		],
		[0, 1, 0.3],
		["metal", [0.2, 0.21, 0.23]],
	);
	out.block(where, [-wide, 0.76, 0], [wide, 0.93, 0.02], dark);
	for (let i = 0; i < 16; i++) {
		const a = mix(-wide + 0.06, wide - 0.06, i / 15);
		out.block(where, [a - 0.012, 0.82, 0.36], [a + 0.012, 0.85, 0.4], steel);
		out.block(
			where,
			[a - 0.01, 0.89, 0.1],
			[a + 0.01, 0.91, 0.13],
			i % 3 ? lit.exit : lit.red,
		);
	}
	for (const s of [-1, 1])
		out.block(
			where,
			[s * wide * 0.55 - 0.24, 0.98, 0],
			[s * wide * 0.55 + 0.24, 1.26, 0.03],
			lit.blue,
		);
}
/** Pipes in five towers, in a case of the room's wood. */
export function organ(out: Writer, plan: VenuePlan, look: Palette) {
	const own = plan.things.find(({ what }) => what === "organ");
	if (!own) return;
	const [, z] = own.at;
	const [w, d] = own.half;
	const front = z + d;
	const { floor, around } = plan;
	const round = around ?? floor;
	const rear = round?.sectors.at(-1)?.strips ?? [];
	const far = round
		? Math.max(...round.reach.slice(round.sectors.at(-1)!.from))
		: 0;
	const foot = round
		? (rear.findLast(
				(s) =>
					s.from + LEAST <=
					Math.min(far, Math.abs(plan.front) - plan.asked.stageDeep),
			)?.high ?? plan.asked.stageHigh)
		: plan.asked.stageHigh + 2.4;
	const top = Math.min(plan.high - 0.9, foot + 11);
	const base = foot + 1.6;
	const case_ = toned(look.door, 1.15);
	const low = round ? foot - 1.2 : plan.asked.stageHigh;
	out.box([-w, low, z - d], [w, base, front - 0.2], case_, "db");
	out.box(
		[-w - 0.1, base, z - d],
		[w + 0.1, base + 0.14, front],
		look.trim,
		"b",
	);
	// The desk that it is played at.
	out.box(
		[-0.75, foot, front - 0.2],
		[0.75, foot + 1.15, front + 0.02],
		look.trim,
		"db",
	);
	const parts = [1, 0.62, 0.84, 0.62, 1] as const;
	const each = (2 * w) / parts.length;
	const tin: Of = ["metal", [0.72, 0.72, 0.7]];
	parts.forEach((tall, k) => {
		const x = -w + (k + 0.5) * each;
		const many = tall === 0.62 ? 11 : 7;
		const h = (top - base - 0.7) * tall;
		for (let i = 0; i < many; i++) {
			const t =
				many === 7
					? Math.abs(i - 3) / 3
					: (k === 1 ? i : many - 1 - i) / (many - 1);
			const r = Math.min(0.17, (each * 0.44) / many);
			const px = x + ((i + 0.5) / many - 0.5) * each * 0.92;
			const pz = front - 0.28 + (many === 7 ? 0.18 * (1 - t * t) : 0);
			const long = h * (many === 7 ? 1 - 0.34 * t : 0.6 + 0.36 * t);
			const y0 = base + 0.14;
			const shade = toned(tin, 0.9 + 0.12 * ((i * 7 + k * 3) % 5) * 0.25);
			out.rod(
				[px, y0, pz],
				[px, y0 + 0.4, pz],
				[r * 0.25, r],
				shade,
				10,
				false,
			);
			out.rod([px, y0 + 0.4, pz], [px, y0 + long, pz], r, shade, 10);
			out.box(
				[px - r * 0.6, y0 + 0.46, pz + r * 0.86],
				[px + r * 0.6, y0 + 0.46 + r, pz + r * 1.02],
				dark,
				"b",
			);
		}
		// Its case: posts, and a board over the pipes.
		const y = base + 0.14 + h + 0.12;
		out.box(
			[x - each / 2, y, z - d],
			[x + each / 2, y + 0.3, front + 0.02],
			look.trim,
			"b",
		);
		out.box(
			[x - each / 2, base, z - d],
			[x + each / 2, y, front - 0.62],
			case_,
			"bd",
		);
		for (const s of [-1, 1])
			out.box(
				[x + (s * each) / 2 - 0.05, base, front - 0.62],
				[x + (s * each) / 2 + 0.05, y, front - 0.04],
				case_,
				"bd",
			);
	});
}

/** Down from the street: a door above, flights of steps with landings, posters along the walls. Everything lies beyond the wall. */
export function stair(out: Writer, plan: VenuePlan, look: Palette) {
	const door = plan.doors.find(({ open }) => open);
	if (!door) return undefined;
	// (Its foot may lie on a step of the floor.)
	const below = Math.max(0, plan.asked.below - door.at[1]);
	const chance = randomOf(plan.seed, 13);
	const where: Where = {
		at: door.at,
		turn: facing([-door.into[0], -door.into[1]]),
	};
	const half = door.wide / 2 + 0.05;
	const many = Math.ceil(below / 0.185);
	const flights = Math.max(1, Math.ceil(many / 16));
	const rise = many ? below / many : 0;
	const going = 0.26;
	const tread: Of = ["stone", [0.4, 0.39, 0.38]];
	const wall: Of =
		plan.asked.finish === "brick" ? look.wall : ["plaster", [0.33, 0.32, 0.31]];
	const head = 2.25;
	const p = (x: number, y: number, z: number) => put(where, [x, y, z]);
	const way = (x: number, y: number, z: number): V =>
		put({ at: [0, 0, 0], turn: where.turn }, [x, y, z]);
	// The line that the feet follow: along, and up.
	const line: [number, number][] = [
		[-0.02, 0],
		[1.3, 0],
	];
	let [z, y] = [1.3, 0];
	for (let f = 0, k = 0; f < flights && many; f++) {
		const own =
			Math.floor((many * (f + 1)) / flights) - Math.floor((many * f) / flights);
		for (let i = 0; i < own; i++, k++) {
			line.push([z, y + rise]);
			y += rise;
			z += i === own - 1 ? 0 : going;
			line.push([z, y]);
		}
		z += f === flights - 1 ? 1.3 : 1.15;
		line.push([z, y]);
	}
	const end = z;
	for (let i = 1; i < line.length; i++) {
		const [[a, ya], [b, yb]] = [line[i - 1]!, line[i]!];
		if (b - a > 1e-6) {
			out.face(
				[p(-half, ya, a), p(half, ya, a), p(half, ya, b), p(-half, ya, b)],
				way(0, 1, 0),
				tread,
			);
			// The edge of each step is marked.
			if (yb > 0.01 && b - a < 0.3)
				out.block(
					where,
					[-half, ya - 0.005, a - 0.005],
					[half, ya + 0.004, a + 0.035],
					["metal", [0.62, 0.56, 0.36]],
					"d",
				);
			for (const s of [-1, 1])
				out.face(
					[
						p(s * half, ya, a),
						p(s * half, ya, b),
						p(s * half, ya + head, b),
						p(s * half, ya + head, a),
					],
					way(-s, 0, 0),
					wall,
				);
		} else
			out.face(
				[p(-half, ya, a), p(half, ya, a), p(half, yb, a), p(-half, yb, a)],
				way(0, 0, -1),
				toned(tread, 0.8),
			);
	}
	// Overhead it follows the steps in one slope a flight.
	for (let i = 1; i < line.length; i++) {
		const [[a, ya], [b, yb]] = [line[i - 1]!, line[i]!];
		if (b - a > 1e-6)
			out.face(
				[
					p(-half, ya + head, a),
					p(half, ya + head, a),
					p(half, yb + head, b),
					p(-half, yb + head, b),
				],
				way(0, -1, 0),
				toned(wall, 0.7),
			);
		else
			out.face(
				[
					p(-half, ya + head, a),
					p(half, ya + head, a),
					p(half, yb + head, a),
					p(-half, yb + head, a),
				],
				way(0, 0, -1),
				toned(wall, 0.7),
			);
	}
	for (const s of [-1, 1]) {
		const rail = line.filter((_, i) => i > 0 && i % 2 === 1);
		for (let i = 1; i < rail.length; i++) {
			const [[a, ya], [b, yb]] = [rail[i - 1]!, rail[i]!];
			out.rod(
				p(s * (half - 0.06), ya + 0.85, a),
				p(s * (half - 0.06), yb + 0.85, b),
				0.018,
				steel,
				6,
				false,
			);
		}
		// Bills for the nights to come, one over the other.
		for (let a = 0.35; a < end - 0.7; a += 0.42 + 0.2 * chance()) {
			const under = line.findLast(([q]) => q <= a + 0.4)?.[1] ?? 0;
			for (let k = 0; k < 2; k++) {
				const [w, h] = [0.26 + 0.1 * chance(), 0.36 + 0.14 * chance()];
				const yy = under + 1.02 + k * 0.52 + 0.06 * chance();
				const tone = 0.3 + 0.5 * chance();
				const of: Of = [
					"plaster",
					[
						tone,
						tone * (0.72 + 0.35 * chance()),
						tone * (0.6 + 0.45 * chance()),
					],
				];
				const x = s * (half - 0.008);
				out.block(
					where,
					[Math.min(x, s * half), yy, a],
					[Math.max(x, s * half), yy + h, a + w],
					of,
					s < 0 ? "l" : "r",
				);
			}
		}
	}
	// The door to the street, glass with the day behind it.
	out.face(
		[
			p(-half, y, end),
			p(half, y, end),
			p(half, y + head, end),
			p(-half, y + head, end),
		],
		way(0, 0, -1),
		wall,
	);
	out.block(
		where,
		[-half + 0.1, y, end - 0.05],
		[half - 0.1, y + 2.05, end],
		dark,
		"f",
	);
	out.block(
		where,
		[-half + 0.18, y + 0.12, end - 0.06],
		[half - 0.18, y + 1.97, end - 0.04],
		["glow", [0.75, 0.8, 0.85]],
		"f",
	);
	const lamps = [0.7, end - 0.9].map((a) => {
		const yy = (line.findLast(([q]) => q <= a)?.[1] ?? 0) + head - 0.03;
		out.block(
			where,
			[-0.09, yy - 0.05, a - 0.3],
			[0.09, yy + 0.02, a + 0.3],
			lit.white,
			"t",
		);
		return p(0, yy - 0.25, a);
	});
	return { lamps, end: p(0, y, end - 0.6), foot: p(0, 0, 0.6) };
}

/** A seat by itself, its foot in the middle at the origin, looking along +z. */
export function seatShape(kind: SeatKind, wide: number, look: Palette) {
	const out = new Writer();
	const w = wide - 0.03;
	if (kind === "chair") {
		const gilt = look.trim[0] === "gilt";
		const legs: Of = gilt ? look.trim : dark;
		const [x, z] = [0.21, 0.2];
		out.box([-x, 0.42, -z], [x, 0.47, z], look.seat);
		out.box([-x, 0.62, -z - 0.03], [x, 0.88, -z + 0.01], look.seat);
		for (const s of [-1, 1]) {
			out.box(
				[s * x - 0.013, 0, -z - 0.02],
				[s * x + 0.013, 0.9, -z + 0.006],
				legs,
				"d",
			);
			out.box(
				[s * x - 0.013, 0, z - 0.026],
				[s * x + 0.013, 0.42, z],
				legs,
				"dt",
			);
		}
		return out;
	}
	const shell: Of =
		look.wall[0] === "plaster" && look.wall[1][0] < 0.3 ? dark : look.cap;
	// The seat tipped up, as it is while nobody sits there; the back leans.
	const back = (y: number, z: number): V => [0, y, z];
	const lean = [back(0.36, -0.12), back(0.62, -0.17), back(0.94, -0.25)];
	const row = (v: V, x: number, off: number): V => [x, v[1], v[2] + off];
	const x = w / 2 - 0.03;
	for (let i = 1; i < 3; i++) {
		const [a, b] = [lean[i - 1]!, lean[i]!];
		out.face(
			[row(a, -x, 0.07), row(a, x, 0.07), row(b, x, 0.05), row(b, -x, 0.05)],
			[0, 0.2, 1],
			look.seat,
		);
		out.face(
			[
				row(a, -x, -0.01),
				row(a, x, -0.01),
				row(b, x, -0.01),
				row(b, -x, -0.01),
			],
			[0, 0, -1],
			shell,
		);
		for (const s of [-1, 1])
			out.face(
				[
					row(a, s * x, 0.07),
					row(a, s * x, -0.01),
					row(b, s * x, -0.01),
					row(b, s * x, 0.05),
				],
				[s, 0, 0],
				look.seat,
			);
	}
	const tip = lean[2]!;
	out.face(
		[
			row(tip, -x, 0.05),
			row(tip, x, 0.05),
			row(tip, x, -0.01),
			row(tip, -x, -0.01),
		],
		[0, 1, 0],
		look.seat,
	);
	// (Seat: from the hinge up and a little forward.)
	const [a, b, c, d]: V[] = [
		[0, 0.4, -0.02],
		[0, 0.42, 0.1],
		[0, 0.8, 0.02],
		[0, 0.78, -0.08],
	];
	out.face(
		[a!, b!].flatMap((v, i) =>
			i ? [row(v, x, 0), row(v, -x, 0)] : [row(v, -x, 0), row(v, x, 0)],
		),
		[0, -1, 0],
		shell,
	);
	out.face(
		[row(b!, -x, 0), row(b!, x, 0), row(c!, x, 0), row(c!, -x, 0)],
		[0, 0, 1],
		shell,
	);
	out.face(
		[row(c!, -x, 0), row(c!, x, 0), row(d!, x, 0), row(d!, -x, 0)],
		[0, 1, 0],
		look.seat,
	);
	for (const s of [-1, 1]) {
		const [l, r] = [s * (w / 2) - 0.025, s * (w / 2) + 0.025];
		out.box([l, 0, -0.1], [r, 0.6, 0.04], shell, "d");
		out.box([l - 0.004, 0.6, -0.14], [r + 0.004, 0.635, 0.2], look.cap);
	}
	return out;
}
