/** Castle groups including six historical references and two fictional plans. Dimensions are design values, in metres. */
import { bar, board, within, type Of, type P } from "../house/pieces";
import type { Asked, Values } from "../values";
import { windowBays } from "./castle-trim";
import { hipAndGable, railing, sag } from "./eaves";
import {
	HOME,
	lid,
	manyIn,
	oblongOf,
	pierced,
	ringOf,
	seedOf,
	sidesOf,
	steps,
	walls,
	type Work,
} from "./kit";
import { annex, looks, stones, storeys } from "./tenshu";

export const japaneseCastleValues = {
	style: {
		means: "the arrangement of towers and the finish of their walls",
		usual: "edo",
		of: [
			"edo",
			"himeji",
			"osaka",
			"azuchi",
			"kumamoto",
			"gifu",
			"hirajiro",
			"late-edo",
		],
	},
	span: {
		means: "horizontal dimensions relative to the usual plan",
		usual: 1,
		least: 0.85,
		most: 1.2,
	},
	height: {
		means: "height of the buildings above the stonework, as a ratio",
		usual: 1,
		least: 0.9,
		most: 1.2,
	},
	base: {
		means: "height of the stonework in metres",
		usual: 10,
		least: 6,
		most: 16,
	},
	pitch: {
		means: "rise across a metre of roof",
		usual: 0.54,
		least: 0.44,
		most: 0.68,
	},
} as const satisfies Values;
type ValuesOfCastle = Asked<typeof japaneseCastleValues>;
type Keep = { at: P; low: P; top: P; floors: number; high: number };
type Gallery = { at: P; turn: number; long: number };
const gold: Of = { stuff: "paint", tint: [0.91, 0.687, 0.268] };
const bronze: Of = { stuff: "iron", tint: [0.55, 0.47, 0.314] };
const lacquer: Of = { stuff: "paint", tint: [0.19, 0.18, 0.17] };
const cinnabar: Of = { stuff: "paint", tint: [0.69, 0.244, 0.162] };
const tile: Of = { stuff: "smoked-tile", tint: [0.35, 0.386, 0.435] };
const lime: Of = { stuff: "plaster", tint: [0.863, 0.852, 0.794] };

/** Each gallery joins two facing walls. Measure to the walls, not to the centres of the towers. */
function between(a: Keep, b: Keep): Gallery {
	const axis = a.at[0] === b.at[0] ? 1 : 0;
	const side = a.at[axis] < b.at[axis] ? 1 : -1;
	const u = a.at[axis] + (side * a.low[axis]) / 2,
		v = b.at[axis] - (side * b.low[axis]) / 2;
	const centre = (u + v) / 2;
	return {
		at: axis === 0 ? [centre, a.at[1]] : [a.at[0], centre],
		turn: axis === 0 ? 0 : Math.PI / 2,
		long: Math.abs(v - u),
	};
}

