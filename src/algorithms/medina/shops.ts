/** The shops on the market street: each has one trade, and shows it from the counter to the leaves of its doors. */
import {
	bar,
	box,
	facing,
	of,
	pick,
	put,
	recess,
	sail,
	shade,
	type FittingName,
	type Frame,
	type Hole,
	type Of,
	type P,
	type Rgb,
	type V,
	type Yard,
} from "./build";
import { far, outward, sidesOf, within, type At } from "./ground";
import type { Side } from "./plan";
import { point, quad, sheet, within as placed } from "../house/pieces";

const cloths: readonly Rgb[] = [
	[0.79, 0.72, 0.6],
	[0.62, 0.45, 0.37],
	[0.69, 0.58, 0.43],
	[0.43, 0.48, 0.51],
	[0.54, 0.4, 0.36],
	[0.42, 0.5, 0.45],
];
export const clothOf = (chance: number) =>
	of("cloth", pick(cloths, chance), chance * 255);

/** What a thing is multiplied by where it stands, so that no two in a row are quite alike. */
const clays: readonly Rgb[] = [
	[1, 1, 1],
	[1.12, 1.06, 0.98],
	[0.9, 0.8, 0.72],
	[1.08, 0.95, 0.87],
	[0.82, 0.84, 0.84],
];
const dyes: readonly Rgb[] = [
	[1, 1, 1],
	[0.86, 0.98, 1.12],
	[1.14, 0.98, 0.84],
	[0.92, 1.06, 0.92],
];
const rugs: readonly Rgb[] = [
	[1, 1, 1],
	[0.62, 1.05, 1.34],
	[1.2, 1.38, 1.15],
	[0.76, 1.24, 1.14],
	[1.05, 0.8, 0.78],
];
const coppers: readonly Rgb[] = [
	[1, 1, 1],
	[1.1, 1.2, 1.05],
	[0.9, 0.86, 0.84],
];
/** A thing that is sold: how much room it takes along a shelf, how large it is there, and how far its size may stray. */
type Good = {
	name: FittingName;
	wide: number;
	scale?: number;
	stray?: number;
	tints?: readonly Rgb[];
	turns?: boolean;
};
const jars: readonly Good[] = [
	{ name: "jar", wide: 0.46, stray: 0.22, tints: clays, turns: true },
	{ name: "crock", wide: 0.6, stray: 0.2, tints: clays, turns: true },
	{
		name: "jar",
		wide: 0.36,
		scale: 0.72,
		stray: 0.2,
		tints: clays,
		turns: true,
	},
];
type Trade = {
	counter: readonly Good[];
	shelf: readonly Good[];
	ground: readonly Good[];
	/** What hangs from the rail over the counter, and on the leaves of the doors. */
	rail: readonly (Good | "drape")[];
	leaf: readonly (Good | "drape")[];
};
const small = (scale: number): Good => ({
	name: "crock",
	wide: 0.58 * scale + 0.05,
	scale,
	stray: 0.12,
	tints: clays,
	turns: true,
});
const lantern: Good = { name: "lantern", wide: 0.5, stray: 0.25 };
const tray: Good = { name: "tray", wide: 0.6, stray: 0.3, tints: coppers };
const rug: Good = { name: "rug", wide: 0.76, scale: 0.6, tints: rugs };
const trades: Record<"spice" | "copper" | "cloth" | "clay", Trade> = {
	spice: {
		counter: [{ name: "bins", wide: 1.24 }],
		shelf: [
			small(0.42),
			small(0.36),
			{ name: "basket", wide: 0.36, scale: 0.7, tints: clays, turns: true },
		],
		ground: [
			{ name: "spice", wide: 1.28 },
			{ name: "basket", wide: 0.52, stray: 0.1, tints: clays, turns: true },
			{ name: "spice", wide: 1.28 },
		],
		rail: [{ name: "scales", wide: 0.6 }, lantern],
		leaf: [{ name: "scales", wide: 0.6 }],
	},
	copper: {
		counter: [
			{ name: "pots", wide: 0.8, stray: 0.15 },
			{ name: "copper", wide: 1.12, scale: 0.85 },
		],
		shelf: [
			{ name: "pots", wide: 0.8, stray: 0.1 },
			{ name: "pots", wide: 0.58, scale: 0.72, stray: 0.1 },
		],
		ground: [{ name: "copper", wide: 1.14 }],
		rail: [lantern, tray, lantern],
		leaf: [tray],
	},
	cloth: {
		counter: [{ name: "bolts", wide: 0.84, tints: dyes }],
		shelf: [{ name: "bolts", wide: 0.82, tints: dyes }],
		ground: [{ name: "rugs", wide: 1.36 }],
		rail: ["drape"],
		leaf: [rug, "drape"],
	},
	clay: {
		counter: [{ name: "bowls", wide: 0.78 }, small(0.55)],
		shelf: [{ name: "bowls", wide: 0.76 }, small(0.5)],
		ground: jars,
		rail: [lantern],
		leaf: [],
	},
};
export type TradeName = keyof typeof trades;
export const tradeOf = (chance: number) =>
	pick(["spice", "copper", "cloth", "clay"] as const, chance);

