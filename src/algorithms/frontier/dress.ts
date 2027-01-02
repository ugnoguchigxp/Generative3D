/**
 * What hangs on the front of a house and under its porch, and says from afar who lives there: lanterns, bills, the pole of a
 * barber, tools and pans for sale, a horse's collar. None of it stands on the boards: what does is asked for by itself (./wares.ts).
 */
import type { Hole } from "../house/openings";
import {
	bar,
	board,
	type Built,
	type Frame,
	type Of,
	quad,
	type Rgb,
	within,
} from "../house/pieces";
import type { V } from "../vector";
import {
	lathe,
	BRASS,
	bucket,
	type Chance,
	IRON,
	lantern,
	LEATHER,
	lines,
	PAPER,
	pick,
	ring,
	rod,
	TIN,
	WOOD,
} from "./goods";
import { ceilingOf, IN, postsOf } from "./porch";
import type { SignPut } from "./signs";
import type { Show } from "./furniture";
import type { PorchKind, TradeName } from "./trades";

type Front = {
	trade: TradeName;
	words: string;
	half: number;
	porch: PorchKind;
	walk: number;
	holes: readonly Hole[];
	shows: readonly Show[];
	chance: Chance;
};

/** Where a house has its lanterns: under the beam of its porch to either side of the door, or on the wall by it. */
export function lanternsOf(
	trade: TradeName | undefined,
	wide: number,
	porch: PorchKind,
	walk: number,
): V[] {
	if (!trade) return [];
	const two = ["saloon", "hotel", "bank", "livery"].includes(trade);
	if (porch === "none") {
		const x = trade === "smithy" || trade === "livery" ? 1.95 : 1.12;
		return [-1, 1].slice(two ? 0 : 1).map((side): V => [side * x, 2.62, 0.3]);
	}
	const posts = postsOf(wide);
	const x = posts[posts.length / 2]!;
	const at = Math.max(0.55, Math.min(x - 0.35, 1.15));
	return [-1, 1]
		.slice(two ? 0 : 1)
		.map((side): V => [side * at, ceilingOf(porch) - 0.02, walk - IN]);
}

/** What is painted on the panes, for who goes by. */
const onGlass: Partial<Record<TradeName, readonly string[]>> = {
	saloon: ["BEER", "WHISKEY"],
	hotel: ["ROOMS", "MEALS"],
	store: ["HATS & BOOTS", "TOBACCO", "FLOUR"],
	bank: ["LOANS", "SAVINGS"],
	barber: ["SHAVES", "BATHS"],
};
const byWords: Readonly<Record<string, readonly string[]>> = {
	"LAND OFFICE": ["DEEDS", "CLAIMS"],
	"ASSAY OFFICE": ["GOLD", "SILVER"],
	TELEGRAPH: ["MESSAGES", "MAIL"],
	GAZETTE: ["NEWS", "PRINTING"],
};
const GILT: Rgb = [0.79, 0.66, 0.38];
const INK: Rgb = [0.24, 0.18, 0.14];

/** Words by themselves, on whatever is behind them. */
const bare = (
	words: string,
	at: V,
	letters: number,
	wide: number,
	ink: Rgb,
): SignPut => ({
	words,
	at,
	turn: 0,
	wide,
	high: letters,
	letters,
	look: { board: ink, ink },
	bare: true,
});

