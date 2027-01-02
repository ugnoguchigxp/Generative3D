/** The one great ship in the harbour: a trireme, long, low and narrow, its bow along +z and the water at y = 0. */
import { bar, board, quad, turned } from "../house/pieces";
import { mix, smooth, type V } from "../vector";
import { strip } from "./goods";
import {
	BLACK,
	BRONZE,
	type Built,
	cloth,
	type Frame,
	metal,
	type Of,
	plate,
	type Rgb,
	timber,
} from "./kit";

const LONG = 34;
const HALF = 2.15;
const PITCH: Of = { stuff: "timber", tint: [0.2, 0.185, 0.17], seed: 3 };
const PAINT: Of = { stuff: "timber", tint: [0.5, 0.3, 0.245], seed: 9 };
const DECK: Of = { stuff: "planks", tint: [0.52, 0.42, 0.31] };
const PALE: Of = { stuff: "timber", tint: [0.62, 0.55, 0.44], seed: 5 };

/** Along it, 0 at the stern to 1 at the bow: how broad it is, where its keel lies and how high its side goes. */
const broad = (t: number) =>
	HALF *
	Math.min(
		1,
		(1 - (1 - Math.min(1, t / 0.3)) ** 2.4) *
			(1 - Math.max(0, (t - 0.66) / 0.34) ** 2.2) +
			0.02,
	);
const keel = (t: number) =>
	-0.95 +
	1.9 * Math.max(0, (0.14 - t) / 0.14) ** 2 +
	0.5 * Math.max(0, (t - 0.93) / 0.07) ** 2;
const rail = (t: number) =>
	1.85 +
	1.5 * Math.max(0, (0.18 - t) / 0.18) ** 2 +
	0.75 * Math.max(0, (t - 0.86) / 0.14) ** 2;
const at = (t: number) => (t - 0.5) * LONG;

