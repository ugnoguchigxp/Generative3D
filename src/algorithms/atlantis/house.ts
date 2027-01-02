/**
 * A house on the rings: heavy stones that lean back, deep openings framed in pale stone, a flat roof with a garden and a cistern
 * on it, and water that comes down a groove in a pier of its front to a basin by the door. Its front stands along x at z = 0
 * and looks along +z; it goes back from there.
 */
import { bar, board, quad, toned, within } from "../house/pieces";
import type { V } from "../vector";
import {
	awning,
	banner,
	bracket,
	colours,
	curtain,
	display,
	dyed,
	hanging,
	heap,
	pot,
	shelves,
	strip,
	type Trade,
} from "./goods";
import {
	BACK,
	BLACK,
	block,
	type Built,
	bush,
	type Chance,
	cloth,
	cut,
	dark,
	flat,
	type Frame,
	FRONT,
	LEFT,
	RIGHT,
	type Hole,
	metal,
	opening,
	type Of,
	type P,
	pane,
	pierced,
	raised,
	type Rgb,
	rim,
	risen,
	type Side,
	sideOf,
	sign,
	slabs,
	smooth,
	timber,
	trailing,
	WHITE,
	waves,
	wider,
} from "./kit";

/** How much of a house one sees: 0 its shape from afar, 1 its openings, 2 all that is in them. */
export type Detail = 0 | 1 | 2;
export type Style = {
	/** Its walls below and above, and what its edges are bound with; nothing for stone alone. */
	low: Rgb;
	high: Rgb;
	band?: Rgb;
	/** How much grows on it, and how much water comes down: 1 as usual. */
	green: number;
	flow: number;
	detail: Detail;
};
export type HouseAsk = Style & {
	w: number;
	d: number;
	/** What is built on its lower floor: a storey all over, one over a part of it, or a tower at a side. */
	form: 0 | 1 | 2;
	/** Which side comes first, -1 or 1. */
	hand: 1 | -1;
	trades: readonly Trade[];
	/** Whether what stands beside it leaves its left and its right side open to be seen. */
	free: readonly [left: boolean, right: boolean];
};
/** How high a lower floor is up to its cornice, and one over it. */
export const LOW = 3.62;
const HIGH = 2.95;
const LEAN = 0.09;
const WATER: Rgb = [0.52, 0.6, 0.59];
/** Water by how it moves: 0 it stands, 1 it runs along its grain, 2 it falls, 3 it is churned up. */
export const water = (how: 0 | 1 | 2 | 3): Of => ({
	stuff: "water",
	tint: WATER,
	seed: how,
});
const soil: Of = { stuff: "earth", tint: [0.25, 0.21, 0.165] };