/** Hangs all of it, and answers with what is to be written there. */
export function dressed(out: Built, f: Frame, it: Front): SignPut[] {
	const { trade, words, half, porch, walk, shows, chance } = it;
	const notes: SignPut[] = [];
	for (const [x, y, z] of lanternsOf(trade, 2 * half, porch, walk)) {
		if (porch === "none") {
			bar(out, f, [x, y, 0], [x, y, z + 0.04], 0.025, 0.03, IRON);
			bar(
				out,
				f,
				[x, y - 0.22, 0],
				[x, y - 0.01, z * 0.75],
				0.018,
				0.018,
				IRON,
				[1, 0, 0],
			);
		}
		lantern(out, f, [x, y, z]);
	}
	const said = onGlass[trade] ?? byWords[words] ?? [];
	for (const [k, { x, y, wide }] of shows.entries()) {
		const word = said[k % Math.max(1, said.length)];
		if (!word || (shows.length > 2 && k % 2)) continue;
		const high = Math.min(0.2, (wide - 0.2) / (0.86 * word.length));
		// (Edged with black, as gilt on glass is: or one could not read it before a room that is lit.)
		for (const [ink, [dx, dy, dz]] of [
			[INK, [0.04, -0.045, -0.006]],
			[INK, [-0.035, 0.035, -0.006]],
			[GILT, [0, 0, 0]],
		] as const)
			notes.push(
				bare(
					word,
					[x + dx * high, y + 1.3 + dy * high, -0.058 + dz],
					high,
					wide - 0.1,
					ink,
				),
			);
	}
	const free = wallsOf(it);
	fronts[trade]?.(out, f, it, free, notes);
	// Bills, on whatever wall is still free.
	for (const at of free.filter((w) => !w.used && w.to - w.from > 0.36)) {
		if (chance() > (trade === "sheriff" ? 0.95 : 0.4)) continue;
		const x = (at.from + at.to) / 2;
		if (trade === "sheriff" || chance() < 0.4)
			notes.push(...wanted(out, f, [x, 1.32 + 0.12 * chance(), 0.02], chance));
		else notes.push(...bill(out, f, [x, 1.35 + 0.15 * chance(), 0.02], chance));
	}
	return notes;
}
type Wall = { from: number; to: number; used?: true };
/** Where there is wall between its door, its windows and its corners at the height of one's eyes. */
function wallsOf({ half, holes }: Pick<Front, "half" | "holes">): Wall[] {
	const all = holes.toSorted((a, b) => a.x - b.x);
	const walls: Wall[] = [];
	let from = -half + 0.12;
	for (const { x, wide } of all) {
		const to = x - wide / 2 - 0.13;
		if (to - from > 0.12) walls.push({ from, to });
		from = x + wide / 2 + 0.13;
	}
	if (half - 0.12 - from > 0.12) walls.push({ from, to: half - 0.12 });
	return walls;
}
/** The piece of wall nearest to the door on one side, and nobody else's from then on. */
function takes(walls: Wall[], side: number, least: number) {
	const own = walls
		.filter(
			(it) =>
				!it.used &&
				it.to - it.from >= least &&
				Math.sign(it.from + it.to) === side,
		)
		.toSorted((a, b) => Math.abs(a.from + a.to) - Math.abs(b.from + b.to))[0];
	if (own) own.used = true;
	return own && (own.from + own.to) / 2;
}

