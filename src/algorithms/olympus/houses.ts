/** The hall of each god's house, on its ground. */
import {
	type Built,
	type Frame,
	frame,
	type P,
	type Rgb,
	within,
} from "../house/pieces";
import { landmark } from "../landmark";
import { type Order, orderOf } from "../landmark/columns";
import { joined } from "../house/pieces";
import { stuffs } from "../house/stuffs";
import { lies, stands, type Yard } from "./yard";
import { paintedBeams, paintedGable, paintedWall } from "./paint";
import { type HouseName, houseOf, type Plan } from "./plan";

/** What each hall is, by ../landmark. (Zeus' and Hephaestus' are made in ./hall.ts, for one goes into them.) */
const halls = {
	hera: { order: "ionic", columns: 6, flank: 11, high: 8 },
	poseidon: { order: "doric", columns: 6, flank: 11, high: 6 },
	artemis: { order: "ionic", columns: 4, flank: 8, high: 6.5 },
	apollo: { order: "corinthian", columns: 6, flank: 11, high: 7.5 },
	demeter: {
		order: "doric",
		columns: 4,
		flank: 7,
		high: 5,
		stone: "limestone",
	},
	dionysus: { order: "ionic", columns: 4, flank: 6, high: 5.5 },
	ares: { order: "doric", columns: 4, flank: 7, high: 6.5, stone: "sandstone" },
	athena: { order: "ionic", columns: 4, flank: 6, high: 7 },
	hermes: { order: "ionic", columns: 4, flank: 4, high: 4.5 },
} as const;
/** How far the colours of a hall's stone are brought back towards grey. */
const greyer: Partial<Record<HouseName, number>> = {
	ares: 0.45,
	demeter: 0.25,
};

const [tiles, round] = [
	stuffs.indexOf("flat-tile") / 255,
	stuffs.indexOf("clay") / 255,
];
/** Round tiles in the house's own colour, instead of the pale flat ones. */
function tiled({ dyes: { roof } }: Yard, { tint, look }: Built) {
	for (let i = 0; i < look.length; i += 3) {
		if (Math.abs(look[i]! - tiles) > 1e-6) continue;
		look[i] = round;
		for (let k = 0; k < 3; k++) tint[i + k] = roof[k]!;
	}
}
/** The colours on it, laid over what ../landmark/temple.ts has built; `front`: how far before the columns' middles its walls begin. */
function painted(
	yard: Yard,
	f: Frame,
	order: Order,
	d: number,
	[w, l]: P,
	high: number,
	apart: number,
	floor: number,
) {
	const far = d * (order === "doric" ? 0.5 : 0.58);
	const half = d * 0.43;
	const top = high + orderOf[order].over * d;
	for (const turn of [0, 1, 2, 3]) {
		const front = turn % 2 === 0;
		const side = within(
			f,
			[
				turn === 1 ? w : turn === 3 ? -w : 0,
				floor,
				turn === 0 ? l : turn === 2 ? -l : 0,
			],
			(turn * Math.PI) / 2,
		);
		const run = front ? w : l;
		paintedBeams(
			yard,
			side,
			order,
			d,
			[-run, run],
			high,
			apart,
			{
				under: half + (order === "doric" ? d * 0.06 : 0),
				edge: half + far + d * 0.05,
				past: half,
			},
			!front,
		);
		if (front)
			paintedGable(
				yard,
				within(f, [0, floor, 0], (turn * Math.PI) / 2),
				[0, top, l + half + far - d * 0.55],
				(w + half + far) * 2,
				(w + half + far) * 0.27,
			);
	}
}

