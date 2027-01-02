/** The 18-column periodic table, with the lanthanoids and actinoids in the two rows beneath it. */
import { smooth, type V } from "../../algorithms/vector";
import { ink } from "./ink";
import type { Own, Shown } from "./window";

/** Each run begins at [row, column, atomic number] and continues to the right. */
const runs = [
	[1, 1, 1, "H"],
	[1, 18, 2, "He"],
	[2, 1, 3, "Li Be"],
	[2, 13, 5, "B C N O F Ne"],
	[3, 1, 11, "Na Mg"],
	[3, 13, 13, "Al Si P S Cl Ar"],
	[4, 1, 19, "K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr"],
	[5, 1, 37, "Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe"],
	[6, 1, 55, "Cs Ba"],
	[6, 4, 72, "Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn"],
	[7, 1, 87, "Fr Ra"],
	[7, 4, 104, "Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og"],
	[8, 3, 57, "La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu"],
	[9, 3, 89, "Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr"],
] as const;
export const periodicElements = runs.flatMap(
	([row, firstColumn, first, text]) =>
		text.split(" ").map((symbol, i) => ({
			row,
			column: firstColumn + i,
			number: first + i,
			symbol,
		})),
);
const oganesson = periodicElements.find(({ number }) => number === 118)!;

const [CELL_WIDE, CELL_HIGH] = [0.16, 0.132];
const columnAt = (column: number) => (column - 9.5) * 0.174;
const rowAt = (row: number) => 0.64 - (row - 1) * 0.148 - (row > 7 ? 0.045 : 0);
const TILE: V = [0.15, 0.22, 0.29];
const SERIES: V = [0.22, 0.23, 0.32];
const PALE: V = [0.89, 0.91, 0.92];
const NUMBER: V = [0.69, 0.77, 0.82];
const GOLD: V = [0.91, 0.76, 0.48];
const DARK: V = [0.12, 0.16, 0.21];

export function periodictable(own: Own): Shown {
	const table = ink(own, 34_000);
	for (let column = 1; column <= 18; column++)
		table.words(String(column), columnAt(column), 0.773, 0.032, NUMBER);
	for (let row = 1; row <= 7; row++)
		table.words(String(row), -1.652, rowAt(row), 0.036, NUMBER);
	for (const { row, column, number, symbol } of periodicElements) {
		const [x, y] = [columnAt(column), rowAt(row)];
		table.box(x, y, CELL_WIDE, CELL_HIGH, row > 7 ? SERIES : TILE);
		table.words(String(number), x, y + 0.039, 0.025, NUMBER);
		table.words(symbol, x, y - 0.019, 0.053, PALE);
	}
	for (const [row, series] of [
		[6, "57–71"],
		[7, "89–103"],
	] as const) {
		const [x, y] = [columnAt(3), rowAt(row)];
		table.box(x, y, CELL_WIDE, CELL_HIGH, SERIES);
		table.words(series, x, y, 0.019, NUMBER, { across: 0.92 });
	}
	table.done();

	const focus = ink(own, 1_800);
	focus.object.renderOrder = 1;
	const [x, y] = [columnAt(oganesson.column), rowAt(oganesson.row)];
	return {
		objects: [table.object, focus.object],
		set(t) {
			focus.clear();
			const alpha = smooth(1.1, 1.7, t);
			if (alpha > 0) {
				focus.box(x, y, CELL_WIDE + 0.01, CELL_HIGH + 0.01, GOLD, alpha);
				focus.words(String(oganesson.number), x, y + 0.038, 0.029, DARK, {
					alpha,
				});
				focus.words(oganesson.symbol, x, y - 0.02, 0.06, DARK, { alpha });
				const label = { alpha: smooth(1.4, 2.1, t) };
				focus.words(
					`${oganesson.number} ${oganesson.symbol}`,
					-0.08,
					0.555,
					0.15,
					GOLD,
					label,
				);
				focus.words("Oganesson", -0.08, 0.365, 0.067, PALE, label);
			}
			focus.done();
		},
		dispose() {
			table.dispose();
			focus.dispose();
		},
	};
}
