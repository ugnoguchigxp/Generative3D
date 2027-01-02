/** The main tower of a Japanese castle, on its base of stones. */
import {
	board,
	quad,
	toned,
	within,
	type Frame,
	type Of,
	type P,
	type Rgb,
} from "../house/pieces";
import type { Asked, Values } from "../values";
import {
	fish,
	gable,
	hipAndGable,
	railing,
	sag,
	skirt,
	THICK,
	type Tiling,
} from "./eaves";
import {
	HOME,
	lid,
	manyIn,
	oblongOf,
	pierced,
	seedOf,
	sidesOf,
	steps,
	walls,
	type Opening,
	type Told,
	type Work,
} from "./kit";
import { brackets, drops, stoneCourses, windowBays } from "./castle-trim";
import { rectOf } from "./pylon";

export const looks = {
	/** Lime over everything, up under the eaves. */
	white: {
		wall: [0.8, 0.79, 0.755],
		under: [0.74, 0.73, 0.7],
		boards: 0,
		gable: [0.8, 0.79, 0.755],
		trim: [0.76, 0.75, 0.72],
	},
	/** Black boards as far up as the rain gets. */
	black: {
		wall: [0.76, 0.745, 0.7],
		under: [0.34, 0.31, 0.275],
		boards: 0.66,
		gable: [0.3, 0.285, 0.27],
		trim: [0.29, 0.27, 0.25],
	},
	/** Boards that have been left as they were. */
	wood: {
		wall: [0.77, 0.75, 0.7],
		under: [0.44, 0.36, 0.28],
		boards: 0.5,
		gable: [0.45, 0.37, 0.29],
		trim: [0.4, 0.32, 0.25],
	},
} as const satisfies Record<
	string,
	{ wall: Rgb; under: Rgb; boards: number; gable: Rgb; trim: Rgb }
>;
export const tenshuValues = {
	wide: {
		means: "how wide its lowest storey is",
		usual: 20,
		least: 8,
		most: 34,
	},
	deep: { means: "how deep that is", usual: 16, least: 7, most: 28 },
	floors: {
		means: "storeys that one sees, each with its roof",
		usual: 5,
		least: 1,
		most: 6,
		whole: true,
	},
	high: {
		means: "how high all of it is, from the ground to the tails of its fishes",
		usual: 40,
		least: 12,
		most: 60,
	},
	base: {
		means: "how high its base of stones is",
		usual: 9,
		least: 1.5,
		most: 18,
	},
	top: {
		means: "how wide the uppermost storey is, as a share of the lowest",
		usual: 0.46,
		least: 0.35,
		most: 0.8,
	},
	pitch: {
		means: "how steep its roofs are: metres up for each across",
		usual: 0.58,
		least: 0.42,
		most: 0.8,
	},
	gables: {
		means: "how many of its roofs have gables on them",
		usual: 3,
		least: 0,
		most: 5,
		whole: true,
	},
	look: {
		means: "what its walls are like",
		usual: "white",
		of: Object.keys(looks) as (keyof typeof looks)[],
	},
	balcony: {
		means: "whether one can walk round the uppermost storey",
		usual: "yes",
		of: ["yes", "no"],
	},
	annex: {
		means: "whether a small tower with the way in stands at its side",
		usual: "yes",
		of: ["yes", "no"],
	},
} as const satisfies Values;

/** How far the stones come out below, so far down from the top: they lean the more the lower they lie. */
const lean = (down: number, high: number, flare = 0.26) =>
	down * (0.16 + flare * (down / high) ** 1.6);
