/**
 * Garments of two cloths: which of their places are of the second one, and small signs on the breast.
 * The whole garment is drawn in either cloth, and here the one is cut into the other, so that every fold and
 * seam has the shade of the cloth it lies on.
 */
import { pickOf } from "./wear-cloth";
import type { BottomCut, Choice, TopCut } from "./wear-kind";
import { BACK, charts, ppm, strips } from "./wear-mesh";
import { neckline } from "./wear-north-lines";
import { lightness, type On, type Pen, shade, type Spot } from "./wear-paint";
import { underNeck } from "./wear-details";
import { violets } from "./worlds/impressionism-trim";
import { sleeveEnd } from "./wear-sleeve";

export const blockings: Choice[] = [
	{ name: "none", label: "なし" },
	{ name: "sleeves", label: "袖だけ" },
	{ name: "yoke", label: "胸から上" },
	{ name: "halves", label: "左右" },
	{ name: "chestBand", label: "胸の帯" },
	{ name: "edges", label: "裾と袖口" },
	{ name: "collar", label: "襟と袖口" },
	{ name: "cuffRings", label: "袖の輪" },
	{ name: "lower", label: "腰から下" },
	{ name: "reflective", label: "反射の帯" },
	{ name: "trims", label: "襟と袖口の細い縁" },
	{ name: "piping", label: "縁に沿う細い線" },
	{ name: "sash", label: "斜めのたすき" },
	{ name: "centreStripe", label: "中央の縦帯" },
	{ name: "sides", label: "脇" },
	{ name: "shoulders", label: "肩から袖" },
	{ name: "quarters", label: "四つ割り" },
	{ name: "chevron", label: "胸の山形" },
];
/** The same of trousers and shorts. */
export const bottomBlockings: Choice[] = [
	{ name: "none", label: "なし" },
	{ name: "sideBand", label: "脇の帯" },
	{ name: "sideLine", label: "脇の細い線" },
	{ name: "hemLine", label: "裾の縁" },
];
export const marks: Choice[] = [
	{ name: "none", label: "なし" },
	{ name: "ring", label: "輪" },
	{ name: "leaf", label: "葉" },
	{ name: "diamond", label: "ひし形" },
	{ name: "wave", label: "波" },
	{ name: "mountain", label: "山" },
	{ name: "dots", label: "点の組" },
	{ name: "sheriffStar", label: "保安官の星章" },
	{ name: "violets", label: "スミレの胸飾り" },
];
/** The colour of the second cloth when nobody names one: what throws back the light, or the cloth's own paler or darker. */
export const counter = (blocks: string, colour: string) =>
	blocks === "reflective"
		? "#c6cac4"
		: shade(colour, lightness(colour) > 0.42 ? -0.42 : 0.4);

/** Bands of a chart, from one height to another. */
type Band = [chart: keyof typeof charts, low: number, high: number];
/** How far down the arm it is, hanging, to what is at a height on the body. */
const down = (height: number) => height - 1.385;

interface Cuts {
	top?: TopCut;
	bottom?: BottomCut;
	/** Its sleeves are of the shirt under it, which has no edge of the second cloth. */
	wound?: boolean;
}
/** Everywhere of the second cloth: bands of the charts, and whole strips. */
function placesOf(blocks: string, { top, bottom, wound }: Cuts) {
	const bands: Band[] = [];
	const sewn: (keyof typeof strips)[] = [];
	const end = top?.sleeve ? -sleeveEnd(top.sleeve) : undefined;
	const both = (low: number, high: number) => {
		bands.push(["body", low, high]);
		if (end !== undefined && down(high) > end)
			bands.push(["sleeve", down(low), down(high)]);
	};
	const cuffs = (deep: number) => {
		if (end !== undefined) bands.push(["sleeve", end - 0.05, end + deep]);
	};
	if (blocks === "sleeves") bands.push(["sleeve", -1, 1]);
	else if (blocks === "yoke") {
		both(1.265, 2);
		sewn.push("collar");
	} else if (blocks === "chestBand") both(1.175, 1.28);
	else if (blocks === "edges" && top) {
		bands.push(["body", 0, top.hem + (top.hem < 0.6 ? 0.1 : 0.062)]);
		if (!wound) cuffs(0.062);
	} else if (blocks === "collar") {
		sewn.push("collar", "lapel");
		cuffs(0.07);
	} else if (blocks === "trims") {
		sewn.push("collar", "lapel");
		cuffs(0.022);
	} else if (blocks === "hemLine" && bottom)
		bands.push(["leg", 0, bottom.hem + 0.022]);
	else if (blocks === "cuffRings" && end !== undefined)
		for (const up of [0.075, 0.1, 0.125])
			bands.push(["sleeve", end + up, end + up + 0.012]);
	else if (blocks === "lower" && top)
		bands.push(["body", 0, top.waist ?? 1.06]);
	else if (blocks === "reflective") {
		if (top) {
			both(1.215, 1.253);
			both(top.hem > 0.92 ? 1.0 : 0.95, top.hem > 0.92 ? 1.038 : 0.988);
		}
		if (bottom?.shape === "trousers" && bottom.hem < 0.25)
			for (const low of [0.24, 0.34]) bands.push(["leg", low, low + 0.034]);
	}
	return { bands, sewn };
}

