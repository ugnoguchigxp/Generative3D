import { add, mix, sub, type V } from "../vector";
import { both, enamel, launch, rail, slab, surface } from "./outfit";
import {
	bone,
	brass,
	dulled,
	glass,
	iron,
	red,
	steel,
	teak,
	type Painter,
} from "./paint";
import type { ShipPlan } from "./ship";

type Outfit = NonNullable<ShipPlan["ocean"]>;
const rope: V = [0.069, 0.048, 0.033];
const spar: V = [0.51, 0.296, 0.123];

/** Raked lower mast and topmast, shrouds, fore-and-aft stays and furled canvas. */
function spars(p: Painter, plan: ShipPlan, outfit: Outfit) {
	const { pipe, panel } = p;
	const { wide, long } = plan.asked;
	const cable = !!outfit.cable;
	let previous: V | undefined;
	for (const [i, mast] of outfit.masts.entries()) {
		const { z, height: h, yards } = mast;
		const y = surface(plan, z);
		const at = (t: number, x = 0): V => [x, y + t * h, z - t * h * 0.046];
		const heel = at(0),
			top = at(1);
		pipe(iron, heel, at(0.052), h * 0.029, 12);
		pipe(spar, at(0.04), at(0.601), h * 0.019, 12, h * 0.012);
		pipe(teak, at(0.59), top, h * 0.012, 10, 0.126);
		for (const t of [0.05, 0.23, 0.46, 0.582, 0.76, 0.963])
			pipe(iron, at(t), at(t + 0.006), h * (t < 0.6 ? 0.021 : 0.014), 10);
		pipe(brass, at(0.992), top, 0.31);
		pipe(teak, at(0.561), at(0.577), h * 0.044, 12, h * 0.079);
		pipe(iron, at(0.576), at(0.582), h * 0.082, 12);
		if (previous) {
			// Approximate the sag between mastheads.
			let a = previous;
			for (let j = 1; j <= 6; j++) {
				const t = j / 6;
				const b: V = [
					0,
					mix(previous[1], top[1], t) - 4 * t * (1 - t) * 1.47,
					mix(previous[2], top[2], t),
				];
				pipe(rope, a, b, 0.077, 5);
				a = b;
			}
		}
		previous = top;
		for (const s of both) {
			const x =
				s * wide * (i === 0 || i === outfit.masts.length - 1 ? 0.276 : 0.367);
			const shroud = (side: number): V => {
				const foot = z + side * long * 0.016;
				return [x, surface(plan, foot), foot];
			};
			const join = at(0.565);
			for (const k of [-1, 0, 1]) pipe(rope, shroud(k), join, 0.087, 5);
			const sides = both.map((k) => sub(shroud(k), join));
			for (let d = 1.18; d < 0.52 * h; d += 0.57) {
				const t = 1 - d / (0.565 * h);
				pipe(rope, add(join, sides[0]!, t), add(join, sides[1]!, t), 0.046, 4);
			}
			// Keep the backstay of the mast ahead of the wheelhouse clear of the passage.
			const foot =
				z -
				long *
					(z > plan.deck.front && z - plan.deck.front < 0.08 * long
						? 0.019
						: 0.037);
			pipe(rope, [x, surface(plan, foot), foot], at(0.941), 0.068, 5);
			pipe(rope, at(0.57, s * h * 0.031), at(0.93), 0.062, 5);
			if (i === 0 || i === outfit.masts.length - 1) {
				const end = long * (i === 0 ? -0.459 : 0.462);
				pipe(
					rope,
					at(0.906),
					[s * wide * 0.129, surface(plan, end), end],
					0.085,
					6,
				);
			}
		}
		if (yards) {
			for (const t of [0.483, 0.677, 0.817]) {
				const span = wide * (0.676 - 0.344 * t);
				for (const s of both) {
					const yard = (f: number): V =>
						add(at(t, span * s * f), [0, 0.24 * f, 0.28]);
					pipe(teak, yard(0), yard(1), 0.34, 9, 0.164);
					pipe(rope, at(t + 0.155), yard(0.968), 0.067, 5);
					for (let j = 0; j < 5; j++) {
						const a = yard(j / 5),
							b = yard((j + 1) / 5);
						pipe(
							bone,
							add(a, [0, -0.186, 0]),
							add(b, [0, -0.186, 0]),
							0.52 - 0.042 * j,
							7,
						);
						pipe(
							rope,
							add(a, [0, -0.186, 0]),
							add(a, [0.052 * s, -0.186, 0]),
							0.548 - 0.042 * j,
							7,
						);
					}
				}
			}
		} else {
			// Fore-and-aft gaff, or paired cargo derricks on the packet.
			for (const sign of cable ? [-1] : both) {
				const tip = add(at(cable ? 0.692 : 0.341), [
					0,
					0,
					sign * long * (cable ? 0.066 : 0.093),
				]);
				pipe(spar, at(cable ? 0.512 : 0.067), tip, 0.372, 10, 0.19);
				pipe(rope, at(cable ? 0.87 : 0.55), tip, 0.078, 5);
				pipe(iron, tip, [0, surface(plan, tip[2]) + 1.45, tip[2]], 0.062, 6);
			}
		}
		if (i === 0 || i === outfit.masts.length - 1) {
			const edge = (j: number, v: number): V =>
				add(at(0.975), [
					0.461 * Math.sin(j * 1.61),
					-v * h * 0.065 - 0.134 * j,
					-j * h * 0.029,
				]);
			for (let j = 0; j < 4; j++) {
				panel(
					i === 0 ? red : bone,
					edge(j, 0),
					edge(j + 1, 0),
					edge(j + 1, 1),
					edge(j, 1),
				);
				if (i !== 0)
					panel(
						red,
						add(edge(j, 0.39), [0.016, 0, 0]),
						add(edge(j + 1, 0.39), [0.016, 0, 0]),
						add(edge(j + 1, 0.61), [0.016, 0, 0]),
						add(edge(j, 0.61), [0.016, 0, 0]),
					);
			}
		}
	}
}

