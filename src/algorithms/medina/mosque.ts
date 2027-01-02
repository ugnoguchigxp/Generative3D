/** The mosque on the market street, in the manner of each town. It stands square: nothing about it is bent. */
import {
	box,
	deck,
	dome,
	edging,
	facing,
	of,
	parapet,
	pierced,
	polygon,
	prism,
	put,
	recess,
	ring,
	shade,
	HOME,
	turned,
	type At,
	type Frame,
	type Hole,
	type Of,
	type Rgb,
	type Yard,
} from "./build";
import { minaret, zigzag } from "./crowns";
import { far, inset, oblong, sidesOf } from "./ground";
import type { Medina, Plot } from "./plan";
import { quad, sheet, within } from "../house/pieces";
import { gypsum } from "./sanaa";
import { paleBrick, turquoise } from "./yazd";

const cobalt: Rgb = [0.31, 0.385, 0.5];
const cream: Rgb = [0.86, 0.81, 0.69];
const rect = (x0: number, z0: number, x1: number, z1: number): At[] =>
	oblong(x0, z0, x1, z1).line;
/** Walls round an outline with arches in them, looking in or out. */
function arcade(
	{ shape }: Yard,
	line: readonly At[],
	high: number,
	inward: boolean,
	{
		wide,
		tall,
		each,
		wall,
		back,
		deep,
		trim,
	}: {
		wide: number;
		tall: number;
		each: number;
		wall: Of;
		back: Of;
		deep: number;
		trim: Of;
	},
	skip: readonly number[] = [],
) {
	for (const [i, [a, b]] of sidesOf(line).entries()) {
		if (skip.includes(i)) continue;
		const f = inward ? facing(b, a) : facing(a, b);
		const long = far(a, b);
		const many = Math.max(1, Math.floor((long - 0.5) / each));
		const holes = Array.from({ length: many }, (_, k): Hole => ({
			x: (long * (k + 0.5)) / many,
			y: 0,
			wide,
			high: tall,
			head: "pointed",
		}));
		pierced(shape, f, [0, long], [0, high], holes, wall);
		for (const it of holes) {
			recess(shape, f, it, deep, wall, back);
			edging(shape, f, it, 0.09, 0.03, trim);
		}
	}
}

export function mosque(it: Yard, t: Medina, plot: Plot) {
	const xs = plot.line.map((p) => p[0]);
	const zs = plot.line.map((p) => p[1]);
	const [x0, x1, z0, z1] = [
		Math.min(...xs),
		Math.max(...xs),
		Math.min(...zs),
		Math.max(...zs),
	];
	({ yazd: persian, jeddah: coast, sanaa: highland })[t.values.style](
		it,
		x0,
		z0,
		x1,
		z1,
	);
}