type Shape = [chart: "body" | "sleeve" | "hips" | "leg", outline: Spot[]];
const upright = (
	c: number,
	half: number,
	low: number,
	high: number,
): Spot[] => [
	[c - half, low],
	[c + half, low],
	[c + half, high],
	[c - half, high],
];
/** What is of the second cloth and no band from edge to edge: outlines on the charts. */
function shapesOf(blocks: string, { top, bottom }: Cuts): Shape[] {
	const out: Shape[] = [];
	const body = (outline: Spot[]) => out.push(["body", outline]);
	/** On the back, whose two halves lie at either end of the picture: given from its middle. */
	const back = (outline: Spot[]) => {
		for (const side of [-1, 1])
			body(outline.map(([c, v]): Spot => [side * BACK + c, v]));
	};
	// A neck without a collar has its edge drawn.
	if (top?.neck === "v" && /^(trims|collar)$/.test(blocks))
		body([...neckline(top, -0.006), ...neckline(top, 0.017).toReversed()]);
	if (top && blocks === "sash") {
		const across = (way: number): Spot[] => [
			[way * 0.05, 1.56],
			[way * 0.17, 1.47],
			[way * -0.15, 0.72],
			[way * -0.27, 0.79],
		];
		body(across(1));
		// From behind, the shoulder that it lies on is on the other side.
		back(across(-1));
	} else if (top && blocks === "centreStripe") {
		body(upright(0, 0.05, 0.3, 1.56));
		back(upright(0, 0.05, 0.3, 1.56));
	} else if (top && blocks === "sides")
		for (const way of [-1, 1]) body(upright(way * 0.243, 0.05, 0.3, 1.3));
	else if (top && blocks === "shoulders") {
		body(upright(0, 0.5, 1.41, 1.56));
		out.push(["sleeve", upright(0, 0.036, -0.7, 0.02)]);
	} else if (top && blocks === "quarters") {
		body(upright(0.1215, 0.1215, 1.2, 1.56));
		body(upright(-0.1215, 0.1215, 0.3, 1.2));
		for (const [from, low, high] of [
			[0.243, 0.3, 1.2],
			[-0.5, 1.2, 1.56],
		] as const)
			body(upright(from + 0.1285, 0.1285, low, high));
	} else if (top && blocks === "chevron") {
		const outline = (peak: number): Spot[] => [
			[-0.26, 1.33],
			[0, peak],
			[0.26, 1.33],
			[0.26, 1.25],
			[0, peak - 0.08],
			[-0.26, 1.25],
		];
		body(outline(1.2));
	} else if (bottom && /^side(Band|Line)$/.test(blocks)) {
		const half = blocks === "sideBand" ? 0.021 : 0.006;
		for (const way of [-1, 1])
			out.push(["hips", upright(way * 0.24, half, 0.6, 1.14)]);
		out.push(["leg", upright(0, half, 0, 1.07)]);
	}
	return out;
}
/** A cord sewn along the front, the neck and the ends of the sleeves. */
export function corded(
	pens: Record<"body" | "sleeve", Pen>,
	cut: TopCut,
	colour: string,
) {
	const wide = 0.0042;
	pens.body.within(() => {
		const neck = underNeck(cut, 0.012);
		pens.body.line(neck, colour, wide);
		const low = neck[neck.length >> 1]![1];
		if (!cut.open)
			for (const c of [-0.026, 0.026])
				pens.body.line(
					[
						[c, low + 0.01],
						[c, cut.hem],
					],
					colour,
					wide,
				);
	});
	if (!cut.sleeve) return;
	const end = -sleeveEnd(cut.sleeve) + 0.022;
	pens.sleeve.within(() =>
		pens.sleeve.line(
			[
				[-0.2, end],
				[0.2, end],
			],
			colour,
			wide,
		),
	);
}

