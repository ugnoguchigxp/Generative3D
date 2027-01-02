/**
 * Puts the lots of a set into a room so that nothing is in anything else, nor in a wall, a shelf, a pillar or the leaf of a
 * door, and that everybody gets to everybody: into a larger room, if there is no room for it in this one.
 */
import { boundsOf, inside, type P, toWalls } from "../../../algorithms/rooms";
import type { Registered, Way } from "../../../play/registered";
import type { Amiss, Region, WorkSet } from "../../../play/set";
import { waysOf } from "../../ways";
import { block, type Box, type Site, type Taken } from "../../site";
import { around, axes, off, rimOf, toSide } from "./boxes";
import {
	gapOf,
	type Group,
	groupsOf,
	inWay,
	liftedBy,
	movedBy,
	onOthers,
	type Stood,
	turnOf,
} from "./groups";
import { hiddenBy, TALL } from "./sight";

/** All that stands in a room, and where one goes in it. */
export type Settled = {
	groups: Group[];
	ways: Way[];
	/** Where one comes in, if there is a door. */
	door?: NonNullable<Site["door"]>;
	amiss: Amiss[];
	/** Metres to the nearest of all that stands on the floor. */
	free: (at: P) => number;
	/** How far off all is from where it was to be. */
	off: number;
};

/** Metres that are left between two lots for somebody to go through, if there is room for that. */
export const LANES = [0.62, 0.4, 0.06] as const;
/** What is before the door: nothing stands there. */
const DOOR = { half: [0.45, 0.5] as P };
/** Metres from a wall to what stands before it; and to whoever stands there, who puts their hands on their hips. */
const WALL = 0.03;
const ELBOWS = 0.24;

/** Metres from a wall to what hangs on it, and between two things there, or from one to what stands under it. */
const HANGS = 0.004;
/** The same before a frame, and before what hangs at a window already. */
const OFF = { before: 0.07, over: 0.2 };
const CLEAR = 0.05;
/** How bad it is that something hangs on another wall than it is said to, and that there is no room for it on any. */
const OTHER = 0.7;
/** Metres that it may hang higher than it is asked to; what ends so near to the floor as a curtain does not. */
const LIFTS = [0.2, 0.4];
const ONFLOOR = 0.3;
const NOWHERE = 1.5;

/** How bad a metre is from the middle of a wall along it, next to one away from it. */
const ALONG = 0.4;

/** Metres that are left free before whoever is at the front. */
const BEFORE = 0.9;
/** And one from where a thing was to be that nobody is at, next to one of somebody. */
const LESS = 0.35;

/** The names of all that there is, and where it is. */
export function boxesOf(groups: readonly Group[]): Map<string, Box> {
	const seated = ({ at }: Stood): Box => ({
		at,
		yaw: 0,
		half: [0.2, 0.2],
		low: 0,
		high: 1.3,
	});
	return new Map(
		groups.flatMap(({ laid, stood, taken, rows }): [string, Box][] => [
			...laid.map(({ id, box }): [string, Box] => [id, box]),
			...stood.map((it): [string, Box] => [
				it.id,
				taken.find(({ of }) => of === it.id) ?? seated(it),
			]),
			...rows,
		]),
	);
}

