/** Working in metres. Shared by the fixed bearings, the deck and the balance frame. */
import {
	bar,
	board,
	turned,
	type Built,
	type Of,
	type P,
} from "../house/pieces";
import { own } from "./pieces";

export const iron: Of = { stuff: "iron", tint: [0.195, 0.216, 0.22] },
	steel: Of = { stuff: "iron", tint: [0.32, 0.34, 0.34] },
	edge: Of = { stuff: "iron", tint: [0.43, 0.43, 0.398] },
	timber: Of = { stuff: "old-wood", tint: [0.408, 0.312, 0.226] },
	sides = [-1, 1] as const;

export function block(
	out: Built,
	of: Of,
	x: number,
	y: number,
	z: number,
	w: number,
	h: number,
	d: number,
) {
	board(
		out,
		own,
		[x - w / 2, y - h / 2, z - d / 2],
		[x + w / 2, y + h / 2, z + d / 2],
		of,
	);
}

/** A member in the elevation. Choosing the normal along z also works for vertical posts. */
export function member(
	out: Built,
	of: Of,
	a: P,
	b: P,
	z: number,
	high: number,
	deep: number,
) {
	bar(out, own, [...a, z], [...b, z], high, deep, of, [0, 0, 1]);
}

/** Profiles around a horizontal axis, worked from the centreline out on either side. */
export function lathe(
	out: Built,
	of: Of,
	x: number,
	y: number,
	z: number,
	profile: readonly P[],
	n = 16,
) {
	const d = Math.sign(z);
	turned(
		out,
		{ at: [x, y, z], x: [1, 0, 0], y: [0, 0, d], z: [0, -d, 0] },
		[0, 0, 0],
		profile,
		of,
		n,
	);
}

export function rivet(
	out: Built,
	of: Of,
	x: number,
	y: number,
	z: number,
	r = 0.015,
) {
	lathe(
		out,
		of,
		x,
		y,
		z,
		[
			[r, -0.002],
			[r, 0.003],
			[r * 0.7, r * 0.64],
			[0.001, r * 0.82],
		],
		7,
	);
}

/** Split cast-iron housing, foot on mortar bed, cap held down by through bolts. */
export function bearing(
	out: Built,
	x: number,
	y: number,
	d: number,
	bed: number,
	wood: boolean,
) {
	const z = d * 2.055;
	const seat: Of = {
		stuff: wood ? "ashlar" : "concrete",
		tint: [0.47, 0.45, 0.395],
	};
	const top = y - 0.22;
	block(out, seat, x, (top - bed) / 2, z, 0.68, top + bed, 0.27);
	block(out, seat, x, top - 0.05, z, 0.76, 0.1, 0.31);
	block(out, iron, x, top + 0.022, z, 0.56, 0.044, 0.248);
	block(out, steel, x, y - 0.096, z, 0.394, 0.177, 0.206);
	block(out, iron, x, y, z, 0.51, 0.034, 0.247);
	for (const s of sides) {
		const u = x + s * 0.214;
		turned(
			out,
			own,
			[u, y - 0.19, z],
			[
				[0.022, 0],
				[0.022, 0.26],
				[0.001, 0.26],
			],
			steel,
			8,
		);
		turned(
			out,
			own,
			[u, y + 0.02, z],
			[
				[0.041, 0],
				[0.041, 0.033],
				[0.032, 0.041],
				[0.001, 0.041],
			],
			edge,
			6,
		);
	}
	lathe(
		out,
		iron,
		x,
		y,
		z,
		[
			[0.113, -0.45],
			[0.113, -0.105],
			[0.181, -0.105],
			[0.181, 0.11],
			[0.169, 0.123],
			[0.001, 0.123],
		],
		24,
	);
	lathe(
		out,
		steel,
		x,
		y,
		z,
		[
			[0.131, 0.119],
			[0.131, 0.142],
			[0.123, 0.151],
			[0.001, 0.151],
		],
		24,
	);
	lathe(
		out,
		iron,
		x,
		y,
		z,
		[
			[0.074, 0.15],
			[0.074, 0.162],
			[0.001, 0.162],
		],
		20,
	);
	for (let i = 0; i < 6; i++) {
		const a = (i * Math.PI) / 3;
		rivet(
			out,
			edge,
			x + 0.1 * Math.cos(a),
			y + 0.1 * Math.sin(a),
			z + d * 0.15,
			0.013,
		);
	}
}
