/** Fittings on the shop's own side of the street drain. Widths follow the actual bay. */
import { quad, turned, type Of, type Rgb } from "../house/pieces";
import { randomOf } from "../random";
import type { V } from "../vector";
import {
	boards,
	cedar,
	dyes,
	iron,
	lattice,
	panel,
	shadow,
	shoji,
	soot,
	wood,
	type Builder,
} from "./build";
import { blind } from "./fittings";
import { wares, type Shop } from "./index";

const straw: Of = { stuff: "cloth", tint: [0.76, 0.615, 0.371] };
const rope: Of = { stuff: "timber", tint: [0.51, 0.38, 0.19] };
const green: Of = { stuff: "leaves", tint: [0.275, 0.406, 0.193] };
const white: Of = { stuff: "clay", tint: [0.85, 0.823, 0.72] };
const blue: Of = { stuff: "paint", tint: [0.15, 0.275, 0.36] };

function bench(b: Builder, w: number, h: number, top: Of = cedar) {
	b.box(-w, w, h - 0.07, h, -0.32, 0.32, top);
	b.box(-w + 0.035, w - 0.035, h - 0.135, h - 0.07, 0.201, 0.259, wood);
	for (const x of [w - 0.106, -w + 0.106])
		for (const z of [-0.235, 0.235])
			b.box(x - 0.044, x + 0.044, 0, h - 0.06, z - 0.044, z + 0.044, soot);
}

function greens(b: Builder, i: number) {
	turned(
		b.out,
		b.f,
		[0, 0, 0],
		[
			[0.001, 0],
			[0.202, 0],
			[0.29, 0.15],
			[0.29, 0.18],
			[0.25, 0.18],
			[0.248, 0.13],
			[0.01, 0.13],
		],
		straw,
		16,
	);
	for (const y of [0.07, 0.14])
		turned(
			b.out,
			b.f,
			[0, y, 0],
			[
				[0.24 + y * 0.34, 0],
				[0.248 + y * 0.34, 0.014],
			],
			rope,
			16,
		);
	const fruit: Of = {
		stuff: "paint",
		tint: (
			[
				[0.73, 0.38, 0.127],
				[0.425, 0.516, 0.186],
				[0.365, 0.201, 0.286],
				[0.85, 0.804, 0.584],
			] as const
		)[i % 4]!,
	};
	const root = i % 4 === 3;
	for (let j = 0; j < (root ? 7 : 8); j++) {
		const d = j * 1.047;
		const c = b.here(
			j < 6
				? [0.158 * Math.cos(d), 0.13, 0.158 * Math.sin(d)]
				: [0, j === 6 ? 0.13 : 0.268, 0],
			d,
		);
		turned(
			c.out,
			c.f,
			[0, 0, 0],
			root
				? [
						[0.004, 0],
						[0.046, 0.117],
						[0.057, 0.238],
						[0.042, 0.259],
						[0.004, 0.266],
					]
				: [
						[0.001, 0],
						[0.069, 0.031],
						[0.079, 0.08],
						[0.058, 0.139],
						[0.002, 0.155],
					],
			fruit,
			9,
		);
		if (root) {
			for (const side of [-1, 0, 1]) {
				c.bar(
					[0, 0.25, 0],
					[0.078 * side, 0.404 - Math.abs(side) * 0.04, 0.028],
					0.042,
					0.021,
					green,
				);
			}
			continue;
		}
		c.bar([0, 0.147, 0], [0.022, 0.185, 0], 0.013, 0.013, green);
		if (i % 2)
			for (const s of [-1, 1])
				c.bar([0, 0.15, 0], [s * 0.066, 0.21, 0], 0.058, 0.01, green);
	}
}

function cask(b: Builder, rice: boolean) {
	const r = rice ? 0.31 : 0.272;
	const skin = rice ? straw : cedar;
	turned(
		b.out,
		b.f,
		[0, 0, 0],
		[
			[0.001, 0],
			[r * 0.84, 0],
			[r, 0.07],
			[r, 0.51],
			[r * 0.84, 0.58],
			[0.001, 0.58],
		],
		skin,
		20,
	);
	for (const y of [0.092, 0.15, 0.427, 0.487])
		turned(
			b.out,
			b.f,
			[0, y, 0],
			[
				[r, 0],
				[r + 0.009, 0.006],
				[r + 0.009, 0.024],
				[r, 0.03],
			],
			rice ? rope : iron,
			20,
		);
	for (let i = 0; i < 12; i++) {
		const side = b.here([0, 0, 0], (i * Math.PI) / 6);
		side.box(
			-0.006,
			0.006,
			0.067,
			0.513,
			r - 0.008,
			r + 0.004,
			rice ? rope : wood,
		);
		if (rice && i % 3 === 0)
			side.bar([0, 0.514, r], [0, 0.586, 0], 0.015, 0.013, rope);
	}
}