/** Sets goods side by side, as many as there is room for between two places. */
function lined(
	it: Yard,
	f: Frame,
	goods: readonly Good[],
	[from, to]: readonly [number, number],
	[y, z]: readonly [number, number],
	chance: () => number,
	{ indoors = false, gaps = 0 } = {},
) {
	const row: Good[] = [];
	let left = to - from;
	const fitting = () => goods.filter(({ wide }) => wide <= left);
	for (let fits = fitting(); fits.length; fits = fitting()) {
		const own = pick(fits, chance());
		row.push(own);
		left -= own.wide;
	}
	// What is left over lies between them, so that no end of a shelf stays bare.
	const between = left / row.length;
	let x = from + between / 2;
	for (const { name, wide, scale = 1, stray = 0, tints, turns } of row) {
		if (chance() >= gaps)
			put(it, name, f, [x + wide / 2, y, z + (chance() - 0.5) * 0.05], {
				turn: turns ? chance() * 6.28 : (chance() - 0.5) * 0.12,
				scale: scale * (1 - stray * chance()),
				tint: tints && pick(tints, chance()),
				indoors,
			});
		x += wide + between;
	}
}
/** On a table of this trade, and on the ground before it. */
export function laidOut(
	it: Yard,
	f: Frame,
	trade: TradeName,
	where: "counter" | "ground",
	along: readonly [number, number],
	at: readonly [number, number],
	chance: () => number,
) {
	lined(it, f, trades[trade][where], along, at, chance);
}
/** A cloth that hangs straight down from a rail, in folds. */
function drape(
	{ shape }: Yard,
	f: Frame,
	[x, top, z]: V,
	[wide, long]: readonly [number, number],
	stuff: Of,
) {
	const folds = 8;
	const at = (k: number, y: number): V => [
		x + wide * (k / folds - 0.5),
		y,
		z + (k % 2 ? 0.035 : -0.01),
	];
	for (let k = 0; k < folds; k++) {
		const [a, b, c, d] = [
			at(k, top - long),
			at(k + 1, top - long),
			at(k + 1, top),
			at(k, top),
		];
		const along = (wide * k) / folds;
		quad(shape, f, [a, b, c, d], stuff, { from: [along, 0] });
		quad(shape, f, [b, a, d, c], stuff, { from: [-along - wide / folds, 0] });
	}
}
/** A strip of cloth with a scalloped hem, along x from `l` to `r`, seen from both sides. */
function valance(
	{ shape }: Yard,
	f: Frame,
	[l, r]: readonly [number, number],
	top: number,
	z: number,
	stuff: Of,
) {
	const many = Math.max(2, Math.round((r - l) / 0.24));
	const step = (r - l) / many;
	const hem = (k: number): P[] => [
		[l + step * (k + 1), top - 0.13],
		[l + step * (k + 0.75), top - 0.2],
		[l + step * (k + 0.25), top - 0.2],
	];
	const line: P[] = [
		[r, top],
		[l, top],
		[l, top - 0.13],
		...Array.from({ length: many }, (_, k) => hem(k).toReversed()).flat(),
	];
	sheet(shape, f, line, [], z, stuff);
	sheet(
		shape,
		placed(f, [0, 0, z], Math.PI),
		line.map(([x, y]): P => [-x, y]).toReversed(),
		[],
		0.004,
		stuff,
	);
}
/** A cloth that keeps the sun off, on two poles let into the wall above the doors: nothing of it stands in the street. */
function awning(
	it: Yard,
	f: Frame,
	[l, r]: readonly [number, number],
	high: number,
	wood: Of,
	chance: () => number,
) {
	const { shape } = it;
	const cloth = clothOf(chance());
	const [y, out, drop] = [
		high + 0.36,
		1.25 + chance() * 0.35,
		0.4 + chance() * 0.2,
	];
	const at = (x: number, h: number, z: number) => point(f, [x, h, z]);
	sail(
		shape,
		[
			at(l - 0.25, y, 0.03),
			at(r + 0.25, y, 0.03),
			at(r + 0.22, y - drop, out),
			at(l - 0.22, y - drop, out),
		],
		0.07,
		cloth,
	);
	valance(it, f, [l - 0.22, r + 0.22], y - drop + 0.01, out + 0.012, cloth);
	const rail = y - drop - 0.03;
	bar(
		shape,
		f,
		[l - 0.26, rail, out - 0.03],
		[r + 0.26, rail, out - 0.03],
		0.045,
		0.045,
		wood,
	);
	for (const x of [l - 0.2, r + 0.2])
		bar(
			shape,
			f,
			[x, y - 0.03, -0.02],
			[x, rail, out - 0.03],
			0.045,
			0.055,
			wood,
		);
}

