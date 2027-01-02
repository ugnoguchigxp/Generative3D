/** What stands on and beside a court for its sport: goals, nets, apparatus, and at a match the tables and the benches. */
import { type P, within } from "../stadium/ring";
import { clamp, type V } from "../vector";
import {
	type Court as Sport,
	type Laid,
	type Lying,
	TABLE,
	BED,
} from "./rules";
import type { Shelf } from "./shelf";
import { LAID } from "./marks";
import type { GymAsked } from "./values";

const ends = [1, -1] as const;
const half = Math.PI / 2;
/** Puts things by a court: where they are and which way they look is said as if its length went along z. */
export class Beside {
	constructor(
		private readonly shelf: Shelf,
		private readonly at: Lying,
		/** The floor that there is: nothing is put where somebody sits, or into a wall. */
		private readonly floor: readonly P[],
	) {}
	/** Whether a place is on the floor. */
	has = ([x, z]: P) => within(this.floor, this.on([x, z]));
	private on([x, z]: P): P {
		const { at } = this;
		return at.across ? [at.x + z, at.z - x] : [at.x + x, at.z + z];
	}
	put(
		thing: string,
		values: Readonly<Record<string, number | string>>,
		[x, z]: P,
		turn = 0,
		y = 0,
	) {
		if (!this.has([x, z])) return;
		const { at } = this;
		const [a, b] = this.on([x, z]);
		const place: V = [a, y, b];
		this.shelf.stand(
			thing,
			values,
			"sport",
			place,
			turn + (at.across ? half : 0),
		);
	}
	/** Chairs in a row along z, from one place on, all looking the same way. */
	chairs(many: number, x: number, from: number, turn: number) {
		for (let i = 0; i < many; i++)
			this.put(CHAIR.thing, CHAIR.values, [x, from + i * 0.6], turn);
	}
	/** A table for those who keep the score, so many behind it; it stands at x and looks across the court. */
	table(x: number, many: number, z = 0) {
		const s = x > 0 ? -1 : 1;
		const each = 1.8;
		const count = Math.max(1, Math.round((many * 0.75) / each));
		for (let i = 0; i < count; i++)
			this.put(
				"table",
				{ wide: each, deep: 0.5, high: 0.74, wood: "white-paint" },
				[x, z + (i - (count - 1) / 2) * (each + 0.02)],
				s * half,
			);
		for (let i = 0; i < many; i++)
			this.put(
				CHAIR.thing,
				CHAIR.values,
				[x - s * 0.62, z + (i - (many - 1) / 2) * 0.75],
				s * half,
			);
	}
}
/** A light chair on runners, as it is stacked and carried in. */
const CHAIR = {
	thing: "chair",
	values: {
		back: "padded",
		top: "padded",
		stands: "runners",
		base: "steel",
		cover: "nap-blue",
		rise: 0.36,
	},
} as const;
type Hung = {
	/** How high the lowest beam is over a place, and how far it is to the wall behind it, as one goes that way. */
	beam: (p: P) => number;
	wall: (p: P, way: P) => number;
};
type Set = (own: {
	by: Beside;
	asked: GymAsked;
	at: Lying;
	size: Laid["size"];
	room: Laid["room"];
	hung: Hung;
	/** It is a match: there are those who keep the score, and benches. */
	match: boolean;
	/** Whether another court lies close beside this one, to its right (1) or its left. */
	next: (side: 1 | -1) => boolean;
}) => void;
/** How a net is called for. */
const net = (wide: number, high: number, deep: number, more = {}) =>
	({ wide, top: high, deep, ...more }) as Record<string, number | string>;