/** Boat cradles, radial davits with falls and cowl ventilators. */
function boats(p: Painter, plan: ShipPlan, outfit: Outfit) {
	const { wide, long } = plan.asked;
	const length = Math.min(9.75, long * 0.045 + (outfit.cable ? 0 : 1.1));
	for (const z of outfit.boats) {
		const y = surface(plan, z);
		for (const s of both) {
			const x = s * (wide / 2 - 1.65);
			launch(p, [x, y + 0.82, z], length, false);
			for (const d of both) {
				const a = z + length * 0.29 * d;
				p.box(teak, [x, y + 0.39, a], [1.83, 0.86, 0.216]);
				const foot: V = [x - s * 1.4, y, a],
					head = add(foot, [0, 3.72, 0]);
				p.pipe(iron, foot, head, 0.178, 8);
				p.pipe(enamel, head, [x, y + 4.29, a], 0.179, 8, 0.122);
				p.pipe(iron, [x, y + 4.29, a], [x, y + 0.96, a], 0.055, 6);
				p.pipe(brass, [x, y + 3.82, a], [x, y + 4.19, a], 0.197, 8);
			}
		}
	}
	for (const stack of plan.stacks) {
		const [, y, z] = stack.at;
		for (const s of both) {
			const x = s * wide * 0.205;
			for (const d of both) {
				const a = z + d * 2.77;
				const h = y + stack.height * (d === 1 ? 0.285 : 0.231);
				p.pipe(bone, [x, y, a], [x, h, a], 0.878, 11);
				p.pipe(brass, [x, h - 0.94, a], [x, h - 0.8, a], 0.962, 11);
				p.pipe(
					bone,
					[x, h - 0.24, a],
					[x, h + 0.44, a + 0.41],
					1.01,
					12,
					1.377,
				);
				p.pipe(
					enamel,
					[x, h + 0.38, a + 0.25],
					[x, h + 0.38, a + 1.08],
					1.39,
					14,
					1.63,
				);
				p.pipe(red, [x, h + 0.38, a + 1.07], [x, h + 0.38, a + 1.11], 1.38, 14);
			}
		}
	}
}

