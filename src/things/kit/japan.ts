/** Shared modelling tools for the pieces of court furniture, ritual and household implements. */
import {
	bent,
	block,
	plate,
	post,
	rounds,
	spun,
	type Flat,
	type V,
} from "../../algorithms/solid";
import type { StuffName } from "../../parts/household/kinds";
import { heap, ringOf } from "./heap";
import { moved } from "./soft";
import type { Made, OneGrip } from "./thing";

export const colour = {
	means: "colour of brocade or painted trim",
	usual: "lacquer-red",
	of: ["lacquer-red", "cotton-blue", "wool-green", "ink", "gold"],
} as const;
export const opening = {
	means: "fraction opened or rolled up",
	usual: 0.85,
	least: 0,
	most: 1,
} as const;
export const bothSides = [-1, 1] as const;
export const circle = Math.PI * 2;
export const polar = (a: number, r: number): Flat => [
	r * Math.sin(a),
	r * Math.cos(a),
];

/** Group by material. Centre the visible extent, taking any grip and seat along. */
export function workshop() {
	const h = heap();
	const box = (m: StuffName, [x, y, z]: V, [w, t, d]: V) =>
		block(
			h.of(m),
			[x - w / 2, y - t / 2, z - d / 2],
			[x + w / 2, y + t / 2, z + d / 2],
			0,
		);
	const rod = (m: StuffName, a: V, b: V, d: number, end = d, n = 6) =>
		post(h.of(m), a, b, [d, end], { bevel: 0, sides: n });
	const face = (m: StuffName, path: readonly Flat[], z: number, t = 0.003) =>
		plate(h.of(m), path, "z", [z, z + t]);
	const dot = (
		m: StuffName,
		x: number,
		y: number,
		z: number,
		r: number,
		n = 12,
	) => face(m, ringOf([x, y], r, n), z, 0.0016);
	const turned = (m: StuffName, at: V, section: readonly Flat[], n = 24) =>
		h.moved(() => spun(h.of(m), rounds(section), n), moved(...at));
	const bead = (m: StuffName, [x, y, z]: V, r: number) =>
		turned(
			m,
			[x, y, z],
			[
				[0, -r],
				[r * 0.81, -r * 0.58],
				[r, 0],
				[r * 0.81, r * 0.58],
				[0, r],
			],
			8,
		);
	const crest = (
		m: StuffName,
		x: number,
		y: number,
		z: number,
		r: number,
		pattern = "plum",
	) => {
		if (pattern === "bars") {
			for (const s of bothSides)
				box(m, [x, y + s * r * 0.36, z], [1.74 * r, 0.41 * r, 0.003]);
			return;
		}
		if (pattern === "diamonds") {
			for (const s of bothSides)
				for (const t of bothSides) {
					const cx = x + s * r * 0.47,
						cy = y + t * r * 0.36;
					face(
						m,
						[
							[cx - r * 0.45, cy],
							[cx, cy + r * 0.33],
							[cx + r * 0.45, cy],
							[cx, cy - r * 0.33],
						],
						z,
					);
				}
			return;
		}
		for (let i = 0; i < 5; i++) {
			const [u, v] = polar((i * circle) / 5, r * 0.63);
			dot(m, x + u, y + v, z, r * 0.35, 9);
		}
		dot(m, x, y, z, r * 0.204, 8);
	};
	const lay = () => {
		for (const [, { box }] of h.boxes()) bent(box, ([x, y, z]) => [x, z, -y]);
	};
	const finish = (
		grip?: OneGrip | { span: number; at: number; z?: number; tilt?: number },
		seat?: number,
	): Made => {
		const centre = (k: 0 | 2) => {
			const [a, b] = h.reach(k);
			return (a + b) / 2;
		};
		const shift = moved(-centre(0), -h.reach(1)[0], -centre(2));
		const parts = h.parts();
		for (const {
			shape: { position: p },
		} of parts) {
			const offset = shift([0, 0, 0]);
			for (let i = 0; i < p.length; i++) p[i] = p[i]! + offset[i % 3]!;
		}
		const out: Made = { parts };
		if (grip && "span" in grip) {
			const hand = (s: number) => ({
				palm: shift([s * grip.span, grip.at, grip.z ?? 0]),
				into: [0, 1, 0] as V,
			});
			out.grips = { both: { left: hand(1), right: hand(-1), tilt: grip.tilt } };
		} else if (grip) out.grips = { one: { ...grip, palm: shift(grip.palm) } };
		if (seat !== undefined)
			out.spots = { seat: { at: shift([0, seat, 0]), wide: 0.35, deep: 0.29 } };
		return out;
	};
	return { h, lay, box, rod, face, dot, turned, bead, crest, finish };
}

/** Choose a contact on the underside of small irregular objects. */
export function carried(made: Made, span: number, tilt = 0) {
	const held = (s: number) => {
		let d = Infinity,
			palm: V = [0, 0, 0];
		for (const {
			shape: { position: p },
		} of made.parts)
			for (let i = 0; i < p.length; i += 3) {
				const score = Math.hypot(p[i]! - s * span, p[i + 1]!, p[i + 2]! * 0.45);
				if (score < d && s * p[i]! > 0) {
					palm = [p[i]!, p[i + 1]!, p[i + 2]!];
					d = score;
				}
			}
		return { palm, into: [0, 1, 0] as V };
	};
	return { ...made, grips: { both: { left: held(1), right: held(-1), tilt } } };
}
/** Hold an upright handle with the thumb towards the top and its decorated face out. */
export function grasp(y: number, about: number): OneGrip {
	return { palm: [-about / 2, y, 0], about, into: [1, 0, 0], along: [0, 0, 1] };
}
