/** Borders, cords and ornaments in the moving charts of the torso and sleeve. */
import type { Detail, TopCut } from "../wear-kind";
import type { Inks } from "../wear-lines";
import type { Pen, Spot } from "../wear-paint";
import { sleeveEnd } from "../wear-sleeve";

type Embroidery = Partial<
	Record<Detail, (pen: Pen, cut: TopCut, ink: Inks) => void>
>;
const brass = "#d5ac69";
const white = "#f2e5c9";
const silk = [white, "#af483b", "#ec9b69", "#f1d390", "#829b74", "#4d6959"];
function ring(x: number, y: number, r: number, n = 36, step = 1) {
	return Array.from({ length: n + 1 }, (_, i): Spot => {
		const a = (i * step * 2 * Math.PI) / n;
		return [x + r * Math.sin(a), y + r * Math.cos(a)];
	});
}
function cord(p: Pen, x: number, y: number, c: string) {
	for (const s of [-1, 1]) {
		p.line(
			[
				[x, y],
				[x + s * 0.033, y + 0.012],
				[x + s * 0.047, y + 0.004],
				[x + s * 0.031, y - 0.009],
				[x, y],
				[x + s * 0.016, y - 0.044],
				[x + s * 0.028, y - 0.067],
			],
			c,
			0.007,
		);
	}
	p.dot(x, y, 0.011, c);
}
function across(p: Pen, y: number, c: string, wide: number) {
	p.line(
		[
			[-0.5, y],
			[0.5, y],
		],
		c,
		wide,
	);
}
function star(p: Pen, x: number, y: number, r: number, c: string) {
	p.line(ring(x, y, r * 1.12), c, 0.003);
	p.line(ring(x, y, r, 5, 2), c, 0.005);
}
// A woven roundel. The paired wings follow the folds of the robe and sleeves.
function damask(p: Pen, x: number, y: number, ink: Inks) {
	p.line(ring(x, y, 0.046), ink.fold, 0.0024);
	p.line(ring(x, y, 0.041), ink.light, 0.003);
	for (const side of [-1, 1]) {
		const wing: Spot[] = [
			[x, y],
			[x + side * 0.018, y + 0.027],
			[x + side * 0.033, y + 0.015],
			[x + side * 0.026, y],
			[x + side * 0.029, y - 0.016],
			[x + side * 0.012, y - 0.026],
			[x, y],
		];
		p.area(wing, ink.light);
		p.line(wing, ink.fold, 0.0024);
		p.dot(x + side * 0.017, y + 0.009, 0.006, ink.fold);
	}
	p.dot(x, y, 0.006, brass);
}
function lining(p: Pen, edge: number, ink: Inks) {
	across(p, edge + 0.017, ink.trim, 0.033);
	across(p, edge + 0.036, white, 0.008);
	across(p, edge + 0.043, ink.line, 0.004);
}
export const japanFronts: Embroidery = {
	courtDamask(p, cut, ink) {
		// Leave room at the waist and join the half motifs across the back seam.
		for (const [row, y] of [1.34, 1.19, 0.965, 0.81, 0.655].entries())
			for (let col = -3 + (row % 2) / 2; col <= 3; col++)
				damask(p, col / 6, y, ink);
		// The under-robe shows below the horizontal panel of the noshi.
		lining(p, cut.hem, ink);
		across(p, cut.hem + 0.115, ink.fold, 0.007);
		across(p, cut.hem + 0.121, ink.light, 0.004);
		across(p, cut.waist!, ink.fold, 0.023);
		across(p, cut.waist!, ink.light, 0.013);
	},
	magatama(p) {
		const green = "#33685b";
		const path = Array.from({ length: 33 }, (_, i): Spot => {
			const t = i / 16 - 1;
			return [t * 0.136, 1.29 + 0.226 * Math.abs(t) ** 1.6];
		});
		p.line(path, "#774332", 0.009);
		path.forEach(([x, y], i) => {
			if (i % 2) p.dot(x, y, 0.009, white);
			else if (i > 0 && i < 32) {
				const [u, v] = path[i - 1]!;
				p.line(
					[
						[x, y],
						[(x + u) * 0.5, (y + v) * 0.5],
					],
					green,
					0.014,
				);
			}
		});
		p.dot(0, 1.269, 0.027, green);
		p.dot(0, 1.273, 0.006, white);
		p.area(
			[
				[-0.026, 1.269],
				[-0.022, 1.235],
				[0.002, 1.217],
				[0.026, 1.217],
				[0.009, 1.238],
				[0.016, 1.26],
			],
			green,
		);
	},
	courtBelt(p, cut, ink) {
		const y = cut.waist!;
		across(p, y, ink.line, 0.061);
		across(p, y, ink.trim, 0.047);
		across(p, y, ink.fold, 0.03);
		for (const s of [-1, 1]) {
			const ribbon: Spot[] = [
				[0, y],
				[0.043 * s, y - 0.061],
				[0.053 * s, y - 0.22],
			];
			p.line(ribbon, ink.trim, 0.026);
			p.line(ribbon, ink.fold, 0.012);
		}
		cord(p, 0, y, ink.trim);
		p.line(
			[
				[-0.062, 1.475],
				[0, 1.447],
				[0.069, 1.475],
			],
			ink.trim,
			0.012,
		);
		p.dot(-0.061, 1.461, 0.009, brass);
	},
	stoneBelt(p, cut, ink) {
		const y = cut.waist!;
		across(p, y, "#231f25", 0.068);
		for (let i = -6; i <= 6; i++) {
			const x = i * 0.075;
			p.line(
				[
					[x - 0.024, y],
					[x + 0.024, y],
				],
				ink.trim,
				0.038,
			);
			p.line(
				[
					[x - 0.02, y],
					[x + 0.02, y],
				],
				"#ded6b9",
				0.029,
			);
		}
	},
	seiman(p, _cut, ink) {
		// A small five-point crest and stars of the Dipper, designed for the stage.
		star(p, 0, 1.31, 0.041, ink.trim);
		const stars: Spot[] = [
			[-0.16, 1.185],
			[-0.113, 1.207],
			[-0.066, 1.197],
			[-0.022, 1.177],
			[0.019, 1.206],
			[0.104, 1.194],
			[0.095, 1.149],
			[-0.022, 1.177],
		];
		p.line(stars, ink.fold, 0.003);
		for (const [x, y] of stars) p.dot(x, y, 0.006, brass);
		for (const s of [-1, 1]) {
			p.line(
				[
					[0, 1.435],
					[s * 0.046, 1.447],
					[s * 0.09, 1.49],
				],
				ink.trim,
				0.012,
			);
			p.line(
				[
					[0, 1.419],
					[s * 0.046, 1.431],
					[s * 0.09, 1.474],
				],
				brass,
				0.004,
			);
		}
		for (let j = -4; j <= 4; j++) {
			const x = j * 0.104;
			p.line(
				[
					[x - 0.05, 0.608],
					[x, 0.66],
					[x + 0.05, 0.608],
				],
				ink.fold,
				0.004,
			);
			p.dot(x, 0.62, 0.007, brass);
		}
	},
	kasane(p, cut) {
		silk.forEach((c, i) => {
			across(p, cut.hem + 0.009 + i * 0.015, c, 0.016);
			if (cut.open)
				for (const s of [-1, 1]) {
					p.line(
						cut.open.map(([y, x]): Spot => [s * (x + 0.006 + i * 0.011), y]),
						c,
						0.012,
					);
				}
		});
	},
	courtSilk(p, cut, ink) {
		// The short jacket sits over the layered robes. The white train is tied at the back.
		for (const s of [-1, 1]) {
			p.area(
				[
					[0.236 * s, 1.081],
					[0.51 * s, 1.081],
					[0.51 * s, cut.hem],
					[0.188 * s, cut.hem],
				],
				"#e2d8bf",
			);
			for (let i = 0; i < 7; i++)
				p.line(
					[
						[(0.24 + i * 0.041) * s, 1.08],
						[(0.19 + i * 0.05) * s, cut.hem],
					],
					"#bcad97",
					0.006,
				);
		}
		across(p, 1.08, ink.trim, 0.037);
		for (let i = -7; i <= 7; i++) {
			const x = i / 15;
			for (let j = 0; j < 8; j++) {
				const a = x + (j % 2) * 0.033,
					y = 0.23 + 0.16 * j;
				if (
					(Math.abs(a) > 0.185 && y < 1.1) ||
					Math.abs(a) < (y < 0.9 ? 0.19 : 0.13)
				)
					continue;
				for (const [u, v] of ring(a, y, 0.016, 5).slice(0, 5))
					p.dot(u, v, 0.011, ink.light);
				p.dot(a, y, 0.006, ink.trim);
			}
		}
	},
	chestTies(p, _cut, ink) {
		const y = 1.315;
		p.line(
			[
				[-0.142, y + 0.032],
				[0, y],
				[0.142, y + 0.032],
			],
			ink.trim,
			0.008,
		);
		for (const side of [-1, 1]) {
			for (const [x, v] of [
				[0.139, y + 0.032],
				[0.192, 1.167],
			] as const) {
				for (const [u, w] of ring(side * x, v, 0.012, 6))
					p.dot(u, w, 0.007, ink.trim);
				p.dot(side * x, v, 0.007, ink.fold);
			}
		}
		cord(p, 0, y, ink.trim);
	},
	familyRoundels(p, _cut, ink) {
		for (const x of [-0.38, -0.118, 0.118, 0.38]) {
			p.line(ring(x, 1.246, 0.043), ink.trim, 0.007);
			for (const [u, v] of ring(x, 1.246, 0.018, 3))
				p.dot(u, v, 0.012, ink.trim);
		}
	},
	odoshi(p, cut, ink) {
		for (let j = 0; j < 16; j++) {
			const y = cut.hem + 0.034 + j * 0.051;
			if (y > 1.37) break;
			across(p, y, ink.line, 0.019);
			across(p, y + 0.009, ink.light, 0.004);
			for (let i = -20; i < 20; i++) {
				const x = i * 0.025;
				p.line(
					[
						[x + 0.005, y],
						[x + 0.011, y + 0.028],
						[x + 0.017, y],
					],
					ink.trim,
					0.004,
				);
				p.dot(x + 0.011, y + 0.034, 0.0035, brass);
			}
		}
		across(p, 1.064, ink.line, 0.044);
		across(p, 1.064, ink.trim, 0.017);
		cord(p, 0, 1.064, brass);
	},
};

