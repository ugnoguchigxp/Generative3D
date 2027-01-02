/** The roof: turf or thatch over its timbers, the small gable over the door, and the holes the smoke goes out by. */
import type { Plant } from "../terrain";
import { noise2 } from "../value-noise";
import { add, mix, scale, sub, unit, type V } from "../vector";
import { beam, type Of, tube, type Works } from "../works";
import { crown, EAVES, type Edge, type Plan, swept, THICK } from "./plan";
import { PORCH, ringed, sheet } from "./walls";

export function roof(out: Works, plan: Plan): Plant[] {
	const { wall, ridge, middle, seed, gate, cover, chance, hip } = plan;
	const list = plan.outline(wall.thick + EAVES, 0.18);
	const edges: Edge[] = [
		...list,
		{ ...list[0]!, round: list.at(-1)!.round + 0.18 },
	];
	const turf = cover === "turf";
	const rise = ridge.high - wall.high;
	const gabled = hip < 0.05;
	// The lip of the eaves first, from the wall's top outward and round; then up to the ridge.
	const lip: [back: number, down: number][] = [
		[0.42, 0.06],
		[0.05, THICK + 0.03],
		[-0.03, THICK * 0.55],
		[0.015, 0.03],
	];
	const steps = 15;
	const rows = [
		...lip.map(([back, down]) => ({ t: 0, back, down })),
		...Array.from({ length: steps }, (_, k) => ({
			t: ((k + 1) / steps) ** 0.92,
			back: 0,
			down: 0,
		})),
	];
	const pitch = rise / (plan.half(0) + wall.thick + EAVES);
	const there = ringed(edges.at(-1)!.round);
	const places = rows.flatMap(({ t, back, down }) =>
		edges.map(({ p, out: way, round }): V => {
			const qx = Math.min(ridge.to, Math.max(ridge.from, p[0]));
			const x = mix(p[0], qx, t) - way[0] * back;
			const z = mix(p[1], middle, t) - way[1] * back;
			// It has settled between its timbers, and the turf lies as it was thrown.
			const lumps = turf
				? 0.075 * (noise2(x / 0.8, z / 0.8, seed + 21) - 0.5) +
					0.12 * (noise2(x / 2.6, z / 2.6, seed + 22) - 0.5)
				: 0.03 * (noise2(x / 0.5, z / 1.2, seed + 21) - 0.5);
			const sag =
				-0.1 *
				Math.sin((Math.PI * (x - plan.left)) / (plan.right - plan.left)) *
				t;
			const droop =
				down && back < 0.2
					? there(round, (r) => 0.05 * (noise2(r / 0.55, 5, seed + 23) - 0.5))
					: 0;
			// (Where they are swept up one looks in under the eaves: there they reach down behind the wall's top.)
			const tucked =
				back > 0.2 && p[1] > middle
					? 0.14 * Math.min(1, plan.brow(p[0]) / 0.2)
					: 0;
			return [
				x,
				wall.high +
					rise * crown(t) -
					down +
					pitch * Math.max(0, back) * 0.4 +
					(t > 0 ? lumps : 0.6 * lumps) +
					sag * t +
					(p[1] > middle ? plan.brow(p[0]) * swept(t) : 0) -
					tucked +
					droop,
				z,
			];
		}),
	);
	const across = edges.length;
	const at = (i: number, j: number) => places[j * across + i]!;
	const top = PORCH.high(plan);
	/** What the small gable over the door stands in the place of. */
	const hidden = (x: number, y: number, z: number) =>
		plan.porch &&
		z > middle &&
		Math.abs(x) < gate.half &&
		y < top - Math.abs(x) * PORCH.slope - 0.12 &&
		y < gate.high + 0.3;
	const cutAt = (i: number, j: number) => {
		const c = scale(add(at(i, j), at(i + 1, j + 1)), 0.5);
		const end = gabled && Math.abs(edges[i]!.out[0] + edges[i + 1]!.out[0]) > 1;
		return end || hidden(...c);
	};
	const of: Of = { stuff: turf ? "sward" : "thatch", seed: seed % 200 };
	const slope = Math.hypot(rise, plan.half(0) + wall.thick);
	sheet(
		out,
		places,
		across,
		of,
		(i, j) => [edges[i]!.round, rows[j]!.t * slope - rows[j]!.down],
		{
			skip: cutAt,
			open: (_, j) => (j === 0 ? 0.1 : j === 1 ? 0.45 : 1),
		},
	);
	if (gabled) gables(out, plan);
	const plants: Plant[] = [];
	if (turf) {
		const wanted = Math.round(edges.at(-1)!.round * slope * 0.5 * 58);
		for (let k = 0; k < wanted; k++) {
			const i = Math.min(across - 2, Math.floor(chance(k, 81) * (across - 1)));
			// (There is less roof the higher one goes, at the ends.)
			const v = lip.length - 1 + chance(k, 82) * (steps - 0.4);
			const j = Math.floor(v);
			if (j + 1 >= rows.length || cutAt(i, j)) continue;
			const f = chance(k, 83);
			const a = add(scale(at(i, j), 1 - f), at(i + 1, j), f);
			const b = add(scale(at(i, j + 1), 1 - f), at(i + 1, j + 1), f);
			const edge = j < lip.length + 1;
			const clump = noise2(a[0] / 0.9, a[2] / 0.9, seed + 31);
			plants.push({
				at: add(scale(a, 1 - (v - j)), b, v - j),
				sort: chance(k, 84) < 0.3 ? "sedge" : "grass",
				tall:
					0.07 +
					0.09 * chance(k, 85) +
					0.15 * Math.max(0, clump - 0.45) +
					(edge ? 0.03 : 0),
				turn: chance(k, 86) * 6.283,
				dry: Math.min(
					1,
					0.15 + 0.5 * chance(k, 87) + 0.5 * Math.max(0, clump - 0.5),
				),
				broad: 1.35,
				far: true,
			});
		}
	}
	plants.push(...smallRoof(out, plan, of));
	for (const share of plan.vents)
		vent(out, plan, mix(ridge.from + 0.5, ridge.to - 0.5, share));
	return plants;
}

