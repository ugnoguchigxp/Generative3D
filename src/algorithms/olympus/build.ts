/** What the city is built of, and the orders of columns that its halls, porches and gates share. */
import {
	bar,
	board,
	type Built,
	type Frame,
	type Of,
	type P,
	sheet,
	within,
} from "../house/pieces";
import {
	footOf,
	headOf,
	type Order,
	orderOf,
	shaft,
} from "../landmark/columns";
import { slab } from "../landmark/kit";
import type { V } from "../vector";
import { type Yard, gilt, lies, roofing, stands, timber } from "./yard";
import { paintedBeams, paintedGable } from "./paint";

export const thickOf = (order: Order, high: number) =>
	high / orderOf[order].high;
/** A whole column on a floor: its foot, its shaft and its head. */
export function column(
	yard: Yard,
	f: Frame,
	[x, z]: P,
	order: Order,
	high: number,
	of: Of,
) {
	const own = orderOf[order];
	const d = thickOf(order, high);
	const at = within(f, [x, 0, z]);
	const [foot, head] = [own.foot * d, own.head * d];
	if (foot) footOf(yard, at, d, of);
	shaft(yard, at, [foot, high - head], [d, d * own.thin], own.flutes, of);
	headOf(yard, within(at, [0, high - head, 0]), order, d * own.thin, head, of);
}
/** How high the beams over columns are. */
export const overOf = (order: Order, high: number) =>
	orderOf[order].over * thickOf(order, high);
/**
 * The beams over a row of columns, from x0 to x1 along a frame, their feet at y: the outer side looks along +z. `ends`: how
 * far the cornice goes on past either end, to meet that of the next side.
 */
