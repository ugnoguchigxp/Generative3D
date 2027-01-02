/** The front of a house in a frontier town: its door, its windows, and the wall that stands before its roof. */
import { doorIn, type Hole, type Trim, windowIn } from "../house/openings";
import {
	bar,
	board,
	type Built,
	type Frame,
	frame,
	joined,
	built,
	type Of,
	type P,
	quad,
	type Rgb,
	sheet,
	within,
} from "../house/pieces";
import { walled } from "../house/walls";
import { repeated, split } from "../split";
import type { Show } from "./furniture";
import { behindWindow } from "./rooms";
import type { FrontDoor, FrontShape } from "./trades";

/** Metres from floor to floor: the ground floor's and the other's. */
export const [GROUND, STOREY] = [3.7, 3.1] as const;
/** So far under its upper edge the wall before a roof has its frieze, with the brackets on it. */
export const FRIEZE = 0.46;

/** What one sees through, and what one sees behind it: each drawn by itself (../../parts/grounds). */
export type Behind = { clear: Built; inside: Built };
export type Looks = {
	wall: Of;
	/** What stands out of it, and is painted otherwise; and wood that nobody has painted. */
	trim: Of;
	rough: Of;
	frame: Rgb;
};
type Chance = () => number;

/** The upper edge of the front from left to right, over the eaves: `ridge` is how high the roof behind it goes. */
export function rimOf(
	shape: FrontShape,
	half: number,
	eaves: number,
	ridge: number,
): P[] {
	const top = ridge + 0.35;
	const side = Math.max(eaves + 0.5, top - 0.95);
	if (shape === "gable")
		return [
			[-half, eaves],
			[0, ridge],
			[half, eaves],
		];
	if (shape === "flat")
		return [
			[-half, top],
			[half, top],
		];
	const step = half * 0.52;
	if (shape === "stepped")
		return [
			[-half, side],
			[-step, side],
			[-step, top],
			[step, top],
			[step, side],
			[half, side],
		];
	const wide = half * 0.62;
	return [
		[-half, side],
		[-wide, side],
		...Array.from({ length: 11 }, (_, i): P => {
			const t = -1 + i / 5;
			return [
				wide * t,
				side + 0.12 + (top + 0.2 - side) * Math.sqrt(1 - t * t * 0.96),
			];
		}),
		[wide, side],
		[half, side],
	];
}