/** A base of stones that nobody cut to fit, with long ones and short ones by turns at its corners. */
export function stones(
	work: Work,
	f: Frame,
	at: P,
	wide: number,
	deep: number,
	high: number,
	flare = 0.26,
	dressed = false,
) {
	const { out, chance, detail } = work;
	const tint: Rgb = [0.5, 0.49, 0.46];
	const of: Of = { stuff: "rubble", tint, seed: seedOf(chance) };
	const rows = dressed && detail ? Math.ceil(high / 0.6) : [3, 6, 9][detail]!;
	const backing: Of =
		dressed && detail ? { stuff: "concrete", tint: [0.205, 0.198, 0.191] } : of;
	const ring = (y: number) => {
		// The last fractional course can round just above the cap.
		const by = lean(Math.max(0, high - y), high, flare);
		return rectOf(at, wide + by * 2, deep + by * 2);
	};
	for (let i = 0; i < rows; i++) {
		const [y0, y1] = [(high * i) / rows, (high * (i + 1)) / rows];
		walls(out, f, ring(y0), y0, ring(y1), y1, backing);
	}
	lid(out, f, ring(high), high, { ...of, stuff: "earth" });
	if (!detail) return;
	if (dressed)
		return stoneCourses(work, f, at, wide, deep, high, (y) =>
			lean(high - y, high, flare),
		);
	const many = manyIn(high, 0.75);
	for (let s = 0; s < 4; s++)
		for (let i = 0; i < many; i++) {
			const [y0, y1] = [
				(high * i) / many + 0.015,
				(high * (i + 1)) / many - 0.015,
			];
			const own: Of = {
				stuff: "plaster",
				tint: toned(tint, 1 + 0.24 * chance()),
				seed: seedOf(chance),
			};
			// (From the corner back along both of its sides.)
			for (const way of [1, -1]) {
				const long = (i + (way > 0 ? 0 : 1)) % 2 ? 1.75 : 0.85;
				const on = (y: number, back: number) => {
					const r = ring(y);
					const [c, n] = [r[s]!, r[(s + way + 4) % 4]!];
					const far = Math.hypot(n[0] - c[0], n[1] - c[1]);
					const t = Math.min(0.45, back / far);
					// Out of the face by a little.
					const mid = [
						(r[0]![0] + r[2]![0]) / 2,
						(r[0]![1] + r[2]![1]) / 2,
					] as const;
					const p: P = [c[0] + (n[0] - c[0]) * t, c[1] + (n[1] - c[1]) * t];
					const push = (v: number, m: number) => v + Math.sign(v - m) * 0.05;
					const flat = Math.abs(n[0] - c[0]) > Math.abs(n[1] - c[1]);
					return [
						back && flat ? p[0] : push(p[0], mid[0]),
						y,
						back && !flat ? p[1] : push(p[1], mid[1]),
					] as const;
				};
				const four = [
					on(y0, 0),
					on(y0, long),
					on(y1, long),
					on(y1, 0),
				] as const;
				quad(
					out,
					f,
					way > 0 ? four : [four[1], four[0], four[3], four[2]],
					own,
				);
			}
		}
}
type Storeys = {
	at: P;
	/** Width and depth of the lowest one and of the uppermost. */
	low: P;
	top: P;
	floors: number;
	/** Where it stands, and how high it goes, fishes and all. */
	from: number;
	to: number;
	pitch: number;
	gables: number;
	balcony: boolean;
	door?: boolean;
	look: (typeof looks)[keyof typeof looks];
	/** A flat landing for another structure in place of the final ridge. */
	above?: P;
	tileColour?: Rgb;
	boardColour?: Rgb;
	finial?: Of;
	crown?: { wall: Of; trim: Of };
	curvedTop?: boolean;
	fittings?: Of;
	copper?: boolean;
};
/** Storeys one over the other, each with a roof round it. Answers the least height at which they can be had, if that is more. */
export function storeys(
	work: Work,
	{
		at,
		low,
		top,
		floors,
		from,
		to,
		pitch,
		gables,
		balcony,
		door,
		look,
		above,
		tileColour,
		boardColour,
		finial,
		crown,
		curvedTop,
		fittings,
		copper,
	}: Storeys,
) {
	const { out, chance, detail } = work;
	const f = within(HOME, [at[0], 0, at[1]]);
	const wall: Of = { stuff: "plaster", tint: look.wall, seed: seedOf(chance) };
	const trim: Of = {
		stuff: look.boards ? "timber" : "plaster",
		tint: look.trim,
		seed: seedOf(chance),
	};
	const boards: Of = {
		stuff: copper ? "iron" : "siding",
		tint: [0.31, 0.295, 0.275],
		seed: seedOf(chance),
	};
	if (look === looks.wood) boards.tint = [0.42, 0.34, 0.26];
	if (boardColour) boards.tint = boardColour;
	const tile: Of = {
		stuff: "smoked-tile",
		tint: tileColour ?? [0.42, 0.435, 0.445],
		seed: seedOf(chance),
	};
	const tiling: Tiling = {
		fittings,
		tile,
		under: {
			stuff: look.boards ? "timber" : "plaster",
			tint: look.under,
			seed: 9,
		},
		ridge: { stuff: "plaster", tint: [0.36, 0.375, 0.385], seed: 4 },
	};
	const face: Of = {
		stuff: look.boards ? "planks" : "plaster",
		tint: look.gable,
		seed: seedOf(chance),
	};
	const share = (i: number) => (floors > 1 ? i / (floors - 1) : 0);
	const size = (i: number): P => [
		low[0] + (top[0] - low[0]) * share(i),
		low[1] + (top[1] - low[1]) * share(i),
	];
	const over = copper ? 2.28 : Math.min(1.75, 0.9 + low[0] * 0.035);
	const roofs = Array.from({ length: floors }, (_, i) => {
		const [w, d] = size(i);
		const last = !above && i === floors - 1;
		const inner = i === floors - 1 ? (above ?? [0, 0]) : size(i + 1);
		const run = last
			? d / 2 + over
			: over + Math.max(w - inner[0]!, d - inner[1]!) / 2;
		const rise = sag(pitch * (last ? 1.12 : 1), run);
		return { w, d, last, run, rise, up: rise(run) - rise(over) + THICK };
	});
	const tall = Math.min(1.9, 0.75 + low[0] * 0.05);
	// What is over the walls is as high as it is: the storeys share what is left.
	const taken =
		roofs.reduce((n, r) => n + r.up, 0) + (above ? -0.1 * floors : 0.6 + tall);
	const parts = Array.from({ length: floors }, (_, i) => 1 - 0.07 * i);
	const sum = parts.reduce((n, p) => n + p, 0);
	const least = 1.9;
	const each = Math.max(least, (to - from - taken) / sum);
	let y = from;
	for (const [i, { w, d, last, run, rise }] of roofs.entries()) {
		const h = each * parts[i]!;
		const walk = last && balcony && (floors > 1 || !!crown);
		const ornament = last ? crown : undefined;
		for (const [s, { own, wide }] of sidesOf(f, [0, 0], w, d).entries()) {
			const openings: Opening[] = [];
			const many = Math.max(1, Math.round(wide / (last ? 2.6 : 3.1)));
			const step = wide / many;
			const frame =
				ornament?.trim ??
				(copper
					? ({ stuff: "iron", tint: [0.314, 0.333, 0.327] } as Of)
					: trim);
			const fascia = y + h - rise(over);
			const boardHeight = copper ? 0.68 : look.boards;
			const [sill, high] = walk
				? [0.25, h * 0.68]
				: [h * (look.boards ? 0.36 : 0.32), h * 0.36];
			for (let k = 0; k < many; k++) {
				if (!walk && !last && many > 4 && k % 3 === 1 && detail) {
					if (fittings)
						openings.push({
							x: -wide / 2 + step * (k + 0.5),
							y: y + h * 0.43,
							wide: 0.32,
							high: Math.min(0.61, h * 0.22),
							head: "flat",
							deep: 0.29,
							fill: "dark",
							round: { ...frame, wide: 0.062, out: 0.11 },
						});
					continue;
				}
				openings.push({
					x: -wide / 2 + step * (k + 0.5),
					y: y + sill,
					wide: Math.min(step * 0.62, 1.7),
					high,
					head: "flat",
					deep: 0.22,
					fill: "dark",
					bars: fittings ? 0.237 : 0.27,
					leaf: fittings && look.boards && !walk ? wall : frame,
					round:
						fittings && detail
							? { ...frame, wide: 0.105, out: 0.14 }
							: undefined,
				});
			}
			const entry = door && !i && !s;
			if (entry) {
				openings.length = 0;
				openings.push({
					x: 0,
					y,
					wide: Math.min(2.4, wide * 0.4),
					high: Math.min(2.7, h * 0.72),
					head: "flat",
					deep: 0.4,
					fill: "door",
					leaf: { stuff: "planks", tint: [0.3, 0.24, 0.19], seed: 1 },
					round: {
						...trim,
						stuff: "timber",
						tint: [0.27, 0.22, 0.18],
						wide: 0.22,
						out: 0.08,
					},
				});
			}
			if (fittings)
				windowBays(
					work,
					own,
					wide,
					y,
					y + h + 0.1,
					openings,
					ornament?.wall ?? wall,
				);
			else
				pierced(
					work,
					own,
					oblongOf(-wide / 2, wide / 2, y, y + h + 0.1),
					openings,
					ornament?.wall ?? wall,
				);
			if (fittings && detail) {
				brackets(work, own, wide, fascia, tiling.under, fittings);
				if (!i && !entry && !walk)
					drops(work, own, wide, y, h, look.boards ? boards : wall, tile);
				if (copper) {
					for (let k = 0; k <= many; k++) {
						const x = wide * (k / many - 0.5);
						board(
							out,
							own,
							[x - 0.063, y, 0],
							[x + 0.063, y + h * boardHeight, 0.109],
							trim,
							{ but: "bu" },
						);
					}
					for (const yy of [y + 0.07, y + h * boardHeight + 0.055])
						board(
							out,
							own,
							[-wide / 2 - 0.13, yy, 0.072],
							[wide / 2 + 0.13, yy + 0.056, 0.135],
							fittings,
							{ but: "b" },
						);
				}
				if (detail > 1)
					for (const it of openings) {
						if (it.wide < 0.5 || it.fill === "door") continue;
						const x = it.x,
							a = it.wide / 2 + 0.179;
						board(
							out,
							own,
							[x - a, it.y - 0.106, 0],
							[x + a, it.y + 0.015, 0.23],
							frame,
							{ but: "b" },
						);
						board(
							out,
							own,
							[x - a, it.y + it.high - 0.031, 0],
							[x + a, it.y + it.high + 0.108, 0.189],
							frame,
							{ but: "b" },
						);
					}
			}
			if (ornament) {
				for (const yy of [y, y + h - 0.16])
					board(
						out,
						own,
						[-wide / 2 - 0.06, yy, 0],
						[wide / 2 + 0.06, yy + 0.16, 0.12],
						ornament.trim,
					);
				for (const side of [-1, 1]) {
					const x = side * (wide / 2 - 0.09);
					board(
						out,
						own,
						[x - 0.09, y, 0],
						[x + 0.09, y + h, 0.12],
						ornament.trim,
					);
				}
			} else if (look.boards && !walk) {
				// Boards stand before the wall, open where it is open.
				const top = y + h * boardHeight;
				let x = -wide / 2 - 0.05;
				const lay = (x0: number, x1: number, y0: number, y1: number) => {
					if (x1 - x0 > 0.02 && y1 - y0 > 0.02)
						board(out, own, [x0, y0, 0], [x1, y1, 0.06], boards, {
							but: "b",
							laid: true,
						});
				};
				for (const it of openings) {
					const [a, b] = [it.x - it.wide / 2 - 0.08, it.x + it.wide / 2 + 0.08];
					lay(x, a, y, top);
					if (it.y > y) lay(a, b, y, it.y - 0.06);
					lay(a, b, it.y + it.high + 0.06, top);
					x = b;
				}
				lay(x, wide / 2 + 0.05, y, top);
				board(
					out,
					own,
					[-wide / 2 - 0.08, top - 0.02, 0],
					[wide / 2 + 0.08, top + 0.12, 0.1],
					trim,
					{ but: "b" },
				);
			} else if (detail)
				board(
					out,
					own,
					[-wide / 2 - 0.05, y + h * 0.8, 0],
					[wide / 2 + 0.05, y + h * 0.8 + 0.16, 0.05],
					trim,
					{ but: "b" },
				);
			if (!walk) continue;
			const by = 1.05;
			board(out, own, [-wide / 2 - by, y - 0.14, 0], [wide / 2 + by, y, by], {
				stuff: "timber",
				tint: look.boards ? look.trim : [0.36, 0.28, 0.22],
				seed: 2,
			});
			railing(
				work,
				within(own, [0, 0, by]),
				[-wide / 2 - by + 0.06, wide / 2 + by - 0.06],
				y,
				1,
				ornament?.trim ?? {
					stuff: "timber",
					tint: look.boards ? look.trim : [0.36, 0.28, 0.22],
					seed: 3,
				},
			);
		}
		y += h;
		const eaves = y - rise(over) + THICK;
		const spread: P = [w / 2 + over, d / 2 + over];
		const lift = fittings
			? Math.min(1.24, 0.245 + w * 0.039)
			: Math.min(0.85, 0.25 + w * 0.026);
		if (last) {
			const { top: ridge, end } = hipAndGable(
				work,
				f,
				{ out: spread, eaves, rise, lift, over },
				tiling,
				face,
				ornament?.trim ?? trim,
			);
			if (curvedTop)
				for (const turn of [0, Math.PI])
					gable(
						work,
						within(within(f, [0, 0, 0], turn), [
							0,
							eaves + rise(over * 0.7) - 0.12,
							spread[1] - over * 0.7,
						]),
						{
							wide: w * 0.59,
							high: w * 0.13,
							back: over + 1.2,
							kind: "rolling",
						},
						tiling,
						face,
						trim,
					);
			for (const side of [1, -1])
				fish(
					work,
					f,
					[side * (end - tall * 0.12), ridge - tall * 0.1],
					side,
					tall * 1.1,
					finial ?? {
						stuff: "plaster",
						tint: look.boards ? [0.36, 0.375, 0.385] : [0.6, 0.52, 0.35],
						seed: 1,
					},
				);
			return ridge + tall;
		}
		skirt(work, f, { out: spread, run, eaves, rise, lift, over }, tiling);
		// Gables: a wide one, or two side by side, or a round one; the sides take turns.
		if (i >= floors - 1 - gables || (gables >= floors - 1 && i < floors)) {
			const next = i === floors - 1 ? above! : size(i + 1);
			for (const [s, { own, wide }] of sidesOf(
				f,
				[0, 0],
				spread[0] * 2,
				spread[1] * 2,
			).entries()) {
				const across = s % 2;
				const kind = (i + across) % 3 === 2 && !across ? "rolling" : "peaked";
				const pair = copper
					? i < 2 && (i + across) % 2 === 1
					: !across && (i + across) % 3 === 1 && w > 13;
				const broad = pair
					? wide * 0.26
					: kind === "rolling"
						? wide * 0.34
						: wide * ((i + across) % 3 ? 0.34 : 0.46);
				const inset = over * 0.8;
				const back =
					run -
					inset +
					0.05 +
					Math.max(0, (across ? w - next[0] : d - next[1]) / 2 + over - run);
				const high = Math.min(
					copper ? h + 1.42 : Infinity,
					kind === "rolling" ? broad * 0.24 : (broad / 2) * 0.86,
				);
				for (const x of pair ? [-wide * 0.19, wide * 0.19] : [0])
					gable(
						work,
						within(own, [x, eaves + rise(inset) - 0.12, -inset]),
						{ wide: broad, high, back, kind },
						tiling,
						face,
						copper ? wall : (finial ?? trim),
					);
			}
		}
		y = eaves + rise(run) - 0.1;
	}
	if (above) lid(out, f, rectOf([0, 0], above[0], above[1]), y, tile);
	return y;
}

