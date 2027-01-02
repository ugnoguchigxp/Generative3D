import { add, across, sub, unit, mix, type V } from "../vector";
import { plate } from "../solid";
import { iron, brass, dulled, steel, teak, type Painter } from "./paint";
import {
	dark,
	foil,
	graphite,
	hatch,
	scope,
	skin,
	tower,
} from "./submarine-parts";

// Narrow weather deck above a deep, round bilge, flaring up to a raked stem.
const ribs = [
	[-33.5, 0.055, 5.04, 5.22],
	[-33, 0.29, 4.57, 5.46],
	[-31, 0.56, 4, 5.6],
	[-28, 0.87, 3.37, 5.74],
	[-24, 1.12, 2.03, 5.85],
	[-21, 1.4, 1.02, 5.9],
	[-16, 1.94, 0.25, 5.94],
	[-12, 2.2, 0.02, 5.95],
	[-8, 2.28, 0, 5.95],
	[0, 2.29, 0, 5.95],
	[10, 2.24, 0, 5.95],
	[15, 2.04, 0.04, 5.95],
	[20, 1.82, 0.1, 5.95],
	[24, 1.49, 0.18, 6.02],
	[27, 1.13, 0.33, 6.2],
	[29, 0.89, 0.57, 6.43],
	[30.5, 0.7, 1.13, 6.59],
	[31.4, 0.52, 2.38, 6.7],
	[32.3, 0.32, 4.12, 6.84],
	[33.34, 0.09, 6.39, 6.96],
	[33.5, 0.018, 6.87, 6.92],
] as const;
const profile = [
	[0, 1],
	[0.69, 1],
	[0.72, 0.99],
	[0.76, 0.84],
	[0.79, 0.78],
	[0.8, 0.775],
	[0.87, 0.67],
	[0.98, 0.5],
	[1, 0.39],
	[0.94, 0.25],
	[0.78, 0.13],
	[0.55, 0.055],
	[0.29, 0.013],
	[0, 0],
] as const;
const grey: V = [0.299, 0.347, 0.361],
	lower: V = [0.08, 0.098, 0.116];
