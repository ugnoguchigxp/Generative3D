import {
	bar,
	board,
	frame,
	quad,
	turned,
	within,
	type Frame,
	type Of,
} from "../house/pieces";
import type { V } from "../vector";
import { counted } from "../limits";
import { randomOf } from "../random";
import { faceOf, type Town, type Court, type Wing } from "./index";
import {
	batch,
	finish,
	hanging,
	tint,
	stone,
	timber,
	soil,
	reed,
	thread,
	dark,
	pot,
	tau,
	type Batch,
} from "./craft";
import { inside, frontage, hearth } from "./household";
import { block, dressed } from "./masonry";

/** Pair of tapered jambs. The reveal continues to the other side of the wall. */
export function portal(
	{ shape }: Batch,
	f: Frame,
	wide: number,
	h: number,
	depth: number,
	wall: Of,
	outer = false,
) {
	const foot = outer ? 0.7 : 0.54,
		top = foot * 0.8,
		high = outer ? 2.2 : 1.96;
	for (const side of [-1, 1]) {
		const u = side * foot,
			v = side * top,
			e = (side * wide) / 2;
		const front: V[] = [
			[u, 0, 0],
			[e, 0, 0],
			[e, high, 0],
			[v, high, 0],
		];
		for (const back of [false, true]) {
			const ring = front.map(([x, y]) => [x, y, back ? -depth : 0] as V);
			if (side < 0 !== back) ring.reverse();
			quad(shape, f, [ring[0]!, ring[1]!, ring[2]!, ring[3]!], wall);
		}
		const inside = side < 0 ? 1 : -1;
		const face = f;
		const a: V = [u, 0, 0],
			b: V = [v, high, 0],
			c: V = [v, high, -depth],
			d: V = [u, 0, -depth];
		quad(shape, face, inside === 1 ? [a, d, c, b] : [a, b, c, d], stone);
		const n = outer ? 6 : 5,
			r = randomOf(f.at[0] * 100, f.at[2] * 100, side);
		const jamb = outer ? 0.39 : 0.296;
		const edge = side * (foot + jamb);
		for (let i = 0; i < n; i++) {
			const lower = (high * i) / n,
				upper = (high * (i + 1)) / n;
			const base = u + ((v - u) * i) / n;
			const points: [number, number][] = [
				[base, lower],
				[edge, lower],
				[edge, upper],
				[base + (v - u) / n, upper],
			];
			if (side < 0) points.reverse();
			block(shape, f, points, outer ? 0.108 : 0.079, r);
		}
		dressed(
			shape,
			f,
			Math.min(edge, e),
			Math.max(edge, e),
			0,
			h,
			42,
			outer ? 0.073 : 0.045,
		);
	}
	board(shape, f, [-wide / 2, high, -depth], [wide / 2, h, 0], wall);
	const span = foot + (outer ? 0.39 : 0.296);
	dressed(shape, f, -span, span, high + 0.215, h, 62, 0.059);
	board(
		shape,
		f,
		[-foot - 0.36, high, -depth - 0.04],
		[foot + 0.36, high + 0.215, 0.09],
		outer ? tint("earth", [0.45, 0.42, 0.35]) : timber,
	);
}
function beam(b: Batch, f: Frame, x: number, z: number, y: number, r: number) {
	turned(
		b.shape,
		f,
		[x, 0, z],
		[
			[r, 0],
			[r * 0.86, y],
			[0, y],
		],
		{ ...timber, seed: finish.post },
		8,
	);
	for (const h of [y - 0.29, y - 0.255, y - 0.22, y - 0.185])
		turned(
			b.shape,
			f,
			[x, h, z],
			[
				[r, 0],
				[r + 0.004, 0.024],
			],
			thread,
			8,
		);
}
/** Width runs across the eaves. Split the slope into overlapping courses, with a ragged fringe below. */
function roof(
	b: Batch,
	f: Frame,
	w: number,
	d: number,
	h: number,
	gable: boolean,
	r: () => number,
) {
	const rise = d * (gable ? 1.08 : 0.91),
		peak = h + rise,
		ridge = gable ? w : Math.max(0.14, w - d * 0.81);
	const straw = tint("earth", [0.635, 0.475, 0.279], 0.88 + r() * 0.2);
	for (const side of [-1, 1]) {
		const front = within(f, [0, 0, 0], side === 1 ? 0 : Math.PI);
		slope(front, w, ridge, d, 0);
		if (!gable)
			slope(within(front, [0, 0, 0], Math.PI / 2), d, 0.018, w, ridge);
		else {
			const end = within(front, [w - 0.3, 0, 0], Math.PI / 2);
			quad(
				b.shape,
				end,
				[
					[-d + 0.08, h - 0.12, 0],
					[d - 0.08, h - 0.12, 0],
					[0.01, peak, 0],
					[-0.01, peak, 0],
				],
				stone,
			);
			for (const s of [-1, 1])
				bar(
					b.shape,
					end,
					[s * (d - 0.017), h - 0.126, 0.11],
					[0, peak - 0.08, 0.11],
					0.16,
					0.15,
					timber,
				);
		}
	}
	bar(
		b.shape,
		f,
		[-ridge - 0.1, peak + 0.02, 0],
		[ridge + 0.1, peak + 0.02, 0],
		0.2,
		0.15,
		timber,
	);
	for (let x = -ridge; x <= ridge; x += 0.56)
		bar(
			b.shape,
			f,
			[x, peak - 0.16, -0.2],
			[x, peak + 0.137, 0],
			0.045,
			0.048,
			reed,
		);
	function slope(
		side: Frame,
		base: number,
		top: number,
		from: number,
		to: number,
	) {
		const rows = Math.ceil(rise / 0.385);
		const at = (t: number, s: number, dy: number): V => [
			s * (base + (top - base) * t),
			h + rise * t + dy,
			from + (to - from) * t,
		];
		quad(
			b.thatch,
			side,
			[
				at(0, -1, -0.135),
				at(0, 1, -0.135),
				at(1, 1, -0.135),
				at(1, -1, -0.135),
			],
			straw,
		);
		// The backing closes the hips. Smaller overlapped sheaves form the visible courses.
		quad(
			b.thatch,
			side,
			[at(0, -1, 0), at(0, 1, 0), at(1, 1, 0), at(1, -1, 0)],
			straw,
		);
		const close = Math.abs(f.at[0]) < 30 && f.at[2] > 0 && f.at[2] < 60;
		const repaired = Math.floor(r() * rows),
			patch = r() * 1.28 - 0.64;
		for (let i = 0; i < rows; i++) {
			const u = i / rows,
				v = (i + 1) / rows,
				half = base + (top - base) * u;
			let start = -1;
			while (start < 0.99999) {
				const size = close ? 0.13 + 0.184 * r() : 0.56;
				const end = Math.min(1, start + size / half),
					shade = 0.8 + 0.29 * r() + 0.08 * Math.sin(start * 9);
				const hue =
					i === repaired && Math.abs(start - patch) < 0.25
						? ([0.711, 0.56, 0.34] as const)
						: straw.tint;
				const bundle = tint("straw", hue, shade);
				const low = Math.max(0, u - (0.038 + r() * 0.078) / rise);
				const a = at(low, start, 0.047 + r() * 0.023),
					b0 = at(low, end, 0.043 + r() * 0.028);
				const c = at(v, end, 0.009),
					d = at(v, start, 0.012);
				const dy = i ? 0.032 : -0.159 - r() * 0.062;
				const lip = (p: V, k: number): V => [
					p[0],
					p[1] + dy - 0.068 + k,
					p[2] + (i ? 0.017 : 0.052),
				];
				const e = lip(a, 0),
					g = lip(b0, r() * 0.024);
				quad(b.thatch, side, [a, b0, c, d], bundle, {
					from: [half * start, u * rise],
				});
				quad(b.thatch, side, [e, g, b0, a], bundle, {
					from: [half * start, 0],
					open: [0.77, 0.77, 1, 1],
				});
				if (close && !i) {
					// Separate blades at the eaves, with the tips fanning outward.
					for (let k = 0; k < 8; k++) {
						const x = a[0] + ((b0[0] - a[0]) * (k + 0.31)) / 8,
							drop = h - 0.14 - r() * 0.127,
							w = 0.007 + r() * 0.014;
						quad(
							b.thatch,
							side,
							[
								[x - w, drop, from + 0.07],
								[x + w, drop + 0.009, from + 0.072],
								[x + w, h + 0.062, from + 0.012],
								[x - w * 0.54, h + 0.066, from + 0.012],
							],
							tint("straw", hue, 0.62 + 0.5 * r()),
						);
					}
				}
				start = end;
			}
		}
		if (close) {
			for (const y of [0.162, 0.21])
				bar(
					b.shape,
					side,
					[-base + 0.115, h - y, from - 0.241],
					[base - 0.115, h - y, from - 0.241],
					0.069,
					0.058,
					timber,
				);
			for (let x = -base + 0.21; x < base; x += 0.48) {
				for (let i = 0; i < 3; i++) {
					const z = from - 0.239;
					const dx = x + i * 0.018;
					bar(
						b.shape,
						side,
						[dx, h - 0.257, z + 0.041],
						[dx, h - 0.104, z + 0.041],
						0.014,
						0.015,
						thread,
						[0, 0, 1],
					);
					bar(
						b.shape,
						side,
						[dx, h - 0.257, z + 0.041],
						[dx, h - 0.241, z - 0.046],
						0.015,
						0.014,
						thread,
					);
				}
			}
		}
		for (let x = -base + 0.21; x < base; x += 0.48)
			bar(
				b.shape,
				side,
				at(0, x / base, -0.154),
				at(0.96, x / base, -0.154),
				0.069,
				0.071,
				timber,
			);
	}
}
function kitchen(b: Batch, f: Frame, h: number, r: () => number) {
	turned(
		b.shape,
		f,
		[0, 0, 0],
		[
			[2.25, 0],
			[2.25, 0.087],
			[0, 0.087],
		],
		soil,
		36,
	);
	for (let i = 0; i < 48; i++) {
		const theta = (tau * i) / 48;
		if (Math.cos(theta) > 0.95) continue;
		const post = within(
			f,
			[2.18 * Math.sin(theta), 0, 2.18 * Math.cos(theta)],
			theta,
		);
		beam(b, post, 0, 0, h + 0.24, 0.047);
		for (let j = 0; j < 4; j++)
			board(
				b.shape,
				post,
				[j * 0.072, 0.08, -0.043],
				[j * 0.072 + 0.071, 1.44 + r() * 0.12, 0.019],
				tint("timber", [0.59, 0.435, 0.243], 0.8 + r() * 0.34),
			);
		for (const y of [0.4, 1.19, 1.809])
			board(b.shape, post, [0, y, 0.024], [0.3, y + 0.049, 0.068], timber);
	}
	for (const x of [-0.81, 0.81]) beam(b, f, x, 2.11, h + 0.12, 0.102);
	for (let i = 0; i < 32; i++) {
		const q = (tau * i) / 32,
			u = q + tau / 32;
		const edge = (theta: number, v: number, drop = 0): V => [
			(2.85 - 2.81 * v) * Math.sin(theta),
			h + 2.15 * v - drop,
			(2.85 - 2.81 * v) * Math.cos(theta),
		];
		for (let j = 0; j < 5; j++) {
			const v = j / 5,
				w = (j + 1) / 5;
			quad(
				b.thatch,
				f,
				[edge(q, v), edge(u, v), edge(u, w, 0.05), edge(q, w, 0.05)],
				reed,
			);
			quad(
				b.thatch,
				f,
				[
					edge(q, v, j ? 0.05 : 0.21),
					edge(u, v, j ? 0.05 : 0.21),
					edge(u, v),
					edge(q, v),
				],
				reed,
			);
		}
		// Individual fronds hang below the edge of the conical kitchen roof.
		for (let j = 0; j < 17; j++) {
			const a = q + ((u - q) * j) / 17;
			const k = (u - q) / 17;
			const low = 0.191 + 0.12 * r();
			quad(
				b.thatch,
				f,
				[
					edge(a, -0.014, low),
					edge(a + 0.87 * k, -0.014, low + 0.01),
					edge(a + k, 0.033),
					edge(a, 0.033),
				],
				tint("straw", reed.tint, 0.66 + 0.49 * r()),
			);
		}
		if (i % 2 === 0)
			bar(
				b.shape,
				f,
				edge(q, 0, 0.125),
				edge(q, 1, 0.125),
				0.08,
				0.067,
				timber,
			);
	}
	turned(
		b.shape,
		f,
		[0, h + 2.03, 0],
		[
			[0.2, 0],
			[0.08, 0.4],
			[0, 0.49],
		],
		reed,
	);
	hearth(b, within(f, [0, 0.087, -0.38]));
	for (let j = 0; j < 4; j++)
		pot(b, f, -1.5 + 0.19 * j, 0.087, -0.5 + j * 0.46, 0.31 + r() * 0.23);
	bar(
		b.shape,
		f,
		[-0.89, h - 0.03, 2.12],
		[0.89, h - 0.03, 2.12],
		0.116,
		0.138,
		timber,
	);
}
/** The back of a highland house shares the compound wall. */
function house(
	b: Batch,
	t: Town,
	c: Court,
	wing: Wing,
	i: number,
	detached = false,
) {
	const f = frame([wing.x, c.y, wing.z], wing.turn);
	const r = randomOf(t.seed, c.id, i, 54);
	const { width, depth, doors } = faceOf(wing);
	const w = width / 2,
		d = depth / 2,
		h = wing.height;
	if (wing.roof === "round") return kitchen(b, f, h, r);
	const inca = wing.roof === "gable",
		maya = t.values.site === "ceren",
		flat = wing.roof === "flat";
	const wall = inca
		? stone
		: maya
			? tint("earth", [0.813, 0.639, 0.435], 0.9 + r() * 0.14, finish.adobe)
			: tint(
					"plaster",
					[0.846, 0.755, 0.605],
					0.88 + r() * 0.16,
					finish.plaster,
				);
	const y = maya ? 1.7 : h;
	const { shape } = b;
	board(shape, f, [-w, -0.065, -d], [w, 0.125, d], inca ? stone : soil);
	inside(b, f, w, d, wing, randomOf(t.seed, c.id, i, 60));
	if (!inca) board(shape, f, [-w, 0.125, -d], [w, y, -d + 0.16], wall);
	for (const s of [-1, 1]) {
		const x = s * (w - 0.08);
		board(
			shape,
			f,
			[x - 0.08, 0.125, -d + 0.16],
			[x + 0.08, y, d - 0.16],
			wall,
		);
		if (inca) {
			dressed(
				shape,
				within(f, [s * w, 0, 0], (s * Math.PI) / 2),
				-d,
				d,
				0.01,
				y,
				13 + i,
				0.05,
			);
			board(shape, f, [x - 0.08, 0.125, -d], [x + 0.08, y, -d + 0.16], wall);
		} else {
			const l = s < 0 ? -w : 0.59,
				u = s < 0 ? -0.59 : w;
			board(shape, f, [l, 0.125, d - 0.16], [u, y, d], wall);
			board(
				shape,
				f,
				[l, 0.17, d],
				[u, 0.428, d + 0.022],
				tint(
					"earth",
					[0.575, 0.258, 0.146],
					1,
					maya ? finish.adobe : finish.plaster,
				),
			);
			board(shape, f, [l, 0.47, d], [u, 0.515, d + 0.022], soil);
			beam(b, f, s * 0.624, d + 0.018, h, 0.078);
			beam(b, f, x, d - 0.06, h, 0.081);
			beam(b, f, x, -d + 0.06, h, 0.078);
		}
	}
	if (inca) {
		// In the compound only the course above the enclosing wall is exposed.
		board(
			shape,
			f,
			[-w, detached ? 0 : 2.24, -d - 0.035],
			[w, h, -d + 0.135],
			stone,
		);
		if (detached)
			dressed(
				shape,
				within(f, [0, 0, -d - 0.035], Math.PI),
				-w,
				w,
				0.01,
				h,
				13 + i,
				0.05,
			);
		for (const x of doors)
			portal(b, within(f, [x, 0, d]), width / doors.length, h, 0.35, wall);
	} else {
		if (!maya) board(shape, f, [-0.594, 2.018, d - 0.16], [0.594, h, d], wall);
		board(shape, f, [-0.84, 1.92, d - 0.15], [0.84, 2.036, d + 0.088], timber);
	}
	board(
		shape,
		f,
		[-w - 0.02, h - 0.129, d - 0.14],
		[w + 0.02, h, d + 0.03],
		timber,
	);
	if (maya) {
		for (const s of [-1, 1])
			for (let x = -w + 0.13; x < w; x += 0.165)
				if (s < 0 || Math.abs(x) > 0.68)
					board(
						shape,
						f,
						[x, 1.66, s * d - 0.052],
						[x + 0.036, h, s * d + 0.005],
						timber,
					);
	}
	if (!inca)
		for (const s of [-1, 1]) {
			// The ends of the wings are the facades facing the quay.
			const end = within(f, [s * w, 0, 0], (s * Math.PI) / 2);
			board(
				shape,
				end,
				[-d, 0.17, 0],
				[d, 0.428, 0.019],
				tint(
					"earth",
					[0.565, 0.272, 0.154],
					1,
					maya ? finish.adobe : finish.plaster,
				),
			);
			board(shape, end, [-d, 0.47, 0], [d, 0.515, 0.019], soil);
			if (!maya) {
				for (const y of [h - 0.35, h - 0.27])
					board(shape, end, [-d, y, 0], [d, y + 0.04, 0.023], timber);
				for (let u = -d + 0.21; u < d - 0.1; u += 0.36)
					board(shape, end, [u, h - 0.134, 0], [u + 0.109, h, 0.124], timber);
				if (i > 0 && s === -Math.sign(wing.turn))
					hanging(b, end, 0, h - 0.42, 0.068, 1.13, 1.21, i + c.id);
			} else
				for (let u = -d + 0.12; u < d; u += 0.17)
					board(shape, end, [u, 1.66, -0.057], [u + 0.038, h, 0.01], timber);
		}
	if (flat) {
		board(
			shape,
			f,
			[-w - 0.19, h, -d - 0.18],
			[w + 0.19, h + 0.18, d + 0.19],
			wall,
		);
		for (const s of [-1, 1]) {
			board(
				shape,
				f,
				[-w, h + 0.18, s * d - 0.09],
				[w, h + 0.53, s * d + 0.09],
				wall,
			);
			board(
				shape,
				f,
				[s * w - 0.09, h + 0.18, -d],
				[s * w + 0.09, h + 0.53, d],
				wall,
			);
		}
		for (let x = -w + 0.24; x < w; x += 0.36)
			board(
				shape,
				f,
				[x, h - 0.08, d],
				[x + 0.128, h + 0.03, d + 0.283],
				timber,
			);
	} else {
		const over = t.values.site === "ceren" ? t.values.eave : inca ? 0.3 : 0.36;
		roof(b, f, w + over, d + over, h, inca, r);
	}
	// Tufts and tied rafters beneath the eaves. The gable sides face the corners of a kancha.
	if (inca) {
		for (let u = -w + 0.2; u < w; u += 0.46) {
			turned(
				shape,
				f,
				[u, h - 0.335, d + 0.038],
				[
					[0.037, 0],
					[0.047, 0.21],
					[0, 0.21],
				],
				timber,
				7,
			);
		}
	}
	frontage(
		b,
		within(f, [0, 0, d]),
		w,
		wing,
		t.values.site,
		randomOf(t.seed, c.id, i, 68),
	);
}
/** A second row of roofs and doorways outside the walkable plots. */
export function beyond(b: Batch, t: Town) {
	const r = randomOf(t.seed, 880),
		v = t.values;
	function dwelling(
		x: number,
		y: number,
		z: number,
		w: number,
		d: number,
		stonework = false,
	) {
		const f = frame([x, y, z]),
			h = 2.02 + r() * 0.65;
		const m = stonework
			? stone
			: tint(
					v.site === "ceren" ? "earth" : "plaster",
					[0.81, 0.68, 0.49],
					0.84 + 0.18 * r(),
				);
		board(b.shape, f, [-w, -0.09, -d], [w, h, d], m);
		for (const s of [-1, 1]) {
			const side = within(f, [0, 0, s * d], s === 1 ? 0 : Math.PI);
			board(b.shape, side, [-0.54, 0, 0], [0.54, 1.81, 0.017], dark);
			board(b.shape, side, [-0.71, 1.81, 0], [0.71, 1.96, 0.08], timber);
		}
		if (v.site === "mexica" && r() < 0.54)
			board(
				b.shape,
				f,
				[-w - 0.18, h, -d - 0.18],
				[w + 0.18, h + 0.28, d + 0.18],
				m,
			);
		else roof(b, f, w + 0.36, d + 0.36, h, stonework, r);
	}
	for (const s of [-1, 1]) {
		if (v.site === "mexica") {
			for (let j = 0; j < 5; j++)
				dwelling(s * (7 + j * 8.3), 0.8, -3, 3.46, 2.17);
			for (let j = 0; j < 3; j++) {
				dwelling(s * (34 + j * 9), 0.8, 11.7, 3.63, 2);
				dwelling(s * (34 + j * 9), 0.8, 4, 3, 2.24);
			}
		} else if (v.site === "ceren") {
			for (const z of [-4, 65])
				for (let j = 0; j < 3; j++)
					dwelling(s * (7 + j * 11 + r()), -0.014, z + r() * 1.3, 2, 1.71);
		} else {
			for (let j = 0; j < 3; j++)
				dwelling(
					s * (5.8 + 7.7 * j),
					23 * v.grade + 6.04,
					-20,
					2.75,
					1.62,
					true,
				);
		}
	}
}
/** Keep the wing's original index for the roof, the furnishings and the activity at its door. */
export function americasHouse(t: Town, court: number, index: number) {
	counted("court index", court, 0, t.courts.length - 1);
	const c = t.courts[court]!;
	counted("wing index", index, 0, c.wings.length - 1);
	const wing = c.wings[index]!;
	const out = batch();
	house(out, t, c, wing, index, true);
	const [x, z] = faceOf(wing).at(0, 0);
	return { ...out, front: { x, y: c.y, z, turn: wing.turn } };
}

export function homes(t: Town, c: Court) {
	const out = batch();
	c.wings.forEach((w, i) => house(out, t, c, w, i));
	return out;
}
