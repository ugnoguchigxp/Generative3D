/** What stands at the end of the street of a frontier town: a church with its tower, or a station with its track behind it. */
import { doorIn, type Hole, type Trim, windowIn } from "../house/openings";
import {
	bar,
	board,
	type Built,
	type Frame,
	type Of,
	quad,
	type Rgb,
	sheet,
	within,
} from "../house/pieces";
import { walled } from "../house/walls";
import { repeated } from "../split";
import type { SignPut } from "./signs";
import { boards, GREY, RAW } from "./trades";

export type EndName = "church" | "depot";
/** Metres that each is wide and deep, and how high all of it is. */
export const endSizes = {
	church: { wide: 8, deep: 14, high: 15.6 },
	depot: { wide: 15, deep: 6.4, high: 6.6 },
} as const satisfies Record<
	EndName,
	{ wide: number; deep: number; high: number }
>;

type Chance = () => number;
type Made = { eaves: number; high: number; signs: SignPut[] };
/** Two slopes of a roof along z, and what one sees of them from below. */
export function gabled(
	out: Built,
	f: Frame,
	{
		half,
		laps,
		eaves,
		ridge,
		from,
		to,
		covers,
		under,
	}: {
		half: number;
		/** How far it goes out over the walls, on the left and on the right. */
		laps: readonly [number, number];
		eaves: number;
		ridge: number;
		from: number;
		to: number;
		covers: Of;
		under: Of;
	},
) {
	const pitch = (ridge - eaves) / half;
	for (const [side, lap] of [
		[-1, laps[0]],
		[1, laps[1]],
	] as const) {
		const [x, low] = [side * (half + lap), eaves - lap * pitch];
		const [a, b] = side > 0 ? [from, to] : [to, from];
		quad(
			out,
			f,
			[
				[x, low, a],
				[x, low, b],
				[0, ridge, b],
				[0, ridge, a],
			],
			covers,
			{ from: [a, 0] },
		);
		quad(
			out,
			f,
			[
				[x, low - 0.035, b],
				[x, low - 0.035, a],
				[0, ridge - 0.035, a],
				[0, ridge - 0.035, b],
			],
			under,
			{ open: [0.5, 0.5, 0.5, 0.5] },
		);
		// The edge along the eaves, as thick as the boards.
		quad(
			out,
			f,
			[
				[x, low - 0.035, a],
				[x, low - 0.035, b],
				[x, low, b],
				[x, low, a],
			],
			under,
		);
	}
}

