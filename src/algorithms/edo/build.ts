import {
	bar,
	board,
	corner,
	quad,
	sheet,
	turned,
	within,
	type Built,
	type Frame,
	type Of,
	type Rgb,
} from "../house/pieces";
import { randomOf } from "../random";
import type { V } from "../vector";

export const wood: Of = { stuff: "timber", tint: [0.42, 0.29, 0.205] };
export const cedar: Of = { stuff: "timber", tint: [0.61, 0.43, 0.29] };
export const soot: Of = { stuff: "timber", tint: [0.25, 0.188, 0.15] };
export const stone: Of = { stuff: "ashlar", tint: [0.5, 0.48, 0.44] };
export const lime: Of = { stuff: "plaster", tint: [0.86, 0.816, 0.713] };
export const shoji: Of = { stuff: "paper", tint: [0.86, 0.763, 0.59] };
export const boards: Of = { stuff: "siding", tint: [0.485, 0.35, 0.25] };
export const tiles: Of = { stuff: "smoked-tile", tint: [0.39, 0.427, 0.46] };
export const iron: Of = { stuff: "iron", tint: [0.218, 0.225, 0.235] };
export const shadow: Of = { stuff: "dark", tint: [0.156, 0.11, 0.087] };
export const dyes: Rgb[] = [
	[0.2, 0.33, 0.407],
	[0.565, 0.255, 0.178],
	[0.326, 0.428, 0.376],
	[0.307, 0.292, 0.39],
	[0.64, 0.461, 0.255],
	[0.198, 0.24, 0.32],
];
export const seals = "松竹梅月山川花菱亀鶴桐扇";

export function builder(out: Built, f: Frame) {
	return {
		out,
		f,
		box: (
			x0: number,
			x1: number,
			y0: number,
			y1: number,
			z0: number,
			z1: number,
			of: Of = wood,
		) =>
			board(out, f, [x0, y0, z0], [x1, y1, z1], of, {
				laid: of.stuff === "siding",
			}),
		bar: (a: V, b: V, w: number, h: number, of: Of = wood) =>
			bar(out, f, a, b, w, h, of),
		here: (at: V, yaw = 0) => builder(out, within(f, at, yaw)),
	};
}
export type Builder = ReturnType<typeof builder>;

/** Half a tiled roof, from the eaves in towards the ridge. */
export function slope(
	b: Builder,
	w: number,
	y: number,
	reach: number,
	run: number,
	pitch: number,
	cover: Of,
	detail = true,
) {
	const h = y + pitch * run,
		z = reach - run;
	const { out, f, box } = b;
	quad(
		out,
		f,
		[
			[-w, y, reach],
			[w, y, reach],
			[w, h, z],
			[-w, h, z],
		],
		cover,
	);
	quad(
		out,
		f,
		[
			[w, y - 0.1, reach],
			[-w, y - 0.1, reach],
			[-w, h - 0.1, z],
			[w, h - 0.1, z],
		],
		boards,
	);
	box(-w, w, y - 0.14, y + 0.006, reach - 0.095, reach + 0.005, soot);
	for (const sign of [-1, 1]) {
		const x = sign * (w - 0.036);
		b.bar([x, y - 0.057, reach - 0.04], [x, h - 0.057, z], 0.08, 0.155, wood);
	}
	if (!detail) return;
	for (let x = -w + 0.21; x < w - 0.1; x += 0.405)
		b.bar(
			[x, y - 0.127, reach - 0.04],
			[x, y + pitch * reach - 0.13, -0.02],
			0.065,
			0.072,
			cedar,
		);
	if (cover.stuff === "smoked-tile") {
		// The last, rounded course projects over the fascia.
		box(-w, w, y - 0.077, y + 0.009, reach - 0.035, reach + 0.021, cover);
		const rim = Array.from({ length: 16 }, (_, i) => {
			const a = (Math.PI * 2 * i) / 16;
			return [Math.cos(a) * 0.065, Math.sin(a) * 0.065] as const;
		});
		for (let x = -w + 0.115; x < w - 0.06; x += 0.23) {
			const side = within(f, [x, y - 0.012, reach + 0.049]);
			sheet(out, side, rim, [], 0, { stuff: "tile", tint: cover.tint });
			// The end tile and curved ridge above it share the same centre line.
			for (let i = 0; i < 8; i++) {
				const a = rim[i]!,
					c = rim[i + 1]!;
				const depth = run + 0.049;
				const back = depth * pitch - 0.006;
				quad(
					out,
					side,
					[
						[a[0], a[1], 0],
						[a[0], a[1] + back, -depth],
						[c[0], c[1] + back, -depth],
						[c[0], c[1], 0],
					],
					{ stuff: "slate", tint: cover.tint },
				);
			}
		}
	}
}

