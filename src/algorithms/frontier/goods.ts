/**
 * Small things of a frontier town, each of as few faces as it can do with: what stands on the shelves and in the windows of its
 * shops, hangs under the porches and lies about on the boards. Each stands with its foot at a place of a frame.
 */
import {
	corner,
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
	toned,
	turned,
	within,
} from "../house/pieces";
import { add, cross, scale, sub, unit, type V } from "../vector";

/** Colours of what is sold there: dyed with what grows, and gone a little pale. */
export const dyes: readonly Rgb[] = [
	[0.445, 0.282, 0.254],
	[0.288, 0.336, 0.39],
	[0.551, 0.483, 0.354],
	[0.34, 0.381, 0.313],
	[0.605, 0.571, 0.503],
	[0.392, 0.304, 0.331],
	[0.49, 0.381, 0.3],
];
const glasses: readonly Rgb[] = [
	[0.28, 0.19, 0.11],
	[0.22, 0.31, 0.22],
	[0.45, 0.31, 0.16],
	[0.44, 0.5, 0.48],
	[0.33, 0.23, 0.17],
];
export const IRON: Of = { stuff: "iron", tint: [0.17, 0.16, 0.155], seed: 7 };
export const BRASS: Of = { stuff: "iron", tint: [0.55, 0.43, 0.24], seed: 9 };
export const TIN: Of = { stuff: "iron", tint: [0.47, 0.47, 0.46], seed: 11 };
export const LEATHER: Of = {
	stuff: "paint",
	tint: [0.281, 0.209, 0.166],
	seed: 13,
};
export const PAPER: Of = {
	stuff: "plaster",
	tint: [0.72, 0.66, 0.52],
	seed: 15,
};
export const WOOD: Of = { stuff: "old-wood", tint: [0.4, 0.29, 0.2], seed: 17 };
export type Chance = () => number;
export const pick = <T>(list: readonly T[], chance: Chance): T =>
	list[Math.floor(chance() * list.length)]!;
const painted = (tint: Rgb, seed = 0): Of => ({ stuff: "paint", tint, seed });