/** Panels round a court that nobody is to run past: plain ones, for whoever wants words on them. */
function panels(
	by: Beside,
	[x, z]: readonly [number, number],
	high: number,
	open: readonly ("left" | "right" | "ends")[] = [],
) {
	const each = 2;
	const row = (long: number, place: (t: number) => P, turn: number) => {
		const many = Math.floor((2 * long) / each);
		for (let i = 0; i < many; i++)
			by.put(
				"surround",
				{ wide: each - 0.02, high },
				place((i - (many - 1) / 2) * each),
				turn,
			);
	};
	if (!open.includes("right")) row(z, (t) => [x, t], -half);
	if (!open.includes("left")) row(z, (t) => [-x, t], half);
	if (!open.includes("ends")) {
		row(x, (t) => [t, z], Math.PI);
		row(x, (t) => [t, -z], 0);
	}
}
/** How far under its ring a basket that hangs has its foot: that of its net. */
const NET = 0.45;
/** A basket, its board's face 1.2 m within the line behind it, held as the hall has them, or as it can be held there. */
function basket(
	{ by, asked, at, hung }: Parameters<Set>[0],
	z: number,
	s: 1 | -1,
) {
	const way: P = at.across ? [s, 0] : [0, s];
	const place: P = at.across ? [at.x + z, at.z] : [at.x, at.z + z];
	const turn = s > 0 ? Math.PI : 0;
	const wall = hung.wall(place, way);
	const beam = hung.beam(place) - 3.05;
	const board = asked.kind === "school" ? "white" : "clear";
	const put = (values: Record<string, number | string>, y = 3.05 - NET) =>
		by.put("basketgoal", { ...values, board }, [0, z], turn, y);
	if (asked.goals === "wall" && wall > 0.6 && wall < 4.2)
		put({ kind: "wall", reach: round(wall) });
	else if (asked.goals !== "stands" && beam > 1.2 && beam < 11)
		put({ kind: "hung", rise: round(beam) });
	else put({ kind: "stand", reach: round(clamp(wall - 0.2, 1, 5.4)) }, 0);
}
/** Those for practice along the long walls of a school's hall, on the walk over the floor: they are always there. */
export function sideBaskets(
	shelf: Shelf,
	{ wide, long, gallery }: GymAsked,
	{ up }: { up: number },
) {
	if (!gallery || up || wide < 15) return;
	const many = long > 26 ? 2 : 1;
	for (const s of ends)
		for (let i = 0; i < many; i++)
			shelf.stand(
				"basketgoal",
				{ kind: "wall", reach: 0.6, board: "white" },
				"walls",
				[
					s * (wide / 2 - gallery - 0.62),
					3.05 - NET,
					((i + 0.5) / many - 0.5) * long * 0.94,
				],
				-s * half,
			);
}
const round = (v: number) => Math.round(v * 20) / 20;

