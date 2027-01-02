/** What is drawn on the clothes of the north: wedges, woven bands, and the linen under a dress of wool. */
import { clamp } from "./wear-body";
import type { TopCut } from "./wear-kind";
import type { Inks } from "./wear-lines";
import { type Pen, shade, type Spot } from "./wear-paint";
import { necks, sideNeck } from "./wear-rings";

const bronze = "#b0945c";
/** The neckline from side to side, so far below its edge. Towards the shoulders the picture is drawn out wide, so it closes up there. */
export function neckline(cut: TopCut, deep: number, wide = 1): Spot[] {
	const { half, front, shape } = necks[cut.neck];
	return Array.from({ length: 25 }, (_, i) => {
		const t = ((i - 12) / 12) * wide;
		const far = Math.abs(t);
		const down = deep * (1 - 0.86 * clamp((far - 0.35) / 0.6));
		return [
			t * (half + down * 0.6),
			front + (sideNeck - front) * shape(far) - down,
		];
	});
}

/** The seams of the wedges at both sides: they meet at the hip, and part down to the hem. */
export function gores(pen: Pen, cut: TopCut, ink: Inks) {
	const from = Math.min(0.96, cut.hem + 0.62 * (1.06 - cut.hem));
	for (const side of [-0.243, 0.243])
		for (const way of [-1, 1])
			pen.line(
				[
					[side, from],
					[side + way * 0.03, (from + cut.hem) / 2],
					[side + way * 0.062, cut.hem],
				],
				ink.fold,
				0.0032,
			);
}

/** A slit down from the neck, bound with a band and held together by a pin. */
export function keyhole(pen: Pen, cut: TopCut, ink: Inks) {
	const [top, wide] = [necks[cut.neck].front, (cut.bands ?? 0) * 0.42];
	const low = top - 0.092;
	if (wide > 0.002) {
		pen.area(
			[...neckline(cut, -0.004), ...neckline(cut, wide).toReversed()],
			ink.trim,
		);
		pen.area(
			[
				[-wide, top],
				[wide, top],
				[wide, low - wide * 0.7],
				[-wide, low - wide * 0.7],
			],
			ink.trim,
		);
		pen.line(neckline(cut, wide, 0.72), ink.line, 0.0026);
		pen.line(
			[
				[-wide, top - wide],
				[-wide, low - wide * 0.7],
				[wide, low - wide * 0.7],
				[wide, top - wide],
			],
			ink.line,
			0.0026,
		);
	} else pen.line(neckline(cut, 0.012, 0.72), ink.line, 0.0026);
	pen.line(
		[
			[0, top + 0.004],
			[0, low],
		],
		ink.line,
		0.0052,
	);
	pen.dot(0, top - 0.019, 0.0098, ink.line);
	pen.dot(0, top - 0.019, 0.0074, bronze);
	pen.dot(0, top - 0.019, 0.0032, ink.line);
}

/** Drawn in by a belt, it bags over it and falls in folds from it. */
export function drawnIn(pen: Pen, cut: TopCut, ink: Inks) {
	if (cut.waist === undefined) return;
	for (let k = 0; k < 24; k++) {
		const c = -0.48 + k * 0.0415 + 0.014 * (pen.roll(k, 71) - 0.5);
		const [up, down] = [pen.roll(k, 72), pen.roll(k, 73)];
		if (up > 0.35)
			pen.crease(
				[c, cut.waist + 0.012],
				[c * 1.02, cut.waist + 0.03 + 0.05 * up],
				0.0085,
				ink.fold,
				0.06,
			);
		pen.crease(
			[c, cut.waist - 0.012],
			[c * 1.05, cut.waist - 0.05 - 0.14 * down * down],
			0.01,
			ink.fold,
			0.04,
		);
	}
}

/** How high the wool reaches: before, at the sides and behind. */
export const wool = { front: 1.296, side: 1.262, back: 1.272 };
/** Linen shows over the edge of the wool, and under its hem. */
export function overLinen(pen: Pen, cut: TopCut, ink: Inks) {
	const top = pen.chart.top;
	const edge: Spot[] = [
		[-0.5, wool.back],
		[-0.35, wool.back],
		[-0.24, wool.side],
		[-0.13, wool.front],
		[0.13, wool.front],
		[0.24, wool.side],
		[0.35, wool.back],
		[0.5, wool.back],
	];
	pen.area([...edge, [0.5, top], [-0.5, top]], ink.trim);
	const under = shade(ink.trim, -0.18);
	const seam = shade(ink.trim, -0.5);
	// It is gathered at the neck.
	for (let k = 0; k < 13; k++) {
		const c = -0.084 + k * 0.014;
		pen.crease(
			[c * 0.9, necks[cut.neck].front - 0.016 + Math.abs(c) * 0.42],
			[c * 1.35, 1.315],
			0.0075,
			under,
			0.03,
		);
	}
	pen.line(neckline(cut, 0.011, 0.72), seam, 0.003);
	pen.line(
		[
			[0, necks[cut.neck].front],
			[0, necks[cut.neck].front - 0.05],
		],
		seam,
		0.0036,
	);
	// A narrow band is sewn on along the upper edge.
	if (cut.bands) {
		const wide = 0.006 + 0.4 * cut.bands;
		pen.line(
			edge.map(([c, v]): Spot => [c, v - wide / 2]),
			shade(ink.colour, 0.3),
			wide,
		);
		pen.line(
			edge.map(([c, v]): Spot => [c, v - wide]),
			ink.line,
			0.0024,
		);
	}
	pen.line(edge, ink.line, 0.0042);
	const low = cut.hem + 0.045;
	pen.area(
		[
			[-0.5, cut.hem - 0.012],
			[0.5, cut.hem - 0.012],
			[0.5, low],
			[-0.5, low],
		],
		ink.trim,
	);
	pen.line(
		[
			[-0.5, low - 0.004],
			[0.5, low - 0.004],
		],
		under,
		0.01,
	);
	pen.line(
		[
			[-0.5, low],
			[0.5, low],
		],
		ink.line,
		0.0048,
	);
}
