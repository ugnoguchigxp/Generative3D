import { mix, type V } from "../vector";
import { bone, brass, glass, iron, red, teak, type Painter } from "./paint";
import { both, enamel, launch, surface, ochre } from "./outfit";
import type { ShipPlan } from "./ship";

const varnish: V = [0.32, 0.113, 0.032],
	gold: V = [0.81, 0.493, 0.139],
	ivory: V = [0.962, 0.881, 0.698],
	walnut: V = [0.105, 0.041, 0.012];
const PI = Math.PI;

/** The gold-edged fixed fan and its two sponsons. The moving paddles clear the inside by 8 cm. */
export function paddleBox(p: Painter, plan: ShipPlan) {
	const { wheel, deck, bridge, ocean } = plan;
	if (!wheel) return;
	const {
		radius: r,
		thick: w,
		at: [cx, h, cz],
	} = wheel;
	const trim = ocean ? iron : gold,
		cover = ocean ? bone : ivory;
	const R = r + 0.21,
		edge = w / 2 + 0.092;
	for (const side of both) {
		const at = (offset: number, a: number, t: number): V => [
			side * (cx + offset),
			h + Math.sin(a) * t,
			cz + Math.cos(a) * t,
		];
		const arc = (
			t: number,
			d: number,
			paint: V,
			u: number,
			a: number,
			b: number,
		) => p.pipe(paint, at(u, a, t), at(u, b, t), d, 7);
		for (let i = 0; i < 32; i++) {
			const a = (i * PI) / 32,
				b = ((i + 1) * PI) / 32;
			const band = (paint: V, from: number, to: number, x: number) =>
				p.panel(
					paint,
					at(x, a, from),
					at(x, b, from),
					at(x, b, to),
					at(x, a, to),
				);
			p.panel(
				cover,
				at(-edge, a, R),
				at(-edge, b, R),
				at(edge, b, R),
				at(edge, a, R),
			);
			band(enamel, 0.13 * R, R, edge);
			band(cover, R, 0, -edge);
			band(trim, 0.802 * R, 0.836 * R, edge + 0.058);
			band(trim, 0.966 * R, 0.988 * R, edge + 0.058);
			band(ochre, 0.193 * R, 0.238 * R, edge + 0.027);
			arc(R, 0.102, trim, edge + 0.012, a, b);
			arc(R * 0.843, 0.079, ivory, edge + 0.046, a, b);
			if (i % 4 === 0)
				p.pipe(
					brass,
					at(-edge, a, R + 0.017),
					at(edge, a, R + 0.017),
					0.055,
					6,
				);
		}
		// Sixteen individual, recessed, round-ended louvres with a raised gilt surround.
		for (let i = 0; i < 16; i++) {
			const a = ((i + 0.5) * PI) / 16;
			const petal = (x: number, u: number, d: number): V =>
				at(edge + x, a + (u * PI) / 16, d * R);
			for (const [colour, u, x, base, tip] of [
				[ocean ? bone : gold, 0.387, 0.052, 0.226, 0.811],
				[ocean ? iron : walnut, 0.28, 0.114, 0.245, 0.79],
			] as const) {
				p.panel(
					colour,
					petal(x, -u * 0.51, base),
					petal(x, -u, tip - 0.037),
					petal(x, u, tip - 0.037),
					petal(x, u * 0.51, base),
				);
				p.panel(
					colour,
					petal(x, -u, tip - 0.037),
					petal(x, -u * 0.67, tip),
					petal(x, u * 0.67, tip),
					petal(x, u, tip - 0.037),
				);
			}
			p.pipe(
				brass,
				petal(0.081, 0.43, 0.293),
				petal(0.081, 0.46, 0.733),
				0.039,
				5,
			);
		}
		const X = side * (cx + edge);
		p.box(enamel, [X, h - 0.161, cz], [0.16, 0.36, R * 2 + 0.42]);
		for (const dy of [-0.35, -0.045])
			p.pipe(
				gold,
				[X + side * 0.096, h + dy, cz - R - 0.18],
				[X + side * 0.096, h + dy, cz + R + 0.18],
				0.093,
				7,
			);
		// Fixed concentric boss and the rosette around the spindle.
		for (const [tint, dx, rad] of [
			[gold, 0.055, 0.191],
			[ivory, 0.089, 0.159],
			[brass, 0.131, 0.127],
			[walnut, 0.165, 0.086],
		] as const) {
			p.pipe(
				tint,
				[X, h + 0.035, cz],
				[X + side * dx, h + 0.035, cz],
				2 * rad * R,
				32,
			);
		}
		for (let i = 0; i < 8; i++) {
			const angle = (i * PI) / 4;
			p.pipe(
				gold,
				at(edge + 0.177, angle, 0.062),
				at(edge + 0.177, angle, 0.72),
				0.147,
				6,
				0.044,
			);
		}
		if (ocean) {
			// Iron sponsons brace the shaft and extend the deck to the casing.
			for (const end of both) {
				const mid = cz + end * (R + 2.02);
				p.box(iron, [side * cx, h - 0.19, mid], [w + 0.33, 0.55, 4.04]);
				p.box(bone, [side * cx, h + 0.35, mid], [w + 0.23, 0.62, 4.04]);
				for (const dz of [-1.7, 0, 1.7])
					p.pipe(
						iron,
						[X, h - 0.18, mid + dz],
						[side * (cx - w / 2 - 0.12), h - 3.35, mid + dz],
						0.28,
					);
			}
			continue;
		}
		// The paddle case flares into a little glazed room on either side.
		for (const end of both) {
			const l = R * 0.536,
				mid = cz + end * (R + l / 2 - 0.07),
				x = side * (cx - 0.59);
			const width = 2.61;
			const tall = bridge.floor - deck.floor - 0.425;
			p.box(enamel, [x, deck.floor + tall / 2, mid], [width, tall, l], 0.119);
			for (const h of [0.91, 2.896])
				p.box(
					gold,
					[x, deck.floor + h, mid],
					[width + 0.069, 0.066, l + 0.072],
				);
			for (const v of both) {
				const X = x + v * 0.644,
					Z = mid + end * l * 0.506;
				p.box(varnish, [X, deck.floor + 2.069, Z], [0.858, 1.15, 0.066]);
				p.box(
					glass,
					[X, deck.floor + 2.069, Z + end * 0.041],
					[0.676, 0.951, 0.056],
				);
				p.box(
					teak,
					[X, deck.floor + 2.069, Z + end * 0.087],
					[0.065, 0.958, 0.047],
				);
			}
			p.box(
				enamel,
				[x, deck.floor + 0.085, mid],
				[width + 0.13, 0.215, l + 0.13],
			);
			p.box(
				steelTrim,
				[x, bridge.floor - 0.38, mid],
				[width + 0.072, 0.34, l + 0.228],
			);
			p.box(
				ivory,
				[x, bridge.floor - 0.151, mid],
				[width + 0.25, 0.213, l + 0.21],
			);
			for (const v of both) {
				const z = mid + l * 0.226 * v;
				p.box(
					varnish,
					[x + side * 1.305, deck.floor + 2.069, z],
					[0.081, 1.15, l * 0.342],
				);
				p.box(
					glass,
					[x + side * 1.346, deck.floor + 2.071, z],
					[0.044, 0.955, l * 0.276],
				);
				p.box(
					gold,
					[x + side * 1.38, deck.floor + 2.063, z],
					[0.055, 1.025, 0.061],
				);
			}
		}
	}
}
const steelTrim: V = [0.44, 0.268, 0.087];

