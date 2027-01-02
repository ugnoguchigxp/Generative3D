/** Churches of a village: one of stone with its tower before it, and one of white boards. */
import {
	bar,
	board,
	quad,
	sheet,
	turned,
	within,
	type Frame,
	type Of,
	type Rgb,
} from "../house/pieces";
import type { Asked, Values } from "../values";
import {
	battlements,
	crossOn,
	edgeOf,
	gabled,
	HOME,
	lid,
	manyIn,
	oblongOf,
	pierced,
	quoins,
	ringOf,
	seedOf,
	sidesOf,
	slab,
	spire,
	steps,
	type Opening,
	type Told,
	type Work,
} from "./kit";
import { rectOf } from "./pylon";

const walled = {
	grey: { wall: [0.56, 0.55, 0.52], trim: [0.68, 0.665, 0.62] },
	honey: { wall: [0.66, 0.58, 0.44], trim: [0.72, 0.655, 0.53] },
	red: { wall: [0.56, 0.42, 0.37], trim: [0.66, 0.54, 0.48] },
} as const satisfies Record<string, { wall: Rgb; trim: Rgb }>;
const covers = {
	slate: { stuff: "slate", tint: [0.33, 0.35, 0.38] },
	clay: { stuff: "flat-tile", tint: [0.55, 0.36, 0.29] },
	shingle: { stuff: "shingle", tint: [0.42, 0.39, 0.35] },
} as const satisfies Record<string, Of>;

export const villageValues = {
	long: { means: "how long its nave is", usual: 18, least: 9, most: 36 },
	wide: { means: "how wide its nave is", usual: 8, least: 5, most: 13 },
	eaves: { means: "how high its walls are", usual: 5.2, least: 3, most: 10 },
	pitch: {
		means: "how steep its roofs are: metres up for each across",
		usual: 1.25,
		least: 0.7,
		most: 1.9,
	},
	tower: {
		means: "how high the walls of its tower are",
		usual: 16,
		least: 8,
		most: 32,
	},
	top: {
		means: "what is on its tower",
		usual: "spire",
		of: ["spire", "battlements", "saddle"],
	},
	spire: {
		means: "how high the spire is, if there is one",
		usual: 13,
		least: 4,
		most: 30,
	},
	porch: {
		means: "whether there is a porch at its side",
		usual: "yes",
		of: ["yes", "no"],
	},
	clock: {
		means: "whether its tower has a clock",
		usual: "no",
		of: ["yes", "no"],
	},
	stone: {
		means: "what its walls are like",
		usual: "grey",
		of: Object.keys(walled) as (keyof typeof walled)[],
	},
	roof: {
		means: "what lies on its roofs",
		usual: "slate",
		of: Object.keys(covers) as (keyof typeof covers)[],
	},
} as const satisfies Values;
export const boardedValues = {
	long: { means: "how long it is", usual: 16, least: 9, most: 30 },
	wide: { means: "how wide it is", usual: 8.5, least: 5.5, most: 13 },
	eaves: { means: "how high its walls are", usual: 5.2, least: 3.4, most: 9 },
	pitch: {
		means: "how steep its roof is: metres up for each across",
		usual: 0.95,
		least: 0.6,
		most: 1.6,
	},
	steeple: {
		means: "how high the top of its spire is",
		usual: 25,
		least: 13,
		most: 42,
	},
	windows: {
		means: "how its windows end",
		usual: "pointed",
		of: ["pointed", "round", "flat"],
	},
	shutters: {
		means: "whether they have shutters",
		usual: "no",
		of: ["yes", "no"],
	},
	paint: {
		means: "how old its paint is",
		usual: "white",
		of: ["white", "old", "none"],
	},
} as const satisfies Values;

