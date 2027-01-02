/** A tower to live in: stone below, brick above, and lime laid on in lines about every floor and every window. */
import {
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
	type Frame,
	type At,
	type Hole,
	type Of,
	type Rgb,
	type Yard,
} from "./build";
import { zigzag } from "./crowns";
import { far, inset } from "./ground";
import { laneWall, stretchOf } from "./lanes";
import type { Medina, Plot } from "./plan";
import { randomOf } from "../random";
import { roomBehind, shops } from "./shops";
import { colours, measures } from "./styles";
import { beyond, courtOf } from "./yazd";

export const gypsum: Rgb = [0.875, 0.85, 0.8];
const dark = () => of("dark", [0.1, 0.09, 0.08]);

/** A window to look out of, and over it a half round one of coloured glass in a web of lime. */
function paired(
	it: Yard,
	f: Frame,
	x: number,
	y: number,
	wide: number,
	high: number,
	{
		wood,
		lime,
		wall,
		chance,
	}: { wood: Rgb; lime: Of; wall: Of; chance: () => number },
) {
	const { shape } = it;
	const hole: Hole = { x, y, wide, high, head: "flat" };
	recess(shape, f, hole, 0.16, wall, of("glass", [1, 1, 1], chance() * 255));
	const frame = of("timber", wood);
	for (const a of [x - wide / 2, x - 0.03, x + wide / 2 - 0.06])
		box(shape, f, frame, [a, y, -0.16], [a + 0.06, y + high, -0.1], "btd");
	for (const b of [y, y + high * 0.55, y + high - 0.06])
		box(
			shape,
			f,
			frame,
			[x - wide / 2, b, -0.16],
			[x + wide / 2, b + 0.055, -0.11],
			"blrd",
		);
	// One leaf stands open now and then.
	if (chance() < 0.35)
		box(
			shape,
			f,
			of("planks", shade(wood, 0.95), 70),
			[x - wide / 2 - 0.02, y, 0],
			[x - wide / 2 + 0.025, y + high, wide / 2],
			"b",
		);
	box(
		shape,
		f,
		frame,
		[x - wide / 2 - 0.12, y + high, -0.02],
		[x + wide / 2 + 0.12, y + high + 0.09, 0.13],
		"b",
	);
	box(
		shape,
		f,
		frame,
		[x - wide / 2 - 0.1, y - 0.08, -0.02],
		[x + wide / 2 + 0.1, y, 0.1],
		"b",
	);
	put(it, "takhrim", f, [x, y + high + 0.2, 0], { scale: wide * 1.04 });
	const w = wide / 2 + 0.04;
	for (const s of [-1, 1])
		box(
			shape,
			f,
			lime,
			[x + s * (w + 0.06) - 0.06, y - 0.1, 0],
			[x + s * (w + 0.06) + 0.06, y + high + 0.2, 0.022],
			"btd",
		);
	box(
		shape,
		f,
		lime,
		[x - w - 0.12, y - 0.24, 0],
		[x + w + 0.12, y - 0.1, 0.022],
		"b",
	);
}

