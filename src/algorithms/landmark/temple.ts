/** Temples of Greece and Rome: how thick a column is decides all the rest, so one says how high it is and how many there are. */
import {
	board,
	sheet,
	bar,
	turned,
	within,
	type Frame,
	type Of,
	type P,
	type Rgb,
} from "../house/pieces";
import { rounded, swept } from "../house/swept";
import type { V } from "../vector";
import type { Asked, Values } from "../values";
import { footOf, headOf, orderOf, orders, shaft, type Order } from "./columns";
import {
	cut,
	filled,
	gabled,
	HOME,
	oblongOf,
	seedOf,
	sidesOf,
	steps,
	type Opening,
	type Told,
	type Work,
} from "./kit";

export const stones = {
	marble: [0.77, 0.755, 0.715],
	limestone: [0.7, 0.645, 0.545],
	sandstone: [0.66, 0.565, 0.445],
} as const satisfies Record<string, Rgb>;
const common = {
	high: {
		means: "how high a column is, foot and head and all",
		usual: 9,
		least: 3,
		most: 20,
	},
	apart: {
		means: "from the middle of one column to the next, in thicknesses",
		usual: 2.5,
		least: 1.9,
		most: 3.4,
	},
	stone: {
		means: "what it is built of",
		usual: "marble",
		of: Object.keys(stones) as (keyof typeof stones)[],
	},
	ruin: {
		means: "how much of it has fallen: 0 whole, 1 hardly more than its floor",
		usual: 0,
		least: 0,
		most: 1,
	},
} as const satisfies Values;
export const greekValues = {
	order: { means: "what its columns are like", usual: "doric", of: orders },
	columns: {
		means: "columns across its front",
		usual: 6,
		least: 4,
		most: 10,
		whole: true,
	},
	flank: {
		means:
			"columns along its side, those at the corners too; 0: twice those of its front and one",
		usual: 0,
		least: 0,
		most: 24,
		whole: true,
	},
	...common,
} as const satisfies Values;
export const romanValues = {
	order: {
		means: "what its columns are like",
		usual: "corinthian",
		of: orders,
	},
	columns: {
		means: "columns across its front",
		usual: 6,
		least: 4,
		most: 10,
		whole: true,
	},
	porch: {
		means: "how many columns deep its porch is",
		usual: 3,
		least: 1,
		most: 4,
		whole: true,
	},
	flank: {
		means: "half columns along the wall behind the porch",
		usual: 6,
		least: 2,
		most: 12,
		whole: true,
	},
	podium: {
		means: "how high the floor lies over the ground",
		usual: 2.8,
		least: 1,
		most: 6,
	},
	...common,
} as const satisfies Values;

/** A column's place, and how much of it still stands. */
type Stand = { at: P; left: number };
type Plan = {
	order: Order;
	/** Thick at the foot, between the middles, and how high the floor and the columns are. */
	d: number;
	apart: number;
	floor: number;
	high: number;
	/** Spans across and along: the oblong between the middles of the outer columns. */
	spans: P;
	of: Of;
	ruin: number;
	/** Whether what is over a span lies on a wall, that stands as long as the wall does. */
	walled?: (side: number, span: number) => boolean;
	stands: ReadonlyMap<string, Stand>;
};
const key = (i: number, k: number) => `${i} ${k}`;
/** Where the outer columns stand, from the front's left round to the right: numbers across and along. */
const placeOf = (
	{ spans, apart }: Pick<Plan, "spans" | "apart">,
	i: number,
	k: number,
): P => [(i - spans[0] / 2) * apart, (spans[1] / 2 - k) * apart];