/** +z faces the visitor. For Himeji, east is right and south is in front. */
export function keepPlan({ style, span, height }: ValuesOfCastle) {
	const keeps: Keep[] = [],
		galleries: Gallery[] = [];
	function tower(
		x: number,
		z: number,
		w: number,
		d: number,
		top: number,
		floors: number,
		high: number,
	) {
		const keep: Keep = {
			at: [x * span, z * span],
			low: [w * span, d * span],
			top: [w * top * span, d * top * span],
			floors,
			high: high * height,
		};
		keeps.push(keep);
		return keep;
	}
	const empty =
		style === "late-edo"
			? {
					at: [6 * span, -4 * span] as P,
					wide: 20 * span,
					deep: 17 * span,
					high: 5 * span,
				}
			: undefined;
	switch (style) {
		case "edo":
			tower(0, 0, 37, 33, 0.41, 5, 48);
			break;
		case "hirajiro":
			tower(0, 0, 20, 16, 0.46, 5, 30);
			break;
		case "late-edo":
			tower(-14, 9, 10, 9, 0.58, 3, 15);
			break;
		case "himeji": {
			const main = tower(10, 9, 20, 16, 0.48, 5, 32);
			const west = tower(-12, 9, 10, 9, 0.64, 3, 16);
			const northwest = tower(-12, -11, 12, 11, 0.62, 3, 19);
			const east = tower(10, -11, 10, 9, 0.62, 3, 16);
			galleries.push(
				between(main, west),
				between(west, northwest),
				between(northwest, east),
				between(east, main),
			);
			break;
		}
		case "kumamoto": {
			const main = tower(10, 0, 22, 18, 0.52, 3, 30);
			const small = tower(-13, 0, 13, 12, 0.58, 2, 18);
			galleries.push(between(main, small));
			break;
		}
		case "osaka":
			tower(0, 0, 26, 22, 0.44, 5, 40);
			break;
		case "azuchi":
			tower(0, 0, 25, 25, 0.67, 3, 23);
			break;
		case "gifu":
			// A conjectural timber lookout above a roughly 14 m western edge.
			tower(0, 0, 15, 13.15, 0.52, 3, 21.5);
			break;
	}
	const around = (axis: 0 | 1) => {
		const margin = empty
			? (axis === 0 ? empty.wide : empty.deep) / 2 + 3 * span
			: 0;
		const low = Math.min(
			empty ? empty.at[axis] - margin : Infinity,
			...keeps.map((t) => t.at[axis] - t.low[axis] / 2),
		);
		const high = Math.max(
			empty ? empty.at[axis] + margin : -Infinity,
			...keeps.map((t) => t.at[axis] + t.low[axis] / 2),
		);
		return { centre: (high + low) / 2, length: high - low + 0.85 };
	};
	const x = around(0),
		z = around(1);
	return {
		keeps,
		galleries,
		empty,
		at: [x.centre, z.centre] as P,
		wide: x.length,
		deep: z.length,
	};
}

function gallery(
	work: Work,
	{ at, turn, long }: Gallery,
	base: number,
	pitch: number,
	dark: boolean,
) {
	const f = within(HOME, [at[0], base, at[1]], turn);
	const deep = 3.5,
		high = 3.12,
		trim = dark ? lacquer : lime;
	const many = manyIn(long, 2.28);
	for (const { own } of sidesOf(f, [0, 0], long, deep).filter(
		(_, i) => i % 2 === 0,
	)) {
		windowBays(
			work,
			own,
			long,
			0,
			high,
			Array.from({ length: many }, (_, i) => ({
				x: long * ((i + 0.5) / many - 0.5),
				y: 1.33,
				wide: 0.93,
				high: 1.03,
				head: "flat" as const,
				deep: 0.18,
				fill: "dark" as const,
				leaf: trim,
				bars: 0.21,
			})),
			lime,
		);
		board(
			work.out,
			own,
			[-long / 2, 0, 0],
			[long / 2, dark ? 1.18 : 0.24, 0.08],
			trim,
		);
	}
	hipAndGable(
		work,
		f,
		{
			out: [long / 2 + 0.12, deep / 2 + 0.68],
			eaves: high - 0.21,
			rise: sag(pitch, deep / 2 + 0.68),
			lift: 0.24,
			over: 0.68,
		},
		{ tile, under: trim, ridge: tile, fittings: bronze },
		lime,
		trim,
	);
}

/** A conjectural octagonal pavilion between two square sections of the Azuchi model. */
function pavilion(
	work: Work,
	from: number,
	{ span, height, pitch }: ValuesOfCastle,
) {
	const r = 6.7 * span,
		half = r * Math.tan(Math.PI / 8);
	const top = from + 5.4 * height;
	const ring = (radius: number) => ringOf(8, radius / Math.cos(Math.PI / 8));
	const rim = r + 1.52;
	const wall = { ...cinnabar, seed: seedOf(work.chance) };
	for (let i = 0; i < 8; i++) {
		const f = within(within(HOME, [0, from, 0], (i * Math.PI) / 4), [0, 0, r]);
		const h = top - from;
		pierced(
			work,
			f,
			oblongOf(-half, half, 0, h),
			[
				{
					x: 0,
					y: h * 0.22,
					wide: half * 1.26,
					high: h * 0.58,
					head: "flat",
					deep: 0.24,
					fill: "dark",
					leaf: gold,
					bars: 0.34,
				},
			],
			wall,
		);
		board(
			work.out,
			f,
			[-half - 0.12, 0, -0.12],
			[-half + 0.12, h, 0.16],
			cinnabar,
		);
		for (const y of [0.05, h - 0.44])
			board(work.out, f, [-half, y, 0], [half, y + 0.15, 0.09], gold);
		const edge = r + 0.95;
		railing(
			work,
			within(f, [0, 0, 0.95]),
			[-edge * Math.tan(Math.PI / 8), edge * Math.tan(Math.PI / 8)],
			0,
			1.05,
			cinnabar,
		);
	}
	const floor = ring(r + 1.1);
	walls(work.out, HOME, floor, from - 0.18, floor, from, wall);
	lid(work.out, HOME, floor, from, lacquer);
	const outer = ring(rim),
		inner = ring(r * 0.76);
	const edge = top - 1.52 * pitch,
		ridge = top + r * 0.24 * pitch;
	walls(work.out, HOME, outer, edge - 0.24, outer, edge, tile);
	lid(work.out, HOME, outer, edge - 0.24, cinnabar, false);
	walls(work.out, HOME, outer, edge, inner, ridge, tile);
	lid(work.out, HOME, inner, ridge, tile);
	for (const [i, [x, z]] of outer.entries()) {
		const [u, v] = inner[i]!;
		bar(work.out, HOME, [x, edge, z], [u, ridge, v], 0.19, 0.19, gold);
	}
	const side = 6.95 * span;
	return storeys(work, {
		at: [0, 0],
		low: [side, side],
		top: [side, side],
		floors: 1,
		from: ridge,
		to: ridge + 10.45 * height,
		pitch,
		gables: 0,
		balcony: true,
		look: looks.wood,
		crown: { wall: gold, trim: lacquer },
		finial: gold,
		fittings: gold,
	});
}

