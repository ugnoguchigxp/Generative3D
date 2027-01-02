/** Tailoring on the body's unwrapped surface. The centre back straddles both ends of the chart. */
import {sengokuFronts,sengokuSleeves} from "./sengoku-trim";
import type { Detail, TopCut } from "../wear-kind";
import type { Inks } from "../wear-lines";
import type { Pen, Spot } from "../wear-paint";

type Trim = Partial<Record<Detail, (p: Pen, cut: TopCut, ink: Inks) => void>>;
const white = "#f1e7d1";
function band(p: Pen, y: number, c: string, w: number) {
	p.line(
		[
			[-0.5, y],
			[0.5, y],
		],
		c,
		w,
	);
}
export const edoFronts: Trim = {
 ...sengokuFronts,
	okashiDo(p, cut, ink) {
		// Plain black lames. The two shoulder fastenings stop at the top of the breastplate.
		p.area(
			[
				[-0.5, cut.hem],
				[0.5, cut.hem],
				[0.5, 1.55],
				[-0.5, 1.55],
			],
			ink.colour,
		);
		for (let j = 0; j <= 6; j++) {
			const y = cut.hem + 0.01 + j * 0.059;
			band(p, y, "#16151b", 0.007);
			band(p, y + 0.005, ink.light, 0.003);
		}
		for (const s of [-1, 1]) {
			const x = s * 0.096;
			p.line(
				[
					[x, 1.48],
					[x, 1.36],
				],
				"#191920",
				0.018,
			);
			p.line(
				[
					[x, 1.48],
					[x, 1.36],
				],
				"#44434a",
				0.009,
			);
			p.dot(x, 1.351, 0.013, ink.line);
			p.dot(x, 1.351, 0.007, ink.trim);
			p.line(
				[
					[x - 0.016, 1.377],
					[x + 0.016, 1.383],
				],
				ink.trim,
				0.005,
			);
		}
		// One plate on the unused lower portion of the chart, repeated around the hips.
		band(p, 0.54, ink.colour, 0.065);
		band(p, 0.565, ink.light, 0.003);
		band(p, 0.514, "#16151b", 0.005);
		for (const x of [-0.067, 0, 0.067])
			p.line(
				[
					[x, 0.553],
					[x, 0.57],
				],
				"#535362",
				0.006,
			);
	},
	tasuki(p) {
		for (const s of [-1, 1]) {
			p.line(
				[
					[s * 0.118, 1.49],
					[s * 0.165, 1.37],
					[s * 0.236, 1.258],
					[s * 0.28, 1.254],
					[s * 0.5, 1.352],
				],
				white,
				0.028,
			);
			p.line(
				[
					[s * 0.5, 1.352],
					[s * 0.363, 1.484],
				],
				white,
				0.028,
			);
		}
	},
	campBorder(p, cut, ink) {
		const base = cut.hem + 0.045;
		band(p, base - 0.019, ink.trim, 0.018);
		band(p, base - 0.002, ink.trim, 0.005);
		const peaks = Array.from({ length: 33 }, (_, i): Spot => [
			i / 32 - 0.5,
			base + 0.018 + 0.06 * (i % 2),
		]);
		p.line(peaks, ink.trim, 0.013);
	},
	ironLames(p, _cut, ink) {
		for (let row = 0; row < 7; row++) {
			const y = 1.076 + row * 0.052;
			band(p, y, ink.line, 0.012);
			band(p, y + 0.007, ink.light, 0.004);
			for (let i = -8; i < 8; i++)
				p.dot((i + 0.5) / 16, y + 0.017, 0.0038, ink.trim);
		}
		band(p, 1.052, ink.trim, 0.032);
	},
	brigade(p, cut) {
		for (const s of [-1, 1]) {
			const arc = Array.from({ length: 33 }, (_, i): Spot => {
				const a = (i * Math.PI) / 32;
				return [s * (0.5 - 0.125 * Math.sin(a)), 1.29 + 0.125 * Math.cos(a)];
			});
			p.line(arc, white, 0.015);
			p.line(
				[
					[s * 0.5, 1.375],
					[s * 0.419, 1.29],
					[s * 0.5, 1.205],
				],
				white,
				0.023,
			);
		}
		for (let i = 0; i < 3; i++)
			band(p, cut.hem + 0.042 + i * 0.036, white, 0.015);
	},
};
export const edoSleeves: Trim = {
 ...sengokuSleeves,
	kote(p, _cut, ink) {
		// Dark splints on a cloth sleeve, leaving the elbow free.
		p.area(
			[
				[-0.18, -0.3],
				[0.18, -0.3],
				[0.18, -0.485],
				[-0.18, -0.485],
			],
			"#292930",
		);
		for (let i = -4; i <= 4; i++) {
			const x = i * 0.04;
			p.line(
				[
					[x, -0.312],
					[x, -0.471],
				],
				"#17161c",
				0.014,
			);
			p.line(
				[
					[x - 0.005, -0.314],
					[x - 0.005, -0.47],
				],
				"#50515a",
				0.004,
			);
		}
		for (const y of [-0.31, -0.473]) {
			band(p, y, "#1e1c21", 0.012);
			band(p, y, ink.trim, 0.004);
		}
	},
	roadCuffs(p) {
		for (const y of [-0.331, -0.349]) band(p, y, "#273745", 0.012);
	},
	brigade(p) {
		for (let i = 0; i < 3; i++) band(p, -0.36 - i * 0.033, white, 0.015);
	},
};
