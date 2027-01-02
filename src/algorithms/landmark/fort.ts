/** What strong places of Europe are put together from: towers, the walls between them, the gate and the keep. */
import {
	board,
	quad,
	turned,
	within,
	type Frame,
	type Of,
	type P,
} from "../house/pieces";
import {
	battlements,
	corbels,
	crowned,
	lid,
	manyIn,
	oblongOf,
	pierced,
	ringOf,
	sidesOf,
	spire,
	walls,
	type Opening,
	type Work,
} from "./kit";
import { rectOf } from "./pylon";

export type Site = {
	work: Work;
	wall: Of;
	plain: Of;
	roof: Of;
	round: boolean;
	pointed: boolean;
};
/** Where the walk on top of a tower stands out over its wall. */
export const OUT = 0.5;
/** A slit for arrows, on a face that looks along +z. */
export function slit(
	{ work: { out }, plain }: Site,
	f: Frame,
	y: number,
	high = 1.5,
) {
	board(out, f, [-0.24, y - 0.2, -0.25], [0.24, y + high + 0.2, 0.035], plain, {
		but: "b",
	});
	board(
		out,
		f,
		[-0.065, y, -0.1],
		[0.065, y + high, 0.045],
		{ stuff: "dark", tint: [0.09, 0.085, 0.08] },
		{ but: "b" },
	);
	board(
		out,
		f,
		[-0.2, y + high * 0.52, -0.1],
		[0.2, y + high * 0.64, 0.045],
		{ stuff: "dark", tint: [0.09, 0.085, 0.08] },
		{ but: "b" },
	);
}
export type TowerWish = {
	/** How high the tip of its roof is, if that is not left to how wide it is. */
	tip?: number;
	/** Metres that it goes on below its foot, where the ground falls away. */
	deep?: number;
	/** How far its foot leans out, as a part of its half width. */
	lean?: number;
	/** How far its top stands out over the wall; 0, and it goes straight up. */
	over?: number;
	/** Points on the stones of its top. */
	caps?: boolean;
};
/** A tower of either shape: its foot leans, its top stands out on stones. Answers how high it goes. */
export function tower(
	site: Site,
	f: Frame,
	wide: number,
	high: number,
	{ tip, deep = 0, lean = 0.16, over = OUT, caps }: TowerWish = {},
) {
	const { work, wall, plain, roof, round, pointed } = site;
	const { out, detail } = work;
	const r = wide / 2;
	const [foot, neck] = [Math.min(3, high * 0.2), high - 1.5];
	const storeys = manyIn(high - foot - 1.5, 4.2);
	const low = (k: number) =>
		foot + 0.8 + ((neck - foot - 2.6) * k) / Math.max(1, storeys - 1);
	const inner = r * 0.74;
	const eaves = high + 2.9;
	const tall = tip === undefined ? r * 2.3 : tip - eaves;
	if (round) {
		const sides = [12, 20, 28][detail]!;
		if (deep)
			turned(
				out,
				f,
				[0, -deep, 0],
				[
					[r * (1 + lean) + deep * 0.05, 0],
					[r * (1 + lean), deep],
				],
				wall,
				sides,
			);
		turned(
			out,
			f,
			[0, 0, 0],
			[
				[r * (1 + lean), 0],
				[r * (1 + lean * 0.1875), foot * 0.85],
				[r, foot],
			],
			wall,
			sides,
		);
		turned(
			out,
			f,
			[0, foot, 0],
			[
				[r, 0],
				[r, (neck - foot) / 2],
				[r, high - foot],
			],
			wall,
			sides,
		);
		const many = Math.round(
			((r + over) * Math.PI * 2) / (detail > 1 ? 1.05 : 1.6),
		);
		for (let k = 0; k < (over ? many : 0); k++) {
			const a = (k / many) * Math.PI * 2;
			corbels(
				out,
				within(f, [Math.sin(a) * (r - 0.04), 0, Math.cos(a) * (r - 0.04)], a),
				[-0.25, 0.25],
				high - 0.05,
				{ by: over, high: 1.1, wide: 0.42 },
				plain,
			);
		}
		const ring = ringOf(sides * 2, r + over + 0.06);
		lid(out, f, ring, high - 0.22, plain, false, 0.6);
		walls(out, f, ring, high - 0.22, ring, high, plain);
		lid(out, f, ring, high, plain);
		crowned(
			out,
			f,
			r + over,
			high - 0.05,
			{ thick: 0.5, sides: Math.max(6, Math.round((r + over) * 1.55)), caps },
			wall,
		);
		for (let k = 0; k < storeys; k++)
			for (let s = 0; s < (detail ? 4 : 0); s++) {
				const a = ((s + (k % 2) / 2) / 4) * Math.PI * 2;
				slit(site, within(f, [Math.sin(a) * r, 0, Math.cos(a) * r], a), low(k));
			}
		if (!pointed) return high + 1.65;
		turned(
			out,
			f,
			[0, high, 0],
			[
				[inner, 0],
				[inner, eaves - high],
			],
			wall,
			sides,
		);
		turned(
			out,
			f,
			[0, eaves - 0.12, 0],
			[
				[inner, 0],
				[inner * 1.16, 0.02],
			],
			plain,
			sides,
		);
		turned(
			out,
			f,
			[0, eaves - 0.1, 0],
			[
				[inner * 1.16, 0],
				[inner * 1.1, tall * 0.07],
				[inner * 0.5, tall * 0.58],
				[0.02, tall],
			],
			roof,
			sides,
		);
	} else {
		const ring = (by: number) => rectOf([0, 0], wide + by * 2, wide + by * 2);
		if (deep)
			walls(
				out,
				f,
				ring(r * lean + deep * 0.05),
				-deep,
				ring(r * lean),
				0,
				wall,
			);
		walls(out, f, ring(r * lean), 0, ring(0), foot, wall);
		walls(out, f, ring(0), foot, ring(0), high, wall);
		for (const { own } of sidesOf(f, [0, 0], wide, wide)) {
			if (over)
				corbels(
					out,
					own,
					[-r, r],
					high - 0.05,
					{ by: over, high: 1.1, apart: detail > 1 ? 1.05 : 1.6, wide: 0.42 },
					plain,
				);
			for (let k = 0; k < (detail ? storeys : 0); k++) slit(site, own, low(k));
		}
		lid(out, f, ring(over), high - 0.05, plain, false, 0.6);
		lid(out, f, ring(over), high, plain);
		for (const { own, wide: w } of sidesOf(
			f,
			[0, 0],
			wide + over * 2,
			wide + over * 2,
		))
			battlements(
				out,
				own,
				[-w / 2, w / 2],
				high - 0.05,
				{ thick: 0.5, caps },
				wall,
			);
		if (!pointed) return high + 1.65;
		const box = rectOf([0, 0], inner * 2, inner * 2);
		walls(out, f, box, high, box, eaves, wall);
		const wider = rectOf([0, 0], inner * 2.3, inner * 2.3);
		lid(out, f, wider, eaves - 0.1, plain, false);
		spire(out, f, wider, eaves - 0.1, [0, eaves + tall, 0], roof);
	}
	turned(
		out,
		f,
		[0, eaves + tall - 0.5, 0],
		[
			[0.1, 0],
			[0.14, 0.4],
			[0.05, 0.6],
			[0.04, 1.5],
			[0.005, 1.6],
		],
		{ stuff: "iron", tint: [0.26, 0.25, 0.24] },
		6,
	);
	return eaves + tall + 1.1;
}
/** A wall between two towers: its outer face at z = 0, looking along +z. */
export function curtain(
	site: Site,
	f: Frame,
	[x0, x1]: P,
	high: number,
	thick: number,
	/** Metres that it goes on below its foot, at either end; points on its stones; and how far its foot leans out. */
	{
		deep,
		caps,
		lean = 0.55,
	}: { deep?: readonly [number, number]; caps?: boolean; lean?: number } = {},
) {
	const { work, wall, plain } = site;
	const { out, detail } = work;
	if (x1 - x0 < 0.5) return;
	const foot = Math.min(2, high * 0.24);
	quad(
		out,
		f,
		[
			[x0, 0, lean],
			[x1, 0, lean],
			[x1, foot, 0],
			[x0, foot, 0],
		],
		wall,
		{ from: [x0, 0] },
	);
	if (deep) {
		const [a, b] = deep;
		quad(
			out,
			f,
			[
				[x0, -a, lean + a * 0.06],
				[x1, -b, lean + b * 0.06],
				[x1, 0, lean],
				[x0, 0, lean],
			],
			wall,
			{ from: [x0, 0] },
		);
		board(out, f, [x0, -1.5, -thick], [x1, 0, 0], wall, {
			but: "tdflr",
			laid: true,
		});
	}
	board(out, f, [x0, 0, -thick], [x1, high, 0], wall, {
		but: "dlr",
		laid: true,
	});
	board(out, f, [x0, high - 0.45, 0], [x1, high - 0.2, 0.12], plain, {
		but: "blr",
	});
	battlements(out, f, [x0, x1], high - 0.01, { thick: 0.55, caps }, wall);
	const many = Math.floor((x1 - x0) / 6);
	for (let k = 0; k < (detail ? many : 0); k++)
		slit(
			site,
			within(f, [x0 + ((x1 - x0) * (k + 0.5)) / many, 0, 0]),
			high * 0.42,
		);
}
/** The gate: an arch through a block between two towers, with iron teeth hung in it. */
export function gate(
	site: Site,
	f: Frame,
	high: number,
	wide: number,
	thick: number,
	/** How wide its way through is; what its two towers are to be like, and how high: 0, and it has none. */
	{
		pass = Math.min(4, high * 0.42),
		tall,
		...own
	}: TowerWish & { pass?: number; tall?: number } = {},
) {
	const { work, wall, plain } = site;
	const { out, detail } = work;
	const deep = thick + 2.4;
	const w = wide * 0.86;
	const block = pass / 2 + 0.7;
	const top = high + 2.2;
	const arch: Opening = {
		x: 0,
		y: 0,
		wide: pass,
		high: pass * 1.35,
		head: "round",
		deep,
		fill: "none",
		round: { ...plain, wide: 0.45, out: 0.1 },
	};
	const face = [
		[-block, 0],
		[block, 0],
		[block, top],
		[-block, top],
	] as const;
	pierced(work, within(f, [0, 0, 1.2]), face, [arch], wall);
	pierced(
		work,
		within(f, [0, 0, 1.2 - deep], Math.PI),
		face,
		[{ ...arch, deep: 0.01 }],
		wall,
	);
	lid(out, f, rectOf([0, 1.2 - deep / 2], block * 2, deep), top, plain);
	for (const side of [1, -1])
		board(
			out,
			f,
			[side * block - (side > 0 ? 0.01 : 0), 0, 1.2 - deep],
			[side * block + (side > 0 ? 0 : 0.01), top, 1.2],
			wall,
			{ but: "fbtd", laid: true },
		);
	corbels(
		out,
		within(f, [0, 0, 1.2]),
		[-block, block],
		top,
		{ by: OUT, high: 1.1, apart: 1 },
		plain,
	);
	board(
		out,
		f,
		[-block, top - 0.05, 1.2 - 0.3],
		[block, top, 1.2 + OUT],
		plain,
	);
	battlements(
		out,
		within(f, [0, 0, 1.2 + OUT]),
		[-block, block],
		top - 0.02,
		{ thick: 0.5, caps: own.caps },
		wall,
	);
	const iron: Of = { stuff: "timber", tint: [0.27, 0.23, 0.19], seed: 3 };
	const z = 0.2;
	const down = pass * 0.62;
	const bars = detail ? 8 : 4;
	for (let k = 0; k < bars; k++) {
		const x = -pass / 2 + (pass * (k + 0.5)) / bars;
		board(
			out,
			f,
			[x - 0.06, down, z - 0.06],
			[x + 0.06, pass * 1.35, z + 0.06],
			iron,
		);
		spire(
			out,
			f,
			ringOf(4, 0.09, [x, z]).toReversed(),
			down,
			[x, down - 0.3, z],
			{ stuff: "iron", tint: [0.2, 0.195, 0.19] },
		);
	}
	for (let y = down + 0.35; y < pass * 1.25; y += 0.55)
		board(
			out,
			f,
			[-pass / 2, y - 0.06, z - 0.04],
			[pass / 2, y + 0.06, z + 0.04],
			iron,
		);
	if (own.deep)
		board(out, f, [-block, -own.deep, 1.2 - deep], [block, 0, 1.2], wall, {
			but: "t",
			laid: true,
		});
	if (tall === 0) return;
	for (const side of [1, -1])
		tower(
			site,
			within(f, [side * (block + w / 2 - 0.4), 0, 0.2]),
			w,
			tall ?? Math.max(top + 1.5, high * 1.35),
			own,
		);
}
/** A square keep: a tower at each of its corners, windows in pairs, and steps up to a door over the ground. */
export function keep(
	site: Site,
	f: Frame,
	high: number,
	{
		wide = high * 0.62,
		deep = 0,
		caps,
	}: { wide?: number; deep?: number; caps?: boolean } = {},
) {
	const { work, wall, plain, roof } = site;
	const { out, detail } = work;
	const body = high - 4.2;
	const turret = wide * 0.24;
	const storeys = Math.max(2, manyIn(body, 5.5));
	const each = body / storeys;
	for (const [s, { own }] of sidesOf(f, [0, 0], wide, wide).entries()) {
		const openings: Opening[] = [];
		for (let k = 1; k < storeys; k++)
			for (const x of [-0.17, 0.17]) {
				if (k === 1 && !s) continue;
				openings.push({
					x: x * wide,
					y: each * (k + 0.22),
					wide: Math.min(1.5, wide * 0.1),
					high: each * 0.5,
					head: "round",
					deep: 0.7,
					fill: "glass",
					lights: 2,
					round: { ...plain, wide: 0.24, out: 0.07 },
				});
			}
		if (!s)
			openings.push({
				x: 0,
				y: each,
				wide: 1.7,
				high: Math.min(3, each * 0.62),
				head: "round",
				deep: 0.7,
				fill: "door",
				round: { ...plain, wide: 0.32, out: 0.1 },
			});
		pierced(work, own, oblongOf(-wide / 2, wide / 2, 0, body), openings, wall);
		quad(
			out,
			own,
			[
				[-wide / 2, 0, 0.8],
				[wide / 2, 0, 0.8],
				[wide / 2, 2.4, 0],
				[-wide / 2, 2.4, 0],
			],
			wall,
		);
		if (deep)
			board(out, own, [-wide / 2, -deep, 0], [wide / 2, 0, 0.8], wall, {
				but: "bd",
				laid: true,
			});
		// A flat strip up the middle of each side but the one with the door.
		if (s)
			board(out, own, [-0.75, 0, 0], [0.75, body - 1.4, 0.4], wall, {
				but: "bd",
				laid: true,
			});
		for (let k = 1; k < storeys; k++)
			board(
				out,
				own,
				[-wide / 2, each * k - 0.2, 0],
				[wide / 2, each * k, 0.12],
				plain,
				{ but: "b" },
			);
		corbels(
			out,
			own,
			[-wide / 2 + turret * 0.6, wide / 2 - turret * 0.6],
			body,
			{ by: OUT, high: 1.1, apart: detail > 1 ? 1.05 : 1.7 },
			plain,
		);
	}
	const rim = wide + OUT * 2;
	lid(out, f, rectOf([0, 0], rim, rim), body - 0.05, plain, false, 0.6);
	lid(out, f, rectOf([0, 0], rim, rim), body, plain);
	for (const { own } of sidesOf(f, [0, 0], rim, rim))
		battlements(
			out,
			own,
			[-rim / 2, rim / 2],
			body - 0.04,
			{ thick: 0.5, caps },
			wall,
		);
	const top = high - 1.65;
	for (const [x, z] of rectOf([0, 0], wide, wide)) {
		const own = within(f, [x, 0, z]);
		board(
			out,
			own,
			[-turret / 2, -deep, -turret / 2],
			[turret / 2, top, turret / 2],
			wall,
			{ but: "d", laid: true },
		);
		for (const { own: side } of sidesOf(own, [0, 0], turret, turret)) {
			board(
				out,
				side,
				[-turret / 2 - 0.12, top - 0.5, 0],
				[turret / 2 + 0.12, top, 0.12],
				plain,
				{ but: "b" },
			);
			battlements(
				out,
				side,
				[-turret / 2, turret / 2],
				top - 0.01,
				{ thick: 0.35, merlon: 0.8, gap: 0.55, caps },
				wall,
			);
			if (detail) slit(site, side, top - 3.6);
		}
		if (site.pointed)
			spire(
				out,
				own,
				rectOf([0, 0], turret * 0.86, turret * 0.86),
				top,
				[0, top + turret * 1.4, 0],
				roof,
			);
	}
	// The steps go up along the front, on a wall of their own.
	const many = Math.round(each / 0.2);
	const run = Math.min(0.32, (wide * 0.5 - 1.2) / many);
	const front = within(f, [0, 0, wide / 2]);
	board(out, front, [-1.3, 0, 0], [1.3, each, 2.3], wall, {
		but: "bd",
		laid: true,
	});
	for (let i = 0; i < many - 1; i++)
		board(
			out,
			front,
			[1.3 + i * run, 0, 0.3],
			[1.3 + (i + 1) * run, each * (1 - (i + 1) / many), 2.3],
			wall,
			{ but: "bdl", laid: true },
		);
	// A flag.
	const mast: Of = { stuff: "timber", tint: [0.42, 0.36, 0.3] };
	const at = [-wide / 2, wide / 2] as const;
	turned(
		out,
		f,
		[at[0], top, at[1]],
		[
			[0.09, 0],
			[0.05, 6.4],
			[0.005, 6.5],
		],
		mast,
		6,
	);
	for (const turn of [0, Math.PI]) {
		const own = within(f, [at[0], top + 6.2, at[1]], turn);
		const cloth: Of = { stuff: "cloth", tint: [0.52, 0.3, 0.26], seed: 2 };
		quad(
			out,
			own,
			turn
				? [
						[-2.6, -1.25, 0],
						[0, -1.5, 0],
						[0, 0, 0],
						[-2.6, -0.3, 0],
					]
				: [
						[0, -1.5, 0],
						[2.6, -1.25, 0],
						[2.6, -0.3, 0],
						[0, 0, 0],
					],
			cloth,
		);
	}
}
