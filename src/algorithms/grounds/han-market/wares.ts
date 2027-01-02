import {
	beam,
	cedar,
	rope,
	metal,
	rust,
	wood,
	dye,
	brass,
	type Kit,
} from "./kit";
import { sides } from "./index";
import type { Of } from "../../house/pieces";

/** Coiled straw and bindings, with a cloth knot at the neck. */
export function bale(k: Kit, x: number, y: number, z: number, scale: number) {
	const f = k.local(x, y, z);
	const fibre = dye(0xb29058, "planks");
	f.lathe(
		fibre,
		[0, 0, 0],
		[
			[0.159, 0],
			[0.194, 0.046],
			[0.206, 0.16],
			[0.176, 0.296],
			[0.054, 0.336],
			[0.089, 0.378],
			[0, 0.389],
		].map(([r, h]) => [r! * scale, h! * scale]),
		14,
	);
	for (let i = 0; i < 5; i++) {
		const h = 0.088 + i * 0.019;
		f.lathe(
			rope,
			[0, 0, 0],
			[
				[0.207 * scale, h * scale],
				[0.207 * scale, (h + 0.013) * scale],
			],
			14,
		);
	}
	f.lathe(
		beam,
		[0, 0, 0],
		[
			[0.065 * scale, 0.332 * scale],
			[0.065 * scale, 0.353 * scale],
		],
		14,
	);
	for (const i of sides)
		f.rod(
			rope,
			[i * 0.036 * scale, 0.34 * scale, 0.049 * scale],
			[i * 0.071 * scale, 0.23 * scale, 0.186 * scale],
			0.014,
		);
}

/** Wine is dipped into cups from the central jar. */
export function serve(k: Kit, top: number) {
	for (const i of sides) {
		for (let t = 0; t < 2; t++) {
			const x = i * (0.372 + t * 0.144);
			k.lathe(
				rust,
				[x, top, 1.56],
				[
					[0.033, 0],
					[0.035, 0.023],
					[0.061, 0.064],
					[0.058, 0.073],
					[0.05, 0.073],
					[0.037, 0.044],
					[0, 0.033],
				],
				14,
			);
			k.lathe(
				brass,
				[x, top + 0.061, 1.56],
				[
					[0.061, 0],
					[0.06, 0.008],
				],
				14,
			);
		}
	}
	k.rod(
		rope,
		[-0.012, top + 0.387, 1.36],
		[0.118, top + 0.676, 1.36],
		0.019,
		0.032,
	);
	k.block(cedar, 0.12, top + 0.676, 1.36, 0.035, 0.022, 0.048);
}
export function cover(k: Kit, x: number, y: number, z: number, cloth: Of) {
	const f = k.local(x, y + 0.507, z);
	f.lathe(
		cloth,
		[0, 0, 0],
		[
			[0.134, -0.082],
			[0.091, -0.056],
			[0.117, -0.007],
			[0.104, 0.017],
			[0, 0.027],
		],
		18,
	);
	f.lathe(
		rope,
		[0, 0, 0],
		[
			[0.104, -0.057],
			[0.11, -0.037],
		],
		18,
	);
	for (const i of sides)
		f.rod(rope, [0, -0.043, 0.096], [i * 0.039, -0.123, 0.172], 0.013);
}
export function bolts(
	k: Kit,
	v: number,
	fabric: (n: number) => Of,
	lower: number,
) {
	for (let i = -3; i <= 3; i++) {
		const f = k.local(i * 0.231, lower + 0.109, 1.369);
		const c = fabric(i + 4 + v);
		f.pole(c, [0, 0, -0.23], [0, 0, 0.23], 0.217, 14);
		f.pole(wood, [0, 0, 0.227], [0, 0, 0.25], 0.058, 10);
		for (const j of sides)
			f.pole(rope, [0, 0, j * 0.151], [0, 0, j * 0.169], 0.222, 14);
	}
}
/** Stored next to the rear loading doors, beneath the overhang. */
export function loading(k: Kit, side: number) {
	const f = k.local(1.22 * side, 0, 0.338);
	for (const i of sides) {
		f.block(wood, 0.172 * i, 0.083, 0, 0.067, 0.166, 0.443);
		f.block(cedar, 0.172 * i, 0.136, 0, 0.052, 0.061, 0.48);
	}
	for (let i = 0; i < 5; i++)
		f.block(cedar, 0, 0.172, 0.095 * (i - 2), 0.546, 0.042, 0.089);
	bale(f, 0, 0.193, 0, 1.04);
	for (const i of sides)
		f.rod(beam, [0.264 * i, 0.187, -0.236], [0.264 * i, 0.675, -0.236], 0.036);
	f.rod(wood, [-0.287, 0.675, -0.236], [0.287, 0.675, -0.236], 0.041);
	for (const i of sides)
		f.block(metal, 0.261 * i, 0.645, -0.236, 0.048, 0.046, 0.049);
	const g = k.local(-1.24 * side, 0, 0.316);
	for (let j = 0; j < 5; j++) {
		const x = 0.059 * (j - 2),
			h = 1.2 + 0.3 * Math.sin(j);
		g.pole(j % 2 ? cedar : wood, [x, 0, 0.131], [x + 0.03, h, -0.12], 0.055, 7);
	}
	for (const y of [0.24, 0.29]) g.block(rope, 0, y, 0.079, 0.321, 0.031, 0.131);
}
