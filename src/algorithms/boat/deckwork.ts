import type { V } from "../vector";
import { bone, brass, glass, iron, steel, teak, type Painter } from "./paint";
import type { ShipPlan } from "./ship";

import { broadside } from "./timber";
import { battery } from "./cruiser";
import { promenadeDeck } from "./steamer";
import { cargo } from "./tanker";
import { surface, slab, rail, both, ochre } from "./outfit";
export function deckwork(
	p: Painter,
	upper: Painter,
	house: Painter,
	plan: ShipPlan,
) {
	const { box, pipe } = p;
	const { rig, asked, deck, bridge } = plan;
	const beam = asked.wide / 2,
		at = (t: number) => asked.long * (t - 0.5),
		y = deck.floor;
	const mast = (
		t: number,
		h: number,
		base: number,
		width: number,
		colour: V,
	) => {
		const z = at(t);
		pipe(colour, [0, base, z], [0, base + h, z], h * 0.037, 12, h * 0.011);
		for (const s of [-1, 1]) {
			const arm = s * width;
			pipe(iron, [0, base + 0.77 * h, z], [arm, base + 0.77 * h, z], 0.12);
			pipe(iron, [0, base + 0.95 * h, z], [arm, base + 0.77 * h, z], 0.032);
			pipe(iron, [0, base + 0.78 * h, z], [arm * 1.2, base, z], 0.042);
			pipe(
				brass,
				[arm, base + 0.77 * h, z],
				[arm, base + 0.77 * h + 0.28, z],
				0.111,
			);
		}
	};
	if (plan.sails) {
		broadside(p, upper, plan);
	} else if (rig === "paddle") {
		promenadeDeck(p, upper, plan);
	} else if (rig === "balcony") {
		const top = bridge.floor,
			half = plan.houses.at(-1)!.half;
		for (const s of [-1, 1]) {
			const x = s * (half - 1.34);
			upper.box(
				bone,
				[x, top + 0.74, at(0.46)],
				[2.62, 1.48, asked.long * 0.46],
			);
			upper.box(
				glass,
				[x, top + 1.48, at(0.46)],
				[2.68, 0.36, asked.long * 0.46],
			);
			for (const t of [0.35, 0.602]) {
				upper.pipe(
					bone,
					[s * 6, top, at(t)],
					[s * 6, top + 2.1, at(t)],
					2.65,
					16,
				);
				for (let j = 0; j < 10; j++) {
					const diam = (i: number) =>
						4.8 * Math.sqrt(Math.max(0.0001, 1 - (i / 5 - 1) ** 2));
					upper.pipe(
						bone,
						[s * 6, top + 1.8 + j * 0.48, at(t)],
						[s * 6, top + 2.28 + j * 0.48, at(t)],
						diam(j),
						20,
						diam(j + 1),
					);
				}
			}
		}
		for (const [t, w, l, h] of [
			[0.203, 13, 9, 3.16],
			[0.535, 17, 23, 4.35],
			[0.665, 19, 15, 4.91],
		] as const) {
			slab(upper, bone, [0, top, at(t)], w, l, h, 3.74);
			slab(
				upper,
				glass,
				[0, top + h * 0.21, at(t)],
				w + 0.21,
				l + 0.21,
				h * 0.64,
				3.81,
			);
			slab(upper, bone, [0, top + h, at(t)], w + 1.37, l + 1.37, 0.45, 4.11);
			for (const s of both)
				rail(
					upper,
					[s * w * 0.5, top + h + 0.45, at(t) - l * 0.28],
					[s * w * 0.5, top + h + 0.45, at(t) + l * 0.28],
					bone,
				);
		}
		for (const s of both)
			for (let k = 0; k < 9; k++) {
				const z = at(0.423) + 2.56 * (k - 4),
					x = s * 7.46;
				upper.box(teak, [x, top + 0.32, z], [2.14, 0.46, 0.9]);
				upper.box(bone, [x, top + 0.58, z], [2.12, 0.164, 0.88]);
				if (k % 3 === 0) {
					upper.pipe(steel, [x, top, z], [x, top + 2.64, z], 0.098);
					upper.pipe(
						bone,
						[x, top + 2.44, z],
						[x, top + 3.13, z],
						3.4,
						12,
						0.24,
					);
				}
			}
		upper.box(bone, [0, top + 0.43, at(0.424)], [10, 0.84, 18], 0.33);
		upper.box(
			[0.09, 0.37, 0.47],
			[0, top + 0.85, at(0.424)],
			[9.1, 0.05, 17.1],
		);
		mast(0.88, 12, surface(plan, at(0.88)), 3.4, bone);
	} else if (rig === "oil") {
		cargo(p, house, plan);
		const height = surface(plan, at(0.873)),
			z = at(0.873);
		mast(0.873, 18.68, height, 5.285, bone);
		for (const s of both) {
			pipe(
				bone,
				[s * 2.51, height, z - 1.29],
				[0, height + 14.38, z],
				0.463,
				10,
				0.221,
			);
			for (const h of [7.1, 12.1, 14.32]) {
				pipe(steel, [0, height + h, z], [s * 4.14, height + h, z], 0.295);
				pipe(iron, [s * 4.14, height + h, z], [0, height + h + 1.74, z], 0.087);
				pipe(
					ochre,
					[s * 4.14, height + h, z],
					[s * 4.14, height + h + 0.54, z],
					0.463,
				);
			}
			const X = s * beam * 0.398;
			for (const d of [-3, 0, 3]) {
				const a = z + d,
					sill = surface(plan, a);
				pipe(iron, [X, sill, a], [X, sill + 2.02, a], 1.24, 12);
				pipe(ochre, [X, sill + 1.95, a], [X, sill + 2.33, a], 1.73, 16);
			}
		}
	} else if (rig === "naval") {
		battery(p, upper, plan);
	} else {
		for (const s of [-1, 1]) {
			const x = s * (beam - 0.45);
			for (let i = 0; i < 4; i++)
				box(
					i % 2 ? steel : teak,
					[x, y + 0.27 + Math.floor(i / 2) * 0.51, at(0.65) + (i % 2) * 0.87],
					[0.59, 0.54, 0.83],
					0.035,
				);
		}
	}
}
