/** Iwo Jima class LPH. The flight deck overhangs a narrower hull on both sides. */
import { add, mix, type V } from "../vector";
import { ended, net } from "./hull";
import { both, alloy, launch, rail, slab, tier } from "./outfit";
import { paint, steel, glass, iron, bone, red, type Painter } from "./paint";
import type { ShipPlan } from "./ship";
import type { Piece } from "./shaped";

type Flight = NonNullable<ShipPlan["flight"]>;
const black: V = [0.024, 0.032, 0.042],
	nonSkid: V = [0.081, 0.096, 0.111],
	white: V = [0.732, 0.735, 0.677],
	yellow: V = [0.769, 0.468, 0.104],
	haze: V = [0.395, 0.469, 0.503];

/** A parked tandem-rotor transport. The blades are folded along the spine. */
function helicopter() {
	const p = paint();
	// Contact shade remains at the wheels even beyond the stage's shadow map.
	const under = [-7.6, -5.4, -3, 0, 2.36, 4.41, 6.94].map((z) =>
		[-2.88, -1.47, -0.45, 0.45, 1.47, 2.88].map((x): V => [x, 0.011, z]),
	);
	net(p.out, under, 1);
	for (const row of under)
		for (const [x, , z] of row) {
			const across = Math.min(1, Math.abs(x) / 2.88);
			const along = Math.max(0, (Math.abs(z + 0.33) - 4.5) / 2.77);
			const fade = Math.min(1, Math.max(across, along));
			const shade = 0.19 + 0.81 * fade ** 2;
			p.out.tint.push(...nonSkid.map((c) => c * shade));
		}
	const olive: V = [0.105, 0.132, 0.084];
	const frames = [
		[-6.91, 2.42, 0.36, 0.44],
		[-5.42, 2.19, 1.12, 1.04],
		[-3.7, 1.94, 1.37, 1.37],
		[2.96, 1.94, 1.4, 1.38],
		[4.61, 1.88, 1.26, 1.31],
		[5.81, 1.61, 0.94, 0.88],
		[6.36, 1.51, 0.19, 0.33],
	] as const;
	const ring = (i: number, k: number, offset = 0): V => {
		const [z, y, w, h] = frames[i]!,
			a = (k * Math.PI) / 8;
		return [(w + offset) * Math.cos(a), y + (h + offset) * Math.sin(a), z];
	};
	net(
		p.out,
		frames.map((_, i) => Array.from({ length: 17 }, (_, k) => ring(i, k))),
		-1,
	);
	for (const end of both) {
		const rim = Array.from({ length: 16 }, (_, k) =>
			ring(end < 0 ? 0 : frames.length - 1, k),
		);
		ended(p.out, end < 0 ? rim.reverse() : rim, end);
	}
	p.colour(olive);
	for (const k of [0, 1, 2, 3, 4, 5, 6, 7]) {
		p.panel(
			glass,
			ring(4, k, 0.042),
			ring(4, k + 1, 0.042),
			ring(5, k + 1, 0.042),
			ring(5, k, 0.042),
		);
		if (k % 2 === 0)
			p.pipe(olive, ring(4, k, 0.074), ring(5, k, 0.074), 0.073, 5);
	}
	for (const s of both) {
		p.box(olive, [s * 1.32, 1.09, -2.91], [0.79, 0.81, 3.17], 0.25);
		p.pipe(
			olive,
			[s * 0.966, 3.31, -5.94],
			[s * 0.966, 3.23, -2.54],
			0.823,
			9,
			0.622,
		);
		p.pipe(black, [s * 0.966, 3.32, -6.12], [s * 0.966, 3.31, -5.88], 0.68, 9);
		for (let i = 0; i < 5; i++) {
			const z = -2.83 + i * 1.33;
			p.pipe(glass, [s * 1.303, 2.28, z], [s * 1.385, 2.28, z], 0.469, 9);
		}
		p.box(olive, [s * 1.253, 2.235, 3.97], [0.11, 1.69, 1.46]);
		p.box(glass, [s * 1.322, 2.493, 4.04], [0.064, 0.822, 1.186]);
		for (const [z, x] of [
			[-2.96, 1.47],
			[4.41, 0.415],
		] as const) {
			p.pipe(steel, [s * x, 1.192, z], [s * x, 0.304, z], 0.128, 6);
			p.pipe(
				black,
				[s * x - 0.156, 0.311, z],
				[s * x + 0.156, 0.311, z],
				0.622,
				10,
			);
			p.pipe(
				steel,
				[s * x - 0.177, 0.311, z],
				[s * x + 0.177, 0.311, z],
				0.276,
				8,
			);
		}
	}
	for (const s of both) {
		const tall = s < 0,
			z = tall ? -5.54 : 3.33,
			y = tall ? 5.29 : 3.98;
		tier(
			p,
			olive,
			{ at: [0, 2.76, z], wide: 1.71, long: 3.18, corner: 0.52 },
			{ at: [0, y - 0.44, z - 0.28], wide: 0.82, long: 1.41, corner: 0.294 },
		);
		p.pipe(iron, [0, y - 0.49, z - 0.28], [0, y + 0.16, z - 0.28], 0.329, 8);
		for (const k of [-1, 0, 1]) {
			const x = k * 0.49;
			p.pipe(steel, [0, y, z - 0.28], [x, y, z - s * 0.89], 0.167, 5);
			p.box(black, [x, y, z - s * 4.24], [0.361, 0.092, 6.81]);
			p.box(yellow, [x, y, z - s * 7.73], [0.361, 0.092, 0.224]);
		}
	}
	return p.out;
}