function bench(p: Painter, [x, y, z]: V) {
	const s = Math.sign(x);
	for (const v of both) {
		const at = z + v * 0.698;
		p.pipe(iron, [x - 0.221, y, at], [x - 0.221, y + 0.454, at], 0.061, 6);
		p.pipe(iron, [x + 0.221, y, at], [x + 0.221, y + 0.454, at], 0.061, 6);
		p.pipe(
			iron,
			[x - 0.253, y + 0.44, at],
			[x + 0.253, y + 0.44, at],
			0.069,
			6,
		);
		p.pipe(
			iron,
			[x - s * 0.237, y + 0.43, at],
			[x - s * 0.341, y + 1.048, at],
			0.064,
			6,
		);
	}
	for (let k = 0; k < 4; k++) {
		p.box(teak, [x + (k - 1.5) * 0.138, y + 0.487, z], [0.123, 0.068, 1.82]);
		p.box(
			varnish,
			[x - s * (0.25 + k * 0.026), y + 0.593 + k * 0.137, z],
			[0.057, 0.113, 1.82],
		);
	}
}

/** Scrolls set into the bow just under the sheer. Coordinates follow the actual hull sections. */
function scrolls(p: Painter, plan: ShipPlan) {
	const L = plan.asked.long;
	for (const s of both) {
		const where = (f: number, h: number): V => {
			const z = L * (f - 0.5);
			const k = plan.sections.findIndex((o) => o.z >= z);
			const a = plan.sections[k - 1]!,
				b = plan.sections[k]!,
				m = (z - a.z) / (b.z - a.z);
			return [
				s * (mix(a.half, b.half, m) + 0.057),
				mix(a.top, b.top, m) + h,
				z,
			];
		};
		const point = (t: number) =>
			where(0.907 + t * 0.085, -0.146 + 0.166 * Math.sin(t * 5 * PI));
		for (let i = 0; i < 48; i++)
			p.pipe(gold, point(i / 48), point((i + 1) / 48), 0.078, 6);
		for (let k = 0; k < 5; k++) {
			const q = (i: number) => {
				const a = i * 0.37,
					r = 0.177 * (1 - i / 21);
				return where(
					0.915 + k * 0.017 + (Math.sin(a) * r) / L,
					-0.149 + Math.cos(a) * r,
				);
			};
			for (let i = 0; i < 18; i++) p.pipe(gold, q(i), q(i + 1), 0.047, 5);
		}
	}
}