const gateOf = (long: number, along: number): Hole => ({
	x: long < 2.2 ? long / 2 : Math.min(long - 1.1, Math.max(1.1, along)),
	y: 0.16,
	wide: 1.25,
	high: 2.45,
	head: "round",
});
export function sanaaHouse(it: Yard, t: Medina, plot: Plot, detached = false) {
	const { shape } = it;
	const chance = randomOf(plot.key, 22);
	const { first, storey, parapet: rail } = measures.sanaa;
	const brick = of("brick", pick(colours.brick, chance()), chance() * 255);
	const stone = of("ashlar", pick(colours.base, chance()), chance() * 255);
	const lime = of("plaster", shade(gypsum, 0.95 + chance() * 0.07));
	const wood = pick(
		[
			[0.37, 0.31, 0.27],
			[0.46, 0.5, 0.49],
			[0.44, 0.36, 0.3],
		] as const,
		chance(),
	);
	const { high, storeys, line, door } = plot;
	const roof = high - rail;
	const each = storeys > 1 ? (roof - first) / (storeys - 1) : storey;
	const based = Math.min(storeys - 1, storeys > 4 ? 2 : 1);
	const seam = first + each * (based - 1);
	const kinds = Array.from({ length: storeys }, () => Math.floor(chance() * 3));
	const washed = chance() < 0.25;
	const forms = Array.from({ length: storeys }, () => chance());
	const rooms: (readonly At[])[] = [];
	const [from, to] = [plot.sides[door.side]!.a, plot.sides[door.side]!.b];
	const gate = gateOf(far(from, to), door.along);
	const half = gate.wide / 2;
	rooms.push(roomBehind(facing(from, to), [gate.x - half, gate.x + half], 0.3));
	for (const [i, side] of plot.sides.entries()) {
		const f = facing(side.a, side.b);
		const long = far(side.a, side.b);
		const own = side.next >= 0;
		const low = own && !detached ? beyond(t, plot, i) : 0;
		if (low >= high) continue;
		const line_ = (y: number) => {
			// (On a wall that looks on a neighbour's roof there are only the two level lines.)
			if (y > low + 0.1)
				zigzag(
					it,
					side.a,
					side.b,
					y - 0.24,
					0.46,
					lime,
					own ? 3 : (kinds[Math.round((y - first) / each)] ?? 0),
				);
		};
		if (own) {
			if (low < seam)
				pierced(shape, f, [0, long], [Math.max(0, low - 0.1), seam], [], stone);
			pierced(
				shape,
				f,
				[0, long],
				[Math.max(seam, low - 0.1), high],
				[],
				brick,
			);
			if (plot.near)
				for (let s = based; s < storeys; s++) line_(first + each * (s - 1));
			if (plot.near) line_(roof);
			continue;
		}
		if (!plot.near) {
			pierced(shape, f, [0, long], [0, seam], [], stone);
			pierced(shape, f, [0, long], [seam, high], [], brick);
			const many = Math.max(1, Math.round(long / 2.2));
			for (let s = based; s < storeys; s++) {
				const y = first + each * (s - 1);
				box(shape, f, lime, [0, y - 0.18, 0], [long, y + 0.16, 0.02], "blrdt");
				for (let k = 0; k < many; k++) {
					const x = (long * (k + 0.5)) / many;
					box(
						shape,
						f,
						lime,
						[x - 0.52, y + 0.55, 0],
						[x + 0.52, y + 2.45, 0.02],
						"blrdt",
					);
					box(
						shape,
						f,
						dark(),
						[x - 0.36, y + 0.75, 0.02],
						[x + 0.36, y + 1.75, 0.035],
						"blrdt",
					);
				}
			}
			box(shape, f, lime, [0, roof - 0.1, 0], [long, high, 0.02], "blrd");
			continue;
		}
		const main = i === door.side;
		const stalls =
			side.market && !main
				? shops(it, side, line, rooms, {
						wall: stone,
						wood: [0.4, 0.3, 0.21],
						head: "flat",
						chance,
						high: 2.45,
					})
				: undefined;
		const holes: Hole[] = [...(stalls?.holes ?? [])];
		if (main) holes.push(gate);
		const many = long < 2 ? 0 : Math.max(1, Math.round((long - 0.5) / 2.05));
		const pitch = long / Math.max(1, many);
		const columns = Array.from({ length: many }, (_, k) => pitch * (k + 0.5));
		const lane = stalls
			? undefined
			: laneWall({
					long,
					room: side.room,
					roof,
					taken: holes.map((it) => stretchOf(it, 0.35)),
					wall: stone,
					stone,
					wood: [0.42, 0.31, 0.22],
					head: "round",
					chance,
				});
		pierced(
			shape,
			f,
			[0, long],
			[0, first],
			[...holes, ...(lane?.holes ?? [])],
			stone,
		);
		for (const hole of holes) {
			if (hole !== gate) continue;
			recess(shape, f, hole, 0.3, stone, of("planks", [0.42, 0.31, 0.22], 90));
			edging(shape, f, hole, 0.15, 0.04, lime);
			for (const y of [0.4, 1.1, 1.75])
				box(
					shape,
					f,
					of("iron", [0.3, 0.27, 0.24]),
					[hole.x - 0.6, y, -0.3],
					[hole.x + 0.6, y + 0.07, -0.27],
					"b",
				);
			box(
				shape,
				f,
				stone,
				[hole.x - 0.9, 0, -0.3],
				[hole.x + 0.9, 0.165, 0.34],
				"bd",
			);
		}
		stalls?.inside();
		lane?.dress(it, f);
		for (const hole of lane?.holes ?? [])
			edging(shape, f, hole, 0.09, 0.025, lime, hole.y < 0.5 ? 0 : 0.09);
		// Below, only slits: that is where the grain and the animals are.
		if (based > 1) {
			const slits = columns
				.filter(() => chance() < 0.7)
				.map((x): Hole => ({
					x,
					y: first + each * 0.42,
					wide: 0.24,
					high: 0.62,
					head: "round",
				}));
			pierced(shape, f, [0, long], [first, seam], slits, stone);
			for (const hole of slits) {
				recess(shape, f, hole, 0.25, stone, dark());
				edging(shape, f, hole, 0.09, 0.02, lime, 0.09);
			}
		}
		for (let s = based; s < storeys; s++) {
			const y = first + each * (s - 1);
			const grand = s === storeys - 1;
			// No floor has its windows quite as the next: more and slimmer ones, or fewer and broad ones.
			const form = grand ? 2 : Math.floor(forms[s]! * 3);
			const count = many < 2 ? many : Math.max(1, many + [1, 0, -1][form]!);
			const step = long / Math.max(1, count);
			const wide = Math.min([0.66, 0.92, 1.3][form]!, step - 0.68);
			const [sill, tall] = [
				y + (grand ? 0.55 : 0.68),
				form === 2 ? 1.02 : 1.08,
			];
			const windows = Array.from(
				{ length: wide < 0.4 ? 0 : count },
				(_, k): Hole => ({
					x: step * (k + 0.5),
					y: sill,
					wide,
					high: tall,
					head: "flat",
				}),
			);
			const face = washed && grand ? lime : brick;
			pierced(shape, f, [0, long], [y, y + each], windows, face);
			for (const { x } of windows)
				paired(it, f, x, sill, wide, tall, { wood, lime, wall: face, chance });
			// Between them, small holes for the air, ringed with lime.
			for (let k = 1; k < count; k++) {
				if (chance() < 0.45) continue;
				const hole: Hole = {
					x: step * k,
					y: sill + tall + 0.12,
					wide: 0.24,
					high: 0.34,
					head: "round",
				};
				recess(shape, f, hole, 0.01, brick, dark(), 0.012);
				edging(shape, f, hole, 0.075, 0.022, lime, 0.075, 4);
			}
			line_(y);
		}
		pierced(shape, f, [0, long], [roof, high], [], brick);
		line_(roof);
		// About the roof a white course, and points on it.
		zigzag(it, side.a, side.b, roof + 0.36, rail - 0.42, lime, 2);
		for (let x = 0.2; x < long - 0.15; x += 0.62) {
			box(
				shape,
				f,
				lime,
				[x, high + 0.07, -0.2],
				[x + 0.3, high + 0.22, -0.02],
				"d",
			);
			box(
				shape,
				f,
				lime,
				[x + 0.08, high + 0.22, -0.18],
				[x + 0.22, high + 0.36, -0.04],
				"d",
			);
		}
	}
	parapet(shape, line, roof, high, 0.24, brick, lime, 0.04, 0.07);
	deck(
		shape,
		inset(line, 0.24),
		[],
		roof,
		of("plaster", [0.72, 0.65, 0.55], 6),
	);
	// The room with the view, on top of all.
	const room = courtOf(plot, 0.62, 1);
	if (!room) return;
	const { at, wide, deep } = room;
	const [w, d] = [wide / 2, deep / 2];
	const crowned = chance() < t.values.crowns;
	const head = crowned
		? [at(-w, d), at(w, d), at(w, -d), at(-w, -d)]
		: [at(-w, -d + 2.4), at(-w + 2.2, -d + 2.4), at(-w + 2.2, -d), at(-w, -d)];
	const tall = crowned ? 2.9 : 2.3;
	for (const [k, a] of head.entries()) {
		const b = head[(k + 1) % 4]!;
		const f = facing(a, b, roof);
		const long = far(a, b);
		const many = crowned && plot.near ? Math.max(1, Math.round(long / 1.9)) : 0;
		const own = Array.from({ length: many }, (_, j): Hole => ({
			x: (long * (j + 0.5)) / many,
			y: 0.5,
			wide: Math.min(1.2, long / many - 0.5),
			high: 1.15,
			head: "flat",
		}));
		pierced(shape, f, [0, long], [0, tall], own, brick);
		for (const hole of own)
			paired(it, f, hole.x, hole.y, hole.wide, hole.high, {
				wood,
				lime,
				wall: brick,
				chance,
			});
		if (plot.near) zigzag(it, a, b, roof + tall - 0.42, 0.42, lime, 1);
		else box(shape, f, lime, [0, tall - 0.4, 0], [long, tall, 0.02], "blrd");
	}
	parapet(
		shape,
		head,
		roof + tall - 0.02,
		roof + tall + 0.32,
		0.2,
		brick,
		lime,
		0.05,
		0.07,
	);
	deck(
		shape,
		inset(head, 0.2),
		[],
		roof + tall,
		of("plaster", [0.74, 0.67, 0.57], 6),
	);
}
