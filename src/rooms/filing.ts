/** Fitted shelves flanking the windows. Their footprint is also used for walking and for the camera. */
import { boundsOf, type P, type RoomPlan, wallAt } from "../algorithms/rooms";
import { beforeGates } from "../algorithms/rooms/gates";
import { createPieces } from "../algorithms/rooms/pieces";
import type { V } from "../algorithms/vector";
import type { RoomStuff } from "../parts/rooms/kinds";

const DEEP = 0.39;
const BASE = 0.68;
const STEP = 0.37;
const EDGE = 0.13;
type Case = {
	at: P;
	wide: number;
	deep: number;
	high: number;
	rows: number;
	kind: "ledgers" | "binders";
	side: number;
};

/** Only a straight back wall. Keep clear of the skirting, sills and the leaves of doors on adjoining walls. */
export function casesIn(plan: RoomPlan): Case[] {
	const { finish, walls, ceiling } = plan;
	const kind = finish.filing;
	if (!kind) return [];
	const { back } = boundsOf(plan.outline);
	const { size, over } = ceiling.beams ?? {};
	const high = plan.high - (size?.[1] ?? 0) - (over?.size[1] ?? 0);
	const rows = Math.min(4, Math.floor((high - BASE - 0.16) / STEP));
	const out: Case[] = [];
	const index = walls.findIndex(({ smooth, away }, i) => {
		const { from, along } = wallAt(plan, i);
		return (
			!smooth && !away && Math.abs(from[1] - back) < 1e-6 && along[0] > 0.999999
		);
	});
	if (index < 0 || rows < 1) return out;
	const wall = wallAt(plan, index);
	for (const side of [-1, 1]) {
		const next = (index + walls.length + side) % walls.length;
		const beside = wallAt(plan, next);
		if (
			walls[next]!.openings.some(
				({ is, at, wide }) =>
					is === "door" &&
					(side < 0 ? beside.long - at : at) - wide / 2 < DEEP + 0.1,
			)
		)
			continue;
		const space = Math.min(
			wall.long / 2,
			...walls[index]!.openings.map(
				({ at, wide, is }) =>
					(side < 0 ? at : wall.long - at) -
					wide / 2 -
					finish.casing -
					(is === "window" ? 0.07 : 0.42),
			),
		);
		const wide = Math.min(1.08, space - EDGE);
		if (wide < 0.62) continue;
		const x = EDGE + wide / 2;
		const at = wall.on(side < 0 ? x : wall.long - x, DEEP / 2 + 0.035);
		if (beforeGates(plan, wide / 2)(at)) continue;
		out.push({
			at,
			wide,
			deep: DEEP,
			high: BASE + rows * STEP + (kind === "ledgers" ? 0.032 : 0.022),
			rows,
			kind,
			side,
		});
	}
	return out;
}

export function filingPieces(plan: RoomPlan) {
	const out = createPieces<RoomStuff>();
	for (const { at, wide, deep, rows, kind, side } of casesIn(plan)) {
		const old = kind === "ledgers";
		const frame = { at, turn: 0 };
		const w = wide / 2;
		const d = deep / 2;
		const t = old ? 0.032 : 0.022;
		const high = BASE + rows * STEP;
		const body = old ? "walnut" : "grey-body";
		const metal = old ? "brass" : "iron";
		const boards = (name: string, stuff: RoomStuff, ...list: [V, V][]) =>
			out.boards(name, stuff, list, frame, 0.003);
		boards(
			"case",
			body,
			[
				[-w, 0, -d],
				[w, 0.075, d - 0.045],
			],
			[
				[-w, 0.075, -d],
				[w, 0.1, d],
			],
			[
				[-w, 0.1, -d],
				[-w + t, high, d],
			],
			[
				[w - t, 0.1, -d],
				[w, high, d],
			],
			[
				[-w, high, -d],
				[w, high + t, d],
			],
		);
		const a = w - t;
		boards("case-back", old ? "brown-leather" : "iron", [
			[-a, 0.1, -d],
			[a, high, -d + 0.014],
		]);
		// Two drawers across, brass pulls on wood or dark handles on steel.
		for (const s of [-1, 1]) {
			const x = (s * a) / 2;
			for (let k = 0; k < 2; k++) {
				const step = (BASE - t - 0.1) / 2;
				const y = 0.1 + step * k;
				boards("drawer", body, [
					[x - a / 2 + 0.003, y + 0.003, d - 0.05],
					[x + a / 2 - 0.003, y + step - 0.003, d - 0.02],
				]);
				boards("pull", metal, [
					[x - 0.064, y + 0.105, d - 0.02],
					[x + 0.064, y + 0.134, d],
				]);
				boards("card", "card", [
					[x - 0.054, y + 0.165, d - 0.02],
					[x + 0.054, y + 0.205, d - 0.018],
				]);
			}
		}
		const colours = old
			? ([
					"brown-leather",
					"book-cloth",
					"lacquer-red",
					"leather",
					"kraft",
				] as const)
			: ([
					"blue-plastic",
					"print-dark",
					"green-plastic",
					"card",
					"paint-blue",
				] as const);
		for (let row = 0; row < rows; row++) {
			const y = BASE + row * STEP;
			boards("shelf", body, [
				[-a, y - t, -d + 0.014],
				[a, y, d],
			]);
			const boxed = (row + side + 1) % 4 === 1;
			if (boxed) {
				const b = Math.min(0.155, a * 0.59);
				boards("archive-box", old ? "kraft" : "card", [
					[-a + 0.012, y, -0.155],
					[-a + 2 * b, y + 0.22, 0.156],
				]);
				boards("lid", old ? "brown-leather" : "paint-blue", [
					[-a + 0.005, y + 0.22, -0.16],
					[-a + 2 * b + 0.006, y + 0.248, 0.163],
				]);
				boards("label", "paper", [
					[-a + b - 0.067, y + 0.09, 0.156],
					[-a + b + 0.067, y + 0.145, 0.158],
				]);
			}
			const start = -a + (boxed ? Math.min(0.31, a * 1.18) + 0.025 : 0.009);
			const width = old ? 0.052 : 0.074;
			const n = Math.floor((a - start) / width);
			for (let i = 0; i < n; i++) {
				const x = start + (i + 0.5) * width;
				const k = i + 3 * row + side + 1;
				const colour = colours[(Math.floor(k / 3) + row) % colours.length]!;
				const h = old ? 0.245 + 0.017 * (k % 5) : 0.314;
				const z = 0.145 + 0.006 * (k % 3);
				const half = width / 2 - 0.002;
				boards(old ? "ledger" : "binder", colour, [
					[x - half, y, z - 0.272],
					[x + half, y + h, z],
				]);
				if (old) {
					for (const up of [0.035, h - 0.035])
						boards("gilt", "brass", [
							[x - half, y + up, z],
							[x + half, y + up + 0.007, z + 0.002],
						]);
				} else {
					boards("label", "paper", [
						[x - 0.023, y + 0.12, z],
						[x + 0.023, y + 0.28, z + 0.002],
					]);
					boards("index", "print-dark", [
						[x - 0.015, y + 0.246, z + 0.002],
						[x + 0.015, y + 0.252, z + 0.004],
					]);
				}
			}
		}
	}
	return out.all;
}
