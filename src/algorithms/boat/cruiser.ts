import { type V } from "../vector";
import { glass, iron, steel, teak, bone, type Painter } from "./paint";
import { alloy, both, launch, rail, slab, tier, lamp, surface } from "./outfit";
import type { ShipPlan } from "./ship";

function turret(p: Painter, at: V, facing: number, raised: boolean) {
	const [x, y, z] = at;
	const high = raised ? 4.424 : 1.123;
	const top = y + high;
	p.pipe(steel, [x, y, z], [x, top, z], 7.46, 24);
	p.pipe(iron, [x, top - 0.23, z], [x, top + 0.12, z], 7.84, 24);
	if (raised) {
		const aft = z - facing * 2.08;
		slab(p, steel, [x, y, aft], 10.48, 9.48, high - 0.331, 3.174);
		slab(p, teak, [x, top - 0.353, aft], 10.78, 9.78, 0.17, 3.366);
		for (const s of both) {
			const X = x + s * 5.236;
			for (let k = -1; k <= 1; k++)
				p.pipe(
					iron,
					[X - s * 0.141, top - 1.744, aft + k * 1.51],
					[X + s * 0.088, top - 1.744, aft + k * 1.51],
					0.503,
					12,
				);
			rail(
				p,
				[X, top - 0.175, aft - 1.72],
				[X, top - 0.175, aft + 1.72],
				steel,
			);
		}
	}
	for (let i = 0; i < 18; i++) {
		const a = (i * Math.PI) / 9;
		const P = (v: number): V => [
			x + 3.736 * Math.cos(a),
			v,
			z + 3.736 * Math.sin(a),
		];
		p.pipe(steel, P(y + 0.08), P(top - 0.21), 0.149, 6);
	}
	const first = p.out.position.length;
	const bottom = {
		at: [x, top + 0.09, z] as V,
		wide: 8.86,
		long: 10.36,
		corner: 1.55,
	};
	tier(p, steel, bottom, {
		at: [x, top + 3.997, z - facing * 0.81],
		wide: 7.95,
		long: 8.14,
		corner: 1.2,
	});
	slab(p, alloy, [x, top + 3.96, z - facing * 0.81], 8.03, 8.29, 0.163, 1.24);
	for (const s of both) {
		const X = x + s * 4.366;
		p.pipe(
			steel,
			[X, top + 0.31, z - 3.736],
			[X, top + 0.31, z + 3.736],
			0.14,
			7,
		);
		for (const f of [-2.86, -0.46, 1.86]) {
			p.pipe(
				steel,
				[X, top + 0.37, z + f],
				[X - s * 0.42, top + 3.94, z + f],
				0.114,
				6,
			);
			p.box(iron, [X - s * 0.342, top + 3.19, z + f], [0.137, 0.198, 0.639]);
		}
		for (const d of [-3.164, -2.518])
			p.pipe(
				steel,
				[X, top + 0.534, z + d],
				[X - s * 0.269, top + 4.62, z + d],
				0.089,
				6,
			);
		for (let j = 0; j <= 9; j++) {
			const a = X - s * 0.026 * j;
			p.pipe(
				steel,
				[a, top + 0.73 + j * 0.398, z - 3.164],
				[a, top + 0.73 + j * 0.398, z - 2.518],
				0.082,
				6,
			);
		}
	}
	for (const s of both) {
		p.box(
			steel,
			[x + s * 4.16, top + 2.32, z - facing * 1.85],
			[1.44, 1.05, 1.65],
			0.19,
		);
		p.box(
			glass,
			[x + s * 4.391, top + 2.4, z - facing * 1.01],
			[0.52, 0.26, 0.09],
		);
		p.pipe(
			steel,
			[x + s * 2, top + 4.08, z],
			[x + s * 2, top + 4.35, z],
			0.94,
			12,
		);
	}
	for (const dx of [-1.91, 0, 1.91]) {
		const muzzle = (d: number): V => [
			x + dx,
			top + 1.862 + d * 0.299,
			z + facing * (2.71 + d),
		];
		p.pipe(iron, muzzle(0), muzzle(2.47), 1.694, 16, 1.261);
		p.pipe(bone, muzzle(2.43), muzzle(2.87), 1.289, 16, 1.098);
		p.pipe(iron, muzzle(5.5), muzzle(5.97), 0.915, 12);
		p.pipe(steel, muzzle(1.99), muzzle(6), 1.04, 12, 0.78);
		p.pipe(steel, muzzle(5.99), muzzle(12.88), 0.73, 10, 0.52);
		p.pipe(iron, muzzle(12.59), muzzle(12.97), 0.57, 10);
		p.pipe([0.01, 0.016, 0.017], muzzle(12.958), muzzle(12.99), 0.366, 10);
	}
	// Train the whole gunhouse around its barbette so the three muzzles separate in the broadside view.
	const angle = facing > 0 ? 0.482 : -0.31;
	const c = Math.cos(angle),
		sn = Math.sin(angle);
	for (const a of [p.out.position, p.out.normal]) {
		const ax = a === p.out.position ? x : 0,
			az = a === p.out.position ? z : 0;
		for (let j = first; j < a.length; j += 3) {
			const u = a[j]! - ax,
				v = a[j + 2]! - az;
			a[j] = ax + c * u + sn * v;
			a[j + 2] = az + c * v - sn * u;
		}
	}
}

