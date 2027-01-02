import { cityWalls } from "../rampart/sections";
import { city, ascent } from "./city";
import { sides } from "./index";
import { doors, lattice } from "./halls";
import {
	Kit,
	column,
	dye,
	beam,
	brass,
	red,
	rope,
	metal,
	wood,
	stone,
	cedar,
	plaster,
	rust,
} from "./kit";
import { roof } from "./roof";
import { randomOf } from "../../random";
import type { V } from "../../vector";

const loam = dye(0xb08a62, "plaster", 44),
	fired = dye(0x786d5e, "brick"),
	grey = dye(0x655d51, "ashlar"),
	cap = dye(0x4b4843, "brick");
const { x, z, foot, crest, height, gate } = city;

/** The two ends of each course meet the adjacent wall on a 45 degree mitre.
 * A course terminating against the gatehouse has a square end. */
function course(
	k: Kit,
	a: number,
	b: number,
	low: number,
	high: number,
	r1: number,
	r2: number,
	c: typeof loam,
) {
	const edge = (end: number, d: number) =>
		Math.abs(end) !== x && Math.abs(end) !== z ? end : end + Math.sign(end) * d;
	for (const sign of sides) {
		const l = sign * r1,
			h = sign * r2;
		k.face(
			c,
			[edge(a, l), low, l],
			[edge(b, l), low, l],
			[edge(b, h), high, h],
			[edge(a, h), high, h],
		);
	}
	k.face(
		high === height ? fired : c,
		[edge(a, r2), high, r2],
		[edge(b, r2), high, r2],
		[edge(b, -r2), high, -r2],
		[edge(a, -r2), high, -r2],
	);
}
function stretch(k: Kit, a: number, b: number, access = false) {
	course(k, a, b, -0.12, 0.69, foot, foot - 0.12, grey);
	course(k, a, b, 0.69, height, foot - 0.19, crest, loam);
	const start = a + (a === -x || a === -z ? 3.48 : 0),
		end = b - (b === x || b === z ? 3.48 : 0);
	const inner = (from: number, to: number) =>
		k.block(
			fired,
			(from + to) / 2,
			height + 0.16,
			-crest + 0.18,
			to - from,
			0.32,
			0.36,
		);
	if (access) {
		inner(start, a < 0 ? -ascent.top : ascent.landing);
		inner(a < 0 ? -ascent.landing : ascent.top, end);
	} else inner(start, end);
	if (access) {
		const centre = a < 0 ? -city.bastion : city.bastion;
		parapet(k, start, centre - 3.27);
		parapet(k, centre + 3.27, end);
	} else parapet(k, start, end);
}
function parapet(k: Kit, start: number, end: number) {
	const length = end - start,
		centre = (end + start) * 0.5;
	k.block(fired, centre, height + 0.338, crest - 0.31, length, 0.676, 0.63);
	k.block(cap, centre, height + 0.69, crest - 0.31, length, 0.07, 0.68);
	const n = Math.round(length / 2.05),
		step = length / n;
	for (let i = 0; i < n; i++) {
		const t = start + (i + 0.5) * step;
		k.block(loam, t, height + 1.03, crest - 0.31, step * 0.71, 0.63, 0.556);
		k.block(fired, t, height + 1.389, crest - 0.31, step * 0.729, 0.103, 0.61);
		k.block(cap, t, height + 1.48, crest - 0.31, step * 0.747, 0.087, 0.66);
		if (i % 3 === 1)
			k.block(wood, t, height - 0.117, crest + 0.128, 0.23, 0.153, 0.4);
	}
}
export const outerWall = cityWalls(2 * x, 2 * z, [
	{ at: [x, 0], width: 2 * gate.halfWidth },
	{ at: [city.north, -z], width: 2 * gate.halfWidth },
]);
export function ramparts() {
	const k = new Kit();
	const draw = (side: typeof outerWall.east) => {
		const f = k.local(side.x, 0, side.z, side.turn);
		for (const { from, to } of side.runs)
			stretch(f, from, to, side === outerWall.east);
		return f;
	};
	draw(outerWall.south);
	draw(outerWall.north);
	draw(outerWall.west);
	const east = draw(outerWall.east);
	// Wild grasses and fragments of stone at the toe of the eastern wall.
	const rng = randomOf(231, 73);
	const reed = [
		dye(0x80804c, "leaves"),
		dye(0x616839, "leaves"),
		dye(0xa79756, "leaves"),
	];
	for (const side of sides)
		for (let j = 0; j < 160; j++) {
			const u = side * (8 + rng() * (z - 13)),
				t = foot + 0.12 + rng() ** 2 * 1.25;
			if (Math.abs(Math.abs(u) - city.bastion) < 4.5) continue;
			const f = east.local(u, 0, t);
			if (j % 3 === 0)
				f.lathe(
					grey,
					[0, 0, 0],
					[
						[0.097, -0.015],
						[0.087, 0.041],
						[0, 0.054],
					],
					6,
				);
			const h = 0.12 + 0.35 * rng();
			for (let n = 0; n < 10; n++) {
				const leaf = f.local(
					0.2 * rng() - 0.1,
					0,
					0.2 * rng() - 0.1,
					rng() * Math.PI * 2,
				);
				const r = h * (0.33 + 0.69 * rng());
				leaf.face(
					reed[n % 3]!,
					[-0.022, 0, 0],
					[0.023, 0, 0],
					[0.009, r, 0.48 * r],
					[0, 1.07 * r, 0.55 * r],
				);
			}
		}
	return k.part;
}
function rail(f: Kit, length: number) {
	const n = Math.ceil(length / 1.6),
		step = length / n;
	for (let j = 0; j <= n; j++) {
		const x = step * j - length / 2;
		f.block(red, x, 0.559, 0, 0.134, 1.118, 0.134);
		f.block(beam, x, 1.122, 0, 0.173, 0.074, 0.173);
		f.block(brass, x, 1.177, 0, 0.089, 0.04, 0.089);
		if (!j) continue;
		f.rod(rust, [x - step, 0.305, 0.028], [x, 0.904, 0.028], 0.059);
		f.rod(wood, [x, 0.305, -0.035], [x - step, 0.915, -0.035], 0.063);
	}
	f.block(red, 0, 0.297, 0, length, 0.123, 0.097);
	f.block(beam, 0, 0.969, 0, length, 0.114, 0.169);
}
/** Open watch shelters at the four corners. */
export function watch() {
	const k = new Kit();
	for (let i = 0; i < 4; i++) {
		const f = k.local(0, 0, 0, (i * Math.PI) / 2);
		f.face(
			grey,
			[-5.05, 0, 5.05],
			[5.05, 0, 5.05],
			[4.89, 0.72, 4.89],
			[-4.89, 0.72, 4.89],
		);
		f.face(
			loam,
			[-4.89, 0.72, 4.89],
			[4.89, 0.72, 4.89],
			[3.48, height, 3.48],
			[-3.48, height, 3.48],
		);
	}
	k.block(fired, 0, height + 0.203, 0, 7, 0.41, 7);
	const deck = k.local(0, height + 0.408, 0);
	for (let i = 0; i < 4; i++) {
		const f = deck.local(0, 0, 0, (i * Math.PI) / 2);
		column(f, -2.587, 2.587, 0, 2.767, 0.274);
		column(f, 0, 2.587, 0, 2.767, 0.239);
		f.block(red, 0, 2.929, 2.587, 6.34, 0.331, 0.284);
		rail(f.local(0, 0, 3.16), 6.32);
	}
	deck.block(wood, 0, 3.125, 0, 6.6, 0.208, 6.6);
	roof(deck, 8.31, 8.31, 3.32, 1.88, 0.65);
	return k.part;
}

