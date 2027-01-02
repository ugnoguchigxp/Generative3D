/** What builders of a time had in mind, and which of the arrangements they knew this one chose. */
import type { Age, CastleValues, Land } from "./values";

export type Idea = {
	/** One ward; one within another; one behind another; or a mound with a tower on it, and yards at its foot. */
	layout: "one" | "ring" | "row" | "motte";
	/** Wards before the innermost, where they stand in a row. */
	rows: number;
	/** Sides of an outline drawn with a line and a peg, where the land lets one; 0 where it follows the land. */
	sides: number;
	/** Square metres of the innermost ward; how straight-sided it is, how much longer than wide, and how it is turned. */
	area: number;
	straight: number;
	long: number;
	turn: number;
	/** Metres between one ward and the next. */
	apart: number;
	/** How high its walls are, how far apart its towers, how thick they are, and what part of them is square. */
	wall: number;
	every: number;
	thick: number;
	square: number;
	/** Whether towers have pointed roofs; how much one differs in height from the next. */
	pointed: boolean;
	uneven: number;
	keep: "round" | "square" | "house" | "none";
	keepWide: number;
	keepHigh: number;
	/** Where the keep stands: as far from the gate as can be, over the gate's side, or in the middle. */
	keepAt: "back" | "side" | "middle";
	/** What part of the innermost ward's sides has a building on it, how high they are, and whether they are its walls too. */
	housed: number;
	eaves: number;
	wings: boolean;
	ditch: boolean;
	/** A small yard with a gate of its own, beyond the ditch. */
	barbican: boolean;
};

const mostly = <T>(
	r: () => number,
	...of: readonly (readonly [T, number])[]
) => {
	let left = r() * of.reduce((s, [, n]) => s + n, 0);
	for (const [one, n] of of) if ((left -= n) < 0) return one;
	return of[0]![0];
};
const from = (r: () => number, low: number, high: number) =>
	low + r() * (high - low);

