/** A cathedral of the pointed arch: how wide its nave is decides its bays, its aisles and its towers. */
import {
	bar,
	board,
	quad,
	sheet,
	turned,
	within,
	type Frame,
	type Of,
	type P,
	type Rgb,
} from "../house/pieces";
import type { Asked, Values } from "../values";
import type { V } from "../vector";
import { buttress } from "./church";
import {
	band,
	crossOn,
	edgeOf,
	gabled,
	HOME,
	lid,
	manyIn,
	oblongOf,
	pierced,
	pinnacle,
	reveal,
	ringOf,
	seedOf,
	sidesOf,
	slab,
	spire,
	walls,
	type Opening,
	type Told,
	type Work,
} from "./kit";
import { rectOf } from "./pylon";

const tints = {
	pale: [0.7, 0.675, 0.61],
	grey: [0.58, 0.575, 0.55],
	red: [0.6, 0.45, 0.4],
} as const satisfies Record<string, Rgb>;
export const cathedralValues = {
	wide: {
		means: "how wide its nave is, between its walls",
		usual: 12,
		least: 8,
		most: 17,
	},
	high: {
		means: "how high the walls of its nave are",
		usual: 32,
		least: 18,
		most: 46,
	},
	bays: {
		means: "bays between its towers and the crossing",
		usual: 6,
		least: 2,
		most: 12,
		whole: true,
	},
	choir: {
		means: "bays behind the crossing",
		usual: 3,
		least: 1,
		most: 6,
		whole: true,
	},
	transept: {
		means: "whether arms go out at the crossing",
		usual: "yes",
		of: ["yes", "no"],
	},
	towers: {
		means: "how high the walls of its two towers are",
		usual: 60,
		least: 28,
		most: 95,
	},
	spires: {
		means: "how many of its towers have a pointed roof",
		usual: 0,
		least: 0,
		most: 2,
		whole: true,
	},
	flyers: {
		means: "arches one over the other that hold each bay",
		usual: 2,
		least: 1,
		most: 2,
		whole: true,
	},
	stone: {
		means: "what it is built of",
		usual: "pale",
		of: Object.keys(tints) as (keyof typeof tints)[],
	},
} as const satisfies Values;