/** A lined timber passage. The open leaves fold along the walls, behind the front posts. */
function passage(k: Kit, north: boolean) {
	const d = gate.halfDepth;
	for (const sign of sides) {
		const f = k.local(0, 0, 0, sign === 1 ? 0 : Math.PI);
		f.block(fired, 5.226, 3.067, 0, 5.548, 6.166, 2 * d);
		f.block(grey, 5.243, 0.351, 0, 5.61, 0.742, 2 * d + 0.094);
		f.block(stone, 2.376, 0.197, 0, 0.549, 0.394, 2 * d + 0.109);
		f.block(beam, 2.331, 0.418, 0, 0.384, 0.145, 2 * d + 0.127);
		for (let j = -4; j <= 4; j++) {
			const v = j * 1.596;
			f.block(wood, 2.318, 2.365, v, 0.328, 3.797, 0.347);
			f.block(metal, 2.318, 0.649, v, 0.35, 0.13, 0.367);
			f.block(red, 2.318, 4.197, v, 0.418, 0.29, 0.522);
			if (sign === 1) f.block(beam, 0, 4.387, v, 5.247, 0.325, 0.327);
			if (j !== 4) f.block(cedar, 2.329, 4.251, v + 0.798, 0.38, 0.231, 1.617);
		}
		for (const i of sides) {
			column(f, i * 2.438, d - 0.024, 0.027, 4.45, 0.397);
			f.block(grey, i * 5.55, 1.036, d + 0.026, 4.95, 0.178, 0.19);
			f.block(beam, i * 2.522, 4.622, d, 0.439, 0.433, 0.949);
			f.block(red, i * 2.78, 2.41, d + 0.027, 0.231, 4.168, 0.194);
			f.rod(
				wood,
				[i * 2.49, 3.689, d + 0.052],
				[i * 1.785, 4.416, d + 0.052],
				0.147,
				0.208,
			);
		}
		f.block(red, 0, 4.637, d, 6.71, 0.442, 0.51);
		f.block(beam, 0, 4.887, d + 0.09, 6.94, 0.135, 0.46);
		f.block(rust, 0, 5.36, d + 0.062, 4.89, 0.879, 0.119);
		f.block(wood, 0, 5.819, d + 0.105, 5.172, 0.106, 0.31);
		f.plaque(0, 5.366, d + 0.18, 3.05, 0.682, north ? 7 : 6);
		for (const i of sides)
			for (let j = 0; j < 3; j++)
				f.pole(
					brass,
					[i * (1.756 + j * 0.21), 5.36, d + 0.085],
					[i * (1.756 + j * 0.21), 5.36, d + 0.174],
					0.08,
				);
	}
	k.block(fired, 0, 5.31, 0, 4.93, 1.68, d * 2);
	k.block(wood, 0, 4.53, 0, 4.886, 0.165, d * 2 - 0.257);
	k.block(grey, 0, 6.053, 0, 16.27, 0.253, d * 2 + 0.31);
	k.block(beam, 0, 6.217, 0, 16.37, 0.13, d * 2 + 0.48);
	doors(k.local(0, 0.087, gate.sill), 4.114, 4.04, true);
	k.block(stone, 0, 0.043, gate.sill, 4.39, 0.112, 0.536);
}
function banner(f: Kit, north: boolean) {
	const cloth = dye(north ? 0x395764 : 0x893524, "cloth", 17),
		trim = dye(0xc18f49, "cloth", 2);
	f.block(metal, 0, 0, -0.239, 0.151, 0.256, 0.68);
	f.pole(beam, [-0.943, 0, 0], [0.943, 0, 0], 0.106);
	const point = (u: number, v: number): V => [
		u,
		-v,
		0.09 * Math.sin(7.6 * u + v * 0.52) * Math.min(1, v) + 0.112 * v,
	];
	const n = 16;
	for (let j = 0; j < n; j++) {
		const u = (j - n / 2) * 0.096,
			w = u + 0.096;
		for (let i = 0; i < 12; i++) {
			const v = 0.29 * i;
			f.face(
				j === 0 || j === n - 1 || i === 1 || i === 10 ? trim : cloth,
				point(u, v + 0.29),
				point(w, v + 0.29),
				point(w, v),
				point(u, v),
				[u, -v - 0.29],
			);
		}
		const drop = 3.48 + 0.43 * (1 - Math.abs(u) / 0.768);
		f.face(
			cloth,
			point(u, drop),
			point(w, 3.48 + 0.43 * (1 - Math.abs(w) / 0.768)),
			point(w, 3.48),
			point(u, 3.48),
		);
	}
	for (const i of sides) {
		f.pole(brass, [i * 0.881, 0, 0], [i * 0.978, 0, 0], 0.148);
		for (let j = 0; j < 3; j++) {
			const u = i * (0.156 + 0.246 * j);
			f.block(rope, u, 0, 0, 0.056, 0.148, 0.13);
		}
	}
}
export function cityGate(north = false) {
	const k = new Kit();
	passage(k, north);
	for (const i of sides)
		banner(k.local(i * 5.32, 5.842, gate.halfDepth + 0.448), north);
	const hall = k.local(0, 6.282, 0);
	for (const side of sides) {
		const f = hall.local(0, 0, 0, side === 1 ? 0 : Math.PI);
		rail(f.local(0, 0, 6.347), 15.28);
		for (const i of sides) rail(f.local(i * 7.64, 0, 4.86, Math.PI / 2), 2.975);
		for (let j = -2; j <= 2; j++) {
			const a = j * 3.14;
			column(f, a, 4.294, 0, 3.458, 0.338);
			if (side === 1) f.block(beam, a, 3.744, 0, 0.24, 0.235, 10.29);
			if (j !== 2) {
				const u = a + 1.57;
				f.block(plaster, u, 1.6, 2.799, 3.12, 3.195, 0.249);
				lattice(f, u, 1.863, 2.937, 2.545, 1.678);
				f.block(wood, u, 0.681, 2.987, 3.11, 0.114, 0.175);
				f.block(beam, u, 0.141, 2.94, 3.14, 0.272, 0.15);
				f.block(rust, a, 1.689, 2.969, 0.198, 3.378, 0.182);
			}
		}
		f.block(red, 0, 3.609, 4.294, 14.64, 0.347, 0.394);
		f.block(red, 6.28, 3.604, 0, 0.437, 0.37, 10.232);
		for (const v of [-1.43, 1.43]) column(f, 6.28, v, 0, 3.443, 0.338);
		f.block(plaster, 6.28, 1.65, 0, 0.247, 3.3, 5.722);
		doors(f.local(6.459, 0.04, 0, Math.PI / 2), 2.12, 2.77);
		f.block(wood, 6.424, 2.943, 0, 0.243, 0.206, 2.553);
	}
	hall.block(cedar, 0, 3.891, 0, 14.686, 0.244, 10.57);
	roof(hall, 16.52, 12.34, 4.068, 2.594, 8.64, 0, true);
	return k.part;
}

