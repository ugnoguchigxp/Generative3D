/** On an open coat the two zeros of the cloth chart follow the two cut edges. */
import type { TopCut } from "../wear-kind";
import type { Inks } from "../wear-lines";
import { neckline } from "../wear-north-lines";
import { shade, type Pen, type Spot } from "../wear-paint";
import { round, sleeveEnd } from "../wear-sleeve";

const gilt = "#dfb45f";
const ivory = "#f5ead4";

function stud(pen: Pen, x: number, y: number, colour: string) {
	pen.dot(x, y, 0.011, shade(colour, -0.68));
	pen.dot(x, y + 0.001, 0.0085, colour);
	pen.dot(x - 0.002, y + 0.004, 0.003, ivory);
}

/** The triangular stomacher with a ladder of bows above the open overskirt. */
function stomacher(pen: Pen, cut: TopCut, ink: Inks) {
	const waist = cut.waist!;
	const satin = shade(ink.colour, 0.48);
	const panel = (side: number): Spot[] => [
		[side * 0.079, 1.38],
		[side * 0.021, waist],
		[side * 0.048, waist - 0.18],
		[side * 0.082, cut.hem],
	];
	pen.area([...panel(-1), ...panel(1).reverse()], satin);
	for (const side of [-1, 1]) {
		const edge = panel(side);
		pen.line(edge, ink.fold, 0.017);
		pen.line(edge, ink.trim, 0.012);
		pen.line(edge, ink.colour, 0.003);
		for (let k = 0; k < 12; k++) {
			const t = k / 12;
			const x = side * (0.032 + 0.049 * t);
			const y = waist - t * (waist - cut.hem);
			pen.bent(
				[x, y],
				[x + 0.034 * side, y - 0.048],
				[x + side * 0.006, y - 0.084],
				ink.trim,
				0.005,
			);
		}
	}
	for (let k = 0; k < 4; k++) {
		const y = 1.325 - 0.064 * k;
		for (const side of [-1, 1]) {
			const width = side * (0.062 - 0.01 * k);
			const bow: Spot[] = [
				[0, y],
				[width, y + 0.021],
				[width * 0.97, y - 0.019],
				[0, y],
			];
			pen.area(bow, ink.colour);
			pen.line(bow, shade(ink.colour, -0.3), 0.002);
			pen.line(
				[
					[0, y],
					[width * 0.65, y - 0.036],
				],
				ink.colour,
				0.007,
			);
		}
		stud(pen, 0, y, ink.trim);
	}
	pen.line(neckline(cut, 0.014), ink.trim, 0.015);
	for (const [x, y] of neckline(cut, 0.026)) pen.dot(x, y, 0.007, ink.trim);
	for (const offset of [0.038, 0.093]) {
		const y = cut.hem + offset;
		for (let i = -12; i < 12; i++) {
			const x = i / 24;
			pen.bent(
				[x, y + 0.03],
				[x + 0.021, y - 0.032],
				[x + 1 / 24, y + 0.03],
				ink.trim,
				0.007,
			);
		}
	}
}

function coatButtons(pen: Pen, _cut: TopCut, ink: Inks) {
	for (const side of [-1, 1])
		for (let i = 0; i < 6; i++)
			stud(pen, side * 0.035, 1.262 - i * 0.059, ink.trim);
}
function goldBraid(pen: Pen, cut: TopCut, ink: Inks) {
	for (const side of [-1, 1]) {
		for (const x of [0.008, 0.052])
			pen.line(
				[
					[side * x, cut.hem],
					[side * x, 1.435],
				],
				ink.trim,
				0.004,
			);
		for (let y = 1.39; y > cut.hem + 0.06; y -= 0.061) {
			pen.bent(
				[side * 0.014, y],
				[side * 0.06, y - 0.014],
				[side * 0.018, y - 0.05],
				ink.trim,
				0.003,
			);
			if (y > 0.82) stud(pen, side * 0.027, y - 0.025, ink.trim);
		}
	}
}

function facings(imperial: boolean) {
	return (pen: Pen, _cut: TopCut, ink: Inks) => {
		const face = imperial ? ivory : ink.trim;
		for (const side of [-1, 1]) {
			const fold: Spot[] = [
				[0, 1.423],
				[side * 0.085, 1.389],
				[side * 0.059, 1.299],
				[side * 0.069, 1.078],
				[0, imperial ? 1.038 : 0.916],
			];
			pen.area(fold, face);
			pen.line(fold, imperial ? ink.trim : ink.line, 0.003);
			for (let i = 0; i < 7; i++)
				stud(pen, side * 0.046, 1.357 - i * 0.046, gilt);
			const shoulder: Spot[] = [
				[side * 0.094, 1.429],
				[side * 0.163, 1.399],
			];
			pen.line(shoulder, gilt, 0.014);
			for (let i = 0; i < 8; i++) {
				const x = side * (0.116 + i * 0.006);
				pen.line(
					[
						[x, 1.415 - i * 0.002],
						[x, 1.38 - i * 0.003],
					],
					gilt,
					0.0025,
				);
			}
		}
		if (!imperial) return;
		// A ribbon with a pendant and a breast star.
		pen.line(
			[
				[0.102, 1.331],
				[0.102, 1.294],
			],
			ink.trim,
			0.012,
		);
		stud(pen, 0.102, 1.289, gilt);
		const star = Array.from({ length: 16 }, (_, i): Spot => {
			const r = i % 2 ? 0.012 : 0.026;
			return [
				0.104 + r * Math.cos((i * Math.PI) / 8),
				1.236 + r * Math.sin((i * Math.PI) / 8),
			];
		});
		pen.area(star, ivory);
		stud(pen, 0.104, 1.236, gilt);
	};
}

