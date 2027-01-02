/** A temple of Egypt: two towers with a gate between them, a court with columns round it, a hall and the rooms behind. */
import {
	board,
	quad,
	turned,
	within,
	type Frame,
	type Of,
	type P,
	type Rgb,
} from "../house/pieces";
import type { Asked, Values } from "../values";
import {
	HOME,
	lid,
	pierced,
	seedOf,
	spire,
	walls,
	type Told,
	type Work,
} from "./kit";
import { stones } from "./temple";

export const pylonValues = {
	high: { means: "how high the two towers are", usual: 24, least: 8, most: 45 },
	wide: {
		means: "both towers and the gate, in heights",
		usual: 2.2,
		least: 1.5,
		most: 3,
	},
	lean: {
		means: "how far the walls lean in: metres across for each up",
		usual: 0.1,
		least: 0.03,
		most: 0.18,
	},
	court: {
		means: "columns along each side of the court; 0: no court",
		usual: 7,
		least: 0,
		most: 14,
		whole: true,
	},
	hall: {
		means: "rows of columns that the hall behind it has room for; 0: no hall",
		usual: 4,
		least: 0,
		most: 8,
		whole: true,
	},
	masts: {
		means: "masts with flags before the towers",
		usual: 4,
		least: 0,
		most: 8,
		whole: true,
	},
	obelisks: {
		means: "whether two obelisks stand before the gate",
		usual: "two",
		of: ["two", "none"],
	},
	stone: {
		means: "what it is built of",
		usual: "sandstone",
		of: Object.keys(stones) as (keyof typeof stones)[],
	},
	paint: {
		means: "how much of its colours is left",
		usual: "faded",
		of: ["fresh", "faded", "none"],
	},
} as const satisfies Values;

const COLOURS: readonly Rgb[] = [
	[0.27, 0.38, 0.45],
	[0.62, 0.56, 0.44],
	[0.55, 0.31, 0.25],
	[0.62, 0.56, 0.44],
	[0.31, 0.43, 0.35],
	[0.62, 0.56, 0.44],
];
export const rectOf = ([x, z]: P, wide: number, deep: number): P[] => [
	[x - wide / 2, z + deep / 2],
	[x + wide / 2, z + deep / 2],
	[x + wide / 2, z - deep / 2],
	[x - wide / 2, z - deep / 2],
];