/** Paint follows the deck, with an open area on the port side of the island. */
function flightDeck(p: Painter, plan: ShipPlan, f: Flight) {
	const { long: L, wide } = plan.asked,
		y = plan.deck.floor,
		half = f.span / 2;
	const z = (t: number) => L * (t - 0.5);
	const edge = [
		[0, 0.823],
		[0.023, 0.961],
		[0.065, 1],
		[0.873, 1],
		[0.931, 0.956],
		[0.969, 0.824],
		[0.992, 0.573],
		[1, 0.281],
	] as const;
	for (let i = 1; i < edge.length; i++) {
		const [a, A] = edge[i - 1]!,
			[b, B] = edge[i]!;
		const at = (s: number, t: number, h: number): V => [
			s * half * mix(A, B, t),
			y + h,
			z(mix(a, b, t)),
		];
		p.panel(nonSkid, at(-1, 0, 0), at(-1, 1, 0), at(1, 1, 0), at(1, 0, 0));
		p.panel(
			iron,
			at(1, 0, -1.08),
			at(1, 1, -1.08),
			at(-1, 1, -1.08),
			at(-1, 0, -1.08),
		);
		for (const s of both) {
			const [l, r] = s > 0 ? [0, 1] : [1, 0];
			p.panel(haze, at(s, l, -1.08), at(s, l, 0), at(s, r, 0), at(s, r, -1.08));
			p.pipe(alloy, at(s, 0, -0.062), at(s, 1, -0.062), 0.182);
			p.pipe(white, at(s * 0.962, 0, 0.018), at(s * 0.962, 1, 0.018), 0.112, 5);
		}
	}
	for (const [t, w] of [edge[0], edge[7]])
		p.box(steel, [0, y - 0.54, z(t)], [w * f.span, 1.08, 0.147]);
	const stripe = (
		x: number,
		centre: number,
		width: number,
		length: number,
		color = white,
	) => p.box(color, [x, y + 0.018, centre], [width, 0.032, length]);
	const axis = f.span * 0.158;
	for (const a of f.spots) {
		stripe(axis, a, f.span * 0.48, 0.397);
		stripe(axis, a + L * 0.019, 0.51, L * 0.034);
		for (const s of both) {
			const x = axis + s * f.span * 0.229;
			stripe(x, a, 0.258, 2.15);
			p.pipe(
				white,
				[axis, y + 0.041, a],
				[axis + s * 2.21, y + 0.041, a - 2.34],
				0.287,
				5,
			);
		}
	}
	for (let i = 0; i < 30; i++)
		stripe(axis, z(0.041 + i * 0.0316), 0.238, L * 0.014);
	for (const s of both) {
		stripe(s * half * 0.884, z(0.482), 0.13, L * 0.835, yellow);
		for (let i = 0; i < 44; i++) {
			const a = z(0.062 + i * 0.0198);
			stripe(s * half * 0.832, a, 0.649, 0.112, yellow);
			for (let k = -4; k <= 4; k++) {
				const x = k * half * 0.176;
				if (s > 0) p.pipe(iron, [x, y, a], [x, y + 0.026, a], 0.213, 6);
			}
		}
	}
	// The perforated catwalks and their recurring triangular brackets show the deck overhang.
	for (const s of both) {
		const x = s * half;
		for (let i = 0; i < 37; i++) {
			const a = z(0.074 + 0.022 * i),
				end = a + L * 0.022;
			if (f.lifts.some((l) => l.side === s && Math.abs(a - l.z) < L * 0.067))
				continue;
			const width = wide * 0.054;
			p.box(
				steel,
				[x + s * width * 0.49, y - 1.14, (a + end) / 2],
				[width, 0.164, end - a],
			);
			rail(
				p,
				[x + s * width, y - 1.04, a],
				[x + s * width, y - 1.04, end],
				steel,
			);
			const heel: V = [s * wide * 0.471, y - 3.31, a];
			p.pipe(haze, heel, [x + s * width, y - 1.23, a], 0.249, 5);
			p.pipe(steel, [x, y - 1.23, a], [x, y - 1.914, a], 0.184, 5);
			if (i % 2 === 0) {
				p.pipe(
					bone,
					[x + s * 1.273, y - 0.698, a + 0.252],
					[x + s * 1.273, y - 0.698, end - 0.347],
					0.557,
					8,
				);
				for (const dz of [0.24, 0.707]) {
					const b = mix(a, end, dz);
					p.pipe(
						iron,
						[x + s * 1.273, y - 0.698, b],
						[x + s * 1.273, y - 0.698, b + 0.117],
						0.593,
						8,
					);
				}
			}
		}
		for (let i = 0; i < 8; i++) {
			const a = z(0.902 + 0.012 * i);
			const b = plan.sections.find((section) => section.z >= a)!;
			const w = mix(half * 0.962, half * 0.371, (i / 7) ** 2);
			p.pipe(
				steel,
				[s * b.half * 0.93, y - 4.45, a],
				[s * w, y - 1.063, a],
				0.36,
				5,
			);
		}
	}
}

