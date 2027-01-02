/** The figures on a shirt: strokes of one breadth, drawn here, so that no typeface is needed. */
import type { Choice, TopCut } from "./wear-kind";
import type { Outfit } from "./outfit";
import { BACK, ppm } from "./wear-mesh";
import type { Pen, Spot } from "./wear-paint";

export const numberFronts: Choice[] = [
	{ name: "none", label: "なし" },
	{ name: "middle", label: "胸の中央" },
	{ name: "side", label: "左の腹" },
];
/** What may be asked for: one to three figures. */
export const isNumber = (it: unknown): it is string =>
	typeof it === "string" && /^\d{1,3}$/.test(it);

/** The middle of each stroke, within a box one wide and one high, its foot at 0. */
const round: Spot[] = [
	[0.24, 1],
	[0.76, 1],
	[1, 0.86],
	[1, 0.14],
	[0.76, 0],
	[0.24, 0],
	[0, 0.14],
	[0, 0.86],
	[0.24, 1],
	[0.76, 1],
];
const six: Spot[] = [
	[1, 0.76],
	[1, 0.86],
	[0.76, 1],
	[0.24, 1],
	[0, 0.86],
	[0, 0.14],
	[0.24, 0],
	[0.76, 0],
	[1, 0.14],
	[1, 0.42],
	[0.76, 0.56],
	[0, 0.56],
];
const hooked: Spot[] = [
	[1, 0.14],
	[0.76, 0],
	[0.24, 0],
	[0, 0.14],
	[0, 0.26],
];
/** From where to where a 1 goes in its box. */
const SLIM = [0.12, 0.58] as const;
const figures: Spot[][][] = [
	[round],
	[
		[
			[0.58, 0],
			[0.58, 1],
		],
		[
			[0.12, 0.76],
			[0.56, 0.94],
		],
	],
	[
		[
			[0, 0.74],
			[0, 0.86],
			[0.24, 1],
			[0.76, 1],
			[1, 0.86],
			[1, 0.64],
			[0, 0.12],
			[0, 0],
			[1, 0],
		],
	],
	[
		[
			[0, 0.76],
			[0, 0.86],
			[0.24, 1],
			[0.76, 1],
			[1, 0.86],
			[1, 0.64],
			[0.78, 0.53],
			[0.36, 0.53],
		],
		[[0.78, 0.53], [1, 0.42], ...hooked],
	],
	[
		[
			[0.74, 0],
			[0.74, 1],
			[0, 0.34],
			[0, 0.26],
			[1, 0.26],
		],
	],
	[[[1, 1], [0.02, 1], [0.02, 0.57], [0.76, 0.57], [1, 0.44], ...hooked]],
	[six],
	[
		[
			[0, 1],
			[1, 1],
			[1, 0.9],
			[0.36, 0],
		],
	],
	[
		[
			[0.24, 1],
			[0.76, 1],
			[1, 0.87],
			[1, 0.65],
			[0.8, 0.53],
			[1, 0.41],
			[1, 0.13],
			[0.76, 0],
			[0.24, 0],
			[0, 0.13],
			[0, 0.41],
			[0.2, 0.53],
			[0, 0.65],
			[0, 0.87],
			[0.24, 1],
			[0.76, 1],
		],
		[
			[0.2, 0.53],
			[0.8, 0.53],
		],
	],
	[six.map(([c, v]): Spot => [1 - c, 1 - v])],
];

/** A number with its middle there, so high; `edge` goes round it where it is of another colour. */
export function numbered(
	pen: Pen,
	number: string,
	[c, v]: Spot,
	high: number,
	colour: string,
	edge: string,
) {
	const { on, x, y } = pen;
	const thick = high * 0.155;
	// Three of them stand closer, and none is broader than a back.
	const wide = high * (number.length > 2 ? 0.3 : 0.4);
	const step = wide + thick * 1.45;
	const all = [...number].map(Number);
	/** Where each begins: a 1 takes no more room than it has strokes. */
	const begins: number[] = [];
	let long = 0;
	for (const figure of all) {
		const [left, right] = figure === 1 ? SLIM : [0, 1];
		begins.push(long - left * wide);
		long += (right - left) * wide + step - wide;
	}
	const from = c - (long - step + wide) / 2;
	const low = v - high / 2 + thick / 2;
	const tall = high - thick;
	on.save();
	on.lineJoin = "miter";
	on.miterLimit = 3;
	for (const [more, fill] of [
		[high * 0.1, edge],
		[0, colour],
	] as const) {
		if (more && edge === colour) continue;
		on.strokeStyle = fill;
		on.lineWidth = (thick + more) * ppm;
		for (const [i, figure] of all.entries())
			for (const stroke of figures[figure]!) {
				const spots = stroke.map(([a, b]): Spot => [
					from + begins[i]! + a * wide,
					low + b * tall,
				]);
				on.beginPath();
				for (const [k, spot] of grown(spots, more / 2).entries())
					on[k ? "lineTo" : "moveTo"](x(spot[0]), y(spot[1]));
				on.stroke();
			}
	}
	on.restore();
}
/** The same line, so much longer at both ends: what goes round a figure goes round its ends as well. */
function grown(spots: Spot[], by: number): Spot[] {
	const past = ([ac, av]: Spot, [bc, bv]: Spot): Spot => {
		const long = Math.hypot(ac - bc, av - bv) || 1;
		return [ac + ((ac - bc) / long) * by, av + ((av - bv) / long) * by];
	};
	return [
		past(spots[0]!, spots[1]!),
		...spots.slice(1, -1),
		past(spots.at(-1)!, spots.at(-2)!),
	];
}

/** Puts it on the back of a top, and where `numberFront` says. */
export function onShirt(
	pen: Pen,
	cut: TopCut,
	{
		number,
		numberFront: front,
		numberColour: colour,
		numberFrontColour: before,
		numberEdgeColour: edge,
	}: Pick<
		Outfit,
		| "number"
		| "numberFront"
		| "numberColour"
		| "numberFrontColour"
		| "numberEdgeColour"
	>,
) {
	pen.within(() => {
		const high = number.length > 2 ? 0.17 : 0.215;
		// The back is cut in two in the picture, and each half has its part of the number.
		for (const side of [-1, 1])
			numbered(pen, number, [side * BACK, 1.235], high, colour, edge);
		// (What is of another colour before has no edge there.)
		const round = before === colour ? edge : before;
		if (front === "middle") {
			const low = cut.neck === "v" || cut.open ? 1.185 : 1.215;
			numbered(pen, number, [0, low], 0.098, before, round);
		}
		if (front === "side")
			numbered(pen, number, [0.077, 1.145], 0.085, before, round);
	});
}
