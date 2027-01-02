import { randomOf } from "../random";
import { quad, toned, type Rgb } from "../house/pieces";
import type { Builder } from "./build";
import {
	boards,
	cedar,
	dyes,
	iron,
	lattice,
	lime,
	panel,
	pot,
	roof,
	seals,
	shadow,
	shoji,
	slope,
	soot,
	stone,
	tiles,
	wood,
} from "./build";
import { counter, shelves, type Shop, yard } from "./index";
import { banner, blind, drawers, rainTub } from "./fittings";
import { bamboo } from "./garden";
import { stall } from "./stalls";

function opened(b: Builder, shop: Shop) {
	const { box } = b;
	const w = shop.wide / 2,
		mark = seals.indexOf(shop.mark);
	const paper = shop.trade === "paper";
	const cloth = dyes[shop.dye]!;
	box(-w, w, 0, 2.88, -2.16, -2.08, shadow);
	box(-w, w, 2.68, 2.76, -2.1, 0, boards);
	box(-w, w - 0.94, 0, 0.34, -2, -0.42, wood);
	box(-w, w - 0.94, 0.34, 0.392, -2, -0.38, cedar);
	// Raised selling floor, recessed shelves, and an open passage to the right.
	box(-w + 0.14, w - 1.02, 0, counter - 0.07, -0.4, 0.19, boards);
	box(-w + 0.1, w - 0.98, counter - 0.07, counter, -0.421, 0.22, cedar);
	box(-w + 0.1, w - 0.98, 0.105, 0.161, 0.17, 0.217, soot);
	drawers(b.here([-0.44, 0, 0.19]), shop.wide - 1.23);
	if (!paper) {
		// Samples run from under the bolts, over the lip and down past the pulls.
		const count = Math.floor((shop.wide - 1.08) / 0.68);
		for (let i = 0; i < count; i += 2) {
			const dye = dyes[(shop.dye + i + 1) % dyes.length]!;
			const sample = b.here([-0.44 + 0.68 * (i - (count - 1) / 2), 0, 0]);
			quad(
				b.out,
				sample.f,
				[
					[-0.181, counter + 0.002, 0.015],
					[-0.181, counter + 0.002, 0.302],
					[0.181, counter + 0.002, 0.302],
					[0.181, counter + 0.002, 0.015],
				],
				{ stuff: "cloth", tint: dye },
			);
			panel(
				sample.here([0, 0, 0.303]),
				0.362,
				0.133 + 0.031 * ((i + shop.dye) % 3),
				counter + 0.002,
				17 + (i % 3),
				dye,
				true,
			);
		}
	}
	for (const h of shelves)
		box(-w + 0.16, w - 0.95, h - 0.06, h, -1.87, -1.25, cedar);
	for (const x of [-w + 0.16, w - 0.94])
		box(x - 0.052, x + 0.052, 0.39, 2.12, -1.88, -1.27, wood);
	// Deep shelving against the rear wall, with a ticket under every other opening.
	for (const h of shelves) {
		box(-w + 0.16, w - 0.95, h - 0.079, h - 0.047, -1.26, -1.225, wood);
		for (let x = -w + 0.418; x < w - 1.16; x += 0.875) {
			box(x - 0.052, x + 0.052, h - 0.164, h - 0.008, -1.221, -1.205, shoji);
			panel(
				b.here([x, 0, -1.202]),
				0.092,
				h - 0.16,
				h - 0.009,
				(paper ? 58 : 59) + 2 * (Math.round((x + w) / 0.875 + h * 2) % 2),
				[0.86, 0.76, 0.572],
			);
		}
	}
	for (let x = -w + 0.124; x < w - 0.95; x += 1.68)
		box(x - 0.043, x + 0.043, 0.36, 2.17, -2.11, -1.87, wood);
	box(-w + 0.13, w - 0.93, 1.953, 2.023, -1.922, -1.194, cedar);
	b.here([w - 0.53, 0, -2]).box(-0.395, 0.395, 0.05, 1.95, 0, 0.06, shoji);
	for (let i = 0; i < 5; i++) {
		const x = w - 0.89 + i * 0.18;
		box(x - 0.018, x + 0.018, 0.05, 1.95, -1.94, -1.901, soot);
	}
	for (const y of [0.05, 0.65, 1.55, 1.92])
		box(w - 0.935, w - 0.105, y, y + 0.035, -1.934, -1.89);
	// A pole under the eaves, and individually folded split curtains.
	box(-w + 0.02, w - 0.07, 2.221, 2.264, 0.355, 0.404, cedar);
	for (const s of [-1, 1])
		box(
			s * (w - 0.17) - 0.026,
			s * (w - 0.17) + 0.026,
			2.21,
			2.49,
			0.333,
			0.41,
			iron,
		);
	const n = Math.max(3, Math.round((shop.wide - 0.25) / (paper ? 0.63 : 0.74))),
		cut = (shop.wide - 0.25) / n;
	for (let i = 0; i < n; i++) {
		const x = cut * (i - (n - 1) / 2);
		panel(
			b.here([x, 0, 0.388]),
			cut - 0.016,
			(paper ? 1.666 : 1.517) + (i % 2) * 0.011 + 0.022 * shop.dye,
			2.225,
			i % 2 ? 24 + (paper ? 0 : 1) : mark,
			cloth,
			true,
		);
	}
	// A two-sided hanging sign reads along the street. Its emblem matches the curtain.
	const x = -w + 0.24;
	box(x - 0.063, x + 0.063, 2.28, 2.39, 0.03, 1.258, soot);
	for (const z of [0.775, 1.105])
		box(x - 0.015, x + 0.015, 2.08, 2.31, z - 0.02, z + 0.02, iron);
	box(x - 0.049, x + 0.049, 1.024, 2.096, 0.677, 1.2, wood);
	for (const z of [0.683, 1.196])
		box(x - 0.063, x + 0.063, 1.003, 2.114, z - 0.018, z + 0.018, soot);
	for (const h of [1.027, 2.092]) {
		box(x - 0.063, x + 0.063, h - 0.025, h + 0.025, 0.645, 1.237, soot);
		for (const z of [0.698, 1.18])
			box(
				x - 0.072,
				x + 0.072,
				h - 0.021,
				h + 0.021,
				z - 0.024,
				z + 0.024,
				iron,
			);
	}
	for (const s of [-1, 1])
		panel(
			b.here([x + s * 0.051, 0, 0.938], (s * Math.PI) / 2),
			0.443,
			1.067,
			2.04,
			26 + (paper ? 0 : seals.length) + mark,
			[0.846, 0.69, 0.466],
		);
	// Suspend the paper lantern from the end of the eaves bracket.
	box(w - 0.316, w - 0.211, 2.257, 2.364, 0.01, 0.93, wood);
	box(w - 0.282, w - 0.249, 2.07, 2.31, 0.71, 0.75, iron);
}

