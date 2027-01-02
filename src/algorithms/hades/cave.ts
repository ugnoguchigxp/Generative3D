/** The great hollow that all of it lies in: its walls and its roof, what hangs from it and stands on its floor, and the land. */
import type { Mesh } from "../mesh";
import { randomOf } from "../random";
import { type Field, merged, skinOf } from "../skin";
import { hashU, noise2, ridge2 } from "../value-noise";
import { clamp, mix, smooth, type V } from "../vector";
import {
	cave,
	hall,
	landAt,
	quay,
	river,
	rimAt,
	spout,
	styx,
	tartarus,
	terrace,
	town,
} from "./plan";

const fade = (t: number) => t * t * (3 - 2 * t);
/** Smooth noise in space, 0 to 1. */
function noise3(x: number, y: number, z: number, seed: number) {
	const [ix, iy, iz] = [Math.floor(x), Math.floor(y), Math.floor(z)];
	const [fx, fy, fz] = [fade(x - ix), fade(y - iy), fade(z - iz)];
	const at = (a: number, b: number, c: number) =>
		hashU(
			(Math.imul(ix + a + 4096, 73856093) ^
				Math.imul(iy + b + 4096, 19349663) ^
				Math.imul(iz + c + 4096, 83492791)) +
				seed,
		) / 4294967296;
	const row = (b: number, c: number) => mix(at(0, b, c), at(1, b, c), fx);
	return mix(mix(row(0, 0), row(1, 0), fy), mix(row(0, 1), row(1, 1), fy), fz);
}

/** Rock that goes from the floor to the roof: x, z, and how wide it is where it is thinnest. */
export const pillars = [
	[-150, 104, 9],
	[146, 128, 8],
	[-112, 352, 7],
	[26, 372, 8],
	[-30, 330, 3.6],
	[186, 226, 6],
	[-176, 214, 6],
	[131, 20, 11],
] as const satisfies readonly (readonly [number, number, number])[];
/** The hole in the roof that the pale light comes through. */
export const well = {
	foot: [0, 50, -12],
	way: [-0.07, 0.88, 0.47],
	wide: 12,
} as const;
/** Metres from the middle of that light. */
export function offLight(x: number, y: number, z: number) {
	const [[fx, fy, fz], [a, b, c]] = [well.foot, well.way];
	const [dx, dy, dz] = [x - fx, y - fy, z - fz];
	return Math.hypot(dy * c - dz * b, dz * a - dx * c, dx * b - dy * a);
}

const POWER = 2.5;
/** More than 0 in the rock, less in the hollow; in metres, about. */
export function rockField(seed: number): Field {
	const { x: cx, z: cz, wide, deep, high } = cave;
	return (x, y, z) => {
		const [u, w] = [(x - cx) / wide, (z - cz) / deep];
		const v = Math.max(0, y) / high;
		const level = Math.hypot(u, w);
		const q = (level ** POWER + v ** POWER) ** (1 / POWER) || 1e-6;
		const slope =
			Math.hypot(
				(u / wide) * (level ** (POWER - 2) || 0),
				v ** (POWER - 1) / high,
				(w / deep) * (level ** (POWER - 2) || 0),
			) *
			q ** (1 - POWER);
		let rock = (q - 1) / Math.max(slope, 1 / 300);
		if (rock < -64) rock = -64;
		if (rock < 44) {
			const up = smooth(45, 100, y);
			rock +=
				40 * (noise3(x / 62, y / 48, z / 62, seed) - 0.5) +
				17 * (noise3(x / 23, y / 19, z / 23, seed + 1) - 0.5) +
				7 * (noise3(x / 9.5, y / 9.5, z / 9.5, seed + 2) - 0.5);
			// Great masses hang down from the roof, with deep vaults between them.
			rock +=
				up *
				(30 * ridge2(x / 74 + 3, z / 74, seed + 3) ** 2 +
					15 * ridge2(x / 27, z / 27, seed + 4) ** 2 -
					14);
			// Its walls stand in ledges, some metres each.
			const bed = y / 8.5 + 1.4 * noise2(x / 70, z / 70, seed + 5);
			rock += (1 - up) * 4.6 * (Math.abs((bed % 1) * 2 - 1) - 0.5);
		}
		for (const [px, pz, thin] of pillars) {
			const off = Math.hypot(x - px, z - pz);
			if (off > 62) continue;
			const wide_ =
				thin * (0.75 + 0.6 * noise3(px, y / 11, pz, seed + 6)) +
				21 * Math.exp(-Math.max(0, y) / 13) +
				32 * Math.exp((y - 122) / 23) +
				3 * (noise3(x / 6, y / 14, z / 6, seed + 7) - 0.5);
			rock = merged(rock, wide_ - off, 14);
		}
		// The cliff that the hall goes back into; higher up it leans out over it.
		const face =
			-44 +
			0.004 * x * x +
			24 * smooth(terrace.y + 18, 128, y) +
			15 * (noise3(x / 27, y / 30, 1, seed + 8) - 0.5) +
			6 * (noise3(x / 8, y / 14, 5, seed + 9) - 0.5);
		if (Math.abs(x) < 150) rock = merged(rock, (face - z) * 0.9, 10);
		// Hollowed out: for the hall, for the light, for the river at either end, and for the fire.
		const hollow = (d: number, soft = 6) =>
			void (rock = -merged(-rock, -d, soft));
		hollow(
			Math.max(
				Math.abs(x) - hall.half - 11,
				y - terrace.y - hall.high - 11,
				hall.back - 5 - z,
				z - 30,
			),
			1,
		);
		if (y > 70)
			hollow(
				offLight(x, y, z) -
					well.wide -
					0.12 * Math.max(0, 150 - y) -
					5 * (noise3(x / 9, y / 12, z / 9, seed + 10) - 0.5),
			);
		if (y < 40)
			hollow(
				Math.max(Math.abs(z - (river.from + river.to) / 2) - 23, y - 14) +
					5 * noise3(x / 12, y / 12, z / 12, seed + 11),
			);
		if (y > 80 && Math.abs(x - styx.fall.x) < 24)
			hollow(
				Math.max(
					Math.hypot(x - styx.fall.x, (y - styx.fall.top - 2) * 1.2) - 5.5,
					styx.fall.z - 16 - z,
				),
				4,
			);
		if (x > 150)
			hollow(
				Math.hypot(y - spout.top - 2, z - spout.z) -
					6.5 +
					(x < spout.x - 6 ? 0 : 0.2 * (x - spout.x)),
				4,
			);
		return rock;
	};
}
/** The walls and the roof; `each`: metres from one place that is asked for to the next. */
export function shell(seed: number, each = 4.2) {
	const [from, to]: [V, V] = [
		[-262, -14, -176],
		[262, 186, 424],
	];
	const rock = rockField(seed);
	// (It is closed all round, wherever a hollow would go on past its edge.)
	const closed: Field = (x, y, z) =>
		Math.max(
			rock(x, y, z),
			from[0] + 9 - x,
			x - to[0] + 9,
			from[2] + 9 - z,
			z - to[2] + 9,
		);
	return skinOf(closed, { from, to, each }, 13);
}

