/** Carved setting of the Trevi group. Width and height follow the facade. */
import { quad, toned, type Of } from "../house/pieces";
import type { V } from "../vector";
import { origin, wheel, ivory, block, type Work } from "./stone";

const { sin, cos, PI } = Math;
export function chariot(w: Work, b: number, h: number) {
	const y = 0.228 * h;
	const at: V = [0, 0, -0.133 * b];
	wheel(
		w,
		at,
		[
			[0.082 * b, 0.036 * h],
			[0.069 * b, 0.121 * h],
			[0.053 * b, 0.161 * h],
			[0.064 * b, y - 0.018 * h],
			[0.061 * b, y],
			[0, y],
		],
		w.stone,
		60,
	);
	// Scallop valves. Ribs radiate from the hinge just above the falls.
	function shell(a: number, t: number, inner: boolean): V {
		const edge = (1 - cos(18 * a)) * 0.5,
			flute = Math.sqrt(edge);
		const range = 0.004 + 0.102 * t;
		const ridge = t * (0.005 * flute + 0.002 * sin(36 * a));
		return [
			b * range * sin(a),
			h *
				(0.126 +
					0.096 * t ** 0.67 +
					0.021 * sin(a) ** 4 * t +
					0.01 * edge * t ** 8 +
					(inner ? 0.013 : 0)),
			b *
				(-0.134 +
					(0.057 + 0.055 * t * t + ridge) * cos(a) -
					(inner ? 0.011 : 0)),
		];
	}
	const segments = 144;
	for (let j = 0; j < segments; j++) {
		const a = (j / segments - 0.5) * PI,
			d = ((j + 1) / segments - 0.5) * PI;
		for (let k = 0; k < 9; k++) {
			const t = k / 9,
				f = (k + 1) / 9;
			const stone: Of = {
				stuff: "concrete",
				tint: toned(ivory.tint, 0.78 + 0.185 * t + 0.055 * sin(a * 18)),
			};
			quad(
				w.body,
				origin,
				[
					shell(a, t, false),
					shell(d, t, false),
					shell(d, f, false),
					shell(a, f, false),
				],
				stone,
			);
			quad(
				w.body,
				origin,
				[
					shell(d, t, true),
					shell(a, t, true),
					shell(a, f, true),
					shell(d, f, true),
				],
				w.stone,
			);
		}
		quad(
			w.body,
			origin,
			[
				shell(a, 1, false),
				shell(d, 1, false),
				shell(d, 1, true),
				shell(a, 1, true),
			],
			ivory,
		);
	}
}
export function niche(
	w: Work,
	x: number,
	y: number,
	z: number,
	r: number,
	depth: number,
	base: number,
) {
	const back = z - depth;
	const inset: Of = { stuff: "concrete", tint: toned(w.stone.tint, 0.56) };
	block(w, x, back, 0.115 * base, y, 2 * r, 0.014 * r, inset);
	// Dark semicircular tympanum behind a barrel vault of stepped coffers.
	const bays = 19;
	for (let i = 0; i < bays; i++) {
		const rad = (u: number) => (PI * (i + u)) / bays;
		function point(u: number, t: number, s: number): V {
			const a = rad(u);
			return [x + cos(a) * s * r, y + sin(a) * s * r, z - depth * t];
		}
		quad(
			w.body,
			origin,
			[
				point(0, 0.992, 0.001),
				point(0, 0.992, 1),
				point(1, 0.992, 1),
				point(1, 0.992, 0.001),
			],
			inset,
		);
		for (let j = 0; j < 4; j++) {
			const panel = (m: number, lift: number) => [
				point(m, (j + m) / 4, lift),
				point(1 - m, (j + m) / 4, lift),
				point(1 - m, (j + 1 - m) / 4, lift),
				point(m, (j + 1 - m) / 4, lift),
			];
			let row = panel(0, 1);
			for (const [gap, lift, of] of [
				[0.054, 1, w.rim],
				[0.116, 1.017, w.stone],
				[0.15, 1.018, w.rim],
				[0.225, 1.038, w.stone],
			] as const) {
				const next = panel(gap, lift);
				for (let k = 0; k < 4; k++) {
					const n = (k + 1) % 4;
					quad(w.body, origin, [row[k]!, row[n]!, next[n]!, next[k]!], of);
				}
				row = next;
			}
			quad(w.body, origin, [row[0]!, row[1]!, row[2]!, row[3]!], inset);
		}
	}
	for (const side of [-1, 1]) {
		const x1 = x + side * r;
		block(w, x1, (back + z) / 2, base, y, 0.057 * r, depth, w.stone);
		block(
			w,
			x1,
			(back + z) / 2,
			y - 0.052 * r,
			y,
			0.138 * r,
			depth * 1.045,
			ivory,
		);
	}
}
// Two ranks of leaves curl down under the abacus.
export function capital(w: Work, x: number, y: number, z: number, r: number) {
	for (let row = 0; row < 2; row++)
		for (let j = 0; j < 12; j++) {
			const a = (PI * (j + 0.5 * row)) / 6;
			function leaf(u: number, t: number): V {
				const d = a + u * 0.225 * (0.46 + 0.54 * sin(t * PI));
				const reach =
					1 +
					0.21 * row +
					0.34 * t * t +
					0.056 * cos(u * PI) +
					0.038 * cos(3 * u * PI);
				return [
					x + r * sin(d) * reach,
					y + r * (0.41 * row + 0.72 * t - 0.149 * t ** 6 - 0.09 * u * u),
					z + r * cos(d) * reach,
				];
			}
			for (let i = 0; i < 5; i++)
				for (let j = 0; j < 6; j++) {
					const u = j / 3 - 1,
						t = i / 5;
					quad(
						w.body,
						origin,
						[
							leaf(u, t),
							leaf(u + 1 / 3, t),
							leaf(u + 1 / 3, t + 0.2),
							leaf(u, t + 0.2),
						],
						ivory,
					);
				}
		}
}
