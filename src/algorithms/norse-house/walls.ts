/** Walls of cut turf, or of woven sticks daubed with clay. */
import type { Plant } from "../terrain";
import { noise2 } from "../value-noise";
import { cross, mix, smooth, sub, unit, type V } from "../vector";
import {
	beam,
	block,
	corner,
	frameAt,
	SOD,
	tube,
	type Of,
	type Works,
} from "../works";
import type { Edge, Plan } from "./plan";

/** A sheet of places, `across` of them to a row, with the normals its own shape gives. `skip` leaves out a square of it. */
export function sheet(
	out: Works,
	places: readonly V[],
	across: number,
	of: Of,
	grain: (i: number, j: number) => readonly [number, number],
	{
		open,
		skip,
		flip,
	}: {
		open?: (i: number, j: number) => number;
		skip?: (i: number, j: number) => boolean;
		flip?: boolean;
	} = {},
) {
	const rows = places.length / across;
	const at = (i: number, j: number) =>
		places[
			Math.min(rows - 1, Math.max(0, j)) * across +
				Math.min(across - 1, Math.max(0, i))
		]!;
	const first = out.position.length / 3;
	for (let j = 0; j < rows; j++)
		for (let i = 0; i < across; i++) {
			// (Where the first row meets the last it is one round thing.)
			const closed = Math.hypot(...sub(at(0, j), at(across - 1, j))) < 1e-3;
			const u = sub(
				i === across - 1 && closed ? at(1, j) : at(i + 1, j),
				i === 0 && closed ? at(across - 2, j) : at(i - 1, j),
			);
			const v = sub(at(i, j + 1), at(i, j - 1));
			const n = flip ? cross(v, u) : cross(u, v);
			// (Where a whole row runs together, as at the end of a ridge, it looks up.)
			corner(
				out,
				at(i, j),
				Math.hypot(...n) < 1e-9 ? [0, 1, 0] : unit(n),
				of,
				grain(i, j),
				open?.(i, j) ?? 1,
			);
		}
	for (let j = 0; j < rows - 1; j++)
		for (let i = 0; i < across - 1; i++) {
			if (skip?.(i, j)) continue;
			const a = first + j * across + i;
			const [b, c, d] = [a + 1, a + across, a + across + 1];
			if (flip) out.index.push(a, c, b, b, c, d);
			else out.index.push(a, b, c, b, d, c);
		}
}
const closed = (edges: readonly Edge[]) => {
	const [first, last] = [edges[0]!, edges.at(-1)!];
	const gap = Math.hypot(first.p[0] - last.p[0], first.p[1] - last.p[1]);
	return [...edges, { ...first, round: last.round + gap }];
};
/** A value that hangs on how far one has gone round, brought back to where it began over the last metre: the two ends of a wall meet. */
export const ringed =
	(whole: number) => (round: number, of: (round: number) => number) => {
		const left = Math.max(0, whole - round);
		return left < 1.2
			? mix(of(round - whole), of(round), smooth(0, 1.2, left))
			: of(round);
	};
const inGate = ({ gate }: Plan, a: Edge, b: Edge) => {
	const x = (a.p[0] + b.p[0]) / 2;
	return Math.abs(x) < gate.half && a.out[1] > 0.5 && a.p[1] > -3;
};