/** Scarlet piping on the artillery blue, richer gold braid and a sash for the general. */
function frenchCoat(general: boolean) {
	return (pen: Pen, cut: TopCut, ink: Inks) => {
		for (const side of [-1, 1]) {
			const lapel: Spot[] = [
				[0, 1.42],
				[side * 0.083, 1.376],
				[side * 0.054, 1.31],
				[side * 0.048, 1.05],
				[0, 1.01],
			];
			if (general) {
				pen.area(lapel.slice(0, 3), ink.trim);
				pen.line(
					[
						[side * 0.097, 1.416],
						[side * 0.175, 1.387],
					],
					gilt,
					0.013,
				);
				for (let i = 0; i < 9; i++) {
					const y = 1.316 - i * 0.028;
					pen.bent(
						[side * 0.055, y],
						[side * 0.081, y + 0.012],
						[side * 0.075, y - 0.01],
						gilt,
						0.004,
					);
				}
			}
			pen.line(lapel, general ? gilt : ink.trim, 0.005);
			pen.line(
				[
					[side * 0.006, cut.hem],
					[side * 0.006, 1.36],
				],
				general ? gilt : ink.trim,
				0.004,
			);
			for (let i = 0; i < 7; i++)
				stud(pen, side * 0.034, 1.339 - i * 0.046, gilt);
		}
		if (!general) return;
		const y = cut.waist!;
		pen.line(
			[
				[-0.5, y],
				[0.5, y],
			],
			ivory,
			0.059,
		);
		for (const dy of [-0.022, 0.022])
			pen.line(
				[
					[-0.5, y + dy],
					[0.5, y + dy],
				],
				ink.trim,
				0.005,
			);
		pen.area(
			[
				[-0.035, y + 0.026],
				[0.035, y + 0.026],
				[0.035, y - 0.026],
				[-0.035, y - 0.026],
			],
			gilt,
		);
		stud(pen, 0, y, ivory);
	};
}

/** Long embroidered panels and the broad collar of the order on the white tunic. */
function coronation(pen: Pen, cut: TopCut, ink: Inks) {
	const gold = ink.trim;
	const waist = cut.waist!;
	for (const side of [-1, 1]) {
		for (const x of [0.023, 0.066])
			pen.line(
				[
					[side * x, waist],
					[side * x, cut.hem + 0.064],
				],
				gold,
				0.006,
			);
		for (let y = waist - 0.045; y > cut.hem + 0.09; y -= 0.065) {
			pen.bent(
				[side * 0.025, y + 0.026],
				[side * 0.08, y],
				[side * 0.025, y - 0.026],
				gold,
				0.004,
			);
			stud(pen, side * 0.038, y, gold);
		}
		pen.bent(
			[side * 0.116, 1.415],
			[side * 0.106, 1.258],
			[0, 1.213],
			gold,
			0.013,
		);
		for (let i = 0; i <= 7; i++) {
			const t = i / 7;
			stud(
				pen,
				side * (1 - t) * (0.116 + 0.096 * t),
				1.415 - 0.314 * t + 0.112 * t * t,
				gold,
			);
		}
	}
	pen.line(neckline(cut, 0.018), gold, 0.012);
	pen.dot(0, 1.182, 0.035, gold);
	pen.dot(0, 1.182, 0.027, "#8b2a34");
	stud(pen, 0, 1.182, ivory);
	for (const [y, width] of [
		[waist, 0.048],
		[cut.hem + 0.025, 0.009],
		[cut.hem + 0.06, 0.017],
	] as const)
		pen.line(
			[
				[-0.5, y],
				[0.5, y],
			],
			gold,
			width,
		);
}

/** A turned cuff, and on the dress a scalloped linen ruffle. */
function cuff(lace: boolean, military: boolean) {
	return (pen: Pen, cut: TopCut, ink: Inks) => {
		const end = -sleeveEnd(cut.sleeve);
		const half = round / 2;
		const y = end + (lace ? 0.05 : 0.083);
		const edge = military ? gilt : ink.trim;
		if (military || lace)
			pen.area(
				[
					[-half, end],
					[half, end],
					[half, y],
					[-half, y],
				],
				ink.trim,
			);
		for (const v of [y, end + 0.013])
			pen.line(
				[
					[-half, v],
					[half, v],
				],
				edge,
				0.006,
			);
		for (let k = -5; k < 5; k++) {
			const x = (k * round) / 10;
			if (lace)
				pen.bent(
					[x, y],
					[x + 0.018, y - 0.045],
					[x + 0.036, y],
					ink.fold,
					0.0025,
				);
			else if (k % 2 === 0) stud(pen, x, y - 0.034, edge);
		}
	};
}
export const courtFronts = {
	artillery: frenchCoat(false),
	campaign: frenchCoat(true),
	coronation,
	stomacher,
	goldBraid,
	coatButtons,
	buffFacings: facings(false),
	imperialFacings: facings(true),
};
export const courtSleeves = {
	artillery: cuff(false, true),
	campaign: cuff(false, true),
	coronation: cuff(false, false),
	stomacher: cuff(true, false),
	goldBraid: cuff(false, false),
	buffFacings: cuff(false, true),
	imperialFacings: cuff(false, true),
};