type Paint = (k: number) => Of;
/** The hollow moulding that all of them end in, on something oblong: a round bar, and a curve that leans out over it. */
function cornice(
	{ out, detail }: Work,
	f: Frame,
	at: P,
	wide: number,
	deep: number,
	y: number,
	high: number,
	of: Of,
	paint: Paint | undefined,
) {
	const r = high * 0.13;
	const grown = (by: number) => rectOf(at, wide + by * 2, deep + by * 2);
	walls(out, f, grown(r * 0.4), y - r, grown(r), y, of);
	walls(out, f, grown(r), y, grown(r * 0.2), y + r, of);
	lid(out, f, grown(r * 0.4), y - r, of, false);
	const rows = detail > 1 ? 5 : 3;
	const outAt = (t: number) => high * 0.44 * (1 - Math.cos((t * Math.PI) / 2));
	for (let i = 0; i < rows; i++) {
		const [t, u] = [i / rows, (i + 1) / rows];
		const [y0, y1] = [t, u].map((v) => y + r * 0.8 + v * high * 0.72) as [
			number,
			number,
		];
		const [low, up] = [grown(outAt(t)), grown(outAt(u))];
		if (!paint || !detail) {
			walls(out, f, low, y0, up, y1, of);
			continue;
		}
		// Each side in upright stripes.
		low.forEach((a, s) => {
			const [b, c, d] = [low[(s + 1) % 4]!, up[(s + 1) % 4]!, up[s]!];
			const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
			const many = Math.max(4, Math.round(long / (high * 0.24)));
			for (let k = 0; k < many; k++) {
				const [p, q] = [k / many, (k + 1) / many];
				const on = (m: P, n: P, v: number, h: number) =>
					[m[0] + (n[0] - m[0]) * v, h, m[1] + (n[1] - m[1]) * v] as const;
				quad(
					out,
					f,
					[on(a, b, p, y0), on(a, b, q, y0), on(d, c, q, y1), on(d, c, p, y1)],
					paint(k),
				);
			}
		});
	}
	const rim = grown(outAt(1));
	const [y0, y1] = [y + r * 0.8 + high * 0.72, y + high];
	walls(out, f, rim, y0, rim, y1, of);
	lid(out, f, rim, y1, of);
	return y1;
}
/** A column like a bundle of papyrus: its head open as a bell. */
function papyrus(
	{ out, detail }: Work,
	f: Frame,
	d: number,
	high: number,
	of: Of,
	paint: Paint | undefined,
) {
	const sides = [8, 14, 20][detail]!;
	const head = d * 1.15;
	turned(
		out,
		f,
		[0, 0, 0],
		[
			[d * 0.72, 0],
			[d * 0.72, d * 0.14],
			[d * 0.66, d * 0.2],
		],
		of,
		sides,
	);
	lid(
		out,
		f,
		Array.from({ length: sides }, (_, k): P => [
			Math.sin((k / sides) * Math.PI * 2) * d * 0.66,
			Math.cos((k / sides) * Math.PI * 2) * d * 0.66,
		]),
		d * 0.2,
		of,
	);
	turned(
		out,
		f,
		[0, d * 0.2, 0],
		[
			[d * 0.4, 0],
			[d * 0.5, d * 0.45],
			[d * 0.49, d],
			[d * 0.42, high - head - d * 0.6],
		],
		of,
		sides,
	);
	for (let k = 0; k < (detail ? 4 : 0); k++)
		turned(
			out,
			f,
			[0, high - head - d * (0.62 - k * 0.1), 0],
			[
				[d * 0.42, 0],
				[d * 0.45, d * 0.03],
				[d * 0.45, d * 0.07],
				[d * 0.42, d * 0.1],
			],
			paint?.(k * 2) ?? of,
			sides,
		);
	const y = high - head - d * 0.22;
	turned(
		out,
		f,
		[0, y, 0],
		[
			[d * 0.41, 0],
			[d * 0.45, head * 0.3],
			[d * 0.56, head * 0.6],
			[d * 0.76, head * 0.84],
			[d * 0.8, head * 0.9],
			[d * 0.74, head * 0.93],
			[0.01, head * 0.93],
		],
		paint
			? {
					...of,
					tint: [of.tint[0] * 0.92, of.tint[1] * 0.97, of.tint[2] * 0.95],
				}
			: of,
		sides,
	);
	board(
		out,
		f,
		[-d * 0.36, y + head * 0.9, -d * 0.36],
		[d * 0.36, high, d * 0.36],
		of,
		{ but: "td" },
	);
}