/** The end walls of a house whose roof goes straight through to them. */
function gables(out: Works, plan: Plan) {
	const { ridge, wall, middle, left, right, seed } = plan;
	const rise = ridge.high - wall.high;
	for (const [x, s] of [
		[left - wall.thick, -1],
		[right + wall.thick, 1],
	] as const) {
		const half = plan.half(right) + wall.thick;
		const n = 12;
		const places = [0, 1].flatMap((k) =>
			Array.from({ length: n + 1 }, (_, i): V => {
				const a = (i / n) * 2 - 1;
				return [
					x,
					wall.high -
						0.05 +
						k * Math.max(0.01, rise * (1 - Math.abs(a)) - 0.06),
					middle + a * half,
				];
			}),
		);
		sheet(
			out,
			places,
			n + 1,
			{ stuff: "loam", seed: seed % 190, shade: 0.94 },
			(i, j) => [(i / n) * 2 * half, wall.high + j],
			{ flip: s > 0 },
		);
		for (const side of [-1, 1])
			beam(
				out,
				[
					x + s * (EAVES + 0.02),
					wall.high - 0.12,
					middle + side * (half + EAVES),
				],
				[x + s * (EAVES + 0.02), ridge.high - 0.02, middle],
				[0.2, 0.05],
				{ stuff: "plank", seed: 11 + side, shade: 0.7 },
			);
	}
}

