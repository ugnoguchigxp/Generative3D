/** Greek helmets. Measurements follow the wearer's skull, with the nose and eyes as landmarks. */
import { add, dirOf, type P, type Skull } from "../hair-head";
import type { Solids } from "../hair-mesh";
import type { Shape } from "../hat-shapes";

const red = 0.031,
	dark = 0.152,
	shadow = 0.212,
	bronze = 0.38;
const line = (n: number, f: (t: number) => P) =>
	Array.from({ length: n + 1 }, (_, i) => f(i / n));

/** A sheet from left to right, then low to high. Reverse the winding for its reflection. */
function sheet(all: Solids, rows: P[][], colour: number, reverse = false) {
	const points = rows.flat();
	const indices: number[] = [];
	const n = rows[0]!.length;
	for (let j = 1; j < rows.length; j++)
		for (let k = 1; k < n; k++) {
			const i = (j - 1) * n + k - 1;
			indices.push(i, i + 1, i + n, i + 1, i + n + 1, i + n);
		}
	all.plain(
		points,
		reverse ? indices.reverse() : indices,
		points.flatMap(() => [colour, 0.23]),
		points.map(() => 0.6),
	);
}
function edge(all: Solids, points: P[], width: number, strip = 1) {
	all.band(
		points,
		points.map(() => ({ wide: width, thick: width * 0.88, line: 0.44 })),
		strip,
		true,
	);
}
function stud(all: Solids, skull: Skull, p: P, width: number) {
	all.lock(
		[-1, 0, 1].map((t) => add(p, [0, t * width * 0.55, 0], skull.big)),
		{ wide: width, thick: width, strip: 1, root: 0.58 },
	);
}

/** A metal saddle follows the bowl. Horsehair fans out from it, then falls behind the nape. */
function plume(all: Solids, skull: Skull, top: P, high: number) {
	const point = (t: number, h: number, side: number): P => {
		const a = -0.77 + 1.94 * t;
		const spread = -0.84 + 2.45 * t;
		const fall = Math.max(0, (t - 0.73) / 0.27);
		const y = 0.012 + 0.116 * (Math.cos(a) - 1);
		const z = -0.117 * Math.sin(a);
		const length = high * (1 - 0.25 * t + 0.18 * Math.sin(t * Math.PI));
		return add(
			top,
			[
				side *
					(0.01 + 0.006 * h - 0.008 * fall * fall) *
					(0.77 + 0.23 * Math.sin(Math.PI * t)),
				y + h * (length * Math.cos(spread) - 0.107 * fall * fall),
				z - h * length * Math.sin(spread),
			],
			skull.big,
		);
	};
	for (const s of [-1, 1]) {
		const base = (t: number, h: number) =>
			add(point(t, 0, s), [0, h, Math.max(0, -h) * t * t * 0.68], skull.big);
		sheet(
			all,
			[-0.036, 0, 0.006].map((h) => line(32, (t) => base(t, h))),
			bronze,
			s < 0,
		);
		for (const h of [-0.007, 0.006])
			edge(
				all,
				line(32, (t) => base(t, h)),
				0.006,
				h < 0 ? 2 : 1,
			);
	}
	for (const t of [0, 1]) {
		const end = line(4, (u) => point(t, 0, u * 2 - 1));
		sheet(
			all,
			[end.map((p) => add(p, [0, -0.036, 0.036 * t * 0.68], skull.big)), end],
			bronze,
			t === 1,
		);
		edge(all, end, 0.006);
	}
	// The tips are uneven, but the two sides of each bundle meet at the same edge.
	const count = 52;
	const tuft = (i: number, h: number, s: number) => {
		const t = i / (2 * count);
		const tip = 1 - 0.045 * Math.abs(Math.sin(i * 7.13)) - (i % 2 ? 0 : 0.028);
		return point(t, h * tip, s * (i % 2 ? 1.06 : 0.83));
	};
	for (let j = 0; j < count; j++) {
		const row = (h: number, s: number) =>
			[0, 1, 2].map((k) => tuft(2 * j + k, h, s));
		const dye = j % 6 === 0 ? shadow : red;
		for (const s of [-1, 1])
			sheet(all, [row(0, s), row(0.72, s), row(1, s)], dye, s < 0);
		sheet(all, [row(1, 1), row(1, -1)], dye);
	}
	for (const i of [0, 2 * count])
		sheet(
			all,
			[0, 0.72, 1].map((h) => [-1, 1].map((s) => tuft(i, h, s))),
			red,
			i > 0,
		);
}