/** What stands on the floor: where, and how far out from its middle. */
export type Foot = { x: number; z: number; wide: number };
/** Hanging and standing stone: turned about an upright line, bent a little, wide where it meets the rock. `extra.open` as in the shell; `feet`: those that stand. */
export function dripstone(
	seed: number,
	roof: Mesh,
): { shape: Mesh; feet: Foot[] } {
	const chance = randomOf(seed, 911);
	const [position, normal, open, index]: [
		number[],
		number[],
		number[],
		number[],
	] = [[], [], [], []];
	const feet: Foot[] = [];
	function cone([x, y, z]: V, long: number, wide: number, down: 1 | -1) {
		const sides = long > 12 ? 11 : 7;
		const rows = long > 12 ? 11 : 6;
		const [bend, turn, twist] = [
			long * 0.05 * chance(),
			chance() * 6.283,
			chance() * 6.283,
		];
		const lumps = 0.12 + 0.14 * chance();
		const first = position.length / 3;
		for (let i = 0; i <= rows; i++) {
			const t = i / rows;
			// (It begins inside of the rock, spread out as if it had run down it.)
			const thin =
				wide *
					((1 - t) ** 1.25 * 0.72 + 0.9 * Math.exp(-t * 9)) *
					(1 + lumps * Math.sin(t * long * 0.9 + twist)) +
				0.02;
			const [ox, oz] = [
				Math.cos(turn) * bend * t * t,
				Math.sin(turn) * bend * t * t,
			];
			for (let k = 0; k <= sides; k++) {
				const a = (k / sides) * 2 * Math.PI;
				const r =
					thin *
					(1 +
						0.16 * Math.sin(3 * a + twist) +
						0.09 * Math.sin(5 * a - twist * 2));
				position.push(
					x + ox + Math.cos(a) * r,
					y - down * (t * long - wide * 0.9),
					z + oz + Math.sin(a) * r,
				);
				const lean = (0.72 * wide) / long + 1.3 * Math.exp(-t * 9);
				const l = Math.hypot(1, lean);
				normal.push(Math.cos(a) / l, (-down * lean) / l, Math.sin(a) / l);
				open.push(0.35 + 0.65 * t);
			}
		}
		for (let i = 0; i < rows; i++)
			for (let k = 0; k < sides; k++) {
				const a = first + i * (sides + 1) + k;
				const b = a + sides + 1;
				if (down > 0) index.push(a, a + 1, b, a + 1, b + 1, b);
				else index.push(a, b, a + 1, a + 1, b, b + 1);
			}
	}
	const roofs: number[] = [];
	for (let i = 0; i < roof.normal.length; i += 3)
		if (roof.normal[i + 1]! < -0.62 && roof.position[i + 1]! > 26)
			roofs.push(i);
	// They hang in crowds: some long ones, and many short ones about them.
	for (let k = 0; k < 260; k++) {
		const i = roofs[Math.floor(chance() * roofs.length)]!;
		const at = [0, 1, 2].map((j) => roof.position[i + j]!) as unknown as V;
		const over = at[1] - Math.max(0, landAt(at[0], at[2]));
		const overHall = Math.abs(at[0]) < 34 && at[2] < 14;
		const large = chance() ** 2.2;
		const long = Math.min(over * 0.42, mix(9, 40, large));
		if (!overHall || long < 14)
			cone(at, long, long * mix(0.12, 0.2, chance()), 1);
		for (let m = 0; m < 26; m++) {
			const j = roofs[Math.floor(chance() * roofs.length)]!;
			const near = [0, 1, 2].map((n) => roof.position[j + n]!) as unknown as V;
			if (Math.hypot(near[0] - at[0], near[2] - at[2]) > 60) continue;
			const short = Math.min(over * 0.3, long * mix(0.2, 0.62, chance()));
			cone(near, short, short * mix(0.12, 0.22, chance()), 1);
		}
	}
	for (let k = 0; k < 420; k++) {
		const [x, z] = [mix(-230, 230, chance()), mix(-120, 392, chance())];
		const r = rimAt(x, z);
		if (
			r > 0.95 ||
			(Math.abs(x) < town.half + 12 && z < river.to) ||
			(z > river.from - 16 && z < river.to + 8 && Math.abs(x) < quay.half + 60)
		)
			continue;
		if (
			chance() > clamp((r - 0.5) * 2.4) ||
			Math.hypot(x - tartarus.x, z - tartarus.z) < tartarus.foot + 10
		)
			continue;
		const long = mix(1.5, 13, chance() ** 2);
		const wide = long * mix(0.16, 0.27, chance());
		cone([x, landAt(x, z) - 0.3, z], long, wide, -1);
		// (As wide as it is at the knee.)
		const t = Math.min(1, (0.8 + 0.9 * wide) / long);
		feet.push({
			x,
			z,
			wide: wide * ((1 - t) ** 1.25 * 0.72 + 0.9 * Math.exp(-t * 9)) * 1.2,
		});
	}
	return {
		shape: {
			position: Float32Array.from(position),
			normal: Float32Array.from(normal),
			index: Uint32Array.from(index),
			extra: { open: { size: 1, data: Float32Array.from(open) } },
		},
		feet,
	};
}