/** A buttress on a wall that looks along +z: it steps back once, and each part ends in a slope. */
export function buttress(
	{ out }: Work,
	f: Frame,
	x: number,
	{
		wide,
		deep,
		high,
		from = 0,
	}: { wide: number; deep: number; high: number; from?: number },
	of: Of,
	cap: Of = of,
) {
	const w = wide / 2;
	const part = (y0: number, y1: number, d: number, back: number) => {
		const up = (d - back) * 1.5;
		board(out, f, [x - w, y0, 0], [x + w, y1 - up, d], of, {
			but: "bdt",
			laid: true,
		});
		quad(
			out,
			f,
			[
				[x - w, y1 - up, d],
				[x + w, y1 - up, d],
				[x + w, y1, back],
				[x - w, y1, back],
			],
			cap,
		);
		for (const side of [1, -1] as const) {
			const three = [
				[x + side * w, y1 - up, d],
				[x + side * w, y1 - up, back],
				[x + side * w, y1, back],
				[x + side * w, y1, back],
			] as const;
			quad(
				out,
				f,
				side > 0
					? [three[0], three[1], three[2], three[2]]
					: [three[1], three[0], three[2], three[2]],
				of,
			);
			if (back)
				board(out, f, [x - w, y1 - up, 0], [x + w, y1 + 0.001, back], of, {
					but: "bdtf",
					laid: true,
				});
		}
	};
	const middle = from + (high - from) * 0.55;
	part(from, middle, deep, deep * 0.6);
	part(middle, high, deep * 0.6, 0);
}
type End = { openings: readonly Opening[]; cross?: boolean };
/** A long room under a roof of two slopes. Answers how high its ridge is. */
export function room(
	work: Work,
	f: Frame,
	{
		wide,
		from,
		to,
		eaves,
		pitch,
		bays,
		window,
		doors = [],
		wall,
		trim,
		cover,
		propped,
		front,
		back,
		over = 0.35,
	}: {
		wide: number;
		from: number;
		to: number;
		eaves: number;
		pitch: number;
		bays: number;
		window: (x: number) => Opening;
		/** Bays, counted from the front, that have a door in the place of a window: on the right as one leaves. */
		doors?: readonly (readonly [bay: number, door: Opening])[];
		wall: Of;
		trim: Of;
		cover: Of;
		propped?: boolean;
		front?: End;
		back?: End;
		over?: number;
	},
) {
	const { out, detail } = work;
	const long = to - from;
	const each = long / bays;
	for (const side of [1, -1]) {
		const own = within(
			f,
			[(side * wide) / 2, 0, (from + to) / 2],
			(side * Math.PI) / 2,
		);
		for (let k = 0; k < bays; k++) {
			const x = -long / 2 + each * (k + 0.5);
			const door = side > 0 ? doors.find(([bay]) => bay === k)?.[1] : undefined;
			pierced(
				work,
				own,
				oblongOf(x - each / 2, x + each / 2, 0, eaves),
				[door ? { ...door, x } : window(x)],
				wall,
			);
			if (propped && k)
				buttress(
					work,
					own,
					x - each / 2,
					{ wide: 0.62, deep: 0.85, high: eaves * 0.86 },
					trim,
				);
		}
		if (propped)
			for (const x of [-long / 2 + 0.31, long / 2 - 0.31])
				buttress(
					work,
					own,
					x,
					{ wide: 0.62, deep: 0.85, high: eaves * 0.86 },
					trim,
				);
		if (detail && wall.stuff !== "siding")
			board(out, own, [-long / 2, 0, 0], [long / 2, 0.45, 0.09], trim, {
				but: "bd",
				laid: true,
			});
	}
	const peak = eaves + (wide / 2) * pitch;
	for (const [z, turn, end] of [
		[to, 0, front],
		[from, Math.PI, back],
	] as const) {
		if (!end) continue;
		const own = within(f, [0, 0, z], turn);
		pierced(
			work,
			own,
			[
				[-wide / 2, 0],
				[wide / 2, 0],
				[wide / 2, eaves],
				[0, peak],
				[-wide / 2, eaves],
			],
			end.openings,
			wall,
		);
		if (end.cross) crossOn(out, own, [0, peak + 0.2, -0.1], 1.1, trim);
	}
	return gabled(out, f, {
		wide,
		from,
		to,
		low: eaves,
		pitch,
		over,
		reach: over * 0.6,
		cover,
		under: { stuff: "timber", tint: [0.36, 0.3, 0.25] },
	});
}
/** A clock on a wall: its face, its twelve marks and its hands. */
function clock({ out, detail }: Work, f: Frame, y: number, wide: number) {
	const face = {
		x: 0,
		y: y - wide / 2,
		wide,
		high: wide,
		head: "circle",
	} as const;
	const dark: Of = { stuff: "paint", tint: [0.16, 0.17, 0.2] };
	sheet(out, f, edgeOf(face, 0, detail), [], 0.05, {
		stuff: "paint",
		tint: [0.78, 0.76, 0.69],
	});
	const rim = edgeOf(face, wide * 0.07, detail);
	for (let i = 0; i < rim.length; i++) {
		const n = (i + 1) % rim.length;
		const inner = edgeOf(face, 0, detail);
		const [a, b, c, d] = [rim[i]!, rim[n]!, inner[n]!, inner[i]!];
		quad(
			out,
			f,
			[
				[...a, 0.08],
				[...b, 0.08],
				[...c, 0.08],
				[...d, 0.08],
			],
			dark,
		);
		quad(
			out,
			f,
			[
				[...b, 0.08],
				[...a, 0.08],
				[...a, 0],
				[...b, 0],
			],
			dark,
		);
	}
	const mark = (turn: number, from: number, to: number, w: number) =>
		bar(
			out,
			f,
			[Math.sin(turn) * from, y + Math.cos(turn) * from, 0.07],
			[Math.sin(turn) * to, y + Math.cos(turn) * to, 0.07],
			w,
			0.03,
			dark,
			[0, 0, 1],
		);
	const r = wide / 2;
	for (let k = 0; k < 12; k++)
		mark((k / 12) * Math.PI * 2, r * 0.76, r * 0.93, r * (k % 3 ? 0.05 : 0.1));
	mark((10 / 12) * Math.PI * 2, 0, r * 0.52, r * 0.11);
	mark((2 / 12) * Math.PI * 2, 0, r * 0.76, r * 0.08);
}