/** Boards of stone round an edge: from what it stands on, out, up, a strip of metal and in again. Answers how high it ends. */
export function cornice(
	out: Built,
	f: Frame,
	line: readonly P[],
	y: number,
	{ low, high, band, detail }: Style,
	{ proud = 0.24, lid }: { proud?: number; lid?: Of } = {},
) {
	const pale = cut(high, 3);
	risen(
		out,
		f,
		line,
		[
			[0, y],
			[proud, y + 0.1, pale],
			[proud, y + 0.3, pale],
			[proud + 0.05, y + 0.31, pale],
			[proud + 0.05, y + 0.38, band ? metal(band) : pale],
			[proud - 0.05, y + 0.42, pale],
			[-0.02, y + 0.42, pale],
		],
		{ lid },
	);
	if (detail < 1) return y + 0.42;
	// Under it the ends of the slabs that the floor lies on.
	line.forEach((a, k) => {
		const b = line[(k + 1) % line.length]!;
		const far = Math.hypot(b[0] - a[0], b[1] - a[1]);
		if (far < 1.4 || (detail < 2 && k !== FRONT)) return;
		const own = within(
			f,
			[a[0], y, a[1]],
			Math.atan2(-(b[1] - a[1]), b[0] - a[0]),
		);
		const many = Math.round(far / 0.58);
		for (let i = 0; i < many; i++) {
			const x = (far * (i + 0.5)) / many;
			board(
				out,
				own,
				[x - 0.1, -0.2, -0.02],
				[x + 0.1, 0.05, 0.19],
				cut(low, 3),
				{ but: "bt" },
			);
		}
	});
	return y + 0.42;
}
/** A wall as high as one's hip round something flat. `gap`: sides without it. */
export function parapet(
	out: Built,
	f: Frame,
	line: readonly P[],
	y: number,
	h: number,
	thick: number,
	of: Of,
	cap: Of,
	gap: readonly number[] = [],
) {
	const inner = wider(line, -thick);
	const but = (k: number) => gap.includes(k);
	risen(
		out,
		f,
		line,
		[
			[0, y],
			[0, y + h, of],
			[0.04, y + h + 0.02, cap],
			[0.04, y + h + 0.1, cap],
		],
		{ but },
	);
	const [rim_, in_] = [wider(line, 0.04), inner];
	for (let k = 0; k < line.length; k++) {
		if (but(k)) continue;
		const j = (k + 1) % line.length;
		const at = (p: P, up: number): V => [p[0], up, p[1]];
		quad(
			out,
			f,
			[
				at(rim_[k]!, y + h + 0.1),
				at(rim_[j]!, y + h + 0.1),
				at(in_[j]!, y + h + 0.1),
				at(in_[k]!, y + h + 0.1),
			],
			cap,
		);
		quad(
			out,
			f,
			[
				at(in_[j]!, y),
				at(in_[k]!, y),
				at(in_[k]!, y + h + 0.1),
				at(in_[j]!, y + h + 0.1),
			],
			of,
		);
	}
}
/** A basin: walls about water, its outline seen from above. */
export function basin(
	out: Built,
	f: Frame,
	line: readonly P[],
	h: number,
	of: Of,
	how: 0 | 1 | 3 = 0,
	thick = 0.14,
	full = 0.08,
) {
	parapet(out, f, line, 0, h - 0.1, thick, of, of);
	flat(out, f, wider(line, -thick), h - full, water(how));
}
/** A pier that stands out of a wall (z = 0) with a groove down its face, where water falls into a basin at its foot. */
export function waterPier(
	out: Built,
	f: Frame,
	x: number,
	high: number,
	{ low, high: pale, band, flow, detail }: Style,
	wide = 1.15,
) {
	const line = block(wide, 0.62, 0.17, x, 0.27);
	const stone = cut(pale, 1, 3);
	const but = (k: number) => k === BACK;
	risen(
		out,
		f,
		line,
		[
			[0.05, 0],
			[0.05, 0.5, cut(low, 3)],
			[0, 0.56, cut(low, 3)],
		],
		{ but },
	);
	risen(
		out,
		f,
		line,
		[
			[0, 0.56],
			[-0.03, high, stone],
		],
		{ but: (k) => but(k) || (k === FRONT && detail > 0) },
	);
	risen(
		out,
		f,
		line,
		[
			[-0.03, high],
			[0.07, high + 0.08, stone],
			[0.07, high + 0.3, stone],
			[-0.04, high + 0.36, band ? metal(band) : stone],
		],
		{ lid: water(0) },
	);
	if (detail < 1) return;
	const side = sideOf(f, line, FRONT, [0, 0.56], [-0.03, high]);
	const groove: Hole = {
		line: opening(0, 0.05, wide * 0.36, side.high - 0.3, 0.1),
		deep: 0.24,
		back: flow > 0 ? water(2) : cut(low, 3),
		open: 0.6,
	};
	pierced(out, side, [groove], stone);
	if (band) rim(out, side.f, groove.line, 0.045, 0.025, metal(band));
	const own = within(f, [x, 0, 0.58]);
	basin(
		out,
		own,
		block(wide * 1.3, 0.86, 0.2, 0, 0.36),
		0.52,
		cut(low, 3),
		flow > 0 ? 3 : 0,
	);
	// Over its lip it runs on, down to the street's channel.
	quad(
		out,
		own,
		[
			[-0.12, 0, 0.815],
			[0.12, 0, 0.815],
			[0.12, 0.47, 0.815],
			[-0.12, 0.47, 0.815],
		],
		flow > 0 ? water(2) : cut(low, 3),
	);
}
/** The inside of a room behind an opening, so far as one sees into it. */
function room(
	out: Built,
	f: Frame,
	x: number,
	w: number,
	h: number,
	d: number,
	of: Of,
	floor = 0.1,
) {
	const [a, b] = [x - w / 2, x + w / 2];
	const [n, k] = [-0.42, -d];
	const deep = { open: [0.55, 0.3, 0.3, 0.55] };
	quad(
		out,
		f,
		[
			[a, floor, k],
			[b, floor, k],
			[b, h, k],
			[a, h, k],
		],
		of,
		{ open: [0.42, 0.42, 0.34, 0.34] },
	);
	quad(
		out,
		f,
		[
			[a, floor, n],
			[a, floor, k],
			[a, h, k],
			[a, h, n],
		],
		of,
		deep,
	);
	quad(
		out,
		f,
		[
			[b, floor, k],
			[b, floor, n],
			[b, h, n],
			[b, h, k],
		],
		of,
		{ open: [0.3, 0.55, 0.55, 0.3] },
	);
	quad(
		out,
		f,
		[
			[a, floor, n],
			[b, floor, n],
			[b, floor, k],
			[a, floor, k],
		],
		slabs(undefined, true),
		{ open: [0.8, 0.8, 0.4, 0.4] },
	);
	quad(
		out,
		f,
		[
			[a, h, k],
			[b, h, k],
			[b, h, n],
			[a, h, n],
		],
		timber,
		{ open: [0.25, 0.25, 0.4, 0.4] },
	);
	// (Of the wall's back one sees what stands beside the opening.)
	return within(f, [x, floor, -d]);
}
/** A window: a deep slot with a thin slab of stone in it, its frame, and sometimes a box of flowers under it. */
function slot(
	side: Side,
	x: number,
	y: number,
	w: number,
	h: number,
	ask: Style,
	own: number,
): Hole & { trim(out: Built, chance: Chance): void } {
	const line = opening(x, y, w, h, 0.13, 0.03);
	return {
		line,
		deep: 0.36,
		back: pane(own),
		trim(out, chance) {
			rim(out, side.f, line, 0.14, 0.07, cut(ask.high, 3));
			// Two bars of stone across it.
			for (const u of [1, 2])
				board(
					out,
					side.f,
					[x - w / 2, y + (h * u) / 3 - 0.03, -0.3],
					[x + w / 2, y + (h * u) / 3 + 0.03, -0.16],
					cut(ask.high, 3),
					{ but: "lr" },
				);
			if (chance() < 0.55 * ask.green) {
				board(
					out,
					side.f,
					[x - w / 2 - 0.16, y - 0.3, 0.02],
					[x + w / 2 + 0.16, y - 0.04, 0.3],
					cut(ask.low, 3),
					{ but: "b" },
				);
				bush(
					out,
					side.f,
					[x, y - 0.06, 0.17],
					{
						r: w * 0.62,
						h: 0.3,
						many: Math.round(95 * ask.green),
						flowers: 0.24,
						long: 0.09,
						tone: own,
					},
					chance,
				);
				trailing(
					out,
					side.f,
					[x - w / 2 - 0.1, y - 0.06, 0.28],
					[x + w / 2 + 0.1, y - 0.06, 0.28],
					0.7,
					chance,
					[0, 0, 1],
					0.7,
				);
			}
		},
	};
}
function door(
	side: Side,
	x: number,
	own: number,
	w = 1.25,
): Hole & { trim(out: Built, ask: Style, chance: Chance): void } {
	const h = 2.35;
	const line = opening(x, 0.1, w, h, 0.24, 0.05);
	return {
		line,
		deep: 0.42,
		back: dark,
		trim(out, ask, chance) {
			rim(out, side.f, line, 0.32, 0.12, cut(ask.high, 3), true);
			if (ask.band)
				rim(out, side.f, line, 0.05, 0.145, metal(ask.band), true, 0.12);
			const f = side.f;
			if (own % 3 === 0) {
				// A curtain, drawn half aside.
				const wide = w * 0.5;
				const folds = 7;
				for (let k = 0; k < folds; k++) {
					const [a, b] = [k / folds, (k + 1) / folds];
					const z = (t: number) => -0.24 + 0.045 * Math.sin(t * 26);
					quad(
						out,
						f,
						[
							[x - w / 2 + a * wide, 0.16, z(a)],
							[x - w / 2 + b * wide, 0.16, z(b)],
							[x - w / 2 + b * wide, h, z(b)],
							[x - w / 2 + a * wide, h, z(a)],
						],
						{ ...dyed(() => (own % 7) / 7), seed: 0 },
					);
				}
			} else {
				// Two leaves of heavy boards, bound with metal.
				for (const s of [-1, 1]) {
					const [a, b] =
						s < 0 ? [x - w / 2, x - 0.012] : [x + 0.012, x + w / 2];
					board(
						out,
						f,
						[a, 0.12, -0.28],
						[b, h - 0.02, -0.2],
						{
							stuff: "timber",
							tint: toned([0.36, 0.26, 0.19], 0.9 + 0.2 * chance()),
							seed: own,
						},
						{ but: "bd" },
					);
					for (const y of [0.45, 1.2, 1.95])
						board(
							out,
							f,
							[a + 0.03, y - 0.045, -0.2],
							[b - 0.02, y + 0.045, -0.18],
							metal(ask.band),
							{ but: "b" },
						);
				}
				raised(
					out,
					f,
					[
						[x - 0.13, 1.15],
						[x - 0.07, 1.09],
						[x - 0.07, 1.33],
						[x - 0.13, 1.27],
					],
					0.06,
					metal(ask.band),
					undefined,
					-0.18,
				);
			}
			// The step before it.
			board(
				out,
				f,
				[x - w / 2 - 0.32, 0, -0.1],
				[x + w / 2 + 0.32, 0.112, 0.42],
				slabs(),
				{ but: "bd" },
			);
		},
	};
}
/** Stones along the foot of a wall, but not where it is open. */
function footing(
	out: Built,
	side: Side,
	holes: readonly { line: readonly P[] }[],
	of: Of,
	piers: readonly P[] = [],
) {
	const gaps = [
		...holes
			.filter(({ line }) => line[0]![1] < 0.4)
			.map(({ line }): P => [
				Math.min(...line.map(([x]) => x)) - 0.33,
				Math.max(...line.map(([x]) => x)) + 0.33,
			]),
		...piers,
	].toSorted((a, b) => a[0] - b[0]);
	let x = -side.low - 0.02;
	for (const [a, b] of [...gaps, [side.low + 0.02, 0] as P]) {
		if (a - x > 0.15) {
			board(out, side.f, [x, 0, -0.02], [a, 0.42, 0.13], of, {
				but: "bd",
				laid: true,
			});
		}
		x = Math.max(x, b);
	}
}
/** A shop behind an opening of its width: what it sells, on shelves, on a counter and before the door. */
function shop(
	out: Built,
	f: Frame,
	x: number,
	w: number,
	h: number,
	trade: Trade,
	ask: Style,
	chance: Chance,
) {
	const deep = 3.1;
	const inner = room(
		out,
		f,
		x,
		w + 0.7,
		h + 0.28,
		deep,
		smooth(toned(WHITE, 0.92), Math.floor(chance() * 200)),
	);
	shelves(out, within(inner, [0, 0, 0.02]), trade, w * 0.92, chance);
	for (const s of [-1, 1])
		if (chance() < 0.8)
			shelves(
				out,
				within(
					inner,
					[s * (w / 2 + 0.33), 0, deep / 2 - 0.2],
					(-s * Math.PI) / 2,
				),
				trade,
				1.45,
				chance,
				[0.62, 1.16],
			);
	const by = chance() < 0.5 ? -1 : 1;
	display(
		out,
		within(f, [x + by * w * 0.17, 0.1, -0.5]),
		trade,
		w * 0.62,
		chance,
	);
	for (const u of [-0.24, 0.26])
		hanging(
			out,
			f,
			[x + u * w, h + 0.2, -0.95 - 0.5 * chance()],
			0.18 + 0.2 * chance(),
			0.14,
		);
	if (trade === "cloth") {
		// Lengths of it hang from a bar across the opening.
		bar(
			out,
			f,
			[x - w / 2, h - 0.2, -0.36],
			[x + w / 2, h - 0.2, -0.36],
			0.05,
			0.05,
			timber,
		);
		for (let k = 0; k < 4; k++) {
			const u = x - by * w * (0.44 - 0.085 * k);
			const long = 1.0 + 0.5 * chance();
			strip(
				out,
				f,
				[
					[u, h - 0.17, -0.36],
					[u, h - 0.2 - long / 2, -0.33 + 0.03 * chance()],
					[u, h - 0.2 - long, -0.35],
				],
				[0.24, 0, 0],
				dyed(chance),
			);
		}
	}
	return ask;
}
/** A roof: slabs, a wall about them, a cistern, beds with bushes, and what hangs over the edge. */
function roof(
	out: Built,
	f: Frame,
	line: readonly P[],
	y: number,
	ask: Style,
	chance: Chance,
	{
		tank,
		hang = true,
		h = 0.55,
	}: { tank?: P; hang?: boolean; h?: number } = {},
) {
	flat(out, f, line, y, slabs([0.67, 0.63, 0.555]));
	const pale = cut(ask.high, 3);
	parapet(out, f, line, y, h, 0.26, cut(ask.high, 1, 5), pale);
	const [xs, zs] = [line.map(([x]) => x), line.map(([, z]) => z)];
	const [x0, x1, z0, z1] = [
		Math.min(...xs),
		Math.max(...xs),
		Math.min(...zs),
		Math.max(...zs),
	];
	if (tank) {
		const own = within(f, [tank[0], y, tank[1]]);
		basin(
			out,
			own,
			block(1.9, 1.5, 0.3),
			1.05,
			cut(ask.low, 1, 9),
			ask.flow > 0 ? 1 : 0,
			0.18,
			0.12,
		);
	}
	if (ask.detail < 1) return;
	const many = ask.detail > 1 ? 1 : 0.4;
	// A bed of earth along the front, planted.
	const [a, b] = [x0 + 0.5, x1 - 0.5];
	if (b - a > 1 && ask.green > 0) {
		board(
			out,
			f,
			[a, y, z1 - 0.95],
			[b, y + h - 0.02, z1 - 0.27],
			cut(ask.low, 3),
			{ but: "dt" },
		);
		flat(
			out,
			f,
			[
				[a, z1 - 0.27],
				[b, z1 - 0.27],
				[b, z1 - 0.95],
				[a, z1 - 0.95],
			],
			y + h - 0.02,
			soil,
		);
		for (let x = a + 0.35; x < b - 0.2; x += 0.62 + 0.4 * chance()) {
			const tall = 0.35 + 0.75 * chance() * chance();
			bush(
				out,
				f,
				[x, y + h, z1 - 0.6],
				{
					r: 0.34 + 0.2 * chance(),
					h: tall,
					many: Math.round((90 + 130 * tall) * many * ask.green),
					tone: Math.floor(chance() * 4),
					flowers: chance() < 0.35 ? 0.2 : 0,
					long: ask.detail > 1 ? 0.125 : 0.28,
				},
				chance,
			);
		}
		if (hang && ask.detail > 1)
			trailing(
				out,
				f,
				[a, y + h + 0.1, z1 + 0.06],
				[b, y + h + 0.1, z1 + 0.06],
				1.5 * ask.green,
				chance,
				[0, 0, 1],
				0.7 * ask.green,
			);
	}
	if (ask.detail > 1 && z1 - z0 > 4)
		for (let k = 0; k < 3; k++)
			heapOn(
				out,
				within(
					f,
					[
						x0 + 1 + (x1 - x0 - 2) * chance(),
						y,
						z0 + 0.8 + (z1 - z0 - 3) * chance(),
					],
					chance() * 6,
				),
				chance,
			);
}
const heapOn = (out: Built, f: Frame, chance: Chance) =>
	heap(out, f, chance, undefined, 1.1);