/** The middle of a house's hall, on its floor, looking out over its court. */
export function hallFrame(plan: Plan, name: HouseName): Frame {
	const { at } = houseOf(name);
	const { y, turn } = plan.grounds.get(name)!;
	return frame([at[0], y, at[1]], turn);
}
export function house(
	yard: Yard,
	plan: Plan,
	name: keyof typeof halls | "aphrodite",
	seed: number,
	ruin: number,
) {
	const f = hallFrame(plan, name);
	const detail = yard.detail as 0 | 1 | 2;
	if (name === "aphrodite") {
		const made = landmark(
			"roman-temple",
			{
				order: "corinthian",
				columns: 4,
				porch: 2,
				flank: 3,
				high: 6,
				podium: 1,
				ruin,
			},
			seed,
			detail,
		);
		tiled(yard, made.shape);
		joined(yard.out, f, made.shape);
		if (!ruin) {
			const d = 6 / orderOf.corinthian.high;
			const apart = 2.5 * d;
			const [w, l] = [1.5 * apart, 2 * apart];
			painted(yard, f, "corinthian", d, [w, l], 6, apart, 1);
			const [at, from] = [w + d * 0.375, l - 2 * apart];
			for (const side of [1, -1])
				paintedWall(
					yard,
					within(f, [side * at, 1, (from - l) / 2], (side * Math.PI) / 2),
					[-(l + from) / 2, (l + from) / 2],
					6,
				);
		}
		// (Its stair is a little steeper than others: one looks up at it from its foot.)
		stands(yard, f, [0, 0], [made.size[0] / 2 - 0.1, made.size[2] / 2 - 0.1]);
		return;
	}
	const form = halls[name];
	const { shape } = landmark("greek-temple", { ...form, ruin }, seed, detail);
	const back = greyer[name] ?? 0;
	if (back)
		for (let i = 0; i < shape.tint.length; i += 3) {
			const [r, g, b] = shape.tint.slice(i, i + 3) as unknown as Rgb;
			const mean = (r + g + b) / 3;
			[r, g, b].forEach((c, k) => (shape.tint[i + k] = c + (mean - c) * back));
		}
	tiled(yard, shape);
	joined(yard.out, f, shape);
	// How ../landmark/temple.ts lays its floor and its walls.
	const d = form.high / orderOf[form.order].high;
	const apart = 2.5 * d;
	const rise = Math.max(0.16, d * 0.24);
	const [w, l] = [
		((form.columns - 1) * apart) / 2,
		((form.flank - 1) * apart) / 2,
	];
	for (let i = 0; i < 3; i++) {
		const by = d * 0.72 + (2 - i) * rise * 1.15;
		lies(yard, f, [0, 0], [w + by, l + by], (i + 1) * rise);
	}
	const half = Math.max(
		apart * 0.55,
		w - apart * (form.columns > 4 ? 1 : 0.85),
	);
	const from = l - apart * (form.flank > form.columns + 1 ? 1.35 : 1);
	stands(yard, f, [0, 0], [half + d * 0.31, from + d * 0.31]);
	if (!ruin) {
		painted(yard, f, form.order, d, [w, l], form.high, apart, rise * 3);
		const porch = Math.min(apart * 1.1, from * 0.42);
		const tall = form.high * 0.985;
		const thick = d * 0.62;
		for (const side of [1, -1])
			paintedWall(
				yard,
				within(
					f,
					[side * (half + thick / 2), rise * 3, 0],
					(side * Math.PI) / 2,
				),
				[-from, from],
				tall,
			);
		const inside = half - thick / 2;
		const door = Math.min(half * 0.72, tall * 0.34) / 2 + d * 0.2;
		for (const turn of [0, Math.PI]) {
			const wall = within(
				f,
				[0, rise * 3, Math.cos(turn) * (from - porch + thick / 2)],
				turn,
			);
			if (turn) paintedWall(yard, wall, [-inside, inside], tall);
			else
				for (const run of [
					[-inside, -door],
					[door, inside],
				] as const)
					paintedWall(yard, wall, run, tall);
		}
	}
	const on = within(f, [0, rise * 3, 0]);
	for (let i = 0; i < form.columns; i++)
		for (let k = 0; k < form.flank; k++)
			if (!i || !k || i === form.columns - 1 || k === form.flank - 1)
				stands(yard, on, [i * apart - w, k * apart - l], [d * 0.5, d * 0.5]);
}
