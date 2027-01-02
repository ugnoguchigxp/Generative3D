import type { V } from "../vector";
import { bone, brass, iron, red, steel, teak, type Painter } from "./paint";
import { alloy, both, enamel, lamp, slab, tier, type Ring } from "./outfit";
import { director } from "./cruiser";
import type { ShipPlan } from "./ship";

/** The exhaust centre at the lip is also the origin of the smoke. */
export function funnels(p: Painter, plan: ShipPlan) {
	const { rig } = plan;
	for (const {
		at: [x, y, z],
		height: h,
		diameter: d,
		lean,
	} of plan.stacks) {
		if (rig === "balcony" || rig === "oil") {
			const liner = rig === "balcony";
			const ring = (f: number, w: number, l: number): Ring => ({
				at: [x, y + h * f, z - lean * f],
				wide: d * w,
				long: d * l,
				corner: d * 0.31,
			});
			const base = ring(0, 1.24, liner ? 1.96 : 1.36),
				lip = ring(0.81, 0.92, 1.18);
			tier(p, liner ? red : iron, base, lip);
			tier(p, iron, lip, ring(0.855, 1.02, 1.29));
			if (liner) {
				tier(p, red, ring(0.712, 0.939, 1.386), ring(0.791, 0.937, 1.723));
				tier(p, iron, ring(0.791, 0.937, 1.723), ring(0.833, 0.967, 1.803));
				for (let k = 0; k < 7; k++) {
					const f = 0.12 + k * 0.093;
					p.box(
						iron,
						[0, y + f * h, z - lean * f + d * (0.98 - f * 0.48)],
						[d * 0.56, 0.61, 0.44],
					);
				}
				for (const s of both)
					for (let j = 0; j < 4; j++) {
						const a = 0.52 + j * 0.051;
						p.pipe(
							enamel,
							[s * d * (0.62 - 0.2 * a), y + a * h, z - lean * a - d * 0.4],
							[s * d * (0.62 - 0.2 * a), y + a * h, z - lean * a + d * 0.4],
							0.21,
						);
					}
			} else {
				tier(p, red, ring(0.43, 1.09, 1.28), ring(0.57, 1.034, 1.25));
				slab(p, bone, [0, y, z], d * 1.46, d * 1.55, 0.98, d * 0.27);
			}
			for (const s of both)
				for (const side of both) {
					const a = s * d * 0.214,
						b = z - lean + side * d * 0.21;
					p.pipe(
						iron,
						[a, y + h * 0.825, b + lean * 0.16],
						[a, y + h, b],
						d * 0.33,
						12,
					);
					p.pipe(steel, [a, y + h - 0.24, b], [a, y + h, b], d * 0.36, 12);
					p.pipe(
						[0.014, 0.016, 0.019],
						[a, y + h - 0.01, b],
						[a, y + h + 0.012, b],
						d * 0.283,
						12,
					);
				}
			continue;
		}
		const steam = rig === "paddle" || rig === "ocean",
			tint = plan.ocean?.cable
				? ([0.108, 0.091, 0.078] as V)
				: steam
					? ([0.912, 0.511, 0.127] as V)
					: steel;
		const at = (f: number): V => [x, y + f * h, z - lean * f];
		p.pipe(tint, at(0), at(0.81), d, 28, d * 0.924);
		p.pipe(steam ? [0.018, 0.021, 0.028] : iron, at(0.8), at(1), d * 0.94, 28);
		p.pipe(steel, at(0), at(0.114), d * 1.19, 20, d * 1.05);
		for (const f of steam ? [0.121, 0.786, 0.984] : [0.15, 0.47, 0.786, 0.984])
			p.pipe(
				f === 0.786 && steam ? brass : iron,
				at(f),
				at(f + 0.016),
				d * (1.05 - 0.04 * f),
				28,
			);
		p.pipe(
			[0.013, 0.015, 0.017],
			at(0.999),
			[x, y + h + 0.009, z - lean],
			d * 0.83,
			24,
		);
		for (const s of both) {
			for (const end of both)
				p.pipe(
					iron,
					[s * d * 0.435, y + h * 0.79, z - lean * 0.79],
					[
						s * plan.asked.wide * (steam ? 0.29 : 0.18),
						y,
						z + end * d * (steam ? 1.73 : 0.72),
					],
					steam ? 0.046 : 0.068,
					5,
				);
			const X = d * s * 0.51;
			p.pipe(
				tint,
				[X, y, z],
				[X, y + h * 0.82, z - lean * 0.82],
				steam ? 0.123 : 0.27,
				9,
			);
		}
	}
}