function column(work: Work, plan: Plan, { at, left }: Stand, half = false) {
	const { order, d, floor, high, of } = plan;
	const own = orderOf[order];
	const f = within(HOME, [at[0], floor, at[1]]);
	const [foot, head] = [own.foot * d, own.head * d];
	if (foot) footOf(work, f, d, of);
	const top = high - head;
	const whole = left >= 1;
	const upTo = whole ? top : foot + (top - foot) * Math.max(0.06, left);
	const t = (upTo - foot) / (top - foot);
	shaft(
		work,
		f,
		[foot, upTo],
		[d, d * (1 + (own.thin - 1) * t)],
		half && work.detail < 2 ? 0 : own.flutes,
		of,
		whole ? 0 : d * 0.5,
	);
	if (whole)
		headOf(work, within(f, [0, top, 0]), order, d * own.thin, head, of);
}
/** Which columns still stand, and how high the others do. */
function standing(
	chance: () => number,
	ruin: number,
	places: readonly (readonly [i: number, k: number, at: P])[],
) {
	return new Map(
		places.map(([i, k, at]) => {
			const [fell, share] = [chance(), chance()];
			return [
				key(i, k),
				{
					at,
					left: fell >= ruin * 0.94 ? 1 : 0.08 + 0.8 * share * (1 - ruin * 0.6),
				},
			];
		}),
	);
}
/** The beams over the columns with all that is on them; answers how high they go and how far out. */
function beams(work: Work, plan: Plan) {
	const { out, chance, detail } = work;
	const { order, d, apart, floor, high, spans, of, ruin, stands, walled } =
		plan;
	const total = orderOf[order].over * d;
	const [a, b] = [total * 0.42, total * 0.8];
	const thick = d * 0.86;
	const [y0, far] = [floor + high, d * (order === "doric" ? 0.5 : 0.58)];
	const half = thick / 2;
	const [long, deep] = [spans[0] * apart, spans[1] * apart];
	const all: boolean[][] = [];
	for (const [s, { own: f }] of sidesOf(
		HOME,
		[0, 0],
		long,
		deep,
		y0,
	).entries()) {
		const many = spans[s % 2]!;
		const numbers = (n: number): P =>
			s === 0
				? [n, 0]
				: s === 1
					? [many === spans[1] ? spans[0] : 0, n]
					: s === 2
						? [spans[0] - n, spans[1]]
						: [0, spans[1] - n];
		const over = Array.from({ length: many }, (_, i) => {
			if (!ruin) return true;
			const held = [i, i + 1].every((n) => {
				const it = stands.get(key(...numbers(n)));
				return it ? it.left >= 1 : (walled?.(s, i) ?? false);
			});
			return held && chance() > ruin * 0.3;
		});
		all.push(over);
		const front = s % 2 === 0;
		over.forEach((there, i) => {
			if (!there) return;
			/** At a corner the front goes on to the outer side, and what runs along the side stops at it. */
			const ends = (reach: number): P => [
				(i - many / 2) * apart - (i ? 0 : front ? reach : -reach),
				(i + 1 - many / 2) * apart +
					(i < many - 1 ? 0 : front ? reach : -reach),
			];
			const lay = (low: number, top: number, z: number, reach = z) => {
				const [x0, x1] = ends(reach);
				board(out, f, [x0, low, -half], [x1, top, z], of, { laid: true });
			};
			if (order === "doric") {
				lay(0, a * 0.9, half);
				lay(a * 0.9, a, half + d * 0.05);
				lay(a, b, half - d * 0.02);
				for (const n of i === many - 1 ? [0, 0.5, 1] : [0, 0.5]) {
					const w = d * 0.25;
					let x = (i + n - many / 2) * apart;
					if (!i && !n) x = (-long / 2) * (front ? 1 : deep / long) - half + w;
					if (n === 1) x = (long / 2) * (front ? 1 : deep / long) + half - w;
					const bars = detail > 1 ? 3 : 1;
					for (let k = 0; k < bars; k++) {
						const each = (w * 2) / bars;
						board(
							out,
							f,
							[x - w + k * each + (bars > 1 ? w * 0.07 : 0), a, 0],
							[
								x - w + (k + 1) * each - (bars > 1 ? w * 0.07 : 0),
								b,
								half + d * 0.05,
							],
							of,
							{ but: "bd" },
						);
					}
				}
			} else {
				lay(0, a * 0.33, half - d * 0.03);
				lay(a * 0.33, a * 0.68, half);
				lay(a * 0.68, a, half + d * 0.035);
				lay(a, b * 0.93, half - d * 0.03);
				lay(b * 0.93, b, half + d * 0.08);
				if (detail) {
					const [x0, x1] = ends(half);
					const n = Math.round((x1 - x0) / (d * (detail > 1 ? 0.22 : 0.44)));
					const each = (x1 - x0) / n;
					for (let k = 0; k < n; k++)
						board(
							out,
							f,
							[x0 + each * (k + 0.2), b, half],
							[x0 + each * (k + 0.8), b + (total - b) * 0.36, half + d * 0.24],
							of,
							{ but: "bt" },
						);
				}
			}
			lay(b, b + (total - b) * 0.4, half + (order === "doric" ? d * 0.06 : 0));
			lay(b + (total - b) * 0.36, total * 0.96, half + far);
			lay(total * 0.96, total, half + far + d * 0.05);
		});
	}
	return { top: y0 + total, reach: half + far, all };
}
/** Walls that are whole, or have come down here and there. */
function wallOf(
	work: Work,
	f: Frame,
	[x0, x1]: P,
	high: number,
	thick: number,
	of: Of,
	ruin: number,
	door?: Opening,
) {
	const { out, chance } = work;
	if (!ruin) {
		if (!door)
			return board(out, f, [x0, 0, -thick / 2], [x1, high, thick / 2], of, {
				laid: true,
				but: "d",
			});
		for (const turn of [0, Math.PI]) {
			const own = within(f, [0, 0, turn ? -thick / 2 : thick / 2], turn);
			sheet(
				out,
				own,
				...cut(
					turn ? oblongOf(-x1, -x0, 0, high) : oblongOf(x0, x1, 0, high),
					[door],
					work.detail,
				),
				0,
				of,
			);
			filled(
				work,
				own,
				turn
					? { ...door, deep: thick * 0.29, round: undefined }
					: { ...door, deep: thick * 0.7 },
				of,
			);
		}
		return board(
			out,
			f,
			[x0, high - 0.05, -thick / 2],
			[x1, high, thick / 2],
			of,
			{ but: "fbd" },
		);
	}
	const many = Math.max(2, Math.round((x1 - x0) / 1.7));
	const course = Math.max(0.3, high / 18);
	let share = chance();
	for (let i = 0; i < many; i++) {
		share = Math.min(1, Math.max(0, share + (chance() - 0.5) * 0.7));
		const [a, b] = [i, i + 1].map((n) => x0 + ((x1 - x0) * n) / many) as [
			number,
			number,
		];
		let top =
			Math.round((high * (1 - ruin * (0.25 + 0.72 * share))) / course) * course;
		if (door && b > door.x - door.wide / 2 && a < door.x + door.wide / 2)
			top = 0;
		if (top < course) continue;
		board(out, f, [a, 0, -thick / 2], [b, top, thick / 2], of, {
			laid: true,
			but: "d",
		});
	}
}
/** What has come down and lies about it: pieces of shafts, and blocks. */
function fallen(work: Work, plan: Plan, half: P) {
	const { out, chance } = work;
	const { d, of, ruin, spans } = plan;
	const many = Math.round(ruin * (spans[0] + spans[1]) * 1.7);
	for (let i = 0; i < many; i++) {
		const side = Math.floor(chance() * 4);
		const off = d * (0.9 + 2.6 * chance());
		const along = (chance() - 0.5) * 2;
		const [x, z] =
			side % 2
				? [(side === 1 ? 1 : -1) * (half[0] + off), along * half[1]]
				: [along * half[0], (side ? -1 : 1) * (half[1] + off)];
		const turn = chance() * Math.PI;
		const own = within(HOME, [x, 0, z], turn);
		if (chance() < 0.6) {
			const r = d * (0.4 + 0.09 * chance());
			const long = d * (0.35 + 0.75 * chance());
			swept(
				out,
				own,
				[
					[-long, r * 0.93, 0],
					[long, r * 0.93, 0],
				],
				rounded(r * 2, work.detail ? 16 : 8),
				of,
				{ smooth: true, ends: true },
			);
		} else {
			const [w, h, t] = [
				0.5 + 0.9 * chance(),
				0.35 + 0.4 * chance(),
				0.4 + 0.3 * chance(),
			].map((v) => v * d) as [number, number, number];
			board(out, own, [-w, -0.05, -t], [w, h, t], of);
		}
	}
}
/** Two slopes, and the three-cornered ends with their mouldings. Answers how high the ridge is. */
function roofOver(
	{ out, detail }: Work,
	plan: Plan,
	{ top, reach, all }: ReturnType<typeof beams>,
	of: Of,
) {
	const { d, apart, spans, ruin } = plan;
	const [w, l] = [
		(spans[0] * apart) / 2 + reach,
		(spans[1] * apart) / 2 + reach,
	];
	const pitch = 0.27;
	const thick = d * 0.2;
	const back = d * 0.55;
	const over = !ruin;
	let high = top;
	for (const [turn, there] of [
		[0, all[0]!],
		[Math.PI, all[2]!],
	] as const) {
		if (!there.every(Boolean) || ruin > 0.55) continue;
		const f = within(HOME, [0, top, 0], turn);
		const [a, b]: [V, V] = [
			[-w, 0, l - back],
			[w, 0, l - back],
		];
		const peak = w * pitch;
		sheet(
			out,
			f,
			[
				[a[0], 0],
				[b[0], 0],
				[0, peak],
			],
			[],
			l - back,
			of,
		);
		sheet(
			out,
			within(f, [0, 0, l - back - d * 0.5], Math.PI),
			[
				[-w, 0],
				[w, 0],
				[0, peak],
			],
			[],
			0,
			of,
		);
		for (const side of [1, -1])
			for (const [out_, h, lift] of [
				[back * 0.72, thick, 0],
				[back, thick * 0.62, thick * 0.72],
			] as const)
				bar(
					out,
					f,
					[side * w, lift + h * 0.2, l - back + out_ / 2 - d * 0.24],
					[0, peak + lift + h * 0.2, l - back + out_ / 2 - d * 0.24],
					out_ + d * 0.48,
					h,
					of,
				);
		high = Math.max(high, top + peak + thick * 1.4);
		if (detail)
			for (const [x, y, size] of [
				[0, peak + thick * 0.9, 1],
				[w - d * 0.2, thick * 0.9, 0.75],
				[-w + d * 0.2, thick * 0.9, 0.75],
			] as const) {
				const h = d * 0.75 * size;
				turned(
					out,
					f,
					[x, y - d * 0.08, l - d * 0.3],
					(
						[
							[0.22, 0],
							[0.16, 0.18],
							[0.26, 0.45],
							[0.3, 0.62],
							[0.2, 0.86],
							[0.01, 1],
						] as const
					).map(([r, t]): P => [r * h, t * h]),
					of,
					8,
				);
				high = Math.max(high, top + y - d * 0.08 + h);
			}
	}
	if (over)
		high = Math.max(
			high,
			gabled(out, HOME, {
				wide: w * 2,
				from: -l + back * 0.3,
				to: l - back * 0.3,
				low: top,
				pitch,
				over: 0,
				thick,
				cover: {
					...of,
					stuff: "flat-tile",
					tint: [of.tint[0] * 0.93, of.tint[1] * 0.9, of.tint[2] * 0.86],
				},
				under: { stuff: "timber", tint: [0.38, 0.31, 0.25] },
			}),
		);
	return high;
}
const stoneOf = ({ chance }: Work, stone: keyof typeof stones): Of => ({
	stuff: "ashlar",
	tint: stones[stone],
	seed: seedOf(chance),
});
/** Of one that has hardly begun to fall the roof still holds, and so does all that carries it. */
function fell(ruin: number, told: Told) {
	if (!ruin || ruin >= 0.08) return ruin;
	told.push(`ruin is 0, not ${ruin}: below 0.08 its roof still holds`);
	return 0;
}