/** Platforms wrap a single tapered tower. The foretop, rangefinder and radar have different outlines. */
export function director(p: Painter, plan: ShipPlan) {
	const { pipe, box } = p,
		{ bridge } = plan,
		h = bridge.floor + bridge.high,
		z = bridge.back + 1.4;
	const pole = h + 22.97;
	const ring = (d: number, w: number, l: number) => ({
		at: [0, h + d, z + 1.36 - d * 0.14] as V,
		wide: w,
		long: l,
		corner: Math.min(l * 0.36, w * 0.33),
	});
	tier(p, steel, ring(0.13, 7.4, 6.86), ring(10.86, 4.35, 4.42));
	for (const side of both) {
		pipe(
			steel,
			[side * 4.07, h + 0.19, z - 2.44],
			[side * 0.61, pole - 3.44, z],
			0.862,
			12,
			0.341,
		);
		pipe(
			iron,
			[side * 5.73, h + 1.32, z + 2.34],
			[0, pole - 2.32, z],
			0.098,
			6,
		);
	}
	for (const [d, w, l] of [
		[0.298, 10.84, 6.41],
		[4.27, 7.92, 5.86],
		[10.46, 5.67, 4.24],
	] as const) {
		const H = h + d,
			Z = z + 1.36 - d * 0.14;
		slab(p, steel, [0, H, Z], w + 1.09, l + 1.18, 0.29, 1.69);
		slab(p, steel, [0, H + 0.29, Z], w, l, 1.994, 1.43);
		slab(p, iron, [0, H + 1.277, Z], w + 0.154, l + 0.142, 0.735, 1.42);
		slab(p, alloy, [0, H + 2.072, Z], w + 0.696, l + 0.681, 0.202, 1.56);
		for (const s of both) {
			for (let i = -2; i <= 2; i++)
				box(
					steel,
					[s * (w / 2 + 0.064), H + 1.61, Z + (i * (l - 2.82)) / 4],
					[0.154, 0.884, 0.114],
				);
			for (let i = -3; i <= 3; i++)
				box(
					steel,
					[(i * (w - 2.82)) / 6, H + 1.61, Z + s * (l / 2 + 0.074)],
					[0.123, 0.883, 0.116],
				);
			if (d < 8) {
				const X = s * (w / 2 + 0.39);
				slab(p, steel, [X, H + 0.033, Z - 0.796], 3.04, 4.13, 0.258, 0.78);
				lamp(p, [X, H + 0.31, Z - 0.045], 1.27);
				rail(
					p,
					[X + s * 1.46, H + 0.26, Z - 2.11],
					[X + s * 1.46, H + 0.26, Z + 0.572],
					steel,
				);
				// (The lowest lies on the roof: under that is the wheelhouse.)
				if (d > 1)
					pipe(
						steel,
						[X, H + 0.011, Z - 0.796],
						[s * 2.37, H - 2.2, Z],
						0.244,
						7,
					);
			}
		}
		const Y = H + 2.785;
		pipe(steel, [0, H + 2.23, Z], [0, Y + 0.27, Z], 2.65, 16);
		pipe(steel, [-w * 0.769, Y, Z], [w * 0.769, Y, Z], 0.625, 10);
		for (const s of both)
			box(iron, [w * s * 0.74, Y, Z], [0.671, 0.791, 0.931], 0.093);
	}
	pipe(iron, [0, h + 0.21, z], [0, pole, z], 1.22, 12, 0.239);
	for (const d of [16.3, 19.94]) {
		const w = d > 17 ? 5.29 : 7.46;
		pipe(steel, [-w, h + d, z], [w, h + d, z], 0.243, 8);
		for (const s of both)
			pipe(iron, [s * w, h + d, z], [0, h + d + 2.9, z], 0.063);
	}
	for (let k = -7; k <= 7; k++)
		box(iron, [k * 0.523, pole - 0.39, z], [0.102, 2.201, 0.14]);
	for (const dy of [-1.46, -0.793, -0.02, 0.731])
		box(iron, [0, pole + dy, z], [7.41, 0.097, 0.148]);
}