/** The gable roof over the doorway, running back into the great one. */
function smallRoof(out: Works, plan: Plan, of: Of): Plant[] {
	const { door, wall, ridge, half, chance, seed } = plan;
	if (!plan.porch) return [];
	const high = PORCH.high(plan);
	const w = door.wide / 2 + 0.5;
	const pitch = (ridge.high - wall.high) / (half(0) + wall.thick + EAVES);
	const front = 0.46;
	const back = -((high - wall.high) / pitch) + EAVES - 0.25;
	const n = 9;
	const m = 7;
	const plants: Plant[] = [];
	// Boards shut its sides, from the posts back to where the great roof is as high.
	let deep = -0.06;
	while (
		plan.roofAt(0, -deep) < door.high + 0.45 &&
		deep < wall.thick + door.high
	)
		deep += 0.05;
	if (deep > 0.1)
		for (const s of [-1, 1])
			beam(
				out,
				[s * (plan.gate.half - 0.03), wall.high - 0.35, (0.06 - deep) / 2],
				[s * (plan.gate.half - 0.03), door.high + 0.42, (0.06 - deep) / 2],
				[deep + 0.06, 0.05],
				{ stuff: "plank", seed: 21 + s, shade: 0.55, up: [0, 0, 1] },
			);
	for (const s of [-1, 1]) {
		const rows = [
			{ t: 0, down: 0.16, back: 0.26 },
			{ t: 0, down: 0.17, back: 0 },
			{ t: 0, down: 0.08, back: -0.02 },
			...Array.from({ length: m }, (_, k) => ({
				t: k / (m - 1),
				down: 0,
				back: 0,
			})),
		];
		const places = rows.flatMap(({ t, down, back: b }) =>
			Array.from({ length: n + 1 }, (_, i): V => {
				const z = mix(front, back, i / n);
				const x = s * (w * (1 - t) - b);
				const lumps = 0.05 * (noise2(x / 0.5 + 3, z / 0.5, seed + 41) - 0.5);
				return [
					x,
					high - w * PORCH.slope * (1 - crown(t)) - down + (down ? 0 : lumps),
					z,
				];
			}),
		);
		sheet(
			out,
			places,
			n + 1,
			of,
			(i, j) => [
				(i / n) * (front - back),
				rows[j]!.t * w * 1.25 - rows[j]!.down,
			],
			{
				flip: s < 0,
				open: (_, j) => (j === 0 ? 0.2 : 1),
			},
		);
		// The boards it lies on, as one sees them from below.
		const below = (x: number, z: number): V => [
			s * x,
			high - x * PORCH.slope - 0.09,
			z,
		];
		sheet(
			out,
			[below(0, front), below(w, front), below(0, 0), below(w, 0)],
			2,
			{ stuff: "plank", seed: 15 + s, shade: 0.5 },
			(i, j) => [j * front, i * w * 1.25],
			{ flip: s < 0 },
		);
		// Its cut end, a hand thick, over a board.
		beam(
			out,
			[s * (w + 0.02), high - w * PORCH.slope - 0.2, front - 0.02],
			[0, high - 0.17, front - 0.02],
			[0.13, 0.05],
			{
				stuff: "plank",
				seed: 7 + s,
				shade: 0.66,
			},
		);
		beam(
			out,
			[s * (w + 0.01), high - w * PORCH.slope - 0.075, front - 0.05],
			[0, high - 0.045, front - 0.05],
			[0.14, 0.09],
			{
				stuff: of.stuff === "sward" ? "sod" : "thatch",
				seed: 9 + s,
				shade: 0.85,
			},
		);
		if (of.stuff === "sward")
			for (let k = 0; k < 95; k++) {
				const [t, u] = [chance(k + 500 * s, 91), chance(k + 500 * s, 92)];
				const [x, z] = [s * w * (1 - t), mix(front, back, u)];
				plants.push({
					at: [x, high - w * PORCH.slope * (1 - crown(t)) - 0.01, z],
					sort: "grass",
					tall: 0.07 + 0.1 * chance(k, 93),
					turn: chance(k, 94) * 6.283,
					dry: 0.15 + 0.5 * chance(k, 95),
					broad: 1.2,
				});
			}
	}
	return plants;
}

