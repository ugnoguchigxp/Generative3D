/** What stands about in the city: seats, basins, braziers, altars, jars, walls, beds of flowers, and the signs of each god. */
import {
	type Frame,
	type Of,
	type P,
	bar,
	board,
	point,
	quad,
	sheet,
	turned,
	within,
} from "../house/pieces";
import { rounded, swept } from "../house/swept";
import { type V } from "../vector";
import {
	type PlantName,
	type Yard,
	ashlar,
	bronze,
	burns,
	darker,
	gilt,
	gold,
	grey,
	lies,
	marble,
	metal,
	pale,
	roofing,
	smoothStone,
	stands,
} from "./yard";

export const water: Of = { stuff: "water", tint: [0.5, 0.56, 0.57] };
export const soil: Of = { stuff: "earth", tint: [0.36, 0.31, 0.25] };
const embers: Of = { stuff: "embers", tint: [0.3, 0.2, 0.15] };
export const sidesOf = ({ detail }: Yard, near = 24) =>
	detail > 1
		? near
		: detail
			? Math.ceil(near * 0.6)
			: Math.max(6, Math.ceil(near * 0.36));

/** What is turned on a wheel: radii and heights, from its foot up. */
export const thrown = (
	yard: Yard,
	f: Frame,
	at: V,
	rows: readonly P[],
	of: Of,
	near = 24,
) => turned(yard.out, f, at, rows, of, sidesOf(yard, near));
/** Flat and round, facing up. */
export const disc = (
	yard: Yard,
	f: Frame,
	[x, y, z]: V,
	r: number,
	of: Of,
	near = 24,
) =>
	thrown(
		yard,
		f,
		[x, y, z],
		[
			[r, 0],
			[0.001, 0.001],
		],
		of,
		near,
	);