export function tenshu(work: Work, v: Asked<typeof tenshuValues>): Told {
	const told: Told = [];
	const { wide, deep, base } = v;
	const look = looks[v.look];
	stones(work, HOME, [0, 0], wide + 0.3, deep + 0.3, base);
	const high = storeys(work, {
		at: [0, 0],
		low: [wide, deep],
		top:
			v.floors > 1 ? [wide * v.top, Math.max(deep * v.top, 3.4)] : [wide, deep],
		floors: v.floors,
		from: base,
		to: v.high,
		pitch: v.pitch,
		gables: Math.min(v.gables, v.floors - 1),
		balcony: v.balcony === "yes",
		look,
	});
	if (high > v.high + 0.05)
		told.push(
			`high is ${high.toFixed(1)}, not ${v.high}: no storey is lower than one can stand in`,
		);
	if (v.annex === "no") return told;
	annex(work, wide, deep, base, v.pitch, look);
	return told;
}

export function annex(
	work: Work,
	wide: number,
	deep: number,
	base: number,
	pitch: number,
	look: Storeys["look"],
	fittings?: Of,
) {
	// The small tower with the door leans on the base of the large one, before its right half.
	const [w, d] = [Math.min(9, wide * 0.42), Math.min(8, deep * 0.45)];
	const foot = Math.min(2.2, base * 0.6);
	const out = lean(base, base);
	const at: P = [wide / 2 - w * 0.62, deep / 2 + out * 0.55 + d / 2];
	stones(work, HOME, at, w + 0.3, d + 0.3, foot, 0.26, !!fittings);
	storeys(work, {
		at,
		low: [w, d],
		top: [w, d],
		floors: 1,
		from: foot,
		to: foot + Math.max(6.4, base * 0.72 + 2.6),
		pitch,
		fittings,
		gables: 0,
		balcony: false,
		door: true,
		look,
	});
	const front = within(HOME, [at[0], 0, at[1] + d / 2 + 0.15]);
	const grey: Of = { stuff: "ashlar", tint: [0.55, 0.54, 0.5], seed: 6 };
	const land = lean(foot, foot) + 0.4;
	board(work.out, front, [-1.7, 0, -0.1], [1.7, foot, land], grey, {
		but: "db",
		laid: true,
	});
	steps(
		work.out,
		within(front, [0, 0, land]),
		[-1.7, 1.7],
		foot,
		{ rise: 0.2, tread: 0.33 },
		grey,
	);
}