export function oldSection(z: number) {
	const hi = Math.max(
		1,
		ribs.findIndex((r) => r[0] >= z),
	);
	const a = ribs[hi - 1]!,
		b = ribs[hi]!;
	const t = (z - a[0]) / (b[0] - a[0]);
	return {
		half: mix(a[1], b[1], t),
		low: mix(a[2], b[2], t),
		top: mix(a[3], b[3], t),
	};
}
const edge = (j: number) => Math.min(j, 2 * (profile.length - 1) - j);
export function oldHull(p: Painter, deck: Painter) {
	skin(
		p,
		ribs.length,
		2 * (profile.length - 1),
		(i, j) => {
			const [z, w, b, t] = ribs[i]!,
				[x, h] = profile[edge(j)]!;
			return [(j < profile.length ? 1 : -1) * w * x, mix(b, t, h), z];
		},
		(_, j) =>
			[
				dark,
				graphite,
				grey,
				grey,
				grey,
				lower,
				lower,
				lower,
				lower,
				lower,
				iron,
				iron,
				graphite,
				graphite,
			][edge(j)]!,
	);
	// Deck planking follows the sheer, including the rising bow.
	for (let i = 1; i < ribs.length; i++) {
		const point = (k: number, x: number): V => {
			const [z, w, , y] = ribs[k]!;
			return [w * x * 0.686, y + 0.016, z];
		};
		for (let h = -5; h < 5; h++) {
			const a = h * 0.2,
				b = a + 0.193;
			deck.panel(
				dulled(teak, h % 2 ? 0.46 : 0.38),
				point(i - 1, a),
				point(i, a),
				point(i, b),
				point(i - 1, b),
			);
		}
	}
	for (const s of [-1, 1]) {
		// Limber holes fitted to the two strakes, with a small pale lower rim.
		function strip(
			z: number,
			w: number,
			j: number,
			lo: number,
			hi: number,
			tint: V,
			offset = 0.018,
		) {
			const at = (end: number, t: number): V => {
				const { half, low, top } = oldSection(end);
				const a = profile[j]!,
					b = profile[j + 1]!;
				return [
					s * (half * mix(a[0], b[0], t) + offset),
					mix(low, top, mix(a[1], b[1], t)),
					end,
				];
			};
			const a = z - w * 0.5 * s,
				b = z + w * 0.5 * s;
			p.panel(tint, at(a, lo), at(b, lo), at(b, hi), at(a, hi));
		}
		for (let i = -31; i <= 31; i++) {
			const z = i * 0.85;
			if (Math.abs(i) % 10 === 1 || Math.abs(i) < 2) continue;
			strip(z, 0.64, 2, 0.38, 0.65, dark);
			strip(z, 0.65, 2, 0.65, 0.7, steel);
			if (Math.abs(z) > 15 && Math.abs(z) < 24) {
				strip(z, 0.65, 7, 0.12, 0.51, dark);
				strip(z, 0.65, 7, 0.61, 0.97, dark);
			}
		}
		const tank = [
			[-17.6, 1.71, 0.06],
			[-16.4, 1.9, 0.58],
			[-13, 2.06, 0.93],
			[-9, 2.09, 1.01],
			[8, 2.09, 1.01],
			[13, 2.05, 0.94],
			[16.3, 1.89, 0.6],
			[17.7, 1.7, 0.06],
		] as const;
		skin(
			p,
			tank.length,
			24,
			(i, _, a) => {
				const [z, x, r] = tank[i]!;
				return [s * x + r * Math.sin(a), 3.08 + 1.31 * r * Math.cos(a), z];
			},
			(i) => (i < 2 || i > 5 ? iron : lower),
		);
		for (let j = -3; j <= 3; j++) {
			const z = j * 3.69;
			const a = tank.findIndex((p) => p[0] > z);
			const [start, x0, r0] = tank[a - 1]!,
				[end, x1, r1] = tank[a]!;
			const f = (z - start) / (end - start),
				cx = mix(x0, x1, f),
				radius = mix(r0, r1, f) + 0.017;
			skin(
				p,
				2,
				24,
				(i, _, a) => [
					s * cx + radius * Math.sin(a),
					3.08 + 1.31 * radius * Math.cos(a),
					z + i * 0.067,
				],
				() => iron,
			);
		}
		// Inspection covers and the hawse on the fine bow.
		for (const z of [25, 28.6]) {
			strip(z, 1.98, 6, 0.16, 0.94, dark);
			strip(z, 1.88, 6, 0.21, 0.89, lower, 0.038);
		}
		const hawse = oldSection(28.2);
		const x = s * hawse.half * 0.74;
		p.pipe(iron, [x * 0.81, 5.83, 28.2], [x + s * 0.087, 5.83, 28.2], 0.34, 12);
		p.pipe(
			dark,
			[x + s * 0.085, 5.83, 28.2],
			[x + s * 0.101, 5.83, 28.2],
			0.229,
			10,
		);
		for (let i = 0; i < 9; i++)
			strip(
				26.88 + i * 0.016,
				i % 2 ? 0.16 : 0.26,
				6,
				0.13 + i * 0.098,
				0.16 + i * 0.098,
				grey,
			);
		// Shafts, skegs, twin rudders and hydroplanes.
		p.pipe(iron, [s * 1.27, 2.37, -29], [s * 0.72, 2, -20], 0.26, 10, 0.46);
		p.pipe(steel, [s * 1.27, 2.37, -28.2], [s * 0.34, 3.87, -26.85], 0.23);
		plate(
			p.out,
			[
				[-32.36, 0.91],
				[-30.36, 0.84],
				[-29.95, 4.71],
				[-32.04, 4.82],
			],
			"x",
			[s * 0.42 - 0.09, s * 0.42 + 0.09],
		);
		p.colour(lower);
		const a = s > 0 ? 0 : Math.PI;
		foil(p, lower, 3.87, a, [0.12, -29, 2.1], [3.72, -29.84, 1.3]);
		foil(p, lower, 2.72, a, [0.43, 25.65, 2.06], [3.7, 24.94, 1.23]);
		p.pipe(iron, [s * 0.43, 3.64, 29], [s * 3.66, 2.75, 25], 0.086);
	}
}