/** The turf wall as one sees it from outside, and the grass that grows out of its joints. `upto`: how far it has been built, 0 to 1. */
export function turfWall(out: Works, plan: Plan, upto = 1): Plant[] {
	const { wall, seed, chance, gate } = plan;
	const edges = closed(plan.outline(wall.thick, 0.18));
	const all = Math.max(2, Math.round(wall.high / SOD));
	const courses = Math.max(1, Math.round(all * upto));
	// (No two courses are cut equally thick.)
	const tops = [0];
	for (let c = 0; c < all; c++) tops.push(tops[c]! + 0.7 + 0.6 * chance(c, 7));
	const levels = tops.map((y) => (y / tops[all]!) * wall.high);
	const lean = Math.tan((wall.lean * Math.PI) / 180);
	const profile = [0, 0.16, 0.5, 0.86];
	const heights = [
		...Array.from({ length: courses }, (_, c) =>
			profile.map((f) => ({ c, f, y: mix(levels[c]!, levels[c + 1]!, f) })),
		).flat(),
		{ c: courses - 1, f: 1, y: levels[courses]! },
	];
	const there = ringed(edges.at(-1)!.round);
	const places = heights.flatMap(({ c, f, y }) =>
		edges.map(({ p, out: way, round }): V => {
			// Each course stands a little out or back, has slumped here and there, and bulges as the wall settles.
			const uneven = there(
				round,
				(r) =>
					0.07 * (noise2(r / 0.7 + c * 7.7, c * 3.1, seed) - 0.5) +
					0.16 * (noise2(r / 2.7, y / 1.1, seed + 5) - 0.5) +
					0.05 * (noise2(r / 0.31, y / 0.19, seed + 6) - 0.5),
			);
			const cushion = 0.03 * (1 - Math.abs(2 * f - 1) ** 3);
			const foot = 0.2 * Math.max(0, 1 - y / 0.45) ** 2;
			const off = cushion + uneven + foot - lean * y;
			const free = Math.min(1, c / 2, (all - c) / 2);
			const sag =
				free *
				there(
					round,
					(r) =>
						0.1 * (noise2(r / 2.6, c * 0.25, seed + 3) - 0.5) +
						0.04 * (noise2(r / 0.8, c * 1.7, seed + 4) - 0.5),
				);
			// (Where the eaves are swept up, it goes on up to them.)
			const more =
				upto < 1 || p[1] < plan.middle
					? 0
					: plan.brow(p[0]) * (y / wall.high) ** 2;
			return [
				p[0] + way[0] * off,
				y + sag + more - (y ? 0 : 0.25),
				p[1] + way[1] * off,
			];
		}),
	);
	const across = edges.length;
	sheet(
		out,
		places,
		across,
		{ stuff: "sod", seed: seed % 200, shade: 1 },
		(i, j) => [edges[i]!.round, (heights[j]!.c + heights[j]!.f) * SOD],
		{
			// (Less light comes in where two courses meet, and under the eaves.)
			open: (_, j) =>
				(heights[j]!.f === 0 ? 0.62 : 1) *
				(1 -
					0.45 *
						(upto < 1 ? 0 : smooth(wall.high - 0.6, wall.high, heights[j]!.y))),
			skip: (i, j) =>
				heights[j]!.y < gate.high && inGate(plan, edges[i]!, edges[i + 1]!),
		},
	);
	if (upto < 1) {
		// The top of what is laid so far.
		const inner = closed(plan.outline(0.02, 0.18));
		const n = Math.min(inner.length, edges.length);
		const top = levels[courses]!;
		const pair = [0, 1].flatMap((k) =>
			Array.from({ length: n }, (_, i): V => {
				const e = (k ? inner : edges)[
					Math.round((i * ((k ? inner : edges).length - 1)) / (n - 1))
				]!;
				const off = k ? 0 : -lean * top;
				return [e.p[0] + e.out[0] * off, top, e.p[1] + e.out[1] * off];
			}),
		);
		sheet(out, pair, n, { stuff: "sward", seed: 3 }, (i, j) => [i * 0.18, j], {
			skip: (i) =>
				Math.abs((pair[i]![0] + pair[i + 1]![0]) / 2) < gate.half &&
				pair[i]![2] > -wall.thick - 0.4,
		});
	}
	footStones(out, plan, closed(plan.outline(wall.thick, 0.13)));

	const plants: Plant[] = [];
	const wanted = Math.round(edges.at(-1)!.round * courses * 4.5);
	for (let k = 0; k < wanted; k++) {
		const i = Math.floor(chance(k, 151) * (across - 1));
		const row = Math.floor(chance(k, 152) * courses) * profile.length;
		if (heights[row]!.y < gate.high && inGate(plan, edges[i]!, edges[i + 1]!))
			continue;
		const [p, way] = [places[row * across + i]!, edges[i]!.out];
		// (Here the wall has greened over, and there it is still bare.)
		const green = noise2(edges[i]!.round / 1.4, p[1] / 0.7, seed + 8);
		if (green < 0.42 * chance(k, 153) + 0.2) continue;
		plants.push({
			at: [
				p[0] + way[0] * 0.035,
				Math.max(0, p[1] - 0.02),
				p[2] + way[1] * 0.035,
			],
			sort: chance(k, 154) < 0.25 ? "sedge" : "grass",
			tall: 0.05 + 0.1 * chance(k, 155) + 0.08 * green,
			turn: chance(k, 156) * 6.283,
			dry: Math.min(1, 0.2 + 0.6 * chance(k, 157)),
			broad: 1.5,
		});
	}
	return plants;
}