/** Visual communications, signal yards, antenna stays and repeater platforms. */
export function bridgeTop(roof: Painter, plan: ShipPlan) {
	const { bridge, rig } = plan,
		z = bridge.back + 1.4,
		h = bridge.floor + bridge.high;
	const { box, pipe } = roof;
	const navy = rig === "naval",
		steam = rig === "paddle" || rig === "ocean",
		large = rig === "balcony" || rig === "oil";
	const base = navy ? steel : bone;
	const w = bridge.half;
	box(base, [0, h + 0.08, bridge.front - 2.7], [w * 2 + 0.44, 0.17, 5.91]);
	if (plan.sails) {
		box(teak, [0, h + 0.194, bridge.front - 2.7], [w * 2 + 0.59, 0.144, 6.11]);
		box(
			brass,
			[0, h + 0.287, bridge.front - 2.7],
			[w * 2 + 0.615, 0.065, 6.16],
		);
		return;
	}
	if (rig !== "nets") {
		for (let k = 0; k < 6; k++) {
			const b = bridge.back + 0.26 + k * 0.97;
			box(steam ? teak : alloy, [0, h - 0.049, b], [2 * w, 0.108, 0.082]);
		}
		for (const s of both) {
			const X = s * 1.14;
			box(iron, [X, h - 0.079, z + 0.48], [0.32, 0.144, 1.34]);
			box(enamel, [X, h - 0.15, z + 0.48], [0.29, 0.038, 1.27]);
		}
	}
	if (rig === "oil") {
		const Z = bridge.front - 2.7;
		for (const s of both) {
			for (const d of [-0.64, 0.64]) {
				const X = w * s * 0.67 + d * 1.72;
				pipe(bone, [X, h + 0.2, Z], [X, h + 5.83 - d, Z], 0.373, 9, 0.16);
				pipe(iron, [X, h + 4.9 - d, Z], [X, h + 8.53 - d, Z], 0.079);
			}
			box(bone, [s * (w - 2.54), h + 0.86, Z], [3.44, 1.38, 3.86], 0.192);
			pipe(
				bone,
				[s * w * 0.4, h + 0.3, Z + 1.63],
				[s * w * 0.4, h + 2.14, Z + 1.63],
				1.98,
				18,
			);
			pipe(
				bone,
				[s * w * 0.4, h + 2.13, Z + 1.63],
				[s * w * 0.4, h + 2.89, Z + 1.63],
				1.95,
				18,
				0.91,
			);
		}
	}
	if (large || navy) {
		slab(roof, base, [0, h + 0.15, z + 1.08], 2 * w + 0.73, 6.52, 0.21, 1.85);
		for (const s of both) {
			lamp(roof, [s * (w - 0.9), h + 0.36, z + 2.8], navy ? 1.09 : 0.85);
			for (const f of [0.52, 0.77])
				pipe(
					iron,
					[w * s * f, h + 0.26, z],
					[w * s * f, h + (f === 0.52 ? 5.33 : 3.74), z],
					0.085,
					6,
					0.034,
				);
			pipe(
				base,
				[s * (w - 0.9), h + 0.37, z - 0.97],
				[s * (w - 0.9), h + 0.37, z + 2.77],
				0.079,
			);
		}
	}
	if (navy) return director(roof, plan);
	if (steam) {
		const mid = bridge.front - 2.7;
		box(teak, [0, h + 0.171, mid], [2 * w + 0.61, 0.112, 6.05], 0.04);
		box(brass, [0, h + 0.235, mid], [2 * w + 0.57, 0.038, 6.019]);
		box(enamel, [0, h + 0.29, mid], [2 * w + 0.68, 0.098, 6.11], 0.04);
		for (const s of both) {
			const x = s * (w - 0.63);
			lamp(roof, [x, h + 0.344, z + 2.73], 0.73);
			// Twin, flared steam whistles and the pipe feeding them.
			const X = s * 1.44,
				Y = h + 1.09;
			pipe(brass, [X, h + 0.28, mid], [X, Y, mid], 0.157);
			pipe(brass, [X, Y, mid - 0.22], [X, Y, mid + 0.24], 0.242, 12);
			pipe(brass, [X, Y, mid + 0.22], [X, Y, mid + 0.69], 0.21, 16, 0.458);
			pipe(iron, [X, Y, mid + 0.671], [X, Y, mid + 0.7], 0.37, 16);
		}
		pipe(teak, [0, h + 0.315, z], [0, h + 1.86, z], 0.31, 12, 0.239);
		for (const d of [0.42, 1.63, 1.86])
			pipe(brass, [0, h + d, z], [0, h + d + 0.093, z], 0.409, 14);
		lamp(roof, [0, h + 1.95, z], 0.75);
		return;
	}
	const tall = large ? 10.8 : 5.5;
	pipe(iron, [0, h, z], [0, h + tall, z], large ? 0.46 : 0.23, 12, 0.091);
	if (large) {
		tier(
			roof,
			base,
			{ at: [0, h + 0.33, z + 1.13], wide: 4.2, long: 3.42, corner: 0.64 },
			{ at: [0, h + 6.3, z - 0.31], wide: 1.22, long: 1.67, corner: 0.38 },
		);
	}
	for (const d of [0.29, 0.64, 0.83]) {
		const a = d * tall,
			wing = (large ? 5.4 : 2.28) * (1 - 0.66 * d);
		pipe(steel, [-wing, h + a, z], [wing, h + a, z], large ? 0.18 : 0.104);
		for (const s of both)
			pipe(iron, [s * wing, h + a, z], [0, h + a + 0.17 * tall, z], 0.043);
	}
	box(bone, [0, h + tall * 0.54, z], [large ? 6.6 : 2.18, 0.39, 0.49], 0.06);
}