export function ideaOf(
	age: Age,
	land: Land,
	rank: CastleValues["rank"],
	r: () => number,
): Idea {
	const size = { small: 0.62, great: 1, royal: 1.4 }[rank];
	const more = { small: -1, great: 0, royal: 1 }[rank];
	const level = land === "flat" || land === "lake";
	const common = {
		long: from(r, 1, 1.75),
		turn: from(r, -0.45, 0.45),
	};
	const area = (low: number, high: number) => from(r, low, high) * size;
	switch (age) {
		case "timber": {
			const layout = mostly(r, ["motte", 7], ["one", 2], [
				"row",
				2,
			] as const) as "motte" | "one" | "row";
			return {
				...common,
				layout,
				rows:
					layout === "one"
						? 0
						: Math.max(1, mostly(r, [1, 3], [2, 2], [3, 1]) + more),
				sides: 0,
				area:
					layout === "motte"
						? from(r, 290, 430) * Math.max(1, size)
						: area(900, 2700),
				straight: from(r, 0, 0.4),
				apart: 8,
				wall: from(r, 3.4, 4.3),
				every: r() < 0.5 ? from(r, 15, 34) : 0,
				thick: 1.9,
				square: 1,
				pointed: true,
				uneven: 0,
				keep: layout === "motte" || r() < 0.4 ? "square" : "none",
				keepWide: from(r, 5.5, 8.5),
				keepHigh: from(r, 9, 14),
				keepAt: layout === "motte" ? "middle" : "back",
				housed: from(r, 0, 1),
				eaves: 3.2,
				wings: false,
				ditch: true,
				barbican: false,
			};
		}
		case "keep": {
			const rows = Math.min(
				3,
				Math.max(0, mostly(r, [0, 3], [1, 4], [2, 4], [3, 1]) + more),
			);
			const keep = mostly(r, ["round", 4], ["square", 5], [
				"none",
				1,
			] as const) as "round" | "square" | "none";
			return {
				...common,
				layout: rows ? "row" : "one",
				rows,
				sides: level ? mostly(r, [0, 2], [4, 3], [6, 1], [8, 1]) : 0,
				area: area(rows > 1 ? 900 : 1300, rows ? 2600 : 3900),
				straight: from(r, 0.1, 0.8),
				apart: from(r, 9, 17),
				wall: from(r, 7, 10.5),
				every: from(r, 20, 62),
				thick: from(r, 3.2, 4.9),
				square: mostly(r, [0, 3], [1, 2], [from(r, 0.3, 0.7), 2]),
				pointed: r() < 0.34,
				uneven: from(r, 0.04, 0.24),
				keep,
				keepWide: from(r, 10, 16),
				keepHigh: from(r, 21, 34),
				keepAt: mostly(r, ["back", 4], ["side", 2], ["middle", 2] as const) as
					"back" | "side" | "middle",
				housed: from(r, 0, 1),
				eaves: from(r, 5, 7.5),
				wings: false,
				ditch: true,
				barbican: r() < 0.3,
			};
		}
		case "concentric": {
			const beyond = r() < 0.28 + more * 0.15;
			return {
				...common,
				long: from(r, 1, 1.5),
				layout: "ring",
				rows: beyond ? 1 : 0,
				sides: level
					? mostly(r, [4, 5], [6, 2], [8, 1], [3, 1], [5, 1])
					: mostly(r, [0, 4], [4, 1], [6, 1]),
				area: area(1500, 4900),
				straight: from(r, 0.4, 1),
				apart: from(r, 14.5, 22),
				wall: from(r, 10.5, 14),
				every: from(r, 22, 58),
				thick: from(r, 4.6, 6.4),
				square: mostly(r, [0, 5], [from(r, 0.2, 0.6), 2]),
				pointed: r() < 0.2,
				uneven: from(r, 0.02, 0.16),
				keep: mostly(r, ["none", 5], ["round", 3], ["square", 2] as const) as
					"none" | "round" | "square",
				keepWide: from(r, 12, 17),
				keepHigh: from(r, 22, 31),
				keepAt: mostly(r, ["back", 3], ["side", 1] as const) as "back" | "side",
				housed: from(r, 0, 1),
				eaves: from(r, 6, 8),
				wings: false,
				ditch: true,
				barbican: r() < 0.45,
			};
		}
		case "palace": {
			const court = r() < 0.45;
			return {
				...common,
				long: from(r, 1, 1.6),
				layout: court ? "row" : "one",
				rows: court ? 1 : 0,
				sides: mostly(r, [4, 7], [3, 1], [5, 1], [6, 1]),
				area: area(1600, 5400),
				straight: 1,
				apart: from(r, 10, 15),
				wall: from(r, 6, 8),
				every: from(r, 34, 90),
				thick: from(r, 5.4, 8.4),
				square: mostly(r, [0, 5], [1, 2]),
				pointed: true,
				uneven: from(r, 0, 0.06),
				keep: mostly(r, ["house", 5], ["none", 3] as const) as "house" | "none",
				keepWide: from(r, 17, 24),
				keepHigh: from(r, 23, 31),
				keepAt: mostly(r, ["back", 3], ["middle", 2] as const) as
					"back" | "middle",
				housed: mostly(r, [1, 3], [0.7, 3], [0.45, 2]),
				eaves: from(r, 9.5, 14),
				wings: true,
				ditch: r() < 0.75,
				barbican: false,
			};
		}
		case "romantic": {
			// One great house on its rock, or yards before it that one goes through to the view.
			const rows = Math.max(0, mostly(r, [0, 3], [1, 4], [2, 3]));
			return {
				...common,
				long: from(r, 1, 2.1),
				layout: rows ? "row" : "one",
				rows,
				sides: level ? mostly(r, [0, 2], [4, 2], [3, 1], [5, 1]) : 0,
				area: area(rows ? 1050 : 1700, rows ? 3000 : 3900),
				straight: from(r, 0.1, 0.9),
				apart: from(r, 9, 13),
				wall: from(r, 6.5, 10.5),
				every: from(r, 22, 70),
				thick: from(r, 2.9, 4.6),
				square: mostly(r, [0, 3], [from(r, 0.2, 0.7), 2], [1, 1]),
				pointed: true,
				uneven: from(r, 0.2, 0.6),
				keep: mostly(r, ["round", 3], ["square", 3]) as "round" | "square",
				keepWide: from(r, 7.5, 11.5),
				keepHigh: from(r, 34, 56),
				keepAt: mostly(r, ["back", 2], ["side", 2], ["middle", 1] as const) as
					"back" | "side" | "middle",
				housed: from(r, 0.3, 1),
				eaves: from(r, 13, 21),
				wings: true,
				ditch: level && r() < 0.6,
				barbican: false,
			};
		}
	}
}