type Site = {
	work: Work;
	wall: Of;
	plain: Of;
	roof: Of;
	/** Half of the nave, how wide an aisle and how long a bay is. */
	half: number;
	aisle: number;
	bay: number;
	high: number;
	/** How high the aisles' walls are, and where their roofs meet the nave. */
	low: number;
	leant: number;
	flyers: number;
};
/** An arch that leans on the nave's wall from the top of a buttress: in a frame that looks away from the wall, along +z. */
function flyer(
	{ work: { out, detail }, plain }: Site,
	f: Frame,
	far: number,
	[near, away]: P,
	thick: number,
) {
	const steps = [3, 6, 9][detail]!;
	const deep = far * 0.13;
	const line = Array.from(
		{ length: steps + 1 },
		(_, i): readonly [z: number, top: number, low: number] => {
			const t = i / steps;
			const top = near + (away - near) * t;
			// (A quarter of a round, from the pier up to the wall.)
			const low =
				away -
				deep -
				far * 0.5 +
				(near - away + far * 0.5) * Math.sqrt(1 - t * t * 0.999);
			return [t * far, top, Math.min(low, top - deep)];
		},
	);
	for (const side of [1, -1]) {
		const own = within(f, [(side * thick) / 2, 0, 0], (side * Math.PI) / 2);
		// (There x goes back towards the wall on one side, and away from it on the other.)
		const face = line.map(([z, top, low]) => [-side * z, top, low] as const);
		const ring = [
			...face.map(([x, , y]): P => [x, y]),
			...face.toReversed().map(([x, y]): P => [x, y]),
		];
		sheet(out, own, side > 0 ? ring.toReversed() : ring, [], 0, plain);
	}
	const w = thick / 2;
	for (let i = 1; i <= steps; i++) {
		const [a, b] = [line[i - 1]!, line[i]!];
		quad(
			out,
			f,
			[
				[-w, b[1], b[0]],
				[w, b[1], b[0]],
				[w, a[1], a[0]],
				[-w, a[1], a[0]],
			],
			plain,
		);
		quad(
			out,
			f,
			[
				[-w, a[2], a[0]],
				[w, a[2], a[0]],
				[w, b[2], b[0]],
				[-w, b[2], b[0]],
			],
			plain,
			{ open: [0.6, 0.6, 0.6, 0.6] },
		);
	}
}
/** A pier outside of the aisle with its arches; the frame stands at the nave's wall and looks away from it. */
function pier(site: Site, f: Frame, aisle = site.aisle) {
	const { work, plain, wall, high, low, half } = site;
	const thick = half * 0.2;
	const deep = half * 0.4;
	const top = low + (high - low) * 0.52;
	const own = within(f, [0, 0, aisle]);
	board(
		work.out,
		own,
		[-thick / 2, 0, -0.05],
		[thick / 2, low * 1.04, deep * 1.5],
		wall,
		{ but: "d", laid: true },
	);
	slab(
		work.out,
		own,
		[
			[-thick / 2, low * 1.04, deep * 1.5],
			[thick / 2, low * 1.04, deep * 1.5],
			[thick / 2, low * 1.04 + deep * 0.8, deep],
			[-thick / 2, low * 1.04 + deep * 0.8, deep],
		],
		0.1,
		plain,
		plain,
	);
	board(
		work.out,
		own,
		[-thick / 2, low, -deep * 0.15],
		[thick / 2, top, deep],
		wall,
		{ laid: true },
	);
	pinnacle(
		work.out,
		own,
		[0, top, deep * 0.42],
		thick * 1.02,
		half * 0.95,
		plain,
		work.detail,
	);
	const far = aisle - deep * 0.15;
	const wide = thick * 0.55;
	flyer(site, f, far, [high * 0.93, top - 0.15], wide);
	if (site.flyers > 1)
		flyer(site, f, far, [high * 0.76, top - (high * 0.17 + 0.2)], wide);
}
/** One bay from the ground up to the nave's eaves, in a frame at the nave's wall that looks away from it. */
function bayOf(
	site: Site,
	f: Frame,
	wide: number,
	outer = wide,
	aisle = site.aisle,
	door?: Opening,
) {
	const { work, wall, plain, roof, high, low, leant } = site;
	const { out } = work;
	const round = { ...plain, wide: 0.24, out: 0.08 };
	const h = wide / 2;
	const o = outer / 2;
	pierced(
		work,
		within(f, [0, 0, aisle]),
		oblongOf(-o, o, 0, low),
		[
			door ?? {
				x: 0,
				y: low * 0.22,
				wide: outer * 0.46,
				high: low * 0.64,
				head: "pointed",
				deep: 0.7,
				fill: "glass",
				lights: 3,
				round,
			},
		],
		wall,
	);
	slab(
		out,
		f,
		[
			[-o, low, aisle + 0.3],
			[o, low, aisle + 0.3],
			[h, leant, 0],
			[-h, leant, 0],
		],
		0.2,
		roof,
		plain,
	);
	board(out, f, [-o, low - 0.35, aisle], [o, low + 0.12, aisle + 0.32], plain, {
		but: "b",
	});
	const from = leant + (high - leant) * 0.1;
	pierced(
		work,
		f,
		oblongOf(-h, h, low, high),
		[
			{
				x: 0,
				y: from,
				wide: wide * 0.62,
				high: (high - from) * 0.9,
				head: "pointed",
				deep: 0.7,
				fill: "glass",
				lights: 4,
				round,
			},
		],
		wall,
	);
	parapet(site, f, [-h, h], high);
}
/** A moulding and a low wall of small posts along the eaves. */
function parapet(
	{ work: { out, detail }, plain }: Site,
	f: Frame,
	[x0, x1]: P,
	y: number,
	by = 0.35,
) {
	board(out, f, [x0, y - 0.45, 0], [x1, y, by], plain, { but: "b" });
	// (The wall goes on up behind it, to where the roof begins.)
	board(out, f, [x0, y - 0.05, -0.5], [x1, y + 0.38, 0.02], plain, {
		but: "d",
	});
	board(out, f, [x0, y + 0.95, by - 0.28], [x1, y + 1.15, by], plain, {});
	if (!detail)
		return void board(
			out,
			f,
			[x0, y, by - 0.2],
			[x1, y + 0.95, by - 0.06],
			plain,
			{ but: "d" },
		);
	const many = manyIn(x1 - x0, detail > 1 ? 0.7 : 1.4);
	for (let k = 0; k < many; k++) {
		const x = x0 + ((x1 - x0) * (k + 0.5)) / many;
		board(
			out,
			f,
			[x - 0.1, y, by - 0.24],
			[x + 0.1, y + 0.95, by - 0.04],
			plain,
			{ but: "td" },
		);
	}
}
/** A round window with bars out from its middle and a ring of small ones, on a wall that looks along +z. */
function rose(
	{ work, wall, plain }: Site,
	y: number,
	wide: number,
): { hole: Opening; draw: (f: Frame) => void } {
	const { out, detail } = work;
	const hole: Opening = {
		x: 0,
		y: y - wide / 2,
		wide,
		high: wide,
		head: "circle",
		deep: 0.6,
		fill: "glass",
		round: { ...plain, wide: wide * 0.07, out: 0.14 },
	};
	return {
		hole,
		draw(f) {
			const own = within(f, [0, y, -0.55]);
			const rings = detail > 1 ? [0.16, 0.56, 0.98] : [0.16, 0.98];
			const thin = wide * 0.017;
			for (const r of rings) {
				const at = (by: number) =>
					edgeOf(
						{
							x: 0,
							y: -(wide / 2) * r,
							wide: wide * r,
							high: wide * r,
							head: "circle",
						},
						by,
						detail,
					);
				band(out, own, at(thin), at(-thin), 0.16, plain, { from: 0 });
			}
			const many = detail > 1 ? 16 : 8;
			for (let k = 0; k < many; k++) {
				const petal = within(own, [0, 0, 0]);
				const a = (k / many) * Math.PI * 2;
				const [c, s] = [Math.cos(a), Math.sin(a)];
				const on = (r: number, off: number): P => [
					c * r - s * off,
					s * r + c * off,
				];
				const [r0, r1] = [wide * 0.08, wide * 0.49];
				const four = [
					on(r0, -thin * 0.7),
					on(r1, -thin * 0.7),
					on(r1, thin * 0.7),
					on(r0, thin * 0.7),
				] as const;
				quad(
					out,
					petal,
					four.map((p): V => [p[0], p[1], 0.14]) as [V, V, V, V],
					wall,
				);
				if (detail < 2) continue;
				// Between two bars a small round light, out by the rim.
				const b = a + Math.PI / many;
				const r = wide * 0.062;
				const middle: P = [
					Math.cos(b) * wide * 0.385,
					Math.sin(b) * wide * 0.385,
				];
				const ring = (by: number) =>
					edgeOf(
						{
							x: middle[0],
							y: middle[1] - r,
							wide: r * 2,
							high: r * 2,
							head: "circle",
						},
						by,
						0,
					);
				band(out, petal, ring(thin * 0.5), ring(-thin * 0.5), 0.13, plain, {});
			}
		},
	};
}
/** A door at the bottom of arch within arch; the hole for it in the wall, and what is in that. */
function portal(
	{ work, plain }: Site,
	x: number,
	wide: number,
): { hole: Opening; draw: (f: Frame) => void } {
	const { out, detail } = work;
	const rings = detail > 1 ? 5 : detail + 2;
	const each = (wide * 0.24) / rings;
	const deep = wide * 0.09;
	const outer = { x, y: 0, wide, high: wide * 1.5, head: "pointed" } as const;
	return {
		hole: {
			...outer,
			deep: 0.01,
			fill: "none",
			round: { ...plain, wide: wide * 0.06, out: 0.14 },
		},
		draw(f) {
			for (let i = 0; i < rings; i++) {
				const [a, b] = [i, i + 1].map((k) =>
					edgeOf(outer, -k * each, detail, 0),
				) as [P[], P[]];
				reveal(out, f, a, -i * deep, -(i + 1) * deep, plain, {
					sill: false,
					dark: 0.8 - i * 0.1,
				});
				band(out, f, a, b, -(i + 1) * deep, plain, { open: true });
			}
			const inner = wide - rings * each * 2;
			const door = wide * 0.86;
			const z = -rings * deep;
			const back = within(f, [x, 0, z]);
			const head = {
				x: 0,
				y: 0,
				wide: inner,
				high: outer.high - rings * each,
				head: "pointed",
			} as const;
			pierced(
				work,
				back,
				edgeOf(head, 0.01, detail, 0),
				[1, -1].map((s): Opening => ({
					x: s * inner * 0.25,
					y: 0,
					wide: inner * 0.4,
					high: door,
					head: "flat",
					deep: 0.25,
					fill: "door",
				})),
				plain,
			);
			// What is told over the door, in rows of small figures.
			if (detail > 1)
				for (const [y, w] of [
					[door + inner * 0.1, 0.42],
					[door + inner * 0.36, 0.28],
				] as const)
					for (let k = -3; k <= 3; k++) {
						const h = inner * (k ? 0.17 : 0.21);
						turned(
							out,
							back,
							[k * inner * w * 0.31, y, 0.02],
							(
								[
									[0.3, 0],
									[0.24, 0.5],
									[0.28, 0.7],
									[0.12, 0.78],
									[0.17, 0.88],
									[0.02, 1],
								] as const
							).map(([r, t]): P => [r * h * 0.6, t * h]),
							plain,
							6,
						);
					}
			// A gable over it.
			const h = outer.high + wide * 0.62;
			for (const s of [1, -1]) {
				const [p, q]: [V, V] = [
					[x + s * wide * 0.6, outer.high * 0.62, 0.02],
					[x, h, 0.02],
				];
				const t = wide * 0.05;
				const four: [V, V, V, V] = [
					[p[0], p[1], 0.32],
					[p[0], p[1], 0],
					[q[0], q[1], 0],
					[q[0], q[1], 0.32],
				];
				if (s < 0) four.splice(0, 4, four[1], four[0], four[3], four[2]);
				slab(out, f, four, t * 1.6, plain, plain);
			}
			pinnacle(
				out,
				f,
				[x, h - 0.1, 0.16],
				wide * 0.07,
				wide * 0.24,
				plain,
				detail,
			);
		},
	};
}
function tower(
	site: Site,
	x: number,
	z: number,
	s: number,
	high: number,
	pointed: boolean,
	door: ReturnType<typeof portal>,
) {
	const { work, wall, plain, roof, half } = site;
	const { out, detail } = work;
	const levels = [
		0,
		site.low * 1.18,
		site.high * 0.8,
		Math.max(
			site.high * 0.8 + (high - site.high * 0.8) * 0.32,
			site.high * 0.86,
		),
		high,
	];
	for (const [i, { own }] of sidesOf(HOME, [x, z], s, s).entries()) {
		const openings: Opening[] = [];
		const round = { ...plain, wide: 0.22, out: 0.1 };
		if (!i) openings.push({ ...door.hole, x: 0 });
		const pair = (
			y0: number,
			y1: number,
			fill: "louvres" | "glass" | "dark",
			w: number,
		) => {
			for (const side of [1, -1])
				openings.push({
					x: side * s * 0.17,
					y: y0 + (y1 - y0) * 0.12,
					wide: s * w,
					high: (y1 - y0) * 0.76,
					head: "pointed",
					deep: 0.7,
					fill,
					lights: fill === "glass" ? 2 : 1,
					round,
					leaf: { stuff: "slats", tint: [0.33, 0.33, 0.33] },
				});
		};
		if (i !== 2) {
			if (i) pair(levels[1]! * 0.3, levels[1]!, "glass", 0.2);
			pair(levels[1]! + (i ? 0 : s * 0.2), levels[2]!, "glass", 0.22);
		}
		pair(levels[3]!, levels[4]!, "louvres", 0.24);
		pierced(work, own, oblongOf(-s / 2, s / 2, 0, high), openings, wall);
		if (!i) door.draw(within(own, [0, 0, 0]));
		for (const side of [1, -1])
			if (i !== 2 || side)
				buttress(
					work,
					own,
					side * (s / 2 - s * 0.075),
					{
						wide: s * 0.15,
						deep: s * 0.19,
						high: high * 0.94,
						from: i === 2 ? site.high : 0,
					},
					wall,
					plain,
				);
		// Small arches in a row between the storeys, on the front and the outer side.
		if (detail && i !== 2) {
			const many = detail > 1 ? 7 : 4;
			const [y, h] = [
				levels[2]! + (levels[3]! - levels[2]!) * 0.1,
				(levels[3]! - levels[2]!) * 0.75,
			];
			if (h > 1.2)
				for (let k = 0; k < many; k++) {
					const w = (s * 0.68) / many;
					const it: Opening = {
						x: -s * 0.34 + w * (k + 0.5),
						y,
						wide: w * 0.72,
						high: h,
						head: "pointed",
						deep: 0.02,
						fill: "dark",
					};
					reveal(out, own, edgeOf(it, 0, detail), 0.16, 0.03, plain);
					band(
						out,
						own,
						edgeOf(it, w * 0.14, detail),
						edgeOf(it, 0, detail),
						0.16,
						plain,
						{ from: 0 },
					);
					sheet(out, own, edgeOf(it, 0.01, detail), [], 0.03, {
						...plain,
						tint: plain.tint.map((c) => c * 0.6) as unknown as Rgb,
					});
				}
		}
	}
	for (const y of levels.slice(1))
		board(
			out,
			HOME,
			[x - s / 2 - 0.22, y - 0.4, z - s / 2 - 0.22],
			[x + s / 2 + 0.22, y, z + s / 2 + 0.22],
			plain,
		);
	for (const { own } of sidesOf(HOME, [x, z], s, s))
		parapet(site, own, [-s / 2, s / 2], high, 0.3);
	lid(out, HOME, rectOf([x, z], s, s), high + 0.02, roof);
	for (const [a, b] of rectOf([x, z], s, s))
		pinnacle(out, HOME, [a, high, b], s * 0.13, s * 0.62, plain, detail);
	if (!pointed) return;
	const ring = ringOf(8, (s * 0.42) / Math.cos(Math.PI / 8), [x, z]);
	const top = high + s * 2.5;
	walls(out, HOME, ring, high, ring, high + s * 0.14, plain);
	spire(out, HOME, ring, high + s * 0.14, [x, top, z], plain);
	if (detail)
		ring.forEach(([a, b]) => {
			// Knobs up each of its edges.
			for (let t = 0.08; t < 0.94; t += detail > 1 ? 0.07 : 0.14) {
				const at: V = [
					a + (x - a) * t,
					high + s * 0.14 + (top - high - s * 0.14) * t,
					b + (z - b) * t,
				];
				const r = half * 0.035 * (1.3 - t);
				board(
					out,
					HOME,
					[at[0] - r, at[1] - r, at[2] - r],
					[at[0] + r, at[1] + r * 1.6, at[2] + r],
					plain,
					{},
				);
			}
		});
	crossOn(out, HOME, [x, top - 0.3, z], half * 0.36, {
		stuff: "iron",
		tint: [0.27, 0.26, 0.25],
	});
}