/** Where the middle of a lot is to be, how far off another place is from that, and whether it may be there at all. */
function wanted(
	{ link, taken, stood, hangs }: Group,
	site: Site,
	placed: ReadonlyMap<string, Box>,
	/** At a wall is anywhere along it, and not only at its middle. */
	along: boolean,
): { at: P; bad: (by: P) => number } {
	const own = around(taken.filter(({ on }) => !on));
	const { left, right, back, front: end } = boundsOf(site.outline);
	if (hangs) {
		// (On the wall at the back, over what it is said to be at, or on one at a side: along that it may be anywhere, and nowhere off it.)
		const { x, z } = "in" in link ? sidesOf(link) : { x: 0, z: -1 };
		const off =
			hangs === "before" || hangs === "over"
				? OFF[hangs]
				: HANGS + (site.proud ?? 0);
		const side = z < 0 ? 0 : x;
		const over = "of" in link ? placed.get(link.of)?.at[0] : undefined;
		const middle =
			over ??
			(x < 0
				? left + (right - left) * 0.25
				: x > 0
					? right - (right - left) * 0.25
					: (left + right) / 2);
		const at: P = side
			? [
					side < 0 ? left + own.half[0] + off : right - own.half[0] - off,
					(back + end) / 2 - (end - back) * 0.1,
				]
			: [middle, back + own.half[1] + off];
		return {
			at: [at[0] - own.at[0], at[1] - own.at[1]],
			bad: ([dx, dz]) =>
				Math.abs(side ? dx : dz) > 1e-6
					? Infinity
					: Math.abs(side ? dz : dx) * ALONG,
		};
	}
	if ("in" in link) {
		const { x, z } = sidesOf(link);
		// (At the very front somebody is before the lens, or too near to it to be in one picture with the others.)
		const front = end - (along && z > 0 && stood.length ? BEFORE : 0);
		const at = (
			way: number,
			[from, to]: P,
			middle: number,
			half: number,
		): number =>
			(way < 0
				? from + half + WALL + 0.02
				: way > 0
					? to - half - WALL - 0.02
					: (from + to) / 2) - middle;
		return {
			at: [
				at(x, [left, right], own.at[0], own.half[0]),
				at(z, [back, front], own.at[1], own.half[1]),
			],
			bad: ([dx, dz]) =>
				Math.abs(dx) * (x ? 1.6 : along && z ? ALONG : 1) +
				Math.abs(dz) * (z ? 1.6 : along && x ? ALONG : 1),
		};
	}
	const other = placed.get(link.of);
	if (!other) return { at: [0, 0], bad: ([x, z]) => Math.hypot(x, z) };
	const out = other.yaw + turnOf(link);
	const [u, v] = axes(out);
	const on = ([x, z]: P, [a, b]: P) => Math.abs(x * a + z * b);
	const reach = (box: Box, way: P) =>
		Math.max(
			...rimOf(box, 9).map(
				([x, z]) => (x - box.at[0]) * way[0] + (z - box.at[1]) * way[1],
			),
		);
	const far = reach(other, v) + reach(own, v) + gapOf(link);
	const [x, z] = off(other.at, out, 0, far);
	return {
		at: [x - own.at[0], z - own.at[1]],
		bad: (by) => {
			const ahead = by[0] * v[0] + by[1] * v[1];
			return on(by, u) * 1.5 + (ahead < 0 ? -ahead * 2.2 : ahead);
		},
	};
}
const sidesOf = ({ in: name }: Region) => ({
	x: name.includes("left") ? -1 : name.includes("right") ? 1 : 0,
	z: name.includes("back") ? -1 : name.includes("front") ? 1 : 0,
});

const STEP = 0.12;
/** As many metres off as that is as bad as that somebody is hidden from those who watch. */
const HIDDEN = 4;
/** Metres of what hides whoever sits behind it. */
const SITTING = 1.05;
/** Everywhere within a room from one place in it, on a grid. */
function everywhere({ outline }: Site): P[] {
	const { left, right, back, front } = boundsOf(outline);
	const [nx, nz] = [
		Math.ceil((right - left) / STEP),
		Math.ceil((front - back) / STEP),
	];
	return Array.from({ length: (2 * nx + 1) * (2 * nz + 1) }, (_, i): P => [
		((i % (2 * nx + 1)) - nx) * STEP,
		(Math.floor(i / (2 * nx + 1)) - nz) * STEP,
	]);
}
/** What a lot keeps to itself: all that is on its platform, and that. */
const zoneOf = ({ level }: Group): Taken[] => {
	if (!level) return [];
	const { from, to, step } = level;
	return [
		block("(level)", {
			at: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2],
			yaw: 0,
			half: [(to[0] - from[0]) / 2 + step, (to[1] - from[1]) / 2 + step],
		}),
	];
};
const grown = (box: Taken, by: number): Taken => ({
	...box,
	half: [box.half[0] + by, box.half[1] + by],
});