function vessel(b: Builder, jar: boolean, tone: Of) {
	turned(
		b.out,
		b.f,
		[0, 0, 0],
		jar
			? [
					[0.001, 0],
					[0.115, 0],
					[0.165, 0.207],
					[0.155, 0.269],
					[0.061, 0.344],
					[0.059, 0.41],
					[0.071, 0.417],
					[0.066, 0.437],
					[0.047, 0.437],
					[0.045, 0.385],
				]
			: [
					[0.001, 0],
					[0.076, 0],
					[0.077, 0.032],
					[0.149, 0.097],
					[0.177, 0.178],
					[0.164, 0.178],
					[0.131, 0.11],
					[0.063, 0.051],
					[0.001, 0.051],
				],
		tone,
		16,
	);
	turned(
		b.out,
		b.f,
		[0, 0, 0],
		jar
			? [
					[0.161, 0.136],
					[0.166, 0.17],
				]
			: [
					[0.168, 0.146],
					[0.175, 0.163],
				],
		tone === blue ? white : blue,
		16,
	);
}

/** A paper canopy leaning against the display rail, with an exposed wooden hub. */
function parasol(b: Builder, r: number, colour: Rgb, stripe: boolean) {
	const rim = (i: number): V => [
		r * Math.cos((i * Math.PI) / 16),
		r * Math.sin((i * Math.PI) / 16),
		0.03,
	];
	const hub: V = [0, 0, 0.23];
	for (let i = 0; i < 32; i++) {
		const a = rim(i),
			c = rim(i + 1);
		const band = (p: V): V => [p[0] * 0.84, p[1] * 0.84, 0.062];
		const core = (p: V): V => [p[0] * 0.074, p[1] * 0.074, 0.2152];
		quad(b.out, b.f, [band(a), band(c), core(c), core(a)], {
			stuff: "cloth",
			tint: colour,
		});
		quad(
			b.out,
			b.f,
			[a, c, band(c), band(a)],
			stripe ? white : i % 4 === 0 ? straw : soot,
		);
		b.bar(hub, a, 0.009, 0.01, rope);
	}
	b.bar([0, 0, -0.41], [0, 0, 0.284], 0.057, 0.057, cedar);
	b.box(-0.046, 0.046, -0.046, 0.046, 0.211, 0.268, soot);
}