/** Its holes on the ground floor. The door is in the middle in any case: there one goes in. */
export function groundFloor(
	out: Built,
	f: Frame,
	half: number,
	door: FrontDoor,
	{ wall, trim, rough, frame }: Looks,
	bars: boolean,
	{ clear }: Behind,
	chance: Chance,
) {
	const round = { ...trim, wide: 0.11, out: 0.035 };
	const own: Trim = { deep: 0.08, wall, frame, panes: [2, 2], round, clear };
	const holes: Hole[] = [];
	const shows: Show[] = [];
	const wide = 2 * half;
	if (door === "glazed" || door === "swing") {
		const [edge, pier, way] = [0.42, 0.4, door === "swing" ? 1.9 : 1.7];
		const at = split(wide, [
			edge,
			{ share: 1 },
			pier,
			way,
			pier,
			{ share: 1 },
			edge,
		]).map(([a, b]) => [a - half, b - half] as const);
		const [from, to] = at[3]!;
		const hole: Hole = {
			x: 0,
			y: 0,
			wide: to - from,
			high: 2.75,
			head: "flat",
		};
		holes.push(hole);
		if (door === "swing") swinging(out, f, hole, { wall, trim }, chance);
		else
			doorIn(
				out,
				f,
				hole,
				{ ...own, deep: 0.8, kind: "glazed", leaf: frame },
				chance,
			);
		const show = door === "glazed";
		for (const [a, b] of [at[1]!, at[5]!]) {
			if (b - a < 0.7) continue;
			const { many, each } = repeated(b - a, show ? 2.3 : 1.9);
			for (let k = 0; k < many; k++) {
				const free = many > 1 ? 0.34 : 0;
				const pane: Hole = {
					x: a + each * (k + 0.5),
					y: show ? 0.62 : 0.78,
					wide: show ? each - free : Math.min(1.1, each - 0.3),
					high: show ? 2.05 : 1.85,
					head: "flat",
				};
				holes.push(pane);
				shows.push(pane);
				windowIn(
					out,
					f,
					pane,
					{ ...own, panes: show ? [each > 1.7 ? 3 : 2, 1] : [2, 2] },
					chance,
				);
				if (show)
					board(
						out,
						f,
						[pane.x - pane.wide / 2, 0.1, 0],
						[pane.x + pane.wide / 2, 0.48, 0.035],
						trim,
						{ but: "b" },
					);
			}
		}
	} else if (door === "single") {
		const hole: Hole = { x: 0, y: 0, wide: 1.05, high: 2.35, head: "flat" };
		holes.push(hole);
		doorIn(
			out,
			f,
			hole,
			{ ...own, deep: 0.12, kind: "panels", leaf: frame },
			chance,
		);
		for (const side of [-1, 1]) {
			const long = half - 0.35 - 0.85;
			if (long < 1) continue;
			const { many, each } = repeated(long, 2);
			for (let k = 0; k < many; k++) {
				const pane: Hole = {
					x: side * (0.85 + each * (k + 0.5)),
					y: 0.82,
					wide: 0.95,
					high: 1.6,
					head: "flat",
				};
				holes.push(pane);
				shows.push(pane);
				windowIn(
					out,
					f,
					pane,
					{
						...own,
						...(bars && {
							bars: { stuff: "iron", tint: [0.2, 0.2, 0.2], apart: 0.14 },
						}),
					},
					chance,
				);
			}
		}
	} else {
		const hole: Hole = {
			x: 0,
			y: 0,
			wide: Math.min(3.3, wide - 1.6),
			high: 3.05,
			head: "flat",
		};
		holes.push(hole);
		barnDoor(out, f, hole, { wall, trim, rough }, chance);
		for (const side of [-1, 1]) {
			const free = half - hole.wide / 2;
			if (free < 1.7) continue;
			const pane: Hole = {
				x: side * (hole.wide / 2 + free / 2),
				y: 1.3,
				wide: 0.8,
				high: 0.8,
				head: "flat",
			};
			holes.push(pane);
			windowIn(out, f, pane, own, chance);
		}
	}
	walled(out, f, [-half, half], [0, GROUND], holes, wall);
	return { holes, shows };
}

/** Two short leaves of slats that swing either way: over them and under them one sees into the room. */
function swinging(
	out: Built,
	f: Frame,
	hole: Hole,
	{ wall, trim }: Pick<Looks, "wall" | "trim">,
	chance: Chance,
) {
	const [half, high, deep] = [hole.wide / 2, hole.high, -0.16];
	// The sides of the way in, its floor and what is over it.
	const four = [
		[-half, 0],
		[half, 0],
		[half, high],
		[-half, high],
	] as const;
	for (const [i, a] of four.entries()) {
		const b = four[(i + 1) % 4]!;
		quad(
			out,
			f,
			[
				[a[0], a[1], 0],
				[b[0], b[1], 0],
				[b[0], b[1], deep],
				[a[0], a[1], deep],
			],
			wall,
			{ open: [0.9, 0.9, 0.35, 0.35] },
		);
	}
	for (const [x0, x1, y0, y1] of [
		[-half - 0.12, -half, 0, high + 0.12],
		[half, half + 0.12, 0, high + 0.12],
		[-half, half, high, high + 0.12],
	] as const)
		board(out, f, [x0, y0, 0], [x1, y1, 0.035], trim, { but: "bd" });
	for (const side of [-1, 1]) {
		const [a, b] = side < 0 ? [-half + 0.03, -0.015] : [0.015, half - 0.03];
		// (Each hangs a little open, its own way.)
		const lean = side * (0.02 + 0.1 * chance());
		const own = built();
		const at = frame([0, 0, 0]);
		const [low, top] = [0.52, 1.62];
		for (const [p, q] of [
			[a, a + 0.09],
			[b - 0.09, b],
		] as const)
			board(own, at, [p, low, 0], [q, top, 0.04], trim);
		for (const y of [low, (low + top) / 2 - 0.04, top - 0.1])
			board(own, at, [a + 0.09, y, 0.002], [b - 0.09, y + 0.1, 0.038], trim, {
				but: "lr",
			});
		board(
			own,
			at,
			[a + 0.09, low + 0.1, 0.012],
			[b - 0.09, top - 0.1, 0.028],
			{ ...trim, stuff: "slats" },
			{ but: "lrtd", laid: true },
		);
		const hinge = side < 0 ? a : b;
		joined(out, within(f, [hinge, 0, -0.1], lean), shifted(own, -hinge));
	}
}
function shifted(own: Built, x: number) {
	for (let i = 0; i < own.position.length; i += 3) own.position[i]! += x;
	return own;
}