/** All lots of a set where they belong, or as near to that as there is room; those for which there is none are told. */
function placedIn(
	site: Site,
	lots: readonly Group[],
	lane: number,
	/** Nobody is to be hidden behind what is high, if there is another place for that or for them. */
	open: boolean,
) {
	const { outline, door } = site;
	const built = [...site.built];
	if (door)
		built.push(
			block("(door)", { at: door.at, yaw: door.yaw, half: DOOR.half }),
		);
	const steps = everywhere(site);
	/** What something else is beside. */
	const said = new Set(
		lots.flatMap(({ link }) => ("of" in link ? [link.of] : [])),
	);
	const placed: Group[] = [];
	const lost: Group[] = [];
	const names = new Map<string, Box>();
	let off = 0;
	/** What each that is there keeps clear of itself. */
	const there: Taken[] = [];
	const held = (it: Taken) =>
		rimOf(it, 0.5).every(
			(at) =>
				inside(outline, at) &&
				toWalls(outline, at) >= (it.is === "body" ? ELBOWS : WALL),
		);
	const { left, right, back, front } = boundsOf(outline);
	const { eye } = site.whole({
		at: [(left + right) / 2, (back + front) / 2],
		yaw: 0,
		half: [(right - left) / 2, (front - back) / 2],
		low: 0,
		high: 0,
	});
	const isHigh = ({ is, high }: Taken) => is === "thing" && high > SITTING;
	/** What of that is high enough to hide somebody: whoever sits is hidden by less. */
	const before = ({ sits }: Stood, all: readonly Taken[]) =>
		sits ? all : all.filter(({ high }) => high > TALL);
	/** How many would be hidden if a lot were moved by so much: of those who are there by what is high in it, and of its own. */
	const hides = ({ taken, stood }: Group) => {
		const high = taken.filter(isHigh);
		const others = placed.flatMap((it) => it.stood);
		const there = placed.flatMap((it) => it.taken.filter(isHigh));
		if (!open || !(high.length * others.length + there.length * stood.length))
			return () => 0;
		return ([x, z]: P) => {
			const by = <T extends { at: P }>(it: T): T => ({
				...it,
				at: [it.at[0] + x, it.at[1] + z],
			});
			const own = high.map(by);
			return (
				others.filter((it) => hiddenBy(eye, it, 0, before(it, own))).length +
				stood.filter((it) => hiddenBy(eye, by(it), 0, before(it, there))).length
			);
		};
	};
	// (What hangs over what stands at a wall is put there when that is known, if nothing else is to be beside it.)
	const last = ({ hangs, laid }: Group) =>
		!!hangs &&
		!laid.some(({ id, thing }) => said.has(id) || said.has(thing.id));
	/** Whether there is a place for a lot: it is put there. */
	const put = (lot: Group): boolean => {
		const own = lot.taken.filter(({ on }) => !on);
		// (There is no need to look for room for what is larger than all of the room.)
		const { half } = around(own);
		if (half[0] * 2 > right - left || half[1] * 2 > front - back) {
			return false;
		}
		const own_ = [...own, ...zoneOf(lot)];
		const { at, bad } = wanted(lot, site, names, open);
		const link = lot.link;
		const near = lot.hangs ? CLEAR : "of" in link ? gapOf(link) : Infinity;
		// (A curtain goes before a window, if that has none of its own.)
		const before = lot.hangs && !["beside", "else"].includes(lot.hangs);
		const walls = lot.hangs
			? [
					...built,
					...(site.openings ?? []).filter(
						({ of }) => !before || (of === "(curtain)" && lot.hangs !== "over"),
					),
				].map((it) => ({ ...it, of: "(wall)" }))
			: built;
		// (Most places are out of the room at the first look: they are not put in order with the others.)
		const { at: middle, half: wide } = around(own);
		const [dx, dz] = [at[0] + middle[0], at[1] + middle[1]];
		const within = ([x, z]: P) =>
			dx + x - wide[0] >= left &&
			dx + x + wide[0] <= right &&
			dz + z - wide[1] >= back &&
			dz + z + wide[1] <= front;
		const hidden = hides(lot);
		let found: { it: P; bad: number; far: number } | undefined;
		const fits = (it: P) => {
			const by: P = [at[0] + it[0], at[1] + it[1]];
			const moved = (box: Taken): Taken => ({
				...box,
				at: [box.at[0] + by[0], box.at[1] + by[1]],
			});
			// (Whether it is clear of the walls takes longest to find out: that comes last.)
			return (
				own_.every((box) => {
					const here = moved(box);
					const wide = grown(here, Math.min(lane, near));
					return (
						walls.every((other) => !inWay(here, other)) &&
						there.every(
							(other) =>
								// (A platform is under what hangs.)
								(lot.hangs && other.of === "(level)") ||
								!inWay(
									// (Two platforms, and what is on them, only have to be clear of each other.)
									here.of === "(level)" || other.of === "(level)" ? here : wide,
									other.of === here.of ? { ...other, of: "" } : other,
								),
						)
					);
				}) &&
				(lot.hangs
					? own.every((box) =>
							rimOf(moved(box), 0.5).every((at) => inside(outline, at)),
						)
					: own.every((box) => held(moved(box))))
			);
		};
		for (const one of steps
			.filter(within)
			.map((it) => ({ it, bad: bad(it) }))
			.toSorted((a, b) => a.bad - b.bad)) {
			if (found && one.bad >= found.bad) break;
			const { it } = one;
			const all = one.bad + HIDDEN * hidden([at[0] + it[0], at[1] + it[1]]);
			if ((!found || all < found.bad) && fits(it))
				found = { it, bad: all, far: one.bad };
		}
		if (!found || !Number.isFinite(found.bad)) {
			return false;
		}
		// (Where what nobody has to do with stands is worth no larger room, but that it hides nobody is.)
		const less = open && !lot.stood.length && !said.has(lot.taken[0]?.of ?? "");
		off += less ? found.bad - (1 - LESS) * found.far : found.bad;
		const moved = movedBy(lot, [at[0] + found.it[0], at[1] + found.it[1]]);
		placed.push(moved);
		there.push(...moved.taken.filter(({ on }) => !on), ...zoneOf(moved));
		for (const [name, box] of boxesOf([moved])) names.set(name, box);
		return true;
	};
	for (const lot of lots.toSorted((a, b) => +last(a) - +last(b))) {
		if (put(lot)) continue;
		const { hangs } = lot;
		// (Over something low against the wall it hangs a little higher; that is better than on another wall.)
		if (
			hangs &&
			LIFTS.some((by) => {
				const higher = liftedBy(lot, by);
				const { low, high } = around(higher.taken);
				return low - by > ONFLOOR && high < site.roof && put(higher);
			})
		)
			continue;
		if (hangs) off += OTHER;
		if (hangs === "else" && put({ ...lot, hangs: "before" })) continue;
		if (hangs && hangs !== "beside" && put({ ...lot, hangs: "over" })) continue;
		if (lot.hangs && onOthers(lot).some(put)) continue;
		if (lot.hangs) off += NOWHERE;
		lost.push(lot);
	}
	return { placed, lost, names, built, off };
}