const sets: Partial<Record<Sport, Set>> = {
	basketball(own) {
		const { by, room, match } = own;
		for (const s of ends) basket(own, s * 12.8, s);
		if (!match) return;
		const x = 7.5 + Math.min(room.side - 1, 2.4);
		by.table(x, 6);
		for (const s of ends)
			by.chairs(12, x + 0.2, s > 0 ? 5.2 : -5.2 - 11 * 0.6, -half);
	},
	threes(own) {
		basket(own, 4.3, 1);
		if (own.match) own.by.table(8.9, 4);
	},
	volleyball({ by, room, match, asked }) {
		const high = asked.kind === "school" ? 2.24 : 2.43;
		by.put(
			"courtnet",
			net(11, high, 1, { posts: "padded", rods: "yes" }),
			[0, 0],
		);
		by.put("refstand", { up: 1.2 }, [-6.1, 0], half);
		if (!match) return;
		const x = 4.5 + Math.min(room.side, 7) + 0.6;
		by.table(x, 4);
		for (const s of ends) by.chairs(8, x, s > 0 ? 2.6 : -2.6 - 7 * 0.6, -half);
	},
	badminton({ by, match }) {
		by.put("courtnet", net(6.1, 1.55, 0.76), [0, 0]);
		if (!match) return;
		by.put("refstand", { up: 1.55 }, [-3.9, 0], half);
		for (const s of ends) {
			by.put(CHAIR.thing, CHAIR.values, [3.6, s * 7.9], -half);
			for (const t of [1, 0.3])
				by.put(CHAIR.thing, CHAIR.values, [s * 3.5, s * t * 6.4], -s * half);
		}
	},
	takraw({ by }) {
		by.put("courtnet", net(6.7, 1.55, 0.7), [0, 0]);
	},
	tennis({ by, match }) {
		by.put("courtnet", net(12.8, 1.07, 1.05), [0, 0]);
		if (match) by.put("refstand", { up: 1.9 }, [-7.3, 0], half);
	},
	tabletennis({ by, match, room, asked }) {
		by.put("tabletennis", {}, [0, 0]);
		if (asked.level === "everyday") return;
		const x = TABLE.wide / 2 + room.side - 0.1;
		const z = TABLE.long / 2 + room.end - 0.1;
		panels(by, [x, z], 0.75);
		if (!match) return;
		by.put(CHAIR.thing, CHAIR.values, [-2.3, 0], half);
		by.table(2.5, 1);
	},
	handball(own) {
		const { by, room, match } = own;
		for (const s of ends)
			by.put("ballgoal", { bands: "red" }, [0, s * 20], s > 0 ? Math.PI : 0);
		if (!match) return;
		const x = 10 + Math.min(room.side - 0.5, 2.4);
		by.table(x, 4);
		for (const s of ends)
			by.chairs(14, x, s > 0 ? 3.7 : -3.7 - 13 * 0.6, -half);
	},
	futsal({ by, room, match }) {
		for (const s of ends)
			by.put("ballgoal", { bands: "none" }, [0, s * 20], s > 0 ? Math.PI : 0);
		if (!match) return;
		const x = 10 + Math.min(room.side - 0.4, 2.6);
		by.table(x, 3);
		for (const s of ends)
			by.chairs(12, x, s > 0 ? 5.2 : -5.2 - 11 * 0.6, -half);
	},
	goalball({ by }) {
		for (const s of ends)
			by.put(
				"ballgoal",
				{ wide: 9, tall: 1.3, deep: 0.9, bands: "none" },
				[0, s * 9],
				s > 0 ? Math.PI : 0,
			);
	},
	boccia({ by, match }) {
		// (Balls are thrown from chairs, out of the boxes at one end.)
		for (const x of [-2.5, 0.5])
			by.put(CHAIR.thing, CHAIR.values, [x, 5], Math.PI);
		if (match) by.table(4.4, 2);
	},
	trampoline({ by }) {
		for (const s of ends)
			by.put("trampoline", {}, [(s * (BED.wide + BED.apart)) / 2, 0]);
	},
	judo({ by, size, room, match, next }) {
		// (None where the next area lies.)
		const x0 = size[0] / 2 + room.side + 1.8;
		const s = ends.find((it) => !next(it) && by.has([it * x0, 0]));
		if (!match || !s) return;
		const x = s * (size[0] / 2 + room.side + 1);
		by.table(x, 4);
		by.put(
			"bigscreen",
			{ inches: 55, stands: "wheels", up: 1, shows: "nothing" },
			[x + s * 1.4, 3],
			-s * half,
		);
	},
	kendo({ by, size, match }) {
		if (!match) return;
		for (const s of ends)
			by.chairs(5, s * (size[0] / 2 + 1), -4 * 0.3, -s * half);
	},
	karate({ by, size, match }) {
		for (const [x, z] of [
			[1, 1],
			[1, -1],
			[-1, 1],
			[-1, -1],
		] as const)
			by.put(
				CHAIR.thing,
				CHAIR.values,
				[x * (size[0] / 2 + 1), z * (size[1] / 2 + 1)],
				Math.atan2(-x, -z),
				LAID.mat,
			);
		if (match) by.table(size[0] / 2 + 2.8, 3);
	},
	taekwondo({ by, size, match }) {
		if (match) by.table(size[0] / 2 + 2.8, 4);
	},
	wrestling({ by, match }) {
		if (match) by.table(7.4, 3);
	},
	rhythmic({ by, match }) {
		if (match) for (const z of [-4, 0, 4]) by.table(-9.6, 3, z);
	},
	fencing({ by, match, asked }) {
		const end = asked.level === "everyday" ? 7.4 : 9.4;
		for (const s of ends)
			by.put("bin", { kind: "drum", high: 0.55, wide: 0.32 }, [0.95, s * end]);
		by.table(1.95, match ? 3 : 1);
	},
	boxing({ by, match }) {
		by.put("boxingring", {}, [0, 0]);
		if (match) for (const s of ends) by.table(s * 5.2, 4);
	},
	weightlifting({ by, match }) {
		by.put("barbell", { rests: "platform" }, [0, 0]);
		if (match)
			for (const x of [-3.5, 0, 3.5])
				by.put(CHAIR.thing, CHAIR.values, [x, 5.5], Math.PI);
	},
	icehockey({ by }) {
		for (const s of ends)
			by.put(
				"ballgoal",
				{ wide: 1.83, tall: 1.22, deep: 1.1, bands: "none", frame: "sign-red" },
				[0, s * 26],
				s > 0 ? Math.PI : 0,
			);
	},
};
/** Sets up every court that is laid out. */
export function setUp(
	shelf: Shelf,
	asked: GymAsked,
	sport: Sport,
	{ courts, size, room }: Laid,
	hung: Hung,
	floor: readonly P[],
) {
	const match = asked.level !== "everyday";
	for (const at of courts) {
		const by = new Beside(shelf, at, floor);
		const next = (side: 1 | -1) =>
			courts.some((it) => {
				const [dx, dz] = [it.x - at.x, it.z - at.z];
				const [a, b] = at.across ? [-dz, dx] : [dx, dz];
				return (
					a * side > 0.5 && a * side < size[0] * 2.5 && Math.abs(b) < size[1]
				);
			});
		sets[sport]?.({ by, asked, at, size, room, hung, match, next });
		// The greatest games have panels all round the floor, a step off it.
		if (
			asked.level === "world" &&
			courts.length === 1 &&
			["basketball", "volleyball", "handball", "futsal", "badminton"].includes(
				sport,
			)
		)
			panels(
				by,
				[
					size[0] / 2 + clamp(room.side, 1.2, 5) + 0.1,
					size[1] / 2 + clamp(room.end, 1.2, 6.5) + 0.1,
				],
				0.9,
				sport === "badminton" ? [] : ["right"],
			);
	}
}