/** A gate far higher than the hall, with two slim towers on it, a court, and a dome of glazed tiles at the back. */
function persian(it: Yard, x0: number, z0: number, x1: number, z1: number) {
	const { shape } = it;
	const mid = (x0 + x1) / 2;
	const brick = of("brick", shade(paleBrick, 0.97), 5);
	const tile = of("tile", turquoise, 7);
	const deepBlue = of("tile", cobalt, 9);
	const pale = of("plaster", cream);
	const roof = 6.2;
	const line = rect(x0, z0, x1, z1);
	const front = facing(line[0]!, line[1]!);
	const long = x1 - x0;
	const [gw, gh, gd] = [9.4, 15.4, 3];
	const side = (long - gw) / 2;
	for (const [a, b] of [
		[0, side],
		[long - side, long],
	] as const) {
		const holes = [0.28, 0.72].map((k): Hole => ({
			x: a + (b - a) * k,
			y: 0.5,
			wide: 2.5,
			high: 4.4,
			head: "pointed",
		}));
		pierced(shape, front, [a, b], [0, roof + 0.7], holes, brick);
		for (const hole of holes) {
			recess(shape, front, hole, 0.35, brick, of("plaster", [0.8, 0.7, 0.55]));
			edging(shape, front, hole, 0.14, 0.03, tile, 0.14);
		}
		box(
			shape,
			front,
			deepBlue,
			[a, roof - 0.35, 0],
			[b, roof - 0.05, 0.03],
			"blr",
		);
	}
	for (const [i, [a, b]] of sidesOf(line).entries())
		if (i)
			pierced(
				shape,
				facing(a, b),
				[0, far(a, b)],
				[0, roof + 0.7],
				[],
				of("earth", [0.75, 0.62, 0.47], 9),
			);
	parapet(shape, line, roof, roof + 0.7, 0.35, brick, brick, 0.06, 0.1);

	// The gate.
	const g = facing([mid - gw / 2, z1 + 0.5], [mid + gw / 2, z1 + 0.5]);
	const arch: Hole = {
		x: gw / 2,
		y: 0,
		wide: 5.2,
		high: 11.6,
		head: "pointed",
	};
	pierced(shape, g, [0, gw], [0, gh], [arch], brick, 0, 10);
	recess(shape, g, arch, gd, brick, undefined, 0, 10);
	for (const [w, proud, stuff] of [
		[0.62, 0.03, deepBlue],
		[0.2, 0.06, tile],
	] as const)
		edging(shape, g, arch, w, proud, stuff, 0, 10);
	// Bands of tile about the whole of it.
	for (const [off, w, stuff] of [
		[0.18, 0.5, tile],
		[0.78, 0.22, deepBlue],
	] as const) {
		for (const x of [off, gw - off - w])
			box(shape, g, stuff, [x, 0.9, 0], [x + w, gh - off, 0.04], "b");
		box(
			shape,
			g,
			stuff,
			[off + w, gh - off - w, 0],
			[gw - off - w, gh - off, 0.04],
			"b",
		);
	}
	const panel = [gh - 2.3, gh - 1.15] as const;
	box(
		shape,
		g,
		deepBlue,
		[1.35, panel[0], 0],
		[gw - 1.35, panel[1], 0.045],
		"b",
	);
	const n = 11;
	for (let k = 0; k < n; k++) {
		const x = 1.75 + ((gw - 3.5) * k) / (n - 1);
		box(
			shape,
			g,
			pale,
			[x - 0.13, panel[0] + 0.25, 0.045],
			[x + 0.13, panel[1] - 0.25, 0.06],
			"b",
		);
	}
	// Inside it: a lower door under tiers of small niches, each row out over the last.
	const back = -gd;
	const door: Hole = {
		x: gw / 2,
		y: 0.3,
		wide: 2.1,
		high: 3.9,
		head: "pointed",
	};
	pierced(shape, g, [1.8, gw - 1.8], [0, 6], [door], pale, back);
	recess(
		shape,
		g,
		door,
		0.5,
		brick,
		of("planks", [0.34, 0.24, 0.17], 80),
		back,
	);
	edging(
		shape,
		{ ...g, at: [g.at[0], g.at[1], g.at[2] + back] },
		door,
		0.22,
		0.04,
		tile,
	);
	pierced(shape, g, [1.8, gw - 1.8], [6, 12.2], [], deepBlue, back);
	box(shape, g, tile, [2.1, 5.2, back], [gw - 2.1, 5.55, back + 0.05], "b");
	stalactites(it, g, gw / 2, 6.6, 2.58, 2.75, { pale, tile, deepBlue });
	const top = rect(mid - gw / 2, z1 + 0.5 - 3.6, mid + gw / 2, z1 + 0.5);
	for (const [i, [a, b]] of sidesOf(top).entries())
		if (i) pierced(shape, facing(a, b), [0, far(a, b)], [0, gh], [], brick);
	deck(shape, top, [], gh, brick);
	box(shape, g, brick, [-0.1, gh - 0.05, -3.7], [gw + 0.1, gh + 0.3, 0.1], "d");
	for (const s of [-1, 1])
		minaret(
			it,
			[mid + s * (gw / 2 - 1.05), z1 - 0.6],
			gh + 0.3,
			[
				{ sides: 8, wide: [1.05, 1.05], high: 1.1, of: brick },
				{
					sides: 0,
					wide: [0.92, 0.8],
					high: 8.2,
					of: brick,
					bands: tile,
					gallery: { out: 0.5, of: brick, rail: tile },
				},
				{ sides: 0, wide: [0.6, 0.55], high: 2.4, of: deepBlue },
			],
			{ r: 0.66, high: 1.05, of: tile, keel: 0.7 },
		);

	const court = rect(mid - 8, z0 + 14.5, mid + 8, z1 - 6);
	const wood = of("planks", [0.45, 0.34, 0.24], 30);
	arcade(it, court, roof, true, {
		wide: 2.4,
		tall: 4.6,
		each: 3.1,
		wall: brick,
		back: wood,
		deep: 1.4,
		trim: tile,
	});
	const hall: At = [mid, z0 + 7];
	deck(
		shape,
		inset(line, 0.35),
		[court],
		roof,
		of("earth", [0.77, 0.65, 0.5], 3),
	);
	deck(shape, court, [], 0.02, of("paving", [0.72, 0.62, 0.49], 200));
	const cube = rect(hall[0] - 6.3, hall[1] - 6.3, hall[0] + 6.3, hall[1] + 6.3);
	for (const [a, b] of sidesOf(cube))
		pierced(
			shape,
			facing(a, b),
			[0, 12.6],
			[roof - 0.1, roof + 3.6],
			[],
			brick,
		);
	deck(shape, cube, [], roof + 3.6, brick);
	glazed(it, hall, roof + 3.6, 5.3, tile, deepBlue, brick);
	for (const s of [-1, 1])
		for (let k = 0; k < 4; k++)
			dome(
				shape,
				[mid + s * 11.4, z1 - 8.5 - k * 5],
				roof - 0.05,
				1.7,
				0.9,
				of("earth", [0.78, 0.66, 0.52], 60 + k),
			);
}
/** The half vault over a gate: row over row of small pointed cells, each row out over the one below, till they close at the front. */
function stalactites(
	{ shape }: Yard,
	f: Frame,
	x: number,
	foot: number,
	wide: number,
	deep: number,
	{ pale, tile, deepBlue }: Record<"pale" | "tile" | "deepBlue", Of>,
) {
	const rows = 7;
	const each = 0.68;
	const share = (row: number) => Math.cos(((row / rows) * Math.PI) / 2) ** 0.8;
	const at = (
		row: number,
		k: number,
		many: number,
	): readonly [number, number] => {
		const a = Math.PI * (1 - k / many);
		return [
			x + wide * share(row) * Math.cos(a),
			-0.1 - deep * share(row) * Math.sin(a),
		];
	};
	for (let row = 0; row < rows; row++) {
		const many = 12 - row;
		const y = foot + row * each;
		for (let k = 0; k < many; k++) {
			const [p, q] = [at(row, k, many), at(row, k + 1, many)];
			const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
			const own = within(
				f,
				[p[0], y, p[1]],
				Math.atan2(-(q[1] - p[1]), q[0] - p[0]),
			);
			pierced(shape, own, [0, long], [0, each], [], pale);
			const cell: Hole = {
				x: long / 2,
				y: 0.06,
				wide: long * 0.72,
				high: each * 0.86,
				head: "pointed",
			};
			sheet(
				shape,
				own,
				ring(cell, 0, 0, 4),
				[],
				0.012,
				[tile, pale, deepBlue, pale][(k + row * 2) % 4]!,
			);
			edging(shape, own, cell, 0.035, 0.05, row % 2 ? tile : deepBlue, 0.02, 4);
			// The ledge that carries the next row, seen from below.
			if (row + 1 >= rows) continue;
			const [r, s] = [at(row + 1, k, many), at(row + 1, k + 1, many)];
			quad(
				shape,
				f,
				[
					[p[0], y + each, p[1]],
					[q[0], y + each, q[1]],
					[s[0], y + each, s[1]],
					[r[0], y + each, r[1]],
				],
				pale,
				{ open: [0.8, 0.8, 0.8, 0.8] },
			);
		}
	}
}
/** A dome drawn up to a point, on a drum with a band round it, with lozenges in its glaze. */
function glazed(
	it: Yard,
	at: At,
	foot: number,
	r: number,
	tile: Of,
	band: Of,
	brick: Of,
) {
	const { shape } = it;
	prism(shape, at, 8, [r * 1.13, r * 1.13], [foot, foot + 1.1], brick);
	deck(shape, polygon(at, 8, r * 1.13), [], foot + 1.1, brick);
	turned(
		shape,
		HOME,
		[at[0], foot + 1.1, at[1]],
		[
			[r, 0],
			[r, 1.7],
		],
		band,
		32,
	);
	for (const y of [1.15, 2.6])
		turned(
			shape,
			HOME,
			[at[0], foot + y, at[1]],
			[
				[r + 0.04, 0],
				[r + 0.04, 0.2],
			],
			tile,
			32,
		);
	dome(shape, at, foot + 2.8, r, r * 1.08, tile, {
		sides: 32,
		rows: 14,
		keel: 0.55,
	});
	put(it, "alem", HOME, [at[0], foot + 2.75 + r * 1.08 * 1.1, at[1]], {
		scale: 2,
	});
}