/** Metres from a place to the nearest of what stands there: less than 0 in it, and outside the room. */
function freeIn(
	{ outline }: Site,
	built: readonly Taken[],
	groups: readonly Group[],
) {
	const all = [
		...built.filter(({ of }) => of !== "(door)"),
		...groups.flatMap(({ taken }) =>
			taken.filter(({ is, on }) => is === "thing" && !on),
		),
	];
	return (at: P) => {
		if (!inside(outline, at)) return -1;
		let least = toWalls(outline, at);
		for (const it of all) {
			least = Math.min(least, toSide(at, it));
			if (least < -0.5) break;
		}
		return least;
	};
}

/** To which of some places one gets from the first of them at all: looked for coarsely, before the ways themselves are. */
function reachedOf(
	{ outline }: Site,
	places: readonly P[],
	free: (at: P) => number,
	body: number,
): boolean[] {
	const cell = 0.12;
	const { left, right, back, front } = boundsOf(outline);
	const [nx, nz] = [
		Math.ceil((right - left) / cell),
		Math.ceil((front - back) / cell),
	];
	const at = (i: number): P => [
		left + ((i % nx) + 0.5) * cell,
		back + (Math.floor(i / nx) + 0.5) * cell,
	];
	const near = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.55;
	const seen = new Uint8Array(nx * nz);
	const first = places[0];
	if (!first) return [];
	const line: number[] = [];
	const add = (i: number) => {
		if (seen[i]) return;
		const here = at(i);
		const open = free(here);
		seen[i] = 1;
		if (
			open >= body - 0.02 ||
			(open >= 0.1 && places.some((it) => near(it, here)))
		)
			line.push(i);
	};
	const cellOf = ([x, z]: P) =>
		Math.floor((z - back) / cell) * nx + Math.floor((x - left) / cell);
	const reached = new Set<number>();
	add(cellOf(first));
	while (line.length) {
		const i = line.pop()!;
		reached.add(i);
		const [x, z] = [i % nx, Math.floor(i / nx)];
		if (x) add(i - 1);
		if (x < nx - 1) add(i + 1);
		if (z) add(i - nx);
		if (z < nz - 1) add(i + nx);
	}
	return places.map((it) => {
		const i = cellOf(it);
		return [i, i - 1, i + 1, i - nx, i + nx].some((k) => reached.has(k));
	});
}