export function beams(
	yard: Yard,
	f: Frame,
	order: Order,
	d: number,
	[x0, x1]: P,
	y: number,
	of: Of,
	{ pitch = d * 2.5, ends = [0, 0] as P, inner = true } = {},
) {
	const { out, detail } = yard;
	const total = orderOf[order].over * d;
	const [a, b, half] = [total * 0.42, total * 0.8, d * 0.43];
	// (At a corner one side goes on to the other's face; what meets it there stops at its back.)
	const past = (end: number, z: number) => (end > 0 ? end * z : end * half);
	const lay = (low: number, high: number, z: number) =>
		board(
			out,
			f,
			[x0 - past(ends[0], z), y + low, -half],
			[x1 + past(ends[1], z), y + high, z],
			of,
			{
				laid: true,
				but: inner ? "" : "b",
			},
		);
	if (order === "doric") {
		lay(0, a * 0.9, half);
		lay(a * 0.9, a, half + d * 0.05);
		lay(a, b, half - d * 0.02);
		if (detail) {
			const many = Math.max(1, Math.round((x1 - x0) / (pitch / 2)));
			for (let k = 0; k <= many; k++) {
				const x = x0 + ((x1 - x0) * k) / many;
				const w = d * 0.24;
				const bars = detail > 1 ? 3 : 1;
				for (let n = 0; n < bars; n++)
					board(
						out,
						f,
						[x - w + (n * 2 * w) / bars + (n ? w * 0.08 : 0), y + a, 0],
						[x - w + ((n + 1) * 2 * w) / bars, y + b, half + d * 0.05],
						of,
						{ but: "bd" },
					);
			}
		}
	} else {
		lay(0, a * 0.33, half - d * 0.03);
		lay(a * 0.33, a * 0.68, half);
		lay(a * 0.68, a, half + d * 0.035);
		lay(a, b * 0.93, half - d * 0.03);
		lay(b * 0.93, b, half + d * 0.08);
		if (detail > 1) {
			const n = Math.round((x1 - x0) / (d * 0.44));
			const each = (x1 - x0) / n;
			for (let k = 0; k < n; k++)
				board(
					out,
					f,
					[x0 + each * (k + 0.25), y + b, half],
					[x0 + each * (k + 0.75), y + b + (total - b) * 0.36, half + d * 0.22],
					of,
					{ but: "bt" },
				);
		}
	}
	lay(b, b + (total - b) * 0.42, half + d * 0.08);
	const reach = half + d * 0.52;
	board(
		out,
		f,
		[x0 - past(ends[0], reach), y + b + (total - b) * 0.38, -half],
		[x1 + past(ends[1], reach), y + total, reach],
		of,
		{ laid: true },
	);
	paintedBeams(
		yard,
		f,
		order,
		d,
		[x0, x1],
		y,
		pitch,
		{ under: half + d * 0.08, edge: reach, past: ends[0] ? half : 0 },
		ends[0] < 0,
	);
	return { top: y + total, reach };
}
/** The three-cornered end of a roof, its foot at y, `half` to either side, looking along +z at `z`. */
export function pediment(
	yard: Yard,
	f: Frame,
	{
		y,
		half,
		pitch,
		z,
		d,
		of,
	}: { y: number; half: number; pitch: number; z: number; d: number; of: Of },
) {
	const { out } = yard;
	const peak = half * pitch;
	sheet(
		out,
		within(f, [0, y, 0]),
		[
			[-half, 0],
			[half, 0],
			[0, peak],
		],
		[],
		z,
		of,
	);
	for (const side of [1, -1])
		for (const [deep, high, lift] of [
			[0.42, 0.2, 0],
			[0.58, 0.13, 0.15],
		] as const)
			bar(
				out,
				f,
				[side * half, y + d * (lift + 0.05), z + (d * deep) / 2 - d * 0.2],
				[0, y + peak + d * (lift + 0.05), z + (d * deep) / 2 - d * 0.2],
				d * (deep + 0.4),
				d * high,
				of,
			);
	paintedGable(yard, f, [0, y, z], half * 2, peak);
	return y + peak;
}
/** A palmette: leaves that open like a hand. */
export function finial({ out, detail }: Yard, f: Frame, size: number, of: Of) {
	board(
		out,
		f,
		[-size * 0.24, -size * 0.1, -size * 0.14],
		[size * 0.24, size * 0.12, size * 0.14],
		of,
		{ but: "d" },
	);
	const many = detail ? 7 : 3;
	for (let k = 0; k < many; k++) {
		const a = (k / (many - 1) - 0.5) * Math.PI * 1.15;
		const long = size * (0.95 - 0.34 * Math.abs(k / (many - 1) - 0.5) * 2);
		const foot: V = [Math.sin(a) * size * 0.1, size * 0.1, 0];
		bar(
			out,
			f,
			foot,
			[Math.sin(a) * long * 0.8, size * 0.1 + Math.cos(a) * long, 0],
			size * 0.17,
			size * 0.1,
			of,
			[0, 0, 1],
		);
	}
}
/** Two slopes of marble tiles along z, from one end to the other. `inner`: so far to either side of the ridge it is open to the sky. */
export const covering = ({ dyes: { roof } }: Yard): Of => ({
	stuff: "clay",
	tint: roof,
	seed: 40,
});
export function roof(
	yard: Yard,
	f: Frame,
	half: number,
	[from, to]: P,
	y: number,
	pitch: number,
	{ thick = 0.18, inner = 0, under = timber } = {},
) {
	const { out } = yard;
	const top = y + (half - inner) * pitch;
	for (const side of [1, -1] as const) {
		const [p, q] = side > 0 ? [to, from] : [from, to];
		slab(
			out,
			f,
			[
				[side * half, y + thick, p],
				[side * half, y + thick, q],
				[side * inner, top + thick, q],
				[side * inner, top + thick, p],
			],
			thick,
			covering(yard),
			under,
		);
	}
	if (!inner)
		bar(
			out,
			f,
			[0, top + thick, from],
			[0, top + thick, to],
			0.34,
			0.22,
			gilt(yard, 0.4, roofing),
		);
	return top + thick;
}
/** Columns all round an oblong, with their beams: numbers across and along; the corners' among them. */
export function peristyle(
	yard: Yard,
	f: Frame,
	{
		nx,
		nz,
		apart,
		order,
		high,
		of,
	}: {
		nx: number;
		nz: number;
		apart: number;
		order: Order;
		high: number;
		of: Of;
	},
) {
	const [w, l] = [((nx - 1) * apart) / 2, ((nz - 1) * apart) / 2];
	for (let i = 0; i < nx; i++)
		for (let k = 0; k < nz; k++)
			if (!i || !k || i === nx - 1 || k === nz - 1) {
				const at: P = [i * apart - w, k * apart - l];
				column(yard, f, at, order, high, of);
				stands(yard, f, at, [
					thickOf(order, high) * 0.55,
					thickOf(order, high) * 0.55,
				]);
			}
	const d = thickOf(order, high);
	let over = { top: 0, reach: 0 };
	for (const turn of [0, 1, 2, 3]) {
		const front = turn % 2 === 0;
		const own = within(
			f,
			[
				turn === 1 ? w : turn === 3 ? -w : 0,
				0,
				turn === 0 ? l : turn === 2 ? -l : 0,
			],
			(turn * Math.PI) / 2,
		);
		const half = front ? w : l;
		over = beams(yard, own, order, d, [-half, half], high, of, {
			pitch: apart,
			ends: front ? [1, 1] : [-1, -1],
		});
	}
	return { w, l, d, ...over };
}
/** Steps all round an oblong floor, the lowest first; the floor is `high` over the ground. */
export function platform(
	yard: Yard,
	f: Frame,
	[x, z]: P,
	steps: number,
	high: number,
	tread: number,
	of: Of,
) {
	const { out } = yard;
	for (let i = 0; i < steps; i++) {
		const by = (steps - 1 - i) * tread;
		lies(yard, f, [0, 0], [x + by, z + by], ((i + 1) * high) / steps);
		board(
			out,
			f,
			[-x - by, (i * high) / steps - (i ? 0 : 0.2), -z - by],
			[x + by, ((i + 1) * high) / steps, z + by],
			of,
			{ but: "d", laid: true },
		);
	}
}
export type { Built, Order };