export function villageChurch(
	work: Work,
	v: Asked<typeof villageValues>,
): Told {
	const { out, chance, detail } = work;
	const told: Told = [];
	const { wide, long, eaves, pitch } = v;
	const own = walled[v.stone];
	const wall: Of = { stuff: "rubble", tint: own.wall, seed: seedOf(chance) };
	const trim: Of = { stuff: "ashlar", tint: own.trim, seed: seedOf(chance) };
	const plain: Of = { ...trim, stuff: "plaster" };
	const cover: Of = { ...covers[v.roof], seed: seedOf(chance) };
	const t = Math.min(wide * 0.68, 2.2 + v.tower * 0.17);
	const peak = eaves + (wide / 2) * pitch;
	let high = v.tower;
	if (high < peak + 2.6) {
		high = peak + 2.6;
		told.push(
			`tower is ${high.toFixed(1)}, not ${v.tower}: its bells hang over the roof`,
		);
	}
	const bays = manyIn(long, 3.8);
	const each = long / bays;
	const tall = eaves * 0.58;
	const light = (x: number, more: Partial<Opening> = {}): Opening => ({
		x,
		y: eaves * 0.24,
		wide: Math.min(1.5, each * 0.42),
		high: tall,
		head: "pointed",
		deep: 0.4,
		fill: "glass",
		lights: 2,
		round: { ...plain, wide: 0.16, out: 0.05 },
		...more,
	});
	const door = (w: number): Opening => ({
		x: 0,
		y: 0,
		wide: w,
		high: w * 1.75,
		head: "pointed",
		deep: 0.5,
		fill: "door",
		round: { ...plain, wide: 0.24, out: 0.07 },
	});
	const porch = v.porch === "yes" && bays > 2;
	if (v.porch === "yes" && !porch)
		told.push("porch is no: the church is too short for one");
	const [front, back] = [long / 2, -long / 2];
	const inner = Math.min(1.3, eaves * 0.3);
	room(work, HOME, {
		wide,
		from: back,
		to: front,
		eaves,
		pitch,
		bays,
		window: light,
		doors: porch ? [[1, door(inner)]] : [],
		wall,
		trim,
		cover,
		propped: true,
		front: { openings: [] },
		back: { openings: [], cross: true },
	});
	// The part for the altar, lower and narrower, with a large window at its end.
	const [cw, ch, cl] = [wide * 0.74, eaves * 0.84, long * 0.44];
	const broad = Math.min(cw * 0.46, 3);
	room(work, HOME, {
		wide: cw,
		from: back - cl,
		to: back,
		eaves: ch,
		pitch,
		bays: manyIn(cl, 3.8),
		window: (x) =>
			light(x, {
				y: ch * 0.26,
				high: ch * 0.56,
				wide: Math.min(1.2, each * 0.36),
			}),
		wall,
		trim,
		cover,
		propped: true,
		back: {
			cross: true,
			openings: [
				{
					...light(0),
					y: ch * 0.28,
					wide: broad,
					high: Math.min(
						ch * 0.62 + broad * 0.45,
						ch * 0.72 + ((cw - broad) / 2) * pitch,
					),
					lights: 3,
				},
			],
		},
	});
	if (porch) {
		const x = front - each * 1.5;
		const deep = 2.4;
		const pw = Math.min(each * 0.92, 3.4);
		const f = within(HOME, [wide / 2, 0, x], Math.PI / 2);
		const low = Math.min(eaves * 0.52, 2.5);
		const arch: Opening = {
			...door(pw * 0.52),
			high: Math.min(low * 1.08, pw * 0.95),
			deep: 0.35,
			fill: "none",
		};
		pierced(
			work,
			within(f, [0, 0, deep]),
			[
				[-pw / 2, 0],
				[pw / 2, 0],
				[pw / 2, low],
				[0, low + (pw / 2) * pitch],
				[-pw / 2, low],
			],
			[arch],
			wall,
		);
		for (const side of [1, -1]) {
			const flank = within(
				f,
				[(side * pw) / 2, 0, deep / 2],
				(side * Math.PI) / 2,
			);
			board(out, flank, [-deep / 2, 0, -0.35], [deep / 2, low, 0], wall, {
				but: "d",
				laid: true,
			});
		}
		gabled(out, f, {
			wide: pw,
			from: 0,
			to: deep,
			low,
			pitch,
			over: 0.2,
			reach: 0.15,
			thick: 0.12,
			cover,
			under: { stuff: "timber", tint: [0.36, 0.3, 0.25] },
		});
	}
	// The tower: three storeys with a moulding over each, and a door to the front.
	const z = front + t / 2 - 0.25;
	const bell = high - Math.max(3.2, t * 0.78);
	const levels = [0, Math.min(high * 0.4, bell * 0.6), bell, high] as const;
	for (const [i, { own: f }] of sidesOf(HOME, [0, z], t, t).entries()) {
		const openings: Opening[] = [];
		const belfry = high - bell;
		openings.push({
			...light(0),
			y: bell + belfry * 0.16,
			wide: t * 0.36,
			high: belfry * 0.68,
			fill: "louvres",
			lights: 2,
		});
		if (!i) {
			const w = Math.min(1.8, t * 0.34);
			openings.push(door(w));
			openings.push({
				...light(0),
				y: Math.max(levels[1] * 0.98, w * 1.75 + 0.9),
				wide: t * 0.24,
				high: (bell - levels[1]) * (v.clock === "yes" ? 0.36 : 0.62),
			});
		} else if (i !== 2)
			openings.push({
				...light(0),
				y: levels[1] + (bell - levels[1]) * 0.2,
				wide: 0.42,
				high: (bell - levels[1]) * 0.34,
				lights: 1,
				fill: "dark",
			});
		pierced(work, f, oblongOf(-t / 2, t / 2, 0, high), openings, wall);
		if (i !== 2)
			for (const side of [1, -1])
				buttress(
					work,
					f,
					side * (t / 2 - 0.4),
					{ wide: 0.7, deep: 0.95, high: high * 0.62 },
					trim,
				);
		if (v.clock === "yes" && i !== 2) clock(work, f, bell - t * 0.24, t * 0.3);
		if (detail)
			quoins(out, within(f, [t / 2, 0, 0]), [high * 0.62, high], plain);
	}
	const ledge = (y: number, by: number, h: number) =>
		board(
			out,
			HOME,
			[-t / 2 - by, y - h, z - t / 2 - by],
			[t / 2 + by, y, z + t / 2 + by],
			plain,
			{ laid: true },
		);
	ledge(levels[1], 0.1, 0.18);
	ledge(bell, 0.1, 0.18);
	ledge(high + 0.02, 0.17, 0.3);
	if (v.top === "saddle")
		gabled(out, HOME, {
			wide: t,
			from: z - t / 2,
			to: z + t / 2,
			low: high,
			pitch: pitch * 0.95,
			over: 0.2,
			reach: 0.12,
			cover,
			under: plain,
			wall,
		});
	else {
		const stones = v.top === "battlements";
		for (const { own: f } of sidesOf(HOME, [0, z], t + 0.24, t + 0.24, high))
			battlements(
				out,
				f,
				[-t / 2 - 0.12, t / 2 + 0.12],
				0,
				stones
					? { thick: 0.3, low: 0.55, high: 1.15, merlon: 0.8, gap: 0.55 }
					: { thick: 0.25, low: 0.3, high: 0.5, merlon: 2, gap: 0.01 },
				plain,
			);
		if (stones) {
			lid(out, HOME, rectOf([0, z], t, t), high + 0.05, {
				stuff: "iron",
				tint: [0.4, 0.41, 0.42],
			});
			for (const [x, w] of rectOf([0, z], t, t)) {
				board(
					out,
					HOME,
					[x - 0.3, high, w - 0.3],
					[x + 0.3, high + 1.35, w + 0.3],
					plain,
					{ but: "d", laid: true },
				);
				spire(
					out,
					HOME,
					ringOf(4, 0.46, [x, w]),
					high + 1.35,
					[x, high + 2.5, w],
					plain,
				);
			}
		} else {
			const ring = ringOf(8, (t * 0.47) / Math.cos(Math.PI / 8), [0, z]);
			spire(
				out,
				HOME,
				ring,
				high + 0.05,
				[0, high + v.spire, z],
				v.roof === "shingle" ? cover : { ...cover, stuff: "slate" },
			);
			lid(out, HOME, rectOf([0, z], t, t), high + 0.05, plain);
			// Small gables with louvres on four of its faces.
			if (detail)
				for (const turn of [0, 1, 2, 3]) {
					const f = within(
						HOME,
						[0, high + v.spire * 0.16, z],
						(turn * Math.PI) / 2,
					);
					const [w, h] = [t * 0.2, t * 0.3];
					const at = t * 0.47 * 0.98;
					pierced(
						work,
						within(f, [0, 0, at]),
						[
							[-w / 2, 0],
							[w / 2, 0],
							[w / 2, h],
							[0, h + w * 0.8],
							[-w / 2, h],
						],
						[
							{
								x: 0,
								y: h * 0.1,
								wide: w * 0.56,
								high: h * 0.95,
								head: "pointed",
								deep: 0.1,
								fill: "louvres",
							},
						],
						plain,
					);
					for (const side of [1, -1])
						board(
							out,
							f,
							[(side * w) / 2 - (side > 0 ? 0.05 : 0), 0, at * 0.6],
							[(side * w) / 2 + (side > 0 ? 0 : 0.05), h, at],
							plain,
							{ but: "fbd" },
						);
					gabled(out, f, {
						wide: w,
						from: at * 0.4,
						to: at,
						low: h,
						pitch: 1.6,
						over: 0.06,
						reach: 0.06,
						thick: 0.06,
						cover,
						under: plain,
					});
				}
		}
	}
	const tip = v.top === "spire" ? high + v.spire : 0;
	if (tip) {
		const iron: Of = { stuff: "iron", tint: [0.24, 0.23, 0.22] };
		turned(
			out,
			HOME,
			[0, tip - 0.35, z],
			[
				[0.03, 0],
				[0.13, 0.16],
				[0.13, 0.3],
				[0.03, 0.45],
			],
			iron,
			8,
		);
		crossOn(out, HOME, [0, tip + 0.05, z], 1.3, iron);
	}
	return told;
}

