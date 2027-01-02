import { treadsOf, stairsValues } from "../climbs";
import { understood } from "../values";
import { randomOf } from "../random";
import { mix, type V } from "../vector";
import {
	rail,
	enamel,
	ocean,
	alloy,
	ochre,
	both,
	tier,
	type Ring,
} from "./outfit";
import { instruments } from "./wheelhouse";
import { net } from "./hull";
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
import type { ShipPlan, Section, House } from "./ship";

export function rib({ z, half, top, keel, rake }: Section, t: number): V {
	const up = Math.abs(t);
	return [
		Math.sign(t) * half * (1 - (1 - up) ** 4),
		mix(keel, top, up ** 1.45),
		z + rake * (1 - up) ** 2,
	];
}

/** Each strip shares its boundary with the next, including the varying sheer at either end. */
export function outside(
	p: Painter,
	deck: Painter,
	plan: ShipPlan,
	/** On which sides an anchor hangs from its hawse; else on both. */
	housed: readonly number[] = both,
) {
	const { sections, tint, asked, rig, seed } = plan;
	const age = { new: 0, used: 0.14, old: 0.5 }[asked.wear];
	const random = randomOf(seed, 17);
	const plank =
		!!plan.sails ||
		!!plan.ocean ||
		rig === "paddle" ||
		rig === "balcony" ||
		rig === "naval";
	const deckTint: V = plank
		? rig === "naval"
			? [0.343, 0.222, 0.13]
			: [0.47, 0.31, 0.18]
		: rig === "oil"
			? [0.262, 0.059, 0.036]
			: [0.174, 0.226, 0.225];
	const rim = (s: Section, side: number): V => [
		side * Math.max(0.06, s.half - 0.1),
		s.top,
		s.z,
	];
	const levels = [
		0, 0.16, 0.33, 0.52, 0.72, 0.9, 1, 1.045, 1.17, 1.37, 1.56, 1.73, 1.88,
		1.91, 1.98, 2,
	];
	// Paint follows the waterline, independently of the bow flare and the height of the keel.
	const skin = (s: Section, side: number, l: number) => {
		const water = Math.pow(
			(asked.draught - s.keel) / (s.top - s.keel),
			1 / 1.45,
		);
		return rib(s, side * (l <= 1 ? l * water : mix(water, 1, l - 1)));
	};
	const stripe =
		rig === "balcony"
			? ocean
			: rig === "naval" || rig === "oil" || plan.flight
				? iron
				: brass;
	for (const side of both) {
		for (let i = 1; i < levels.length; i++) {
			const down = levels[i - 1]!,
				up = levels[i]!;
			net(
				p.out,
				sections.map((s) => [skin(s, side, down), skin(s, side, up)]),
				side === 1 ? -1 : 1,
			);
			p.colour(
				up <= 1 || (rig === "oil" && up <= 1.37)
					? dulled(red, rig === "oil" ? 0.887 : 0.73)
					: up === 1.045
						? rig === "paddle"
							? bone
							: iron
						: up === 1.91
							? stripe
							: dulled(tint, 0.75 + 0.24 * (up - 1)),
			);
		}
		for (let k = 1; k < sections.length; k++) {
			const a = sections[k - 1]!,
				b = sections[k]!;
			const t = a.z / asked.long + 0.5;
			if (rig === "balcony" && a.z >= plan.shoulder) {
				// Attach the painted wave to the chord of each plated strake.
				const wave = (v: Section, base: number): V => {
					const fore = plan.shoulder;
					const f = (v.z - fore) / (asked.long / 2 - fore);
					const u =
						1.35 +
						0.107 * Math.sin(f * Math.PI * 2.18 - 1.19) +
						base * Math.sin(f * Math.PI);
					const high = levels.findIndex((l) => l >= u),
						hi = levels[high]!,
						lo = levels[high - 1]!;
					const P = skin(v, side, lo),
						Q = skin(v, side, hi),
						m = (u - lo) / (hi - lo);
					return [
						mix(P[0], Q[0], m) + side * 0.052,
						mix(P[1], Q[1], m),
						mix(P[2], Q[2], m) + 0.044 * f,
					];
				};
				// At each tip the two edges meet.
				if (a.z === plan.shoulder)
					p.panel(ocean, wave(b, 0.129), wave(a, 0), wave(a, 0), wave(b, 0));
				else
					p.panel(
						ocean,
						wave(a, 0),
						wave(b, 0),
						wave(b, 0.129),
						wave(a, 0.129),
					);
			}
			if (
				rig !== "nets" &&
				a.z <= asked.long * 0.425 &&
				b.z > asked.long * 0.425
			) {
				// The hawse pipe and both flukes are fixed to the flared side of the bow.
				const v = skin(a, side, 1.681);
				const u =
					rig === "barque"
						? 0.91
						: Math.min(
								plan.flight ? 1.93 : 3.37,
								asked.freeboard * (rig === "naval" ? 0.287 : 0.212),
							);
				const at = (x: number, y: number, z: number): V => [
					v[0] + side * u * x,
					v[1] + u * y,
					v[2] + u * z,
				];
				if (plan.sails) {
					p.pipe(
						teak,
						at(0.44, -0.256, -0.669),
						at(0.22, -0.256, 0.891),
						u * 0.21,
						8,
					);
					p.pipe(brass, at(-0.35, 0, 0), at(0.38, 0, 0.25), u * 0.464, 12);
					p.pipe(iron, at(0.35, 0, 0.24), at(0.41, 0, 0.28), u * 0.279, 12);
				} else {
					p.pipe(steel, at(-0.3, 0, 0), at(0.38, 0, 0.25), u * 1.26, 16);
					p.pipe(iron, at(0.35, 0, 0.24), at(0.41, 0, 0.28), u * 0.94, 16);
				}
				if (housed.includes(side)) {
					p.pipe(iron, at(0.23, 0, 0.14), at(0.57, -1.29, 0.26), u * 0.254, 8);
					for (const s of both) {
						const end = at(0.57 - s * 0.35, -1.07, 0.26 + s * 0.78);
						p.pipe(iron, at(0.57, -1.29, 0.26), end, 0.198 * u);
						p.pipe(
							iron,
							end,
							at(0.52 - s * 0.35, -0.59, 0.26 + s * 0.71),
							0.39 * u,
							4,
							0.035 * u,
						);
					}
				}
			}
			if (rig === "oil" || rig === "naval" || plan.flight) {
				// Welded plate courses and painted draft gauges follow the local flare.
				const seam = (v: Section, f: number): V => {
					const [x, h, z] = skin(v, side, f);
					return [x + side * 0.052, h, z + 0.036 * Math.max(0, t - 0.72)];
				};
				for (const f of [1.17, 1.37, 1.56, 1.73])
					p.pipe(
						dulled(rig === "oil" && f < 1.38 ? red : tint, 0.682),
						seam(a, f),
						seam(b, f),
						0.059,
						5,
					);
				const count = Math.ceil((b.z - a.z) / 5.87);
				for (let j = 0; j < count; j++) {
					const point = (f: number): V => {
						const P = seam(a, f),
							Q = seam(b, f);
						return [
							mix(P[0], Q[0], j / count),
							mix(P[1], Q[1], j / count),
							mix(P[2], Q[2], j / count),
						];
					};
					if (a.half === b.half) {
						p.pipe(dulled(tint, 0.76), point(1.37), point(1.98), 0.051, 5);
						if (rig === "oil")
							p.pipe(dulled(red, 0.67), point(1.045), point(1.37), 0.062, 5);
					}
					if (
						rig === "oil" &&
						((t > 0.862 && t < 0.876) || (a.half === b.half && j % 7 === 2))
					) {
						for (let m = 0; m < 23; m++) {
							const f = 1.049 + m * 0.037;
							const P = point(f),
								Q = point(f + 0.037);
							const x = mix(P[0], Q[0], 0.33);
							p.box(
								bone,
								[x + side * 0.058, mix(P[1], Q[1], 0.33), P[2]],
								[0.114, 0.144, m % 5 ? 0.217 : 0.448],
							);
						}
					}
				}
			}
			const wall =
				rig === "paddle"
					? 0.24
					: rig === "oil"
						? 0.91
						: rig === "balcony"
							? 1.32
							: 0.69;
			if (
				!plan.flight &&
				rig !== "barque" &&
				rig !== "nets" &&
				(t >= 0.84 || t < 0.07)
			) {
				const top = (s: Section): V => [side * s.half, s.top + wall, s.z];
				deck.panel(tint, rib(a, side), rib(b, side), top(b), top(a));
				deck.pipe(rig === "paddle" ? brass : alloy, top(a), top(b), 0.11, 7);
			}
			if (rig === "naval" && a.half !== b.half && t > 0.065 && t < 0.908) {
				for (const f of [1.45, 1.784]) {
					const P = skin(a, side, f),
						Q = skin(b, side, f),
						w = (side * (Q[0] - P[0])) / (Q[2] - P[2]);
					const v = (d: number): V => [
						(P[0] + Q[0]) / 2 + side * d,
						(P[1] + Q[1]) / 2,
						(P[2] + Q[2]) / 2 - d * w,
					];
					p.pipe(steel, v(-0.14), v(0.097), 0.641, 10);
					p.pipe(iron, v(0.092), v(0.134), 0.466, 10);
				}
			}
			if (a.half === b.half && rig !== "nets" && !plan.flight && !plan.sails) {
				const dz = b.z - a.z;
				const n = Math.ceil(
					dz / (plan.ocean ? 2.46 : rig === "paddle" ? 2.06 : 3.4),
				);
				for (let j = 0; j < n; j++) {
					const z = mix(a.z, b.z, (j + 0.5) / n),
						x = a.half * side;
					const h = plan.ocean
						? 0.524
						: rig === "balcony"
							? 0.914
							: rig === "paddle"
								? 0.39
								: 0.61;
					if (rig !== "oil")
						for (const f of plan.ocean || rig === "balcony" || rig === "naval"
							? [0.44, 0.74]
							: [0.58]) {
							const y = asked.draught + asked.freeboard * f;
							p.pipe(
								rig === "paddle" || plan.ocean ? brass : iron,
								[x - side * 0.2, y, z],
								[x + side * 0.034, y, z],
								h,
								9,
							);
							p.pipe(glass, [x, y, z], [x + side * 0.055, y, z], h * 0.72, 9);
						}
					if ((j === 0 || j === n - 1) && rig !== "paddle") {
						for (let i = 0; i < 7; i++) {
							const Y = a.top - (i + 1) * 0.16;
							p.box(
								bone,
								[x + side * 0.012, Y, z],
								[0.032, 0.062, i % 3 ? 0.15 : 0.28],
							);
						}
					}
				}
			}
		}
	}
	if (rig === "oil") {
		const bulb = (i: number): [V, number] => {
			const t = (i * Math.PI) / 24;
			return [
				[
					0,
					asked.draught + 0.71 - 1.29 * Math.cos(t),
					asked.long * (0.461 + 0.039 * Math.sin(t)),
				],
				Math.max(0.085, 8.77 * Math.cos(t)),
			];
		};
		for (let i = 0; i < 12; i++) {
			const [a, d] = bulb(i),
				[b, D] = bulb(i + 1);
			p.pipe(dulled(red, 0.812), a, b, d, 24, D);
		}
	}
	for (const [end, s] of [
		[-1, sections[0]!],
		[1, sections.at(-1)!],
	] as const) {
		for (let k = 1; k < levels.length; k++) {
			const a = levels[k - 1]!,
				b = levels[k]!;
			const left = skin(s, -1, b),
				right = skin(s, 1, b);
			const A = skin(s, -1, a),
				B = skin(s, 1, a);
			// At the keel the two bottom corners coincide. Start with the upper edge.
			if (end > 0) p.panel(tint, right, left, A, B);
			else p.panel(tint, left, right, B, A);
		}
		if (!plan.flight && rig !== "barque")
			rail(deck, rim(s, -1), rim(s, 1), bone);
	}
	for (let k = 1; k < sections.length; k++) {
		const a = sections[k - 1]!,
			b = sections[k]!;
		deck.panel(deckTint, rib(a, -1), rib(b, -1), rib(b, 1), rib(a, 1));
		for (const s of [-1, 1]) {
			if (!plan.flight && rig !== "barque")
				rail(deck, rim(a, s), rim(b, s), rig === "naval" ? steel : bone);
			const dz = b.z - a.z;
			const count = Math.floor(dz / 2.3);
			for (let i = 0; i < count; i++) {
				const f = (i + 0.5) / count;
				const z = mix(a.z, b.z, f),
					y = mix(a.top, b.top, f) - 0.68;
				const x = s * (mix(a.half, b.half, f) - 0.01);
				if (age > 0 && random() < age * 2 && a.half === b.half) {
					p.pipe(
						dulled(red, 0.6),
						[x + s * 0.012, y, z],
						[x, y - random() * 0.79, z],
						0.066,
						4,
						0.01,
					);
				}
			}
		}
	}
	if (plan.flight) return;
	// Butt joints and plank seams follow the deck even where it rises towards the stem.
	for (let k = 1; k < sections.length; k++) {
		const a = sections[k - 1]!,
			b = sections[k]!;
		const spacing = plank ? 0.165 : 2.1;
		const seam = dulled(deckTint, plank ? 0.32 : 0.68);
		for (let x = 0; x < Math.max(a.half, b.half) - 0.02; x += spacing) {
			const from = x <= a.half ? 0 : (x - a.half) / (b.half - a.half);
			const to = x <= b.half ? 1 : (x - a.half) / (b.half - a.half);
			const point = (t: number, u: number): V => [
				u,
				mix(a.top, b.top, t) + 0.004,
				mix(a.z, b.z, t),
			];
			for (const side of x === 0 ? [1] : [-1, 1]) {
				const left = side * x - 0.005,
					right = side * x + 0.005;
				deck.panel(
					seam,
					point(from, left),
					point(to, left),
					point(to, right),
					point(from, right),
				);
			}
		}
	}
}