/** White, with a rail of points, and one tower that grows slimmer from gallery to gallery. */
function coast(it: Yard, x0: number, z0: number, x1: number, z1: number) {
	const { shape } = it;
	const lime = of("plaster", [0.905, 0.89, 0.85], 12);
	const wood = of("slats", [0.35, 0.295, 0.265], 4);
	const roof = 6;
	const line = rect(x0, z0, x1, z1);
	arcade(it, line, roof + 0.9, false, {
		wide: 1.7,
		tall: 3.9,
		each: 3.3,
		wall: lime,
		back: wood,
		deep: 0.35,
		trim: of("plaster", [0.84, 0.78, 0.67]),
	});
	for (const [a, b] of sidesOf(line)) {
		const f = facing(a, b);
		for (let x = 0.1; x < far(a, b) - 0.4; x += 0.62) {
			box(
				shape,
				f,
				lime,
				[x, roof + 0.95, -0.24],
				[x + 0.42, roof + 1.2, -0.02],
				"d",
			);
			box(
				shape,
				f,
				lime,
				[x + 0.12, roof + 1.2, -0.22],
				[x + 0.3, roof + 1.5, -0.04],
				"d",
			);
		}
		box(
			shape,
			f,
			of("plaster", [0.84, 0.78, 0.67]),
			[0, roof - 0.5, 0],
			[far(a, b), roof - 0.3, 0.07],
			"b",
		);
	}
	parapet(shape, line, roof, roof + 0.9, 0.26, lime, lime, 0.04, 0.06);
	const court = rect(x0 + 5, z0 + 10, x1 - 5, z1 - 5);
	arcade(it, court, roof, true, {
		wide: 1.8,
		tall: 4,
		each: 2.6,
		wall: lime,
		back: of("dark", [0.2, 0.18, 0.16]),
		deep: 1.6,
		trim: of("plaster", [0.82, 0.75, 0.63]),
	});
	deck(
		shape,
		inset(line, 0.26),
		[court],
		roof,
		of("plaster", [0.83, 0.79, 0.71], 5),
	);
	deck(shape, court, [], 0.02, of("paving", [0.76, 0.72, 0.65], 200));
	const mid = (x0 + x1) / 2;
	prism(shape, [mid, z0 + 5], 8, [3.6, 3.6], [roof - 0.05, roof + 1.5], lime);
	dome(shape, [mid, z0 + 5], roof + 1.45, 3.4, 3, lime, {
		sides: 28,
		rows: 10,
		keel: 0.15,
	});
	put(it, "alem", HOME, [mid, roof + 4.4, z0 + 5], { scale: 1.5 });
	const at: At = [x0 + 2.6, z1 - 2.6];
	const rail = of("slats", [0.39, 0.33, 0.29], 5);
	minaret(
		it,
		at,
		0,
		[
			{ sides: 4, wide: [2.3, 2.25], high: 9, of: lime },
			{
				sides: 8,
				wide: [1.5, 1.42],
				high: 6.6,
				of: lime,
				windows: of("dark", [0.2, 0.18, 0.16]),
				gallery: { out: 0.75, of: lime, rail, roof: false },
			},
			{
				sides: 8,
				wide: [1.16, 1.08],
				high: 5.4,
				of: lime,
				windows: of("dark", [0.2, 0.18, 0.16]),
				gallery: { out: 0.6, of: lime, rail },
			},
			{ sides: 0, wide: [0.72, 0.66], high: 3, of: lime },
		],
		{ r: 0.78, high: 1.1, of: lime, keel: 0.4 },
	);
	// (Where the square foot ends, it is taken in to eight sides.)
	prism(shape, at, 4, [2.3, 1.5], [9, 9.6], lime);
}