/** Large stones along the foot, where rain drips from the eaves. */
function footStones(out: Works, plan: Plan, edges: readonly Edge[]) {
	const { chance, gate } = plan;
	let next = 0;
	for (const [i, { p, out: way, round }] of edges.entries()) {
		if (round < next) continue;
		const size = 0.22 + 0.42 * chance(i, 21) ** 2;
		next = round + size * (0.95 + 1.5 * chance(i, 22) ** 2);
		if (Math.abs(p[0]) < gate.half + 0.25 && way[1] > 0.5) continue;
		if (chance(i, 23) < 0.3) continue;
		const at: V = [p[0] + way[0] * 0.13, size * 0.06, p[1] + way[1] * 0.13];
		stone(out, at, size, i, plan);
	}
}
/** A stone as it is picked up, not hewn: a lump that is flat below. */
export function stone(
	out: Works,
	at: V,
	size: number,
	k: number,
	{ chance }: Pick<Plan, "chance">,
) {
	const turn = chance(k, 25) * 3.14;
	const [c, s] = [Math.cos(turn), Math.sin(turn)];
	const half = size * 0.5;
	tube(
		out,
		[-1, -0.72, -0.1, 0.62, 1].map((t, i) => [
			[
				at[0] + c * half * t,
				at[1] + 0.02 * size * (chance(k, 30 + i) - 0.5),
				at[2] + s * half * t,
			],
			size *
				[0.12, 0.3, 0.38, 0.29, 0.1][i]! *
				(0.85 + 0.3 * chance(k, 40 + i)),
		]),
		{
			stuff: "stone",
			seed: k % 251,
			shade: 0.72 + 0.3 * chance(k, 26),
			sides: 7,
			lump: 0.22,
		},
	);
}