/** A flat ring in a floor, a hair over it. */
export function ring(
	{ out, detail }: Yard,
	f: Frame,
	[x, y, z]: V,
	[r0, r1]: P,
	of: Of,
) {
	const many = detail > 1 ? 72 : 36;
	const at = (r: number, k: number): V => {
		const a = (k / many) * Math.PI * 2;
		return [x + r * Math.sin(a), y, z + r * Math.cos(a)];
	};
	for (let k = 0; k < many; k++)
		quad(out, f, [at(r0, k), at(r1, k), at(r1, k + 1), at(r0, k + 1)], of);
}
export function bench(
	yard: Yard,
	f: Frame,
	[x, z]: P,
	long: number,
	of: Of = smoothStone(marble),
) {
	const { out } = yard;
	board(
		out,
		f,
		[x - long / 2, 0.36, z - 0.24],
		[x + long / 2, 0.47, z + 0.24],
		of,
	);
	const many = Math.max(2, Math.round(long / 1.7) + 1);
	for (let k = 0; k < many; k++) {
		const at = x - long / 2 + 0.24 + ((long - 0.48) * k) / (many - 1);
		board(out, f, [at - 0.09, 0, z - 0.18], [at + 0.09, 0.36, z + 0.18], of, {
			but: "td",
		});
	}
	stands(yard, f, [x, z], [long / 2, 0.24]);
}
/** An oblong basin with a rim to sit on, full of water. */
export function basin(
	yard: Yard,
	f: Frame,
	[x, z]: P,
	[half, deep]: P,
	high = 0.42,
	rim = 0.32,
) {
	const { out } = yard;
	const [stone, top] = [ashlar(pale, 60), smoothStone(marble)];
	for (const [a, b] of [
		[
			[-half, -deep],
			[half, -deep + rim],
		],
		[
			[-half, deep - rim],
			[half, deep],
		],
		[
			[-half, -deep + rim],
			[-half + rim, deep - rim],
		],
		[
			[half - rim, -deep + rim],
			[half, deep - rim],
		],
	] as const) {
		board(
			out,
			f,
			[x + a[0], 0, z + a[1]],
			[x + b[0], high - 0.07, z + b[1]],
			stone,
			{ but: "td", laid: true },
		);
		board(
			out,
			f,
			[x + a[0] - 0.03, high - 0.07, z + a[1] - 0.03],
			[x + b[0] + 0.03, high, z + b[1] + 0.03],
			top,
			{ laid: true },
		);
	}
	board(
		out,
		f,
		[x - half + rim, 0, z - deep + rim],
		[x + half - rim, high - 0.13, z + deep - rim],
		water,
		{ but: "dfblr" },
	);
	stands(yard, f, [x, z], [half, deep]);
}
export function roundBasin(
	yard: Yard,
	f: Frame,
	[x, z]: P,
	r: number,
	high = 0.4,
	stem = 0,
) {
	const stone = smoothStone(marble);
	if (stem)
		thrown(
			yard,
			f,
			[x, 0, z],
			[
				[r * 0.42, 0],
				[r * 0.42, 0.08],
				[r * 0.2, 0.2],
				[r * 0.16, stem * 0.7],
				[r * 0.3, stem],
			],
			stone,
		);
	const y = stem;
	thrown(
		yard,
		f,
		[x, y, z],
		stem
			? [
					[r * 0.3, 0],
					[r * 0.75, high * 0.35],
					[r, high * 0.9],
					[r * 1.03, high],
					[r * 0.93, high],
					[r * 0.9, high * 0.75],
				]
			: [
					[r, 0],
					[r, high - 0.08],
					[r + 0.05, high - 0.08],
					[r + 0.05, high],
					[r - 0.28, high],
					[r - 0.28, high - 0.2],
				],
		stone,
		32,
	);
	disc(yard, f, [x, y + high - 0.1, z], stem ? r * 0.94 : r - 0.27, water, 32);
	stands(yard, f, [x, z], [r, r]);
}
/** A wheel with spokes, standing, its axle along z. */
export function wheel({ out, detail }: Yard, f: Frame, r: number, of: Of) {
	const many = detail > 1 ? 18 : 10;
	const rim = Array.from({ length: many + 1 }, (_, k): V => {
		const a = (k / many) * Math.PI * 2;
		return [Math.cos(a) * r * 0.88, Math.sin(a) * r * 0.88, 0];
	});
	swept(out, f, rim, rounded(r * 0.24, detail > 1 ? 6 : 4), of, {
		right: [0, 0, 1],
	});
	for (let k = 0; k < 4; k++) {
		const a = (k / 4) * Math.PI;
		const [c, s] = [Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85];
		bar(out, f, [-c, -s, 0], [c, s, 0], r * 0.13, r * 0.1, of, [0, 0, 1]);
	}
}
/** A bowl of fire on three legs. With wheels it goes about by itself, as those that Hephaestus made. */
export function tripod(
	yard: Yard,
	f: Frame,
	[x, z]: P,
	high: number,
	{ wheels = false, fire = true } = {},
) {
	const { out, detail } = yard;
	const own = within(f, [x, 0, z]);
	const of = gilt(yard, 0.35, metal(bronze));
	const r = high * 0.27;
	const foot = wheels ? high * 0.11 : 0;
	for (let k = 0; k < 3; k++) {
		const a = (k / 3) * Math.PI * 2 + 0.4;
		const [s, c] = [Math.sin(a), Math.cos(a)];
		const out_ = r * 1.18;
		bar(
			out,
			own,
			[s * out_, foot, c * out_],
			[s * r * 0.9, high * 0.8, c * r * 0.9],
			0.055 * high,
			0.04 * high,
			of,
			[c, 0, -s],
		);
		if (detail) {
			// A ring to take it by, over each leg.
			const [w, g] = [r * 0.3, gilt(yard, 0.15, of)];
			const loop = Array.from({ length: 9 }, (_, i): V => {
				const t = (i / 8) * Math.PI;
				return [
					s * r + c * w * Math.cos(t),
					high * 0.98 + w * Math.sin(t) * 1.3,
					c * r - s * w * Math.cos(t),
				];
			});
			swept(out, own, loop, rounded(0.03 * high, detail > 1 ? 6 : 4), g, {
				right: [s, 0, c],
			});
			// And from leg to leg a stay.
			const b = a + (Math.PI * 2) / 3;
			const at = (q: number): V => [
				Math.sin(q) * out_ * 0.9,
				high * 0.34,
				Math.cos(q) * out_ * 0.9,
			];
			bar(out, own, at(a), at(b), 0.02 * high, 0.02 * high, of);
		}
		if (wheels)
			wheel(
				yard,
				within(own, [s * out_, foot, c * out_], a + Math.PI / 2),
				foot,
				gilt(yard, 0, metal(gold)),
			);
	}
	thrown(
		yard,
		own,
		[0, high * 0.68, 0],
		[
			[0.01, 0],
			[r * 0.5, high * 0.03],
			[r * 0.9, high * 0.14],
			[r, high * 0.27],
			[r * 1.06, high * 0.29],
			[r * 0.95, high * 0.3],
			[r * 0.86, high * 0.2],
		],
		of,
	);
	disc(
		yard,
		own,
		[0, high * 0.68 + high * 0.21, 0],
		r * 0.88,
		fire ? embers : darker(of, 0.5),
	);
	if (fire) burns(yard, own, [0, high * 0.89, 0], high * 0.5);
	stands(yard, f, [x, z], [r * 1.2, r * 1.2]);
}
/** A jar with two handles. */
export function jar(
	yard: Yard,
	f: Frame,
	[x, y, z]: V,
	high: number,
	tint: Of["tint"] = [0.56, 0.41, 0.31],
) {
	const of: Of = { stuff: "clay", tint };
	const own = within(f, [x, y, z]);
	const r = high * 0.3;
	thrown(
		yard,
		own,
		[0, 0, 0],
		[
			[r * 0.42, 0],
			[r * 0.36, 0.05 * high],
			[r * 0.86, 0.36 * high],
			[r, 0.56 * high],
			[r * 0.82, 0.72 * high],
			[r * 0.38, 0.8 * high],
			[r * 0.34, 0.93 * high],
			[r * 0.52, high],
			[r * 0.4, high],
			[r * 0.3, high * 0.9],
		],
		of,
		18,
	);
	if (!yard.detail) return;
	for (const side of [1, -1])
		swept(
			yard.out,
			own,
			[
				[side * r * 0.36, high * 0.9, 0],
				[side * r * 0.86, high * 0.92, 0],
				[side * r * 0.95, high * 0.78, 0],
				[side * r * 0.78, high * 0.68, 0],
			],
			rounded(high * 0.045, 5),
			of,
			{ right: [0, 0, 1], smooth: true },
		);
}
/** A garden wall with tiles on it, along x from x0 to x1, its outer face at z and its foot on the floor. */
export function wall(
	yard: Yard,
	f: Frame,
	[x0, x1]: P,
	z: number,
	high: number,
	thick = 0.4,
) {
	const { out } = yard;
	board(out, f, [x0, 0, z - thick], [x1, high, z], ashlar(pale, 80), {
		but: "td",
		laid: true,
	});
	board(
		out,
		f,
		[x0 - 0.05, high, z - thick - 0.05],
		[x1 + 0.05, high + 0.09, z + 0.05],
		smoothStone(marble),
		{ laid: true },
	);
	board(
		out,
		f,
		[x0 - 0.02, high + 0.09, z - thick * 0.75],
		[x1 + 0.02, high + 0.2, z - thick * 0.25],
		roofing,
		{ but: "d" },
	);
	stands(yard, f, [(x0 + x1) / 2, z - thick / 2], [(x1 - x0) / 2, thick / 2]);
}
/** A bed edged with stone, with its soil and what grows in it. */
export function bed(
	yard: Yard,
	f: Frame,
	[x, z]: P,
	[half, deep]: P,
	names: readonly (readonly [PlantName, number])[],
	{ high = 0.2, each = 0.42 } = {},
) {
	const { out, chance, green } = yard;
	const edge = smoothStone(pale);
	for (const [a, b] of [
		[
			[-half, -deep],
			[half, -deep + 0.14],
		],
		[
			[-half, deep - 0.14],
			[half, deep],
		],
		[
			[-half, -deep + 0.14],
			[-half + 0.14, deep - 0.14],
		],
		[
			[half - 0.14, -deep + 0.14],
			[half, deep - 0.14],
		],
	] as const)
		board(out, f, [x + a[0], 0, z + a[1]], [x + b[0], high, z + b[1]], edge, {
			but: "d",
		});
	board(
		out,
		f,
		[x - half + 0.14, 0, z - deep + 0.14],
		[x + half - 0.14, high - 0.05, z + deep - 0.14],
		soil,
		{ but: "dfblr" },
	);
	stands(yard, f, [x, z], [half, deep]);
	const total = names.reduce((sum, [, much]) => sum + much, 0);
	const [w, d] = [half - 0.24, deep - 0.24];
	const step = each / Math.sqrt(green);
	const [nx, nz] = [
		Math.max(1, Math.round((2 * w) / step)),
		Math.max(1, Math.round((2 * d) / step)),
	];
	for (let i = 0; i < nx; i++)
		for (let k = 0; k < nz; k++) {
			const [a, b, pick, size] = [chance(), chance(), chance(), chance()];
			let left = pick * total;
			const name =
				names.find(([, much]) => (left -= much) < 0)?.[0] ?? names[0]![0];
			const at = point(f, [
				x - w + ((i + 0.15 + 0.7 * a) * 2 * w) / nx,
				high - 0.07,
				z - d + ((k + 0.15 + 0.7 * b) * 2 * d) / nz,
			]);
			yard.puts.plants.push({ name, at, size: 0.34 + 0.24 * size });
		}
}
/** A low floor of stone that one steps on to, `high` over the ground. */
export function dais(
	yard: Yard,
	f: Frame,
	[x, z]: P,
	[half, deep]: P,
	steps: number,
	of: Of = smoothStone(marble),
) {
	const { out } = yard;
	for (let i = 0; i < steps; i++) {
		const by = (steps - 1 - i) * 0.34;
		board(
			out,
			f,
			[x - half - by, i * 0.14 - (i ? 0 : 0.1), z - deep - by],
			[x + half + by, (i + 1) * 0.14, z + deep + by],
			of,
			{ but: "d", laid: true },
		);
		lies(yard, f, [x, z], [half + by, deep + by], (i + 1) * 0.14);
	}
	return steps * 0.14;
}
/** A three-cornered or many-cornered plate, upright and facing +z, with the other side to it. */
export function plate(
	{ out }: Yard,
	f: Frame,
	outline: readonly P[],
	thick: number,
	of: Of,
) {
	sheet(out, f, outline, [], thick / 2, of);
	sheet(
		out,
		within(f, [0, 0, 0], Math.PI),
		outline.map(([x, y]): P => [-x, y]).reverse(),
		[],
		thick / 2,
		of,
	);
	outline.forEach(([x, y], i) => {
		const [u, v] = outline[(i + 1) % outline.length]!;
		quad(
			out,
			f,
			[
				[u, v, thick / 2],
				[x, y, thick / 2],
				[x, y, -thick / 2],
				[u, v, -thick / 2],
			],
			of,
		);
	});
}
export { embers };
export const block = (
	yard: Yard,
	f: Frame,
	low: V,
	high: V,
	of: Of = ashlar(grey, 20),
) => {
	board(yard.out, f, low, high, of, { but: "d", laid: true });
	stands(
		yard,
		f,
		[(low[0] + high[0]) / 2, (low[2] + high[2]) / 2],
		[(high[0] - low[0]) / 2, (high[2] - low[2]) / 2],
	);
};
