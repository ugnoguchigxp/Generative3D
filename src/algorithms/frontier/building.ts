/**
 * A house of a frontier town from outside: a roof with its gable to the street, and before that a wall that stands higher, as
 * if there were more behind it. It stands as any other (../house): the foot of its front on x = 0, z = 0, looking along +z.
 */
import type { V } from "../vector";
import {
	bar,
	board,
	built,
	type Built,
	type Frame,
	frame,
	type Of,
	type P,
	type Rgb,
	sheet,
	toned,
	turned,
	within,
} from "../house/pieces";
import { type Hole, windowIn } from "../house/openings";
import { walled } from "../house/walls";
import { randomOf } from "../random";
import { mix } from "../vector";
import { dressed } from "./dress";
import { church, depot, type EndName, gabled } from "./ends";
import {
	FRIEZE,
	GROUND,
	groundFloor,
	type Looks,
	overEaves,
	rimOf,
	STOREY,
	upperFloor,
} from "./front";
import { hiddenBy, porch, postsOf, roofEdge } from "./porch";
import { roomBehind } from "./rooms";
import { boardOn, hanging, type SignPut, standing } from "./signs";
import {
	boards,
	type FrontShape,
	type Lettering,
	GREY,
	paints,
	type PorchKind,
	RAW,
	type Trade,
	type TradeName,
	tradeNames,
	trades,
	trims,
	woods,
} from "./trades";

/** So high over the ground are its floors, and the boards before them. */
export const UP = 0.24;
/** What one house is, beyond how wide it is and how many floors it has. What is not said is drawn by lot. */
export type Front = {
	/** Whose house it is; or what stands at the end of the street. */
	trade: TradeName | EndName;
	shape: FrontShape;
	porch: PorchKind;
	/** What its board says; nothing, and there is none. */
	words: string;
	/** Which of the colours it is painted with. */
	paint: number;
	/** How far the paint has come off, 0 to 1. */
	worn: number;
	/** The house next to it, nearer to who looks down the street, has a balcony that would hide a board on its wall. */
	behind: boolean;
	/** Metres of boards that one walks on before it. Without any it has no porch, and a step before its door. */
	walk: number;
};
type FrontierAsked = {
	wide: number;
	deep: number;
	floors: number;
	left: boolean;
	right: boolean;
	front?: Partial<Front>;
};
type Chance = () => number;
const pick = <T>(list: readonly T[], chance: Chance): T =>
	list[Math.floor(chance() * list.length)]!;

/** What of a trade it may be, for a house with so many floors. */
export const fits = (name: TradeName, floors: number) =>
	trades[name].floors[0] <= floors && trades[name].floors[1] >= floors;