export function greekTemple(work: Work, v: Asked<typeof greekValues>): Told {
	const { out, chance } = work;
	const told: Told = [];
	const { order, columns, high } = v;
	const ruin = fell(v.ruin, told);
	let flank = v.flank || columns * 2 + 1;
	if (flank < columns) {
		told.push(
			`flank is ${columns}, not ${flank}: a temple is no shorter than it is wide`,
		);
		flank = columns;
	}
	const own = orderOf[order];
	const d = high / own.high;
	const apart = v.apart * d;
	const of = stoneOf(work, v.stone);
	const plain: Of = { ...of, stuff: "plaster" };
	const spans: P = [columns - 1, flank - 1];
	const [w, l] = [(spans[0] * apart) / 2, (spans[1] * apart) / 2];
	const rise = Math.max(0.16, d * 0.24);
	const floor = rise * 3;
	for (let i = 0; i < 3; i++) {
		const by = d * 0.72 + (2 - i) * rise * 1.15;
		board(
			out,
			HOME,
			[-w - by, i * rise, -l - by],
			[w + by, (i + 1) * rise, l + by],
			of,
			{ but: i ? "" : "d", laid: true },
		);
	}
	const places = Array.from({ length: columns }, (_, i) =>
		Array.from({ length: flank }, (_, k) => [i, k] as const),
	)
		.flat()
		.filter(([i, k]) => !i || !k || i === columns - 1 || k === flank - 1)
		.map(([i, k]) => [i, k, placeOf({ spans, apart }, i, k)] as const);
	const stands = standing(chance, ruin, places);
	const plan: Plan = {
		order,
		d,
		apart,
		floor,
		high,
		spans,
		of: plain,
		ruin,
		stands,
	};
	for (const it of stands.values()) column(work, plan, it);
	const over = beams(work, plan);
	// The house of the god within: walls, a door to the front, and a porch at each end with two columns in it.
	const thick = d * 0.62;
	const half = Math.max(apart * 0.55, w - apart * (columns > 4 ? 1 : 0.85));
	const from = l - apart * (flank > columns + 1 ? 1.35 : 1);
	const porch = Math.min(apart * 1.1, from * 0.42);
	const tall = high * 0.985;
	for (const side of [1, -1])
		wallOf(
			work,
			within(HOME, [side * half, floor, 0], Math.PI / 2),
			[-from, from],
			tall,
			thick,
			of,
			ruin,
		);
	const door: Opening = {
		x: 0,
		y: 0,
		wide: Math.min(half * 0.72, tall * 0.34),
		high: tall * 0.68,
		head: "flat",
		deep: thick,
		fill: "door",
		round: { ...plain, wide: d * 0.2, out: d * 0.08 },
	};
	for (const [turn, hole] of [
		[0, door],
		[Math.PI, undefined],
	] as const) {
		wallOf(
			work,
			within(HOME, [0, floor, (turn ? -1 : 1) * (from - porch)], turn),
			[-half + thick / 2, half - thick / 2],
			tall,
			thick,
			of,
			ruin,
			hole,
		);
		for (const side of [1, -1])
			column(work, plan, {
				at: [side * half * 0.36, (turn ? -1 : 1) * (from - thick * 0.2)],
				left: chance() < ruin ? 0.15 + 0.5 * chance() : 1,
			});
	}
	if (!ruin) {
		const beam: Of = { stuff: "timber", tint: [0.42, 0.35, 0.28] };
		board(
			out,
			HOME,
			[-w, floor + high, -l],
			[w, floor + high + d * 0.2, l],
			beam,
		);
	} else
		fallen(work, plan, [w + d * 0.72 + rise * 2.3, l + d * 0.72 + rise * 2.3]);
	roofOver(work, plan, over, plain);
	return told;
}

