/** What stands on the stage: a band's things, a grand piano, an orchestra's chairs and desks, a set for a play. */
import { randomOf } from "../random";
import { clamp, mix, type V } from "../vector";
import { dark, lit, type Palette, steel } from "./looks";
import type { P } from "./outline";
import type { Seat } from "./seating";
import type { Room } from "./stage";
import { type Of, put, toned, type Where, type Writer } from "./writer";

const black: Of = ["plaster", [0.07, 0.07, 0.08]];
const brass: Of = ["gilt", [0.72, 0.58, 0.32]];
const skin: Of = ["plaster", [0.82, 0.8, 0.75]];
const line = (
	out: Writer,
	where: Where,
	a: V,
	b: V,
	r: number | readonly [number, number],
	of: Of,
	sides = 6,
	ends = false,
) => out.rod(put(where, a), put(where, b), r, of, sides, ends);

/** A box that sound comes from, with its cones. */
export function speaker(
	out: Writer,
	where: Where,
	[w, h, d]: V,
	cones: readonly (readonly [y: number, r: number])[],
) {
	out.block(where, [-w / 2, 0, -d], [w / 2, h, 0], black, "d");
	out.block(
		where,
		[-w / 2 + 0.02, 0.02, 0],
		[w / 2 - 0.02, h - 0.02, 0.012],
		["cloth", [0.15, 0.15, 0.16]],
		"b",
	);
	for (const [y, r] of cones)
		line(
			out,
			where,
			[0, h * y, 0.012],
			[0, h * y, 0.026],
			[r, r * 0.86],
			["plaster", [0.23, 0.23, 0.25]],
			14,
			true,
		);
}
function microphone(out: Writer, where: Where, boom = false) {
	line(out, where, [0, 0, 0], [0, 0.025, 0], 0.13, dark, 10, true);
	line(out, where, [0, 0, 0], [0, boom ? 1.15 : 1.5, 0], 0.012, dark);
	const [a, b]: [V, V] = boom
		? [
				[0, 1.15, 0],
				[0, 1.42, 0.5],
			]
		: [
				[0, 1.5, 0],
				[0, 1.56, 0.09],
			];
	if (boom) line(out, where, [0, 1.05, -0.2], b, 0.01, dark);
	line(out, where, a, b, 0.018, dark);
	line(
		out,
		where,
		b,
		[b[0], b[1] + 0.03, b[2] + 0.07],
		[0.028, 0.03],
		steel,
		8,
		true,
	);
}
function drums(out: Writer, where: Where, tint: Of) {
	const drum = (at: V, to: V, r: number) => {
		line(out, where, at, to, r, tint, 18);
		const along = (t: number): V => [
			mix(at[0], to[0], t),
			mix(at[1], to[1], t),
			mix(at[2], to[2], t),
		];
		line(out, where, along(0.94), along(1.02), r + 0.012, steel, 18);
		line(out, where, along(-0.02), along(0.06), r + 0.012, steel, 18);
		line(out, where, along(1), along(1.01), r, skin, 18, true);
		line(out, where, along(0), along(-0.01), r, skin, 18, true);
	};
	drum([0, 0.28, -0.05], [0, 0.28, 0.4], 0.28);
	drum([-0.2, 0.62, 0.12], [-0.16, 0.84, 0.05], 0.14);
	drum([0.2, 0.62, 0.12], [0.16, 0.84, 0.05], 0.16);
	drum([0.56, 0.22, -0.32], [0.56, 0.6, -0.32], 0.2);
	drum([-0.42, 0.52, -0.38], [-0.42, 0.66, -0.38], 0.18);
	for (const s of [-1, 1])
		line(out, where, [0.2 * s, 0.28, 0.32], [0.42 * s, 0, 0.42], 0.01, steel);
	line(out, where, [-0.42, 0, -0.38], [-0.42, 0.52, -0.38], 0.014, steel);
	for (const [dx, dz] of [
		[0.18, 0],
		[-0.12, 0.14],
		[-0.12, -0.14],
	] as const)
		line(
			out,
			where,
			[0.56 + dx, 0, -0.32 + dz],
			[0.56 + dx, 0.4, -0.32 + dz],
			0.01,
			steel,
		);
	line(out, where, [0, 0.5, 0.18], [0, 0.72, 0.12], 0.015, steel);
	for (const s of [-1, 1])
		line(out, where, [0, 0.72, 0.12], [0.18 * s, 0.72, 0.1], 0.01, steel);
	for (const [x, y, z, r, tilt] of [
		[-0.62, 1.12, 0.12, 0.23, 0.06],
		[0.6, 1.16, 0.08, 0.26, -0.06],
		[-0.78, 0.9, -0.3, 0.18, 0],
		[0.86, 1.0, -0.2, 0.27, -0.08],
	] as const) {
		line(out, where, [x, 0, z], [x, y, z], 0.011, steel);
		for (const a of [0, 2.1, 4.2])
			line(
				out,
				where,
				[x, 0.22, z],
				[x + 0.2 * Math.cos(a), 0, z + 0.2 * Math.sin(a)],
				0.009,
				steel,
			);
		line(
			out,
			where,
			[x, y, z],
			[x + tilt * 0.2, y + 0.012, z],
			[r, r * 0.2],
			brass,
			18,
			true,
		);
	}
	line(out, where, [0, 0.42, -0.62], [0, 0.5, -0.62], 0.16, dark, 14, true);
	line(out, where, [0, 0, -0.62], [0, 0.42, -0.62], 0.02, steel);
	for (const a of [0.5, 2.6, 4.7])
		line(
			out,
			where,
			[0, 0.2, -0.62],
			[0.22 * Math.cos(a), 0, -0.62 + 0.22 * Math.sin(a)],
			0.01,
			steel,
		);
}
export function band(
	out: Writer,
	{ half, back, from, y }: Room,
	seed: number,
	wide: boolean,
) {
	const chance = randomOf(seed, 5);
	const deep = from - back;
	const k = clamp(half / 3, 0.75, 1.35);
	const rise = wide ? 0.4 : 0.12;
	const at = (x: number, z: number, turn = 0): Where => ({
		at: [x, y, z],
		turn,
	});
	const rug = Math.min(1.15, half * 0.5);
	const z = back + 1.25;
	const tints: Of[] = [
		["plaster", [0.42, 0.14, 0.15]],
		["plaster", [0.16, 0.26, 0.36]],
		["wood", [0.55, 0.38, 0.22]],
		["plaster", [0.72, 0.68, 0.58]],
	];
	if (wide)
		out.box([-1.5, y, back + 0.1], [1.5, y + rise, back + 2.5], black, "d");
	else
		out.box(
			[-rug, y, back + 0.2],
			[rug, y + 0.012, back + 2.1],
			["cloth", [0.36, 0.2, 0.18]],
			"d",
		);
	drums(
		out,
		{ at: [0, y + (wide ? rise : 0.012), z], turn: 0 },
		tints[Math.floor(chance() * tints.length)]!,
	);
	const side = half - 0.62;
	// The bass on one side, guitars on the other, keys before them if there is room.
	const s = chance() < 0.5 ? 1 : -1;
	speaker(
		out,
		at(s * Math.min(side, 1.95 * k), back + 0.75, -0.12 * s),
		[0.62, 0.92, 0.42],
		[
			[0.28, 0.13],
			[0.72, 0.13],
		],
	);
	out.block(
		at(s * Math.min(side, 1.95 * k), back + 0.75, -0.12 * s),
		[-0.3, 0.92, -0.36],
		[0.3, 1.1, -0.02],
		dark,
	);
	const pair = wide ? [1.9, 2.75] : [1.95];
	for (const x of pair) {
		const where = at(-s * Math.min(side, x * k), back + 0.7, 0.14 * s);
		speaker(
			out,
			where,
			[0.7, 0.72, 0.36],
			[
				[0.3, 0.12],
				[0.7, 0.12],
			],
		);
		out.block(
			where,
			[-0.33, 0.72, -0.3],
			[0.33, 0.95, -0.03],
			["cloth", [0.3, 0.24, 0.18]],
		);
		out.block(where, [-0.31, 0.75, -0.03], [0.31, 0.81, -0.02], brass, "b");
	}
	if (half > 2.6) {
		const keys = at(s * (half - 0.95), back + deep * 0.55, -0.75 * s);
		out.block(keys, [-0.62, 0.82, -0.16], [0.62, 0.92, 0.16], dark);
		out.block(keys, [-0.58, 0.92, -0.14], [0.58, 0.93, -0.01], skin, "d");
		for (const e of [-1, 1]) {
			line(out, keys, [0.45 * e, 0, 0.2], [-0.3 * e, 0.82, 0], 0.014, dark);
			line(out, keys, [0.45 * e, 0, -0.2], [-0.3 * e, 0.82, 0], 0.014, dark);
		}
	}
	// The singer in the middle, one more on each side; the wedges that they hear themselves by.
	for (const [x, dz, boom] of [
		[0, 0.75, false],
		[-1.55 * k, 0.95, true],
		[1.55 * k, 0.95, true],
	] as const) {
		if (Math.abs(x) > half - 0.5) continue;
		microphone(out, at(x, from - dz + 0.05), boom);
		wedge(out, at(x, from - 0.14, Math.PI));
	}
	void toned;
}
function wedge(out: Writer, where: Where) {
	const p = (x: number, h: number, z: number) => put(where, [x, h, z]);
	const side = (x: number): V[] => [
		p(x, 0, 0),
		p(x, 0, 0.42),
		p(x, 0.1, 0.44),
		p(x, 0.34, 0.12),
		p(x, 0.34, 0),
	];
	const [l, r] = [side(-0.28), side(0.28)];
	const way = (x: number, h: number, z: number): V => {
		const [a, b, c] = p(x, h, z);
		return [a - where.at[0], b - where.at[1], c - where.at[2]];
	};
	out.face(l, way(-1, 0, 0), black);
	out.face(r, way(1, 0, 0), black);
	out.face([l[2]!, r[2]!, r[3]!, l[3]!], way(0, 1, 1), [
		"cloth",
		[0.19, 0.19, 0.2],
	]);
	out.face([l[3]!, r[3]!, r[4]!, l[4]!], way(0, 1, 0), black);
	out.face([l[4]!, r[4]!, r[0]!, l[0]!], way(0, 0, -1), black);
	out.face([l[1]!, r[1]!, r[2]!, l[2]!], way(0, 0, 1), black);
}
/** A grand piano, 2.7 m long, its keys on the player's side and its lid open to the audience. */
export function piano(out: Writer, where: Where) {
	const shine: Of = ["plaster", [0.05, 0.05, 0.06]];
	// Seen from above, the keys at -x, the long straight side away from the audience.
	const shape: P[] = [
		[-1.35, -0.75],
		[1.05, -0.75],
		[1.28, -0.62],
		[1.34, -0.4],
		[1.24, -0.16],
		[0.95, 0],
		[0.55, 0.12],
		[0.15, 0.35],
		[-0.2, 0.66],
		[-0.6, 0.76],
		[-1.35, 0.76],
	];
	const at = ([x, z]: P, y: number) => put(where, [x, y, z]);
	const [low, high] = [0.66, 1];
	shape.forEach((a, i) => {
		const b = shape[(i + 1) % shape.length]!;
		const n: V = [b[1] - a[1], 0, a[0] - b[0]];
		const world = (v: V): V => {
			const p = put({ at: [0, 0, 0], turn: where.turn }, v);
			return p;
		};
		out.face(
			[at(a, low), at(b, low), at(b, high), at(a, high)],
			world([n[0], 0, n[2]]),
			shine,
		);
	});
	const fan = (y: number, up: 1 | -1, of: Of, own = shape) => {
		// (It is no more than a little hollow on one side: from the middle of the keys all of it is seen.)
		const hub: P = [-0.7, 0];
		own.forEach((a, i) =>
			out.face(
				[at(hub, y), at(a, y), at(own[(i + 1) % own.length]!, y)],
				[0, up, 0],
				of,
			),
		);
	};
	fan(low, -1, shine);
	fan(high - 0.06, 1, ["gilt", [0.66, 0.5, 0.28]]);
	// The lid, hinged along the straight side.
	const lid = ([x, z]: P): V => {
		const reach = z + 0.75;
		return put(where, [
			x,
			high + reach * Math.sin(0.72),
			-0.75 + reach * Math.cos(0.72),
		]);
	};
	const open = shape
		.filter(([x]) => x > -0.9 || x < -1.3)
		.map(([x, z]): P => [Math.max(x, -0.75), z]);
	const hub = lid([0, -0.2]);
	open.forEach((a, i) => {
		const b = open[(i + 1) % open.length]!;
		out.face([hub, lid(a), lid(b)], [0, 1, -1], shine);
		out.face([hub, lid(a), lid(b)], [0, -1, 1], ["plaster", [0.09, 0.09, 0.1]]);
	});
	line(out, where, [0.2, high, 0.2], [0.2, high + 0.62, -0.03], 0.012, shine);
	out.block(where, [-1.52, 0.66, -0.74], [-1.33, 0.74, 0.74], shine);
	out.block(where, [-1.5, 0.74, -0.62], [-1.35, 0.755, 0.62], skin, "d");
	out.block(where, [-1.34, 1.0, -0.4], [-1.28, 1.28, 0.4], shine);
	for (const [x, z] of [
		[-1.15, -0.6],
		[-1.15, 0.6],
		[0.95, -0.4],
	] as const)
		line(out, where, [x, 0, z], [x, low, z], [0.045, 0.075], shine, 8);
	line(out, where, [-1.0, 0.12, 0], [-1.0, low, 0], 0.03, shine);
	out.block(where, [-2.05, 0.4, -0.38], [-1.7, 0.5, 0.38], black);
	for (const x of [-2.0, -1.75])
		for (const z of [-0.33, 0.33])
			line(out, where, [x, 0, z], [x, 0.4, z], 0.02, shine);
}
export function desk(out: Writer, where: Where) {
	line(out, where, [0, 0, 0], [0, 0.95, 0], 0.012, dark, 5);
	for (const a of [0.5, 2.6, 4.7])
		line(
			out,
			where,
			[0, 0.12, 0],
			[0.22 * Math.cos(a), 0, 0.22 * Math.sin(a)],
			0.009,
			dark,
			4,
		);
	const p = (x: number, y: number, z: number) => put(where, [x, y, z]);
	const four = [
		p(-0.25, 0.93, 0.03),
		p(0.25, 0.93, 0.03),
		p(0.25, 1.24, -0.1),
		p(-0.25, 1.24, -0.1),
	];
	const n = put({ at: [0, 0, 0], turn: where.turn }, [0, 0.4, 1]);
	out.face(four, n, dark);
	out.face(four, [-n[0], -n[1], -n[2]], dark);
	const page = [
		p(-0.2, 0.95, 0.035),
		p(0.2, 0.95, 0.035),
		p(0.2, 1.19, -0.066),
		p(-0.2, 1.19, -0.066),
	];
	out.face(page, n, ["plaster", [0.88, 0.86, 0.8]]);
}
/** Chairs and desks in bows about whoever leads them, the back ones on steps; answers where the chairs stand. */
export function orchestra(
	out: Writer,
	room: Room,
	inside: (x: number, z: number) => boolean,
	look: Palette,
	most = 90,
): Seat[] {
	const { back, from, y } = room;
	const deep = from - back;
	const lead: P = [0, from - 1];
	const steps = deep > 8 ? 3 : deep > 6 ? 2 : 0;
	const rise = 0.2;
	const each = 1.55;
	const heightAt = (z: number) => {
		const k = Math.ceil((back + 0.35 + steps * each - z) / each);
		return y + rise * clamp(k, 0, steps);
	};
	for (let k = 0; k < steps; k++) {
		const z = back + 0.35 + (steps - k) * each;
		let half = 0;
		while (
			inside(half + 0.1, z - each) &&
			inside(half + 0.1, z) &&
			half < room.half
		)
			half += 0.1;
		out.box(
			[-half + 0.4, y, back + 0.3],
			[half - 0.4, y + rise * (k + 1), z],
			toned(look.boards, 0.92),
			"db",
		);
	}
	out.box(
		[lead[0] - 0.5, y, lead[1] - 0.5],
		[lead[0] + 0.5, y + 0.2, lead[1] + 0.5],
		look.trim,
		"d",
	);
	desk(out, { at: [lead[0], y + 0.2, lead[1] - 0.42], turn: 0 });
	const chairs: Seat[] = [];
	for (
		let r = 2.1, row = 0;
		r < Math.hypot(room.half, deep) && chairs.length < most;
		r += 1.45, row++
	) {
		const reach = row < 3 ? 1.5 : 1.15;
		const many = Math.max(3, Math.round((2 * reach * r) / 1.18));
		for (let i = 0; i <= many && chairs.length < most; i++) {
			const a = mix(-reach, reach, i / many);
			const [x, z] = [
				lead[0] + r * Math.sin(a),
				lead[1] - r * Math.cos(a) * 0.96,
			];
			if (
				z < back + 1 ||
				!inside(Math.abs(x) + 0.5, z) ||
				!inside(Math.abs(x) + 0.5, z - 0.4)
			)
				continue;
			const h = heightAt(z);
			// (Not over the edge of a step.)
			if (
				Math.abs(heightAt(z - 0.3) - h) > 0.01 ||
				Math.abs(heightAt(z + 0.72) - h) > 0.01
			)
				continue;
			const turn = Math.atan2(lead[0] - x, lead[1] - z);
			chairs.push({ at: [x, h, z], turn, kind: "chair", band: "stage", row });
			const [dx, dz] = [Math.sin(turn), Math.cos(turn)];
			desk(out, {
				at: [x + dx * 0.62, h, z + dz * 0.62],
				turn: turn + Math.PI,
			});
		}
	}
	// Kettledrums at the back in the middle.
	if (steps === 3)
		for (let i = 0; i < 4; i++) {
			const where: Where = {
				at: [
					(i - 1.5) * 0.85,
					heightAt(back + 0.8),
					back + 0.85 + 0.12 * Math.abs(i - 1.5),
				],
				turn: 0,
			};
			line(
				out,
				where,
				[0, 0.3, 0],
				[0, 0.55, 0],
				[0.12, 0.3],
				["gilt", [0.6, 0.4, 0.25]],
				14,
				true,
			);
			line(
				out,
				where,
				[0, 0.55, 0],
				[0, 0.82, 0],
				[0.3, 0.36],
				["gilt", [0.6, 0.4, 0.25]],
				14,
			);
			line(out, where, [0, 0.82, 0], [0, 0.85, 0], 0.37, skin, 14, true);
			for (const a of [0.8, 2.9, 5])
				line(
					out,
					where,
					[0.3 * Math.cos(a), 0, 0.3 * Math.sin(a)],
					[0.3 * Math.cos(a), 0.7, 0.3 * Math.sin(a)],
					0.015,
					dark,
					4,
				);
		}
	return chairs;
}
/** A room for a play: walls set at an angle with a door and a window, a table, chairs, a lamp; or columns, where the opening is tall. */
export function scenery(
	out: Writer,
	{ half, back, from, y }: Room,
	tall: number,
	seed: number,
	look: Palette,
) {
	const deep = from - back;
	const paper: Of = ["plaster", [0.6, 0.62, 0.56]];
	const frame: Of = ["wood", [0.45, 0.33, 0.22]];
	if (look.trim[0] === "gilt") {
		// A court: columns that grow smaller to the back, steps, an arch.
		const stone: Of = ["plaster", [0.76, 0.71, 0.62]];
		for (let i = 0; i < 4; i++) {
			const t = i / 3;
			const z = mix(from - 2.2, back + 1.2, t);
			const x = half * mix(0.8, 0.52, t);
			const h = Math.min(tall * 0.82, 8) * mix(1, 0.72, t);
			const r = 0.36 * mix(1, 0.72, t);
			for (const s of [-1, 1]) {
				out.box(
					[s * x - r * 1.5, y, z - r * 1.5],
					[s * x + r * 1.5, y + 0.35, z + r * 1.5],
					stone,
					"d",
				);
				out.rod(
					[s * x, y + 0.35, z],
					[s * x, y + h - 0.4, z],
					[r, r * 0.84],
					stone,
					14,
					false,
				);
				out.box(
					[s * x - r * 1.45, y + h - 0.4, z - r * 1.45],
					[s * x + r * 1.45, y + h, z + r * 1.45],
					stone,
				);
			}
			out.box(
				[-x - r * 1.6, y + h, z - r * 1.2],
				[x + r * 1.6, y + h + 0.55, z + r * 1.2],
				toned(stone, 0.94),
			);
		}
		for (let k = 0; k < 5; k++)
			out.box(
				[-half * 0.45 + k * 0.05, y, back + 0.4],
				[
					half * 0.45 - k * 0.05,
					y + 0.17 * (k + 1),
					back + 0.4 + (5 - k) * 0.34 + 1,
				],
				toned(stone, 0.9),
				"d",
			);
		return;
	}
	const [w, h] = [
		Math.min(half * 0.74, 7),
		Math.min(tall - 0.5, half > 6 ? 5 : 3.4),
	];
	const z = Math.max(back + 0.5, from - Math.min(deep * 0.78, 6));
	const wall = (x0: number, x1: number, y0: number, y1: number, where: Where) =>
		out.block(where, [x0, y0, -0.05], [x1, y1, 0.05], paper);
	const rear: Where = { at: [0, y, z], turn: 0 };
	// A door in it to the left, a window to the right.
	const [d, v] = [-w * 0.45, w * 0.42];
	wall(-w, d - 0.45, 0, h, rear);
	wall(d - 0.45, d + 0.45, 2.05, h, rear);
	wall(d + 0.45, v - 0.7, 0, h, rear);
	wall(v - 0.7, v + 0.7, 0, 0.9, rear);
	wall(v - 0.7, v + 0.7, 2.1, h, rear);
	wall(v + 0.7, w, 0, h, rear);
	for (const x of [d - 0.5, d + 0.42])
		out.block(rear, [x, 0, 0.05], [x + 0.08, 2.13, 0.1], frame);
	out.block(rear, [d - 0.5, 2.05, 0.05], [d + 0.5, 2.13, 0.1], frame);
	out.block(
		{ at: put(rear, [d - 0.44, 0, 0]), turn: 0.9 },
		[0, 0.01, -0.02],
		[0.86, 2.03, 0.02],
		["wood", [0.5, 0.36, 0.24]],
	);
	for (const x of [v - 0.74, v - 0.03, v + 0.68])
		out.block(rear, [x, 0.86, 0.05], [x + 0.06, 2.16, 0.09], frame);
	for (const yy of [0.84, 1.48, 2.1])
		out.block(rear, [v - 0.74, yy, 0.05], [v + 0.74, yy + 0.06, 0.1], frame);
	for (const s of [-1, 1]) {
		const long = Math.min(from - z - 0.8, 3);
		const where: Where = {
			at: [s * w, y, z],
			turn: s * 0.42 - (s * Math.PI) / 2,
		};
		out.block(
			where,
			s < 0 ? [-long, 0, -0.05] : [0, 0, -0.05],
			s < 0 ? [0, h, 0.05] : [long, h, 0.05],
			toned(paper, 0.93),
		);
	}
	const rug = Math.min(1.7, w * 0.6);
	const middle = (z + from) / 2;
	out.box(
		[-rug, y, middle - 1],
		[rug, y + 0.012, middle + 1],
		["cloth", [0.47, 0.29, 0.25]],
		"d",
	);
	const table: Where = { at: [0.2, y, middle], turn: 0.12 };
	out.block(table, [-0.6, 0.7, -0.4], [0.6, 0.74, 0.4], frame);
	for (const [x, zz] of [
		[-0.53, -0.33],
		[0.53, -0.33],
		[0.53, 0.33],
		[-0.53, 0.33],
	] as const)
		out.block(
			table,
			[x - 0.03, 0, zz - 0.03],
			[x + 0.03, 0.7, zz + 0.03],
			frame,
			"dt",
		);
	const lamp = put(rear, [w * 0.86, 0, 0.7]);
	out.rod(lamp, [lamp[0], lamp[1] + 1.5, lamp[2]], 0.015, dark, 6, false);
	out.rod(
		[lamp[0], lamp[1] + 1.45, lamp[2]],
		[lamp[0], lamp[1] + 1.75, lamp[2]],
		[0.22, 0.12],
		lit.warm,
		12,
	);
	void seed;
}
/** Chairs that belong to a play's table. */
export const atTable = ({ back, from, y, half }: Room): Seat[] => {
	const z = Math.max(back + 0.5, from - Math.min((from - back) * 0.78, 6));
	const middle = (z + from) / 2;
	void half;
	return [
		{
			at: [-0.75, y, middle],
			turn: Math.PI / 2 + 0.2,
			kind: "chair",
			band: "stage",
			row: 0,
		},
		{
			at: [1.15, y, middle],
			turn: -Math.PI / 2 - 0.3,
			kind: "chair",
			band: "stage",
			row: 0,
		},
	];
};