export function frontier(
	{ wide, deep, floors, left, right, front = {} }: FrontierAsked,
	seed: number,
) {
	const chance = randomOf(seed, 5);
	const out = built();
	const behind = { clear: built(), inside: built() };
	const f = frame([0, UP, 0]);
	if (front.trade === "church" || front.trade === "depot") {
		const end = front.trade === "church" ? church : depot;
		const { eaves, high, signs } = end(out, f, UP, chance);
		return {
			shape: out,
			eaves: eaves + UP,
			high: high + UP,
			signs: signs.map((it) => lifted(it, UP)),
		};
	}
	const name =
		front.trade ??
		pick(
			tradeNames.filter((it) => trades[it].often > 0 && fits(it, floors)),
			chance,
		);
	const trade: Trade = trades[name];
	const half = wide / 2;
	const walk = front.walk ?? 0;
	const kinds = trade.porches.filter(
		(it) => floors > 1 || it === "none" || it === "shed",
	);
	const kind: PorchKind = !walk
		? "none"
		: (front.porch ?? pick(kinds.length ? kinds : ["shed"], chance));
	const cover =
		floors < 2 && (kind === "balcony" || kind === "gallery") ? "shed" : kind;
	const shape = front.shape ?? pick(trade.shapes, chance);
	const looks = looksOf(trade, front, seed, chance);
	const { trim, rough } = looks;

	const words =
		front.words ?? (trade.words.length ? pick(trade.words, chance) : "");
	const eaves = GROUND + STOREY * (floors - 1);
	const ridge = eaves + Math.min(2.3, half * (0.42 + 0.2 * chance()));
	const rim = rimOf(shape, half, eaves, ridge);
	const { holes, shows } = groundFloor(
		out,
		f,
		half,
		trade.door,
		looks,
		!!trade.bars,
		behind,
		chance,
	);
	roomBehind(behind.inside, f, name, {
		half,
		shows,
		words,
		chance: randomOf(seed, 6),
	});
	const upper =
		cover === "balcony" || cover === "gallery"
			? "balcony"
			: trade.door === "barn"
				? "loft"
				: "windows";
	let tops = trade.door === "barn" ? 3.3 : 2.95;
	for (let k = 1; k < floors; k++) {
		upperFloor(
			out,
			within(f, [0, STOREY * (k - 1), 0]),
			half,
			k === 1 ? upper : "windows",
			looks,
			behind,
			chance,
		);
		tops = GROUND + STOREY * (k - 1) + (upper === "loft" ? 2.8 : 2.6);
	}
	overEaves(out, f, shape, half, eaves, rim, looks);
	const edge = rim[0]![1];
	for (const side of [-1, 1])
		board(
			out,
			f,
			[side * half - 0.07, 0, -0.1],
			[side * half + 0.07, edge, 0.05],
			trim,
			{ but: "bd" },
		);
	sides(out, f, { half, deep, eaves, ridge, left, right }, looks, chance);
	const covers: Of = {
		stuff: "shingle",
		tint: toned([0.42, 0.37, 0.31], 0.9 + 0.2 * chance()),
		seed: Math.floor(chance() * 256),
	};
	const out_ = shape === "gable" ? 0.42 : -0.14;
	const laps = [left ? 0.32 : 0, right ? 0.32 : 0] as const;
	gabled(out, f, {
		half,
		laps,
		eaves,
		ridge,
		from: out_,
		to: -deep - 0.32,
		covers,
		under: rough,
	});
	const pitch = (ridge - eaves) / half;
	if (shape === "gable") {
		for (const [side, lap] of [
			[-1, laps[0]],
			[1, laps[1]],
		] as const)
			bar(
				out,
				f,
				[side * (half + lap), eaves - lap * pitch - 0.07, out_],
				[0, ridge - 0.07, out_],
				0.05,
				0.2,
				trim,
			);
		// The beam that hay is drawn up with.
		if (upper === "loft" && floors > 1)
			bar(
				out,
				f,
				[0, ridge - 0.3, 0],
				[0, ridge - 0.3, 1.25],
				0.13,
				0.16,
				rough,
			);
	}
	pipe(out, f, { half, deep, eaves, ridge }, trade.door === "barn", chance);
	if (cover !== "none")
		porch(out, f, {
			kind: cover,
			half,
			walk,
			looks,
			covers,
			ends: { left, right },
			crossed: chance() < 0.5,
		});
	// Its foot, and a step before the door where no boards are laid.
	board(out, f, [-half, -UP, -0.1], [half, 0, 0.012], rough, { but: "bd" });
	if (!walk) {
		const way = trade.door === "barn" ? 1.7 : 1.1;
		board(out, f, [-way, -UP, 0], [way, -UP / 2, 0.34], rough, { but: "bd" });
	}

	const signs: SignPut[] = [];
	if (words) {
		const look = pick(boards, chance);
		const low = Math.max(tops + 0.2, hiddenBy(cover, walk));
		const own =
			((front.behind &&
				cover === "shed" &&
				onEdge(out, f, words, look, half, walk, rough)) ||
				boardOn(
					words,
					look,
					rim,
					half,
					low,
					shape === "gable" ? 0.16 : FRIEZE,
				)) ??
			// (Where a porch hides too much of the wall it may be a little behind that.)
			boardOn(words, look, rim, half, tops + 0.12, 0.16);
		if (own) signs.push(own);
		if (trade.hangs && cover !== "none") {
			const first = postsOf(wide);
			const x = first[first.length / 2]! + 0.02;
			signs.push(hanging(words.split(" ")[0]!, look, x, 2.62, walk));
		}
	}
	signs.push(
		...dressed(out, f, {
			trade: name,
			words,
			half,
			porch: cover,
			walk,
			holes,
			shows,
			chance: randomOf(seed, 7),
		}),
	);
	return {
		shape: out,
		...behind,
		eaves: edge + UP,
		high: Math.max(...rim.map(([, y]) => y), ridge) + 0.1 + UP,
		signs: signs.map((it) => lifted(it, UP)),
	};
}
/** Its board on the edge of the roof over the way, with a stay behind either end. */
function onEdge(
	out: Built,
	f: Frame,
	words: string,
	look: Lettering,
	half: number,
	walk: number,
	of: Of,
): SignPut {
	const z = walk + 0.06;
	const it = standing(words, look, half, roofEdge(walk) + 0.03, z);
	const top = it.at[1] + it.high * 0.3;
	for (const side of [-1, 1]) {
		const x = side * (it.wide / 2 - 0.25);
		const foot = roofEdge(walk) + 0.03;
		bar(out, f, [x, foot - 0.02, z - 0.04], [x, top, z - 0.04], 0.07, 0.05, of);
		bar(out, f, [x, foot + 0.12, z - 0.75], [x, top, z - 0.05], 0.05, 0.05, of);
	}
	return it;
}
const lifted = (it: SignPut, by: number): SignPut => ({
	...it,
	at: [it.at[0], it.at[1] + by, it.at[2]] satisfies V,
});

