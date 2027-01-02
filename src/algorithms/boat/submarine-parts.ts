import { corner, four } from "../solid/pieces";
import { plate, spun, type Flat } from "../solid";
import { add, cross, sub, type V } from "../vector";
import { iron, brass, steel, dulled, type Painter } from "./paint";

export const dark: V = [0.012, 0.017, 0.022],
	graphite: V = [0.032, 0.045, 0.057];
const tau = 2 * Math.PI;

/** Close successive sections. The order round a section and the direction of travel give the outer normal. */
export function skin(
	p: Painter,
	rows: number,
	count: number,
	point: (i: number, j: number, a: number) => V,
	colour: (i: number, j: number) => V,
) {
	const at = (i: number, j: number) =>
		point(i, (j + count) % count, (((j + count) % count) * tau) / count);
	let last: number[] = [];
	for (let i = 0; i < rows; i++) {
		const ring = Array.from({ length: count }, (_, j) => {
			const travel = sub(
				at(Math.min(rows - 1, i + 1), j),
				at(Math.max(0, i - 1), j),
			);
			const across = sub(at(i, j + 1), at(i, j - 1));
			const k = corner(p.out, at(i, j), cross(travel, across));
			p.out.tint.push(...colour(i, j));
			return k;
		});
		if (i)
			for (let j = 0; j < count; j++) {
				const k = (j + 1) % count;
				four(p.out, last[j]!, ring[j]!, ring[k]!, last[k]!);
			}
		last = ring;
	}
}

/** A faired tower. Each row gives height, half beam, trailing and leading edge. */
export function tower(
	p: Painter,
	rows: VesselRow[],
	colour: V,
	roundness = 0.64,
) {
	const signed = (x: number) => Math.sign(x) * Math.abs(x) ** roundness;
	const outline = (i: number, a: number): Flat => {
		const [, w, back, front] = rows[i]!;
		const t = signed(Math.cos(a));
		return [
			-w * signed(Math.sin(a)) * (1 + 0.15 * t),
			(front + back + (front - back) * t) / 2,
		];
	};
	skin(
		p,
		rows.length,
		32,
		(i, _, a) => {
			const [x, z] = outline(i, a);
			return [x, rows[i]![0], z];
		},
		(i) => dulled(colour, i === 0 ? 0.56 : 1),
	);
	const y = rows.at(-1)![0];
	plate(
		p.out,
		Array.from({ length: 32 }, (_, i) =>
			outline(rows.length - 1, (i * tau) / 32),
		),
		"y",
		[y - 0.04, y + 0.01],
	);
	p.colour(colour);
}
type VesselRow = readonly [
	height: number,
	radius: number,
	aft: number,
	fore: number,
];

/** A swept foil with a rounded leading edge and a thin trailing edge. The same shape stands at any roll angle. */
export function foil(
	p: Painter,
	colour: V,
	y: number,
	angle: number,
	root: V,
	tip: V,
) {
	const c = Math.cos(angle),
		s = Math.sin(angle);
	const span = [0, 0.13, 0.8, 0.957, 0.994, 1];
	skin(
		p,
		span.length,
		16,
		(i, _, a) => {
			const t = span[i]!,
				[r, z, chord] = add(root, sub(tip, root), t);
			const round = i === 5 ? 0.045 : i === 4 ? 0.64 : 1;
			const h = Math.sin(a) * chord * 0.087 * (1 + 0.38 * Math.cos(a)) * round;
			return [
				c * r - s * h,
				y + s * r + c * h,
				z + Math.cos(a) * chord * 0.5 * round,
			];
		},
		(i) => dulled(colour, i === 0 ? 0.58 : 1),
	);
	// Close the tip at the last section.
	const [r, z] = tip;
	const edge = p.out.position.length / 3 - 16;
	const centre = corner(p.out, [c * r, y + s * r, z], [c, s, 0]);
	p.colour(colour);
	for (let i = 0; i < 16; i++)
		p.out.index.push(centre, edge + ((i + 1) % 16), edge + i);
}

export function screw(p: Painter, r: number, count: number) {
	const gold = dulled(brass, 0.76);
	p.pipe(gold, [0, 0, -0.32 * r], [0, 0, 0.31 * r], r * 0.23, 16, r * 0.43);
	for (let k = 0; k < count; k++) {
		const turn = (tau * k) / count;
		// Broad twisted blades, swept back towards the outer edge.
		const point = (t: number, a: number): V => {
			const breadth = Math.sqrt(1 - t * t) * (0.163 + 0.17 * t) * r;
			const u = (0.141 + 0.856 * t) * r,
				v = breadth * Math.cos(a);
			const b = turn - t * t * 0.67;
			return [
				Math.cos(b) * u - Math.sin(b) * v,
				Math.sin(b) * u + Math.cos(b) * v,
				-v * (0.86 - 0.43 * t) + Math.sin(a) * r * 0.041 * (1 - 0.87 * t),
			];
		};
		const steps = [0, 0.24, 0.56, 0.77, 0.91, 0.985, 0.9999];
		skin(
			p,
			steps.length,
			8,
			(i, _, a) => point(steps[i]!, -a),
			(i) => (i < 2 ? gold : brass),
		);
	}
}

export function hatch(p: Painter, y: number, z: number, r: number, colour: V) {
	p.pipe(dark, [0, y - 0.1, z], [0, y + 0.045, z], r * 2.2, 16);
	p.pipe(colour, [0, y + 0.04, z], [0, y + 0.11, z], r * 2, 16);
	for (const s of [-1, 1])
		p.box(iron, [s * r * 0.93, y + 0.11, z], [0.12, 0.12, r * 0.8]);
	p.pipe(steel, [-0.16, y + 0.17, z], [0.16, y + 0.17, z], 0.061);
	for (const x of [-0.14, 0.14])
		p.box(iron, [x, y + 0.13, z], [0.045, 0.08, 0.06]);
}

export function scope(
	p: Painter,
	x: number,
	y: number,
	z: number,
	h: number,
	d: number,
	colour: V,
) {
	const top = y + h;
	// Single turned column. Avoid discs inside the sleeves at each change of gauge.
	const base = p.out.position.length;
	spun(
		p.out,
		[
			[d * 0.825, y - 0.085, 1, 0],
			[d * 0.825, y + 0.18, 1, 0],
			[d * 0.5, y + 0.2, 1, 0.1],
			[d * 0.455, y + h * 0.67, 1, 0],
			[d * 0.29, y + h * 0.68, 1, 0],
			[d * 0.29, top - d, 1, 0],
			[d * 0.43, top - d + 0.012, 1, 0],
			[d * 0.43, top + 0.035, 1, 0],
			[0, top + 0.035, 0, 1],
		],
		8,
	);
	for (let i = base; i < p.out.position.length; i += 3) {
		p.out.position[i] = p.out.position[i]! + x;
		p.out.position[i + 2] = p.out.position[i + 2]! + z;
		const band = Math.floor((i - base) / 24);
		p.out.tint.push(
			...(band < 2 ? iron : band < 4 ? colour : band < 6 ? steel : dark),
		);
	}
	p.box(iron, [x, top - d * 0.35, z + d * 0.36], [d * 0.7, d * 0.68, d * 0.64]);
	p.box(
		[0.09, 0.23, 0.26],
		[x, top - d * 0.33, z + d * 0.689],
		[d * 0.53, d * 0.35, 0.018],
	);
}