/** Clay on woven sticks between upright posts, smoothed by hand, and stout posts that lean against it. `upto`: how high the clay is, 0 to 1; the posts stand before it. */
export function daubWall(out: Works, plan: Plan, upto = 1) {
	const { wall, seed, gate, chance } = plan;
	const edges = closed(plan.outline(wall.thick, 0.2));
	const rows = [-0.2, 0.06, 0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2.1].filter(
		(y) => y < wall.high * upto,
	);
	rows.push(upto < 1 ? wall.high * upto : wall.high + 0.12);
	const there = ringed(edges.at(-1)!.round);
	const places = rows.flatMap((y, j) =>
		edges.map(({ p, out: way, round }): V => {
			const off =
				there(round, (r) => 0.05 * (noise2(r / 0.8, y / 0.7 + 9, seed) - 0.5)) +
				(j < 2 ? 0.03 : 0);
			// (Where the eaves are swept up, it goes on up to them.)
			const top = upto === 1 && j === rows.length - 1 && p[1] > plan.middle;
			return [
				p[0] + way[0] * off,
				y + (top ? plan.raised(p[0]) : 0),
				p[1] + way[1] * off,
			];
		}),
	);
	sheet(
		out,
		places,
		edges.length,
		{ stuff: "loam", seed: seed % 200, shade: 0.96 },
		(i, j) => [edges[i]!.round, rows[j]!],
		{
			skip: (i, j) =>
				rows[j]! < gate.high && inGate(plan, edges[i]!, edges[i + 1]!),
		},
	);
	// The posts stand proud of the clay, with a plate along their tops, and stout ones lean against them.
	let next = 0.3;
	for (const [i, { p, out: way, round }] of edges.entries()) {
		if (round < next) continue;
		next = round + 1.15;
		if (Math.abs(p[0]) < gate.half + 0.2 && way[1] > 0.5) continue;
		const at = (off: number, y: number): V => [
			p[0] + way[0] * off,
			y,
			p[1] + way[1] * off,
		];
		tube(
			out,
			[
				[at(0, -0.3), 0.085],
				[at(0, wall.high + 0.05), 0.075],
			],
			{
				stuff: "bark",
				seed: (i * 31) % 251,
				shade: 0.8,
				sides: 7,
				lump: 0.1,
			},
		);
		if (Math.abs(way[1]) > 0.8 && chance(i, 51) < 0.8)
			tube(
				out,
				[
					[at(0.95, -0.3), 0.09],
					[at(0.09, wall.high - 0.12), 0.075],
				],
				{
					stuff: "bark",
					seed: (i * 47) % 251,
					shade: 0.74,
					sides: 7,
					lump: 0.1,
				},
			);
	}
}