/** Posts and beams over a terrace, with leaves on them and cloth under them. */
function pergola(
	out: Built,
	f: Frame,
	[x0, z0]: P,
	[x1, z1]: P,
	y: number,
	ask: Style,
	chance: Chance,
) {
	const h = 2.35;
	for (const x of [x0, x1])
		for (const z of [z0, z1])
			board(
				out,
				f,
				[x - 0.07, y, z - 0.07],
				[x + 0.07, y + h, z + 0.07],
				timber,
				{ but: "td" },
			);
	for (const z of [z0, z1])
		bar(
			out,
			f,
			[x0 - 0.25, y + h, z],
			[x1 + 0.25, y + h, z],
			0.11,
			0.15,
			timber,
		);
	const many = Math.max(3, Math.round((x1 - x0) / 0.55));
	for (let k = 0; k <= many; k++) {
		const x = x0 + ((x1 - x0) * k) / many;
		bar(
			out,
			f,
			[x, y + h + 0.12, z0 - 0.3],
			[x, y + h + 0.12, z1 + 0.35],
			0.07,
			0.09,
			timber,
		);
	}
	for (let k = 0; k < Math.round(7 * ask.green); k++)
		bush(
			out,
			f,
			[
				x0 + (x1 - x0) * chance(),
				y + h + 0.05,
				z0 + (z1 - z0 + 0.3) * chance(),
			],
			{
				r: 0.55,
				h: 0.32,
				many: ask.detail > 1 ? 130 : 20,
				tone: 1,
				long: ask.detail > 1 ? 0.135 : 0.32,
			},
			chance,
		);
	if (ask.detail < 2) return;
	trailing(
		out,
		f,
		[x0, y + h + 0.1, z1 + 0.3],
		[x1, y + h + 0.1, z1 + 0.3],
		1.1 * ask.green,
		chance,
		[0, 0, 1],
		0.8,
	);
	hanging(out, f, [(x0 + x1) / 2, y + h, (z0 + z1) / 2], 0.4);
}
/** What the city paints as deep a blue as the sea. */
export const painted = smooth([0.17, 0.29, 0.385], 9);
/** A band of it with waves in metal on it, so high. */
export function frieze(
	out: Built,
	f: Frame,
	[x0, x1]: P,
	y: number,
	of: Of,
	h = 0.31,
) {
	const by = h / 0.31;
	board(out, f, [x0, y, -0.02], [x1, y + h, 0.022 * by], painted, { but: "b" });
	for (const up of [0.025, 0.265])
		board(
			out,
			f,
			[x0, y + up * by, 0],
			[x1, y + (up + 0.022) * by, 0.034 * by],
			of,
			{ but: "b" },
		);
	waves(
		out,
		f,
		[x0 + 0.03, x1 - 0.03],
		y + 0.07 * by,
		0.165 * by,
		of,
		0.042 * by,
	);
}
/** The storey over a floor: windows or an open room to the front, windows behind. Answers how high its roof lies. */
function storey(
	out: Built,
	f: Frame,
	line: readonly P[],
	y: number,
	h: number,
	ask: HouseAsk,
	chance: Chance,
	loggia: boolean,
) {
	const stone = cut(ask.high, 1, Math.floor(chance() * 40));
	const rows = [[0, y] as const, [-LEAN, y + h, stone] as const];
	const skip = ask.detail > 0 ? [FRONT, BACK, LEFT, RIGHT] : [];
	risen(out, f, line, rows, { but: (k) => skip.includes(k) });
	for (const k of skip) {
		const side = sideOf(f, line, k, rows[0]!, [rows[1]![0], rows[1]![1]]);
		const holes: Hole[] = [];
		const trims: (() => void)[] = [];
		const wide = side.top * 2;
		if (loggia && k === FRONT && wide > 3.4) {
			const w = Math.min(wide - 1.5, 5.4);
			const line = opening(0, 0.55, w, h - 0.95, 0.3);
			holes.push({
				line,
				deep: 1.7,
				back: smooth(toned(ask.low, 1.05)),
				open: 0.4,
			});
			trims.push(() => {
				rim(out, side.f, line, 0.22, 0.1, cut(ask.high, 3));
				if (ask.band)
					rim(out, side.f, line, 0.045, 0.12, metal(ask.band), false, 0.1);
				for (let i = 1; i < 3; i++) {
					const x = -w / 2 + (w * i) / 3;
					board(
						out,
						side.f,
						[x - 0.15, 0.55, -0.4],
						[x + 0.15, h - 0.4, -0.08],
						cut(ask.high, 3),
						{ but: "td" },
					);
				}
				// (Cloth between them against the sun.)
				if (ask.detail > 1) {
					const x = -w / 2 + (w * (0.5 + Math.floor(chance() * 3))) / 3;
					strip(
						out,
						side.f,
						[
							[x, h - 0.4, -0.2],
							[x, h - 1.1, -0.14],
							[x, 0.9, -0.2],
						],
						[w / 3 - 0.35, 0, 0],
						cloth(toned(ask.low, 1.15), 1),
					);
					hanging(out, side.f, [0.1, h - 0.4, -0.85], 0.25);
					for (const u of [-0.36, 0.4]) {
						pot(out, side.f, [u * w, 0.55, -0.55], 0.2);
						bush(
							out,
							side.f,
							[u * w, 0.85, -0.55],
							{ r: 0.26, h: 0.42, many: 110, flowers: 0.2, long: 0.1 },
							chance,
						);
					}
				}
			});
		} else {
			if (k === FRONT && ask.detail > 1 && wide > 2)
				trims.push(() =>
					frieze(
						out,
						side.f,
						[-wide / 2 + 0.3, wide / 2 - 0.3],
						h - 0.46,
						ask.band ? metal(ask.band) : cut(ask.high, 3),
					),
				);
			const many = Math.max(1, Math.round(wide / (k === FRONT ? 2.1 : 3)));
			for (let i = 0; i < many; i++) {
				const own = slot(
					side,
					-wide / 2 + (wide * (i + 0.5)) / many,
					0.85,
					0.62,
					Math.min(1.45, h - 1.35),
					ask,
					Math.floor(chance() * 250),
				);
				holes.push(own);
				if (ask.detail > 1 || k === FRONT)
					trims.push(() => own.trim(out, chance));
			}
		}
		pierced(out, side, holes, stone);
		for (const trim of trims) trim();
	}
	return cornice(out, f, wider(line, -LEAN), y + h, ask, { proud: 0.2 });
}