/** Elevator platform, open truss underside, rails, hoist guides and the dark hangar mouth. */
function lifts(p: Painter, plan: ShipPlan, f: Flight) {
	const y = plan.deck.floor,
		beam = plan.asked.wide / 2;
	for (const { side: s, z } of f.lifts) {
		const width = f.span * 0.226,
			length = plan.asked.long * 0.111;
		const x = (s * f.span) / 2,
			outer = x + s * width;
		slab(p, steel, [(x + outer) / 2, y - 0.61, z], width, length, 0.507, 0.61);
		slab(
			p,
			nonSkid,
			[(x + outer) / 2, y - 0.113, z],
			width,
			length,
			0.112,
			0.609,
		);
		for (const side of both) {
			const a = z + side * (length / 2 - 0.48);
			p.box(
				yellow,
				[(x + outer) / 2, y + 0.019, a],
				[width - 0.67, 0.039, 0.146],
			);
			const b: V = [s * (beam + 0.43), y - 8.82, a];
			p.pipe(haze, b, add(b, [0, 7.89, 0]), 0.569, 6);
			p.pipe(steel, b, [x, y - 0.756, a], 0.285, 6);
			p.pipe(iron, b, [outer, y - 0.65, a], 0.124, 6);
			p.pipe(haze, [x, y - 2.16, a], [outer, y - 0.684, a], 0.31, 5);
		}
		p.box(
			yellow,
			[outer - 0.394 * s, y + 0.019, z],
			[0.143, 0.042, length - 0.875],
		);
		p.box(
			black,
			[s * (beam + 0.078), y - 4.957, z],
			[0.19, 7.71, length * 0.956],
		);
		// Partly lowered shutter, guide channels and a striped sill at the hangar.
		for (let i = 0; i < 5; i++) {
			p.box(
				iron,
				[s * (beam + 0.22), y - 1.37 - i * 0.38, z],
				[0.21, 0.328, length * 0.942],
			);
		}
		for (const edge of both) {
			const a = z + edge * length * 0.449;
			p.box(steel, [s * (beam + 0.26), y - 5.74, a], [0.28, 5.91, 0.61]);
			for (let i = 0; i < 6; i++)
				p.box(
					i % 2 ? bone : red,
					[s * (beam + 0.423), y - 6.28 - i * 0.372, a],
					[0.056, 0.354, 0.233],
				);
		}
		p.box(steel, [s * (beam + 0.46), y - 8.86, z], [1.1, 0.255, length]);
		for (let i = 0; i <= 10; i++) {
			const a = z + length * (i / 10 - 0.5);
			p.pipe(steel, [x, y - 1.67, a], [outer, y - 0.498, a], 0.217, 5);
			p.pipe(iron, [x, y - 0.64, a], [x, y - 1.67, a], 0.193, 5);
			if (i !== 10)
				p.pipe(
					alloy,
					[x, y - 1.67, a],
					[x, y - 0.64, a + length * 0.1],
					0.205,
					5,
				);
		}
	}
}

