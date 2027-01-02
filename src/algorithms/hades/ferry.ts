/** The boat that everybody crosses in: of black boards, as high at its stern as at its bow, with a lamp before it and a pole to push it by. */
import { hull, floorOf, roomAt } from "../boat/hull";
import type { BoatKind } from "../boat";
import {
	bar,
	board,
	built,
	frame,
	type Of,
	turned,
	within,
} from "../house/pieces";
import { stuffs } from "../house/stuffs";
import { solid } from "../solid";
import { pier, river } from "./plan";
import { bronze, burning, metal } from "./stone";

const kind: BoatKind = {
	long: 6.6,
	wide: 1.55,
	draught: 0.26,
	side: 0.4,
	high: 1.9,
	bow: 0.8,
	stern: 0.62,
	square: [0.05, 0.03],
	flat: 0.4,
};
const tarred: Of = { stuff: "timber", tint: [0.155, 0.145, 0.15], seed: 8 };
const worn: Of = { stuff: "timber", tint: [0.265, 0.24, 0.225], seed: 5 };
/** Where it lies by the pier: its keel's middle, and it looks up the river. */
export const mooring = {
	x: pier.x + pier.wide / 2 + 0.95,
	y: river.y - kind.draught,
	z: pier.to - 4.6,
} as const;

/** Its keel is lowest at y = 0, and it goes along +z. */
export function ferry() {
	const out = built();
	const f = frame([0, 0, 0]);
	const [outer, inner] = [solid(), solid()];
	hull(kind, outer, inner);
	for (const [own, of] of [
		[outer, tarred],
		[inner, worn],
	] as const) {
		const first = out.position.length / 3;
		for (let i = 0; i < own.position.length; i += 3) {
			const [x, y, z] = [
				own.position[i]!,
				own.position[i + 1]!,
				own.position[i + 2]!,
			];
			out.position.push(x, y, z);
			out.normal.push(own.normal[i]!, own.normal[i + 1]!, own.normal[i + 2]!);
			// (Its boards go from end to end.)
			out.grain.push(z, Math.abs(x) * 0.6 + y);
			out.tint.push(...of.tint);
			out.look.push(
				stuffs.indexOf("timber"),
				of.seed!,
				own === outer ? 255 : 170,
			);
		}
		for (const i of own.index) out.index.push(first + i);
	}
	const rim = kind.draught + kind.side;
	for (const t of [0.2, 0.45, 0.68]) {
		const half = roomAt(kind, t, rim - 0.12) + 0.01;
		const z = (t - 0.5) * kind.long;
		board(
			out,
			f,
			[-half, rim - 0.13, z - 0.13],
			[half, rim - 0.09, z + 0.13],
			worn,
			{},
		);
	}
	// The pole lies along it; the lamp hangs from a stem that is bent forward over the bow.
	bar(
		out,
		f,
		[0.24, floorOf(kind) + 0.34, -2.4],
		[0.34, rim + 0.12, 2.7],
		0.05,
		0.05,
		worn,
	);
	const stem = [
		[0, rim + 0.55, 3.02],
		[0, rim + 1.15, 3.1],
		[0, rim + 1.5, 3.32],
		[0, rim + 1.52, 3.6],
	] as const;
	for (let i = 1; i < stem.length; i++)
		bar(out, f, stem[i - 1]!, stem[i]!, 0.07, 0.07, tarred);
	const lantern = within(f, [0, rim + 1.02, 3.58]);
	turned(
		out,
		lantern,
		[0, 0, 0],
		[
			[0, 0],
			[0.1, 0.02],
			[0.1, 0.05],
			[0, 0.05],
		],
		metal(bronze),
		8,
	);
	turned(
		out,
		lantern,
		[0, 0, 0],
		[
			[0.07, 0.05],
			[0.085, 0.17],
			[0.07, 0.29],
		],
		burning,
		8,
	);
	turned(
		out,
		lantern,
		[0, 0, 0],
		[
			[0, 0.29],
			[0.11, 0.29],
			[0.03, 0.4],
			[0.015, 0.52],
			[0, 0.52],
		],
		metal(bronze),
		8,
	);
	return out;
}