/** Open rails terminate inside the next rail or stanchion. */
function rail(p: Painter, from: V, to: V, diameter: number) {
	const [u, v] = across(unit(sub(to, from)));
	skin(
		p,
		2,
		5,
		(i, _, a) =>
			add(
				add(i ? to : from, u, (Math.cos(a) * diameter) / 2),
				v,
				(-Math.sin(a) * diameter) / 2,
			),
		() => iron,
	);
}
export function oldDeck(deck: Painter, t: Painter, m: Painter) {
	const { box, pipe } = deck;
	// Stanchions, two lifelines and fore/aft aerials with porcelain insulators.
	for (const s of [-1, 1]) {
		for (let i = -13; i <= 13; i++) {
			const z = i * 1.87;
			const point = (at: number, h: number): V => {
				const { top, half } = oldSection(at);
				return [s * half * 0.655, top + h, at];
			};
			rail(deck, point(z, 0), point(z, 0.85), 0.056);
			if (i > -13)
				for (const h of [0.37, 0.845])
					rail(deck, point(z - 1.87, h), point(z, h), 0.042);
		}
		const z = s > 0 ? 25 : -26,
			top = oldSection(z).top;
		const peak: V = [0, top + 1.61, z];
		for (const x of [-0.53, 0.53]) pipe(iron, [x, top, z], peak, 0.076, 6);
		const start: V = s > 0 ? [0, 10.12, 2.189] : [0, 9.4, -4.84];
		m.pipe(dark, start, peak, 0.049, 5);
		m.pipe(dark, peak, [0, oldSection(32 * s).top, 32 * s], 0.049, 5);
		const at = (a: number): V => [
			0,
			mix(start[1], peak[1], a),
			mix(start[2], peak[2], a),
		];
		for (const a of [0.12, 0.15, 0.85, 0.88])
			m.pipe(iron, at(a), at(a + 0.016), 0.121);
		for (const end of [-1, 1]) {
			const x = s * 0.51,
				z = end * 21.7;
			pipe(iron, [x, 5.91, z], [x, 6.34, z], 0.24);
			pipe(iron, [x, 6.33, z], [x, 6.43, z], 0.36);
		}
	}
	for (const z of [-17, -9, 5.8, 15.4]) hatch(deck, 5.96, z, 0.5, iron);
	// The raised platform, rounded open bridge, and the flared circular observation gallery aft.
	tower(
		t,
		[
			[5.85, 1.15, -4.66, 2.62],
			[6.29, 1.19, -4.41, 2.46],
			[8.13, 1.06, -3.52, 2.18],
		],
		grey,
	);
	tower(
		t,
		[
			[8.13, 1.07, -1.75, 2.16],
			[9.97, 1.01, -1.63, 2.04],
			[10.12, 1.15, -1.75, 2.19],
		],
		grey,
	);
	t.pipe(iron, [0, 8, -3.15], [0, 8.23, -3.15], 2.79, 24, 3.04);
	t.pipe(dulled(teak, 0.57), [0, 8.23, -3.15], [0, 8.28, -3.15], 2.93, 24);
	const railing = (i: number, h: number): V => {
		const a = (i * Math.PI) / 11;
		return [
			Math.sin(a) * (1.45 + h * 0.24),
			8.26 + h,
			-3.15 + Math.cos(a) * (1.45 + h * 0.24),
		];
	};
	for (let i = 3; i <= 19; i++) {
		rail(t, railing(i, 0), railing(i, 1.15), 0.061);
		if (i > 3)
			for (const h of [0.54, 1.14])
				rail(t, railing(i - 1, h), railing(i, h), 0.056);
	}
	for (const [y, r, z] of [
		[10.1, 1.13, 0.27],
		[8.13, 1.12, 0.27],
	] as const) {
		for (let j = 0; j < 24; j++) {
			const at = (a: number): V => {
				const b = (a * Math.PI) / 12,
					round = (v: number) => Math.sign(v) * Math.abs(v) ** 0.64;
				const t = round(Math.cos(b));
				return [r * round(Math.sin(b)) * (1 + 0.15 * t), y, z + t * 1.986];
			};
			rail(t, at(j), at(j + 1), 0.096);
		}
	}
	t.pipe(dark, [0, 10.13, 0.29], [0, 10.16, 0.29], 1.94, 24);
	for (const s of [-1, 1]) {
		t.pipe(iron, [s * 1.08, 8.09, -1.29], [s * 1.13, 8.09, 1.26], 0.12);
		for (let i = 0; i < 5; i++)
			t.pipe(
				iron,
				[s * 1.13, 6.54 + i * 0.31, -1.52],
				[s * 1.13, 6.54 + i * 0.31, -0.94],
				0.067,
				6,
			);
		for (const z of [-0.35, 0.47, 1.2]) {
			t.pipe(iron, [s * 0.87, 9.55, z], [s * 1.113, 9.55, z], 0.254, 12);
			t.pipe(dark, [s * 1.11, 9.55, z], [s * 1.121, 9.55, z], 0.17);
		}
	}
	scope(m, 0, 10.15, 0.93, 3.79, 0.25, steel);
	scope(m, 0, 10.13, -0.48, 2.92, 0.29, iron);
	scope(m, 0.51, 10.14, 0.04, 1.03, 0.16, brass);
	// Exterior silhouette of a deck gun and its pedestal.
	for (const z of [-1.52, -0.94])
		for (const s of [-1, 1]) {
			t.pipe(iron, [s * 1.09, 6.33, z], [s * 1.14, 7.98, z], 0.085);
		}
	const z = 9.26;
	pipe(iron, [0, 5.9, z], [0, 6.21, z], 1.62, 20, 1.17);
	pipe(iron, [0, 6.2, z], [0, 7.39, z], 1.01, 16, 0.52);
	box(iron, [0, 7.45, z], [0.65, 0.64, 1.6], 0.06);
	pipe(graphite, [0, 7.53, z], [0, 7.78, z + 3.75], 0.36, 12, 0.17);
	pipe(iron, [0, 7.77, z + 3.69], [0, 7.79, z + 3.9], 0.22, 12);
	for (const s of [-1, 1]) {
		pipe(steel, [s * 0.28, 7.36, z], [s * 0.48, 7.36, z], 0.53, 12);
		pipe(iron, [s * 0.47, 7.36, z], [s * 0.53, 7.36, z], 0.35, 12);
	}
}