/** Rolled neck guard, cut away just behind each ear. */
function neck(all: Solids, h: Skull, bandAt: (round: number) => number) {
	const row = (t: number) =>
		line(32, (u) => {
			const a = (u - 0.5) * (160 - 28 * t);
			const round = a < 0 ? -180 - a : 180 - a;
			const p = h.at(dirOf(bandAt(round) - 4, round), 0.011);
			return add(
				p,
				[
					0.013 * t * t * Math.sin((round * Math.PI) / 180),
					-t * (0.058 + 0.008 * Math.cos((a * Math.PI) / 45)),
					-0.02 * t * t,
				],
				h.big,
			);
		});
	sheet(all, [0, 0.45, 0.82, 1].map(row), bronze);
	edge(all, row(0.88), 0.004, 2);
	edge(all, row(1), 0.006);
}

/** Raised brow band on the Attic helmet, arched eye openings on the Chalcidian one. */
function brow(all: Solids, h: Skull, attic: boolean) {
	const point = (angle: number, t: number, lift = 0) => {
		const a = Math.abs(angle) / 75;
		const peak = 1 - a * a;
		const bottom = attic
			? 74 + 12 * a - 4 * Math.sin(a * Math.PI)
			: 92 - 10 * Math.sin(Math.min(1, a * 1.7) * Math.PI);
		const height = attic ? 12 + 9 * peak + 7 * Math.exp(-a * 10) : 7 + 6 * peak;
		return h.at(
			dirOf(bottom - t * height, angle),
			0.013 + lift + (attic ? 0.023 * t * peak : 0.003 * Math.sin(t * Math.PI)),
		);
	};
	const row = (t: number) => line(48, (u) => point(150 * u - 75, t));
	sheet(all, [0, 0.2, 0.55, 0.88, 1].map(row), bronze);
	edge(all, row(0), 0.007);
	edge(all, row(0.14), 0.003, 2);
	edge(all, row(0.96), 0.006);
	if (attic) {
		sheet(
			all,
			[row(1), line(48, (u) => point(150 * u - 75, 0.92, -0.031))],
			dark,
		);
		for (const s of [-1, 1]) {
			for (const angle of [3, 20, 37]) {
				const leaf = (up: number) =>
					line(8, (t) =>
						point(
							s * (angle + 17 * t),
							0.23 + 0.55 * t,
							up + 0.003 * Math.sin(t * Math.PI),
						),
					);
				all.lock(leaf(0.002), {
					wide: 0.019,
					thick: 0.006,
					strip: 2,
					root: 0.22,
				});
				all.lock(leaf(0.005), {
					wide: 0.012,
					thick: 0.005,
					strip: 1,
					root: 0.16,
				});
			}
		}
	} else {
		// A folded spine bridges the nose. Measure its projection from this face.
		const tip = h.nose + 0.009 * h.big;
		const start = h.brow + 0.018 * h.big;
		const guard = [0, 0.32, 0.66, 0.92, 1].map((t, i) => {
			const y = start + (tip - start) * t;
			const z = h.front(0, y, 0.012 - 0.007 * t)[2];
			return [-1, 0, 1].map(
				(s) =>
					[
						s * [0.014, 0.009, 0.008, 0.009, 0.001][i]! * h.big,
						y,
						z + (s ? 0 : 0.006 * h.big),
					] as P,
			);
		});
		sheet(all, guard, bronze, true);
		edge(
			all,
			guard.map((r) => r[1]!),
			0.004,
		);
	}
}