/** Low white domes about a court, and a tower of brick with lines of lime wound about it under a ribbed cap. */
function highland(it: Yard, x0: number, z0: number, x1: number, z1: number) {
	const { shape } = it;
	const lime = of("plaster", gypsum, 14);
	const stone = of("ashlar", [0.5, 0.45, 0.39], 8);
	const brick = of("brick", [0.545, 0.435, 0.37], 5);
	const roof = 5.4;
	const line = rect(x0, z0, x1, z1);
	for (const [a, b] of sidesOf(line)) {
		const f = facing(a, b);
		const long = far(a, b);
		const many = Math.floor(long / 3);
		const holes = Array.from({ length: many }, (_, k): Hole => ({
			x: (long * (k + 0.5)) / many,
			y: 2.7,
			wide: 0.75,
			high: 1.5,
			head: "round",
		}));
		pierced(shape, f, [0, long], [0, 2], [], stone);
		pierced(shape, f, [0, long], [2, roof + 0.9], holes, lime);
		for (const hole of holes) {
			recess(shape, f, hole, 0.25, lime, of("glass", [1, 1, 1], 20));
			edging(shape, f, hole, 0.1, 0.03, lime, 0.1);
		}
		zigzag(it, a, b, roof, 0.55, of("plaster", [0.94, 0.92, 0.86]), 2, 0.05);
	}
	const f = facing(line[0]!, line[1]!);
	const gate: Hole = {
		x: (x1 - x0) / 2,
		y: 0.02,
		wide: 2,
		high: 3.6,
		head: "pointed",
	};
	const w = 2.1;
	box(shape, f, lime, [gate.x - w, 0, 0], [gate.x + w, roof + 1.6, 0.5], "bf");
	pierced(
		shape,
		f,
		[gate.x - w, gate.x + w],
		[0, roof + 1.6],
		[{ ...gate, y: 0 }],
		lime,
		0.5,
	);
	recess(shape, f, gate, 0.44, lime, of("planks", [0.37, 0.27, 0.19], 50), 0.5);
	parapet(shape, line, roof, roof + 0.9, 0.3, lime, lime, 0.05, 0.08);
	const court = rect(x0 + 6.5, z0 + 11.5, x1 - 6.5, z1 - 6);
	arcade(it, court, roof, true, {
		wide: 1.9,
		tall: 3.9,
		each: 2.5,
		wall: lime,
		back: of("dark", [0.25, 0.22, 0.19]),
		deep: 1.6,
		trim: lime,
	});
	deck(
		shape,
		inset(line, 0.3),
		[court],
		roof,
		of("plaster", [0.79, 0.73, 0.63], 5),
	);
	deck(shape, court, [], 0.02, of("paving", [0.6, 0.55, 0.48], 200));
	const mid = (x0 + x1) / 2;
	for (const [dx, r] of [
		[-8.8, 3],
		[0, 4],
		[8.8, 3],
	] as const) {
		const at: At = [mid + dx, z0 + 5.6];
		prism(shape, at, 8, [r * 1.1, r * 1.1], [roof - 0.05, roof + 1.1], lime);
		dome(shape, at, roof + 1.05, r, r * 0.86, lime, {
			sides: 26,
			rows: 10,
			keel: 0.1,
		});
		put(it, "alem", HOME, [at[0], roof + 1 + r * 0.87, at[1]], { scale: 1.3 });
	}
	const at: At = [x1 - 3.2, z1 - 3.2];
	const wash = of("plaster", [0.92, 0.895, 0.83], 3);
	minaret(
		it,
		at,
		0,
		[
			{ sides: 4, wide: [2.5, 2.4], high: 7, of: lime },
			{
				sides: 0,
				wide: [1.65, 1.5],
				high: 10.5,
				of: brick,
				bands: wash,
				gallery: { out: 0.75, of: lime, rail: lime },
			},
			{
				sides: 8,
				wide: [1.2, 1.12],
				high: 5.2,
				of: lime,
				windows: of("dark", [0.3, 0.26, 0.22]),
			},
		],
		{ r: 1.26, high: 1.75, of: lime, ribs: wash },
	);
	prism(shape, at, 4, [2.4, 1.6], [7, 7.7], lime);
}