/** The after tripod has transverse and longitudinal bracing visible even in profile. */
function lattice(p: Painter, plan: ShipPlan, z: number, base: number) {
	const { pipe } = p,
		h = 24.68;
	const leg = (s: number, v: number, i: number): V => [
		s * (2.416 - i * 0.29),
		base + (h * i) / 7,
		z + v * (3.37 - i * 0.42) - i * 0.18,
	];
	for (const s of both)
		for (const v of both) {
			pipe(iron, leg(s, v, 0), leg(s, v, 7), 0.582, 10, 0.208);
			for (let i = 0; i < 7; i++) {
				pipe(iron, leg(s, v, i), leg(s, -v, i + 1), 0.234, 6);
				pipe(steel, leg(s, v, i), leg(-s, v, i + 1), 0.174, 6);
				if (v === 1) pipe(iron, leg(s, v, i), leg(s, -v, i), 0.196, 6);
			}
		}
	const tip = base + h + 4.25;
	pipe(iron, [0, base + h - 4, z - 0.97], [0, tip, z - 1.38], 0.429, 9, 0.154);
	for (const i of [2, 4, 6]) {
		const [, H, Z] = leg(0, 0, i);
		slab(p, steel, [0, H, Z], 7.8 - i * 0.63, 7.51 - i * 0.813, 0.272, 0.78);
		for (const s of both) {
			const x = s * (3.659 - i * 0.297);
			pipe(steel, [0, H, Z], [s * 6.9, H, Z], 0.21);
			pipe(iron, [s * 6.9, H, Z], [0, H + 3.65, Z - 0.217], 0.078, 6);
			rail(p, [x, H, Z - 1.41], [x, H, Z + 1.41], iron);
			if (i < 6) lamp(p, [x * 0.72, H + 0.261, Z - 0.46], 1.19);
		}
	}
	const fore = plan.bridge;
	for (const s of both) {
		const A: V = [s * 6.9, base + (6 * h) / 7, z - 1.08];
		for (const f of [0.62, 1]) {
			const M: V = [
				s * 7.46 * f,
				fore.floor + fore.high + 16.3,
				fore.back + 1.4,
			];
			const low: V = [
				(M[0] + A[0]) / 2,
				(M[1] + A[1]) / 2 - 0.946,
				(M[2] + A[2]) / 2,
			];
			pipe(iron, A, low, 0.076, 5);
			pipe(iron, low, M, 0.076, 5);
		}
		pipe(iron, A, [s * plan.asked.wide * 0.34, base, z - 9], 0.077, 5);
	}
}