/** Painted life ring with four canvas straps, and a grab line. */
function buoy(p: Painter, x: number, y: number, z: number) {
	const at = (i: number, r: number): V => [
		x + r * Math.cos((Math.PI * i) / 16),
		y + r * Math.sin((Math.PI * i) / 16),
		z,
	];
	for (let i = 0; i < 32; i++) {
		const strap = (i + 1) % 8 < 2;
		p.pipe(
			strap ? bone : red,
			at(i, 0.325),
			at(i + 1, 0.325),
			strap ? 0.127 : 0.118,
		);
		p.pipe(teak, at(i, 0.41), at(i + 1, 0.41), 0.021, 5);
		if (i % 8 === 0) p.pipe(bone, at(i, 0.32), at(i, 0.41), 0.03);
	}
}

function doorway(
	p: Painter,
	x: number,
	y: number,
	z: number,
	half: number,
	direction: number,
	tint: V,
	sailing: boolean,
) {
	const { box } = p;
	const freeSide = x > 0 ? -1 : 1;
	if (!sailing && half + Math.abs(x) > 1.78)
		buoy(p, x + freeSide * 1.22, y + 1.31, z + direction * 0.15);
	for (const s of [-1, 1]) {
		const edge = x + 0.55 * s;
		const wide = half - edge * s;
		box(tint, [edge + (s * wide) / 2, y + 1.1, z], [wide, 2.2, 0.12]);
		box(
			steel,
			[edge + (s * wide) / 2, y + 0.112, z + direction * 0.061],
			[wide, 0.224, 0.026],
		);
		if (wide > 2.84)
			for (let i = 0; i < Math.floor((wide - 1.22) / 1.4); i++) {
				const cx = edge + s * (1.86 + 1.4 * i);
				p.pipe(
					iron,
					[cx, y + 1.42, z],
					[cx, y + 1.42, z + direction * 0.12],
					0.69,
					24,
				);
				p.pipe(
					brass,
					[cx, y + 1.42, z],
					[cx, y + 1.42, z + direction * 0.14],
					0.584,
					24,
				);
				p.pipe(
					glass,
					[cx, y + 1.42, z],
					[cx, y + 1.42, z + direction * 0.143],
					0.502,
					24,
				);
			}
		box(iron, [edge, y + 1.1, z + direction * 0.056], [0.084, 2.2, 0.089]);
	}
	box(tint, [x, y + 2.28, z + direction * 0.245], [1.53, 0.085, 0.65]);
	box(iron, [x, y + 2.2, z + direction * 0.06], [1.18, 0.1, 0.12]);
	box(
		brass,
		[x + 0.76, y + 1.84, z + direction * 0.11],
		[0.15, 0.28, 0.13],
		0.016,
	);
}
/** Sill, sliding leaf, handle, light, cleats and conduit on the working side of the deck. */
function entrance(p: Painter, h: House, plan: ShipPlan) {
	const { door: x, floor: y, front: z } = plan.deck;
	const wood = !!plan.sails || !!plan.ocean || plan.rig === "paddle",
		oil = plan.rig === "oil";
	const trim = wood ? teak : oil ? ochre : iron;
	const { box, pipe } = p;
	box(iron, [x, y + 0.023, z + 0.116], [1.27, 0.046, 0.38]);
	for (let i = -4; i <= 4; i++)
		box(alloy, [x + 0.129 * i, y + 0.051, z + 0.118], [0.04, 0.014, 0.34]);
	// The leaf is parked inside the recess, behind the clear opening.
	box(wood ? teak : steel, [x, y + 1.09, z - 1.416], [1.09, 2.18, 0.078]);
	for (const dx of [-0.456, 0.456])
		box(trim, [x + dx, y + 1.1, z - 1.354], [0.062, 2.12, 0.042]);
	for (const dy of [0.14, 0.98, 2.04])
		box(trim, [x, y + dy, z - 1.354], [0.91, 0.068, 0.042]);
	pipe(brass, [x, y + 1.56, z - 1.39], [x, y + 1.56, z - 1.318], 0.51, 20);
	pipe(glass, [x, y + 1.56, z - 1.327], [x, y + 1.56, z - 1.303], 0.409, 20);
	box(brass, [x + 0.35, y + 1.04, z - 1.267], [0.26, 0.043, 0.078]);
	for (const s of both) {
		const edge = x + s * 0.565;
		for (const dy of [0.28, 0.78, 1.68, 2.04])
			pipe(
				alloy,
				[edge, y + dy, z + 0.087],
				[edge, y + dy, z + 0.119],
				0.045,
				6,
			);
		for (const dy of [0.77, 1.46])
			pipe(trim, [edge, y + dy, z + 0.084], [edge, y + dy, z + 0.22], 0.048);
		pipe(trim, [edge, y + 0.75, z + 0.22], [edge, y + 1.48, z + 0.22], 0.045);
	}
	const lamp = x + 0.76;
	box(enamel, [lamp, y + 1.84, z + 0.18], [0.118, 0.217, 0.049]);
	for (const dy of [1.719, 1.84, 1.965])
		box(iron, [lamp, y + dy, z + 0.207], [0.159, 0.023, 0.06]);
	pipe(iron, [lamp, y + 1.97, z + 0.109], [lamp, y + 2.57, z + 0.109], 0.032);
	const post = h.half - 0.14;
	if (post > x + 0.76) {
		const tube = wood ? brass : oil ? ochre : alloy;
		pipe(tube, [post, y, z + 0.14], [post, y + 2.61, z + 0.14], 0.128);
		for (const f of [0.19, 1.39, 2.38])
			pipe(
				iron,
				[post, y + f, z + 0.14],
				[post, y + f + 0.059, z + 0.14],
				0.16,
			);
		pipe(
			tube,
			[post, y + 2.57, z + 0.14],
			[x - 0.67, y + 2.57, z + 0.14],
			0.074,
		);
	}
	if (wood) {
		// Leaded transom lights and a brass-edged lintel under the overhanging deck.
		const n = Math.ceil((h.half * 2) / 1.24),
			bay = (h.half * 2) / n;
		for (let i = 0; i < n; i++) {
			const X = bay * (i + 0.5) - h.half;
			box(teak, [X, y + 3.095, z + 0.068], [bay - 0.057, 0.578, 0.091]);
			box(glass, [X, y + 3.095, z + 0.129], [bay - 0.165, 0.414, 0.053]);
			box(brass, [X, y + 3.1, z + 0.172], [0.046, 0.445, 0.058]);
		}
		for (const Y of [0.644, 2.732, 3.425]) {
			for (const s of both) {
				const a = h.half * s,
					b = x + s * 0.629;
				box(
					teak,
					[(a + b) / 2, y + Y, z + 0.071],
					[Math.abs(a - b), 0.074, 0.116],
				);
				box(
					brass,
					[(a + b) / 2, y + Y + 0.043, z + 0.131],
					[Math.abs(a - b), 0.022, 0.051],
				);
			}
		}
		for (const s of both) {
			const X = x + s * 0.64;
			box(teak, [X, y + 1.11, z + 0.088], [0.114, 2.215, 0.132]);
			box(brass, [X, y + 1.11, z + 0.165], [0.031, 2.201, 0.026]);
			for (const Y of [0.142, 2.109])
				box(brass, [X, y + Y, z + 0.104], [0.155, 0.135, 0.176]);
		}
		for (const s of both)
			for (let i = 0; i < 3; i++) {
				const a = h.half * s,
					b = x + s * 0.64;
				box(
					teak,
					[(a + b) / 2, y + 0.116 + 0.204 * i, z + 0.071],
					[Math.abs(a - b), 0.195, 0.063],
				);
			}
	} else {
		// Safety markings are inset from the rail and remain flush with the deck.
		const s = plan.deck.rail - 0.39;
		box(oil ? ochre : bone, [s, y + 0.009, z + 2.53], [0.074, 0.007, 5.03]);
		for (let i = 0; i < 7; i++)
			box(
				iron,
				[x + (i - 3) * 0.146, y + 0.009, z + 0.424],
				[0.094, 0.008, 0.105],
			);
	}
}
/** The open promenade wraps the curved ends of each passenger deck. */
function promenade(p: Painter, h: House) {
	const { back, front, half, floor: y, high } = h;
	const z = (front + back) / 2,
		l = front - back;
	const ring = (up: number, inset: number): Ring => ({
		at: [0, y + up, z],
		wide: half * 2 - inset * 2,
		long: l - 2 * inset,
		corner: 5.4 - inset,
	});
	const band = (t: V, a: number, b: number, inset: number) =>
		tier(p, t, ring(a, inset), ring(b, inset));
	band(enamel, 0, high, 0);
	band(glass, 0.32, high - 0.411, -0.102);
	band(ocean, high - 0.415, high - 0.211, -0.13);
	band(enamel, high - 0.22, high, -0.63);
	band(enamel, 0, 0.18, -1.42);
	band([0.09, 0.251, 0.296], 0.18, 0.98, -1.32);
	band(enamel, 0.98, 1.1, -1.38);
	const n = Math.floor((l - 11) / 3.26);
	const bay = (l - 11) / n;
	for (const s of both) {
		const x = half * s;
		for (let i = 0; i <= n; i++) {
			const at = back + 5.5 + bay * i;
			const bank = i / n;
			const pier =
				Math.abs(bank - 0.27) < 0.026 || Math.abs(bank - 0.723) < 0.019;
			p.box(enamel, [x + s * 0.077, y + 1.4, at], [0.114, 2.49, 0.079]);
			if (i % 2 === 0 && !pier)
				p.box(bone, [x + s * 0.65, y + 1.12, at], [1.26, 1.91, 0.051]);
			if (pier && i < n) {
				p.box(
					[0.067, 0.198, 0.232],
					[x + s * 1.41, y + 1.61, at + bay / 2],
					[0.29, 3.19, bay],
				);
				p.box(alloy, [x + s * 1.58, y + 1.41, at], [0.16, 2.84, 0.2]);
			}
		}
		for (let i = -4; i <= 4; i++) {
			p.box(
				enamel,
				[(i * (half - 5.42)) / 4, y + 1.44, z + s * (l / 2 + 0.06)],
				[0.137, 2.55, 0.082],
			);
		}
	}
}
/** The exterior and the steering room use the very same door and mullions. */
export function cabin(p: Painter, h: House, plan: ShipPlan) {
	const { box, pipe } = p;
	const { back, front, half, floor: y, high } = h;
	const length = front - back,
		z = (back + front) / 2;
	const bridge = h.id === "bridge",
		first = h.id === "house-0";
	const wood = !!plan.sails || !!plan.ocean || plan.rig === "paddle";
	const tint =
		plan.rig === "naval" || plan.flight
			? steel
			: wood
				? ([0.267, 0.098, 0.031] as V)
				: plan.rig === "balcony"
					? enamel
					: bone;
	if (!bridge) {
		if (plan.rig === "balcony" && !first) return promenade(p, h);
		box(tint, [0, y + high / 2, back], [half * 2, high, 0.14]);
		if (first) {
			doorway(p, plan.deck.door, y, front, half, 1, tint, !!plan.sails);
			box(tint, [0, y + (high + 2.2) / 2, front], [half * 2, high - 2.2, 0.12]);
			box(iron, [plan.deck.door, y + 1.1, front - 1.5], [1.4, 2.2, 0.11]);
			for (const s of [-1, 1])
				box(
					steel,
					[plan.deck.door + 0.62 * s, y + 1.1, front - 0.76],
					[0.12, 2.2, 1.5],
				);
		} else box(tint, [0, y + high / 2, front], [half * 2, high, 0.14]);
		if (!first) {
			const windows = Math.max(1, Math.floor((half * 2) / 1.8));
			const bay = (2 * half) / windows;
			for (let i = 0; i < windows; i++)
				box(
					glass,
					[-half + (i + 0.5) * bay, y + 1.46, front + 0.072],
					[bay * 0.79, 1.02, 0.07],
				);
		}
		const stripe =
			plan.rig === "paddle"
				? teak
				: plan.rig === "oil"
					? red
					: plan.rig === "balcony"
						? ([0.061, 0.155, 0.228] as V)
						: iron;
		box(
			stripe,
			[0, y + high - 0.23, z],
			[half * 2 + 0.26, 0.14, length + 0.23],
		);
		box(tint, [0, y + high - 0.1, z], [half * 2 + 0.58, 0.2, length + 0.32]);
		for (const s of [-1, 1]) {
			const x = s * half;
			box(tint, [x, y + high / 2, z], [0.12, high, length]);
			const n = Math.floor(length / (plan.rig === "oil" ? 3.5 : 2.2)),
				bay = length / n;
			for (let k = 0; k < n; k++) {
				const at = back + bay * (k + 0.5);
				box(
					glass,
					[x + s * 0.068, y + 1.42, at],
					[0.03, wood ? 1.24 : 1, bay * (plan.rig === "oil" ? 0.34 : 0.59)],
				);
				if (wood) {
					const X = x + s * 0.103;
					box(teak, [X, y + 2.925, at], [0.101, 0.806, bay - 0.092]);
					box(
						glass,
						[X + s * 0.063, y + 2.925, at],
						[0.064, 0.628, bay - 0.238],
					);
					for (const v of [-0.22, 0, 0.22])
						box(
							teak,
							[X + s * 0.126, y + 2.925, at + v * bay],
							[0.071, 0.68, 0.074],
						);
					box(teak, [x + s * 0.09, y + 0.74, at], [0.14, 0.109, bay]);
					box(teak, [x + s * 0.09, y + 2.11, at], [0.14, 0.129, bay]);
					for (const v of [-0.32, 0, 0.32])
						box(
							teak,
							[x + s * 0.091, y + 1.42, at + bay * v],
							[0.089, 1.34, 0.073],
						);
					box(teak, [x + s * 0.088, y + 0.36, at], [0.086, 0.63, bay - 0.04]);
				} else if (plan.rig === "naval") {
					box(iron, [x + s * 0.09, y + 2, at], [0.16, 0.085, bay * 0.71]);
				}
			}
			if (plan.rig === "oil" && !first) {
				box(
					bone,
					[x + s * 0.61, y + high - 0.124, z],
					[1.22, 0.261, length + 0.15],
				);
				rail(
					p,
					[x + s * 1.13, y + high, back],
					[x + s * 1.13, y + high, front],
					enamel,
				);
				for (let i = 0; i < 6; i++) {
					const a = back + 0.57 + ((length - 1.14) * i) / 5;
					pipe(
						bone,
						[x + s * 1.099, y, a],
						[x + s * 1.099, y + high, a],
						0.126,
						7,
					);
				}
			}
			if (!first) rail(p, [x, y, back], [x, y, front], tint);
			if (first) {
				for (const up of [0.35, 2.33])
					pipe(
						wood ? brass : alloy,
						[x + s * 0.17, y + up, back],
						[x + s * 0.17, y + up, front],
						0.064,
						7,
					);
				for (let i = 0; i < n; i++)
					box(
						steel,
						[x + s * 0.127, y + 0.35, back + bay * (i + 0.5)],
						[0.16, 0.18, 0.092],
					);
			}
		}
		if (first) entrance(p, h, plan);
		return;
	}
	doorway(
		p,
		plan.rig === "nets" ? plan.deck.door : 0,
		y,
		back,
		half,
		-1,
		tint,
		!!plan.sails,
	);
	box(tint, [0, y + (high + 2.2) / 2, back], [half * 2, high - 2.2, 0.14]);
	const row = (along: boolean, side: number, width: number) => {
		const place = (
			x: number,
			up: number,
			w: number,
			tall: number,
			colour: V,
		) => {
			if (along) box(colour, [side * half, y + up, z + x], [0.13, tall, w]);
			else box(colour, [x, y + up, front], [w, tall, 0.13]);
		};
		place(0, 0.44, width, 0.88, tint);
		place(0, high - 0.18, width, 0.36, tint);
		place(0, 0.91, width, 0.06, teak);
		if (wood) {
			// The varnished frames wrap the two front corners. Keep the view from the helm open.
			const n = Math.ceil(width / 1.18),
				bay = width / n;
			const face = (
				u: number,
				v: number,
				w: number,
				h: number,
				d: number,
				colour: V,
			) => {
				if (along)
					box(colour, [side * (half + d), y + v, z + u], [0.071, h, w]);
				else box(colour, [u, y + v, front + d], [w, h, 0.071]);
			};
			const sill = 1.287,
				lintel = high - 0.443;
			place(0, (0.88 + sill) / 2, width, sill - 0.88, tint);
			place(0, lintel + 0.064, width, 0.128, tint);
			for (const v of [0.091, sill - 0.065, lintel + 0.043, high - 0.094]) {
				face(0, v, width + 0.218, 0.114, 0.091, teak);
				face(0, v + 0.033, width + 0.233, 0.03, 0.135, brass);
			}
			for (let k = 0; k <= n; k++) {
				const u = k * bay - width / 2;
				place(u, (sill + lintel) / 2, 0.168, lintel - sill, tint);
				face(u, high / 2, 0.139, high - 0.137, 0.073, teak);
				face(u, (sill + lintel) / 2, 0.047, lintel - sill, 0.104, brass);
				if (k === n) continue;
				face(u + bay / 2, sill / 2, bay - 0.191, sill - 0.344, 0.067, teak);
				face(u + bay / 2, sill / 2, bay - 0.277, sill - 0.444, 0.081, tint);
				for (const s of both)
					face(
						u + bay / 2 + s * (bay / 2 - 0.141),
						(sill + lintel) / 2,
						0.052,
						lintel - sill,
						0.059,
						teak,
					);
			}
			return;
		}
		const n = Math.ceil(width / (plan.flight ? 1.18 : 1.5));
		for (let k = 0; k <= n; k++)
			place(width * (k / n - 0.5), 1.59, 0.073, 1.45, iron);
	};
	row(false, 1, 2 * half);
	for (const s of [-1, 1]) row(true, s, length);
	const flooring = plan.flight ? dulled(steel, 0.54) : teak;
	box(flooring, [0, y - 0.036, z], [2 * half, 0.096, length]);
	const trim = wood ? teak : steel;
	for (const s of [-1, 1]) {
		box(trim, [s * (half - 0.08), y + 0.4, z], [0.06, 0.79, length]);
		box(brass, [s * (half - 0.13), y + 0.82, z], [0.1, 0.05, length]);
		box(trim, [s * (half - 0.08), y + high - 0.25, z], [0.086, 0.22, length]);
	}
	const seam = plan.flight ? 1.15 : 0.23;
	for (let x = seam; x < half; x += seam)
		for (const s of [-1, 1])
			box(
				dulled(flooring, 0.46),
				[s * x, y + (wood ? 0.039 : 0.013), z],
				[0.007, 0.002, length],
			);
	const transom = plan.rig === "nets" ? plan.deck.door : 0;
	for (const s of [-1, 1]) {
		const width = half - transom * s - 0.58;
		if (width <= 0) continue;
		const x = transom + s * (0.58 + width / 2);
		box(trim, [x, y + 0.43, back + 0.086], [width, 0.86, 0.074]);
		box(brass, [x, y + 0.88, back + 0.11], [width, 0.045, 0.095]);
		if (plan.rig === "nets" && width > 1.1) {
			box(iron, [x, y + 1.56, back + 0.09], [0.96, 0.66, 0.064]);
			box(glass, [x, y + 1.56, back + 0.129], [0.87, 0.57, 0.036]);
		}
	}
	box(teak, [0, y + 0.85, front - 0.235], [half * 1.87, 0.128, 0.55]);
	// Chart table and the rolled and laid-out sheets.
	const { x: cx, z: cz, wide, long } = plan.chart;
	box(teak, [cx, y + 0.45, cz], [0.71, 0.9, 1.42], 0.016);
	box(brass, [cx, y + 0.921, cz], [wide, 0.045, long]);
	box(bone, [cx, y + 0.95, cz], [0.67, 0.01, 1.13]);
	// (Side by side at one end: at the other lies what somebody puts there.)
	for (const z of [cz - 0.56, cz - 0.42])
		pipe(bone, [cx - 0.35, y + 0.98, z], [cx + 0.35, y + 0.98, z], 0.07);
	for (let i = 0; i < 5; i++)
		box(
			steel,
			[cx - 0.26 + i * 0.13, y + plan.chart.high, cz],
			[0.004, 0.002, 1.03],
		);
	for (let k = 0; k < 8; k++)
		box(steel, [cx, y + 0.957, cz - 0.465 + k * 0.13], [0.61, 0.002, 0.004]);
	for (let k = 0; k < 14; k++) {
		const at = (i: number): V => [
			cx + 0.18 * Math.cos(i * 0.27),
			y + 0.961,
			cz - 0.41 + i * 0.061,
		];
		pipe(red, at(k), at(k + 1), 0.009, 5);
	}
	box(
		plan.sails ? teak : iron,
		[0, y + 0.45, front - 0.25],
		[half * 1.78, 0.9, 0.38],
	);
	if (plan.rig !== "nets") return instruments(p, plan);
	for (let i = -4; i <= 4; i++) {
		const x = i * 0.32;
		pipe(
			brass,
			[x, y + 0.87, front - 0.27],
			[x, y + 0.94, front - 0.27],
			0.19,
			16,
		);
		pipe(
			glass,
			[x, y + 0.93, front - 0.27],
			[x, y + 0.95, front - 0.27],
			0.16,
			16,
		);
	}
}
/** An outboard staircase ends alongside the upper floor, leaving its edge open. */
export function ladder(p: Painter, h: House) {
	const treads = treadsOf(
		understood(stairsValues, {
			rise: h.high,
			wide: 0.96,
			riser: 0.19,
			tread: 0.25,
			of: "steel",
		}),
	);
	const at = h.front - 6,
		x = -h.half - 0.77;
	for (const t of treads)
		p.box(steel, [x, h.floor + t.high - 0.04, at + t.far], [0.96, 0.08, 0.26]);
	const top = at + treads.at(-1)!.far;
	for (const s of [-1, 1]) {
		p.pipe(
			iron,
			[x + s * 0.46, h.floor, at],
			[x + s * 0.46, h.floor + h.high - 0.06, top],
			0.095,
		);
		rail(
			p,
			[x + s * 0.46, h.floor, at],
			[x + s * 0.46, h.floor + h.high, top],
			bone,
		);
	}
	p.box(steel, [x, h.floor + h.high - 0.06, top + 0.61], [1.04, 0.12, 1]);
}
