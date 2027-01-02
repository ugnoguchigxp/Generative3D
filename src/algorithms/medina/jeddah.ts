/** A merchant's house of coral stone under white lime, held by beams of wood, with bays of fretted wood one over the other. */
import {
	bar,
	box,
	deck,
	edging,
	facing,
	of,
	parapet,
	pick,
	pierced,
	put,
	recess,
	shade,
	stained,
	type Built,
	type Frame,
	type At,
	type Hole,
	type Of,
	type Rgb,
	type V,
	type Yard,
} from "./build";
import { screenedRoom } from "./crowns";
import { far, inset } from "./ground";
import { laneWall, stretchOf } from "./lanes";
import type { Medina, Plot } from "./plan";
import { randomOf } from "../random";
import { roomBehind, shops } from "./shops";
import { colours, measures } from "./styles";
import { beyond, courtOf } from "./yazd";

/** A window behind two leaves of slats, in a frame that stands out, under a small hood. */
function casement(
	out: Built,
	f: Frame,
	x: number,
	y: number,
	wide: number,
	high: number,
	wood: Rgb,
	open: boolean,
) {
	const [frame, slats] = [
		of("timber", shade(wood, 0.88)),
		of("slats", wood, 5),
	];
	const [l, r] = [x - wide / 2, x + wide / 2];
	box(
		out,
		f,
		of("dark", [0.1, 0.09, 0.08]),
		[l, y, 0.005],
		[r, y + high, 0.03],
		"bdlrt",
	);
	for (const [a, b] of [
		[l, x],
		[x, r],
	] as const) {
		const lower = open ? y + high * 0.42 : y + high;
		box(out, f, slats, [a + 0.03, y, 0.03], [b - 0.03, lower, 0.07], "b");
		if (open)
			box(
				out,
				f,
				slats,
				[a + 0.03, y + high * 0.72, 0.03],
				[b - 0.03, y + high, 0.07],
				"b",
			);
	}
	for (const a of [l - 0.07, x - 0.03, r])
		box(out, f, frame, [a, y - 0.05, 0], [a + 0.07, y + high + 0.05, 0.1], "b");
	box(out, f, frame, [l - 0.12, y - 0.1, 0], [r + 0.12, y - 0.02, 0.16], "b");
	box(
		out,
		f,
		frame,
		[l - 0.14, y + high + 0.02, 0],
		[r + 0.14, y + high + 0.1, 0.2],
		"b",
	);
}
/** Beams laid into the wall, level all round: they show as thin lines of wood. */
function laced(
	out: Built,
	f: Frame,
	long: number,
	from: number,
	to: number,
	stuff: Of,
	holes: readonly Hole[],
) {
	for (let y = from; y < to; y += 1.13) {
		const cuts = holes
			.filter((it) => y > it.y - 0.2 && y < it.y + it.high + 0.25)
			.toSorted((a, b) => a.x - b.x);
		let x = 0;
		for (const it of cuts) {
			if (it.x - it.wide / 2 - 0.12 - x > 0.1)
				box(
					out,
					f,
					stuff,
					[x, y, 0],
					[it.x - it.wide / 2 - 0.12, y + 0.055, 0.016],
					"blr",
				);
			x = it.x + it.wide / 2 + 0.12;
		}
		if (long - x > 0.1)
			box(out, f, stuff, [x, y, 0], [long, y + 0.055, 0.016], "blr");
	}
}

