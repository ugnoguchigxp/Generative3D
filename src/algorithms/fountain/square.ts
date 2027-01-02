import { board, frame, quad, toned, type Of } from "../house/pieces";
import { capital, chariot, niche } from "./trevi";
import { rock, rockForms } from "../rock";
import { add, type V } from "../vector";
import { randomOf } from "../random";
import {
	append,
	bronze,
	brass,
	ivory,
	dark,
	origin,
	wheel,
	block,
	flutes,
	mould,
	socket,
	basin,
	type Work,
} from "./stone";
import { polar, spill, tau, jet, receive } from "./water";
import type { Sizes } from "./types";

export function spray(w: Work, s: Sizes) {
	const { width, height, flow, style, count } = s;
	const r = width * 0.5;
	const root = Math.sqrt(flow);
	if (style === "ring") {
		const base = basin(
			w,
			[0, 0.11 * r, 0],
			0.92 * r,
			0.772 * r,
			s.outline,
			0.08 * r,
		);
		for (let i = 0; i < count; i++) {
			const a = (i * tau) / count;
			const at = polar(r * 0.619, r * 0.117, a);
			socket(w, at, r * 0.009);
			if (flow)
				jet(
					w,
					base,
					at,
					polar(0.195 * r, 0, a),
					height * (i % 2 ? 0.45 : 0.29),
					r * 0.0085 * root,
					i / count,
				);
		}
		socket(w, [0, 0.117 * r, 0], r * 0.04);
		if (flow)
			jet(
				w,
				base,
				[0, 0.117 * r, 0],
				[r * 0.14, 0, 0],
				height,
				r * 0.034 * root,
				0,
				true,
			);
	} else if (style === "floor") {
		const grid = receive(w, [0, 0.028, 0], r, r, "square");
		grid.floor = true;
		block(w, 0, 0, -0.07, 0.008, 2 * r, 2 * r, {
			stuff: "paving",
			tint: w.rim.tint,
		});
		for (let i = 0; i < count; i++) {
			const x = ((i + 0.5) / count - 0.5) * width;
			for (let j = 0; j < count; j++) {
				const z = ((j + 0.5) / count - 0.5) * width;
				const size = (r / count) * 0.198;
				wheel(
					w,
					[x, 0.009, z],
					[
						[size, 0],
						[size, 0.007],
						[size * 0.84, 0.011],
						[0, 0.011],
					],
					dark,
					20,
				);
				socket(w, [x, 0.035, z], size * 0.275);
				for (let k = 0; k < 16; k++) {
					const f = frame([x, 0.022, z], (tau * k) / 16);
					board(
						w.body,
						f,
						[-size * 0.043, 0, size * 0.33],
						[size * 0.043, 0.006, size * 0.946],
						brass,
					);
				}
				if (flow)
					jet(
						w,
						grid,
						[x, 0.035, z],
						[x + size * 0.72, 0, z],
						height * (0.64 + 0.36 * Math.sin((Math.PI * (i + 0.5)) / count)),
						Math.min(0.052, 0.23 * size) * root,
						(i + j) / count,
						true,
					);
			}
		}
	} else {
		// The lake is a receiver only. The host supplies its surface and reflections.
		const lake = receive(w, [0, 0, 0], r, r);
		lake.lake = true;
		if (style === "geneva") {
			const d = width / 380;
			block(w, 0, -r * 0.5, -1, 0.32 * d, d * 1.95, r, ivory);
			wheel(
				w,
				[0, 0, 0],
				[
					[2.3 * d, -d],
					[2.3 * d, 0.47 * d],
					[d, 0.47 * d],
					[0.8 * d, d],
					[0, d],
				],
				w.stone,
				32,
			);
			if (flow)
				jet(
					w,
					lake,
					[0, d, 0],
					[height * (0.025 + 0.208 * s.wind), 0, 0.044 * height],
					height,
					d * 0.82 * root,
					0,
					true,
				);
		} else if (flow) {
			for (let i = 0; i < count; i++) {
				const t = (i + 0.5) / count,
					x = (t - 0.5) * width * 0.81,
					z = -0.063 * width * Math.cos(t * tau);
				for (let k = -1; k <= 1; k++) {
					const high =
						height * (k ? 0.39 : 0.95) * (0.81 + 0.19 * Math.cos(5 * tau * t));
					jet(
						w,
						lake,
						[x, 0.018, z + k * width * 0.023],
						[x + high * 0.22, 0, z + k * width * 0.071],
						high,
						0.00192 * width * root,
						t,
						true,
					);
				}
			}
			for (let i = 0; i < count; i++) {
				const a = (tau * i) / count;
				jet(
					w,
					lake,
					polar(width * 0.093, 0.014, a),
					polar(width * 0.146, 0, a),
					height * 0.37,
					0.00154 * width * root,
					i / count,
					true,
				);
			}
		}
	}
}
function arch(
	w: Work,
	x: number,
	y: number,
	z: number,
	r: number,
	d: number,
	of: Of,
) {
	for (let j = 0; j < 24; j++) {
		const a = (Math.PI * j) / 24 + 0.0015,
			b = (Math.PI * (j + 1)) / 24 - 0.0015;
		const p = (t: number, i: number, back = 0): V => [
			x + Math.cos(t) * (r + d * i),
			y + Math.sin(t) * (r + d * i),
			z - back * d,
		];
		quad(w.body, origin, [p(a, 0), p(a, 1), p(b, 1), p(b, 0)], of);
		quad(w.body, origin, [p(a, 0, 1), p(a, 0), p(b, 0), p(b, 0, 1)], w.stone);
		quad(w.body, origin, [p(a, 1), p(a, 1, 1), p(b, 1, 1), p(b, 1)], w.rim);
	}
}
function column(
	w: Work,
	x: number,
	z: number,
	bottom: number,
	height: number,
	r: number,
) {
	const at: V = [x, bottom, z];
	mould(
		w,
		at,
		[
			[0, 0],
			[r * 1.38, 0],
			[r * 1.38, 0.063 * height],
			[r, 0.12 * height],
			[r * 0.88, 0.85 * height],
			[r * 1.39, 0.939 * height],
			[r * 1.39, height],
			[0, height],
		],
		w.rim,
	);
	flutes(w, add(at, [0, height * 0.11, 0]), r * 0.958, 0.747 * height, w.rim);
	for (const t of [0.09, 0.86, 0.942])
		wheel(
			w,
			add(at, [0, height * t, 0]),
			[
				[r, -0.17 * r],
				[1.32 * r, 0],
				[r, 0.17 * r],
			],
			ivory,
			28,
		);
	block(
		w,
		x,
		z,
		bottom + height - 0.39 * r,
		bottom + height,
		r * 3.26,
		r * 3.26,
		w.rim,
	);
}
export function wall(w: Work, s: Sizes) {
	const { width: b, height: h, count, flow } = s;
	const y = 0.156 * h;
	const pool = basin(
		w,
		[0, y, 0.093 * b],
		b * 0.446,
		b * 0.177,
		"square",
		b * 0.04,
	);
	const z = -b * 0.14;
	block(w, 0, z - 0.067 * b, 0, h * 0.89, b, 0.13 * b);
	for (let i = 0; i < count; i++) {
		const cell = (b * 0.844) / count,
			x = (i - (count - 1) * 0.5) * cell;
		const r = Math.min(cell * 0.387, h * 0.241);
		block(w, x, z, 0.07 * h, h * 0.726, cell * 0.94, 0.042 * b, w.rim);
		arch(w, x, h * 0.536, z + 0.056 * b, r, r * 0.169, w.stone);
		for (const side of [-1, 1])
			column(
				w,
				x + side * r * 1.078,
				z + 0.037 * b,
				0.114 * h,
				h * 0.422,
				r * 0.11,
			);
		const size = Math.min(0.274 * h, 0.593 * cell);
		const base: V = [x, 0.505 * h - 0.39 * size, z + 0.031 * b];
		wheel(
			w,
			[x, 0, -0.1 * b],
			[
				[r * 0.41, 0],
				[r * 0.41, y],
				[0, y],
			],
			w.stone,
			16,
		);
		const at = add(base, [0, 0.345 * size, 0.332 * size]);
		if (s.ornament === "lion")
			w.figures.push({
				name: "lion",
				foot: base,
				size,
				turn: 0,
				colour: bronze.tint,
			});
		else {
			block(
				w,
				x,
				z + 0.04 * b,
				at[1] - 0.146 * size,
				at[1] + 0.146 * size,
				size * 0.316,
				0.086 * b,
				w.stone,
			);
			block(
				w,
				x,
				(at[2] + z) / 2,
				at[1] - 0.041 * size,
				at[1] + 0.04 * size,
				size * 0.135,
				at[2] - z,
				brass,
			);
		}
		if (flow)
			jet(
				w,
				pool,
				at,
				[x, 0, 0.202 * b],
				0.019 * h,
				0.0093 * b * Math.sqrt(flow),
				i / count,
			);
	}
	for (const [i, a] of [0.89, 0.93, 0.965].entries())
		block(
			w,
			0,
			z - 0.04 * b,
			h * a,
			h * (i === 2 ? 1 : a + 0.041),
			b * (0.965 + 0.017 * i),
			b * (0.2 + 0.035 * i),
			w.rim,
		);
}
function curtain(
	w: Work,
	into: ReturnType<typeof receive>,
	at: V,
	wide: number,
	rate: number,
	reach: number,
) {
	if (rate <= 0) return;
	const n = 40;
	for (let j = 0; j < n; j++) {
		const f = (j + 0.5) / n;
		const p = add(at, [(f - 0.5) * wide, 0, 0]);
		spill(w, into, p, 0, wide / n, rate / n, f, reach);
	}
}
export function steps(w: Work, s: Sizes) {
	const { width: b, height: h, flow, tiers } = s;
	const run = (b * 0.81) / tiers,
		z = b * 0.29;
	const l = 0.043 * b;
	let pool = basin(w, [0, h * 0.084, z], 0.46 * b, b * 0.165, "square", l);
	for (let i = 0; i < tiers; i++) {
		const y = h * (0.084 + (0.916 * (i + 1)) / tiers);
		const edge = b * 0.231 - run * i;
		const wide = b * (0.781 - (0.236 * i) / tiers);
		block(
			w,
			0,
			edge - run * 0.55,
			0,
			y - (0.05 * h) / tiers,
			wide + 0.76 * l,
			run * 1.1,
			w.stone,
		);
		block(
			w,
			0,
			edge - run * 0.5,
			y - (0.093 * h) / tiers,
			y - 0.003,
			wide,
			run,
			w.rim,
		);
		for (const side of [-1, 1]) {
			const x = (wide * 0.5 + l * 0.5) * side;
			block(w, x, edge - run * 0.5, 0, y + 0.69 * l, l, run);
			block(
				w,
				x,
				edge - run * 0.5,
				y + 0.69 * l,
				y + 0.81 * l,
				1.17 * l,
				run,
				w.rim,
			);
		}
		curtain(
			w,
			pool,
			[0, y, edge + 0.002],
			wide * 0.95,
			0.019 * b * flow,
			run * 0.68,
		);
		pool = receive(
			w,
			[0, y, edge - run * 0.5],
			wide * 0.5,
			run * 0.5,
			"square",
		);
	}
}
/** Worn ledges overhang a darker face. Keep every projection behind the pouring lip. */
function shelf(
	w: Work,
	x: number,
	z: number,
	width: number,
	depth: number,
	y: number,
	seed: number,
) {
	const random = randomOf(w.seed, seed);
	const lip = y - 0.009;
	const cuts = [0, 0.24, 0.38, 0.66, 0.81, 0.95, 1];
	const bays = 14;
	const columns = Array.from({ length: bays + 1 }, (_, i) =>
		cuts.map((v, j): V => {
			const corner = i === 0 || i === bays;
			const u = i + (corner ? 0 : (random() - 0.5) * 0.67);
			const cut = j === cuts.length - 1 || !j ? 0 : random() * 0.114 - 0.057;
			const recess = (1 - v) * 0.14 + random() * 0.105;
			return [
				x + width * (u / bays - 0.5),
				lip * (v + cut),
				z - (v === 1 ? 0 : recess * depth),
			];
		}),
	);
	const back = z - depth;
	for (let i = 0; i < bays; i++) {
		const a = columns[i]!,
			b = columns[i + 1]!;
		for (let j = 1; j < cuts.length; j++) {
			const tint = toned(w.stone.tint, 0.39 + 0.37 * random());
			quad(w.body, origin, [a[j - 1]!, b[j - 1]!, b[j]!, a[j]!], {
				stuff: "rubble",
				tint,
			});
		}
		const u = a.at(-1)!,
			v = b.at(-1)!;
		quad(w.body, origin, [u, v, [v[0], lip, back], [u[0], lip, back]], w.stone);
	}
	for (const end of [columns[0]!, columns[bays]!]) {
		for (let j = 1; j < cuts.length; j++) {
			const a = end[j - 1]!,
				b = end[j]!;
			quad(
				w.body,
				origin,
				[
					a,
					b,
					[x + (Math.sign(a[0] - x) * width) / 2, b[1], back],
					[x + (Math.sign(a[0] - x) * width) / 2, a[1], back],
				],
				w.stone,
			);
		}
	}
}
export function trevi(w: Work, s: Sizes) {
	const { width: b, height: h, flow } = s;
	const z = -b * 0.24;
	const random = randomOf(w.seed, 39);
	const marble = toned(ivory.tint, 1.056);
	const pool = basin(
		w,
		[0, b * 0.016, 0.069 * b],
		b * 0.49,
		b * 0.306,
		"round",
		b * 0.01,
	);
	block(w, 0, z - 0.106 * b, 0, h * 0.896, b, 0.078 * b);
	for (const sign of [-1, 1]) {
		block(
			w,
			sign * 0.319 * b,
			z - 0.051 * b,
			0,
			0.68 * h,
			0.362 * b,
			0.085 * b,
			w.rim,
		);
		for (let k = 0; k < 3; k++) {
			const x = sign * b * (0.331 + 0.067 * k);
			for (const y of [0.245, 0.451, 0.639]) {
				block(
					w,
					x,
					z - 0.007 * b,
					y * h,
					h * (y + 0.107),
					b * 0.037,
					0.014 * b,
					dark,
				);
				for (let j = -1; j <= 1; j++)
					block(
						w,
						x + j * 0.019 * b,
						z + 0.001 * b,
						y * h,
						h * (y + 0.107),
						b * 0.003,
						0.01 * b,
						w.rim,
					);
				for (const j of [0, 0.107])
					block(
						w,
						x,
						z + 0.001 * b,
						(y + j) * h,
						(y + j + 0.009) * h,
						0.045 * b,
						0.019 * b,
						w.rim,
					);
			}
		}
		for (const x of [0.151, 0.286]) {
			column(w, b * sign * x, z + 0.024 * b, h * 0.159, h * 0.527, b * 0.0195);
			capital(w, b * sign * x, 0.607 * h, z + 0.024 * b, b * 0.0195);
		}
		const x = sign * b * 0.218;
		block(
			w,
			x,
			z + 0.0003 * b,
			h * 0.244,
			h * 0.483,
			0.083 * b,
			0.022 * b,
			w.stone,
		);
		niche(w, x, h * 0.454, z + 0.025 * b, 0.042 * b, 0.013 * b, 0.271 * h);
		arch(w, x, h * 0.454, z + 0.026 * b, 0.042 * b, 0.008 * b, ivory);
		block(w, x, z + 0.023 * b, 0.135 * h, 0.271 * h, 0.094 * b, 0.082 * b);
		w.figures.push({
			name: sign < 0 ? "abundance" : "health",
			foot: [x, 0.271 * h, z + 0.036 * b],
			size: Math.min(h * 0.213, b * 0.135),
			turn: -sign * 0.16,
			colour: marble,
		});
		block(
			w,
			x,
			z + 0.004 * b,
			0.564 * h,
			0.642 * h,
			0.086 * b,
			0.038 * b,
			w.stone,
		);
	}
	niche(w, 0, h * 0.42, z + 0.011 * b, b * 0.118, b * 0.071, 0.228 * h);
	arch(w, 0, h * 0.42, z + 0.011 * b, b * 0.118, b * 0.017, w.rim);
	for (const [i, y] of [0.677, 0.708, 0.73, 0.881, 0.914].entries())
		block(
			w,
			0,
			z - 0.013 * b,
			h * y,
			(y + 0.032) * h,
			b * (i < 3 ? 1 : 0.646),
			b * (0.122 + i * 0.009),
			i % 2 ? w.stone : ivory,
		);
	for (let i = -25; i <= 25; i++)
		block(
			w,
			i * 0.0124 * b,
			z + 0.05 * b,
			h * 0.73,
			h * 0.765,
			0.005 * b,
			0.018 * b,
			w.rim,
		);
	for (let i = -2; i <= 2; i++)
		block(
			w,
			i * 0.129 * b,
			z - 0.02 * b,
			h * 0.74,
			h * (i === 0 ? 1 : 0.887),
			0.114 * b,
			0.134 * b,
			w.rim,
		);
	block(w, 0, z + 0.047 * b, 0, h * 0.219, 0.184 * b, 0.119 * b, w.stone);
	chariot(w, b, h);
	for (const sign of [-1, 1]) {
		for (let i = 0; i < 6; i++) {
			const x = b * sign * (0.025 + 0.048 * i);
			const y = h * 0.805;
			block(
				w,
				x,
				z + 0.047 * b,
				y - 0.039 * h,
				y + 0.039 * h,
				0.038 * b,
				0.011 * b,
				ivory,
			);
			block(
				w,
				x,
				z + 0.051 * b,
				y - 0.028 * h,
				y + 0.027 * h,
				0.029 * b,
				0.009 * b,
				w.stone,
			);
		}
		for (const u of [0.155, 0.268]) {
			const x = sign * u * b;
			block(w, x, z + 0.011 * b, 0.942 * h, 0.986 * h, 0.052 * b, 0.054 * b);
			w.figures.push({
				name:
					sign < 0
						? u < 0.2
							? "sheaf"
							: "laurel"
						: u < 0.2
							? "health"
							: "abundance",
				foot: [x, 0.986 * h, z + 0.011 * b],
				size: h * 0.128,
				turn: -sign * 0.33,
				colour: ivory.tint,
			});
		}
	}
	for (let j = -40; j <= 40; j++)
		block(
			w,
			j * 0.012 * b,
			z + 0.051 * b,
			h * 0.688,
			h * 0.703,
			0.0053 * b,
			0.019 * b,
			w.rim,
		);
	w.figures.push({
		name: "ocean",
		foot: [0, 0.228 * h, -b * 0.127],
		size: 0.357 * h,
		turn: -0.104,
		colour: marble,
	});
	for (const side of [-1, 1]) {
		const x = side * b * 0.104;
		const y = (side < 0 ? 0.093 : 0.113) * h;
		wheel(
			w,
			[x, 0, -b * 0.077],
			[
				[0.058 * b, 0],
				[0.052 * b, 0.77 * y],
				[0.042 * b, y],
				[0, y],
			],
			w.stone,
			14,
		);
		w.figures.push({
			name: side < 0 ? "reins" : "conch",
			foot: [x, y, -b * 0.077],
			size: 0.224 * h,
			turn: side < 0 ? -0.519 : 0.054,
			colour: marble,
		});
	}
	// Shelves feed five waterfalls. Leave clear passages all the way to the pool.
	for (let j = -2; j <= 2; j++) {
		const x = j * b * 0.159,
			edge = b * (0.106 - 0.031 * Math.abs(j));
		const wide = b * (j === 0 ? 0.176 : 0.082);
		const y = h * (j === 0 ? 0.118 : 0.072 + 0.034 * random());
		if (Math.abs(j) === 1) {
			w.figures.push({
				name: j < 0 ? "charger" : "river",
				foot: [x, y - 0.012 * h, -b * 0.018],
				size: h * (j < 0 ? 0.223 : 0.184),
				turn: j * (j < 0 ? 0.669 : 0.901),
				colour: marble,
			});
		}
		shelf(w, x, edge, wide, 0.2 * b, y, 163 + j);
		receive(w, [x, y, edge - 0.1 * b], wide * 0.5, b * 0.1, "square");
		curtain(w, pool, [x, y, edge], wide, 0.084 * wide * flow, b * 0.097);
	}
	// Irregular flanks break the straight silhouette between adjoining falls.
	for (const sign of [-1, 1])
		for (const [x, gap, front] of [
			[0.103, 0.028, 0.119],
			[0.2385, 0.072, 0.109],
			[0.396, 0.067, 0.072],
		] as const) {
			for (let i = 0; i < 6; i++) {
				const size = gap * b * (0.51 + 0.37 * random());
				const mesh = rock(
					{
						...rockForms.granite,
						metres: size,
						high: [0.59, 1.18],
						worn: 0.13,
					},
					w.seed + 170 + i,
				);
				let extent = 0;
				for (let k = 0; k < mesh.position.length; k += 3)
					extent = Math.max(extent, Math.abs(mesh.position[k]!));
				append(
					w.body,
					[sign * b * x, 0.012 * b, b * (front - 0.037 * i)],
					mesh,
					{ stuff: "rubble", tint: toned(ivory.tint, 0.74 + 0.22 * random()) },
					Math.min(1, (0.48 * gap * b) / extent),
				);
			}
		}
	for (let i = 0; i < 69; i++) {
		const x = (random() - 0.5) * 0.89 * b,
			z = (-0.214 + 0.319 * random()) * b;
		const size = (0.048 + 0.096 * random()) * b;
		if (
			z > -0.084 * b &&
			Math.abs(x - Math.round(x / (0.159 * b)) * 0.159 * b) <
				0.042 * b + size * 0.34
		)
			continue;
		const mesh = rock(
			{ ...rockForms.granite, metres: size, high: [0.47, 0.96], worn: 0.22 },
			w.seed + i,
		);
		// Check the entire rock footprint, including irregular protrusions, against the falls.
		let x0 = Infinity,
			x1 = -Infinity,
			front = -Infinity;
		for (let j = 0; j < mesh.position.length; j += 3) {
			x0 = Math.min(x0, x + mesh.position[j]!);
			x1 = Math.max(x1, x + mesh.position[j]!);
			front = Math.max(front, z + mesh.position[j + 2]!);
		}
		if (
			w.pools
				.slice(1)
				.some(
					(p) =>
						front >= p.at[2] + p.rz - 0.012 * b &&
						x1 > p.at[0] - p.rx &&
						x0 < p.at[0] + p.rx,
				)
		)
			continue;
		append(w.body, [x, 0.009 * b, z], mesh, {
			stuff: "rubble",
			tint: ivory.tint,
			seed: i,
		});
	}
}
