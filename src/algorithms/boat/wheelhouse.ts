import type { V } from "../vector";
import {
	bone,
	brass,
	teak,
	iron,
	steel,
	red,
	dulled,
	type Painter,
} from "./paint";
import { both, alloy, ochre } from "./outfit";
import type { ShipPlan } from "./ship";

function dial(
	p: Painter,
	[x, y, z]: V,
	face: number,
	r: number,
	needle: number,
) {
	const pos = (a: number, t: number, d: number): V => [
		x + Math.sin(a) * t * r,
		y + Math.cos(a) * t * r,
		z + face * d,
	];
	const disc = (t: V, rad: number, a: number, b: number) =>
		p.pipe(t, pos(0, 0, a), pos(0, 0, b), rad * r * 2, 24);
	disc(brass, 1, 0, 0.045);
	disc(iron, 0.93, 0.043, 0.052);
	disc(bone, 0.87, 0.051, 0.056);
	for (let i = -6; i <= 6; i++) {
		const a = 0.36 * i;
		p.pipe(
			i > 4 ? red : iron,
			pos(a, i % 2 ? 0.69 : 0.56, 0.057),
			pos(a, 0.81, 0.057),
			r * (i % 2 ? 0.04 : 0.069),
			5,
		);
	}
	p.pipe(
		red,
		pos(needle, -0.16, 0.062),
		pos(needle, 0.72, 0.062),
		r * 0.078,
		6,
	);
	disc(iron, 0.111, 0.062, 0.077);
}

function display(p: Painter, [x, y, z]: V, side: number, radar: boolean) {
	const { pipe, box } = p;
	const lit: V = [0.21, 0.71, 0.54];
	box(iron, [x, y, z], [0.923, 0.576, 0.101], 0.027);
	box([0.019, 0.059, 0.061], [x, y, z + 0.058 * side], [0.813, 0.463, 0.018]);
	const point = (u: number, v: number): V => [x + u, y + v, z + 0.071 * side];
	if (radar) {
		for (const r of [0.088, 0.167, 0.214]) {
			const at = (k: number) =>
				point(r * Math.sin((k * Math.PI) / 8), r * Math.cos((k * Math.PI) / 8));
			for (let i = 0; i < 16; i++) pipe(lit, at(i), at(i + 1), 0.004, 4);
		}
		for (let i = -1; i <= 1; i++)
			pipe(lit, point(0, 0), point(0.136 + i * 0.014, 0.15), 0.006, 4);
	} else {
		for (let i = -3; i <= 3; i++) {
			const x = i * 0.098;
			const h = 0.1 + 0.168 * (1 + Math.sin(i * 3.72)) * 0.76;
			box(i === -2 ? ochre : lit, point(x, h / 2 - 0.16), [0.058, h, 0.006]);
		}
	}
	for (const s of both)
		for (let i = 0; i < 5; i++)
			box(
				i === 1 ? ochre : alloy,
				point(0.309 * s, i * 0.059 - 0.135),
				[0.073, 0.018, 0.012],
			);
}