/** Hinged cheek pieces. Each section gives the height and the angles of both edges. */
function cheeks(all: Solids, h: Skull, attic: boolean) {
	const sections = attic
		? [
				[0, 52, 76],
				[12, 49, 82],
				[29, 50, 89],
				[47, 56, 96],
				[62, 71, 96],
				[68, 81, 90],
			]
		: [
				[9, 39, 73],
				[-7, 35, 73],
				[-20, 38, 70],
				[-36, 30, 71],
				[-51, 22, 76],
				[-73, 17, 72],
				[-90, 18, 51],
				[-99, 23, 32],
			];
	for (const s of [-1, 1]) {
		const rows = sections.map(([mm, lo, hi]) =>
			line(10, (u) => {
				const a = ((lo! + (hi! - lo!) * u) * Math.PI) / 180;
				const y = mm! * 0.001;
				const r =
					(attic ? 0.008 - 0.24 * y : Math.min(0, (y + 0.03) * 0.15)) +
					0.003 * Math.sin(u * Math.PI);
				const origin: P = [
					h.c[0],
					attic ? h.brow + 0.011 * h.big : h.eye + 0.012 * h.big,
					h.c[2],
				];
				return add(
					origin,
					[s * (0.092 + r) * Math.sin(a), y, (0.119 + r) * Math.cos(a)],
					h.big,
				);
			}),
		);
		sheet(all, rows, bronze, attic ? s < 0 : s > 0);
		const rim = [
			...rows.map((r) => r[0]!),
			...rows.at(-1)!.slice(1, -1),
			...rows.map((r) => r.at(-1)!).reverse(),
		];
		edge(all, rim, 0.008, 2);
		edge(
			all,
			rim.map((p) => add(p, [s * 0.002, 0, 0.002], h.big)),
			0.004,
		);
		edge(all, rows[0]!, 0.008, 2);
		stud(all, h, rows[0]![5]!, 0.017);
		if (attic) {
			const root = rows[1]![6]!;
			for (let k = -2; k <= 2; k++) {
				const a = k * 0.31;
				all.lock(
					line(6, (t) =>
						add(
							root,
							[
								s * (0.003 - t * 0.009),
								0.039 * t * Math.cos(a),
								0.038 * t * Math.sin(a) - 0.014 * t,
							],
							h.big,
						),
					),
					{ wide: 0.009, thick: 0.006, strip: 1, root: 0.25 },
				);
			}
		} else for (const row of rows.slice(2, -1)) stud(all, h, row[8]!, 0.006);
	}
}

function helmet(attic: boolean): Shape {
	const sits: Shape["sits"] = attic ? [71, 83, 107] : [80, 86, 109];
	return {
		label: attic
			? "頬当てを上げたアッティカ式の兜"
			: "鼻当てと頬当てのあるカルキス式の兜",
		weave: "bronze",
		sits,
		accents: [
			attic ? "#b32626" : "#701820",
			"#ffda79",
			"#60351f",
			attic ? "#801a22" : "#371b22",
		],
		even: true,
		crown: [
			[0.009, 1.055],
			[0.034, 1.057],
			[0.058, 0.98],
			[0.083, 0.83],
			[0.102, 0.61],
			[0.113, 0.34],
			[0.117, 0],
		],
		finish(all, h, top, bandAt) {
			neck(all, h, bandAt);
			brow(all, h, attic);
			cheeks(all, h, attic);
			plume(all, h, top, attic ? 0.1 : 0.084);
		},
	};
}
export const greekHelmets = {
	atticHelmet: helmet(true),
	chalcidianHelmet: helmet(false),
};