export function pylon(work: Work, v: Asked<typeof pylonValues>): Told {
	const { out, chance, detail } = work;
	const told: Told = [];
	const of: Of = {
		stuff: "ashlar",
		tint: stones[v.stone],
		seed: seedOf(chance),
	};
	const smooth: Of = { ...of, stuff: "plaster" };
	const worn = v.paint === "faded" ? 0.6 : 0;
	const paint: Paint | undefined =
		v.paint === "none"
			? undefined
			: (k) => ({
					stuff: "plaster",
					seed: 7,
					tint: COLOURS[k % COLOURS.length]!.map(
						(c, i) => c + (of.tint[i]! - c) * worn,
					) as unknown as Rgb,
				});
	const crown = Math.min(1.6, v.high * 0.07);
	const body = v.high - crown;
	const deep = v.high * 0.36;
	const gate = { wide: v.high * 0.17, high: v.high * 0.42 };
	const all = v.high * v.wide;
	const middle = gate.wide * 2;
	const tower = (all - middle) / 2;
	// The court and what is behind it: all in columns.
	const thick = Math.min(2, v.high * 0.07);
	const d = v.high * 0.075;
	const column = v.high * 0.36;
	const apart = d * 2.3;
	const inner = all * 0.82;
	const court = v.court ? (v.court + 1) * apart : 0;
	const hall = v.hall ? (v.hall + 1) * apart * 1.05 : 0;
	const holy = hall * 0.7;
	const long = deep + court + hall + holy;
	const front = long / 2;
	const f = within(HOME, [0, 0, front]);
	const lean = Math.min(v.lean * body, tower * 0.2, deep * 0.3);
	if (lean < v.lean * body - 0.02)
		told.push(
			`lean is ${(lean / body).toFixed(3)}, not ${v.lean}: its towers would be too narrow above`,
		);
	for (const side of [1, -1]) {
		const x = side * (middle / 2 + tower / 2);
		const at: P = [x, -deep / 2];
		const [low, high] = [
			rectOf(at, tower, deep),
			rectOf(at, tower - lean * 2, deep - lean * 2),
		];
		walls(out, f, low, 0, high, body, of);
		// A round bar up each of its corners.
		if (detail)
			low.forEach((p, i) => {
				const q = high[i]!;
				const r = crown * 0.15;
				const ring = (c: P) =>
					Array.from({ length: 6 }, (_, k): P => [
						c[0] + Math.sin((k / 6) * Math.PI * 2) * r,
						c[1] + Math.cos((k / 6) * Math.PI * 2) * r,
					]);
				walls(out, f, ring(p), 0, ring(q), body, smooth);
			});
		cornice(
			work,
			f,
			at,
			tower - lean * 2,
			deep - lean * 2,
			body,
			crown,
			smooth,
			paint,
		);
		const masts = Math.floor((v.masts + (side > 0 ? 1 : 0)) / 2);
		for (let k = 0; k < masts; k++) {
			const mx = x + tower * ((k + 1) / (masts + 1) - 0.5) * 0.8;
			const r = v.high * 0.0085;
			const tall = v.high * 1.22;
			const wood: Of = { stuff: "timber", tint: [0.42, 0.33, 0.25], seed: k };
			turned(
				out,
				f,
				[mx, 0, r * 2.4],
				[
					[r * 1.5, 0],
					[r, tall * 0.5],
					[r * 0.7, tall],
					[0.005, tall + r * 2],
				],
				wood,
				detail ? 10 : 6,
			);
			board(out, f, [mx - r * 3, 0, 0], [mx + r * 3, r * 7, r * 5], of, {
				but: "bd",
			});
			// Held to the tower by a beam, half way up.
			const held = body * 0.72;
			board(
				out,
				f,
				[mx - r, held, -v.lean * held - 0.1],
				[mx + r, held + r * 2, r * 2.4],
				wood,
			);
			for (const turn of [0, Math.PI]) {
				const own = within(f, [mx, tall * 0.985, r * 2.4], turn);
				const cloth: Of = {
					stuff: "cloth",
					tint: paint?.(k % 2 ? 0 : 2).tint ?? [0.6, 0.55, 0.47],
					seed: k,
				};
				const w = v.high * 0.13;
				quad(
					out,
					own,
					turn
						? [
								[-w, -w * 0.62, 0],
								[0, -w * 0.4, 0],
								[0, 0, 0],
								[-w, -w * 0.3, 0],
							]
						: [
								[0, -w * 0.4, 0],
								[w, -w * 0.62, 0],
								[w, -w * 0.3, 0],
								[0, 0, 0],
							],
					cloth,
				);
			}
		}
		if (v.obelisks === "two") {
			const w = v.high * 0.082;
			const ox = side * (middle / 2 + w * 1.2);
			const oz = v.high * 0.3;
			const tall = v.high * 0.92;
			const red: Of = { stuff: "plaster", tint: [0.6, 0.47, 0.41], seed: 3 };
			board(out, f, [ox - w, 0, oz - w], [ox + w, w * 0.8, oz + w], of, {
				but: "d",
				laid: true,
			});
			const top = tall - w * 1.1;
			walls(
				out,
				f,
				rectOf([ox, oz], w * 1.1, w * 1.1),
				w * 0.8,
				rectOf([ox, oz], w * 0.76, w * 0.76),
				top,
				red,
			);
			spire(out, f, rectOf([ox, oz], w * 0.76, w * 0.76), top, [ox, tall, oz], {
				stuff: "iron",
				tint: [0.66, 0.57, 0.38],
			});
		}
	}
	// The gate, lower than the towers, open to the court.
	const over = gate.high * 1.32;
	for (const turn of [0, Math.PI]) {
		const own = within(f, [0, 0, turn ? -deep * 0.86 : -deep * 0.14], turn);
		const w = middle / 2 + 0.5;
		pierced(
			work,
			own,
			[
				[-w, 0],
				[w, 0],
				[w, over],
				[-w, over],
			],
			[
				{
					x: 0,
					y: 0,
					wide: gate.wide,
					high: gate.high,
					head: "flat",
					deep: turn ? 0.01 : deep * 0.72,
					fill: "none",
					round: { ...smooth, wide: gate.wide * 0.16, out: 0.12 },
				},
			],
			of,
		);
	}
	// (The towers lean away from it: one sees its sides over there.)
	for (const side of [1, -1])
		board(
			out,
			f,
			[side * (middle / 2 + 0.45) - 0.05, 0, -deep * 0.86],
			[side * (middle / 2 + 0.45) + 0.05, over, -deep * 0.14],
			of,
			{ but: "fbd", laid: true },
		);
	cornice(
		work,
		f,
		[0, -deep / 2],
		middle + 0.4,
		deep * 0.72,
		over,
		crown * 0.9,
		smooth,
		paint,
	);
	let z = -deep;
	const wall = (x0: number, z0: number, x1: number, z1: number, high: number) =>
		board(out, f, [x0, 0, z0], [x1, high, z1], of, { but: "d", laid: true });
	const beam = d * 0.75;
	const roofed = column + beam;
	if (v.court) {
		for (const side of [1, -1]) {
			const [a, b] = [side * (inner / 2 - thick), side * (inner / 2)];
			wall(Math.min(a, b), z - court, Math.max(a, b), z + deep * 0.3, roofed);
			const line = side * (inner / 2 - thick - apart);
			for (let k = 0; k < v.court; k++)
				papyrus(
					work,
					within(f, [line, 0, z - apart * (k + 1)]),
					d,
					column,
					of,
					paint,
				);
			board(
				out,
				f,
				[Math.min(line - d * 0.4, a), column, z - court],
				[Math.max(line + d * 0.4, a), roofed, z],
				smooth,
			);
			board(
				out,
				f,
				[line - d * 0.44, column, z - court],
				[line + d * 0.44, column + beam * 0.8, z],
				smooth,
			);
		}
		z -= court;
	}
	if (v.hall) {
		// Low walls between the columns of its front; behind them it is dark.
		const many = 6;
		const own = within(f, [0, 0, z]);
		const w = inner / 2;
		const tall = roofed * 1.18;
		const step = (w * 2 - thick * 2) / many;
		for (let k = 0; k <= many; k++) {
			const x = -w + thick + step * k;
			if (k && k < many)
				papyrus(work, within(own, [x, 0, -d]), d, roofed * 1.02, of, paint);
			if (k < many && k !== many / 2 - 1 && k !== many / 2)
				board(
					out,
					own,
					[x + d * 0.3, 0, -d * 1.2],
					[x + step - d * 0.3, column * 0.45, -d * 0.8],
					of,
					{ but: "d", laid: true },
				);
		}
		for (const side of [1, -1])
			wall(
				side > 0 ? w - thick : -w,
				z - hall,
				side > 0 ? w : -w + thick,
				z,
				tall,
			);
		board(out, own, [-w, roofed * 1.02, -hall], [w, tall, 0], smooth, {
			laid: true,
		});
		wall(-w + thick, z - hall, w - thick, z - hall + thick, roofed * 1.02);
		cornice(
			work,
			f,
			[0, z - hall / 2],
			w * 2,
			hall,
			tall,
			crown * 0.8,
			smooth,
			paint,
		);
		// Rows of columns within, as far as one sees them.
		for (let r = 1; r < Math.min(v.hall, 3); r++)
			for (let k = 1; k < many; k++)
				turned(
					out,
					own,
					[-w + thick + step * k, 0, -d - apart * r],
					[
						[d * 0.5, 0],
						[d * 0.46, roofed],
					],
					{
						...of,
						tint: [of.tint[0] * 0.6, of.tint[1] * 0.6, of.tint[2] * 0.6],
					},
					8,
				);
		z -= hall;
		const small = roofed * 0.86;
		wall(-w * 0.72, z - holy, w * 0.72, z, small);
		cornice(
			work,
			f,
			[0, z - holy / 2],
			w * 1.44,
			holy,
			small,
			crown * 0.6,
			smooth,
			undefined,
		);
	}
	return told;
}