export function front(b: Builder, shop: Shop, seed: number, laneSide: number) {
	const { box } = b;
	const { wide, eaves, pitch } = shop,
		w = wide / 2;
	const pick = randomOf(seed, 7);
	const planks = {
		...boards,
		tint: toned(boards.tint, 0.74 + 0.42 * pick()),
		seed: Math.floor(pick() * 253),
	};
	const tile = { ...tiles, tint: toned(tiles.tint, 0.82 + 0.25 * pick()) };
	const plaster = { ...lime, tint: toned(lime.tint, 0.8 + 0.21 * pick()) };
	const wall = eaves > 4 ? plaster : planks;
	const length = yard - 0.54;
	// The side and rear remain visible from alleys and from beyond lower neighbours.
	box(-w + 0.07, w - 0.07, 0, eaves - 0.025, -length, -length + 0.09, planks);
	const rear = b.here([0, 0, -length], Math.PI);
	rear.box(-w + 0.04, w - 0.04, 0, 0.199, -0.086, 0.039, stone);
	rear.box(-w + 0.04, w - 0.04, 2.199, 2.31, -0.061, 0.055, wood);
	const window = rear.here([-laneSide * (w - 0.9), 0, 0]);
	lattice(window, 0.565, 0.94, 1.81, 0.117, 0.104, soot, shoji);
	window.box(-0.645, 0.645, 0.847, 0.946, -0.011, 0.19, wood);
	slope(window, 0.737, 1.938, 0.32, 0.337, 0.31, boards, false);
	if (laneSide) pot(window.here([0.15, 0, 0.356]), seed);
	for (const s of [-1, 1]) {
		const x = (w - 0.103) * s;
		box(x - 0.044, x + 0.044, 0, eaves - 0.02, -length, 0.01, planks);
		box(x - 0.073, x + 0.073, 0, 0.18, -length, 0.075, stone);
		for (let i = 0; i < 6; i++) {
			const z = (-i * (length - 0.12)) / 5;
			box(x - 0.068, x + 0.068, 0.18, eaves - 0.02, z - 0.052, z + 0.052, soot);
		}
		for (const y of [0.35, 2.2, eaves - 0.27])
			box(x - 0.076, x + 0.076, y, y + 0.082, -length, 0.014, wood);
		rear.box(x - 0.062, x + 0.062, 0.169, eaves - 0.038, -0.047, 0.067, soot);
		if (s !== laneSide) continue;
		const side = b.here([x + s * 0.05, 0, -3.18], (s * Math.PI) / 2);
		lattice(side, 0.73, 1.05, 1.87, 0.093, 0.091, soot, shadow);
		side.box(-0.85, 0.85, 1.905, 1.98, 0.01, 0.23, wood);
	}
	const bays = Math.max(2, Math.round(wide / 1.68));
	const style = randomOf(seed, 31);
	const balcony = eaves > 4.8 && style() < 0.57;
	box(-w + 0.061, w - 0.061, 2.51, eaves - 0.03, -0.16, 0, wall);
	box(-w + 0.032, w - 0.032, 2.68, 2.814, -0.012, 0.101, soot);
	box(-w + 0.019, w - 0.019, eaves - 0.252, eaves - 0.112, -0.02, 0.089, soot);
	for (let i = 0; i <= bays; i++) {
		const x = (w - 0.105) * ((i * 2) / bays - 1);
		box(x - 0.055, x + 0.055, 2.7, eaves - 0.02, -0.02, 0.062, wood);
		if (i === bays || eaves < 4) continue;
		const half = (w - 0.105) / bays;
		const win = b.here([x + half, 0, 0]);
		const lit = pick() < 0.44;
		lattice(
			win,
			half - 0.145,
			3.195,
			eaves - 0.556,
			0.134,
			lit ? 0.15 : 0.088,
			soot,
			lit ? shoji : shadow,
		);
		win.box(-half + 0.066, half - 0.066, 3.118, 3.199, 0, 0.18, wood);
		if (style() < 0.42)
			blind(win, half - 0.09, eaves - 0.46, 3.431 + style() * 0.37);
	}
	if (balcony) {
		box(-w + 0.041, w - 0.041, 3.028, 3.122, -0.021, 0.524, soot);
		box(-w + 0.041, w - 0.041, 3.53, 3.602, 0.413, 0.53, wood);
		for (let x = -w + 0.144; x < w - 0.068; x += 0.126)
			box(x - 0.021, x + 0.021, 3.121, 3.534, 0.438, 0.496, soot);
		for (const s of [-1, 1]) {
			const x = s * (w - 0.107);
			box(x - 0.046, x + 0.046, 3.057, 3.65, 0.421, 0.508, soot);
			box(x - 0.046, x + 0.046, 3.53, 3.602, 0.022, 0.438, wood);
		}
	}
	if (
		eaves > 4 &&
		(shop.trade === "paper" || shop.trade === "silk") &&
		(shop.dye === 5 || style() < 0.56)
	) {
		const paper = shop.trade === "paper";
		const dye: Rgb = paper ? [0.565, 0.188, 0.11] : [0.116, 0.257, 0.365];
		banner(
			b.here([-w + 0.202, 0, 0]),
			eaves - 0.286,
			paper ? 50 + (shop.dye % 2) : 52 + (shop.dye % 2),
			dye,
		);
	}
	if (shop.trade === "paper" || shop.trade === "silk") opened(b, shop);
	else if (shop.trade !== "closed") stall(b, shop, shop.trade, seed);
	else {
		// A seal over a boarded door, with its latch and threshold.
		const plate = b.here([w - 0.422, 0, 0.016]);
		plate.box(-0.164, 0.164, 1.483, 1.96, -0.026, 0.046, soot);
		plate.box(-0.156, 0.156, 1.505, 1.936, 0.042, 0.051, cedar);
		panel(
			plate.here([0, 0, 0.054]),
			0.301,
			1.573,
			1.884,
			seals.indexOf(shop.mark),
			[0.38, 0.265, 0.13],
		);
		for (const h of [1.535, 1.91])
			plate.box(-0.015, 0.015, h - 0.014, h + 0.014, 0.051, 0.063, iron);
		plate.box(-0.064, 0.064, 0.828, 1.144, -0.023, 0.024, iron);
		plate.box(-0.016, 0.016, 0.869, 1.1, 0.024, 0.042, wood);
		const parts = Math.max(2, Math.round((wide - 0.24) / 0.91));
		for (let i = 0; i < parts; i++) {
			const half = (w - 0.108) / parts;
			const unit = b.here([(2 * i + 1 - parts) * half, 0, 0]);
			unit.box(-half, half, 0, 2.45, -0.08, 0, planks);
			if (i !== parts - 1)
				lattice(
					unit,
					half - 0.05,
					0.55,
					2.171,
					0.109,
					0.088,
					soot,
					i % 3 ? shadow : shoji,
				);
			unit.box(-half, -half + 0.05, 0.08, 2.392, 0, 0.12, wood);
		}
		box(-w + 0.05, w - 0.05, 0.041, 0.132, -0.095, 0.126, soot);
		box(w - 1.1, w - 0.1, 0, 0.047, 0.129, 0.532, stone);
		if (style() < 0.68) {
			const x = -w + 0.57;
			rainTub(b.here([x, 0, 0.982]));
			for (let i = 0; i < 18; i++) {
				const y = 0.79 + i * 0.088;
				const link = b.here([x, y, 1.165], (i * Math.PI) / 2);
				for (const s of [-1, 1])
					link.box(
						s * 0.023 - 0.006,
						s * 0.023 + 0.006,
						0,
						0.092,
						-0.006,
						0.006,
						iron,
					);
				link.box(-0.028, 0.028, 0, 0.011, -0.006, 0.006, iron);
				link.box(-0.028, 0.028, 0.081, 0.092, -0.006, 0.006, iron);
			}
		} else pot(b.here([-w + 0.584, 0.042, 0.501]), seed);
		if (w > 1.76) {
			const garden = b.here([w - 1.717, 0, 0.907]);
			garden.box(-0.498, 0.498, 0.031, 0.39, -0.24, 0.24, boards);
			garden.box(-0.469, 0.469, 0.39, 0.401, -0.204, 0.204, soot);
			for (const u of [-0.437, 0.437]) {
				garden.box(u - 0.039, u + 0.039, 0, 0.421, -0.263, 0.263, wood);
			}
			for (const y of [0.072, 0.368])
				garden.box(-0.515, 0.515, y, y + 0.038, 0.236, 0.273, soot);
			for (const u of [-0.232, 0.23])
				bamboo(
					garden.here([u, 0.391, 0]),
					seed + u * 100,
					u > 0 ? 1.32 : 0.818,
				);
		}
	}
	box(-w + 0.03, w - 0.03, 2.324, 2.554, -0.085, 0.119, wood);
	for (let x = -w + 0.19; x < w - 0.04; x += 0.1)
		box(x - 0.021, x + 0.021, 2.365, 2.511, 0.113, 0.147, soot);
	for (const s of [-1, 1]) {
		const x = s * (w - 0.115);
		box(x - 0.075, x + 0.075, 0.08, 2.625, -0.081, 0.093, wood);
		box(x - 0.083, x + 0.083, 0, 0.186, -0.089, 0.108, stone);
		b.bar([x, 1.902, 0.066], [x, 2.432, 0.853], 0.085, 0.092, wood);
	}
	slope(b, w, 2.462, 1.23, 1.254, 0.267, tile);
	roof(b, wide, length, eaves, pitch, 0.47, tile, wall);
}
