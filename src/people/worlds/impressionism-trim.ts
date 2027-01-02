import type { TopCut } from "../wear-kind";
import type { Inks } from "../wear-lines";
import { neckline } from "../wear-north-lines";
import { type Pen, shade } from "../wear-paint";

/** Dried strokes and spatters where a brush was wiped beside a patch pocket. */
export function paintDabs(pen: Pen, cut: TopCut) {
	const pocket = cut.hem < 0.6 ? 0.96 : cut.hem + 0.21;
	for (const [x, y, dx, dy, pigment] of [
		[-0.153, -0.046, 0.045, 0.017, "#ac6046"],
		[-0.118, -0.064, 0.047, 0.023, "#cfa04c"],
		[-0.145, -0.109, 0.056, 0.028, "#46647c"],
		[0.126, 0.055, 0.017, -0.048, "#567b66"],
		[0.081, -0.12, 0.034, 0.012, "#a65046"],
		[-0.074, 0.124, -0.012, 0.023, "#e5d7b3"],
	] as const) {
		const v = pocket + y;
		pen.area(
			[
				[x, v],
				[x + dx, v + dy],
				[x + dx * 0.75, v + dy + 0.006],
				[x + 0.002, v + 0.012],
			],
			pigment,
		);
		pen.line(
			[
				[x, v - 0.004],
				[x + dx * 0.62, v + dy * 0.58 - 0.004],
			],
			pigment,
			0.003,
		);
		pen.dot(x - 0.009, v + 0.008, 0.004, pigment);
		pen.dot(x + dx + 0.007, v + dy, 0.0025, pigment);
	}
}

/** A gathered lace edge and a narrow velvet band at the waist. */
export function frilledCollar(pen: Pen, cut: TopCut, ink: Inks) {
	const lace = neckline(cut, 0.035);
	pen.area([...neckline(cut, -0.002), ...lace.toReversed()], ink.trim);
	for (const [x, y] of lace) pen.dot(x, y, 0.007, ink.trim);
	pen.line(neckline(cut, 0.024), shade(ink.trim, -0.24), 0.003);
	const waist = cut.waist!;
	pen.line(
		[
			[-0.5, waist],
			[0.5, waist],
		],
		shade(ink.colour, -0.38),
		0.039,
	);
	for (const y of [waist - 0.016, waist + 0.016])
		pen.line(
			[
				[-0.5, y],
				[0.5, y],
			],
			ink.light,
			0.003,
		);
}

/** Pinned on the wearer's left, following the surface of the outermost layer. */
export function violets(pen: Pen) {
	for (const side of [-1, 1])
		pen.area(
			[
				[0.074, 1.246],
				[0.075 + side * 0.044, 1.295],
				[0.073 + side * 0.024, 1.301],
			],
			"#617956",
		);
	for (const [x, y, colour] of [
		[0.061, 1.303, "#8775a5"],
		[0.092, 1.31, "#a191bc"],
		[0.079, 1.286, "#6d6092"],
	] as const) {
		for (let i = 0; i < 5; i++) {
			const turn = i * Math.PI * 0.4;
			pen.dot(
				x + Math.sin(turn) * 0.009,
				y + Math.cos(turn) * 0.009,
				0.008,
				colour,
			);
		}
		pen.dot(x, y, 0.004, "#dbb66f");
	}
}