/** The same sheave centre is used to attach the line in the film. */
export function cableLead(plan: ShipPlan, end: "bow" | "stern") {
	const z = plan.ocean!.cable![end];
	const y = surface(plan, z);
	const radius = end === "bow" ? 1.22 : 0.96;
	const centre: V = [0, y + 1.94, z];
	return { centre, radius };
}

function cableWork(
	p: Painter,
	plan: ShipPlan,
	cable: NonNullable<Outfit["cable"]>,
) {
	const { box, pipe } = p;
	const { wide, long } = plan.asked;
	// The tanks lie below deck. Show only the coamings, cable turns and central cones.
	for (const z of cable.tanks) {
		const y = surface(plan, z),
			radius = Math.min(wide * 0.209, long * 0.022);
		const layer = (tint: V, h: number, r: number, high: number, tip = r) =>
			pipe(
				tint,
				[0, y + h, z],
				[0, y + h + high, z],
				2 * radius * r,
				36,
				2 * radius * tip,
			);
		layer(iron, -0.116, 1, 0.74);
		layer(brass, 0.619, 1.012, 0.082);
		layer(rope, 0.7, 0.949, 0.04);
		// Low ridges in the wound cable catch the light without modelling every strand.
		const rim = (a: number, r: number, h: number): V => [
			radius * r * Math.cos(a),
			y + h,
			z + radius * r * Math.sin(a),
		];
		for (let j = 0; j < 48; j++) {
			const a = (j * Math.PI) / 24,
				b = ((j + 1) * Math.PI) / 24;
			for (let k = 0; k < 14; k++) {
				const r = 0.94 - k * 0.042;
				p.panel(
					dulled(teak, 0.59),
					rim(a, r, 0.745),
					rim(b, r, 0.745),
					rim(b, r - 0.018, 0.792),
					rim(a, r - 0.018, 0.792),
				);
				p.panel(
					dulled(teak, 0.37),
					rim(a, r - 0.018, 0.792),
					rim(b, r - 0.018, 0.792),
					rim(b, r - 0.042, 0.745),
					rim(a, r - 0.042, 0.745),
				);
			}
			if (j % 3 === 0) {
				pipe(steel, rim(a, 1.001, 0), rim(a, 1.001, 0.66), 0.098, 6);
				pipe(brass, rim(a, 0.328, 0.895), rim(a, 0.191, 1.61), 0.051, 6);
			}
		}
		layer(steel, 0.74, 0.356, 0.88, 0.19);
		layer(iron, 1.62, 0.203, 0.1);
		layer(brass, 1.72, 0.185, 0.04);
		for (const s of both) {
			pipe(iron, [s * radius, y + 0.38, z], [0, y + 4.23, z], 0.163);
			pipe(iron, [0, y + 4.23, z], [0, y + 0.48, z + s * radius], 0.106);
			pipe(iron, [s * 0.29, y + 4.03, z], [s * 0.37, y + 4.03, z], 0.839, 16);
		}
		pipe(brass, [-0.42, y + 4.03, z], [0.42, y + 4.03, z], 0.68, 16);
		pipe(teak, [0, y + 4.32, z], [radius * 0.64, y + 0.76, z], 0.069);
	}
	for (const end of ["bow", "stern"] as const) {
		const { centre, radius: r } = cableLead(plan, end);
		const bow = end === "bow",
			s = bow ? 1 : -1;
		const [, h, z] = centre;
		const deck = (d: number) => z - s * d;
		const axis = (x: number): V => [x, h, z];
		pipe(iron, axis(-0.59), axis(0.59), 2 * r, 24);
		pipe(brass, axis(-0.82), axis(0.82), 0.47, 16);
		const winch = deck(10.5),
			base = surface(plan, winch);
		box(teak, [0, base + 0.195, winch], [6.1, 0.73, 6.32]);
		for (const side of both) {
			const x = side * 0.614;
			pipe(brass, axis(x), axis(x + side * 0.085), 2 * r + 0.28, 28);
			pipe(iron, axis(x), [side * 1.22, surface(plan, deck(4)), deck(4)], 0.37);
			pipe(iron, axis(x), [side * 1.22, surface(plan, deck(6)), deck(6)], 0.33);
			for (const d of [-1.44, 1.44])
				box(iron, [side * 1.79, base + 1.26, winch + d], [0.34, 2.21, 2.48]);
			if (bow) {
				const peak: V = [0, h + 6.4, z - 1.92];
				pipe(spar, [side * 2.65, base, z - 8.83], peak, 0.537, 10, 0.332);
				pipe(rope, peak, [side * 3.52, surface(plan, z - 16), z - 16], 0.112);
				pipe(rope, peak, axis(x), 0.118);
			}
		}
		for (const d of [-1.44, 1.44]) {
			const at = (x: number): V => [x, base + 2.19, winch + d];
			pipe(steel, at(-2.18), at(2.18), 1.75, 20);
			for (let i = -5; i <= 5; i++)
				pipe(
					i % 2 ? iron : teak,
					at(i * 0.258 - 0.127),
					at(i * 0.258 + 0.127),
					1.852,
					18,
				);
			for (const side of both)
				pipe(brass, at(side * 1.41), at(side * 1.547), 2.16, 20);
		}
		pipe(teak, [0, h + r, z], [0, base + 3.15, winch + s * 1.44], 0.138);
		// Guide the cable past the mast on its port side.
		const tank = bow ? cable.tanks.at(-1)! : cable.tanks[0]!;
		const guide: V = [
			-wide * 0.127,
			surface(plan, tank) + 2.46,
			mix(tank, winch, 0.52),
		];
		pipe(iron, [guide[0], surface(plan, guide[2]), guide[2]], guide, 0.254);
		pipe(brass, add(guide, [-0.36, 0, 0]), add(guide, [0.36, 0, 0]), 0.45, 12);
		const lead = add(guide, [0, 0.236, 0]);
		pipe(teak, [0, surface(plan, tank) + 4.36, tank], lead, 0.093);
		pipe(teak, lead, [0, base + 3.15, winch - s * 1.44], 0.093);
	}
}