/** What it is painted with, and how much of that is left. */
function looksOf(
	trade: Trade,
	{ paint, worn = 0.4 }: Partial<Front>,
	seed: number,
	chance: Chance,
): Looks {
	// (No two have been painted in the same year, and one in five never has been; but in a town where all is new, all have.)
	const bare = !trade.wall && chance() < Math.min(0.2, worn);
	const gone = bare
		? 1
		: Math.min(1, Math.max(0, worn * (0.7 + 0.6 * chance())));
	const own =
		paints[(paint ?? Math.floor(chance() * paints.length)) % paints.length]!;
	const edge = pick(bare || trade.wall === "rough" ? woods : trims, chance);
	const faded = (tint: Rgb, by: number): Rgb => [
		mix(tint[0], GREY[0], by),
		mix(tint[1], GREY[1], by),
		mix(tint[2], GREY[2], by),
	];
	const raw = 0.2 + 0.6 * worn * (0.6 + 0.8 * chance());
	const rough: Of = {
		stuff: "old-boards",
		tint: faded(RAW, Math.min(1, raw)),
		seed: (seed * 7 + 9) % 256,
	};
	const wall: Of =
		trade.wall === "brick"
			? {
					stuff: "brick",
					tint: toned([0.52, 0.38, 0.32], 0.92 + 0.16 * chance()),
					seed: seed % 256,
				}
			: trade.wall === "rough"
				? { ...rough, tint: toned(rough.tint, 0.94) }
				: {
						stuff: "old-siding",
						tint: faded(own, 0.25 * gone),
						seed: Math.round(255 * gone),
					};
	return {
		wall,
		trim: {
			stuff: "old-paint",
			tint: faded(edge, 0.3 * gone),
			seed: Math.round(200 * gone),
		},
		rough,
		frame: faded(edge, 0.25 * gone),
	};
}

/** Its two long walls and its back, of the cheapest boards. */
function sides(
	out: Built,
	f: Frame,
	{
		half,
		deep,
		eaves,
		ridge,
		left,
		right,
	}: {
		half: number;
		deep: number;
		eaves: number;
		ridge: number;
		left: boolean;
		right: boolean;
	},
	{ rough, frame, trim }: Looks,
	chance: Chance,
) {
	for (const [shown, side] of [
		[left, -1],
		[right, 1],
	] as const) {
		if (!shown) continue;
		const at = within(
			f,
			[side * half, 0, side > 0 ? 0 : -deep],
			(side * Math.PI) / 2,
		);
		const holes: Hole[] = [];
		const many = Math.floor(deep / 4);
		for (let k = 0; k < many; k++) {
			if (chance() < 0.45) continue;
			holes.push({
				x: (deep * (k + 0.5)) / many,
				y: 1,
				wide: 0.85,
				high: 1.35,
				head: "flat",
			});
		}
		for (const hole of holes)
			windowIn(
				out,
				at,
				hole,
				{
					deep: 0.06,
					wall: rough,
					frame,
					panes: [2, 2],
					round: { ...trim, wide: 0.09, out: 0.03 },
				},
				chance,
			);
		walled(out, at, [0, deep], [-UP, eaves], holes, rough);
	}
	const back: P[] = [
		[-half, -UP],
		[half, -UP],
		[half, eaves],
		[0, ridge],
		[-half, eaves],
	];
	sheet(out, within(f, [0, 0, -deep], Math.PI), back, [], 0, rough);
}
/** The pipe of its stove, through the roof; a chimney of brick where there is a forge. */
function pipe(
	out: Built,
	f: Frame,
	{
		half,
		deep,
		eaves,
		ridge,
	}: { half: number; deep: number; eaves: number; ridge: number },
	forge: boolean,
	chance: Chance,
) {
	const x = (chance() < 0.5 ? -1 : 1) * half * 0.35;
	const z = -deep * (0.45 + 0.35 * chance());
	const foot = ridge - ((ridge - eaves) * Math.abs(x)) / half - 0.25;
	if (forge) {
		board(
			out,
			f,
			[x - 0.35, foot, z - 0.35],
			[x + 0.35, ridge + 0.75, z + 0.35],
			{ stuff: "brick", tint: [0.42, 0.31, 0.27], seed: 6 },
			{ but: "d", laid: true },
		);
		return;
	}
	const top = ridge + 0.7 - foot;
	turned(
		out,
		f,
		[x, foot, z],
		[
			[0.1, 0],
			[0.1, top],
			[0.2, top + 0.05],
			[0.02, top + 0.2],
		],
		{ stuff: "rusty", tint: [0.3, 0.29, 0.28], seed: 120 },
		7,
	);
}