export function romanTemple(work: Work, v: Asked<typeof romanValues>): Told {
	const { out, chance } = work;
	const told: Told = [];
	const { order, columns, porch, flank, podium, high } = v;
	const ruin = fell(v.ruin, told);
	const own = orderOf[order];
	const d = high / own.high;
	const apart = v.apart * d;
	const of = stoneOf(work, v.stone);
	const plain: Of = { ...of, stuff: "plaster" };
	const spans: P = [columns - 1, porch + flank - 1];
	const [w, l] = [(spans[0] * apart) / 2, (spans[1] * apart) / 2];
	const by = d * 0.78;
	// A high floor with a moulding at its foot and its top.
	board(out, HOME, [-w - by, 0, -l - by], [w + by, podium, l + by], of, {
		but: "d",
		laid: true,
	});
	for (const [y0, y1, more] of [
		[0, podium * 0.12, 0.16],
		[podium * 0.12, podium * 0.17, 0.09],
		[podium * 0.88, podium * 0.93, 0.08],
		[podium * 0.93, podium, 0.15],
	] as const)
		board(
			out,
			HOME,
			[-w - by - more, y0, -l - by - more],
			[w + by + more, y1 - 0.004, l + by + more],
			plain,
			{ but: y0 ? "" : "d", laid: true },
		);
	// Steps between two walls that carry them on either side.
	const cheek = d * 1.25;
	const front = within(HOME, [0, 0, l + by]);
	const run = steps(
		out,
		front,
		[-w - by + cheek, w + by - cheek],
		podium,
		{ rise: 0.18, tread: 0.3 },
		of,
	);
	for (const side of [1, -1]) {
		const [x0, x1] =
			side > 0 ? [w + by - cheek, w + by] : [-w - by, -w - by + cheek];
		board(out, front, [x0, 0, 0], [x1, podium, run * 0.62], of, {
			but: "db",
			laid: true,
		});
		board(
			out,
			front,
			[x0 - 0.06, podium - 0.004, -0.1],
			[x1 + 0.06, podium + d * 0.16, run * 0.62 + 0.06],
			plain,
			{ but: "" },
		);
		board(out, front, [x0, 0, run * 0.62], [x1, podium * 0.5, run + 0.25], of, {
			but: "db",
			laid: true,
		});
	}
	const wallFrom = porch;
	const open = Array.from({ length: columns }, (_, i) =>
		Array.from({ length: porch }, (_, k) => [i, k] as const),
	)
		.flat()
		// (Behind the first row only those at the sides and one within them stand.)
		.filter(
			([i, k]) =>
				!k ||
				i < 1 ||
				i > columns - 2 ||
				(columns > 5 && (i === 1 || i === columns - 2) && k < porch),
		)
		.map(([i, k]) => [i, k, placeOf({ spans, apart }, i, k)] as const);
	const stands = standing(chance, ruin, open);
	// (While the walls are whole they carry the beams, and once those have gone the walls come down.)
	const solid = ruin < 0.35;
	const left = solid ? 0 : ruin;
	const plan: Plan = {
		order,
		d,
		apart,
		floor: podium,
		high,
		spans,
		of: plain,
		ruin,
		stands,
		walled: () => solid,
	};
	for (const it of stands.values()) column(work, plan, it);
	const thick = d * 0.75;
	const z0 = l - wallFrom * apart;
	const f = (x: number, z: number, turn: number) =>
		within(HOME, [x, podium, z], turn);
	for (const side of [1, -1])
		wallOf(
			work,
			f(side * w, 0, Math.PI / 2),
			[-z0 - thick / 2, l + thick / 2],
			high,
			thick,
			of,
			left,
		);
	wallOf(
		work,
		f(0, -l, 0),
		[-w + thick / 2, w - thick / 2],
		high,
		thick,
		of,
		left,
	);
	wallOf(
		work,
		f(0, z0, 0),
		[-w + thick / 2, w - thick / 2],
		high,
		thick,
		of,
		left,
		{
			x: 0,
			y: 0,
			wide: Math.min(w * 0.6, high * 0.32),
			high: high * 0.64,
			head: "flat",
			deep: thick,
			fill: "door",
			round: { ...plain, wide: d * 0.28, out: d * 0.1 },
		},
	);
	// Half of each column shows on the wall.
	for (let k = wallFrom; k <= spans[1]; k++)
		for (const i of [0, spans[0]]) {
			const at = placeOf(plan, i, k);
			column(
				work,
				plan,
				{
					at: [at[0] + (i ? 1 : -1) * d * 0.12, at[1]],
					left: ruin && chance() < ruin ? 0.1 + 0.5 * chance() : 1,
				},
				true,
			);
		}
	for (let i = 1; i < spans[0]; i++) {
		const at = placeOf(plan, i, spans[1]);
		column(
			work,
			plan,
			{
				at: [at[0], at[1] - d * 0.12],
				left: ruin && chance() < ruin ? 0.1 + 0.5 * chance() : 1,
			},
			true,
		);
	}
	const over = beams(work, plan);
	if (!ruin)
		board(out, HOME, [-w, podium + high, -l], [w, podium + high + d * 0.2, l], {
			stuff: "timber",
			tint: [0.42, 0.35, 0.28],
		});
	else fallen(work, plan, [w + by + 0.3, l + by + run + 0.4]);
	roofOver(work, plan, over, plain);
	return told;
}