export function oceanDeck(
	p: Painter,
	masts: Painter,
	plan: ShipPlan,
	outfit: Outfit,
) {
	spars(masts, plan, outfit);
	boats(p, plan, outfit);
	const { wide, long } = plan.asked;
	const { bridge } = plan;
	const y = bridge.floor;
	// Both bridge wings are supported by the deckhouse.
	for (const s of both) {
		const x = s * (wide / 2 - 0.379),
			z = bridge.front - 2.67;
		slab(p, teak, [x * 0.5, y - 0.238, z], Math.abs(x), 5.54, 0.245, 0.43);
		rail(p, [x, y, z - 2.64], [x, y, z + 2.64], bone);
		for (const d of both) {
			rail(p, [x, y, z + d * 2.64], [s * bridge.half, y, z + d * 2.64], bone);
			p.pipe(
				iron,
				[x, y - 0.2, z + d * 2.15],
				[s * (wide / 2 - 1.61), y - 2.58, z + d * 2.15],
				0.227,
			);
		}
	}
	for (const at of outfit.shafts)
		p.pipe(iron, at, add(at, [0, 0, long * 0.134]), outfit.radius * 0.314, 14);
	if (outfit.cable) {
		cableWork(p, plan, outfit.cable);
		for (const {
			at: [, base, z],
			diameter,
		} of plan.stacks) {
			slab(p, iron, [0, base, z], diameter * 2.21, 9.5, 1.56, 0.637);
			for (const s of both)
				for (let i = -2; i <= 2; i++)
					p.box(
						glass,
						[s * diameter * 1.107, base + 0.995, z + i * 1.52],
						[0.14, 0.69, 1.09],
					);
		}
	} else {
		for (const t of [0.23, 0.648, 0.784]) {
			const z = long * (t - 0.5),
				y = surface(plan, z);
			const length = long * 0.06;
			slab(p, iron, [0, y - 0.07, z], wide * 0.438, length, 0.96, 0.32);
			for (let i = 0; i < 8; i++)
				p.box(
					teak,
					[0, y + 0.96, z + ((i - 3.5) * length) / 8],
					[wide * 0.425, 0.18, length * 0.121],
				);
		}
		for (const s of both)
			rail(
				p,
				[s * bridge.half, y, bridge.back],
				[s * bridge.half, y, plan.houses[0]!.back],
				bone,
			);
	}
}