/** A church of white boards: its gable to the street, and a tower before it with a bell and a spire. */
export function church(out: Built, f: Frame, up: number, chance: Chance): Made {
	const { wide, deep, high } = endSizes.church;
	const white: Rgb = [0.72, 0.7, 0.64];
	const wall: Of = { stuff: "old-siding", tint: white, seed: 95 };
	const trim: Of = { stuff: "old-paint", tint: [0.72, 0.69, 0.62], seed: 70 };
	const covers: Of = { stuff: "shingle", tint: [0.4, 0.36, 0.31], seed: 21 };
	const rough: Of = { stuff: "old-boards", tint: GREY, seed: 9 };
	const [half, eaves, ridge] = [wide / 2, 4.3, 7.6];
	const own: Trim = {
		deep: 0.12,
		wall,
		frame: [0.7, 0.68, 0.62],
		panes: [2, 4],
		round: { ...trim, wide: 0.12, out: 0.035 },
	};
	const nave = within(f, [0, 0, -1.4]);
	// Its front: two windows beside the tower, and the gable.
	const beside = [-1, 1].map((side): Hole => ({
		x: side * 2.7,
		y: 1.1,
		wide: 0.9,
		high: 2.3,
		head: "arch",
	}));
	for (const it of beside) windowIn(out, nave, it, own, chance);
	walled(out, nave, [-half, half], [0, eaves], beside, wall);
	const gable = [
		[-half, eaves],
		[half, eaves],
		[0, ridge],
	] as const;
	sheet(out, nave, gable, [], 0, wall);
	sheet(
		out,
		within(f, [0, 0, -deep], Math.PI),
		[
			[-half, -up],
			[half, -up],
			[half, eaves],
			[0, ridge],
			[-half, eaves],
		],
		[],
		0,
		wall,
	);
	const long = deep - 1.4;
	for (const side of [-1, 1]) {
		const at = within(
			nave,
			[side * half, 0, side > 0 ? 0 : -long],
			(side * Math.PI) / 2,
		);
		const holes = Array.from({ length: 4 }, (_, k): Hole => ({
			x: (long * (k + 0.5)) / 4,
			y: 1.1,
			wide: 0.9,
			high: 2.4,
			head: "arch",
		}));
		for (const it of holes) windowIn(out, at, it, own, chance);
		walled(out, at, [0, long], [-up, eaves], holes, wall);
	}
	gabled(out, nave, {
		half,
		laps: [0.35, 0.35],
		eaves,
		ridge,
		from: 0.3,
		to: -long - 0.3,
		covers,
		under: rough,
	});
	// The tower, half before the front, with the door in it.
	const [t, top] = [1.45, 9];
	const door: Hole = { x: 0, y: 0, wide: 1.5, high: 2.7, head: "arch" };
	const pane: Hole = { x: 0, y: 4.4, wide: 0.7, high: 1.7, head: "arch" };
	doorIn(
		out,
		f,
		door,
		{ ...own, kind: "panels", leaf: [0.4, 0.31, 0.25] },
		chance,
	);
	windowIn(out, f, pane, { ...own, panes: [2, 3] }, chance);
	walled(out, f, [-t, t], [0, 3.6], [door], wall);
	walled(out, f, [-t, t], [3.6, top], [pane], wall);
	const block: Of = { ...wall, seed: 14 };
	board(out, f, [-t, 0, -2 * t], [t, top, 0], block, {
		but: "fdt",
		laid: true,
	});
	for (const [y, over] of [
		[6.7, 0.07],
		[top, 0.2],
	] as const)
		board(
			out,
			f,
			[-t - over, y, -2 * t - over],
			[t + over, y + 0.14, over],
			trim,
			{
				but: "",
			},
		);
	// The bell hangs between four posts, open on all sides.
	const bell = top + 0.14;
	for (const x of [-t + 0.14, t - 0.14])
		for (const z of [-2 * t + 0.14, -0.14])
			board(
				out,
				f,
				[x - 0.14, bell, z - 0.14],
				[x + 0.14, bell + 1.75, z + 0.14],
				trim,
				{
					but: "td",
				},
			);
	board(
		out,
		f,
		[-t - 0.16, bell + 1.75, -2 * t - 0.16],
		[t + 0.16, bell + 1.95, 0.16],
		trim,
	);
	bar(
		out,
		f,
		[-t + 0.2, bell + 1.5, -t],
		[t - 0.2, bell + 1.5, -t],
		0.12,
		0.12,
		rough,
	);
	const iron: Of = { stuff: "iron", tint: [0.3, 0.26, 0.19], seed: 2 };
	for (const [r0, r1, y0, y1] of [
		[0.42, 0.3, 0.72, 0.9],
		[0.3, 0.24, 0.9, 1.22],
		[0.24, 0.08, 1.22, 1.42],
	] as const)
		ringed(out, within(f, [0, bell, -t]), r0, r1, y0, y1, 8, iron);
	const spire = bell + 1.95;
	ringed(
		out,
		within(f, [0, 0, -t], Math.PI / 4),
		(t + 0.2) * Math.SQRT2,
		0.03,
		spire,
		high - 0.7,
		4,
		covers,
	);
	board(out, f, [-0.04, high - 0.8, -t - 0.04], [0.04, high, -t + 0.04], trim, {
		but: "d",
	});
	board(
		out,
		f,
		[-0.26, high - 0.38, -t - 0.035],
		[0.26, high - 0.3, -t + 0.035],
		trim,
	);
	board(out, f, [-1.1, -up, 0], [1.1, -up / 2, 0.7], rough, { but: "bd" });
	board(out, f, [-1.1, -up, 0], [1.1, -0.01, 0.35], rough, { but: "bd" });
	return { eaves, high, signs: [] };
}
/** A ring of flat faces round an upright line, `sides` of them, narrower or wider at its top. */
function ringed(
	out: Built,
	f: Frame,
	low: number,
	top: number,
	y0: number,
	y1: number,
	sides: number,
	of: Of,
) {
	const at = (k: number, r: number, y: number) => {
		const a = ((k % sides) / sides) * 2 * Math.PI;
		return [r * Math.sin(a), y, r * Math.cos(a)] as const;
	};
	for (let k = 0; k < sides; k++)
		quad(
			out,
			f,
			[at(k, low, y0), at(k + 1, low, y0), at(k + 1, top, y1), at(k, top, y1)],
			of,
		);
}