/** Fixed panels fit within the existing front shelf and the rear lining. */
export function instruments(p: Painter, plan: ShipPlan) {
	const {
		rig,
		bridge: { front, back, half, floor: y },
	} = plan;
	if (rig === "nets") return;
	const { pipe, box } = p;
	const wood = !!plan.sails || !!plan.ocean || rig === "paddle",
		modern = rig === "balcony" || rig === "oil";
	const trim = wood ? teak : rig === "naval" ? steel : iron;
	const z = front - 0.262;
	for (const s of both) {
		const x = s * 1.23;
		box(trim, [x, y + 0.378, z - 0.21], [1.57, 0.71, 0.045]);
		for (let j = -1; j <= 1; j++) {
			const a = x + j * 0.483;
			box(
				wood ? dulled(teak, 0.64) : iron,
				[a, y + 0.394, z - 0.248],
				[0.433, 0.584, 0.031],
			);
			box(trim, [a, y + 0.387, z - 0.272], [0.39, 0.514, 0.019]);
			box(brass, [a, y + 0.553, z - 0.29], [0.122, 0.024, 0.028]);
		}
		if (plan.sails) {
			// Brass binnacle and a glazed compass card.
			pipe(brass, [x, y + 0.891, z], [x, y + 1.177, z], 0.397, 16, 0.28);
			pipe(iron, [x, y + 1.163, z], [x, y + 1.294, z], 0.489, 20);
			pipe(bone, [x, y + 1.29, z], [x, y + 1.303, z], 0.422, 20);
			for (let i = 0; i < 16; i++) {
				const a = (i * Math.PI) / 8;
				const point = (r: number): V => [
					x + r * Math.sin(a),
					y + 1.309,
					z + r * Math.cos(a),
				];
				pipe(iron, point(i % 4 ? 0.143 : 0.045), point(0.197), 0.016, 5);
			}
			pipe(
				red,
				[x - 0.112, y + 1.32, z - 0.123],
				[x + 0.112, y + 1.32, z + 0.123],
				0.029,
				6,
				0.012,
			);
		} else if (modern) display(p, [x, y + 1.18, z], -1, s === 1);
		else {
			box(trim, [x, y + 1.06, z], [1.06, 0.36, 0.15], 0.024);
			for (let i = -1; i <= 1; i++)
				dial(
					p,
					[x + i * 0.326, y + 1.068, z - 0.065],
					-1,
					0.141,
					1.25 * Math.sin(i + s),
				);
		}
		if (!plan.sails)
			for (let i = 0; i < 7; i++) {
				const u = x + (i - 3) * 0.132;
				pipe(
					i === 1 ? red : i === 2 ? ochre : iron,
					[u, y + 0.902, z - 0.159],
					[u, y + 0.954, z - 0.159],
					0.079,
					9,
				);
			}
		const a = s * Math.min(1.84, half - 0.54);
		if (plan.sails) {
			// Belaying pins on the rear bulkhead.
			box(teak, [a, y + 1.484, back + 0.151], [1.18, 0.089, 0.248]);
			for (let i = -2; i <= 2; i++) {
				const u = a + i * 0.205;
				pipe(
					brass,
					[u, y + 1.295, back + 0.202],
					[u, y + 1.664, back + 0.202],
					0.061,
					8,
					0.083,
				);
				pipe(
					teak,
					[u, y + 1.574, back + 0.202],
					[u, y + 1.717, back + 0.202],
					0.107,
					9,
					0.069,
				);
			}
		} else if (modern) display(p, [a, y + 1.54, back + 0.139], 1, s < 0);
		else {
			box(
				wood ? teak : steel,
				[a, y + 1.53, back + 0.128],
				[0.99, 0.611, 0.128],
				0.022,
			);
			for (const v of both)
				dial(
					p,
					[a + v * 0.239, y + 1.54, back + 0.182],
					1,
					0.203,
					v * 0.88 + s * 0.48,
				);
		}
		pipe(
			wood ? brass : alloy,
			[0.64 * s, y + 2.37, back + 0.106],
			[s * (half - 0.13), y + 2.37, back + 0.106],
			0.046,
		);
		const n = Math.ceil((half - 0.7) / 0.51);
		for (let i = 0; i <= n; i++) {
			const u = s * (0.674 + (i * (half - 0.79)) / n);
			box(trim, [u, y + 0.451, back + 0.13], [0.038, 0.809, 0.031]);
		}
		box(
			wood ? teak : steel,
			[s * 0.602, y + 1.133, back + 0.096],
			[0.083, 2.237, 0.086],
		);
		box(brass, [s * 0.598, y + 1.26, back + 0.166], [0.041, 0.492, 0.049]);
		for (const f of [1.017, 1.51])
			pipe(
				brass,
				[s * 0.6, y + f, back + 0.08],
				[s * 0.6, y + f, back + 0.194],
				0.054,
			);
	}
	if (plan.sails) return;
	box(trim, [0, y + 0.993, z], [1.11, 0.26, 0.148], 0.019);
	for (let i = -1; i <= 1; i++)
		dial(p, [i * 0.305, y + 1.011, z - 0.074], -1, 0.112, i * 0.78 - 0.42);
}