export function battery(p: Painter, upper: Painter, plan: ShipPlan) {
	const {
		asked: { long, wide },
	} = plan;
	const z = (t: number) => long * (t - 0.5),
		top = plan.houses[1]!.floor;
	for (const t of [0.101, 0.192, 0.735, 0.834])
		turret(
			p,
			[0, surface(plan, z(t)), z(t)],
			t < 0.5 ? -1 : 1,
			t === 0.192 || t === 0.735,
		);
	lattice(upper, plan, z(0.274), top);
	for (const s of both) {
		// Scuttles, ready-use lockers, mushroom ventilators and a chevron breakwater.
		const u = wide * 0.235;
		for (const t of [0.048, 0.137, 0.215, 0.773, 0.891]) {
			const a = z(t),
				x = s * u;
			const h = surface(plan, a);
			p.box(steel, [x, h + 0.33, a], [1.76, 0.76, 2.91], 0.074);
			p.box(iron, [x, h + 0.76, a], [1.86, 0.11, 3.04]);
			for (let k = -1; k <= 1; k++)
				p.box(alloy, [x, h + 0.853, a + k * 0.946], [1.71, 0.085, 0.89]);
			p.pipe(steel, [x, h, a - 2.42], [x, h + 1.52, a - 2.42], 0.72, 12);
			p.pipe(
				steel,
				[x, h + 1.34, a - 2.42],
				[x, h + 1.78, a - 2.42],
				1.23,
				12,
				0.943,
			);
		}
		const panel = (x: number, h: number): V => [
			s * x * wide * 0.363,
			surface(plan, z(0.891 - 0.028 * x)) + h,
			z(0.891 - 0.028 * x),
		];
		p.panel(steel, panel(0, 0), panel(0, 1.43), panel(1, 1.43), panel(1, 0));
		for (let k = 0; k <= 5; k++) {
			const [x, h, a] = panel(k / 5, 1.43);
			p.pipe(steel, [x, h, a], [x, h - 1.44, a - 0.69], 0.14, 6);
		}
		// Side galleries carry deck lockers and local control stations along the boat deck.
		const deckX = s * plan.houses[0]!.half;
		rail(upper, [deckX, top, z(0.236)], [deckX, top, z(0.513)], steel);
		for (let j = 0; j < 14; j++) {
			const a = z(0.246 + j * 0.0191);
			upper.box(
				j % 3 === 1 ? steel : iron,
				[deckX - s * 0.432, top + 0.469, a],
				[0.781, 0.934, 1.677],
			);
			upper.box(
				alloy,
				[deckX - s * 0.427, top + 0.973, a],
				[0.847, 0.089, 1.761],
			);
			if (j % 3 === 0)
				upper.pipe(
					steel,
					[deckX - s * 0.412, top + 1.01, a],
					[deckX - s * 0.413, top + 1.429, a],
					0.168,
				);
		}
		for (const stack of plan.stacks) {
			const x = s * (stack.diameter * 0.5 + 1.015),
				a = stack.at[2];
			for (const d of both) {
				const H = top + (d === 1 ? 4.62 : 5.47);
				upper.pipe(
					steel,
					[x, top, a + d * 1.931],
					[x, H, a + d * 1.931],
					1.246,
					12,
				);
				upper.pipe(
					iron,
					[x, H - 0.22, a + d * 1.931],
					[x, H + 0.18, a + d * 1.931],
					1.533,
					12,
				);
			}
		}
		// Outboard platforms with splinter shields, support knees and ladders step up to the navigating bridge.
		for (const [i, deck] of plan.houses.entries()) {
			const H = deck.floor + deck.high,
				w = deck.half + 0.402;
			const a = deck.front - (i === 0 ? 18 : 2.38),
				b = deck.front - 0.36;
			const X = s * w;
			upper.box(steel, [X, H - 0.15, (a + b) / 2], [1.067, 0.32, b - a]);
			rail(upper, [X + s * 0.484, H, a], [X + s * 0.484, H, b], alloy);
			for (let j = 0; j < 5; j++) {
				const Z = a + ((b - a) * j) / 5;
				upper.pipe(
					steel,
					[X + s * 0.417, H - 0.155, Z],
					[X - s * 0.419, H - 1.49, Z],
					0.192,
					6,
				);
			}
			const A = deck.back + 1.97;
			for (const dz of [-0.41, 0.41])
				upper.pipe(
					iron,
					[X, deck.floor, A + dz],
					[X, H + 0.84, A + dz],
					0.101,
					6,
				);
			for (let j = 0; j < 10; j++)
				upper.pipe(
					alloy,
					[X, deck.floor + 0.329 * j, A - 0.41],
					[X, deck.floor + 0.329 * j, A + 0.41],
					0.096,
					6,
				);
		}
		const X = s * (wide / 2 - 2.211);
		for (const t of [0.498, 0.609]) {
			const a = z(t),
				h = t > 0.54 ? top + 5.7 : top + 2.71;
			upper.pipe(steel, [X, top - 0.38, a], [X, h, a], 2.431, 14);
			upper.pipe(iron, [X, h - 0.05, a], [X, h + 0.15, a], 4.01, 18);
			upper.pipe(steel, [X, h + 0.145, a], [X, h + 0.935, a], 3.848, 18);
			lamp(upper, [X, h + 0.915, a], 1.592);
			upper.pipe(
				steel,
				[X, h - 0.177, a],
				[X - s * 1.477, top - 0.098, a],
				0.293,
			);
		}
		const post = s * wide * 0.261,
			a = z(0.326),
			tip: V = [s * wide * 0.386, top + 12.84, z(0.371)];
		upper.pipe(steel, [post, top, a], [post, top + 6.85, a], 1.253, 14);
		upper.pipe(steel, [post, top + 6.12, a], tip, 0.651, 9, 0.314);
		upper.pipe(steel, [post, top + 3.42, a], tip, 0.279, 8);
		upper.pipe(iron, tip, [post, top + 19.638, z(0.276)], 0.091);
		upper.pipe(iron, tip, [tip[0], top + 5.407, tip[2]], 0.096);
		upper.pipe(
			teak,
			[tip[0], top + 5.239, tip[2]],
			[tip[0], top + 5.842, tip[2]],
			0.383,
			10,
		);
		// Two cutters and their davits on either side of the boat deck.
		const x = s * (wide / 2 - 1.817);
		const deck = top + 2.375;
		slab(
			upper,
			steel,
			[s * (wide / 2 - 2.96), deck - 0.21, z(0.415)],
			3.95,
			long * 0.188,
			0.23,
			0.57,
		);
		for (const t of [0.335, 0.396, 0.47])
			upper.pipe(
				steel,
				[s * (wide / 2 - 2.94), deck - 2.62, z(t)],
				[s * (wide / 2 - 1.3), deck - 0.14, z(t)],
				0.205,
			);

		for (const t of [0.379, 0.455]) {
			const at = z(t),
				u = long * 0.063;
			launch(upper, [x, deck + 0.212, at], u, false);
			slab(
				upper,
				teak,
				[x, deck + u * 0.161, at],
				u * 0.152,
				u * 0.81,
				0.373,
				u * 0.074,
			);
			for (const v of [-0.31, -0.177, 0.177, 0.31])
				upper.box(
					bone,
					[x, deck + u * 0.161 + 0.24, at + v * u],
					[u * 0.164, 0.347, 0.103],
				);
			for (const v of both) {
				const b = at + u * 0.32 * v;
				p.pipe(
					steel,
					[x - s * 1.05, deck, b],
					[x - s * 1.05, deck + 3.43, b],
					0.19,
				);
				p.pipe(
					steel,
					[x - s * 1.05, deck + 3.43, b],
					[x + s * 0.3, deck + 4.21, b],
					0.23,
					8,
					0.112,
				);
				p.pipe(iron, [x + s * 0.3, deck + 4.21, b], [x, deck + 0.8, b], 0.065);
			}
		}
		for (const t of [0.313, 0.543]) {
			const u = z(t),
				b = top;
			const X = s * (wide / 2 - 2.03);
			if (t > 0.5)
				slab(upper, steel, [X, top - 0.39, u], 3.99, 4.61, 0.41, 0.93);
			p.pipe(steel, [X, b, u], [X, b + 2.5, u], 3.71, 14);
			p.pipe(iron, [X, b + 2.49, u], [X, b + 2.69, u], 3.83, 14);
			slab(p, steel, [X, b + 2.64, u], 3.52, 3.06, 1.74, 0.81);
			for (const v of both)
				p.pipe(
					iron,
					[X, b + 3.67, u + v * 0.46],
					[X + s * 1.83, b + 5.61, u + v * 3.66],
					0.256,
					9,
					0.157,
				);
			lamp(p, [X, b + 4.36, u], 0.74);
		}
	}
}
