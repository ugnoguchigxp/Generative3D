/** Columns of the ancient world: how thick each is for its height, how it is fluted, and what it carries. */
import {
	board,
	corner,
	turned,
	within,
	type Frame,
	type Of,
	type P,
} from "../house/pieces";
import { oblong, rounded, swept } from "../house/swept";
import { unit, type V } from "../vector";
import type { Work } from "./kit";

export const orders = ["doric", "ionic", "corinthian"] as const;
export type Order = (typeof orders)[number];
/** Heights in thicknesses at the foot: of the column, of its head, of its foot and of the beams over it; and how thin it is on top. */
export const orderOf = {
	doric: { high: 5.6, head: 0.46, foot: 0, over: 1.75, thin: 0.78, flutes: 20 },
	ionic: { high: 9, head: 0.5, foot: 0.5, over: 2, thin: 0.84, flutes: 24 },
	corinthian: {
		high: 10,
		head: 1.14,
		foot: 0.5,
		over: 2.2,
		thin: 0.86,
		flutes: 24,
	},
} as const satisfies Record<Order, Record<string, number>>;

/** A shaft that is hollowed all round, a little fuller than a straight line between its ends. */
export function shaft(
	{ out, detail }: Work,
	f: Frame,
	[low, high]: P,
	[wide, thin]: P,
	flutes: number,
	of: Of,
	broken = 0,
) {
	const radius = (t: number) =>
		(wide + (thin - wide) * t + wide * 0.035 * Math.sin(t * Math.PI)) / 2;
	const rows = detail > 1 ? 5 : 3;
	if (!detail || !flutes) {
		turned(
			out,
			f,
			[0, low, 0],
			Array.from({ length: rows + 1 }, (_, i): P => {
				const t = i / rows;
				return [radius(t), (high - low) * t];
			}),
			of,
			detail ? 20 : 10,
		);
	} else {
		// Between two edges the hollow has one or two faces to a side of its middle.
		const cuts = detail > 1 ? 4 : 2;
		const many = flutes * cuts;
		const hollow = (k: number) => {
			const t = (k % cuts) / cuts;
			return 1 - 0.075 * Math.sin(t * Math.PI);
		};
		for (let k = 0; k < many; k++) {
			const [a, b] = [k, k + 1].map((i) => (i / many) * Math.PI * 2) as [
				number,
				number,
			];
			const [ra, rb] = [hollow(k), hollow(k + 1)];
			// (Square to the line between the two, away from the middle.)
			const across: V = [
				Math.cos(a) * ra - Math.cos(b) * rb,
				0,
				Math.sin(b) * rb - Math.sin(a) * ra,
			];
			const n = unit(across);
			const first = out.position.length / 3;
			for (let i = 0; i <= rows; i++) {
				const t = i / rows;
				const r = radius(t);
				const y = low + (high - low) * t;
				for (const [angle, own, g] of [
					[a, ra, k],
					[b, rb, k + 1],
				] as const)
					corner(
						out,
						f,
						[Math.sin(angle) * own * r, y, Math.cos(angle) * own * r],
						n,
						of,
						[(g / many) * wide * Math.PI, y],
						own < 0.99 ? 0.72 : 1,
					);
				if (!i) continue;
				const v = first + i * 2;
				out.index.push(v - 2, v - 1, v + 1, v - 2, v + 1, v);
			}
		}
	}
	if (!broken) return;
	// Where it has broken off: rough, and higher on one side.
	const sides = 10;
	const r = radius(1) * 0.97;
	const middle = corner(
		out,
		f,
		[0, high + broken * 0.2, 0],
		[0, 1, 0],
		of,
		[0, 0],
	);
	const ring = Array.from({ length: sides }, (_, k) => {
		const a = (k / sides) * Math.PI * 2;
		const up = broken * (0.5 + 0.5 * Math.sin(a * 2 + low + k * 1.7));
		const at: P = [Math.sin(a) * r, Math.cos(a) * r];
		return [
			corner(out, f, [at[0], high + up, at[1]], [0, 1, 0], of, at),
			corner(out, f, [at[0], high + up, at[1]], unit([at[0], 0, at[1]]), of, [
				a * r,
				high + up,
			]),
			corner(out, f, [at[0], high - 0.05, at[1]], unit([at[0], 0, at[1]]), of, [
				a * r,
				high - 0.05,
			]),
		] as const;
	});
	ring.forEach((own, k) => {
		const next = ring[(k + 1) % sides]!;
		out.index.push(middle, own[0], next[0]);
		out.index.push(own[2], next[2], next[1], own[2], next[1], own[1]);
	});
}
/** The round foot that a column has, all but the doric one, on its square stone. */
export function footOf({ out, detail }: Work, f: Frame, d: number, of: Of) {
	const h = d * 0.5;
	board(out, f, [-d * 0.69, 0, -d * 0.69], [d * 0.69, h * 0.3, d * 0.69], of, {
		but: "d",
	});
	turned(
		out,
		f,
		[0, h * 0.3, 0],
		(
			[
				[0.66, 0],
				[0.69, 0.1],
				[0.66, 0.21],
				[0.57, 0.24],
				[0.55, 0.36],
				[0.59, 0.42],
				[0.61, 0.52],
				[0.58, 0.63],
				[0.5, 0.7],
			] as const
		).map(([r, y]): P => [r * d, y * h]),
		of,
		detail ? 20 : 10,
	);
}
/** A line that winds in on itself, about a middle, in the plane across z. */
const winding = (
	[x, y, z]: V,
	radius: number,
	way: 1 | -1,
	turns: number,
	steps: number,
): V[] =>
	Array.from({ length: steps + 1 }, (_, k): V => {
		const t = k / steps;
		const a = t * turns * Math.PI * 2;
		const r = radius * (1 - 0.78 * t);
		return [x + way * Math.sin(a) * r, y + Math.cos(a) * r, z];
	});
