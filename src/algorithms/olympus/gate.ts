/** The gate in the clouds, that the Hours keep. */
import { type P, board, frame, within } from "../house/pieces";
import { drape, garland, god, inlaidFloor, lampOn } from "./adorn";
import { beams, column, pediment, roof, thickOf } from "./build";
import { bench, tripod } from "./furnish";
import { paintedWall } from "./paint";
import { type Plan } from "./plan";
import {
	type Yard,
	ashlar,
	gilt,
	marble,
	pale,
	smoothStone,
	stands,
	timber,
} from "./yard";

/** The gate: six columns to either side of a wall with three doors, and nothing in the middle one but mist. */
export const gateForm = {
	high: 6.4,
	way: 2.35,
	deep: 4.7,
	door: [2.05, 5.7] as P,
} as const;
export function gate(yard: Yard, plan: Plan) {
	const { out } = yard;
	const { at, y, turn } = plan.gate;
	const f = frame([at[0], y, at[1]], turn);
	const { high, way, deep, door } = gateForm;
	const of = smoothStone(marble);
	const d = thickOf("doric", high);
	const places = [way, way + 2.85, way + 5.7];
	const half = places[2]!;
	let top = { top: 0, reach: 0 };
	for (const side of [0, Math.PI]) {
		const own = within(f, [0, 0, 0], side);
		for (const x of places)
			for (const s of [1, -1]) {
				column(yard, own, [s * x, deep], "doric", high, of);
				stands(yard, own, [s * x, deep], [d * 0.55, d * 0.55]);
			}
		top = beams(
			yard,
			within(own, [0, 0, deep]),
			"doric",
			d,
			[-half, half],
			high,
			of,
			{ pitch: 2.85, ends: [1, 1] },
		);
		pediment(yard, own, {
			y: top.top,
			half: half + top.reach,
			pitch: 0.25,
			z: deep + top.reach - d * 0.5,
			d,
			of,
		});
	}
	for (const side of [1, -1])
		beams(
			yard,
			within(f, [side * half, 0, 0], (side * Math.PI) / 2),
			"doric",
			d,
			[-deep, deep],
			high,
			of,
			{ pitch: 2.85, ends: [-1, -1] },
		);
	roof(
		yard,
		f,
		half + top.reach,
		[-deep - top.reach + d * 0.3, deep + top.reach - d * 0.3],
		top.top,
		0.25,
	);
	board(out, f, [-half, high + 0.02, -deep], [half, high + 0.2, deep], timber, {
		but: "fblr",
		open: 0.8,
	});
	// The way through has slender columns to either side.
	const slim = high * 0.985;
	for (const s of [1, -1])
		for (const z of [2.9, 1.15, -2.6]) {
			column(yard, f, [s * way, z], "ionic", slim, of);
			stands(yard, f, [s * way, z], [0.4, 0.4]);
		}
	// The wall across it, a little inside, and a smaller door to either side.
	const [z0, z1] = [-0.95, -0.4];
	const wall = ashlar(pale, 60);
	const [dw, dh] = door;
	const [a, b] = [way + 1.5, way + 3];
	for (const s of [1, -1]) {
		for (const [x0, x1] of [
			[dw, a],
			[b, half + d * 0.3],
		] as const) {
			board(
				out,
				f,
				[s > 0 ? x0 : -x1, 0, z0],
				[s > 0 ? x1 : -x0, high, z1],
				wall,
				{ but: "td", laid: true },
			);
			stands(
				yard,
				f,
				[(s * (x0 + x1)) / 2, (z0 + z1) / 2],
				[(x1 - x0) / 2, (z1 - z0) / 2],
			);
		}
		board(out, f, [s > 0 ? a : -b, 3.7, z0], [s > 0 ? b : -a, high, z1], wall, {
			but: "t",
			laid: true,
		});
		for (const z of [z0 - 0.07, z1])
			board(
				out,
				f,
				[s > 0 ? a - 0.2 : -b - 0.2, 3.7, z],
				[s > 0 ? b + 0.2 : -a + 0.2, 4.02, z + 0.07],
				of,
			);
		for (const [z, turn] of [
			[z1, 0],
			[z0, Math.PI],
		] as const)
			for (const [x0, x1] of [
				[dw + 0.3, a - 0.22],
				[b + 0.22, half + d * 0.3],
			] as const)
				paintedWall(
					yard,
					within(f, [0, 0, z], turn),
					s > 0 ? [x0, x1] : [-x1, -x0],
					high,
				);
		// A bench for the Hours, who keep the gate, and a fire by each side of the way.
		bench(yard, f, [s * (half - 1.5), z1 + 0.5], 2.1);
		tripod(yard, f, [s * (way + 1.35), deep + 1.55], 1.75);
		drape(
			yard,
			f,
			[s * (way + 2.25), 3.55, z1 + 0.16],
			[1.36, 2.7],
			s > 0 ? "indigo" : "madder",
			3,
		);
		garland(
			yard,
			f,
			[s * (way + 0.55), high * 0.8, deep + 0.62],
			[s * (way + 2.3), high * 0.8, deep + 0.62],
			0.55,
			{ thick: 0.13 },
		);
		garland(
			yard,
			f,
			[s * (way + 3.4), high * 0.8, deep + 0.62],
			[s * (way + 5.15), high * 0.8, deep + 0.62],
			0.55,
			{ thick: 0.13 },
		);
		lampOn(yard, f, [s * (way + 2.3), high, 2.2], 2.5);
	}
	garland(
		yard,
		f,
		[-way + 0.55, high * 0.8, deep + 0.62],
		[way - 0.55, high * 0.8, deep + 0.62],
		0.8,
		{ thick: 0.15 },
	);
	// He who bore all that was laid on him keeps the door now; and she who brings victory looks the other way.
	god(yard, "heracles", f, [way + 4.3, deep + 2.5], 1.25);
	god(yard, "nike", f, [-way - 4.3, deep + 2.5], 1.25);
	inlaidFloor(yard, f, [-way + 0.45, way - 0.45], [z1 + 0.35, deep - 0.6], {
		border: 0.3,
		panels: false,
	});
	board(out, f, [-dw, dh, z0], [dw, high, z1], wall, { but: "t", laid: true });
	const trim = gilt(yard, 0.2, of);
	for (const z of [z0 - 0.09, z1]) {
		for (const s of [1, -1])
			board(
				out,
				f,
				[s > 0 ? dw - 0.02 : -dw - 0.24, 0, z],
				[s > 0 ? dw + 0.24 : -dw + 0.02, dh, z + 0.09],
				trim,
				{ but: "d" },
			);
		board(out, f, [-dw - 0.34, dh, z], [dw + 0.34, dh + 0.32, z + 0.12], trim);
	}
	return { ...plan.gate, z: (z0 + z1) / 2, half: dw, high: dh };
}