export function stall(
	b: Builder,
	shop: Shop,
	trade: keyof typeof wares,
	seed: number,
) {
	const roll = randomOf(seed, 83);
	const w = shop.wide / 2;
	const sign = wares[trade].sign;
	const cloth: Rgb =
		trade === "soba"
			? [0.17, 0.265, 0.315]
			: trade === "produce"
				? [0.305, 0.42, 0.253]
				: dyes[shop.dye]!;
	const width = shop.wide - 1.03;
	// Back wall, raised room at the back, sliding screens, sales floor and right-hand passage.
	b.box(-w, w, 0, 2.85, -3.52, -3.4, shadow);
	b.box(-w, w, 0, 0.285, -3.45, -1.85, boards);
	b.box(-w, w, 2.6, 2.69, -3.5, 0, boards);
	lattice(b.here([0, 0, -3.35]), w - 0.12, 0.31, 2.16, 0, 0.17, soot, shoji);
	for (const x of [-w + 0.18, w - 0.18])
		b.box(x - 0.051, x + 0.051, 0, 2.67, -2.21, -2.04, wood);
	const shopfront = b.here([-0.365, 0, -0.08]);
	const half = width * 0.5;
	const count = Math.max(1, Math.floor(width / 0.665));
	const row = (i: number) => width * ((i + 0.5) / count - 0.5);
	switch (trade) {
		case "produce": {
			const start = Math.floor(roll() * 4);
			bench(shopfront, half, 0.43);
			bench(shopfront.here([0, 0, -0.82]), half, 0.9);
			for (let i = 0; i < count; i++) {
				greens(shopfront.here([row(i), 0.43, 0]), i + start);
				greens(shopfront.here([row(i), 0.9, -0.82]), i + start + 2);
			}
			blind(b.here([-0.36, 0, 0.33]), half, 2.275, 1.71 + roll() * 0.36);
			break;
		}
		case "rice":
		case "sake": {
			const rice = trade === "rice";
			const layers = rice || roll() < 0.3 ? 2 : 3;
			const short = Math.floor(roll() * count);
			for (let j = 0; j < layers; j++) {
				for (let i = 0; i < count; i++) {
					if (j > 0 && i === short && count > 1) continue;
					const p = shopfront.here([row(i), 0.58 * j, -0.46]);
					cask(p, rice);
					if (!rice)
						panel(p.here([0, 0, 0.277]), 0.229, 0.17, 0.414, sign, cloth);
				}
			}
			if (rice) {
				for (let i = 0; i < count; i++) {
					const bin = shopfront.here([row(i), 0, 0.081]);
					bin.box(-0.286, 0.286, 0, 0.33, -0.245, 0.245, boards);
					bin.box(-0.265, 0.265, 0.329, 0.342, -0.218, 0.218, white);
					bin.box(-0.282, 0.282, 0.213, 0.255, 0.244, 0.26, wood);
					if (i === short) {
						bin.box(-0.09, 0.092, 0.342, 0.424, -0.08, 0.083, cedar);
						bin.box(-0.068, 0.068, 0.424, 0.428, -0.061, 0.061, rope);
					}
				}
			} else {
				const ball = b.here([0, 0, 0.59]);
				ball.box(-0.035, 0.035, 2.21, 2.29, 0, 0.08, wood);
				ball.bar([0, 2.25, 0.04], [0, 1.93, 0.04], 0.018, 0.018, rope);
				turned(
					ball.out,
					ball.f,
					[0, 1.602, 0.04],
					[
						[0.012, -0.323],
						[0.217, -0.256],
						[0.323, -0.09],
						[0.331, 0.067],
						[0.258, 0.228],
						[0.061, 0.349],
					],
					green,
					24,
				);
				for (let k = 0; k < 45; k++) {
					const leaf = ball.here([0, 1.602, 0.04], k * 2.4);
					const y = 0.51 * roll() - 0.255;
					leaf.bar(
						[0, y, 0.13],
						[0, y - 0.046, Math.sqrt(0.117 - y * y)],
						0.04,
						0.04,
						green,
					);
				}
			}
			break;
		}
		case "pottery": {
			const n = Math.max(2, Math.floor(width / 0.42));
			for (const x of [-half + 0.043, half - 0.043])
				shopfront.box(x - 0.03, x + 0.03, 0, 1.9, -0.385, 0.055, soot);
			for (const h of [0.23, 0.79, 1.35]) {
				shopfront.box(-half, half, h - 0.071, h, -0.402, 0.075, wood);
				for (let i = 0; i < n; i++)
					vessel(
						shopfront.here([
							(width - 0.064) * ((i + 0.5) / n - 0.5),
							h,
							-0.148,
						]),
						roll() < 0.51,
						roll() < 0.69 ? white : blue,
					);
			}
			break;
		}
		case "umbrella": {
			const n = Math.max(1, Math.floor(width / 1.09));
			const r = Math.min(0.62, (width / n - 0.06) * 0.5);
			shopfront.box(-half, half, 1.108, 1.21, -0.44, -0.365, wood);
			for (const x of [-half + 0.06, half - 0.06])
				shopfront.box(x - 0.045, x + 0.045, 0, 1.21, -0.46, -0.38, wood);
			for (let i = 0; i < n; i++) {
				const x = width * ((i + 0.5) / n - 0.5);
				parasol(
					shopfront.here([x, 1.16, 0]),
					r,
					dyes[(shop.dye + 2 * i) % dyes.length]!,
					roll() < 0.5,
				);
			}
			break;
		}
		case "soba": {
			lattice(
				b.here([-w + 0.49, 0, 0]),
				0.359,
				0.08,
				2.31,
				0,
				0.083,
				wood,
				shoji,
			);
			const seat = b.here([0.302, 0, -0.107]);
			bench(seat, w - 0.57, 0.442, {
				stuff: "cloth",
				tint: [0.49, 0.155, 0.106],
			});
			bench(seat.here([0, 0, -0.94]), w - 0.57, 0.768);
			for (let i = 0; i < count; i++)
				vessel(seat.here([row(i) * 0.8, 0.768, -0.94]), false, white);
			const n = Math.max(3, Math.floor(width / 0.58));
			const cut = (2 * w - 0.997) / n;
			for (let i = 0; i < n; i++)
				panel(
					b.here([0.34 + (i - (n - 1) / 2) * cut, 0, 0.245]),
					cut - 0.023,
					1.287 + 0.05 * (i % 2),
					2.24,
					i === 1 ? sign : shop.dye,
					i === 1 ? [0.84, 0.708, 0.512] : cloth,
					true,
				);
			break;
		}
	}
	// A readable trade sign facing the street, with a hanging board across the sight line.
	b.box(-w + 0.074, w - 0.077, 2.205, 2.274, 0.183, 0.382, wood);
	const left = -w + 0.207;
	b.box(left - 0.049, left + 0.049, 2.218, 2.299, 0.03, 1.215, wood);
	const background: Rgb = sign < 26 ? cloth : [0.84, 0.708, 0.512];
	const placard = b.here([left, 0, 0.858], Math.PI / 2);
	placard.box(-0.276, 0.276, 1.075, 2.245, -0.036, 0.036, soot);
	for (const d of [-1, 1])
		panel(
			placard.here([0, 0, d * 0.038], d === 1 ? 0 : Math.PI),
			0.463,
			1.139,
			2.174,
			sign,
			background,
		);
	const fascia = b.here([w - 0.348, 0, 0.08]);
	fascia.box(-0.201, 0.201, 1.155, 2.25, -0.022, 0.073, wood);
	panel(fascia.here([0, 0, 0.077]), 0.36, 1.2, 2.196, sign, background);
}
