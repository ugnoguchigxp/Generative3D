import { understood, type Values } from "../values";

export const styles = [
	"bethesda",
	"tiered",
	"spring",
	"ring",
	"wall",
	"steps",
	"floor",
	"buckingham",
	"trevi",
	"geneva",
	"bellagio",
] as const;
export type Style = (typeof styles)[number];
// Width, architectural height (jet height for a field of nozzles), stack and outlet count.
const dimensions: Record<Style, readonly [number, number, number, number]> = {
	bethesda: [8.4, 4.6, 2, 12],
	tiered: [4.6, 2.66, 2, 10],
	spring: [3, 1.53, 1, 36],
	ring: [9, 3.1, 1, 22],
	wall: [5.2, 3.66, 1, 3],
	steps: [8, 2.8, 4, 4],
	floor: [8, 2.22, 1, 6],
	buckingham: [44, 7.7, 3, 12],
	trevi: [37, 19, 1, 5],
	geneva: [380, 140, 1, 1],
	bellagio: [230, 28, 1, 42],
};
export function fountainValues(asked: Readonly<Record<string, unknown>> = {}) {
	const style = understood(
		{ style: { of: styles, usual: "bethesda", means: "Preset" } },
		{ style: asked.style },
	).style;
	const [width, height, tiers, count] = dimensions[style];
	const stacked =
		style === "bethesda" || style === "tiered" || style === "buckingham";
	const pond = stacked || style === "ring" || style === "spring";
	const ranges: Record<Style, readonly [number, number]> = {
		bethesda: [8, 20],
		tiered: [2.7, 9],
		spring: [2, 6],
		ring: [5, 26],
		wall: [3.2, 9],
		steps: [4, 22],
		floor: [4, 30],
		buckingham: [28, 90],
		trevi: [21, 60],
		geneva: [160, 600],
		bellagio: [90, 400],
	};
	const [least, most] = ranges[style];
	const w = understood(
		{ width: { least, most, usual: width, means: "Overall width in metres" } },
		{ width: asked.width },
	).width;
	const h = (w / width) * height;
	const ornament =
		style === "spring"
			? (["ball", "urn", "rock"] as const)
			: style === "wall"
				? (["lion", "spout"] as const)
				: style === "tiered"
					? (["bud", "leaves", "angel"] as const)
					: style === "bethesda"
						? (["angel", "bud", "leaves"] as const)
						: (["fixed"] as const);
	const schema = {
		ornament: { of: ornament, usual: ornament[0], means: "Centre or spout" },
		style: { of: styles, usual: style, means: "Preset" },
		width: { least, most, usual: w, means: "Overall width in metres" },
		height: {
			least: h * 0.76,
			most: h * 1.27,
			usual: h,
			means: "Height in metres",
		},
		flow: { least: 0, most: 1.8, usual: 1, means: "Flow multiplier" },
		tiers: {
			least: style === "tiered" ? 1 : style === "steps" ? 2 : tiers,
			most: style === "tiered" ? 3 : style === "steps" ? 7 : tiers,
			usual: tiers,
			whole: true,
			means: "Number of overflowing bowls or steps",
		},
		count: {
			least:
				(
					{
						wall: 1,
						bethesda: 6,
						buckingham: 8,
						tiered: 4,
						ring: 6,
						floor: 3,
						bellagio: 12,
					} as Partial<Record<Style, number>>
				)[style] ?? count,
			most:
				(
					{
						wall: 4,
						bethesda: 24,
						buckingham: 24,
						tiered: 24,
						ring: 48,
						floor: 10,
						bellagio: 64,
					} as Partial<Record<Style, number>>
				)[style] ?? count,
			usual: count,
			whole: true,
			means: "Spouts around a rim or along a row",
		},
		outline: {
			of: pond
				? (["round", "octagon", "petal"] as const)
				: (["round"] as const),
			usual:
				style === "spring" ? "octagon" : style === "tiered" ? "petal" : "round",
			means: "Basin shape",
		},
		material: {
			of: ["limestone", "rose", "slate"],
			usual:
				style === "buckingham"
					? "rose"
					: style === "floor"
						? "slate"
						: "limestone",
			means: "Cut stone",
		},
		wind: {
			least: -1,
			most: 1,
			usual: 0.41,
			means: "Wind at the crest of a lake jet",
		},
		rhythm: {
			of:
				style === "ring" || style === "floor" || style === "bellagio"
					? (["steady", "wave", "pulse"] as const)
					: (["steady"] as const),
			usual:
				style === "bellagio" ? "wave" : style === "floor" ? "pulse" : "steady",
			means: "Timing of jets",
		},
		overflow: {
			of: stacked ? (["veil", "ribbons"] as const) : (["ribbons"] as const),
			usual: "ribbons",
			means: "Edge of the bowl",
		},
	} as const satisfies Values;
	return schema;
}
export function settings(asked: Readonly<Record<string, unknown>>) {
	return understood(fountainValues(asked), asked);
}
export type Sizes = ReturnType<typeof settings>;