/** Sheltered railings along the hull. Four corner platforms stand clear of the landing area. */
function galleries(p: Painter, plan: ShipPlan, f: Flight) {
	const { long: L, wide } = plan.asked,
		beam = wide / 2,
		y = plan.deck.floor;
	const z = (t: number) => L * (t - 0.5);
	for (const s of both) {
		const x = s * beam;
		for (const t of [0.09, 0.793]) {
			const h = y - 2.22,
				at = z(t),
				u = s * (beam + 3.48);
			tier(
				p,
				haze,
				{
					at: [s * (beam - 0.83), h - 3.66, at],
					wide: 2.81,
					long: 6.17,
					corner: 1.1,
				},
				{ at: [u, h, at], wide: 6.571, long: 8.78, corner: 1.61 },
			);
			slab(p, steel, [u, h, at], 6.74, 8.97, 0.264, 1.68);
			p.pipe(iron, [u, h + 0.18, at], [u, h + 0.891, at], 3.39, 14);
			p.pipe(alloy, [u, h + 0.89, at], [u, h + 1.3, at], 3.65, 14);
			if (t < 0.5 === s > 0) {
				p.box(haze, [u, h + 2.125, at], [2.88, 1.756, 2.7]);
				for (const j of [-1, 1])
					for (let i = 0; i < 4; i++)
						p.box(
							black,
							[u + 1.45 * s, h + 2.128 + j * 0.414, at + 0.636 * (i - 1.5)],
							[0.056, 0.696, 0.541],
						);
			} else {
				slab(p, haze, [u, h + 1.29, at], 2.82, 3.56, 1.33, 0.67);
				for (const j of both)
					p.pipe(
						iron,
						[u, h + 2.11, at + j * 0.46],
						[u + s * 3.81, h + 2.457, at + j * 0.46],
						0.21,
						7,
						0.159,
					);
			}
		}
		for (const t of [0.219, 0.383, 0.492, 0.568, 0.733]) {
			const a = z(t);
			if (f.lifts.some((l) => l.side === s && Math.abs(l.z - a) < L * 0.108))
				continue;
			const w = L * 0.069;
			p.box(iron, [x + s * 0.086, y - 4.44, a], [0.21, 3.84, w]);
			p.box(steel, [x + s * 1.33, y - 6.46, a], [3.12, 0.31, w + 0.39]);
			for (const j of both) {
				const end = a + j * w * 0.46;
				p.pipe(
					haze,
					[x, y - 8.25, end],
					[x + s * 2.92, y - 6.54, end],
					0.337,
					5,
				);
				p.pipe(
					steel,
					[x + s * 2.71, y - 6.43, end],
					[x + s * 2.71, y - 1.05, end],
					0.207,
					6,
				);
			}
			rail(
				p,
				[x + s * 2.83, y - 6.34, a - w / 2],
				[x + s * 2.83, y - 6.34, a + w / 2],
				steel,
			);
			if (t === 0.492 || t === 0.733)
				launch(p, [x + s * 1.39, y - 6.14, a], 8.91, false);
			else
				for (let k = -3; k <= 3; k++)
					p.box(
						steel,
						[x + s * 0.236, y - 3.82, a + k * 1.346],
						[0.325, 1.82, 0.24],
					);
		}
		for (let k = 0; k < 46; k++) {
			const a = z(0.211 + k * 0.0124);
			if (f.lifts.some((l) => l.side === s && Math.abs(l.z - a) < L * 0.064))
				continue;
			p.pipe(iron, [x, y - 7.53, a], [x + s * 0.153, y - 7.53, a], 0.354, 8);
		}
		for (let k = 0; k < 4; k++) {
			const a = s * (1.73 + 2.141 * k);
			p.box(iron, [a, y - 5.64, z(0) - 0.075], [1.72, 2.31, 0.175], 0.066);
		}
	}
	const shaft = f.shafts[0]!;
	p.pipe(iron, shaft, add(shaft, [0, 0, L * 0.072]), 0.84, 10);
	p.box(
		steel,
		[0, shaft[1] + 0.68, z(0.002)],
		[0.591, plan.asked.draught * 0.81, 2.47],
	);
}