/** A door as wide as a wagon, in two leaves of boards with a cross on each: one or both of them stand open into the house. */
function barnDoor(
	out: Built,
	f: Frame,
	{ wide, high }: Hole,
	{ wall, trim, rough }: Pick<Looks, "wall" | "trim" | "rough">,
	chance: Chance,
) {
	const half = wide / 2;
	const both = chance() < 0.4;
	const shut = chance() < 0.5 ? -1 : 1;
	for (const side of [-1, 1]) {
		const own = built();
		const at = frame([0, 0, 0]);
		// (From its hinge at 0 over to the middle; the cross is on the side that one sees, open or shut.)
		const [a, b] = side < 0 ? [0, half - 0.012] : [-half + 0.012, 0];
		const open = both || side !== shut;
		board(
			own,
			at,
			[a, 0.03, -0.05],
			[b, high - 0.02, 0],
			{ ...rough, seed: Math.floor(chance() * 256) },
			{ laid: true },
		);
		const from = open ? -0.085 : -0.01;
		for (const y of [0.12, high / 2 - 0.08, high - 0.28])
			board(
				own,
				at,
				[a + 0.03, y, from],
				[b - 0.03, y + 0.16, from + 0.05],
				trim,
			);
		for (const [low, top] of [
			[0.28, high / 2 - 0.08],
			[high / 2 + 0.08, high - 0.28],
		] as const)
			bar(
				own,
				at,
				[side < 0 ? a + 0.08 : b - 0.08, low, from + 0.025],
				[side < 0 ? b - 0.08 : a + 0.08, top, from + 0.025],
				0.13,
				0.03,
				trim,
				[0, 0, 1],
			);
		joined(
			out,
			within(
				f,
				[side * half, 0, -0.04],
				open ? -side * (1.75 + 0.2 * chance()) : 0,
			),
			own,
		);
	}
	quad(
		out,
		f,
		[
			[-half, high, 0],
			[-half, high, -0.09],
			[half, high, -0.09],
			[half, high, 0],
		].toReversed() as never,
		wall,
		{ open: [0.5, 0.5, 0.5, 0.5] },
	);
	for (const side of [-1, 1])
		quad(
			out,
			f,
			(side < 0
				? [
						[-half, 0, 0],
						[-half, 0, -0.09],
						[-half, high, -0.09],
						[-half, high, 0],
					].toReversed()
				: [
						[half, 0, 0],
						[half, 0, -0.09],
						[half, high, -0.09],
						[half, high, 0],
					]) as never,
			wall,
			{ open: [0.6, 0.6, 0.6, 0.6] },
		);
	// (It hangs from a rail over it.)
	board(
		out,
		f,
		[-half - 0.15, high + 0.02, 0],
		[half + 0.15, high + 0.12, 0.07],
		{ stuff: "iron", tint: [0.23, 0.21, 0.19], seed: 3 },
		{ but: "b" },
	);
}

/** A ledge over a window that throws the rain off, on two small brackets; and one under it. */
function hood(out: Built, f: Frame, { x, y, wide, high }: Hole, trim: Of) {
	const half = wide / 2 + 0.17;
	const top = y + high + 0.12;
	board(out, f, [x - half, top, 0], [x + half, top + 0.06, 0.13], trim, {
		but: "b",
	});
	board(
		out,
		f,
		[x - half + 0.04, top + 0.06, 0],
		[x + half - 0.04, top + 0.1, 0.07],
		trim,
		{ but: "b" },
	);
	for (const side of [-1, 1])
		board(
			out,
			f,
			[x + side * (half - 0.07) - 0.03, top - 0.13, 0],
			[x + side * (half - 0.07) + 0.03, top, 0.09],
			trim,
			{ but: "bt" },
		);
	board(out, f, [x - half, y - 0.17, 0], [x + half, y - 0.11, 0.1], trim, {
		but: "b",
	});
}