/** A frame of boards over a hole in the ridge. */
function vent(out: Works, plan: Plan, x: number) {
	const { ridge, middle } = plan;
	const y = ridge.high - 0.24;
	const of = (k: number): Of => ({ stuff: "plank", seed: 40 + k, shade: 0.72 });
	for (const s of [-1, 1]) {
		beam(
			out,
			[x - 0.36, y + 0.1, middle + s * 0.28],
			[x + 0.36, y + 0.1, middle + s * 0.28],
			[0.44, 0.045],
			of(s + 1),
		);
		beam(
			out,
			[x + s * 0.34, y + 0.1, middle - 0.27],
			[x + s * 0.34, y + 0.1, middle + 0.27],
			[0.44, 0.045],
			of(s + 4),
		);
	}
	beam(
		out,
		[x - 0.33, y + 0.22, middle],
		[x + 0.33, y + 0.22, middle],
		[0.02, 0.52],
		{ stuff: "plank", seed: 47, shade: 0.06 },
	);
	// The board that is pushed over it when it rains, half open.
	const lid = unit(sub([0, 0.5, 0.5], [0, 0, 0]));
	beam(
		out,
		[x - 0.42, y + 0.46, middle - 0.2],
		[x + 0.42, y + 0.46, middle - 0.2],
		[0.035, 0.46],
		{ ...of(9), up: [0, lid[1], lid[2] * 0.5] },
	);
}

/** The timbers: they bear the roof, and the walls bear nothing. */
export function frame(out: Works, plan: Plan) {
	const { left, right, middle, half, ridge, bay, chance, seed } = plan;
	const under = (x: number, z: number) => plan.roofAt(x, z) - THICK - 0.1;
	const xs: number[] = [];
	for (let x = bay / 2; x < right - 0.4; x += bay) xs.push(x);
	for (let x = -bay / 2; x > left + 0.4; x -= bay) xs.unshift(x);
	if (!xs.length) xs.push((left + right) / 2);
	const bark = (k: number, shade = 0.86) => ({
		stuff: "bleached" as const,
		seed: (seed + k * 19) % 251,
		shade: shade * 0.72,
		sides: 9,
		lump: 0.08,
	});
	const aside = (x: number) => half(x) * 0.42;
	for (const [i, x] of xs.entries()) {
		const a = aside(x);
		const top = under(x, middle + a) - 0.16;
		for (const s of [-1, 1])
			tube(
				out,
				[
					[[x, -0.35, middle + s * a], 0.14],
					[[x + 0.02 * (chance(i, 101) - 0.5), top, middle + s * a], 0.12],
				],
				bark(i * 3 + s),
			);
		tube(
			out,
			[
				[[x, top - 0.02, middle - half(x) - 0.3], 0.1],
				[[x, top, middle], 0.115],
				[[x, top - 0.02, middle + half(x) + 0.3], 0.1],
			],
			bark(i * 3 + 100),
		);
		tube(
			out,
			[
				[[x, top, middle], 0.09],
				[[x, under(x, middle) - 0.1, middle], 0.085],
			],
			bark(i * 3 + 101),
		);
	}
	const run = (
		z: (x: number) => number,
		r: number,
		k: number,
		from = left,
		to = right,
	) =>
		tube(
			out,
			Array.from({ length: 6 }, (_, i): [V, number] => {
				const x = mix(from, to, i / 5);
				return [[x, under(x, z(x)) - r, z(x)], r];
			}),
			bark(200 + k),
		);
	run(() => middle, 0.1, 1, ridge.from, ridge.to);
	// (Over a single pair of posts it lies in the middle.)
	const [first, last] =
		xs.length > 1
			? [xs[0]!, xs.at(-1)!]
			: [
					Math.max(left + 0.3, xs[0]! - bay / 2),
					Math.min(right - 0.3, xs[0]! + bay / 2),
				];
	for (const s of [-1, 1])
		run((x) => middle + s * aside(x), 0.095, 2 + s, first, last);
	const many = Math.round((right - left) / 0.72);
	for (let i = 0; i <= many; i++) {
		const x = mix(left + 0.1, right - 0.1, i / many);
		for (const s of [-1, 1]) {
			if (s > 0 && Math.abs(x) < plan.gate.half + 0.05) continue;
			const foot = half(x) + 0.5;
			tube(
				out,
				[
					[[x, under(x, middle + s * foot) + 0.03, middle + s * foot], 0.055],
					[[x, under(x, middle) + 0.03, middle], 0.045],
				],
				bark(300 + i * 2 + s, 0.92),
			);
		}
	}
}