function island(p: Painter, roof: Painter, plan: ShipPlan, f: Flight) {
	const { front, back, floor, high, half } = plan.bridge;
	const y = plan.deck.floor,
		{ island: x, aft } = f;
	const dark: V = [0.036, 0.067, 0.078];
	// The bridge itself and its detachable roof use bridge-local coordinates.
	slab(
		roof,
		haze,
		[0, floor + high, front - 2.7],
		half * 2 + 0.7,
		6.04,
		0.284,
		0.528,
	);
	slab(
		roof,
		nonSkid,
		[0, floor + high + 0.263, front - 2.7],
		half * 2 + 0.53,
		5.91,
		0.092,
		0.487,
	);
	for (const s of both) {
		rail(
			roof,
			[s * (half + 0.164), floor + high + 0.331, back],
			[s * (half + 0.164), floor + high + 0.331, front],
			steel,
		);
		for (let j = 0; j < 3; j++) {
			const h = floor + high + 0.31;
			const base: V = [s * (3.64 - j * 0.675), h, front - 1.782];
			roof.pipe(steel, base, add(base, [0, 0.321, 0]), 0.295);
			roof.pipe(
				bone,
				add(base, [0, 0.321, 0]),
				add(base, [0, 0.776, 0]),
				0.249,
			);
		}
	}
	const length = front - aft,
		centre = (front + aft) / 2;
	slab(p, steel, [x, y, centre], 8.31, length, 3.055, 1.438);
	slab(p, haze, [x, y + 3.04, centre], 8.89, length, 2.987, 1.261);
	slab(
		p,
		steel,
		[x, y + 6.027, (back + aft) / 2],
		8.03,
		back - aft,
		2.736,
		0.893,
	);
	for (const h of [3.04, 5.89]) {
		slab(
			p,
			alloy,
			[x, y + h - 0.22, centre],
			10.76,
			length + 0.694,
			0.243,
			1.192,
		);
		for (const s of both)
			rail(
				p,
				[x + s * 5.207, y + h, aft + 0.708],
				[x + s * 5.207, y + h, front - 0.65],
				steel,
			);
	}
	// Watertight door at the acting mark, with a coaming and external hinges.
	const d = plan.deck.door;
	p.box(iron, [d, y + 1.058, front + 0.056], [1.228, 2.113, 0.124], 0.044);
	p.box(haze, [d, y + 1.081, front + 0.133], [1.026, 1.952, 0.128], 0.058);
	p.pipe(
		glass,
		[d, y + 1.599, front + 0.201],
		[d, y + 1.599, front + 0.264],
		0.376,
		14,
	);
	for (const h of [0.325, 1.661])
		p.box(steel, [d - 0.54, y + h, front + 0.171], [0.168, 0.256, 0.16]);
	p.pipe(
		iron,
		[d + 0.264, y + 1.04, front + 0.224],
		[d + 0.476, y + 1.04, front + 0.224],
		0.061,
	);
	for (const s of both) {
		for (let i = 0; i < 17; i++) {
			const a = mix(aft + 1.65, front - 1.71, i / 16);
			p.box(
				dark,
				[x + s * 4.451, y + 4.884, a],
				[0.123, 0.889, (length - 3.7) / 17],
			);
			if (a < back - 0.78)
				p.box(
					glass,
					[x + s * 4.011, y + 7.781, a],
					[0.118, 0.733, (length - 3.7) / 17],
				);
			if (i % 3 === 0)
				p.pipe(
					iron,
					[x + s * 4.058, y + 1.973, a],
					[x + s * 4.286, y + 1.973, a],
					0.44,
					10,
				);
			p.pipe(
				steel,
				[x + s * 4.11, y + 5.13, a],
				[x + s * 5.297, y + 5.721, a],
				0.183,
				5,
			);
		}
		const a = front - 0.257;
		p.pipe(
			steel,
			[x + 4 * s, y + 6.32, a],
			[x + 6.36 * s, y + 9.846, a],
			0.134,
			7,
		);
		p.pipe(
			s > 0 ? red : glass,
			[x + s * 5.254, y + 6.42, a],
			[x + s * 5.254, y + 6.913, a],
			0.385,
			8,
		);
	}
	// Uptakes, platforms and horizontal ventilation slats behind the bridge.
	const stack = back - 9.52;
	slab(p, steel, [x, y + 8.64, stack], 5.23, 7.9, 3.477, 1.07);
	slab(p, black, [x, y + 12.066, stack], 5.366, 8.06, 0.671, 1.103);
	for (const s of both) {
		p.pipe(
			iron,
			[x, y + 12.47, stack + s * 1.715],
			[x, y + 13.162, stack + s * 1.715],
			2.683,
			16,
		);
		p.pipe(
			black,
			[x, y + 13.13, stack + s * 1.715],
			[x, y + 13.198, stack + s * 1.715],
			2.34,
			16,
		);
		for (let i = 0; i < 9; i++)
			p.box(
				iron,
				[x + s * 2.617, y + 9.483 + i * 0.213, stack],
				[0.165, 0.117, 4.36],
			);
	}
}