/** The land as one face, but for what lies under the town. `extra.open` as in the shell; `extra.green`: how much grows there. */
export function land(each = 2): Mesh {
	const [x0, z0, x1, z1] = [-252, -124, 252, 416];
	const [nx, nz] = [Math.round((x1 - x0) / each), Math.round((z1 - z0) / each)];
	const high = new Float32Array((nx + 1) * (nz + 1));
	for (let j = 0, k = 0; j <= nz; j++)
		for (let i = 0; i <= nx; i++, k++)
			high[k] = landAt(x0 + i * each, z0 + j * each);
	const position = new Float32Array(high.length * 3);
	const normal = new Float32Array(high.length * 3);
	const [open, green] = [
		new Float32Array(high.length),
		new Float32Array(high.length),
	];
	const at = (i: number, j: number) =>
		high[
			Math.min(nz, Math.max(0, j)) * (nx + 1) + Math.min(nx, Math.max(0, i))
		]!;
	for (let j = 0, k = 0; j <= nz; j++)
		for (let i = 0; i <= nx; i++, k++) {
			const [x, y, z] = [x0 + i * each, high[k]!, z0 + j * each];
			position.set([x, y, z], k * 3);
			const [dx, dz] = [
				at(i - 1, j) - at(i + 1, j),
				at(i, j - 1) - at(i, j + 1),
			];
			const l = Math.hypot(dx, 2 * each, dz);
			normal.set([dx / l, (2 * each) / l, dz / l], k * 3);
			const round =
				(at(i - 4, j) + at(i + 4, j) + at(i, j - 4) + at(i, j + 4)) / 4;
			open[k] = clamp(1 - (round - y) / 9, 0.25, 1);
			green[k] =
				smooth(0.84, 0.95, (2 * each) / l) *
				smooth(river.to - 1, river.to + 9, z) *
				(1 - smooth(0.8, 0.92, rimAt(x, z))) *
				smooth(
					tartarus.foot - 14,
					tartarus.foot + 16,
					Math.hypot(x - tartarus.x, z - tartarus.z),
				) *
				(y < 9 ? 1 : 0.15);
		}
	const index: number[] = [];
	for (let j = 0; j < nz; j++)
		for (let i = 0; i < nx; i++) {
			const [x, z] = [x0 + (i + 0.5) * each, z0 + (j + 0.5) * each];
			if (rimAt(x, z) > 1.12 && Math.abs(z - 195) > 32) continue;
			if (Math.abs(x) < town.half - 3 && z > 2 && z < river.from - 3) continue;
			if (Math.abs(x) < terrace.half - 2 && z < -2 && z > terrace.back)
				continue;
			const k = j * (nx + 1) + i;
			index.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2);
		}
	return {
		position,
		normal,
		index: Uint32Array.from(index),
		extra: { open: { size: 1, data: open }, green: { size: 1, data: green } },
	};
}