const isDoor = ({ id }: { id: string }) => id === "inside-door";
/** How near one goes by those who are at other marks, and by what stands there: as is usual, and if there is no other way. */
const NEAR = [
	{ apart: 0.64, body: 0.27 },
	{ apart: 0.46, body: 0.27 },
	{ apart: 0.3, body: 0.18 },
] as const;

/** As many metres off as that is as bad as that somebody hardly gets through. */
const TIGHT = 3;

/** A set in one room: nothing, if something finds no room in it or somebody gets nowhere; with `least`, all that can be had. */
export function inRoom(
	site: Site,
	set: WorkSet,
	props: Registered["props"],
	lane: number,
	least: boolean,
): Settled | undefined {
	const { door } = site;
	let before: Map<string, Box> | undefined;
	let made: ReturnType<typeof placedIn> | undefined;
	let amiss: Amiss[] = [];
	// (What looks to something in another lot is turned to where that was found to be the first time.)
	const looks = [...set.things, ...set.spots].some(
		({ faces }) => typeof faces === "object",
	);
	for (let i = 0; i < (looks ? 3 : 1); i++) {
		const lots = groupsOf(set, props, before);
		amiss = lots.amiss;
		made = placedIn(site, lots.groups, lane, set.laid === 2);
		// (There is no larger room for what finds no place on a wall: it is told, and left out.)
		if (made.lost.some(({ hangs }) => !hangs) && !least) return undefined;
		const same =
			before &&
			[...made.names].every(([name, { at }]) => {
				const other = before!.get(name)?.at;
				return other && Math.hypot(at[0] - other[0], at[1] - other[1]) < 0.02;
			});
		before = made.names;
		if (same) break;
	}
	const { placed, lost, built, off } = made!;
	for (const { laid, stood } of lost)
		for (const { id } of [...laid, ...stood])
			amiss.push({ id, is: "full", of: "" });
	const free = freeIn(site, built, placed);
	const marks = Object.fromEntries([
		...placed.flatMap(({ stood, laid }) =>
			stood.map(({ id, at, sits }) => {
				const seat = laid.find((it) => it.id === sits)?.at;
				return [id, { at, ...(seat && { keeps: seat }) }] as const;
			}),
		),
		// (Whoever has a spot called so is meant by it, and not the door.)
		...(door && !placed.some(({ stood }) => stood.some(isDoor))
			? [["inside-door", { at: door.at }] as const]
			: []),
	]);
	const settled = {
		groups: placed,
		amiss,
		free,
		off,
		...(door && { door }),
	};
	const all = Object.values(marks).map(({ at }) => at);
	for (const near of NEAR) {
		// (One who has to go sideways goes through what stands there with their arms: rather all is a little further off in a larger room.)
		const tight = set.laid === 2 && near.body < NEAR[0].body;
		if (!reachedOf(site, all, free, near.body).every(Boolean)) continue;
		const ways = waysOf(marks, site.outline, free, near);
		if (ways) return { ...settled, off: off + (tight ? TIGHT : 0), ways };
	}
	return least ? { ...settled, ways: someWays(site, marks, free) } : undefined;
}

/** The ways between as many as can be had where not all are joined: to the others there is none, and whoever goes there is told so. */
function someWays(
	site: Site,
	marks: Parameters<typeof waysOf>[0],
	free: (at: P) => number,
): Settled["ways"] {
	const near = NEAR.at(-1)!;
	let left = Object.entries(marks);
	let most: typeof left = [];
	while (left.length > most.length) {
		const places = left.map(([, { at }]) => at);
		const got = reachedOf(site, places, free, near.body);
		const here = left.filter((_, i) => got[i] || i === 0);
		if (here.length > most.length) most = here;
		left = left.filter((it) => !here.includes(it));
	}
	if (most.length < 2) return [];
	return waysOf(Object.fromEntries(most), site.outline, free, near) ?? [];
}