/** Its upper floor: windows evenly, and a door out onto the balcony if there is one; or the one that hay goes in by. */
export function upperFloor(
	out: Built,
	f: Frame,
	half: number,
	kind: "windows" | "balcony" | "loft",
	{ wall, trim, rough, frame }: Looks,
	{ clear, inside }: Behind,
	chance: Chance,
) {
	const round = { ...trim, wide: 0.11, out: 0.035 };
	const own: Trim = { deep: 0.08, wall, frame, panes: [2, 2], round, clear };
	const holes: Hole[] = [];
	if (kind === "loft") {
		const hole: Hole = {
			x: 0,
			y: GROUND + 1.05,
			wide: 1.5,
			high: 1.6,
			head: "flat",
		};
		holes.push(hole);
		doorIn(
			out,
			f,
			hole,
			{ ...own, kind: "planks", leaf: rough.tint, deep: 0.05 },
			chance,
			false,
		);
	} else {
		const { many, each } = repeated(2 * half - 0.5, 2.1, kind === "balcony");
		for (let i = 0; i < many; i++) {
			const x = each * (i - (many - 1) / 2);
			if (kind === "balcony" && i === (many - 1) / 2) {
				const hole: Hole = {
					x,
					y: GROUND + 0.04,
					wide: 1,
					high: 2.38,
					head: "flat",
				};
				holes.push(hole);
				doorIn(
					out,
					f,
					hole,
					{ ...own, kind: "glazed", leaf: frame },
					chance,
					false,
				);
				behindWindow(inside, f, hole, chance);
				continue;
			}
			const hole: Hole = {
				x,
				y: GROUND + 0.72,
				wide: Math.min(0.94, each - 0.45),
				high: 1.7,
				head: "flat",
			};
			holes.push(hole);
			windowIn(out, f, hole, own, chance);
			behindWindow(inside, f, hole, chance);
			hood(out, f, hole, trim);
		}
	}
	walled(out, f, [-half, half], [GROUND, GROUND + STOREY], holes, wall);
	return holes;
}

/** The wall over the eaves with its edge: a moulding on brackets, or boards along the roof's edge if one sees that. */
export function overEaves(
	out: Built,
	f: Frame,
	shape: FrontShape,
	half: number,
	eaves: number,
	rim: readonly P[],
	{ wall, trim, rough }: Looks,
) {
	if (shape === "gable") {
		sheet(out, f, rim.toReversed(), [], 0, wall);
		return;
	}
	const outline: P[] = [[-half, eaves], [half, eaves], ...rim.toReversed()];
	sheet(out, f, outline, [], 0, wall);
	// Its back, of rough boards, and what holds it up from behind.
	const back = within(f, [0, 0, -0.14], Math.PI);
	sheet(
		out,
		back,
		outline.map(([x, y]): P => [-x, y]).toReversed(),
		[],
		0,
		rough,
	);
	for (const side of [-1, 1])
		bar(
			out,
			f,
			[side * half * 0.45, rim[0]![1] - 0.15, -0.16],
			[side * half * 0.45, eaves + 0.1, -1.7],
			0.09,
			0.09,
			rough,
		);
	for (let i = 1; i < rim.length; i++) {
		const [a, b] = [rim[i - 1]!, rim[i]!];
		const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
		const level = Math.abs(dx) > Math.abs(dy);
		// (Each goes on a little over the end of the next, or their corner would be open.)
		const more = 0.06 / Math.hypot(dx, dy);
		bar(
			out,
			f,
			[a[0] - dx * more, a[1] - dy * more, 0.02],
			[b[0] + dx * more, b[1] + dy * more, 0.02],
			level ? 0.5 : 0.36,
			0.12,
			trim,
			level ? [0, 1, 0] : [1, 0, 0],
		);
		if (Math.abs(dy) > 0.01 || dx < 0.8) continue;
		const y = a[1];
		board(out, f, [a[0], y - FRIEZE + 0.03, 0], [b[0], y - 0.05, 0.045], trim, {
			but: "b",
		});
		// Brackets, two and two.
		const { many, each } = repeated(dx - 0.2, 1.05);
		for (let k = 0; k <= many; k++)
			for (const off of k === 0 ? [0.06] : k === many ? [-0.16] : [-0.15, 0.05])
				board(
					out,
					f,
					[a[0] + 0.1 + k * each + off, y - FRIEZE + 0.08, 0],
					[a[0] + 0.1 + k * each + off + 0.1, y - 0.05, 0.2],
					trim,
					{ but: "bt" },
				);
	}
}