/** Somebody who is looked for: nobody that there ever was, with a hat over the eyes. */
function wanted(out: Built, f: Frame, [x, y, z]: V, chance: Chance): SignPut[] {
	const own = within(f, [x, y, z]);
	const ink: Of = { stuff: "paint", tint: INK, seed: 3 };
	board(out, own, [-0.17, 0, 0], [0.17, 0.48, 0.006], PAPER, { but: "b" });
	const face: Of = { ...ink, tint: [0.6, 0.53, 0.4] };
	board(out, own, [-0.1, 0.14, 0.006], [0.1, 0.36, 0.008], face, { but: "b" });
	const mark = (four: readonly (readonly [number, number])[], tint = INK) =>
		quad(
			out,
			own,
			four.map(([a, b]): V => [a, b, 0.0095]) as unknown as readonly [
				V,
				V,
				V,
				V,
			],
			{ ...ink, tint },
		);
	const broad = 0.075 + 0.015 * chance();
	mark([
		[-0.08, 0.14],
		[0.08, 0.14],
		[0.035, 0.2],
		[-0.035, 0.2],
	]);
	mark(
		[
			[-0.032, 0.195],
			[0.032, 0.195],
			[0.036, 0.285],
			[-0.036, 0.285],
		],
		[0.38, 0.29, 0.21],
	);
	mark(
		[
			[-0.034, 0.195],
			[0.034, 0.195],
			[0.036, 0.222],
			[-0.036, 0.222],
		],
		[0.3, 0.23, 0.18],
	);
	mark([
		[-broad, 0.276],
		[broad, 0.276],
		[broad * 0.8, 0.29],
		[-broad * 0.8, 0.29],
	]);
	mark([
		[-0.042, 0.29],
		[0.042, 0.29],
		[0.034, 0.335],
		[-0.034, 0.335],
	]);
	lines(out, own, [-0.12, 0.12], 0.05, 0.0085, [0.008, 0.008], ink);
	return [
		bare("WANTED", [x, y + 0.42, z + 0.01], 0.05, 0.31, INK),
		bare(
			pick(["$500", "$200", "$1000"], chance),
			[x, y + 0.092, z + 0.01],
			0.045,
			0.24,
			INK,
		),
	];
}
function bill(out: Built, f: Frame, [x, y, z]: V, chance: Chance): SignPut[] {
	const [wide, high] = [0.28 + 0.06 * chance(), 0.4 + 0.1 * chance()];
	const own = within(f, [x, y, z], 0);
	const tint = pick(
		[PAPER.tint, [0.66, 0.55, 0.38], [0.6, 0.58, 0.5]] as const,
		chance,
	);
	board(
		out,
		own,
		[-wide / 2, 0, 0],
		[wide / 2, high, 0.006],
		{ ...PAPER, tint },
		{ but: "b" },
	);
	lines(
		out,
		own,
		[-wide * 0.36, wide * 0.36],
		high - 0.1,
		0.0085,
		[0.012, 0.012, 0.05, 0.012, 0.012, 0.012],
		{ stuff: "paint", tint: [0.33, 0.27, 0.22], seed: 5 },
	);
	return [
		bare(
			pick(["AUCTION", "DANCE", "CATTLE", "NOTICE"], chance),
			[x, y + high - 0.055, z + 0.01],
			0.04,
			wide - 0.04,
			INK,
		),
	];
}
/** The pole of a barber, its stripes going round it. */
function pole(out: Built, f: Frame, at: V) {
	const own = within(f, at);
	const colours: readonly Rgb[] = [
		[0.68, 0.64, 0.56],
		[0.5, 0.24, 0.21],
		[0.68, 0.64, 0.56],
		[0.28, 0.33, 0.41],
	];
	const [sides, rows, r, high] = [12, 14, 0.075, 0.92];
	const on = (k: number, row: number): V => {
		const a = ((k % sides) / sides) * 2 * Math.PI;
		return [Math.cos(a) * r, (row / rows) * high, Math.sin(a) * r];
	};
	for (let row = 0; row < rows; row++)
		for (let k = 0; k < sides; k++) {
			// (Four corners of it lean, so that a stripe has no steps.)
			const of: Of = {
				stuff: "paint",
				tint: colours[Math.floor(((k + row) % sides) / 3)]!,
				seed: 3,
			};
			quad(
				out,
				own,
				[
					on(k + 1, row),
					on(k, row),
					on(k + sides - 1, row + 1),
					on(k, row + 1),
				],
				of,
			);
		}
	for (const [y, turn] of [
		[0, -1],
		[high, 1],
	] as const)
		lathe(
			out,
			own,
			[0, turn < 0 ? -0.16 : y, 0],
			turn < 0
				? [
						[0.001, 0],
						[0.06, 0.05],
						[0.055, 0.1],
						[0.095, 0.12],
						[0.095, 0.16],
					]
				: [
						[0.095, 0],
						[0.095, 0.04],
						[0.05, 0.06],
						[0.065, 0.12],
						[0.001, 0.18],
					],
			BRASS,
			10,
		);
	for (const y of [0.02, high - 0.02])
		bar(out, own, [0, y, 0], [0, y, -at[2]], 0.03, 0.03, IRON);
}
/** The skull of a steer, with its horns. */
function skull(out: Built, f: Frame, at: V, wide = 0.62) {
	const own = within(f, at);
	const bone: Of = { stuff: "plaster", tint: [0.7, 0.65, 0.54], seed: 8 };
	lathe(
		out,
		own,
		[0, -0.36, 0.05],
		[
			[0.045, 0],
			[0.055, 0.06],
			[0.05, 0.2],
			[0.1, 0.34],
			[0.07, 0.42],
			[0.001, 0.44],
		],
		bone,
		8,
	);
	for (const side of [-1, 1]) {
		const points: V[] = [
			[side * 0.07, 0, 0.05],
			[side * wide * 0.5, 0.05, 0.08],
			[side * wide * 0.8, 0.02, 0.14],
			[side * wide, 0.18, 0.16],
		];
		for (let i = 1; i < points.length; i++)
			rod(
				out,
				own,
				points[i - 1]!,
				points[i]!,
				0.036 - 0.008 * i,
				{ ...bone, tint: i > 2 ? [0.3, 0.25, 0.2] : [0.56, 0.48, 0.37] },
				{ sides: 6 },
			);
		rod(
			out,
			own,
			[side * 0.05, -0.06, 0.12],
			[side * 0.05, -0.06, 0.128 + 0.02],
			0.026,
			{ stuff: "dark", tint: [0.1, 0.09, 0.08] },
			{ sides: 6, caps: true },
		);
	}
}
/** What draws a wagon, on its peg. */
function harness(out: Built, f: Frame, [x, y, z]: V) {
	bar(out, f, [x, y, 0], [x, y + 0.03, z + 0.12], 0.03, 0.03, WOOD);
	for (const [k, drop] of [0.6, 0.72, 0.5].entries()) {
		const d = (k - 1) * 0.05;
		for (const side of [-0.07, 0.07])
			rod(
				out,
				f,
				[x + d + side * 0.4, y + 0.02, z + 0.03 * k],
				[x + d + side, y - drop, z + 0.02 * k],
				0.012,
				LEATHER,
				{ sides: 4 },
			);
		ring(
			out,
			f,
			[x + d, y - drop, z + 0.02 * k],
			[0, 0, 1],
			0.07,
			0.012,
			k === 1 ? IRON : LEATHER,
			{ sides: 7, from: Math.PI, to: 2 * Math.PI },
		);
	}
}
/** Cloth in the old colours, gathered to a half round under a rail. */
function bunting(out: Built, f: Frame, [x, y, z]: V, wide: number) {
	const sides = 12;
	const rows: readonly (readonly [number, Rgb])[] = [
		[0.38, [0.27, 0.31, 0.39]],
		[0.7, [0.68, 0.64, 0.56]],
		[1, [0.47, 0.24, 0.21]],
	];
	for (let k = 0; k < sides; k++) {
		const at = (n: number, t: number): V => {
			const a = Math.PI * (1 + n / sides);
			return [
				x + (Math.cos(a) * wide * t) / 2,
				y + Math.sin(a) * wide * 0.42 * t,
				z + 0.035 * (n % 2) * t,
			];
		};
		let from = 0.02;
		for (const [to, tint] of rows) {
			const of: Of = { stuff: "plaster", tint, seed: 70 };
			quad(
				out,
				f,
				[at(k, to), at(k + 1, to), at(k + 1, from), at(k, from)],
				of,
			);
			quad(
				out,
				f,
				[at(k + 1, to), at(k, to), at(k, from), at(k + 1, from)],
				of,
			);
			from = to;
		}
	}
}