/** Project the fighting platform past the slope so the gate can be watched from the flank. */
export function bastion() {
	const k = new Kit();
	const base = 7.39,
		top = 6.32;
	for (const i of sides) {
		for (const [lo, hi, w, v, s, t, c] of [
			[0, 0.83, 4.34, 4.23, base, base - 0.12, grey],
			[0.83, height, 4.23, 3.47, base - 0.12, top, loam],
		] as const) {
			k.face(
				c,
				[i * w, lo, crest],
				[i * w, lo, s],
				[i * v, hi, t],
				[i * v, hi, crest],
			);
			if (i === 1) k.face(c, [-w, lo, s], [w, lo, s], [v, hi, t], [-v, hi, t]);
		}
	}
	k.block(fired, 0, height - 0.1, 4.41, 7.04, 0.25, 3.95);
	for (const i of [0, -1, 1]) {
		const f = k.local(
			3.27 * i,
			height,
			i === 0 ? 6.14 : 4.34,
			(i * Math.PI) / 2,
		);
		const count = i === 0 ? 4 : 2;
		f.block(fired, 0, 0.398, 0, count * 1.76, 0.75, 0.48);
		for (let j = 0; j < count; j++) {
			const u = (j + 0.5 - count / 2) * 1.76;
			for (const sign of sides)
				f.block(loam, u + 0.366 * sign, 1.16, 0, 0.574, 0.78, 0.457);
			f.block(fired, u, 1.59, 0, 1.327, 0.15, 0.51);
			f.block(cap, u, 1.71, 0, 1.404, 0.09, 0.588);
		}
	}
	return k.part;
}
