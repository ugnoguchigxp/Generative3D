/** Woven borders, a two-colour gown for Hel and the light on rows of iron links. */
import type { Detail, TopCut } from "../wear-kind";
import type { Inks } from "../wear-lines";
import { type Pen, shade } from "../wear-paint";

export const asgardFronts = {
	wovenDiamonds(pen, cut, ink) {
		const y = cut.hem + 0.088;
		const gold = "#d6ad63";
		pen.line(
			[
				[-0.5, y],
				[0.5, y],
			],
			ink.line,
			0.065,
		);
		for (const side of [-1, 1]) {
			const edge = y + side * 0.03;
			pen.line(
				[
					[-0.5, edge],
					[0.5, edge],
				],
				gold,
				0.005,
			);
			for (let i = -8; i < 8; i++) {
				const x = i / 16;
				pen.line(
					[
						[x, y],
						[x + 1 / 32, y + side * 0.023],
						[x + 1 / 16, y],
					],
					gold,
					0.006,
				);
				if (side > 0) pen.dot(x + 1 / 32, y, 0.006, ink.trim);
			}
		}
	},
	twoPanels(pen, cut, ink) {
		const y = cut.hem;
		pen.area(
			[
				[0, y],
				[0.5, y],
				[0.5, 1.3],
				[0, 1.3],
			],
			shade(ink.colour, 0.58),
		);
		pen.line(
			[
				[0, y],
				[0, 1.29],
			],
			ink.trim,
			0.008,
		);
	},
	ringMail(pen, cut, ink) {
		const gleam = shade(ink.colour, 0.42);
		const shadow = shade(ink.colour, -0.54);
		// Alternate half a link each row. Leave a plain band at the hem.
		for (let row = 0, y = 1.415; y > cut.hem + 0.065; row++, y -= 0.021) {
			for (let i = -14; i <= 14; i++) {
				const x = (i + (row % 2) / 2) / 28;
				pen.line(
					[
						[x - 0.014, y],
						[x, y - 0.014],
						[x + 0.014, y],
					],
					shadow,
					0.009,
				);
				pen.line(
					[
						[x - 0.012, y],
						[x, y - 0.01],
						[x + 0.012, y],
					],
					gleam,
					0.004,
				);
			}
		}
	},
} satisfies Partial<Record<Detail, (pen: Pen, cut: TopCut, ink: Inks) => void>>;