/** What sits on top of the shaft, `high` metres with its foot at y = 0; `d` is the shaft's thickness there. */
export function headOf(
	{ out, detail }: Work,
	f: Frame,
	order: Order,
	d: number,
	high: number,
	of: Of,
) {
	const sides = detail ? 20 : 10;
	if (order === "doric") {
		const wide = d * 0.74;
		turned(
			out,
			f,
			[0, 0, 0],
			[
				[d * 0.5, 0],
				[d * 0.52, high * 0.1],
				[d * 0.62, high * 0.32],
				[d * 0.7, high * 0.46],
				[d * 0.69, high * 0.54],
			],
			of,
			sides,
		);
		board(out, f, [-wide, high * 0.53, -wide], [wide, high, wide], of, {});
		return;
	}
	if (order === "ionic") {
		const [r, x, y] = [d * 0.31, d * 0.47, high * 0.42];
		turned(
			out,
			f,
			[0, 0, 0],
			[
				[d * 0.5, 0],
				[d * 0.53, high * 0.12],
				[d * 0.62, high * 0.44],
				[d * 0.6, high * 0.6],
			],
			of,
			sides,
		);
		// A scroll on either side, rolled along z, narrower in its middle.
		for (const side of [-1, 1] as const) {
			swept(
				out,
				f,
				[-0.56, -0.2, 0, 0.2, 0.56].map((z): V => [side * x, y, z * d]),
				rounded(r * 2, detail ? 14 : 8),
				of,
				{
					smooth: true,
					ends: true,
					taper: (t) => {
						const k = 1 - 0.28 * Math.sin(t * Math.PI);
						return [k, k];
					},
				},
			);
			if (detail > 1)
				for (const face of [-1, 1] as const)
					swept(
						out,
						f,
						winding([side * x, y, face * d * 0.57], r * 0.92, side, 2, 22),
						oblong(d * 0.05, d * 0.05),
						of,
						{ up: [0, 0, 1], taper: (t) => [1 - 0.55 * t, 1] },
					);
		}
		board(out, f, [-x, y + r * 0.45, -d * 0.54], [x, y + r, d * 0.54], of, {});
		board(
			out,
			f,
			[-d * 0.64, y + r, -d * 0.6],
			[d * 0.64, high, d * 0.6],
			of,
			{},
		);
		return;
	}
	const bell = high * 0.86;
	const radius = (t: number) => d * (0.46 + 0.2 * t ** 2.4);
	turned(
		out,
		f,
		[0, 0, 0],
		[0, 0.3, 0.6, 0.85, 1].map((t): P => [radius(t), bell * t]),
		of,
		detail ? 16 : 8,
	);
	// Two rows of leaves that bend out at their tips, and a stalk to each corner.
	const leaf = (angle: number, low: number, tip: number, wide: number) => {
		const own = within(f, [0, 0, 0], angle);
		const line = (detail > 1 ? [0, 0.35, 0.68, 0.9, 1, 0.93] : [0, 0.6, 1]).map(
			(t, i, all): V => {
				const last = i / (all.length - 1);
				return [
					0,
					low + (tip - low) * t,
					radius(low / bell) + d * (0.035 + 0.16 * last ** 3),
				];
			},
		);
		swept(out, own, line, oblong(wide, d * 0.05), of, {
			right: [1, 0, 0],
			taper: (t) => [t < 0.6 ? 0.8 + 0.4 * t : 1.04 - (t - 0.6) * 1.5, 1],
		});
	};
	if (detail)
		for (let k = 0; k < 8; k++) {
			leaf((k / 8) * Math.PI * 2, 0, bell * 0.42, d * 0.36);
			leaf(((k + 0.5) / 8) * Math.PI * 2, bell * 0.06, bell * 0.72, d * 0.34);
		}
	for (let k = 0; k < 4; k++) {
		const own = within(f, [0, 0, 0], ((k + 0.5) / 4) * Math.PI * 2);
		swept(
			out,
			own,
			(
				[
					[0.5, 0.6],
					[0.6, 0.86],
					[0.78, 0.98],
					[0.87, 0.9],
					[0.8, 0.82],
				] as const
			).map(([z, y]): V => [0, bell * y, d * z]),
			oblong(d * 0.12, d * 0.07),
			of,
			{ right: [1, 0, 0], ends: true },
		);
	}
	const w = d * 0.68;
	board(out, f, [-w, bell, -w], [w, high, w], of, {});
}