export function house(out: Built, f: Frame, ask: HouseAsk, chance: Chance) {
	const { w, d, form, hand, trades, detail, band } = ask;
	const line = block(w, d, 0.42, 0, -d / 2);
	const stone = cut(ask.low, 2, Math.floor(chance() * 40));
	const rows = [[0, 0] as const, [-LEAN, LOW, stone] as const];
	const open =
		detail > 0
			? [
					FRONT,
					BACK,
					...(ask.free[0] ? [LEFT] : []),
					...(ask.free[1] ? [RIGHT] : []),
				]
			: [];
	risen(out, f, line, rows, { but: (k) => open.includes(k) });
	// The front in three parts, one of them for the water.
	const pier = hand * (w / 2 - w * 0.36);
	const wideBay = w / 2 + hand * pier - 0.6;
	const bigX = (-hand * w) / 2 + hand * (wideBay / 2);
	const smallX = hand * (w / 2 - (w * 0.36 - 0.6) / 2);
	const first = form === 2 ? LOW + 0.42 + HIGH * 2 - 0.4 : LOW + 0.42 + HIGH;
	if (detail > 0) {
		const side = sideOf(f, line, FRONT, rows[0]!, [-LEAN, LOW]);
		const holes: Hole[] = [];
		const after: (() => void)[] = [];
		const openings = trades.slice(0, 2).map((trade, i) => {
			const wide = i
				? Math.min(w * 0.36 - 1.7, 2.3)
				: Math.min(wideBay - 1.6, 4.4);
			return { trade, wide, x: i ? smallX : bigX };
		});
		for (const { trade, wide, x } of openings) {
			const own = opening(x, 0.1, wide, 2.6, 0.32, 0.04);
			holes.push({ line: own, deep: 0.42 });
			after.push(() => {
				rim(out, side.f, own, 0.36, 0.13, cut(ask.high, 3), true);
				if (band) rim(out, side.f, own, 0.055, 0.16, metal(band), true, 0.13);
				board(
					out,
					side.f,
					[x - wide / 2 - 0.36, 0, -0.42],
					[x + wide / 2 + 0.36, 0.112, 0.4],
					slabs(),
					{ but: "bd" },
				);
				awning(
					out,
					side.f,
					[x, 3.02],
					wide + 0.7,
					1.75,
					colours[trade],
					chance,
					detail > 1,
				);
				banner(out, side.f, [x - hand * (wide / 2 + 0.52), 3.28], trade);
				if (detail < 2) {
					room(out, side.f, x, wide + 0.7, 2.88, 2.6, smooth(WHITE));
					return;
				}
				curtain(out, side.f, [x, 2.53], wide - 0.1, trade, chance);
				bracket(out, side.f, [x + hand * (wide / 2 + 0.5), 2.72]);
				shop(out, side.f, x, wide, 2.6, trade, ask, chance);
				const s = chance() < 0.5 ? -1 : 1;
				display(
					out,
					within(side.f, [x + s * wide * 0.2, 0, 1.28]),
					trade,
					wide * 0.52,
					chance,
					{ high: 0.66 },
				);
				heap(
					out,
					within(side.f, [x - s * wide * 0.52, 0, 0.55]),
					chance,
					trade,
					0.9,
				);
			});
		}
		if (openings.length < 2) {
			const x = openings.length ? smallX : bigX;
			const own = door(
				side,
				x,
				Math.floor(chance() * 200),
				openings.length ? 1.2 : 1.5,
			);
			holes.push(own);
			after.push(() => {
				own.trim(out, ask, chance);
				if (band && detail > 1)
					sign(out, side.f, [x, 2.98], 0.27, metal(band), 0.02);
				if (detail > 1)
					hanging(
						out,
						within(side.f, [x + 0.98, 2.62, 0.34]),
						[0, 0, 0],
						0.16,
						0.13,
					);
				if (detail > 1)
					bar(
						out,
						side.f,
						[x + 0.98, 2.62, 0],
						[x + 0.98, 2.62, 0.38],
						0.04,
						0.04,
						metal(),
					);
			});
		}
		if (!openings.length)
			for (const x of [bigX - 1.9, bigX + 1.9, smallX]) {
				const own = slot(
					side,
					x,
					1.15,
					0.7,
					1.5,
					ask,
					Math.floor(chance() * 250),
				);
				holes.push(own);
				after.push(() => own.trim(out, chance));
			}
		pierced(out, side, holes, stone);
		footing(out, side, holes, cut(BLACK, 1), [[pier - 0.62, pier + 0.62]]);
		for (const it of after) it();
		if (detail > 1) {
			const [low_, high_] = [
				Math.min(pier - 0.7, pier + 0.7),
				Math.max(pier - 0.7, pier + 0.7),
			];
			for (const span of [
				[-w / 2 + 0.6, low_ - 0.15],
				[high_ + 0.15, w / 2 - 0.6],
			] as const)
				if (span[1] - span[0] > 0.6)
					frieze(
						out,
						side.f,
						span,
						3.17,
						band ? metal(band) : cut(ask.high, 3),
					);
		}
		waterPier(
			out,
			f,
			pier,
			form === 1 && LOW + 1.6 < first ? LOW + 1.05 : first - 0.1,
			ask,
		);
		// The back, on an alley: a door, and windows high up.
		const back = sideOf(f, line, BACK, rows[0]!, [-LEAN, LOW]);
		const way = door(back, w * 0.22, Math.floor(chance() * 200), 1.1);
		const slots = [-w * 0.32, -w * 0.08].map((x) =>
			slot(back, x, 1.5, 0.6, 1.2, ask, Math.floor(chance() * 250)),
		);
		pierced(out, back, [way, ...slots], stone);
		if (detail > 1) {
			way.trim(out, ask, chance);
			for (const it of slots) it.trim(out, chance);
			footing(out, back, [way], cut(BLACK, 1));
			heap(out, within(back.f, [w * 0.22 - 1.5, 0, 0.4]), chance, undefined, 1);
		}
	}
	for (const k of open.slice(2)) {
		// A side on a lane or on the broad way: windows, and what grows down between them.
		const side = sideOf(f, line, k, rows[0]!, [-LEAN, LOW]);
		const slots = [-0.3, 0, 0.3].map((u) =>
			slot(side, u * d, 1.35, 0.72, 1.45, ask, Math.floor(chance() * 250)),
		);
		pierced(out, side, slots, stone);
		footing(out, side, [], cut(BLACK, 1));
		if (detail < 2) continue;
		for (const it of slots) it.trim(out, chance);
		trailing(
			out,
			side.f,
			[-d * 0.24, LOW, 0.32],
			[-d * 0.02, LOW, 0.32],
			2.2 * ask.green,
			chance,
			[0, 0, 1],
			ask.green,
		);
		heap(out, within(side.f, [d * 0.16, 0, 0.45]), chance, undefined, 1.2);
	}
	// On its floor what stands over it.
	const top = cornice(out, f, wider(line, -LEAN), LOW, ask);
	const outer = wider(line, -LEAN);
	const inset = (x0: number, x1: number, z0: number, z1: number) =>
		block(x1 - x0, z1 - z0, 0.36, (x0 + x1) / 2, (z0 + z1) / 2);
	const tankZ = -d * 0.62;
	if (form === 0) {
		const upper = inset(-w / 2 + 0.3, w / 2 - 0.3, -d + 0.3, -0.42);
		flat(out, f, outer, top, slabs());
		const y = storey(out, f, upper, top, HIGH, ask, chance, chance() < 0.7);
		roof(out, f, wider(upper, -LEAN), y, ask, chance, { tank: [pier, tankZ] });
	} else if (form === 1) {
		const cutAt = -hand * w * 0.04;
		const upper =
			hand > 0
				? inset(-w / 2 + 0.3, cutAt, -d + 0.3, -0.9)
				: inset(cutAt, w / 2 - 0.3, -d + 0.3, -0.9);
		roof(out, f, outer, top, ask, chance, { h: 0.6 });
		const y = storey(out, f, upper, top, HIGH, ask, chance, true);
		roof(out, f, wider(upper, -LEAN), y, ask, chance, {
			tank: [(upper[0]![0] + upper[1]![0]) / 2, tankZ],
		});
		if (detail > 0) {
			const [a, b] =
				hand > 0 ? [cutAt + 0.9, w / 2 - 0.8] : [-w / 2 + 0.8, cutAt - 0.9];
			pergola(out, f, [a, -d + 1.6], [b, -1.7], top, ask, chance);
		}
	} else {
		const [a, b] =
			hand > 0 ? [w * 0.02, w / 2 - 0.25] : [-w / 2 + 0.25, -w * 0.02];
		const upper = inset(a, b, -d * 0.72, -0.3);
		roof(out, f, outer, top, ask, chance, { h: 0.6 });
		const y = storey(out, f, upper, top, HIGH * 2 - 0.4, ask, chance, false);
		roof(out, f, wider(upper, -LEAN), y, ask, chance, {
			tank: [(a + b) / 2, -d * 0.45],
			h: 0.5,
		});
		if (detail > 0) {
			const [p, q] =
				hand > 0 ? [-w / 2 + 0.8, a - 0.7] : [b + 0.7, w / 2 - 0.8];
			pergola(out, f, [p, -d + 1.8], [q, -1.8], top, ask, chance);
		}
	}
	return ask;
}
