import { board, frame, quad, toned } from "../house/pieces";
import { randomOf } from "../random";
import { add, type V } from "../vector";
import {
	bronze,
	brass,
	ivory,
	wheel,
	mould,
	basin,
	stem,
	socket,
	type Work,
} from "./stone";
import { polar, spill, tau, jet, cling, receive } from "./water";
import type { Sizes } from "./types";

/** The underside of a scalloped bowl. Each rib swells out of the bowl and closes under the rim. */
function petals(w: Work, r: number, y: number, h: number, n: number) {
	const f = frame([0, y, 0]);
	for (let k = 0; k < n; k++) {
		const p = (u: number, v: number): V => {
			const a = ((k + u * 0.476 * Math.sin(Math.PI * v) ** 0.52) * tau) / n;
			return polar(
				r * (0.181 + v * 0.748),
				h *
					(-0.98 +
						0.7 * v ** 1.55 -
						0.101 * (1 - u * u) * Math.sin(v * Math.PI)),
				a,
			);
		};
		for (let i = 0; i < 8; i++)
			for (let j = 0; j < 4; j++) {
				const a = (i + 0.006) / 8,
					b = (i + 0.994) / 8,
					u = j / 2 - 1;
				quad(w.body, f, [p(u, a), p(u + 0.5, a), p(u + 0.5, b), p(u, b)], {
					stuff: "concrete",
					tint: toned(w.rim.tint, 0.81 + j * 0.04),
				});
			}
	}
}
export function bowls(w: Work, s: Sizes) {
	const { style, width, tiers, height, count, flow } = s;
	const chicago = style === "buckingham",
		angel = style === "bethesda";
	const r = width / 2,
		water = chicago ? 0.047 * r : 0.121 * r;
	let pool = basin(
		w,
		[0, water, 0],
		r * 0.905,
		r * 0.905,
		s.outline,
		r * 0.095,
		r * 0.139,
	);
	const bottom = pool;
	const end = height * (angel ? 0.548 : chicago ? 0.897 : 0.828);
	let prev = 0;
	const bronzeFoot = angel ? bronze : w.stone;
	for (let i = 0; i < tiers; i++) {
		const up = water + ((end - water) * (i + 1)) / tiers;
		const span =
			r *
			(chicago
				? [0.511, 0.331, 0.166][i]!
				: angel
					? [0.382, 0.222][i]!
					: (0.434 * (tiers + 0.77 - i)) / (tiers + 0.77));
		const deep = Math.min(span * 0.293, (up - pool.at[1]) * 0.422);
		const lip = span * 0.033;
		const stemWidth = Math.min(span * 0.237, (i ? 0.089 : 0.135) * r);
		stem(w, [0, prev, 0], stemWidth, up - prev - 0.94 * deep, angel && i > 0);
		wheel(
			w,
			[0, up, 0],
			[
				[0.11 * span, -deep],
				[0.23 * span, -deep],
				[0.52 * span, -deep * 0.76],
				[0.73 * span, -deep * 0.56],
				[0.918 * span, -deep * 0.3],
				[span * 0.946, -deep * 0.24],
				[span * 0.984, -deep * 0.196],
				[span * 0.984, -deep * 0.13],
				[span, -deep * 0.107],
				[span, -0.004],
				[span - lip, -0.004],
				[span - 2 * lip, -0.09 * deep],
				[span * 0.59, -0.39 * deep],
				[0, -0.39 * deep],
			],
			w.rim,
			96,
		);
		petals(w, span, up, deep, 32);
		wheel(
			w,
			[0, up, 0],
			[
				[0.945 * span, -deep * 0.245],
				[0.991 * span, -deep * 0.216],
				[0.991 * span, -deep * 0.161],
				[0.976 * span, -deep * 0.13],
			],
			angel ? bronzeFoot : w.stone,
			88,
		);
		const next = receive(
			w,
			[0, up, 0],
			span * 0.999,
			span * 0.999,
			"round",
			span * 0.19,
		);
		const n = count * (i === 0 ? 2 : 1);
		const space = pool.rx * (i ? 1 : 0.836) - span;
		const sectors = s.overflow === "veil" ? Math.max(n, 96) : n;
		const slices = s.overflow === "veil" ? 1 : 5;
		const q = 0.011 * flow * r;
		// Leave a clear sector around projecting nozzles and redistribute their share.
		const mouths = chicago ? count : angel && i === 0 ? 4 : 0;
		const openings = Array.from({ length: sectors }, (_, j) => j).filter(
			(j) => {
				if (!mouths) return true;
				const turn = ((j + 0.5) * mouths) / sectors;
				const arc = (Math.abs(turn - Math.round(turn)) / mouths) * tau;
				const half = ((s.overflow === "veil" ? 1 : 0.416) * Math.PI) / sectors;
				return arc > half + (chicago ? (0.0095 * r) / span : 0.042);
			},
		);
		// Bronze inserts mark each ribbon even when the pump is stopped.
		if (s.overflow === "ribbons")
			for (const j of openings) {
				const a = ((j + 0.5) * tau) / sectors;
				const r = lip * 0.41;
				wheel(
					w,
					polar(span - 0.565 * lip, up - 0.005, a),
					[
						[r, 0],
						[r, 0.003],
						[0, 0.003],
					],
					bronze,
					12,
				);
			}
		if (flow > 0)
			for (const j of openings) {
				const a = ((j + 0.5) * tau) / sectors;
				const frac =
					s.overflow === "veil" ? 1 : 0.28 + 0.136 * Math.sin(j * 7.99 + i);
				for (let k = 0; k < slices; k++) {
					const theta =
						a + ((((k + 0.5) / slices - 0.5) * tau) / sectors) * frac;
					const width = (((tau * span) / sectors) * frac) / slices;
					spill(
						w,
						pool,
						polar(span, up, theta),
						theta,
						width,
						q / openings.length / slices,
						(j + 0.5 * i) / sectors,
						0.69 * space,
					);
				}
			}
		if (i === 0 && angel)
			for (let k = 0; k < 4; k++) {
				const a = (k * tau) / 4;
				const outlet = polar(span * 1.031, up - 0.2 * deep, a);
				wheel(
					w,
					outlet,
					[
						[lip, -lip],
						[lip * 1.26, -lip * 0.55],
						[lip, 0],
						[0, 0],
					],
					brass,
					16,
				);
				if (flow)
					jet(
						w,
						pool,
						outlet,
						polar(0.679 * r, water, a),
						r * 0.058,
						0.011 * r * Math.sqrt(flow),
						k / 4,
					);
			}
		if (chicago)
			for (let k = 0; k < count; k++) {
				const a = (k * tau) / count;
				const source = polar(span * 1.036, up - 0.18 * deep, a);
				const base = frame(polar(span * 0.946, up - 0.18 * deep, a), a);
				board(
					w.body,
					base,
					[-0.006 * r, -0.012 * r, 0],
					[0.006 * r, -0.004 * r, span * 0.09],
					brass,
				);
				socket(w, source, 0.006 * r);
				if (flow)
					jet(
						w,
						pool,
						source,
						polar(span + space * 0.72, pool.at[1], a),
						0.051 * r,
						0.006 * r * Math.sqrt(flow),
						k / count,
					);
			}
		prev = up;
		pool = next;
	}
	if (s.ornament === "angel") {
		const plinth = angel ? height * 0.618 : end + 0.033 * height;
		stem(w, [0, end, 0], r * (angel ? 0.071 : 0.043), plinth - end, true);
		w.figures.push({
			name: "angel",
			foot: [0, plinth, 0],
			turn: 0,
			size: height - plinth,
			colour: bronze.tint,
		});
	} else if (chicago) {
		stem(w, [0, end, 0], r * 0.048, height - end);
		for (let k = 0; k < 4; k++) {
			const a = ((k + 0.5) * tau) / 4;
			const size = r * 0.157;
			const foot = polar(r * 0.756, water - 0.1 * size, a);
			w.figures.push({
				name: "horse",
				foot,
				size,
				turn: a + Math.PI,
				colour: bronze.tint,
			});
			const source = add(foot, polar(-0.423 * size, 0.733 * size, a));
			if (flow)
				jet(
					w,
					bottom,
					source,
					polar(0.58 * r, water, a),
					0.042 * r,
					r * 0.007 * Math.sqrt(flow),
					k / 4,
				);
		}
		if (flow)
			jet(
				w,
				pool,
				[0, height, 0],
				[0.12 * r, end, 0],
				height * 3.35,
				r * 0.02 * Math.sqrt(flow),
				0,
				true,
			);
	} else {
		const h = height - end;
		if (s.ornament === "leaves") {
			for (let i = 0; i < 9; i++)
				for (let k = 0; k < 12; k++) {
					const petal = (j: number, a: number) => {
						const t = j / 12;
						return polar(
							h * (0.112 + 0.18 * Math.sin(t * 2.58)),
							h * t * 0.71,
							(tau * (i + 0.26 * a * Math.sin(0.03 + t * 3.06))) / 9,
						);
					};
					for (const sign of [-1, 1])
						quad(
							w.body,
							frame([0, end, 0]),
							[
								petal(k, 0),
								petal(k, sign),
								petal(k + 1, sign),
								petal(k + 1, 0),
							],
							bronze,
						);
				}
		}
		mould(
			w,
			[0, end, 0],
			[
				[0, 0],
				[0.16 * h, 0],
				[0.126 * h, h * 0.35],
				[0.235 * h, h * 0.52],
				[0.245 * h, h * 0.62],
				[0.11 * h, h * 0.85],
				[0, h],
			],
			bronzeFoot,
			32,
		);
	}
}
export function spring(w: Work, s: Sizes) {
	const r = s.width / 2,
		y = 0.215 * r,
		h = s.height - y;
	const inner = 0.34 * r;
	const pool = basin(
		w,
		[0, y, 0],
		r * 0.89,
		r * 0.89,
		s.outline,
		0.11 * r,
		inner * 0.52,
	);
	const random = randomOf(w.seed, 91);
	const rows = Array.from({ length: 29 }, (_, i): [number, number] => {
		const t = i / 28;
		const profile =
			s.ornament === "urn"
				? 0.69 +
					0.18 * Math.cos(t * 3.6 * Math.PI + 0.21) +
					0.148 * Math.sin(2 * t * Math.PI - 0.93) +
					0.07 * Math.exp(-t * 34)
				: s.ornament === "rock"
					? 0.715 + 0.102 * random() + 0.168 * Math.sin(4 * t)
					: Math.sqrt(1 - (0.94 - 1.75 * t) ** 2);
		return [inner * profile, s.height - t * h];
	});
	wheel(
		w,
		[0, 0, 0],
		[[inner * 0.52, 0], ...rows.toReversed(), [0, s.height]],
		s.ornament === "rock" ? w.stone : s.material === "slate" ? ivory : bronze,
		80,
	);
	const n = s.count * 2;
	socket(w, [0, s.height + 0.004, 0], 0.039 * r);
	const wet: [number, number][] = [
		[0.049 * r, s.height + 0.005],
		[rows[0]![0] + 0.014 * r, s.height + 0.004],
		...rows.slice(1).map(([x, z]): [number, number] => [x + 0.014 * r, z]),
	];
	if (s.flow)
		for (let i = 0; i < n; i++)
			cling(
				w,
				pool,
				wet,
				(i * tau) / n,
				(inner * tau) / n,
				(s.flow * 0.006) / n,
			);
}
