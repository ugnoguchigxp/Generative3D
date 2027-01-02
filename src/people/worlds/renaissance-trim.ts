/** Linen showing at the neck and between tied sleeves, and the cords fastening a bodice. */
import type { TopCut } from "../wear-kind";
import type { Inks } from "../wear-lines";
import { neckline } from "../wear-north-lines";
import type { Pen, Spot } from "../wear-paint";
import { necks } from "../wear-rings";
import { round, sleeveEnd } from "../wear-sleeve";

const linen = "#efe7d6";
const shadow = "#b8a994";

export function camicia(pen: Pen, cut: TopCut, ink: Inks) {
	const depth = cut.neck === "square" ? 0.027 : 0.014;
	const rim = neckline(cut, depth);
	pen.area([...neckline(cut, -0.008), ...rim.toReversed()], linen);
	for (let i = 3; i < rim.length - 3; i += 2) {
		const [x, y] = rim[i]!;
		pen.line(
			[
				[x, y],
				[x * 0.9, y + depth * 0.7],
			],
			shadow,
			0.0016,
		);
	}
	pen.line(rim, ink.line, 0.003);
	pen.line(neckline(cut, depth + 0.009), ink.thread, 0.0022);
}

/** The fronts nearly meet at the waist. The shirt shows through in a narrow wedge. */
export function lacing(pen: Pen, cut: TopCut, ink: Inks) {
	const top = necks[cut.neck].front - 0.025;
	const points = (side: number, t: number): Spot => [
		side * (0.031 - t * 0.024),
		top + (cut.waist! - top) * t,
	];
	pen.area([points(-1, 0), points(1, 0), points(1, 1), points(-1, 1)], linen);
	const n = Math.round((top - cut.waist!) / 0.041);
	for (const side of [-1, 1]) {
		pen.line([points(side, 0), points(side, 1)], ink.line, 0.005);
		for (let i = 0; i < n; i++) {
			const a = points(side, i / n);
			const b = points(-side, (i + 1) / n);
			pen.line([a, b], ink.line, 0.003);
			pen.dot(...a, 0.004, ink.trim);
		}
	}
}

/** Slits in the full upper sleeve and tied openings over the joint. */
export function tiedSleeves(pen: Pen, cut: TopCut, ink: Inks) {
	for (let i = 0; i < 8; i++) {
		const x = ((i - 3.5) * round) / 8;
		for (const [y, length, width] of [
			[-0.052, 0.124, 0.012],
			[-0.234, 0.048, 0.016],
		] as const) {
			const slit: Spot[] = [
				[x, y],
				[x + width, y - length * 0.4],
				[x, y - length],
				[x - width, y - length * 0.55],
				[x, y],
			];
			pen.area(slit, linen);
			pen.line(slit, ink.line, 0.0025);
			pen.line(
				[
					[x, y - 0.012],
					[x - width * 0.4, y - length * 0.7],
				],
				shadow,
				0.002,
			);
		}
	}
	for (const y of [-0.225, -0.288, -sleeveEnd(cut.sleeve) + 0.016]) {
		const line: Spot[] = [
			[-round / 2, y],
			[round / 2, y],
		];
		pen.line(line, ink.line, 0.009);
		pen.line(line, ink.trim, 0.004);
	}
}