/** What is within one opening: the room behind it, its shelves and counter, and all that is hung and set out. */
function shop(
	it: Yard,
	f: Frame,
	{ x: mid, wide, high, head }: Hole,
	depth: number,
	/** Metres of wall between it and the next. */
	beside: number,
	wood: Rgb,
	name: TradeName,
	chance: () => number,
) {
	const { shape } = it;
	const { shelf, rail, leaf } = trades[name];
	const [l, r] = [mid - wide / 2, mid + wide / 2];
	const plank = of("planks", shade(wood, 0.95), chance() * 255);
	const beam = of("timber", shade(wood, 0.8), chance() * 255);
	const board = of("timber", shade(wood, 1.1), chance() * 255);
	const back = of("plaster", shade([0.56, 0.48, 0.39], 0.9 + 0.25 * chance()));
	// The room: a little wider than its opening, and darker towards the back.
	box(
		shape,
		f,
		back,
		[l - 0.3, 0, -depth - 0.1],
		[r + 0.3, high + 0.3, -depth],
		"blrtd",
		0.55,
	);
	for (const [x, but] of [
		[l - 0.32, "blftd"],
		[r + 0.22, "brftd"],
	] as const)
		box(shape, f, back, [x, 0, -depth], [x + 0.1, high + 0.3, -0.2], but, 0.75);
	box(
		shape,
		f,
		of("planks", shade(wood, 0.7)),
		[l - 0.3, high + 0.2, -depth],
		[r + 0.3, high + 0.3, -0.2],
		"btlrf",
		0.6,
	);
	box(
		shape,
		f,
		of("ashlar", [0.6, 0.53, 0.44]),
		[l - 0.3, 0, -depth],
		[r + 0.3, 0.16, 0.18],
		"bd",
	);
	// Shelves on all three walls: going by, one sees the side ones, and not the one at the back.
	const walls = [
		{
			own: placed(f, [l - 0.22, 0, 0], Math.PI / 2),
			from: 0.45,
			to: depth - 0.34,
		},
		{
			own: placed(f, [r + 0.22, 0, 0], -Math.PI / 2),
			from: 0.34 - depth,
			to: -0.45,
		},
		{ own: placed(f, [0, 0, -depth]), from: l - 0.2, to: r + 0.2 },
	];
	for (const { own, from, to } of walls)
		for (const y of [0.86, 1.36, 1.86]) {
			box(shape, own, board, [from, y - 0.035, 0], [to, y, 0.33], "b");
			lined(it, own, shelf, [from + 0.03, to - 0.03], [y, 0.17], chance, {
				indoors: true,
				gaps: 0.1,
			});
		}
	// A counter over most of the opening; beside it one goes in.
	const left = chance() < 0.5;
	const room = Math.min(0.72, wide * 0.32);
	const [a, b] = left ? [l + 0.03, r - room] : [l + room, r - 0.03];
	box(shape, f, plank, [a, 0.16, -0.7], [b, 0.66, -0.14], "bd");
	box(shape, f, board, [a - 0.03, 0.66, -0.74], [b + 0.03, 0.7, -0.1], "d");
	laidOut(it, f, name, "counter", [a, b], [0.7, -0.4], chance);
	// (Rolls of cloth stand on the step, and lean on the counter.)
	const before =
		name === "cloth" ? ([0.16, 0.07] as const) : ([0, 0.42] as const);
	laidOut(it, f, name, "ground", [a - 0.05, b + 0.1], before, chance);
	// Whoever sells here sits behind it.
	put(it, "stool", f, [a + (b - a) * (0.25 + 0.5 * chance()), 0.16, -1.1], {
		turn: chance() * 0.6,
		indoors: true,
	});
	// The leaves of its doors stand open against the wall.
	const w = Math.min(0.62, wide / 4, beside / 2 - 0.06);
	for (const [k, x] of [l - 0.04 - w, r + 0.04].entries()) {
		box(shape, f, plank, [x, 0.16, 0.02], [x + w, high - 0.1, 0.07], "b");
		for (const y of [0.3, high * 0.5, high - 0.35])
			box(shape, f, beam, [x, y, 0.07], [x + w, y + 0.09, 0.095], "b");
		if (!leaf.length || chance() < 0.2) continue;
		const hung = pick(leaf, (chance() + k) / 2);
		const at: V = [x + w / 2, Math.min(2.2, high - 0.4), 0.115];
		if (hung === "drape")
			drape(it, f, at, [w * 0.86, 1.1 + 0.5 * chance()], clothOf(chance()));
		else if (hung.name === "tray")
			for (const y of [2.15, 1.55, 1])
				put(it, "tray", f, [at[0], y, 0.1], {
					scale: 0.75 + 0.3 * chance(),
					tint: pick(coppers, chance()),
				});
		else
			put(it, hung.name, f, at, {
				scale: hung.scale,
				tint: hung.tints && pick(hung.tints, chance()),
			});
	}
	// Over the counter a rail, for what is best seen against the light.
	const top = high - (head === "flat" ? 0.3 : 0.72);
	const [c, d] =
		head === "flat" ? [l, r] : [mid - wide * 0.4, mid + wide * 0.4];
	bar(shape, f, [c, top, -0.12], [d, top, -0.12], 0.04, 0.04, beam);
	for (let x = c + 0.3, k = 0; x < d - 0.2; k++) {
		const hung = rail[k % rail.length]!;
		if (hung === "drape") {
			// Long ones to the sides, and short ones where one looks in.
			const edge = x < c + 0.5 || x > d - 0.55;
			drape(
				it,
				f,
				[x, top, -0.1],
				[0.34, edge ? 1.15 : 0.42 + 0.2 * chance()],
				clothOf(chance()),
			);
			x += 0.42;
			continue;
		}
		put(it, hung.name, f, [x, top - 0.02, -0.12], {
			scale: (hung.scale ?? 1) * (1 - (hung.stray ?? 0) * chance()),
			tint: hung.tints && pick(hung.tints, chance()),
		});
		x += hung.wide + 0.1;
	}
	put(it, "lantern", f, [mid, high - 0.05, -1.15], { scale: 1.1 });
	if (chance() < 0.6) awning(it, f, [l, r], high, beam, chance);
	else if (head === "flat")
		valance(it, f, [l, r], high - 0.01, -0.03, clothOf(chance()));
}
/** The ground of a room behind a stretch of wall. */
export const roomBehind = (f: Frame, [l, r]: P, depth: number) =>
	[
		[l, 0],
		[r, 0],
		[r, -depth],
		[l, -depth],
	].map(([x, z]): At => {
		const p = point(f, [x!, 0, z!]);
		return [p[0], p[2]];
	});