/** What each has besides, on its walls and under its beam. */
const fronts: Partial<
	Record<
		TradeName,
		(out: Built, f: Frame, it: Front, walls: Wall[], notes: SignPut[]) => void
	>
> = {
	store(out, f, { half, porch, walk, chance }) {
		if (porch !== "none") {
			const posts = postsOf(2 * half);
			const [y, z] = [ceilingOf(porch) - 0.02, walk - IN];
			for (let k = 1; k < posts.length; k++) {
				// (Not over the way in: there one goes under the lantern.)
				if (k === posts.length / 2) continue;
				const [a, b] = [posts[k - 1]! + 0.5, posts[k]! - 0.45];
				for (let x = a; x <= b; x += 0.36) {
					const kind = chance();
					rod(out, f, [x, y, z], [x, y - 0.1, z], 0.005, IRON, { sides: 4 });
					if (kind < 0.36) bucket(out, f, [x, y - 0.46, z], TIN, 0.12);
					else if (kind < 0.6)
						for (const d of [0, 1])
							ring(
								out,
								f,
								[x, y - 0.25, z + 0.03 * d],
								[0.2, 0, 1],
								0.15,
								0.015,
								{ stuff: "straw", tint: [0.55, 0.45, 0.3], seed: 3 },
								{ sides: 9 },
							);
					else if (kind < 0.85) {
						rod(out, f, [x, y - 0.1, z], [x, y - 0.24, z], 0.011, IRON, {
							sides: 4,
						});
						rod(
							out,
							f,
							[x, y - 0.37, z - 0.018],
							[x, y - 0.37, z + 0.018],
							0.13,
							IRON,
							{ sides: 10, caps: true },
						);
					}
				}
			}
		}
	},
	saloon(out, f, { half, porch, walk }) {
		skull(out, f, [0, 3.12, 0.04], porch === "none" ? 0.7 : 0.6);
		if (half > 5) swags(out, f, half, porch, walk);
	},
	hotel(out, f, { half, porch, walk }) {
		swags(out, f, half, porch, walk);
	},
	barber(out, f, _, walls) {
		const x = takes(walls, -1, 0.12) ?? -1.05;
		pole(out, f, [x, 1.25, 0.2]);
	},
	smithy(out, f, { half }) {
		// The shoe over the door, its ends up: or the luck would run out.
		ring(out, f, [0, 3.36, 0.03], [0, 0, 1], 0.17, 0.028, IRON, {
			sides: 9,
			from: Math.PI - 0.55,
			to: 2 * Math.PI + 0.55,
		});
		if (half > 5) skull(out, f, [half - 1.2, 2.5, 0.04]);
	},
	livery(out, f, _, walls) {
		for (const side of [-1, 1]) {
			const x = takes(walls, side, 0.7);
			if (x === undefined) continue;
			harness(out, f, [x - 0.3, 2.1, 0.05]);
			harness(out, f, [x + 0.25, 2.06, 0.05]);
		}
		skull(out, f, [0, 3.62, 0.04], 0.75);
	},
	sheriff(out, f, _, walls, notes) {
		// A board of its own for the bills.
		const at = walls
			.filter((w) => w.to - w.from > 0.7)
			.toSorted((a, b) => b.to - b.from - (a.to - a.from))[0];
		if (!at) return;
		at.used = true;
		const wide = Math.min(1.2, at.to - at.from - 0.08);
		const x = (at.from + at.to) / 2;
		board(out, f, [x - wide / 2, 1.12, 0], [x + wide / 2, 2.02, 0.03], WOOD, {
			but: "b",
			laid: true,
		});
		const many = Math.max(1, Math.floor(wide / 0.4));
		for (let k = 0; k < many; k++)
			notes.push(
				...wanted(
					out,
					f,
					[x + (k - (many - 1) / 2) * 0.4, 1.3 + 0.08 * (k % 2), 0.032],
					() => (k * 0.37 + 0.2) % 1,
				),
			);
	},
};
/** Between the posts of a balcony. */
function swags(
	out: Built,
	f: Frame,
	half: number,
	porch: PorchKind,
	walk: number,
) {
	if (porch !== "balcony" && porch !== "gallery") return;
	const posts = postsOf(2 * half);
	for (let k = 1; k < posts.length; k++) {
		const [a, b] = [posts[k - 1]!, posts[k]!];
		bunting(
			out,
			f,
			[(a + b) / 2, ceilingOf(porch) + 1.28, walk - IN + 0.07],
			Math.min(1.7, b - a - 0.4),
		);
	}
}