/** The open galleries flank the saloon. Their posts follow the narrowing hull instead of a square footprint. */
export function promenadeDeck(p: Painter, upper: Painter, plan: ShipPlan) {
	const {
		wheel,
		bridge,
		asked: { wide, long },
		houses,
	} = plan;
	if (!wheel) return;
	const z = (t: number) => long * (t - 0.5),
		top = bridge.floor;
	const beam = wide * 0.5,
		house = houses[0]!;
	const width = (a: number) => {
		const k = plan.sections.findIndex((v) => v.z >= a),
			P = plan.sections[k - 1]!,
			Q = plan.sections[k]!;
		return mix(P.half, Q.half, (a - P.z) / (Q.z - P.z)) - 0.21;
	};
	const fan = wheel.at[2],
		gap = wheel.radius * 1.559 + 0.347;
	const aft = z(0.036),
		bow = z(0.914);
	const canopy = (begin: number, finish: number, canvas: boolean) => {
		const height = canvas ? top + 3.15 : top;
		const n = Math.ceil((finish - begin) / 2.35);
		const step = (finish - begin) / n;
		const edge = (v: number) => width(v) - (canvas ? 0.64 : 0);
		for (const s of both) {
			for (let i = 0; i < n; i++) {
				const a = begin + i * step,
					b = begin + (i + 1) * step;
				const x = s * edge(a),
					X = s * edge(b);
				const foot = canvas ? top : surface(plan, a);
				const rail = (d: number, t: number): V => [s * edge(d), height + t, d];
				const high = height + (canvas ? 0.44 : 0.03);
				upper.panel(
					canvas ? bone : teak,
					[0, high, a],
					[0, high, b],
					rail(b, 0),
					rail(a, 0),
				);
				if (!canvas)
					upper.panel(
						ivory,
						[0, height - 0.2, a],
						[0, height - 0.2, b],
						rail(b, -0.2),
						rail(a, -0.2),
					);
				upper.panel(
					ivory,
					rail(a, 0),
					rail(b, 0),
					rail(b, -0.25),
					rail(a, -0.25),
				);
				upper.pipe(
					canvas ? bone : gold,
					rail(a, 0.015),
					rail(b, 0.015),
					0.079,
					7,
				);
				const clear =
					!canvas && s > 0 && a > house.front + 3.04 && a < house.front + 7.99;
				const post = (x: number, z: number, base: number) => {
					upper.pipe(
						enamel,
						[x, base, z],
						[x, height - 0.07, z],
						canvas ? 0.082 : 0.145,
						8,
					);
					upper.pipe(varnish, [x, base, z], [x, base + 0.76, z], 0.166, 7);
					for (const v of [base + 0.745, height - 0.41])
						upper.pipe(gold, [x, v, z], [x, v + 0.129, z], 0.187, 8);
				};
				if (!clear) post(x, a, foot);
				if (i === n - 1) post(X, b, canvas ? top : surface(plan, b));
				const reach = Math.min(0.681, step * 0.38);
				if (!canvas && !clear) {
					for (const end of both) {
						if (end < 0 && i === 0) continue;
						const at = (k: number): V => {
							const t = (k * PI) / 10;
							const d = a + end * reach * (1 - Math.cos(t));
							return rail(d, -0.789 + 0.56 * Math.sin(t));
						};
						for (let j = 0; j < 5; j++)
							upper.pipe(enamel, at(j), at(j + 1), 0.106, 6);
						upper.pipe(
							enamel,
							[x, height - 0.56, a],
							rail(a + end * 0.27, -0.205),
							0.083,
							6,
						);
					}
				}
				// Scalloped linen edge under the canvas and pierced trim along the saloon deck.
				for (let j = 0; j < 6; j++) {
					const left = a + (j * step) / 6,
						right = left + step / 6,
						mid = (left + right) / 2;
					const low = canvas ? -0.526 : -0.441;
					upper.panel(
						ivory,
						rail(left, -0.235),
						rail(right, -0.235),
						rail(right, -0.299),
						rail(mid, low),
					);
					upper.panel(
						ivory,
						rail(mid, low),
						rail(left, -0.299),
						rail(left, -0.235),
						rail(mid, -0.235),
					);
				}
				if (canvas) {
					upper.pipe(teak, [0, high + 0.027, a], rail(a, 0.015), 0.061, 6);
					if (i % 2 === 0) bench(upper, [x * 0.65, top, (a + b) / 2]);
				} else {
					// Long teak handrails with brass-topped, painted stanchions.
					for (const h of [0.33, 0.662, 1.09])
						upper.pipe(
							h > 1 ? teak : enamel,
							rail(a, h),
							rail(b, h),
							h > 1 ? 0.117 : 0.052,
							6,
						);
					for (const d of [a, (a + b) / 2]) {
						upper.pipe(enamel, rail(d, 0), rail(d, 1.09), 0.078, 7);
						upper.pipe(gold, rail(d, 1.06), rail(d, 1.159), 0.104, 7);
					}
					if ((b < house.back || a > house.front + 7) && i % 2 === 0)
						bench(p, [x * 0.63, surface(plan, (a + b) / 2), (a + b) / 2]);
					if (i % 3 === 1 && (!clear || s === -1)) {
						const mid = (a + b) / 2,
							xx = s * (edge(mid) + 0.184);
						const loop = (j: number): V => [
							xx,
							surface(plan, mid) + 0.731 + 0.386 * Math.sin((j * PI) / 12),
							mid + 0.386 * Math.cos((j * PI) / 12),
						];
						for (let j = 0; j < 24; j++)
							p.pipe(j % 6 < 2 ? bone : red, loop(j), loop(j + 1), 0.154, 6);
					}
				}
			}
		}
	};
	canopy(aft, fan - gap, false);
	canopy(fan + gap, bow, false);
	canopy(z(0.047), z(0.222), true);
	for (const end of [aft, bow]) {
		const W = width(end);
		for (let i = -4; i <= 4; i++) {
			const x = (W * i) / 4;
			upper.pipe(enamel, [x, top, end], [x, top + 1.09, end], 0.079);
		}
		for (const h of [0.33, 0.662, 1.09])
			upper.pipe(
				h > 1 ? teak : bone,
				[-W, top + h, end],
				[W, top + h, end],
				h > 1 ? 0.117 : 0.058,
				7,
			);
		upper.box(bone, [0, top - 0.12, end], [W * 2, 0.24, 0.124]);
	}
	scrolls(p, plan);
	// Walkways between the boats and funnels follow the straight rail around the paddle boxes.
	for (const s of both) {
		const x = s * (beam - 0.22);
		upper.box(
			teak,
			[s * (beam - 0.756), top - 0.067, fan],
			[1.34, 0.134, 2 * gap + 0.02],
		);
		for (const d of [-1, 1]) {
			const far = fan + d * gap,
				near = fan + d * 2.92;
			for (const h of [0.395, 0.714, 1.097])
				upper.pipe(
					h > 1 ? teak : enamel,
					[x, top + h, near],
					[x, top + h, far],
					h > 1 ? 0.103 : 0.066,
					7,
				);
			for (let i = 0; i <= 4; i++) {
				const a = mix(near, far, i / 4);
				upper.pipe(ivory, [x, top, a], [x, top + 1.094, a], 0.081, 7);
			}
		}
		// Steam pipes and isolating valves run between the boiler casings.
		const x0 = s * 1.49;
		for (const [i, stack] of plan.stacks.entries()) {
			const a = stack.at[2] + (i ? -1 : 1) * 1.86;
			upper.pipe(brass, [x0, top, a], [x0, top + 1.427, a], 0.176, 10);
			upper.pipe(brass, [x0, top + 1.257, a], [x0, top + 1.45, a], 0.282, 12);
			upper.pipe(
				varnish,
				[x0, top + 1.436, a],
				[x0, top + 1.506, a],
				0.431,
				12,
			);
		}
		for (const h of [0.53, 0.881]) {
			const A = plan.stacks[0]!.at[2] + 1.86,
				B = plan.stacks[1]!.at[2] - 1.86;
			upper.pipe(brass, [x0, top + h, A], [x0, top + h, B], 0.128);
		}
	}
	// Forestay and jackstaff rising from the stem.
	const nose = z(0.99),
		base = surface(plan, nose);
	upper.pipe(
		varnish,
		[0, base, nose],
		[0, base + 3.645, nose],
		0.135,
		10,
		0.082,
	);
	upper.pipe(gold, [0, base + 3.581, nose], [0, base + 3.765, nose], 0.155);
	upper.pipe(
		iron,
		[0, base + 1.046, nose],
		[0, top + 14.76, z(0.773) - 14.76 * 0.08],
		0.049,
		6,
	);
	upper.pipe(iron, [0, base + 3.582, nose], [0, top + 1.083, bow], 0.048, 6);

	// Raked timber poles, brass collars, shrouds, and the stays led to the ends of the ship.
	for (const t of [0.19, 0.773]) {
		const center = z(t),
			mast = (d: number): V => [0, top + d, center - d * 0.08];
		const reach = 15.95;
		upper.pipe(varnish, mast(0), mast(reach), 0.425, 14, 0.125);
		for (const h of [0.11, 0.52, 1.28, 7.9, 10.41, 13.8, 15.79])
			upper.pipe(gold, mast(h), mast(h + 0.13), 0.522 - h * 0.017, 12);
		upper.pipe(brass, mast(10.2), mast(10.35), 0.865, 14);
		upper.pipe(brass, mast(15.93), mast(16.08), 0.24, 12, 0.14);
		for (const s of both) {
			for (const v of both)
				upper.pipe(
					iron,
					mast(13.81),
					[s * (width(center + v * 2.16) - 0.38), top, center + v * 2.16],
					0.053,
					6,
				);
			const end = t < 0.5 ? aft : bow;
			upper.pipe(
				s === 1 ? bone : iron,
				mast(s === 1 ? 15.86 : 13.69),
				[s * width(end) * 0.81, top + 1.06, end],
				0.054,
				5,
			);
		}
		const tie: V =
			t < 0.5
				? [0, top, z(0.296)]
				: [0, top + bridge.high + 0.22, bridge.front];
		upper.pipe(iron, mast(15.89), tie, 0.055);
	}
	// Each ventilator has an elbow and a flared, rolled lip around its dark mouth.
	for (const s of both) {
		for (const { at, diameter } of plan.stacks) {
			const x = s * (diameter * 0.5 + 0.71);
			for (const d of both) {
				const a = at[2] + d * 1.18,
					H = top + (d === 1 ? 3.34 : 2.91);
				upper.pipe(ivory, [x, top, a], [x, H - 0.47, a], 0.51, 12);
				for (const v of [0.16, 0.84])
					upper.pipe(
						brass,
						[x, top + v, a],
						[x, top + v + 0.061, a],
						0.575,
						12,
					);
				const elbow = (i: number): V => [
					x,
					H - 0.52 + Math.sin((i * PI) / 10) * 0.52,
					a + 0.52 - 0.52 * Math.cos((i * PI) / 10),
				];
				for (let i = 0; i < 5; i++)
					upper.pipe(
						ivory,
						elbow(i),
						elbow(i + 1),
						0.518 + i * 0.041,
						12,
						0.559 + i * 0.041,
					);
				upper.pipe(
					ivory,
					[x, H, a + 0.51],
					[x, H, a + 0.918],
					0.716,
					20,
					1.013,
				);
				upper.pipe(brass, [x, H, a + 0.897], [x, H, a + 0.971], 1.035, 20);
				upper.pipe(walnut, [x, H, a + 0.949], [x, H, a + 0.978], 0.874, 20);
			}
		}
		// Suspended clinker boats, their davits, falls and the dark rubbing strake.
		for (const t of [0.272, 0.566]) {
			const a = z(t),
				x = s * (beam - 0.261),
				len = long * 0.098;
			launch(upper, [x, top + 0.97, a], len, false);
			for (const sign of both)
				for (const dy of [0.49, 0.72]) {
					const off = (sign * (0.51 + 0.544 * dy) * len) / 9;
					upper.pipe(
						ivory,
						[x + off, top + 0.97 + (dy * len) / 9, a - len * 0.337],
						[x + off, top + 0.97 + (dy * len) / 9, a + len * 0.337],
						0.081,
						6,
					);
				}
			upper.pipe(
				varnish,
				[x + s * 0.107 * len, top + len * 0.119 + 0.97, a - len * 0.376],
				[x + s * 0.107 * len, top + len * 0.119 + 0.97, a + len * 0.376],
				0.124,
			);
			for (const v of both) {
				const b = a + len * 0.333 * v,
					dx = x - s * 1.39;
				upper.pipe(bone, [dx, top, b], [dx, top + 2.309, b], 0.184, 9, 0.139);
				const arm = (i: number): V => [
					dx + s * 0.827 * (1 - Math.cos((i * PI) / 10)),
					top + 2.295 + 0.82 * Math.sin((i * PI) / 10),
					b,
				];
				for (let i = 0; i < 5; i++)
					upper.pipe(enamel, arm(i), arm(i + 1), 0.158, 8);
				upper.pipe(brass, arm(5), [x, top + 3.115, b], 0.133);
				upper.pipe(iron, [x, top + 3.125, b], [x, top + 1.39, b], 0.056, 6);
			}
		}
	}
}