/** Whether two such rooms lie clear of each other: some wall of one has all of the other beyond it. */
export const clear = (a: readonly At[], b: readonly At[]) =>
	[
		[a, b],
		[b, a],
	].some(([own, other]) =>
		sidesOf(own!).some(([p, q]) => {
			const n = outward(p, q);
			return other!.every(
				([x, z]) => (x - p[0]) * n[0] + (z - p[1]) * n[1] > -0.02,
			);
		}),
	);
/**
 * Where there is room for shops along a side: holes for the wall, and all that stands in and before them. `line` is the
 * house that they are in; the ground that their rooms take is added to `rooms`. Where there is no depth for a room
 * the shop is shut. Nothing, where none can open.
 */
export function shops(
	it: Yard,
	side: Side,
	line: readonly At[],
	rooms: (readonly At[])[],
	{
		wall,
		wood,
		head,
		chance,
		high = 2.7,
	}: {
		wall: Of;
		wood: Rgb;
		head: Hole["head"];
		chance: () => number;
		high?: number;
	},
) {
	const f = facing(side.a, side.b);
	const long = far(side.a, side.b);
	const many = Math.floor((long - 0.5) / 3);
	const pitch = long / Math.max(1, many);
	const own = Array.from({ length: many }, (_, k) => {
		const hole: Hole = {
			x: pitch * (k + 0.5),
			y: 0,
			// (Beside it there must be room for a leaf of its door, and for one of the next shop's.)
			wide: Math.min(2.4, pitch - 1.05),
			high,
			head,
		};
		// As deep as the house lets it be, which is not much where it runs out to a corner.
		const w = hole.wide / 2;
		for (const depth of [2.4, 2, 1.6, 0]) {
			const room = depth
				? roomBehind(f, [hole.x - w - 0.34, hole.x + w + 0.34], depth + 0.12)
				: roomBehind(f, [hole.x - w, hole.x + w], SHUT);
			if (
				room.slice(2).every((p) => within(line, p)) &&
				rooms.every((other) => clear(room, other))
			) {
				rooms.push(room);
				return { hole, depth };
			}
		}
		return undefined;
	}).filter((shop) => shop !== undefined);
	if (!own.some(({ depth }) => depth)) return undefined;
	const inside = () => {
		let name = side.trade ?? tradeOf(chance());
		let open = 0;
		for (const { hole, depth } of own) {
			// Those of one trade keep together, and not all are open. The first that can be always is.
			if (open && chance() < (side.trade ? 0.26 : 0.55))
				name = tradeOf(chance());
			if (depth && (!open || chance() > 0.13)) {
				recess(it.shape, f, hole, 0.3, wall);
				shop(it, f, hole, depth, pitch - hole.wide, wood, name, chance);
				open++;
			} else {
				recess(it.shape, f, hole, SHUT, wall);
				shut(it, f, hole, wood, chance);
			}
		}
	};
	return { holes: own.map((shop) => shop.hole), inside };
}
/** How far behind the wall's face the boards of a shut shop reach. */
const SHUT = 0.17;
function shut(
	{ shape }: Yard,
	f: Frame,
	{ x, wide, high }: Hole,
	wood: Rgb,
	chance: () => number,
) {
	const [l, r] = [x - wide / 2, x + wide / 2];
	box(
		shape,
		f,
		of("planks", shade(wood, 0.95), chance() * 255),
		[l, 0, -0.24],
		[r, high, -0.16],
		"bdlr",
	);
	const beam = of("timber", shade(wood, 0.7));
	for (let k = 1; k < 4; k++)
		box(
			shape,
			f,
			beam,
			[l + (wide * k) / 4 - 0.02, 0, -0.16],
			[l + (wide * k) / 4 + 0.02, high, -0.13],
			"bd",
		);
	// A bar across, and its lock.
	box(
		shape,
		f,
		of("iron", [0.27, 0.25, 0.23]),
		[l + 0.1, 1.05, -0.13],
		[r - 0.1, 1.12, -0.1],
		"b",
	);
	box(
		shape,
		f,
		of("iron", [0.42, 0.37, 0.29]),
		[x + 0.1, 0.92, -0.12],
		[x + 0.2, 1.05, -0.07],
		"b",
	);
}
