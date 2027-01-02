/** A hall that one can go into: columns all round it on a stepped floor, walls with an open door, and a roof that may be open to the sky. */
import { board, type Frame, type Of, type P, within } from "../house/pieces";
import type { V } from "../vector";
import {
	column,
	overOf,
	pediment,
	peristyle,
	platform,
	roof,
	thickOf,
	type Order,
} from "./build";
import {
	bronze,
	gilt,
	lies,
	lying,
	metal,
	pale,
	slabs,
	smoothStone,
	stands,
	timber,
	type Yard,
} from "./yard";
import { lampOn } from "./adorn";
import { plate } from "./furnish";
import { drawn, inlaid, paintedWall, strip } from "./paint";

export type HallForm = {
	/** Columns across and along, the corners' among them; how high they are, and thicknesses from one to the next. */
	nx: number;
	nz: number;
	order: Order;
	high: number;
	apart: number;
	/** Steps of 14 cm up to its floor. */
	steps: number;
	/** What its columns and beams are of, and what its walls. */
	of: Of;
	wall: Of;
	/** Metres from the outer columns to the walls: at the sides, before them and behind them. */
	in: readonly [side: number, front: number, back: number];
	/** How far the side walls come forward past the door. */
	porch: number;
	door: P;
	/** What is open to the sky: to either side, and from where to where. */
	sky?: readonly [half: number, from: number, to: number];
	pitch?: number;
};
export function hall(yard: Yard, f: Frame, it: HallForm) {
	const { out, detail } = yard;
	const { nx, nz, order, high, steps, of, wall, sky, pitch = 0.25 } = it;
	const d = thickOf(order, high);
	const apart = it.apart * d;
	const floor = steps * 0.14;
	const [w, l] = [((nx - 1) * apart) / 2, ((nz - 1) * apart) / 2];
	platform(yard, f, [w + d * 0.72, l + d * 0.72], steps, floor, 0.36, of);
	const on = within(f, [0, floor, 0]);
	board(
		out,
		on,
		[-w - d * 0.7, 0, -l - d * 0.7],
		[w + d * 0.7, 0.004, l + d * 0.7],
		slabs(of.stuff === "iron" ? [0.5, 0.46, 0.41] : pale, 190),
		{ but: "dfblr" },
	);
	const { top, reach } = peristyle(yard, on, {
		nx,
		nz,
		apart,
		order,
		high,
		of,
	});
	// The walls, and the door between them.
	const thick = Math.max(0.5, d * 0.5);
	const [cx, front, back] = [w - it.in[0], l - it.in[1], -l + it.in[2]];
	const shut = front - it.porch;
	const [dw, dh] = [it.door[0] / 2, it.door[1]];
	const block = (low: V, up: V, own = wall) => {
		board(out, on, low, up, own, { but: "d", laid: true });
		if (low[1] < 1)
			stands(
				yard,
				on,
				[(low[0] + up[0]) / 2, (low[2] + up[2]) / 2],
				[(up[0] - low[0]) / 2, (up[2] - low[2]) / 2],
			);
	};
	for (const side of [1, -1]) {
		const [a, b] = side > 0 ? [cx - thick, cx] : [-cx, -cx + thick];
		block([a, 0, back], [b, high, front]);
		// (The end of a wall that comes forward is a pillar.)
		board(
			out,
			on,
			[a - 0.07, 0, front - thick * 1.3],
			[b + 0.07, high, front + 0.05],
			of,
			{ but: "d", laid: true },
		);
		const [p, q] = side > 0 ? [dw, cx - thick] : [-cx + thick, -dw];
		block([p, 0, shut - thick], [q, high, shut]);
		if (it.porch > d * 1.6) {
			const at: P = [side * (dw + (cx - dw) * 0.32), front - thick * 0.6];
			column(yard, on, at, order, high, of);
			stands(yard, on, at, [d * 0.5, d * 0.5]);
		}
	}
	block([-cx + thick, 0, back], [cx - thick, high, back + thick]);
	board(out, on, [-dw, dh, shut - thick], [dw, high, shut], wall, {
		laid: true,
	});
	// Paint on all of it: without from the ground up, within a border under the ceiling.
	const deep = (front - back) / 2;
	for (const side of [1, -1]) {
		paintedWall(
			yard,
			within(on, [side * cx, 0, (front + back) / 2], (side * Math.PI) / 2),
			[-deep, deep],
			high,
		);
		paintedWall(
			yard,
			within(on, [0, 0, shut]),
			side > 0 ? [dw + d * 0.26, cx - thick] : [-cx + thick, -dw - d * 0.26],
			high,
		);
		const own = within(
			on,
			[side * (cx - thick), 0, (shut - thick + back + thick) / 2],
			(-side * Math.PI) / 2,
		);
		inlaid(yard, own, (shut - back) / 2 - thick, high);
	}
	paintedWall(yard, within(on, [0, 0, back], Math.PI), [-cx, cx], high);
	inlaid(yard, within(on, [0, 0, back + thick]), cx - thick, high);
	strip(
		yard,
		within(on, [0, dh + d * 0.34, shut]),
		[-dw - d * 0.3, dw + d * 0.3],
		[0, d * 0.3],
		0.012,
		drawn("palmettes", yard.dyes.ink, yard.dyes.main),
	);
	for (const z of [shut - thick - 2.4, back + thick + 2.4])
		for (const side of [1, -1])
			if (
				!sky ||
				Math.abs(z - (sky[1] + sky[2]) / 2) > (sky[2] - sky[1]) / 2 + 0.6
			)
				lampOn(
					yard,
					on,
					[side * (cx - thick) * 0.4, high, z],
					high * 0.45,
					high * 1.5,
				);
	const trim = gilt(yard, 0.25, of);
	for (const z of [shut, shut - thick - 0.09]) {
		for (const side of [1, -1]) {
			const [a, b] = side > 0 ? [dw, dw + d * 0.24] : [-dw - d * 0.24, -dw];
			board(out, on, [a, 0, z], [b, dh, z + 0.09], trim, { but: "d" });
		}
		board(
			out,
			on,
			[-dw - d * 0.34, dh, z],
			[dw + d * 0.34, dh + d * 0.3, z + 0.13],
			trim,
		);
	}
	// Two leaves of bronze that stand open inwards.
	const leaf = gilt(yard, 0.6);
	for (const side of [1, -1]) {
		const x = side * (dw - 0.07);
		const long = dw * 0.98;
		board(
			out,
			on,
			[x - 0.06, 0.03, shut - thick - long],
			[x + 0.06, dh - 0.03, shut - thick],
			leaf,
		);
		if (detail)
			for (let k = 0; k < 4; k++)
				for (const [z0, z1] of [
					[0.1, 0.46],
					[0.54, 0.9],
				] as const)
					board(
						out,
						on,
						[x - 0.09, dh * (0.05 + k * 0.237), shut - thick - long * z1],
						[
							x + 0.09,
							dh * (0.05 + k * 0.237 + 0.19),
							shut - thick - long * z0,
						],
						gilt(yard, 0.3, metal(bronze)),
					);
		stands(yard, on, [x, shut - thick - long / 2], [0.1, long / 2]);
	}
	// A ceiling of timber over all of it, in squares, and over that the roof.
	const lid = (x0: number, x1: number, z0: number, z1: number) =>
		board(out, on, [x0, high + 0.02, z0], [x1, high + 0.16, z1], timber, {
			but: "fblr",
			open: 0.8,
		});
	if (sky) {
		const [half, z0, z1] = sky;
		lid(-w, w, -l, z0);
		lid(-w, w, z1, l);
		lid(-w, -half, z0, z1);
		lid(half, w, z0, z1);
	} else lid(-w, w, -l, l);
	if (detail > 1) {
		const each = apart / 2;
		const many = Math.round((2 * (cx - thick)) / each);
		for (let k = 1; k < many; k++) {
			const x = -cx + thick + (2 * (cx - thick) * k) / many;
			for (const [a, b] of sky && Math.abs(x) < sky[0]
				? [
						[back, sky[1]],
						[sky[2], front],
					]
				: [[back, front]])
				board(
					out,
					on,
					[x - 0.12, high - 0.16, a!],
					[x + 0.12, high + 0.03, b!],
					timber,
					{ but: "t" },
				);
		}
		const rows = Math.round((front - back) / each);
		for (let k = 1; k < rows; k++) {
			const z = back + ((front - back) * k) / rows;
			for (const [a, b] of sky && z > sky[1] && z < sky[2]
				? [
						[-cx, -sky[0]],
						[sky[0], cx],
					]
				: [[-cx, cx]])
				board(
					out,
					on,
					[a!, high - 0.12, z - 0.1],
					[b!, high + 0.02, z + 0.1],
					timber,
					{ but: "tlr" },
				);
		}
	}
	const eaves = w + reach;
	const ends = l + reach;
	const back_ = d * 0.5;
	for (const turn of [0, Math.PI])
		pediment(yard, within(on, [0, 0, 0], turn), {
			y: top,
			half: eaves,
			pitch,
			z: ends - back_,
			d,
			of,
		});
	const covering: P = [-ends + back_ * 0.6, ends - back_ * 0.6];
	if (sky) {
		const [half, z0, z1] = sky;
		roof(yard, on, eaves, [covering[0], z0], top, pitch);
		roof(yard, on, eaves, [z1, covering[1]], top, pitch);
		roof(yard, on, eaves, [z0, z1], top, pitch, { inner: half });
		// The opening is lined with stone, from the ceiling up through the roof.
		const up = top + (eaves - half) * pitch + 0.42;
		const lining = smoothStone();
		for (const side of [1, -1]) {
			const [a, b] = side > 0 ? [half, half + 0.3] : [-half - 0.3, -half];
			board(out, on, [a, high - 0.1, z0 - 0.3], [b, up, z1 + 0.3], lining, {
				laid: true,
			});
			const own = within(on, [0, 0, side > 0 ? z1 + 0.15 : z0 - 0.15]);
			const peak = top + eaves * pitch + 0.42;
			plate(
				yard,
				own,
				[
					[-half, high - 0.1],
					[half, high - 0.1],
					[half, up],
					[0, peak],
					[-half, up],
				],
				0.3,
				lining,
			);
			// Painted about its foot, where one looks up at it from the floor.
			const rows: [P, Of][] = [
				[[0.06, 0.38], drawn("key", yard.dyes.ink, yard.dyes.main)],
				[[0.44, 1.24], drawn("palmettes", "cream", yard.dyes.second)],
				[[1.3, 1.5], drawn("tongues", yard.dyes.ink, yard.dyes.main)],
			];
			for (const [face, long, off] of [
				[-side * Math.PI * 0.5, (z1 - z0) / 2, half],
				[side > 0 ? Math.PI : 0, half, (z1 - z0) / 2],
			] as const) {
				const lined = within(on, [0, high - 0.1, (z0 + z1) / 2], face);
				for (const [between, own_] of rows)
					strip(yard, lined, [-long, long], between, -off + 0.012, own_);
			}
		}
	} else roof(yard, on, eaves, covering, top, pitch);
	const peak = floor + top + eaves * pitch;
	lies(yard, on, [0, 0], [w + d * 0.72, l + d * 0.72], 0);
	yard.puts.rooms.push(
		lying(on, [0, (back + shut) / 2], [cx - thick, (shut - back) / 2 - thick]),
	);
	return {
		on,
		floor,
		d,
		apart,
		w,
		l,
		peak,
		over: overOf(order, high),
		inside: { half: cx - thick, from: back + thick, to: shut - thick },
	};
}