export function cathedral(work: Work, v: Asked<typeof cathedralValues>): Told {
	const { out, chance, detail } = work;
	const told: Told = [];
	const wall: Of = {
		stuff: "ashlar",
		tint: tints[v.stone],
		seed: seedOf(chance),
	};
	const plain: Of = { ...wall, stuff: "plaster" };
	const roof: Of = {
		stuff: "slate",
		tint: [0.36, 0.39, 0.41],
		seed: seedOf(chance),
	};
	const half = v.wide / 2;
	const aisle = v.wide * 0.56;
	const bay = v.wide * 0.56;
	const low = v.high * 0.4;
	const pitch = 1.45;
	const site: Site = {
		work,
		wall,
		plain,
		roof,
		half,
		aisle,
		bay,
		high: v.high,
		low,
		leant: low + aisle * 0.42,
		flyers: v.flyers,
	};
	const peak = v.high + half * pitch;
	let towers = v.towers;
	if (towers < peak * 0.9) {
		towers = peak * 0.9;
		told.push(
			`towers are ${towers.toFixed(1)}, not ${v.towers}: much lower ones would vanish beside the roof between them`,
		);
	}
	const s = aisle + 1.6;
	// From the front back: towers, nave, crossing, choir, and the rounded end.
	const nave = v.bays * bay;
	const cross = v.transept === "yes" ? v.wide : 0;
	const choir = v.choir * bay;
	const z0 = 0;
	const z1 = z0 - s;
	const z2 = z1 - nave;
	const z3 = z2 - cross;
	const z4 = z3 - choir;
	const inner = half + aisle / 2 + 0.3;
	const side = (sign: number, z: number) =>
		within(HOME, [sign * half, 0, z], (sign * Math.PI) / 2);
	for (const [from, many] of [
		[z1, v.bays],
		[z3, v.choir],
	] as const)
		for (let k = 0; k < many; k++)
			for (const sign of [1, -1]) {
				bayOf(site, side(sign, from - bay * (k + 0.5)), bay);
				// (Without a crossing, the last of the nave is the first of the choir.)
				if (from === z1 || k || cross)
					pier(site, side(sign, from - bay * (k + (from === z1 ? 1 : 0))));
				if (from !== z1 && k === many - 1) pier(site, side(sign, z4));
			}
	gabled(out, HOME, {
		wide: v.wide,
		from: z4,
		to: z0 - s * 0.4,
		low: v.high,
		pitch,
		over: 0.05,
		reach: 0,
		thick: 0.25,
		cover: roof,
		under: plain,
	});
	// The front between the towers: a door, a window like a wheel, a row of arches and a gable.
	const front = within(HOME, [0, 0, z0 - 0.4]);
	const wide = (inner - s / 2) * 2;
	// (Over the door there is room for the wheel.)
	const broad = Math.min(wide * 0.66, (v.high * 0.7) / 2.12);
	const great = portal(site, 0, broad);
	const over = broad * 2.12;
	const across = Math.min(wide * 0.78, (v.high - over) * 0.72);
	const wheel = rose(site, over + (v.high - over) * 0.48, across);
	const gable = v.high + (wide / 2) * pitch;
	pierced(
		work,
		front,
		[
			[-wide / 2, 0],
			[wide / 2, 0],
			[wide / 2, v.high],
			[0, gable],
			[-wide / 2, v.high],
		],
		across > 2 ? [great.hole, wheel.hole] : [great.hole],
		wall,
	);
	sheet(
		out,
		within(HOME, [0, 0, z0 - 1.4], Math.PI),
		[
			[-wide / 2, v.high],
			[wide / 2, v.high],
			[0, gable],
		],
		[],
		0,
		wall,
	);
	// Stones lie on the edge of the gable, from its front to its back.
	for (const sign of [1, -1])
		bar(
			out,
			front,
			[(sign * wide) / 2, v.high + 0.02, -0.5],
			[0, gable + 0.02, -0.5],
			1.3,
			0.3,
			plain,
		);
	great.draw(front);
	if (across > 2) wheel.draw(front);
	parapet(site, front, [-wide / 2, wide / 2], v.high, 0.3);
	board(
		out,
		front,
		[-wide / 2, over + 0.2, 0],
		[wide / 2, over + 0.6, 0.25],
		plain,
		{ but: "b" },
	);
	crossOn(out, front, [0, gable - 0.2, -0.5], half * 0.4, plain);
	for (const sign of [1, -1])
		tower(
			site,
			sign * inner,
			z0 - s / 2,
			s,
			towers,
			sign > 0 ? v.spires > 0 : v.spires > 1,
			portal(site, 0, s * 0.46),
		);
	if (cross) {
		const z = (z2 + z3) / 2;
		const arm = aisle + half * 0.55;
		for (const sign of [1, -1]) {
			const f = within(HOME, [sign * half, 0, z], (sign * Math.PI) / 2);
			const end = within(f, [0, 0, arm]);
			const door = portal(site, 0, v.wide * 0.42);
			const up = v.wide * 0.42 * 2.15;
			const round = rose(
				site,
				up + (v.high - up) * 0.56,
				Math.min(v.wide * 0.68, (v.high - up) * 0.74),
			);
			pierced(
				work,
				end,
				[
					[-half, 0],
					[half, 0],
					[half, v.high],
					[0, peak],
					[-half, v.high],
				],
				[door.hole, round.hole],
				wall,
			);
			door.draw(end);
			round.draw(end);
			parapet(site, end, [-half, half], v.high, 0.3);
			for (const flank of [1, -1]) {
				// (The part next to the nave lies behind the aisle's roof.)
				const own = within(
					f,
					[flank * half, 0, arm / 2],
					(flank * Math.PI) / 2,
				);
				pierced(
					work,
					own,
					oblongOf(-arm / 2, arm / 2, 0, v.high),
					[
						{
							x: 0,
							y: site.leant + (v.high - site.leant) * 0.12,
							wide: Math.min(bay * 0.5, arm * 0.5),
							high: (v.high - site.leant) * 0.76,
							head: "pointed",
							deep: 0.7,
							fill: "glass",
							lights: 3,
							round: { ...plain, wide: 0.24, out: 0.08 },
						},
					],
					wall,
				);
				parapet(site, own, [-arm / 2, arm / 2], v.high);
				const t = half * 0.32;
				const corner: P = [flank * half, 0];
				board(
					out,
					end,
					[corner[0] - t, 0, -t],
					[corner[0] + t, v.high + 0.6, t],
					wall,
					{ but: "d", laid: true },
				);
				pinnacle(
					out,
					end,
					[corner[0], v.high + 0.6, 0],
					t * 1.9,
					half * 1.25,
					plain,
					detail,
				);
			}
			gabled(out, f, {
				wide: v.wide,
				from: -half,
				to: arm,
				low: v.high,
				pitch,
				over: 0.05,
				reach: 0,
				thick: 0.25,
				cover: roof,
				under: plain,
			});
			crossOn(out, end, [0, peak, -0.3], half * 0.35, plain);
		}
		// A slender spire over the crossing.
		const r = half * 0.3;
		const ring = ringOf(8, r, [0, z]);
		const lead: Of = { stuff: "iron", tint: [0.4, 0.42, 0.42] };
		walls(out, HOME, ring, peak - r * 1.6, ring, peak + r * 2.4, lead);
		const eaves = ringOf(8, r * 1.3, [0, z]);
		lid(out, HOME, eaves, peak + r * 2.4, lead, false);
		spire(out, HOME, eaves, peak + r * 2.4, [0, peak + half * 2.6, z], lead);
		crossOn(out, HOME, [0, peak + half * 2.6 - 0.3, z], half * 0.3, lead);
	}
	// The rounded end: five sides, each as a bay, and an arch to each corner.
	const sides = 5;
	const turn = Math.PI / sides;
	const ap = Math.cos(turn / 2);
	const far = (half + aisle) * ap - half * ap;
	const roofRing: V[] = [];
	for (let k = 0; k <= sides; k++) {
		const a = Math.PI / 2 + turn * k;
		roofRing.push([
			Math.sin(a) * (half + 0.05),
			v.high + 0.2,
			z4 + Math.cos(a) * (half + 0.05),
		]);
		if (k && k < sides)
			pier(
				site,
				within(HOME, [Math.sin(a) * half, 0, z4 + Math.cos(a) * half], a),
			);
		if (k === sides) continue;
		const m = a + turn / 2;
		bayOf(
			site,
			within(
				HOME,
				[Math.sin(m) * half * ap, 0, z4 + Math.cos(m) * half * ap],
				m,
			),
			2 * half * Math.sin(turn / 2),
			2 * (half + aisle) * Math.sin(turn / 2),
			far,
		);
	}
	for (let k = 0; k < sides; k++) {
		const [a, b] = [roofRing[k]!, roofRing[k + 1]!];
		quad(out, HOME, [a, b, [0, peak + 0.4, z4], [0, peak + 0.4, z4]], roof);
	}
	crossOn(out, HOME, [0, peak + 0.2, z4], half * 0.35, plain);
	return told;
}