export const japanSleeves: Embroidery = {
	courtDamask(p, cut, ink) {
		for (const x of [-0.09, 0.09])
			for (const y of [-0.116, -0.29]) damask(p, x, y, ink);
		lining(p, -sleeveEnd(cut.sleeve), ink);
	},
	kasane(p, cut, ink) {
		const end = sleeveEnd(cut.sleeve);
		silk.forEach((c, i) => across(p, -end + 0.009 + i * 0.016, c, 0.017));
		for (let i = -2; i <= 2; i++) {
			const x = i * 0.075;
			for (const [u, v] of ring(x, -end + 0.15, 0.018, 5))
				p.dot(u, v, 0.011, ink.light);
			p.dot(x, -end + 0.15, 0.007, ink.trim);
		}
	},
	sleeveCord(p, cut, ink) {
		const y = -sleeveEnd(cut.sleeve) + 0.031;
		for (const d of [-0.013, 0.013]) across(p, y + d, ink.trim, 0.007);
		for (let i = -8; i <= 8; i++) {
			const x = i * 0.025;
			p.line(
				[
					[x, y - 0.012],
					[x + 0.012, y + 0.012],
				],
				ink.trim,
				0.006,
			);
		}
	},
	seiman(p, _cut, ink) {
		for (const x of [-0.09, 0.09]) star(p, x, -0.15, 0.034, ink.trim);
		for (const y of [-0.39, -0.38]) across(p, y, brass, 0.004);
		for (let i = -6; i < 6; i++) {
			const x = i * 0.032;
			p.line(
				[
					[x, -0.37],
					[x + 0.016, -0.346],
					[x + 0.032, -0.37],
				],
				ink.trim,
				0.005,
			);
		}
	},
	odoshi(p, _cut, ink) {
		for (let i = 0; i < 4; i++) {
			const y = -0.062 - i * 0.047;
			across(p, y, ink.trim, 0.012);
			for (let j = -8; j < 8; j++)
				p.line(
					[
						[j * 0.025, y],
						[j * 0.025 + 0.011, y + 0.028],
					],
					ink.trim,
					0.007,
				);
		}
	},
};