function antennas(p: Painter, plan: ShipPlan, f: Flight) {
	const x = f.island,
		y = plan.deck.floor;
	const z = plan.bridge.back - 3.21;
	const base: V = [x, y + 8.7, z];
	const at = (h: number, w = 0, d = 0): V => add(base, [w, h, d]);
	p.pipe(black, base, at(19.7), 0.973, 11, 0.352);
	p.pipe(iron, at(19.7), at(22.9), 0.137, 6, 0.052);
	for (const s of both) {
		p.pipe(black, at(0, 1.89 * s), at(15.04, 0.311 * s), 0.256, 7, 0.108);
		for (let j = 0; j < 9; j++) {
			const right = (h: number) => at(h, (1.89 - h * 0.105) * s);
			p.pipe(black, right(j * 1.6), at(j * 1.6 + 1.53), 0.093, 5);
			p.pipe(black, at(j * 1.6), right(j * 1.6 + 1.53), 0.092, 5);
		}
	}
	for (const [h, w] of [
		[5.21, 3.23],
		[9.77, 6.184],
		[14.23, 7.488],
		[17.494, 3.847],
	] as const) {
		p.box(black, at(h), [w * 2, 0.219, 1.12]);
		for (const s of both) {
			p.pipe(black, at(h - 2.281), at(h, w * s * 0.936), 0.173, 6);
			p.pipe(black, at(h + 0.71), at(h + 0.71, w * s), 0.083, 6);
			for (let i = 1; i <= 5; i++)
				p.pipe(
					black,
					at(h, (s * w * i) / 5),
					at(h + (i === 5 ? 2.014 : 0.721), (s * w * i) / 5),
					0.088,
					6,
				);
			p.pipe(
				haze,
				at(h + 0.096, w * s * 0.79),
				at(h + 1.02, w * s * 0.79),
				0.548,
				7,
			);
		}
	}
	// Open mesh air-search antenna and white radome aft of the stack.
	p.pipe(iron, at(16.7), at(18, 0, 1.14), 0.357);
	for (let i = -5; i <= 5; i++) {
		const a = i * 0.611,
			d = 1.54 + a * a * 0.089;
		p.pipe(iron, at(17.633, a, d), at(19.624, a, d), 0.12, 5);
		if (i < 5)
			for (const h of [17.633, 18.363, 19, 19.624])
				p.pipe(
					iron,
					at(h, a, d),
					at(h, a + 0.611, 1.54 + (a + 0.611) ** 2 * 0.089),
					0.091,
					5,
				);
	}
	const dome: V = [x, y + 10.784, -plan.asked.long * 0.054];
	p.pipe(steel, add(dome, [0, -2.188, 0]), dome, 4.78, 18);
	p.pipe(bone, dome, add(dome, [0, 1.22, 0]), 4.64, 20);
	for (let k = 0; k < 7; k++) {
		const a = (k * Math.PI) / 14,
			b = ((k + 1) * Math.PI) / 14;
		const cap = (t: number) => add(dome, [0, 1.22 + 2.43 * Math.sin(t), 0]);
		p.pipe(
			bone,
			cap(a),
			cap(b),
			4.64 * Math.cos(a),
			20,
			Math.max(0.08, 4.64 * Math.cos(b)),
		);
	}
	for (const s of both)
		p.pipe(
			alloy,
			add(dome, [s * 2.9, -2.04, -1.52]),
			add(dome, [s * 2.9, 5.323, -1.52]),
			0.159,
			6,
			0.061,
		);
}

export function carrier(
	block: Painter,
	rig: Painter,
	work: Painter,
	roof: Painter,
	plan: ShipPlan,
	f: Flight,
): Piece[] {
	flightDeck(work, plan, f);
	lifts(work, plan, f);
	galleries(work, plan, f);
	island(block, roof, plan, f);
	antennas(rig, plan, f);
	const surface = helicopter();
	return f.parked.map((at, i) => ({
		id: "helicopter-" + i,
		at,
		host: "deckwork",
		surface,
	}));
}