export function japaneseCastle(work: Work, v: ValuesOfCastle) {
	const { keeps, galleries, at, wide, deep, empty } = keepPlan(v);
	const { base, pitch, style } = v;
	const dark = style === "kumamoto";
	const edo = style === "edo";
	const gifu = style === "gifu";
	const gilded = edo || style === "osaka" || style === "azuchi";
	if (gifu) {
		const ledge = base * 0.36,
			upper = base - ledge;
		// Allow for the upper wall's batter and a walkable shoulder.
		const extra = 2 * (upper * 0.42 + 1.5);
		stones(work, HOME, at, wide + extra, deep + extra, ledge, 0.26, true);
		stones(
			work,
			within(HOME, [0, ledge, 0]),
			at,
			wide,
			deep,
			upper,
			0.26,
			true,
		);
	} else stones(work, HOME, at, wide, deep, base, dark ? 0.41 : 0.26, true);
	if (empty) {
		const platform = within(HOME, [empty.at[0], base, empty.at[1]]);
		stones(
			work,
			platform,
			[0, 0],
			empty.wide,
			empty.deep,
			empty.high,
			0.26,
			true,
		);
		steps(
			work.out,
			within(platform, [0, 0, empty.deep / 2]),
			[-2, 2],
			empty.high,
			{ rise: 0.18, tread: 0.29 },
			{ stuff: "ashlar", tint: [0.56, 0.54, 0.5] },
		);
	}
	if (style === "hirajiro")
		annex(
			work,
			keeps[0]!.low[0],
			keeps[0]!.low[1],
			base,
			pitch,
			looks.white,
			bronze,
		);
	for (const piece of galleries) gallery(work, piece, base, pitch, dark);
	for (const keep of keeps) {
		const azuchi = style === "azuchi",
			osaka = style === "osaka";
		const landing = 15.8 * v.span;
		const roof = storeys(work, {
			...keep,
			from: base,
			to: base + keep.high,
			pitch,
			gables: empty || gifu ? 1 : keep.floors - 1,
			copper: edo,
			fittings: gilded ? gold : bronze,
			balcony: osaka || gifu || style === "hirajiro",
			look:
				dark || edo ? looks.black : azuchi || gifu ? looks.wood : looks.white,
			boardColour: edo
				? [0.218, 0.242, 0.254]
				: dark
					? [0.19, 0.18, 0.174]
					: undefined,
			curvedTop: dark || edo,
			tileColour: osaka
				? [0.289, 0.496, 0.471]
				: edo
					? [0.253, 0.374, 0.388]
					: [0.339, 0.371, 0.415],
			crown: osaka
				? { wall: lacquer, trim: gold }
				: gifu
					? { wall: lime, trim: cinnabar }
					: undefined,
			finial: gilded ? gold : undefined,
			above: azuchi ? [landing, landing] : undefined,
		});
		if (azuchi) pavilion(work, roof, v);
	}
	return [];
}
