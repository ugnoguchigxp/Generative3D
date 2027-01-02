/** What a wall shows to those who go by close to it: doors of store rooms, blind arches, niches for a lamp, plaster that has come away, spouts, seats. */
import {
	bar,
	box,
	of,
	put,
	recess,
	shade,
	type Built,
	type Frame,
	type Head,
	type Hole,
	type Of,
	type P,
	type Rgb,
	type Yard,
} from "./build";
import { quad, sheet } from "../house/pieces";

/** From where to where along a wall something is, and how far from the ground it begins: what is low goes under it. */
export type Stretch = readonly [from: number, to: number, foot: number];
export const stretchOf = ({ x, y, wide }: Hole, about = 0): Stretch => [
	x - wide / 2 - about,
	x + wide / 2 + about,
	y < 0.5 ? 0 : y - 0.2,
];
export type Lane = {
	long: number;
	/** Metres to the wall across. */
	room: number;
	/** The height of the roof behind the wall: there the rain runs out. */
	roof: number;
	/** How far up from the ground another stuff covers the wall. */
	dado?: number;
	taken: readonly Stretch[];
	wall: Of;
	/** What shows where the plaster has gone. */
	under?: Of;
	stone: Of;
	wood: Rgb;
	head: Head;
	/** Whether a row of blind arches may take up the whole wall. */
	arches?: boolean;
	chance: () => number;
};
/** `holes` go into the wall when it is built; then `dress` puts all the rest on it. */
export function laneWall({
	long,
	room,
	roof,
	dado = 0,
	taken,
	wall,
	under,
	stone,
	wood,
	head,
	arches = false,
	chance,
}: Lane) {
	const used = [...taken];
	/** A place for something `wide`, clear of all else that goes down to `top`, or none. */
	const spot = (wide: number, top = Infinity) => {
		for (let k = 0; k < 6 && long > wide + 0.7; k++) {
			const x = wide / 2 + 0.35 + (long - wide - 0.7) * chance();
			const own: Stretch = [x - wide / 2, x + wide / 2, 0];
			if (
				used.some(
					([a, b, foot]) =>
						foot < top && own[1] > a - 0.12 && own[0] < b + 0.12,
				)
			)
				continue;
			used.push(own);
			return x;
		}
		return undefined;
	};
	const blind: Hole[] = [];
	const [stores, niches]: [Hole[], Hole[]] = [[], []];
	if (arches && !taken.length && long > 4.6 && chance() < 0.45) {
		const many = Math.floor((long - 0.4) / 2.3);
		for (let k = 0; k < many; k++) {
			const hole: Hole = {
				x: (long * (k + 0.5)) / many,
				y: 0,
				wide: Math.min(2, long / many - 0.55),
				high: Math.min(2.75, roof - 0.5),
				head: "pointed",
			};
			blind.push(hole);
			used.push(stretchOf(hole));
		}
	} else {
		const store = chance() < 0.5 ? spot(1.25) : undefined;
		if (store !== undefined)
			stores.push({ x: store, y: 0.12, wide: 0.92, high: 1.78, head });
		const niche = chance() < 0.6 ? spot(0.5) : undefined;
		if (niche !== undefined)
			niches.push({
				x: niche,
				y: Math.max(1.45, dado + 0.12),
				wide: 0.3,
				high: 0.42,
				head: head === "flat" ? "round" : head,
			});
	}
	const holes = [...blind, ...stores, ...niches];
	const dress = (it: Yard, f: Frame) => {
		const { shape } = it;
		for (const hole of blind)
			recess(shape, f, hole, 0.13, wall, {
				...wall,
				tint: shade(wall.tint, 0.97),
			});
		for (const hole of niches)
			recess(shape, f, hole, 0.15, wall, of("plaster", shade(wall.tint, 0.62)));
		for (const hole of stores) storeDoor(shape, f, hole, { wall, stone, wood });
		// A seat of stone against the wall, where the lane is wide enough for one to sit and one to go by.
		const wide = 1.2 + 0.9 * chance();
		const seat = room > 2.7 && chance() < 0.4 ? spot(wide, 0.8) : undefined;
		if (seat !== undefined) {
			const [l, r] = [seat - wide / 2, seat + wide / 2];
			box(shape, f, stone, [l, 0, 0], [r, 0.38, 0.34], "bd");
			box(
				shape,
				f,
				{ ...stone, tint: shade(stone.tint, 1.1) },
				[l - 0.03, 0.38, 0],
				[r + 0.03, 0.44, 0.37],
				"b",
			);
			if (chance() < 0.5)
				put(it, "herb", f, [chance() < 0.5 ? l + 0.2 : r - 0.2, 0.44, 0.17], {
					scale: 0.7,
					turn: chance() * 6,
				});
		} else if (chance() < 0.3) {
			const x = spot(0.45, 0.9);
			if (x !== undefined)
				put(it, chance() < 0.7 ? "herb" : "crock", f, [x, 0, 0.26], {
					scale: 0.85 + 0.25 * chance(),
					turn: chance() * 6,
				});
		}
		if (chance() < 0.65 && long > 2) {
			const x = 0.5 + (long - 1) * chance();
			const out = 0.5 + 0.25 * chance();
			bar(
				shape,
				f,
				[x, roof + 0.09, -0.05],
				[x, roof, out],
				0.13,
				0.1,
				of("timber", shade(wood, 1.15), chance() * 255),
			);
		}
		if (!under) return;
		// It goes first at the foot of the wall, where the damp comes up, and here and there higher.
		for (let k = Math.round((long / 2.4) * (0.4 + chance())); k > 0; k--) {
			const low = !dado && chance() < 0.6;
			const [w, h] = low
				? [0.35 + 0.75 * chance(), 0.16 + 0.26 * chance()]
				: [0.2 + 0.4 * chance(), 0.14 + 0.26 * chance()];
			const y = low
				? 0.05 + h * 0.3
				: Math.max(dado, 0.3) + h * 1.3 + (2.2 - dado * 0.6) * chance();
			const x = spot(w * 2.2, low ? y + h : Infinity);
			if (x !== undefined && y + h * 1.3 < roof - 0.2)
				bared(shape, f, [x, y], [w, h], wall, under, chance);
		}
	};
	return { holes, dress };
}
/** A patch where the wall's coat has come off, and the lip that it broke along. */
function bared(
	out: Built,
	f: Frame,
	[x, y]: P,
	[w, h]: P,
	coat: Of,
	under: Of,
	chance: () => number,
) {
	const many = 21;
	const [turn, bend] = [chance() * 6, 0.05 + 0.1 * chance()];
	// Broad bays with small bites out of them.
	const reach = Array.from({ length: many }, (_, k) => {
		const a = (k / many) * Math.PI * 2 + turn;
		return (
			0.84 +
			bend * Math.sin(2 * a) +
			0.1 * Math.sin(5 * a) +
			0.16 * (chance() - 0.5)
		);
	});
	const line = (by: number) =>
		reach.map((r, k): P => {
			const a = (k / many) * Math.PI * 2;
			return [
				x + (w * r + by) * Math.cos(a),
				Math.max(0.004, y + (h * r + by) * Math.sin(a)),
			];
		});
	const inner = line(0);
	// The coat above throws its shadow on what lies behind it.
	sheet(out, f, inner, [], 0.004, under, (p) =>
		p[1] > y + h * 0.25 ? 0.5 : 0.95,
	);
	const outer = line(0.018);
	const lip = { ...coat, tint: shade(coat.tint, 0.93) };
	for (const [k, a] of outer.entries()) {
		const n = (k + 1) % many;
		const [b, c, d] = [outer[n]!, inner[n]!, inner[k]!];
		// (None along the ground.)
		if (Math.max(a[1], b[1]) < 0.005) continue;
		const at = ([u, v]: P) => [u, v, 0.01] as const;
		quad(out, f, [at(a), at(b), at(c), at(d)], lip);
	}
}
function storeDoor(
	out: Built,
	f: Frame,
	hole: Hole,
	{ wall, stone, wood }: { wall: Of; stone: Of; wood: Rgb },
) {
	const { x, y, wide, high } = hole;
	const [l, r] = [x - wide / 2, x + wide / 2];
	const beam = of("timber", shade(wood, 0.8));
	recess(out, f, hole, 0.2, wall, of("planks", shade(wood, 1.05), x * 37));
	for (const h of [0.28, 0.95, 1.34])
		box(
			out,
			f,
			beam,
			[l + 0.03, y + h, -0.2],
			[r - 0.03, y + h + 0.09, -0.165],
			"b",
		);
	// Its bolt, and the ring one pulls it by.
	const iron = of("iron", [0.27, 0.25, 0.23]);
	box(
		out,
		f,
		iron,
		[x - 0.02, y + 1.08, -0.2],
		[r - 0.06, y + 1.13, -0.17],
		"b",
	);
	box(
		out,
		f,
		iron,
		[l + 0.16, y + 1.1, -0.2],
		[l + 0.21, y + 1.24, -0.15],
		"b",
	);
	if (hole.head === "flat")
		box(
			out,
			f,
			beam,
			[l - 0.16, y + high, -0.03],
			[r + 0.16, y + high + 0.12, 0.035],
			"b",
		);
	// (Its sill lies a hair over the foot of the hole.)
	box(out, f, stone, [l - 0.12, 0, -0.2], [r + 0.12, y + 0.005, 0.2], "bd");
}
/** Another stuff along the foot of a wall, but not across its doors. */
export function footing(
	out: Built,
	f: Frame,
	long: number,
	high: number,
	stuff: Of,
	gaps: readonly Stretch[],
) {
	let from = 0;
	for (const [a, b] of [
		...gaps.toSorted((p, q) => p[0] - q[0]),
		[long, long] as const,
	]) {
		if (a - from > 0.1)
			box(
				out,
				f,
				stuff,
				[from, 0, 0],
				[a, high, 0.035],
				`bd${from ? "" : "l"}${a < long ? "" : "r"}`,
			);
		from = Math.max(from, b);
	}
}