export function boardedChurch(
	work: Work,
	v: Asked<typeof boardedValues>,
): Told {
	const { out, chance, detail } = work;
	const told: Told = [];
	const { wide, long, eaves, pitch } = v;
	const white: Rgb =
		v.paint === "none" ? [0.45, 0.42, 0.38] : [0.8, 0.795, 0.765];
	const wall: Of = {
		stuff: v.paint === "old" ? "peeling" : "siding",
		tint: white,
		seed: v.paint === "old" ? 150 : seedOf(chance),
	};
	const trim: Of = {
		stuff: v.paint === "none" ? "timber" : "paint",
		tint: white,
	};
	const cover: Of = { ...covers.shingle, seed: seedOf(chance) };
	const stone: Of = {
		stuff: "rubble",
		tint: [0.52, 0.5, 0.47],
		seed: seedOf(chance),
	};
	const base = 0.55;
	const f = within(HOME, [0, base, 0]);
	const [front, back] = [long / 2, -long / 2];
	const bays = manyIn(long, 3.1);
	const each = long / bays;
	const w = Math.min(1.15, each * 0.38);
	const window = (x: number): Opening => ({
		x,
		y: eaves * 0.23,
		wide: w,
		high: eaves * 0.6,
		head: v.windows,
		deep: 0.14,
		fill: "glass",
		lights: 2,
		rails: 5,
		round: { ...trim, wide: 0.13, out: 0.05 },
	});
	const edge = (side: Frame, half: number, low: number, top: number) => {
		for (const at of [-half, half - 0.16])
			board(out, side, [at, low, 0], [at + 0.16, top, 0.035], trim, {
				but: "b",
			});
	};
	const t = wide * 0.4;
	const peak = eaves + (wide / 2) * pitch;
	const beside = (wide - t) / 4 + t / 2;
	const small: Opening = { ...window(0), wide: Math.min(w, (wide - t) * 0.25) };
	room(work, f, {
		wide,
		from: back,
		to: front,
		eaves,
		pitch,
		bays,
		window,
		wall,
		trim,
		cover,
		front: { openings: [-beside, beside].map((x) => ({ ...small, x })) },
		back: { openings: [{ ...window(0), wide: w * 1.3 }] },
		over: 0.4,
	});
	board(
		out,
		HOME,
		[-wide / 2 + 0.05, 0, back + 0.05],
		[wide / 2 - 0.05, base, front - 0.05],
		stone,
		{ but: "dt", laid: true },
	);
	board(
		out,
		HOME,
		[-wide / 2 - 0.04, base - 0.03, back - 0.04],
		[wide / 2 + 0.04, base + 0.2, front + 0.04],
		trim,
		{ but: "" },
	);
	for (const [i, { own, wide: broad }] of sidesOf(
		f,
		[0, 0],
		wide,
		long,
	).entries()) {
		edge(own, broad / 2, 0.2, eaves);
		if (i % 2) {
			board(
				out,
				own,
				[-broad / 2, eaves - 0.32, 0],
				[broad / 2, eaves, 0.05],
				trim,
				{ but: "b" },
			);
			if (v.shutters === "yes")
				for (let k = 0; k < bays; k++)
					for (const side of [1, -1]) {
						const x = -long / 2 + each * (k + 0.5) + side * (w * 0.75 + 0.15);
						board(
							out,
							own,
							[x - w / 4, eaves * 0.23, 0.01],
							[x + w / 4, eaves * 0.23 + eaves * 0.6 - w * 0.7, 0.055],
							{ stuff: "slats", tint: [0.24, 0.31, 0.27], seed: k },
							{ but: "b", laid: true },
						);
					}
		} else
			for (const side of [1, -1])
				bar(
					out,
					own,
					[side * (wide / 2 + 0.3), eaves - 0.3 * pitch - 0.05, 0.12],
					[0, peak - 0.05, 0.12],
					0.05,
					0.3,
					trim,
					[0, 1, 0],
				);
	}
	if (detail && v.shutters === "yes")
		for (const x of [-beside, beside])
			for (const side of [1, -1]) {
				const at = x + side * (small.wide * 0.75 + 0.15);
				board(
					out,
					within(f, [0, 0, front]),
					[at - small.wide / 4, eaves * 0.23, 0.01],
					[
						at + small.wide / 4,
						eaves * 0.23 + eaves * 0.6 - small.wide * 0.7,
						0.055,
					],
					{ stuff: "slats", tint: [0.24, 0.31, 0.27], seed: 3 },
					{ but: "b", laid: true },
				);
			}
	// The steeple stands half before the front: the door in its foot, the bells over the roof, and a pointed roof.
	const least = base + peak + t * 2.1 + 2.6;
	let top = v.steeple;
	if (top < least) {
		told.push(
			`steeple is ${least.toFixed(1)}, not ${top}: its bells hang over the roof`,
		);
		top = least;
	}
	const z = front + t * 0.12;
	const shaft = Math.max(peak + 0.5, (top - base) * 0.44);
	const bell = shaft + t * 0.95;
	const box = (
		y0: number,
		y1: number,
		s: number,
		openings: (i: number) => Opening[],
	) => {
		for (const [i, { own }] of sidesOf(f, [0, z], s, s).entries()) {
			pierced(work, own, oblongOf(-s / 2, s / 2, y0, y1), openings(i), wall);
			edge(own, s / 2, y0, y1);
		}
	};
	const ledge = (y: number, s: number, by: number, h: number) => {
		board(
			out,
			f,
			[-s / 2 - by, y - h, z - s / 2 - by],
			[s / 2 + by, y, z + s / 2 + by],
			trim,
		);
		board(
			out,
			f,
			[-s / 2 - by * 0.5, y - h * 1.9, z - s / 2 - by * 0.5],
			[s / 2 + by * 0.5, y - h, z + s / 2 + by * 0.5],
			trim,
		);
	};
	const broad = Math.min(1.7, t * 0.5);
	const tall = Math.min(3, eaves * 0.68);
	box(0, shaft, t, (i) =>
		i
			? []
			: [
					{
						x: 0,
						y: 0.05,
						wide: broad,
						high: tall,
						head: v.windows,
						deep: 0.2,
						fill: "door",
						leaf: { stuff: "paint", tint: [0.32, 0.27, 0.23], seed: 5 },
						round: { ...trim, wide: 0.18, out: 0.07 },
					},
					{
						...window(0),
						y: Math.max(tall + 0.9, eaves * 0.92),
						wide: broad * 0.62,
						high: Math.min(
							eaves * 0.42,
							shaft - Math.max(tall + 0.9, eaves * 0.92) - 0.7,
						),
						rails: 3,
					},
				],
	);
	ledge(shaft + 0.16, t, 0.22, 0.16);
	const b = t * 0.82;
	box(shaft + 0.16, bell, b, () => [
		{
			x: 0,
			y: shaft + 0.42,
			wide: b * 0.46,
			high: (bell - shaft) * 0.66,
			head: v.windows,
			deep: 0.15,
			fill: "louvres",
			leaf: trim,
			round: { ...trim, wide: 0.1, out: 0.04 },
		},
	]);
	ledge(bell + 0.14, b, 0.2, 0.14);
	const tip = top - base - 1.05;
	const ring = ringOf(8, (b * 0.46) / Math.cos(Math.PI / 8), [0, z]);
	spire(out, f, ring, bell + 0.13, [0, tip, z], cover);
	for (const [x, at] of rectOf([0, z], b * 0.92, b * 0.92))
		if (detail) {
			board(
				out,
				f,
				[x - 0.09, bell + 0.1, at - 0.09],
				[x + 0.09, bell + 0.7, at + 0.09],
				trim,
				{ but: "d" },
			);
			spire(
				out,
				f,
				ringOf(4, 0.15, [x, at]),
				bell + 0.7,
				[x, bell + 1.25, at],
				trim,
			);
		}
	crossOn(out, f, [0, tip - 0.15, z], 1.2, {
		stuff: "iron",
		tint: [0.3, 0.29, 0.27],
	});
	// Steps up to the door, and a small roof over it.
	const door = within(HOME, [0, 0, z + t / 2 + 1.05]);
	board(out, door, [-broad * 0.95, 0, -1.05], [broad * 0.95, base, 0], stone, {
		but: "bd",
		laid: true,
	});
	steps(
		out,
		door,
		[-broad * 0.95, broad * 0.95],
		base,
		{ rise: 0.18, tread: 0.3 },
		stone,
	);
	const over = within(f, [0, tall + 0.32, z + t / 2]);
	for (const side of [1, -1] as const) {
		const [p, q] = side > 0 ? [0.85, 0] : [0, 0.85];
		slab(
			out,
			over,
			[
				[side * broad * 0.95, 0, p],
				[side * broad * 0.95, 0, q],
				[0, broad * 0.5, q],
				[0, broad * 0.5, p],
			],
			0.09,
			cover,
			trim,
		);
		bar(
			out,
			over,
			[side * broad * 0.72, -0.62, 0.02],
			[side * broad * 0.72, -0.05, 0.6],
			0.08,
			0.08,
			trim,
		);
	}
	return told;
}