/** The doorway: posts, lintel, sill, a passage through the wall into the dark, a small gable of boards over it, and stones before it. */
export function doorway(
	out: Works,
	plan: Plan,
	{ open = false, porch = true } = {},
) {
	const { door, passage, chance, seed } = plan;
	const half = door.wide / 2;
	const wood = (k: number, shade = 0.8): Of => ({
		stuff: "plank",
		seed: (seed + k * 23) % 251,
		shade,
	});
	const front = porch ? 0.16 : 0.04;
	for (const s of [-1, 1]) {
		beam(
			out,
			[s * (half + 0.085), -0.15, front],
			[s * (half + 0.085), door.high + 0.03, front],
			[0.19, 0.17],
			{
				...wood(1 + s, 0.72),
				up: [0, 0, 1],
				rough: 0.012,
			},
		);
		// The passage's sides: boards set upright.
		const deep = passage + 0.1;
		const many = Math.max(1, Math.round(deep / 0.24));
		for (let k = 0; k < many; k++) {
			const z = front - 0.08 - ((k + 0.5) / many) * deep;
			const shade = open ? 0.7 : mix(0.62, 0.16, (k + 0.5) / many);
			beam(
				out,
				[s * (half + 0.03), -0.05, z],
				[s * (half + 0.03), door.high + 0.05, z],
				[deep / many - 0.012, 0.05],
				{
					...wood(10 + k * 2 + s, shade),
					up: [0, 0, 1],
				},
			);
		}
	}
	beam(
		out,
		[-half - 0.3, door.high + 0.11, front + 0.01],
		[half + 0.3, door.high + 0.11, front + 0.01],
		[0.2, 0.2],
		{
			...wood(5, 0.7),
			rough: 0.014,
		},
	);
	beam(
		out,
		[-half, 0.02, front - 0.06],
		[half, 0.02, front - 0.06],
		[0.1, 0.2],
		{ ...wood(6, 0.66), rough: 0.008 },
	);
	const inner = -passage;
	if (open) {
		// Within, a post stands on either side too, broad enough to hide where the turf was cut, and a board lies over them.
		for (const s of [-1, 1])
			beam(
				out,
				[s * (half + 0.15), -0.1, inner + 0.03],
				[s * (half + 0.15), door.high + 0.05, inner + 0.03],
				[0.16, 0.3],
				{ ...wood(20 + s, 0.72), up: [0, 0, 1], rough: 0.012 },
			);
		beam(
			out,
			[-half - 0.36, door.high + 0.17, inner + 0.03],
			[half + 0.36, door.high + 0.17, inner + 0.03],
			[0.32, 0.18],
			{ ...wood(24, 0.68), rough: 0.014 },
		);
	} else {
		// (Nothing is seen beyond: a room without windows is black to whoever stands in the light.)
		beam(
			out,
			[0, -0.05, inner],
			[0, door.high + 0.3, inner],
			[door.wide + 0.3, 0.04],
			{ ...wood(7, 0.05), up: [1, 0, 0] },
		);
		beam(out, [0, 0.02, front], [0, 0.02, inner], [0.04, door.wide], {
			stuff: "loam",
			shade: 0.28,
		});
	}
	beam(
		out,
		[0, door.high + 0.07, front - 0.1],
		[0, door.high + 0.07, inner],
		[0.05, door.wide + 0.1],
		wood(8, open ? 0.6 : 0.2),
	);
	if (porch) {
		// Boards of the small gable, cut to its slope, and the dark one sees between them.
		const w = half + 0.42;
		const many = Math.round((2 * w) / 0.2);
		const board = (x0: number, x1: number, foot: number, z: number, of: Of) => {
			const top = (x: number) =>
				PORCH.high(plan) - Math.abs(x) * PORCH.slope - 0.05;
			sheet(
				out,
				[
					[x0, foot, z],
					[x1, foot, z],
					[x0, Math.max(foot, top(x0)), z],
					[x1, Math.max(foot, top(x1)), z],
				],
				2,
				of,
				(i, j) => [j ? top(i ? x1 : x0) : foot, i ? x1 : x0],
			);
		};
		for (const s of [-1, 1])
			board(
				s < 0 ? -w : 0,
				s < 0 ? 0 : w,
				door.high + 0.15,
				front - 0.06,
				wood(29, 0.2),
			);
		for (let k = 0; k < many; k++) {
			const [x0, x1] = [mix(-w, w, k / many), mix(-w, w, (k + 1) / many)];
			const foot =
				Math.abs(x0 + x1) / 2 > half + 0.19 ? door.high - 0.5 : door.high + 0.2;
			board(
				x0 + 0.004,
				x1 - 0.004,
				foot,
				front - 0.02 + 0.012 * chance(k, 62),
				wood(30 + k, 0.7 + 0.2 * chance(k, 61)),
			);
		}
	} else {
		// A board from the lintel up to the eaves.
		const top = plan.roofAt(0, -0.06) - 0.08;
		const foot = door.high + 0.12;
		if (top - foot > 0.04)
			beam(
				out,
				[-plan.gate.half, (foot + top) / 2, -0.06],
				[plan.gate.half, (foot + top) / 2, -0.06],
				[top - foot, 0.05],
				wood(28, 0.62),
			);
	}
	// Flat stones to step on in the mud.
	for (let k = 0; k < 7; k++) {
		const [x, z] = [
			0.95 * (chance(k, 71) - 0.5),
			0.5 + 0.34 * k * (0.8 + 0.3 * chance(k, 72)),
		];
		const size = 0.42 + 0.26 * chance(k, 73);
		block(
			out,
			frameAt([x, 0.005, z], chance(k, 74) * 3),
			[0, 0, 0],
			[size, 0.09, size * 0.72],
			{
				stuff: "stone",
				seed: 80 + k,
				shade: 0.75 + 0.2 * chance(k, 75),
			},
		);
	}
}
/** The small roof over the door. */
export const PORCH = {
	slope: 0.78,
	high: ({ door }: Pick<Plan, "door">) =>
		door.high + 0.34 + (door.wide / 2 + 0.5) * 0.78,
} as const;