/** What is round about the line from one place to another, open at its ends unless it has `caps`. */
export function rod(
	out: Built,
	f: Frame,
	from: V,
	to: V,
	round: number,
	of: Of,
	{ sides = 6, caps = false }: { sides?: number; caps?: boolean | Of } = {},
) {
	const along = unit(sub(to, from));
	const right = unit(
		cross(along, Math.abs(along[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]),
	);
	const over = cross(right, along);
	const at = (k: number, end: V): V => {
		const a = ((k % sides) / sides) * Math.PI * 2;
		return add(
			end,
			add(scale(right, Math.cos(a) * round), scale(over, Math.sin(a) * round)),
		);
	};
	for (let k = 0; k < sides; k++)
		quad(out, f, [at(k, from), at(k, to), at(k + 1, to), at(k + 1, from)], of, {
			from: [0, k * round],
		});
	if (!caps) return;
	const end = caps === true ? of : caps;
	// (Its ends as strips of four corners, or one more for what is over.)
	for (const [ring, middle] of [
		[Array.from({ length: sides }, (_, k) => at(k, to)).toReversed(), to],
		[Array.from({ length: sides }, (_, k) => at(k, from)), from],
	] as const)
		for (let k = 0; k < sides; k += 2)
			quad(
				out,
				f,
				[middle, ring[k]!, ring[(k + 1) % sides]!, ring[(k + 2) % sides]!],
				end,
			);
}
/** What stands at the far end of a room has fewer sides: nobody can count them from the street. */
const sidesAt = (z: number, many: number) =>
	z < -2.8 ? Math.ceil(many / 2) + 1 : many;
/** A ring about `at`, in the plane that `axis` stands on: a hoop, a coil of rope, the rim of a wheel. */
export function ring(
	out: Built,
	f: Frame,
	at: V,
	axis: V,
	wide: number,
	thick: number,
	of: Of,
	{
		sides = 12,
		from = 0,
		to = 2 * Math.PI,
	}: { sides?: number; from?: number; to?: number } = {},
) {
	const up = unit(axis);
	const right = unit(cross(up, Math.abs(up[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
	const over = cross(right, up);
	const on = (k: number): V => {
		const a = from + ((to - from) * k) / sides;
		return add(
			at,
			add(scale(right, Math.cos(a) * wide), scale(over, Math.sin(a) * wide)),
		);
	};
	for (let k = 0; k < sides; k++)
		rod(out, f, on(k), on(k + 1), thick, of, { sides: 4 });
}

export function bottle(
	out: Built,
	f: Frame,
	[x, y, z]: V,
	chance: Chance,
	high = 0.27,
) {
	const r = 0.034 + 0.012 * chance();
	const h = high * (0.8 + 0.3 * chance());
	lathe(
		out,
		f,
		[x, y, z],
		[
			[r, 0],
			[r, h * 0.58],
			[r * 0.36, h * 0.76],
			[r * 0.36, h],
		],
		{ stuff: "iron", tint: pick(glasses, chance), seed: 3 },
		sidesAt(z, 6),
	);
}
/** A tin with something printed round it, or a jar with a lid. */
export function tin(
	out: Built,
	f: Frame,
	[x, y, z]: V,
	chance: Chance,
	high = 0.16,
) {
	const r = high * (0.32 + 0.1 * chance());
	const jar = chance() < 0.35;
	lathe(
		out,
		f,
		[x, y, z],
		jar
			? [
					[r, 0],
					[r, high * 0.74],
					[r * 0.72, high * 0.84],
					[r * 0.76, high],
					[0.001, high],
				]
			: [
					[r, 0],
					[r, high],
					[0.001, high],
				],
		painted(jar ? pick(glasses, chance) : pick(dyes, chance)),
		sidesAt(z, 7),
	);
	if (jar) return;
	lathe(
		out,
		f,
		[x, y, z],
		[
			[r + 0.002, high * 0.3],
			[r + 0.002, high * 0.7],
		],
		PAPER,
		sidesAt(z, 7),
	);
}
export function box(
	out: Built,
	f: Frame,
	[x, y, z]: V,
	[wide, high, deep]: V,
	of: Of,
	but = "d",
) {
	board(
		out,
		f,
		[x - wide / 2, y, z - deep / 2],
		[x + wide / 2, y + high, z + deep / 2],
		of,
		{ but },
	);
}
/** Cloth rolled round a board, its end to the street. */
export function bolt(
	out: Built,
	f: Frame,
	[x, y, z]: V,
	long: number,
	round: number,
	tint: Rgb,
) {
	const of: Of = { stuff: "plaster", tint, seed: 21 };
	rod(
		out,
		f,
		[x, y + round, z - long / 2],
		[x, y + round, z + long / 2],
		round,
		of,
		{ sides: sidesAt(z, 8), caps: { ...of, tint: toned(tint, 0.72) } },
	);
}
export function hat(
	out: Built,
	f: Frame,
	[x, y, z]: V,
	tint: Rgb,
	wide = 0.19,
) {
	const of: Of = { stuff: "plaster", tint, seed: 31 };
	const own = built();
	lathe(
		own,
		frame([0, 0, 0]),
		[0, 0, 0],
		[
			[wide * 0.5, 0],
			[wide, 0.028],
			[wide * 0.52, 0.012],
			[wide * 0.48, 0.1],
			[wide * 0.36, 0.13],
			[0.001, 0.105],
		],
		of,
		sidesAt(z, 12),
	);
	lathe(
		own,
		frame([0, 0, 0]),
		[0, 0, 0],
		[
			[wide * 0.53, 0.014],
			[wide * 0.525, 0.036],
		],
		painted(toned(tint, 0.45)),
		sidesAt(z, 12),
	);
	joined(out, within(f, [x, y, z]), own);
}
/** Two of them, side by side. */
export function boots(out: Built, f: Frame, [x, y, z]: V, tint: Rgb) {
	const of: Of = { ...LEATHER, tint };
	for (const side of [-0.055, 0.055]) {
		box(out, f, [x + side, y, z + 0.03], [0.075, 0.07, 0.25], of);
		lathe(
			out,
			f,
			[x + side, y + 0.05, z - 0.05],
			[
				[0.04, 0],
				[0.045, 0.14],
				[0.055, 0.3],
			],
			of,
			7,
		);
	}
}
/** An oil lamp that stands on a table; or one that is for sale, and burns in no case. */
export function oilLamp(out: Built, f: Frame, at: V, sold = false) {
	lathe(
		out,
		f,
		at,
		[
			[0.065, 0],
			[0.022, 0.03],
			[0.058, 0.08],
			[0.02, 0.13],
		],
		BRASS,
		7,
	);
	lathe(
		out,
		f,
		[at[0], at[1] + 0.13, at[2]],
		[
			[0.032, 0],
			[0.046, 0.05],
			[0.024, 0.17],
		],
		{ stuff: sold ? "paint" : "lamp", tint: [0.72, 0.68, 0.58], seed: 0 },
		7,
	);
}
/** A lantern of tin that hangs by its bow from `at`. */
export function lantern(out: Built, f: Frame, [x, y, z]: V) {
	const foot: V = [x, y - 0.42, z];
	lathe(
		out,
		f,
		foot,
		[
			[0.001, 0],
			[0.088, 0.004],
			[0.088, 0.05],
			[0.05, 0.065],
		],
		IRON,
		8,
	);
	lathe(
		out,
		f,
		foot,
		[
			[0.05, 0.065],
			[0.075, 0.12],
			[0.05, 0.225],
		],
		{ stuff: "lamp", tint: [0.74, 0.7, 0.6], seed: 0 },
		8,
	);
	lathe(
		out,
		f,
		foot,
		[
			[0.074, 0.222],
			[0.05, 0.25],
			[0.03, 0.29],
			[0.045, 0.3],
			[0.001, 0.33],
		],
		IRON,
		8,
	);
	for (const side of [-0.082, 0.082])
		rod(
			out,
			f,
			[x + side, foot[1] + 0.03, z],
			[x + side * 0.6, foot[1] + 0.26, z],
			0.007,
			IRON,
			{ sides: 4 },
		);
	ring(out, f, [x, foot[1] + 0.32, z], [0, 0, 1], 0.055, 0.005, IRON, {
		sides: 6,
		from: 0,
		to: Math.PI,
	});
	rod(out, f, [x, foot[1] + 0.37, z], [x, y, z], 0.004, IRON, { sides: 4 });
}
type Row = readonly [round: number, high: number];
/** With each of its corners twice where it turns by more than two thirds of a right angle: there it has an edge, and is not round. */
const edged = (rows: readonly Row[]) =>
	rows.flatMap((own, i) => {
		const [before, after] = [rows[i - 1], rows[i + 1]];
		if (!before || !after) return [own];
		const [a, b] = [own[0] - before[0], own[1] - before[1]];
		const [c, d] = [after[0] - own[0], after[1] - own[1]];
		const bent = Math.abs(Math.atan2(a * d - b * c, a * c + b * d));
		return bent > 1 ? [own, own] : [own];
	});
/** Something round, turned on a lathe: with edges where it has them. */
export const lathe = (
	out: Built,
	f: Frame,
	foot: V,
	rows: readonly Row[],
	of: Of,
	sides = 12,
) => turned(out, f, foot, edged(rows), of, sides);
/** Round a middle as `lathe` has it, but of staves that stand side by side, each a piece of wood by itself. */
export function staves(
	out: Built,
	f: Frame,
	[x, y, z]: V,
	rows: readonly Row[],
	of: Of,
	many = 14,
) {
	const wide = (2 * Math.PI * Math.max(...rows.map(([r]) => r))) / many;
	const all = edged(rows);
	for (let k = 0; k < many; k++) {
		const own: Of = { ...of, seed: ((of.seed ?? 0) + k * 37) % 256 };
		let before: readonly [number, number] | undefined;
		for (const [i, [r, h]] of all.entries()) {
			const [r0, h0] = all[Math.max(0, i - 1)]!;
			const [r1, h1] = all[Math.min(all.length - 1, i + 1)]!;
			const steep = Math.hypot(h1 - h0, r0 - r1) || 1;
			const pair = [0, 1].map((side) => {
				const a = ((k + side) / many) * 2 * Math.PI;
				const [c, s] = [Math.cos(a), Math.sin(a)];
				return corner(
					out,
					f,
					[x + c * r, y + h, z + s * r],
					[(c * (h1 - h0)) / steep, (r0 - r1) / steep, (s * (h1 - h0)) / steep],
					own,
					[h, (k + side) * wide],
				);
			}) as [number, number];
			// (Between the two of an edge there is nothing.)
			if (before && !(r === r0 && h === h0)) {
				const [u, v] = before;
				out.index.push(u, pair[0], v, v, pair[0], pair[1]);
			}
			before = pair;
		}
	}
}
/** A round of boards that lies flat, seen from above. */
export function lid(
	out: Built,
	f: Frame,
	[x, y, z]: V,
	round: number,
	of: Of,
	sides = 14,
) {
	const all = Array.from({ length: sides }, (_, k) => {
		const a = (k / sides) * 2 * Math.PI;
		const [px, pz] = [Math.cos(a) * round, Math.sin(a) * round];
		return corner(out, f, [x + px, y, z + pz], [0, 1, 0], of, [px, pz]);
	});
	for (let k = 2; k < sides; k++) out.index.push(all[0]!, all[k]!, all[k - 1]!);
}
export function bucket(
	out: Built,
	f: Frame,
	[x, y, z]: V,
	of: Of = TIN,
	round = 0.15,
) {
	const high = round * 1.8;
	const wooden = of.stuff === "old-wood";
	const rows = [
		[round * 0.78, 0],
		[round, high],
		[round * 0.93, high],
		[round * 0.72, 0.05],
		[0.001, 0.05],
	] as const;
	if (wooden) staves(out, f, [x, y, z], rows, of, 10);
	else lathe(out, f, [x, y, z], rows, of, 10);
	if (wooden)
		for (const h of [0.2, 0.72])
			lathe(
				out,
				f,
				[x, y, z],
				[
					[round * (0.785 + 0.22 * h), high * h],
					[round * (0.785 + 0.22 * (h + 0.09)), high * (h + 0.09)],
				],
				IRON,
				10,
			);
	ring(out, f, [x, y + high - 0.01, z], [0, 0, 1], round, 0.005, IRON, {
		sides: 7,
		from: 0.1,
		to: Math.PI - 0.1,
	});
}
/** Something with a long handle that leans on the wall behind it: a broom, a shovel, a fork for hay. */
export function leaning(
	out: Built,
	f: Frame,
	[x, y, z]: V,
	what: "broom" | "shovel" | "fork" | "pick",
	lean = 0.05,
) {
	const [low, top]: [V, V] = [
		[x, y, z],
		[x + lean, y + 1.42, z - 0.24],
	];
	const at = (t: number): V => add(low, scale(sub(top, low), t));
	rod(out, f, at(0.1), top, 0.015, WOOD, { sides: 5, caps: true });
	if (what === "broom") {
		lathe(
			out,
			f,
			low,
			[
				[0.13, 0],
				[0.1, 0.16],
				[0.035, 0.36],
				[0.02, 0.4],
			],
			{ stuff: "straw", tint: [0.55, 0.46, 0.29], seed: 5 },
			8,
		);
	} else if (what === "shovel") {
		bar(out, f, at(0), at(0.2), 0.2, 0.012, IRON, [0, 0, 1]);
	} else if (what === "fork") {
		bar(
			out,
			f,
			add(at(0.2), [-0.1, 0, 0]),
			add(at(0.2), [0.1, 0, 0]),
			0.02,
			0.02,
			IRON,
		);
		for (const side of [-0.09, -0.03, 0.03, 0.09])
			rod(
				out,
				f,
				add(at(0), [side, 0, 0]),
				add(at(0.2), [side, 0, 0]),
				0.007,
				IRON,
				{ sides: 4 },
			);
	} else {
		const head = at(0.94);
		bar(
			out,
			f,
			add(head, [-0.27, -0.05, 0.02]),
			add(head, [0, 0.02, 0]),
			0.035,
			0.03,
			IRON,
		);
		bar(
			out,
			f,
			add(head, [0, 0.02, 0]),
			add(head, [0.27, -0.05, 0.02]),
			0.035,
			0.03,
			IRON,
		);
	}
}
/** A wheel of a wagon, its hub at the frame's place, looking along its z. */
export function wheel(out: Built, f: Frame, round: number, of: Of) {
	const sides = 16;
	ring(out, f, [0, 0, 0], [0, 0, 1], round - 0.03, 0.036, of, { sides });
	ring(out, f, [0, 0, 0], [0, 0, 1], round, 0.024, IRON, { sides });
	rod(out, f, [0, 0, -0.1], [0, 0, 0.12], 0.075, of, { sides: 8, caps: true });
	for (let k = 0; k < 10; k++) {
		const a = (k / 10) * Math.PI * 2 + 0.1;
		const [c, s] = [Math.cos(a), Math.sin(a)];
		rod(
			out,
			f,
			[c * 0.06, s * 0.06, 0],
			[c * (round - 0.05), s * (round - 0.05), 0],
			0.019,
			of,
			{ sides: 4 },
		);
	}
}
/** A heap of hay or straw. */
export function heap(
	out: Built,
	f: Frame,
	[x, y, z]: V,
	round: number,
	high: number,
) {
	lathe(
		out,
		f,
		[x, y, z],
		[
			[round * 1.12, 0],
			[round, high * 0.12],
			[round * 0.86, high * 0.42],
			[round * 0.55, high * 0.78],
			[round * 0.2, high * 0.97],
			[0.001, high],
		],
		{ stuff: "straw", tint: [0.54, 0.47, 0.34], seed: 41 },
		11,
	);
}
/** Split wood in a pile along x, its ends to the street. */
export function logs(
	out: Built,
	f: Frame,
	[x, y, z]: V,
	many: number,
	rows: number,
	chance: Chance,
) {
	const r = 0.075;
	for (let row = 0; row < rows; row++)
		for (let k = 0; k < many - (row % 2); k++) {
			const own = r * (0.82 + 0.18 * chance());
			const [px, py] = [
				x + (k - (many - 1 - (row % 2)) / 2) * r * 2.02,
				y + r + row * r * 1.76,
			];
			const off = 0.03 * (chance() - 0.5);
			rod(
				out,
				f,
				[px, py, z - 0.24 + off],
				[px, py, z + 0.24 + off],
				own,
				{ stuff: "old-wood", tint: [0.33, 0.26, 0.2], seed: k * 29 + row * 7 },
				{
					sides: 6,
					caps: { stuff: "old-wood", tint: [0.6, 0.47, 0.32], seed: k * 13 },
				},
			);
		}
}
/** A chair with a back of rails, before a table: it looks along `turn`. */
export function chair(out: Built, f: Frame, at: V, turn: number, of = WOOD) {
	const own = within(f, at, turn);
	for (const [x, z] of [
		[-0.18, 0.18],
		[0.18, 0.18],
		[-0.18, -0.18],
		[0.18, -0.18],
	] as const)
		bar(
			out,
			own,
			[x, 0, z],
			[x, z < 0 ? 0.92 : 0.44, z < 0 ? z - 0.04 : z],
			0.035,
			0.035,
			of,
			[0, 0, 1],
		);
	board(out, own, [-0.21, 0.44, -0.2], [0.21, 0.47, 0.21], of);
	for (const y of [0.62, 0.74, 0.86])
		board(out, own, [-0.17, y, -0.225], [0.17, y + 0.06, -0.205], of);
	bar(out, own, [-0.18, 0.2, 0.18], [0.18, 0.2, 0.18], 0.02, 0.02, of);
}
export function roundTable(out: Built, f: Frame, [x, y, z]: V, round: number) {
	lathe(
		out,
		f,
		[x, y, z],
		[
			[0.24, 0],
			[0.05, 0.07],
			[0.045, 0.7],
			[round, 0.71],
			[round, 0.745],
			[0.001, 0.745],
		],
		WOOD,
		12,
	);
}
/** Marks on a bill, in rows from `top` down: from the street one sees that there are words, and no more. */
export function lines(
	out: Built,
	f: Frame,
	[left, right]: P,
	top: number,
	z: number,
	rows: readonly number[],
	ink: Of,
) {
	let y = top;
	for (const high of rows) {
		if (high > 0)
			quad(
				out,
				f,
				[
					[left, y - high, z],
					[right, y - high, z],
					[right, y, z],
					[left, y, z],
				],
				ink,
			);
		y -= Math.abs(high) * 1.9;
	}
}