/** Names that such places have, and none that there is one of. */
const towns = ["REDROCK", "DRY CREEK", "SILVER GAP", "LONE MESA"] as const;
/** A station: low, with its eaves far out on arms, a platform round it and one track behind. */
export function depot(out: Built, f: Frame, up: number, chance: Chance): Made {
	const { wide, deep, high } = endSizes.depot;
	const wall: Of = { stuff: "old-siding", tint: [0.52, 0.4, 0.31], seed: 130 };
	const trim: Of = { stuff: "old-paint", tint: [0.33, 0.26, 0.2], seed: 90 };
	const covers: Of = { stuff: "shingle", tint: [0.38, 0.33, 0.28], seed: 31 };
	const rough: Of = { stuff: "old-boards", tint: GREY, seed: 12 };
	const [half, eaves] = [wide / 2, 3.5];
	const own: Trim = {
		deep: 0.1,
		wall,
		frame: [0.66, 0.62, 0.53],
		panes: [2, 2],
		round: { ...trim, wide: 0.11, out: 0.035 },
	};
	const sides = [
		{ at: f, long: wide, from: -half },
		{ at: within(f, [0, 0, -deep], Math.PI), long: wide, from: -half },
	];
	for (const { at, long, from } of sides) {
		const holes: Hole[] = [];
		const { many, each } = repeated(long - 0.8, 2.6, true);
		for (let k = 0; k < many; k++) {
			const x = from + 0.4 + each * (k + 0.5);
			const door = k === (many - 1) / 2 || k === 0;
			const hole: Hole = door
				? { x, y: 0, wide: k ? 1.5 : 1.1, high: 2.45, head: "flat" }
				: { x, y: 0.85, wide: 1, high: 1.6, head: "flat" };
			holes.push(hole);
			if (door)
				doorIn(
					out,
					at,
					hole,
					{ ...own, kind: k ? "glazed" : "planks", leaf: [0.42, 0.33, 0.26] },
					chance,
					false,
				);
			else windowIn(out, at, hole, own, chance);
		}
		walled(out, at, [from, from + long], [0, eaves], holes, wall);
		// Arms under the eaves.
		for (let k = 0; k <= many; k++) {
			const x = from + 0.4 + each * k;
			bar(
				out,
				at,
				[x, eaves - 0.75, 0],
				[x, eaves - 0.02, 1.15],
				0.09,
				0.1,
				trim,
			);
			board(
				out,
				at,
				[x - 0.05, eaves - 0.85, 0],
				[x + 0.05, eaves, 0.09],
				trim,
				{ but: "bt" },
			);
		}
	}
	// Its two ends, with the gables over them.
	const ridge = high - 0.7;
	for (const side of [-1, 1]) {
		const at = within(f, [side * half, 0, -deep / 2], (side * Math.PI) / 2);
		const d = deep / 2;
		sheet(
			out,
			at,
			[
				[-d, 0],
				[d, 0],
				[d, eaves],
				[0, ridge],
				[-d, eaves],
			],
			[],
			0,
			wall,
		);
	}
	gabled(out, within(f, [0, 0, -deep / 2], Math.PI / 2), {
		half: deep / 2,
		laps: [1.45, 1.45],
		eaves,
		ridge,
		from: half + 0.7,
		to: -half - 0.7,
		covers,
		under: rough,
	});
	board(
		out,
		f,
		[half * 0.4, ridge - 1, -deep / 2 - 0.3],
		[half * 0.4 + 0.6, high, -deep / 2 + 0.3],
		{ stuff: "brick", tint: [0.45, 0.33, 0.28], seed: 4 },
		{ but: "d", laid: true },
	);
	// The platform is all round it; behind that lie the rails.
	const [a, b, back] = [-half - 2, half + 2, -deep - 3];
	platform(out, f, [a, b], [back, 2.6], up, rough);
	const track = within(f, [0, -up, back - 1.75]);
	const far = 64;
	board(
		out,
		track,
		[-far, -0.12, -1.6],
		[far, 0.06, 1.6],
		{ stuff: "ballast", tint: [0.5, 0.47, 0.42], seed: 6 },
		{ but: "bd" },
	);
	for (let x = -far + 0.3; x < far; x += 0.72)
		board(
			out,
			track,
			[x, 0.05, -1.25],
			[x + 0.22, 0.15, 1.25],
			{
				stuff: "old-wood",
				tint: [0.33, 0.29, 0.25],
				seed: Math.floor(chance() * 256),
			},
			{ but: "bd" },
		);
	for (const z of [-0.75, 0.68])
		board(
			out,
			track,
			[-far, 0.15, z],
			[far, 0.29, z + 0.07],
			{ stuff: "rusty", tint: [0.34, 0.3, 0.27], seed: 90 },
			{ but: "dlr" },
		);
	return {
		eaves,
		high,
		signs: [
			{
				words: towns[Math.floor(chance() * towns.length)]!,
				// (On the edge of the eaves, where one reads it from the street.)
				at: [0, eaves - 0.1, 1.5],
				turn: 0,
				wide: 4.6,
				high: 0.66,
				letters: 0.36,
				look: boards[3]!,
			},
		],
	};
}
function platform(
	out: Built,
	f: Frame,
	[a, b]: readonly [number, number],
	[back, front]: readonly [number, number],
	up: number,
	of: Of,
) {
	const { many, each } = repeated(b - a, 0.6);
	for (let k = 0; k < many; k++)
		board(
			out,
			f,
			[a + k * each, -0.06, back],
			[a + (k + 1) * each - 0.01, 0, front],
			{ ...of, tint: RAW, seed: (k * 37) % 256 },
			{ but: "d" },
		);
	board(out, f, [a, -up, back + 0.06], [b, -0.06, front - 0.06], of, {
		but: "td",
		laid: true,
		open: 0.6,
	});
	board(out, f, [a, -up, front], [b, -up / 2, front + 0.32], of, { but: "bd" });
}
