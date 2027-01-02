/** What may be asked of a town, and what is usual in each of the three that it can be like. */
import type { Rgb } from "../house/pieces";
import { understood, type Asked } from "../values";

export const styleNames = ["yazd", "jeddah", "sanaa"] as const;
export type StyleName = (typeof styleNames)[number];

/** [yazd, jeddah, sanaa] */
type Three = readonly [number, number, number];
const table = (style: StyleName) => {
	const own = ([yazd, jeddah, sanaa]: Three) =>
		({ yazd, jeddah, sanaa })[style];
	return {
		style: { means: "Which town it is like", of: styleNames, usual: style },
		wide: {
			means: "West to east, of what is built in full",
			usual: 120,
			least: 90,
			most: 180,
		},
		deep: {
			means: "North to south, of what is built in full",
			usual: 100,
			least: 80,
			most: 150,
		},
		street: {
			means: "Width of the market street",
			usual: own([5, 7, 5]),
			least: 4,
			most: 9,
		},
		lane: {
			means: "Width of a lane",
			usual: own([2.6, 3.2, 2.8]),
			least: 2.2,
			most: 4,
		},
		crooked: {
			means: "How far streets bend, 0 to 1",
			usual: own([0.8, 0.4, 0.65]),
			least: 0,
			most: 1,
		},
		low: {
			means: "Fewest storeys",
			usual: own([1, 3, 4]),
			least: 1,
			most: 7,
			whole: true,
		},
		high: {
			means: "Most storeys",
			usual: own([2, 5, 7]),
			least: 1,
			most: 8,
			whole: true,
		},
		crowns: {
			means:
				"Share of roofs with a wind tower, a screened room or a room with a view, 0 to 1",
			usual: own([0.5, 0.5, 0.6]),
			least: 0,
			most: 1,
		},
		spans: {
			means: "Share of lanes that are built over, 0 to 1",
			usual: own([0.6, 0.1, 0.15]),
			least: 0,
			most: 1,
		},
		shade: {
			means: "Share of the market street under cloth, 0 to 1",
			usual: own([0.4, 0.3, 0.3]),
			least: 0,
			most: 1,
		},
		green: {
			means: "Share of courts and plots with trees, 0 to 1",
			usual: own([0.5, 0.3, 0.5]),
			least: 0,
			most: 1,
		},
	} as const;
};
type Table = ReturnType<typeof table>;
export type MedinaValues = Asked<Table>;
export type MedinaOptions = Partial<MedinaValues>;
export const valuesOf = table;

export function settled(options: MedinaOptions): MedinaValues {
	const { style } = understood(
		{ style: table("yazd").style },
		{ style: options.style },
	);
	const values = understood(table(style), options);
	if (values.low > values.high)
		throw new RangeError(
			`low goes no further than high: ${values.low} is over ${values.high}`,
		);
	return values;
}

/** How the ground is shared out in each, in metres. */
export const measures = {
	yazd: {
		lot: 200,
		block: 1500,
		least: 9,
		blind: 0.95,
		first: 4.5,
		storey: 2.1,
		parapet: 0.6,
	},
	jeddah: {
		lot: 130,
		block: 780,
		least: 7.5,
		blind: 0.55,
		first: 4.1,
		storey: 3.4,
		parapet: 1.05,
	},
	sanaa: {
		lot: 76,
		block: 700,
		least: 5.8,
		blind: 0.8,
		first: 3.3,
		storey: 3,
		parapet: 0.95,
	},
} as const satisfies Record<StyleName, unknown>;

/** Taken from photographs of each town in daylight, a little lighter than they are there. */
export const colours = {
	mud: [
		[0.725, 0.595, 0.475],
		[0.69, 0.555, 0.44],
		[0.76, 0.645, 0.535],
		[0.715, 0.6, 0.495],
	],
	lime: [
		[0.905, 0.895, 0.875],
		[0.885, 0.87, 0.835],
		[0.85, 0.82, 0.76],
		[0.915, 0.91, 0.895],
	],
	brick: [
		[0.535, 0.425, 0.36],
		[0.495, 0.385, 0.325],
		[0.575, 0.47, 0.395],
		[0.52, 0.43, 0.37],
	],
	base: [
		[0.49, 0.46, 0.425],
		[0.585, 0.535, 0.47],
		[0.42, 0.405, 0.39],
	],
	wood: [
		[0.35, 0.295, 0.265],
		[0.44, 0.36, 0.3],
		[0.29, 0.255, 0.235],
		[0.4, 0.34, 0.3],
	],
} as const satisfies Record<string, readonly Rgb[]>;