export function jeddahHouse(it: Yard, t: Medina, plot: Plot, detached = false) {
	const { shape } = it;
	const chance = randomOf(plot.key, 21);
	const { first, storey, parapet: rail } = measures.jeddah;
	const lime = pick(colours.lime, chance());
	const bare = chance() < 0.12;
	const wall = of(
		bare ? "rubble" : "plaster",
		bare ? [0.8, 0.75, 0.66] : lime,
		chance() * 255,
	);
	const wood = pick(colours.wood, chance());
	const beam = of("timber", shade(wood, 1.02), 11);
	const { high, storeys, line, door } = plot;
	const roof = high - rail;
	const each = storeys > 1 ? (roof - first) / (storeys - 1) : storey;
	const crest = Math.floor(chance() * 3);
	const bold = chance() < 0.7;
	const rooms: (readonly At[])[] = [];
	const [from, to] = [plot.sides[door.side]!.a, plot.sides[door.side]!.b];
	const gate = gateOf(far(from, to), door.along);
	const half = gate.wide / 2;
	rooms.push(roomBehind(facing(from, to), [gate.x - half, gate.x + half], 0.3));
	for (const [i, side] of plot.sides.entries()) {
		const f = facing(side.a, side.b);
		const long = far(side.a, side.b);
		if (side.next >= 0) {
			const low = detached ? 0 : beyond(t, plot, i);
			if (low >= high) continue;
			pierced(shape, f, [0, long], [Math.max(0, low - 0.1), high], [], wall);
			if (plot.near)
				laced(
					shape,
					f,
					long,
					1.2 + Math.ceil((low - 1.2) / 1.13) * 1.13,
					roof,
					beam,
					[],
				);
			continue;
		}
		const many = long < 2.6 ? 0 : Math.max(1, Math.floor((long - 0.7) / 2.75));
		const pitch = long / Math.max(1, many);
		// What stands over what is the same all the way up: that is how these fronts are ordered.
		const kinds = Array.from({ length: many }, (_, k) => {
			const c = chance();
			const great =
				many === 1 ||
				(many % 2
					? k === (many - 1) / 2 || (k % 2 === 0 && many > 3)
					: k === 0 || k === many - 1);
			return great === bold
				? c < 0.85
					? "bay"
					: "leaves"
				: c < 0.22
					? "bay"
					: c < 0.92
						? "leaves"
						: "none";
		});
		if (!plot.near) {
			pierced(shape, f, [0, long], [0, high], [], wall);
			for (let s = 1; s < storeys; s++)
				for (const [k, kind] of kinds.entries()) {
					const [x, y] = [pitch * (k + 0.5), first + each * (s - 1)];
					if (kind === "bay")
						box(
							shape,
							f,
							of("slats", wood, 5),
							[x - 1, y + 0.5, 0],
							[x + 1, y + 3, 0.55],
							"b",
						);
					else if (kind === "leaves")
						box(
							shape,
							f,
							of("slats", wood, 5),
							[x - 0.5, y + 0.9, 0],
							[x + 0.5, y + 2.3, 0.08],
							"b",
						);
				}
			continue;
		}
		const main = i === door.side;
		const own =
			side.market && !main
				? shops(it, side, line, rooms, { wall, wood, head: "flat", chance })
				: undefined;
		const holes: Hole[] = own ? own.holes : [];
		if (main) holes.push(gate);
		if (!own)
			for (let k = 0; k < many; k++) {
				const x = pitch * (k + 0.5);
				if ((main && Math.abs(x - gate.x) < 1.9) || chance() < 0.3) continue;
				holes.push({ x, y: 1.5, wide: 0.85, high: 1.35, head: "flat" });
			}
		const top = first + 0.2;
		const lane = own
			? undefined
			: laneWall({
					long,
					room: side.room,
					roof,
					taken: holes.map((it) =>
						stretchOf(it, it.head === "round" ? 0.3 : 0.12),
					),
					wall,
					under: bare ? undefined : of("rubble", [0.7, 0.64, 0.55], 5),
					stone: of("ashlar", [0.66, 0.6, 0.5]),
					wood,
					head: "flat",
					chance,
				});
		const all = [...holes, ...(lane?.holes ?? [])];
		pierced(shape, f, [0, long], [0, top], all, wall);
		pierced(shape, f, [0, long], [top, high], [], wall);
		for (const hole of holes) {
			if (own) {
				box(
					shape,
					f,
					beam,
					[hole.x - hole.wide / 2 - 0.2, hole.high, 0],
					[hole.x + hole.wide / 2 + 0.2, hole.high + 0.16, 0.05],
					"b",
				);
			} else if (hole.head === "round") doorway(shape, f, hole, wall, wood);
			else {
				recess(shape, f, hole, 0.16, wall, of("dark", [0.12, 0.11, 0.1]));
				for (let x = hole.x - 0.36; x < hole.x + 0.4; x += 0.12)
					box(
						shape,
						f,
						of("iron", [0.24, 0.23, 0.22]),
						[x - 0.01, hole.y, -0.08],
						[x + 0.01, hole.y + hole.high, -0.06],
						"bd",
					);
				box(
					shape,
					f,
					beam,
					[hole.x - 0.62, hole.y + hole.high, 0],
					[hole.x + 0.62, hole.y + hole.high + 0.12, 0.04],
					"b",
				);
			}
		}
		own?.inside();
		laced(shape, f, long, 1.2, roof + 0.1, beam, all);
		lane?.dress(it, f);
		if (main && chance() < 0.7)
			put(it, "lantern", f, [Math.min(long - 0.3, gate.x + 1.25), 3, 0.24]);
		const deep = side.room > 2.6;
		for (let s = 1; s < storeys; s++)
			for (const [k, kind] of kinds.entries()) {
				const [x, y] = [pitch * (k + 0.5), first + each * (s - 1)];
				const wide = Math.min(1.12, (pitch - 0.4) / 2.2);
				if (kind === "bay" && deep)
					put(it, "roshan", f, [x, y + 0.1, 0], {
						scale: each / 3.4,
						wide: wide * (3.4 / each),
						tint: stained(wood),
					});
				else if (kind !== "none")
					casement(
						shape,
						f,
						x,
						y + 0.85,
						Math.min(1.15, pitch - 0.7),
						1.5,
						wood,
						chance() < 0.45,
					);
			}
		// The rail of the roof: small points, a row of arches, or screens of wood.
		const step = 0.5;
		if (crest === 0)
			for (let x = 0; x < long - 0.2; x += step) {
				const m = x + step / 2;
				box(
					shape,
					f,
					wall,
					[m - 0.17, high + 0.08, -0.22],
					[m + 0.17, high + 0.24, -0.02],
					"d",
				);
				box(
					shape,
					f,
					wall,
					[m - 0.09, high + 0.24, -0.2],
					[m + 0.09, high + 0.42, -0.04],
					"d",
				);
			}
		else if (crest === 1) {
			const n = Math.max(1, Math.floor(long / 1.05));
			for (let k = 0; k < n; k++) {
				const hole: Hole = {
					x: (long * (k + 0.5)) / n,
					y: roof + 0.32,
					wide: 0.52,
					high: 0.68,
					head: "round",
				};
				recess(
					shape,
					f,
					hole,
					0.01,
					wall,
					of("dark", [0.3, 0.29, 0.28]),
					0.015,
				);
				edging(
					shape,
					f,
					hole,
					0.06,
					0.03,
					of("plaster", shade(lime, 1.03)),
					0.06,
				);
			}
		} else {
			const n = Math.max(1, Math.round(long / 1.7));
			for (let k = 0; k < n; k++) {
				const [a, b] = [(long * k) / n, (long * (k + 1)) / n];
				box(
					shape,
					f,
					of("slats", wood, 5),
					[a + 0.05, high + 0.1, -0.12],
					[b - 0.05, high + 1, -0.07],
				);
				box(
					shape,
					f,
					beam,
					[a - 0.035, high, -0.15],
					[a + 0.035, high + 1.08, -0.04],
					"d",
				);
				box(shape, f, beam, [a, high + 1, -0.14], [b, high + 1.07, -0.05]);
			}
		}
	}
	const lid = of("plaster", shade(lime, 0.94), 9);
	parapet(
		shape,
		line,
		roof,
		high,
		0.24,
		wall,
		of("plaster", lime),
		0.045,
		0.08,
	);
	deck(shape, inset(line, 0.24), [], roof, lid);
	upper(it, t, plot, roof, { wall, wood, lid, chance });
}
/** A door for two camels' loads: carved leaves under a fan of lattice. */
const gateOf = (long: number, along: number): Hole => ({
	x: long < 2.7 ? long / 2 : Math.min(long - 1.35, Math.max(1.35, along)),
	y: 0.18,
	wide: Math.min(1.7, long - 0.5),
	high: 3.25,
	head: "round",
});
function doorway(out: Built, f: Frame, hole: Hole, wall: Of, wood: Rgb) {
	const { x, y, wide, high } = hole;
	const [leaf, frame] = [
		of("planks", wood, 60),
		of("timber", shade(wood, 0.8)),
	];
	recess(out, f, hole, 0.3, wall, leaf);
	edging(out, f, hole, 0.14, 0.05, of("plaster", [0.86, 0.81, 0.71]));
	const spring = y + high - wide / 2;
	box(
		out,
		f,
		frame,
		[x - wide / 2, spring - 0.08, -0.3],
		[x + wide / 2, spring + 0.08, -0.2],
		"b",
	);
	box(out, f, frame, [x - 0.05, y, -0.3], [x + 0.05, spring, -0.22], "bd");
	const w = wide / 2;
	for (const s of [-1, 1])
		for (let k = 0; k < 4; k++) {
			const [a, b] = [x + s * 0.12, x + s * (w - 0.1)];
			const y0 = y + 0.14 + ((spring - y - 0.2) * k) / 4;
			box(
				out,
				f,
				frame,
				[Math.min(a, b), y0, -0.3],
				[Math.max(a, b), y0 + (spring - y - 0.2) / 4 - 0.1, -0.25],
				"b",
			);
		}
	// Rays that go out from the middle of the bar, and two bows across them.
	const at = (r: number, a: number): V => [
		x + r * Math.cos(a),
		spring + 0.06 + r * Math.sin(a),
		-0.27,
	];
	const r = w - 0.07;
	for (let k = 1; k < 9; k++)
		bar(
			out,
			f,
			at(0.1, (k / 9) * Math.PI),
			at(r, (k / 9) * Math.PI),
			0.035,
			0.05,
			frame,
			[0, 0, 1],
		);
	for (const share of [0.13, 0.58])
		for (let k = 0; k < 8; k++)
			bar(
				out,
				f,
				at(r * share + 0.03, (k / 8) * Math.PI),
				at(r * share + 0.03, ((k + 1) / 8) * Math.PI),
				0.04,
				0.055,
				frame,
				[0, 0, 1],
			);
	box(
		out,
		f,
		of("ashlar", [0.66, 0.6, 0.5]),
		[x - w - 0.25, 0, -0.3],
		[x + w + 0.25, y + 0.005, 0.32],
		"bd",
	);
}
/** What stands on the roof: the head of the stairs, and a room of slats that lets the night wind through. */
function upper(
	it: Yard,
	t: Medina,
	plot: Plot,
	roof: number,
	{
		wall,
		wood,
		lid,
		chance,
	}: { wall: Of; wood: Rgb; lid: Of; chance: () => number },
) {
	const room = courtOf(plot, 0.62, 1.4);
	if (!room) return;
	const { at, wide, deep } = room;
	const rect = (x0: number, z0: number, x1: number, z1: number) => [
		at(x0, z1),
		at(x1, z1),
		at(x1, z0),
		at(x0, z0),
	];
	const [w, d] = [wide / 2, deep / 2];
	const head = rect(-w, -d, -w + 2.3, -d + 2.6);
	const { shape } = it;
	for (const [k, a] of head.entries())
		pierced(
			shape,
			facing(a, head[(k + 1) % 4]!),
			[0, far(a, head[(k + 1) % 4]!)],
			[roof, roof + 2.4],
			[],
			wall,
		);
	deck(shape, head, [], roof + 2.4, lid);
	if (chance() < t.values.crowns && wide > 4.8)
		screenedRoom(
			it,
			rect(-w + 2.5, -d, w, Math.min(d, -d + 3.6 + chance() * 1.4)),
			roof,
			2.5 + chance() * 0.4,
			wood,
		);
}
