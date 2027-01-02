/** By what one knows whose house it is: shields, a lyre, a loom, and a vine over its beams. */
import {
	type Frame,
	type Of,
	type P,
	bar,
	board,
	quad,
	turned,
	within,
} from "../house/pieces";
import { rounded, swept } from "../house/swept";
import { type V } from "../vector";
import { thrown, sidesOf } from "./furnish";
import { type Yard, pale, smoothStone, stands, timber } from "./yard";

/** Posts with beams over them, and a vine that has covered them. */
export function pergola(
	yard: Yard,
	f: Frame,
	[x, z]: P,
	[half, deep]: P,
	high = 2.7,
) {
	const { out, chance, detail } = yard;
	const [bays, rows] = [Math.max(1, Math.round((2 * half) / 2.6)), 2];
	for (let i = 0; i <= bays; i++)
		for (let k = 0; k < rows; k++) {
			const at: P = [x - half + (2 * half * i) / bays, z + (k ? deep : -deep)];
			thrown(
				yard,
				f,
				[at[0], 0, at[1]],
				[
					[0.2, 0],
					[0.2, 0.12],
					[0.15, 0.14],
					[0.13, high - 0.14],
					[0.19, high - 0.08],
					[0.19, high],
				],
				smoothStone(pale),
				14,
			);
			stands(yard, f, at, [0.2, 0.2]);
		}
	for (const side of [1, -1])
		board(
			out,
			f,
			[x - half - 0.4, high, z + side * deep - 0.08],
			[x + half + 0.4, high + 0.16, z + side * deep + 0.08],
			timber,
		);
	const slats = Math.round((2 * half) / 0.62);
	for (let k = 0; k <= slats; k++) {
		const at = x - half + (2 * half * k) / slats;
		board(
			out,
			f,
			[at - 0.04, high + 0.16, z - deep - 0.4],
			[at + 0.04, high + 0.25, z + deep + 0.4],
			timber,
		);
	}
	// Leaves lie on it in heaps, and hang from its edges with grapes among them.
	const many = Math.round(half * deep * (detail ? 9 : 4));
	for (let k = 0; k < many; k++) {
		const [a, b, c, d] = [chance(), chance(), chance(), chance()];
		const at: V = [
			x + (a * 2 - 1) * (half + 0.2),
			high + 0.26 + 0.14 * c,
			z + (b * 2 - 1) * (deep + 0.25),
		];
		const r = 0.34 + 0.3 * d;
		thrown(
			yard,
			f,
			at,
			[
				[r * 0.7, -0.08],
				[r, 0.03],
				[r * 0.6, 0.15],
				[0.01, 0.2],
			],
			{
				stuff: "leaves",
				tint: [0.29 + 0.07 * c, 0.34 + 0.05 * d, 0.2],
				seed: 2 * Math.floor(120 * c),
			},
			9,
		);
		if (detail && c > 0.6) {
			const y = high - 0.05;
			thrown(
				yard,
				f,
				[at[0], y - 0.26, at[2]],
				[
					[0.02, 0],
					[0.06, 0.07],
					[0.085, 0.18],
					[0.05, 0.25],
				],
				{ stuff: "clay", tint: [0.32, 0.23, 0.31] },
				9,
			);
		}
	}
}
/** A round shield with a boss, facing +z. */
export function shield(yard: Yard, f: Frame, r: number, of: Of, boss: Of) {
	const sides = sidesOf(yard, 28);
	const facing: Frame = {
		at: f.at,
		x: f.x,
		y: f.z,
		z: [-f.y[0], -f.y[1], -f.y[2]],
	};
	turned(
		yard.out,
		facing,
		[0, 0, 0],
		[
			[r, -0.03],
			[r, 0.03],
			[r * 0.9, 0.05],
			[r * 0.86, 0.035],
			[r * 0.6, 0.12],
			[r * 0.24, 0.16],
		],
		of,
		sides,
	);
	turned(
		yard.out,
		facing,
		[0, 0, 0],
		[
			[r * 0.24, 0.16],
			[r * 0.2, 0.21],
			[0.01, 0.24],
		],
		boss,
		sides,
	);
}
/** The lyre: two arms that open like horns, a bar over them, and its strings. */
export function lyre(yard: Yard, f: Frame, high: number, of: Of) {
	const { out, detail } = yard;
	const w = high * 0.3;
	thrown(
		yard,
		f,
		[0, 0, 0],
		[
			[w * 0.62, 0],
			[w * 0.95, high * 0.07],
			[w * 0.9, high * 0.24],
			[w * 0.55, high * 0.33],
			[0.01, high * 0.35],
		],
		of,
		18,
	);
	for (const side of [1, -1])
		swept(
			out,
			f,
			Array.from({ length: 11 }, (_, k): V => {
				const t = k / 10;
				return [
					side * w * (0.66 + 0.62 * Math.sin(t * 2.5) - 0.24 * t),
					high * (0.22 + 0.78 * t),
					0,
				];
			}),
			rounded(high * 0.055, detail > 1 ? 8 : 5),
			of,
			{ right: [0, 0, 1], smooth: true },
		);
	bar(
		out,
		f,
		[-w * 0.98, high * 0.88, 0],
		[w * 0.98, high * 0.88, 0],
		high * 0.045,
		high * 0.045,
		of,
	);
	if (detail)
		for (let k = 0; k < 7; k++)
			bar(
				out,
				f,
				[(k / 6 - 0.5) * w * 0.7, high * 0.3, high * 0.03],
				[(k / 6 - 0.5) * w * 0.9, high * 0.88, 0],
				high * 0.008,
				high * 0.008,
				of,
			);
}
/** An upright loom, with a cloth half made on it and the weights that hold its threads. */
export function loom(yard: Yard, f: Frame, [x, z]: P, wide = 1.7, high = 2.1) {
	const { out, detail } = yard;
	const own = within(f, [x, 0, z]);
	for (const side of [1, -1])
		bar(
			out,
			own,
			[side * wide * 0.5, 0, 0.32],
			[side * wide * 0.5, high, -0.06],
			0.1,
			0.08,
			timber,
			[1, 0, 0],
		);
	bar(
		out,
		own,
		[-wide * 0.62, high - 0.05, -0.05],
		[wide * 0.62, high - 0.05, -0.05],
		0.11,
		0.11,
		timber,
	);
	bar(
		out,
		own,
		[-wide * 0.56, 0.62, 0.24],
		[wide * 0.56, 0.62, 0.24],
		0.06,
		0.06,
		timber,
	);
	const at = (y: number) => 0.03 + 0.3 * (1 - y / high) * 0.92;
	const cloth: Of = { stuff: "cloth", tint: [0.56, 0.47, 0.44], seed: 31 };
	const [low, w] = [high * 0.52, wide * 0.42];
	quad(
		out,
		own,
		[
			[-w, low, at(low)],
			[w, low, at(low)],
			[w, high - 0.1, at(high - 0.1)],
			[-w, high - 0.1, at(high - 0.1)],
		],
		cloth,
	);
	quad(
		out,
		own,
		[
			[w, low, at(low) - 0.012],
			[-w, low, at(low) - 0.012],
			[-w, high - 0.1, at(high - 0.1) - 0.012],
			[w, high - 0.1, at(high - 0.1) - 0.012],
		],
		cloth,
	);
	const threads = detail > 1 ? 26 : 9;
	for (let k = 0; k <= threads; k++) {
		const tx = -w + (2 * w * k) / threads;
		bar(out, own, [tx, 0.2, at(0.2)], [tx, low, at(low)], 0.012, 0.008, {
			stuff: "cloth",
			tint: [0.68, 0.64, 0.56],
		});
		if (detail && k % 2 === 0)
			thrown(
				yard,
				own,
				[tx, 0.12, at(0.12)],
				[
					[0.03, 0],
					[0.045, 0.05],
					[0.015, 0.1],
				],
				{ stuff: "clay", tint: [0.55, 0.42, 0.33] },
				7,
			);
	}
	stands(yard, f, [x, z + 0.12], [wide * 0.6, 0.35]);
}