/** Ridge along the street. The footprint extends from the front at z=0 to -deep. */
export function roof(
	b: Builder,
	wide: number,
	deep: number,
	wall: number,
	pitch: number,
	over: number,
	cover: Of,
	gable: Of,
	detail = true,
) {
	const w = wide / 2,
		top = wall + (pitch * deep) / 2;
	for (const end of [b, b.here([0, 0, -deep], Math.PI)]) {
		slope(
			end,
			w,
			wall - pitch * over,
			over,
			deep / 2 + over,
			pitch,
			cover,
			detail,
		);
	}
	for (const side of [-1, 1]) {
		const own = b.here(
			[side * (w - 0.065), 0, -deep / 2],
			(side * Math.PI) / 2,
		);
		sheet(
			b.out,
			own.f,
			[
				[-deep / 2, wall - 0.15],
				[deep / 2, wall - 0.15],
				[0, top - 0.15],
			],
			[],
			0,
			gable,
		);
	}
	b.box(
		-w,
		w,
		top - 0.035,
		top + 0.113,
		-deep / 2 - 0.126,
		-deep / 2 + 0.126,
		cover,
	);
	b.box(
		-w,
		w,
		top + 0.11,
		top + 0.168,
		-deep / 2 - 0.08,
		-deep / 2 + 0.08,
		iron,
	);
}

export function lattice(
	b: Builder,
	half: number,
	low: number,
	top: number,
	z: number,
	apart: number,
	timber: Of,
	back: Of,
) {
	const { box } = b;
	box(-half, half, low, top, z - 0.105, z - 0.042, back);
	const count = Math.max(1, Math.round((half * 2) / apart));
	for (let i = 0; i <= count; i++) {
		const x = half * ((i * 2) / count - 1);
		box(x - 0.021, x + 0.021, low, top, z - 0.04, z + 0.015, timber);
	}
	for (const y of [low, low + (top - low) * 0.34, top])
		box(
			-half - 0.02,
			half + 0.02,
			y - 0.029,
			y + 0.029,
			z - 0.052,
			z + 0.019,
			timber,
		);
}

/** A cut of cloth, or the written face of a board. The grain carries its coordinates in the seal. */
export function panel(
	b: Builder,
	width: number,
	low: number,
	top: number,
	sign: number,
	tint: Rgb,
	cloth = false,
) {
	const { out, f } = b,
		start = out.position.length / 3;
	const n = cloth ? 12 : 1;
	for (let i = 0; i <= n; i++) {
		const t = i / n,
			x = width * (t - 0.5);
		const fold = cloth ? Math.sin(t * 11 + sign) * 0.023 : 0;
		const slope = cloth ? (-Math.cos(t * 11 + sign) * 0.253) / width : 0;
		for (const v of [0, 1])
			corner(
				out,
				f,
				[x, v ? top : low + fold * 0.6, fold * (v ? 0.15 : 1)],
				[slope * (v ? 0.15 : 1), 0, 1],
				{ stuff: "lettered", seed: sign, tint },
				[t, v],
				cloth ? 0.91 + fold * 3.5 : 1,
			);
		if (i) {
			const a = start + 2 * i;
			out.index.push(a - 2, a, a + 1, a - 2, a + 1, a - 1);
		}
	}
}

/** A pot of arching leaves. Its footprint stays clear of the path. */
export function pot(b: Builder, seed: number) {
	const roll = randomOf(seed, 8);
	turned(
		b.out,
		b.f,
		[0, 0, 0],
		[
			[0.134, 0],
			[0.18, 0.25],
			[0.196, 0.26],
			[0.196, 0.299],
			[0.163, 0.299],
			[0.16, 0.262],
		],
		{ stuff: "clay", tint: [0.59, 0.32, 0.207] },
		16,
	);
	turned(
		b.out,
		b.f,
		[0, 0, 0],
		[
			[0.163, 0.27],
			[0.001, 0.27],
		],
		shadow,
		16,
	);
	for (let i = 0; i < 28; i++) {
		const leaf = b.here([0, 0, 0], i * 2.4);
		const length = 0.14 + 0.23 * roll(),
			h = 0.47 + roll() * 0.29;
		const tint: Rgb = [
			0.25 + roll() * 0.13,
			0.35 + roll() * 0.19,
			0.19 + roll() * 0.05,
		];
		const edge = (t: number, s: number): V => [
			s * (0.003 + 0.031 * Math.sin(Math.PI * t)),
			0.25 + (h - 0.25) * Math.sin(t * 2.17),
			length * (0.13 + 0.87 * t * t),
		];
		for (let k = 0; k < 4; k++) {
			const a = k / 4,
				c = (k + 1) / 4;
			quad(
				b.out,
				leaf.f,
				[edge(a, -1), edge(a, 1), edge(c, 1), edge(c, -1)],
				{ stuff: "leaves", tint },
				{
					open: [
						0.67 + a * 0.33,
						0.67 + a * 0.33,
						0.67 + c * 0.33,
						0.67 + c * 0.33,
					],
				},
			);
		}
	}
}