/** Cuts the second cloth out of its own picture into the first, with a seam where they meet. */
export function blocked(
	on: On,
	second: OffscreenCanvas,
	pens: Record<"body" | "sleeve" | "leg" | "hips", Pen>,
	blocks: string,
	line: string,
	cuts: Cuts,
) {
	const { bands, sewn } = placesOf(blocks, cuts);
	const cut = (x: number, y: number, wide: number, high: number) =>
		on.drawImage(second, x, y, wide, high, x, y, wide, high);
	for (const [chart, outline] of shapesOf(blocks, cuts)) {
		const own = pens[chart];
		own.within(() => {
			on.save();
			on.beginPath();
			for (const [i, [c, v]] of outline.entries())
				on[i ? "lineTo" : "moveTo"](own.x(c), own.y(v));
			on.closePath();
			on.clip();
			on.drawImage(second, 0, 0);
			on.restore();
			own.line([...outline, outline[0]!], line, 0.0018);
		});
	}
	for (const name of sewn) {
		const { x, y, wide, long } = strips[name];
		cut(x, y, wide, long);
	}
	/** Across a whole chart, so far up it. */
	const across = { body: 1, sleeve: 0.4, leg: 0.6 } as const;
	const tall = { body: 1.56, sleeve: 0.7, leg: 1.07 } as const;
	if (blocks === "halves") {
		const { x, y } = charts.body;
		cut(x + 0.5 * ppm, y, 0.5 * ppm, tall.body * ppm);
		for (const c of [0, 0.4995, -0.4995])
			pens.body.line(
				[
					[c, 0],
					[c, 1.56],
				],
				line,
				0.0026,
			);
	}
	for (const [chart, low, high] of bands) {
		if (chart !== "body" && chart !== "sleeve" && chart !== "leg") continue;
		const { x, y, left, top } = charts[chart];
		const [upper, lower] = [
			Math.min(top, high),
			Math.max(top - tall[chart], low),
		];
		if (lower >= upper) continue;
		cut(
			x,
			Math.round(y + (top - upper) * ppm),
			across[chart] * ppm,
			Math.round((upper - lower) * ppm),
		);
		for (const v of [upper, lower])
			if (v < top && v > top - tall[chart])
				pens[chart].line(
					[
						[left, v],
						[left + across[chart], v],
					],
					line,
					0.0026,
				);
	}
}

/** A small sign: at the left breast of what opens in front, broad across the chest of what does not. */
export function marked(
	pen: Pen,
	name: string,
	top: TopCut,
	cloth: string,
	second: string,
) {
	if (name === "violets") return violets(pen);
	const small =
		!!top.open ||
		/shirt|open|buttoned|tailored|crossed|wrap|band/.test(top.neck);
	const [c, v, r]: [number, number, number] =
		small || name === "sheriffStar" ? [0.082, 1.3, 0.021] : [0, 1.285, 0.056];
	const colour = pickOf(cloth, second);
	const at = (spots: Spot[]) =>
		spots.map(([a, b]): Spot => [c + a * r, v + b * r]);
	const inner = shade(colour, lightness(colour) > 0.5 ? -0.28 : 0.3);
	if (name === "sheriffStar") {
		pen.area(
			at(
				Array.from({ length: 10 }, (_, i): Spot => {
					const turn = (Math.PI * i) / 5;
					const size = i % 2 ? 0.47 : 1;
					return [size * Math.sin(turn), size * Math.cos(turn)];
				}),
			),
			"#c7a466",
		);
		pen.dot(c, v, r * 0.32, "#a7844c");
	} else if (name === "ring") {
		pen.dot(c, v, r, colour);
		pen.dot(c, v, r * 0.68, cloth);
		pen.area(
			at([
				[-0.34, -0.2],
				[0.34, -0.2],
				[0, 0.38],
			]),
			colour,
		);
	} else if (name === "leaf") {
		const round = (side: number): Spot[] =>
			[0, 0.2, 0.42, 0.66, 0.85, 1].map((t) => {
				const off = side * 0.52 * Math.sin(Math.PI * t ** 0.8);
				const [a, b] = [-0.8 + 1.6 * t, -0.8 + 1.6 * t];
				return [a - off * 0.7, b + off * 0.7];
			});
		pen.area(at([...round(1), ...round(-1).reverse()]), colour);
		pen.line(
			at([
				[-1.05, -1.05],
				[0.45, 0.45],
			]),
			inner,
			r * 0.07,
		);
	} else if (name === "diamond") {
		for (const [much, fill] of [
			[1, colour],
			[0.62, cloth],
			[0.34, colour],
		] as const)
			pen.area(
				at([
					[-0.8 * much, 0],
					[0, -much],
					[0.8 * much, 0],
					[0, much],
				]),
				fill,
			);
	} else if (name === "wave")
		for (const up of [0.5, 0, -0.5])
			pen.line(
				at(
					Array.from({ length: 25 }, (_, i): Spot => {
						const a = -1.1 + (2.2 * i) / 24;
						return [a, up + 0.2 * Math.sin(a * 5.7)];
					}),
				),
				colour,
				r * 0.12,
			);
	else if (name === "mountain") {
		pen.area(
			at([
				[-1.1, -0.62],
				[-0.28, 0.8],
				[0.16, 0.06],
				[0.44, 0.42],
				[1.1, -0.62],
			]),
			colour,
		);
		pen.area(
			at([
				[-0.28, 0.8],
				[-0.53, 0.37],
				[-0.33, 0.24],
				[-0.2, 0.38],
				[-0.06, 0.28],
				[-0.02, 0.36],
			]),
			cloth,
		);
	} else if (name === "dots")
		for (const [a, b, much] of [
			[0, 0, 0.3],
			[-0.68, 0.3, 0.22],
			[0.68, 0.3, 0.22],
			[-0.4, -0.62, 0.22],
			[0.4, -0.62, 0.22],
			[0, 0.8, 0.22],
		] as const)
			pen.dot(c + a * r, v + b * r, much * r, colour);
}