export function trireme(out: Built, f: Frame, fine: boolean) {
	const many = fine ? 40 : 18;
	/** Its skin from the keel up: how far out, and how high, as parts of it; and what each strake is painted. */
	const ribs: readonly (readonly [out: number, up: number, of?: Of])[] = [
		[0.03, 0],
		[0.62, 0.1, PITCH],
		[0.9, 0.3, PITCH],
		[0.98, 0.5, PITCH],
		[1, 0.62, PAINT],
		[1.03, 0.68, PALE],
		[1.03, 0.92, PITCH],
		[1.09, 0.94, PAINT],
		[1.09, 1, PAINT],
	];
	const on = (t: number, k: number, s: number): V => {
		const [o, u] = ribs[k]!;
		return [s * Math.max(0.05, broad(t) * o), mix(keel(t), rail(t), u), at(t)];
	};
	for (let i = 0; i < many; i++) {
		const [a, b] = [i / many, (i + 1) / many];
		for (let k = 1; k < ribs.length; k++)
			for (const s of [-1, 1]) {
				const four: [V, V, V, V] = [
					on(b, k - 1, s),
					on(a, k - 1, s),
					on(a, k, s),
					on(b, k, s),
				];
				quad(
					out,
					f,
					s > 0 ? four : [four[1], four[0], four[3], four[2]],
					ribs[k]![2]!,
					{ from: [0, k] },
				);
			}
		// The deck, a little under the rail; and the rail's inner side.
		const y = (t: number) => rail(t) - 0.38;
		const w = (t: number) => Math.max(0.05, broad(t));
		quad(
			out,
			f,
			[
				[-w(a), y(a), at(a)],
				[w(a), y(a), at(a)],
				[w(b), y(b), at(b)],
				[-w(b), y(b), at(b)],
			].toReversed() as unknown as [V, V, V, V],
			DECK,
		);
		for (const s of [-1, 1])
			quad(
				out,
				f,
				[
					[s * w(a), y(a), at(a)],
					[s * w(b), y(b), at(b)],
					[s * w(b), rail(b), at(b)],
					[s * w(a), rail(a), at(a)],
				],
				PAINT,
			);
	}
	// The boxes along its sides that the upper oars go out from, and the oars, held clear of the water.
	for (const s of [-1, 1]) {
		const [z0, z1] = [at(0.17), at(0.83)];
		board(
			out,
			f,
			[Math.min(s * 2.1, s * 2.65), 1.2, z0],
			[Math.max(s * 2.1, s * 2.65), 1.62, z1],
			PAINT,
		);
		board(
			out,
			f,
			[Math.min(s * 2.1, s * 2.7), 1.62, z0 - 0.1],
			[Math.max(s * 2.1, s * 2.7), 1.7, z1 + 0.1],
			PALE,
		);
		const oars = fine ? 27 : 12;
		for (let k = 0; k < oars; k++) {
			const z = z0 + 0.6 + ((z1 - z0 - 1.2) * k) / (oars - 1);
			for (const [x, y, dz, far, low] of [
				[2.66, 1.4, 0, 2.7, 0.35],
				[2.2, 0.85, 0.27, 2.5, 0.12],
			] as const) {
				const tip: V = [s * (x + far), low, z + dz - 0.5];
				bar(out, f, [s * x, y, z + dz], tip, 0.055, 0.055, PALE);
				if (fine)
					bar(
						out,
						f,
						tip,
						[s * (x + far + 0.75), low - 0.13, z + dz - 0.64],
						0.17,
						0.03,
						PALE,
					);
			}
		}
	}
	// A ram of bronze, an eye on either side of the bow, and the stern's tail that curls over the helmsman.
	const nose = at(1);
	for (const y of [-0.35, -0.02, 0.3])
		bar(
			out,
			f,
			[0, y, nose - 1.4],
			[0, y * 0.8, nose + 1.5],
			0.42 - Math.abs(y) * 0.4,
			0.13,
			metal(BRONZE),
		);
	board(
		out,
		f,
		[-0.13, -0.5, nose - 1.3],
		[0.13, 0.42, nose + 0.9],
		metal(BRONZE),
	);
	for (const s of [-1, 1]) {
		const t = 0.93;
		const p = on(t, 5, s);
		const own: Frame = { at: f.at, x: f.x, y: f.y, z: f.z };
		const eye = (r: number, tint: Rgb, out_: number) => {
			const line = Array.from({ length: 10 }, (_, k) => {
				const a = (k / 10) * Math.PI * 2;
				return [Math.cos(a) * r * 1.7, Math.sin(a) * r] as const;
			});
			const side: Frame = {
				at: [0, 1, 2].map(
					(i) =>
						own.at[i]! +
						own.x[i]! * (p[0] + s * out_) +
						own.y[i]! * (p[1] + 0.1) +
						own.z[i]! * p[2],
				) as unknown as V,
				x: own.z.map((v) => -s * v) as unknown as V,
				y: own.y,
				z: own.x.map((v) => s * v) as unknown as V,
			};
			plate(out, side, line, 0, { stuff: "paint", tint });
		};
		eye(0.27, [0.74, 0.7, 0.6], 0.16);
		eye(0.12, BLACK, 0.18);
	}
	const tail: V[] = Array.from({ length: 9 }, (_, k) => {
		const a = (k / 8) * 2.5;
		return [
			0,
			rail(0) - 0.4 + 2.3 * Math.sin(a * 0.72) + 0.2 * k * 0.1,
			at(0) + 0.2 - 0.9 * Math.sin(a) + 1.5 * smooth(0.9, 2.5, a),
		];
	});
	for (let k = 1; k < tail.length; k++)
		for (const x of [-0.2, 0, 0.2])
			bar(
				out,
				f,
				[x * (k - 1) * 0.22, tail[k - 1]![1], tail[k - 1]![2]],
				[x * k * 0.22, tail[k]![1], tail[k]![2]],
				0.13,
				0.2 - 0.012 * k,
				k > 5 ? metal(BRONZE) : PAINT,
				[1, 0, 0],
			);
	// A shelter for the captain, the mast, and its sail made up to the yard.
	const z = at(0.1);
	for (const x of [-0.95, 0.95])
		for (const dz of [-0.9, 0.9])
			board(
				out,
				f,
				[x - 0.05, 1.5, z + dz - 0.05],
				[x + 0.05, 3.2, z + dz + 0.05],
				timber,
				{ but: "td" },
			);
	strip(
		out,
		f,
		[
			[0, 3.2, z - 1.05],
			[0, 3.45, z - 0.4],
			[0, 3.45, z + 0.4],
			[0, 3.2, z + 1.05],
		],
		[-2.3, 0, 0],
		cloth([0.5, 0.3, 0.27], 1),
	);
	const mast = at(0.56);
	turned(
		out,
		f,
		[0, 1.4, mast],
		[
			[0.17, 0],
			[0.15, 5],
			[0.09, 10.4],
			[0.13, 10.5],
			[0.001, 10.75],
		],
		PALE,
		8,
	);
	const yard = 9.2;
	bar(
		out,
		f,
		[-5.6, yard + 0.35, mast + 0.2],
		[5.6, yard + 0.35, mast + 0.2],
		0.14,
		0.14,
		PALE,
	);
	for (let k = 0; k < 16; k++) {
		const [a, b] = [-5.3 + (10.6 * k) / 16, -5.3 + (10.6 * (k + 1)) / 16];
		const thick = (x: number) => 0.3 + 0.1 * Math.cos(x * 5.9);
		bar(
			out,
			f,
			[a, yard + 0.05, mast + 0.24],
			[b, yard + 0.05, mast + 0.24],
			thick((a + b) / 2),
			thick((a + b) / 2) * 1.15,
			cloth([0.72, 0.67, 0.57]),
		);
	}
	for (const [x, dz] of [
		[-2, -3.2],
		[2, -3.2],
		[0, 12.5],
		[0, -10.5],
	] as const)
		bar(
			out,
			f,
			[0, 11.6, mast],
			[x, 1.7, mast + dz],
			0.03,
			0.03,
			timber,
			[0, 0, 1],
		);
	for (const s of [-1, 1]) {
		bar(
			out,
			f,
			[s * 5.4, yard + 0.35, mast + 0.2],
			[0, 11.4, mast],
			0.025,
			0.025,
			timber,
			[0, 0, 1],
		);
		bar(
			out,
			f,
			[s * 1.5, 1.9, at(0.06)],
			[s * 2.3, -0.7, at(0.02)],
			0.1,
			0.32,
			PALE,
			[s, 0.3, 0],
		);
	}
}
