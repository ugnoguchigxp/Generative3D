/**
 * What of a set belongs together, each lot laid out by itself: a desk with its chair, those who sit there, and what stands
 * on it. Bodies take room as things do: whoever sits has their knees before them, and whoever stands has room to turn.
 */
import drawnThings from "./drawn.json" with { type: "json" };
import type { P } from "../../../algorithms/rooms";
import { copiesIn } from "../../../algorithms/rooms/copies";
import type { Covers, Registered } from "../../../play/registered";
import type {
	Amiss,
	Beside,
	Region,
	SetSpot,
	SetThing,
	WorkSet,
} from "../../../play/set";
import type { Box, Taken } from "../../site";
import { around, axes, depth, off, shifted } from "./boxes";

type Props = Registered["props"];
/** What of a prop counts here, as it is asked for: how large it is, whether one sits on it, and how high its top is. */
type Stuff = {
	size: readonly [wide: number, high: number, deep: number];
	/** Metres that its middle is before its place, by where its front looks; and how far it is turned from that to be drawn so. */
	ahead: number;
	drawn: number;
	/** Metres before its place where whoever is to sit on it stands. */
	sits?: number;
	/** What lies on it lies so high; `flat`: one stands or sits at it as at a table. */
	top: number;
	flat: boolean;
	/** It goes down to the ground: nobody has their knees under it. */
	closed: boolean;
	/** Metres up to its foot, if it hangs on a wall. */
	hung?: number;
	covers?: Covers;
};
export type Laid = {
	/** What it is called; of what stands there more than once, each has its own name. */
	id: string;
	thing: SetThing;
	at: P;
	yaw: number;
	box: Taken;
	stuff: Stuff;
	/** Metres from the floor there up to where it stands, if that is on something. */
	high?: number;
	on?: string;
};
export type Stood = {
	id: string;
	spot: SetSpot;
	at: P;
	yaw: number;
	/** What one has before one there, to lay something on; and what one sits down on. */
	table?: string;
	sits?: string;
};
export type Level = {
	from: P;
	to: P;
	high: number;
	/** Metres round it on which there is a step half as high. */
	step: number;
};
export type Group = {
	/** Where it is to be. */
	link: Region | Beside;
	laid: Laid[];
	stood: Stood[];
	taken: Taken[];
	/** What its rows take as a whole, by the name of the row. */
	rows: Map<string, Box>;
	level?: Level;
	/** It is on a wall, and not on the floor: beside what opens there, or before it, as far from the wall as its frame is thick. */
	hangs?: "beside" | "before" | "over" | Covers;
};
const GAPS = { touching: 0.02, near: 0.12, steps: 1.2, far: 2.2 } as const;
const TURNS = {
	front: 0,
	left: Math.PI / 2,
	back: Math.PI,
	right: -Math.PI / 2,
} as const;
const LOOKS = {
	audience: 0,
	back: Math.PI,
	left: -Math.PI / 2,
	right: Math.PI / 2,
} as const;
/** Metres from the front of a seat to who stands there to sit down, and from there to the edge of the table before them. */
const [STANDS, DESK] = [0.27, 0.33] as const;
/** Before a low one that goes down to the ground: whoever bends over it has their knees there. */
const BLOCK = { under: 0.75, off: 0.46 } as const;
const edgeOf = ({ closed, top }: Stuff) =>
	closed && top < BLOCK.under ? BLOCK.off : DESK;
/** Metres that a table is high at the least, and one that has room under it for the knees of whoever sits there. */
export const TABLES = { least: 0.25, knees: 0.55 } as const;
/** From somebody who stands to what they stand beside; how wide and deep they are, and how far apart two are. */
const OFF = 0.45;
export const BODY = { half: 0.25, high: 1.75, apart: 0.7 } as const;
const SITS = { half: 0.35, before: 0.22, behind: 0.1, high: 1.35 } as const;
/** Between two of a row, and from one row to the next, for people to get in; and between two that are at one side of something. */
const ROW = { aside: 0.06, seats: 0.8, behind: 0.62, beside: 0.12 } as const;
/** Between two of a row on the top of something. */
const BETWEEN = 0.08;
/** What stands on a platform is so far from its edge. */
const EDGE = 0.25;

/** What has been asked for: the same things are laid out again for each size of a room, and some are built to be measured. */
const measured = new WeakMap<Props, Map<string, Stuff | undefined>>();
const MEASURED = 500;
function stuffOf(
	thing: Pick<SetThing, "prop" | "values">,
	props: Props,
	/** By what is drawn of it, and not by what it was said to take. */
	drawn: boolean,
): Stuff | undefined {
	let known = measured.get(props);
	if (!known) measured.set(props, (known = new Map()));
	const key = JSON.stringify([drawn, thing.prop, thing.values]);
	if (known.has(key)) return known.get(key);
	const stuff = measure(thing, props, drawn);
	if (known.size >= MEASURED) known.delete(known.keys().next().value!);
	known.set(key, stuff);
	return stuff;
}
/** What of a thing is drawn beyond what it was said to take, by its name, as `bun scripts/play/clashes/drawn.ts` has found it: metres from its middle to its back and to its front, and how wide it is. */
const beyond = new Map(
	Object.entries(
		drawnThings as unknown as Record<
			string,
			{ said: number[]; wide: number; back: number; front: number }
		>,
	),
);
function drawnOf(prop: string, said: readonly number[]) {
	const it = beyond.get(prop);
	// (It was found of the thing as it usually is: in another size it is as it says.)
	if (!it || it.said.some((much, i) => Math.abs(much - said[i]!) > 0.01))
		return undefined;
	const { wide, back, front } = it;
	return { wide, deep: front - back, before: (front + back) / 2 };
}
function measure(
	{ prop, values = {} }: Pick<SetThing, "prop" | "values">,
	props: Props,
	drawn: boolean,
): Stuff | undefined {
	const plan = Object.hasOwn(props, prop) ? props[prop]! : undefined;
	if (!plan || plan.built) return undefined;
	const room = plan.room?.(values) ?? { size: [0.3, 0.3, 0.3] as const };
	const [said, high, round] = room.size;
	const stands = room.stands ?? { deep: round, ahead: room.ahead ?? 0 };
	const perch = plan.sits?.(values);
	const bears = plan.bears?.(values);
	const hung = plan.hung?.(values);
	// (A thing is drawn with its front to whoever has it before them, against the way that it is turned: only what has one of its own, or is to be seen from straight before it, looks that way itself. As ../../../play/film.ts has it.)
	const ownFront = plan.fronts || plan.straight !== undefined;
	const turned = !ownFront || !!plan.looksBack;
	const is = drawn ? drawnOf(prop, room.size) : undefined;
	const { wide, deep, before } = is ?? {
		wide: said,
		deep: stands.deep,
		before: turned ? -stands.ahead : stands.ahead,
	};
	const size = [wide, high, deep] as const;
	return {
		size,
		ahead: before,
		drawn: turned ? Math.PI : 0,
		...(perch && {
			sits: Math.max(size[2] / 2 + before + STANDS, perch.ahead + 0.3),
		}),
		top: bears?.high ?? size[1],
		flat: !!bears && bears.high > TABLES.least,
		...(hung !== undefined && { hung }),
		...(hung !== undefined && { covers: plan.covers?.(values) }),
		closed: !!bears?.closed,
	};
}

type Try = { aside: number; ahead: number };
const tries = (bad: (it: Try) => number): readonly Try[] => {
	const all: Try[] = [];
	for (let ahead = 0; ahead <= 1.8001; ahead += 0.06)
		for (let aside = -1.6; aside <= 1.6001; aside += 0.1)
			all.push({ aside, ahead });
	return all.toSorted((a, b) => bad(a) - bad(b));
};
/** Places round one that is wanted beside something, the nearest first: for things rather further off than aside, for people the other way about. */
const TRIES = tries((it) => it.ahead + Math.abs(it.aside) * 2.5);
const ALONG = tries((it) => it.ahead * 2 + Math.abs(it.aside));
/** The same for whoever is right before or behind somebody, as those who watch see them: so far to a side that both are seen. */
const PAST = tries(
	(it) => it.ahead * 2 + 2 * Math.abs(Math.abs(it.aside) - 0.55),
);
const LINED = 0.8;
/** Metres that whoever stands beside another is before them or behind them. */
const STEPS = 0.17;

/** Whether two are in each other's way. */
export const inWay = (a: Taken, b: Taken): boolean =>
	a.of !== b.of && a.on === b.on && depth(a, b) > 0;
const free = (own: readonly Taken[], all: readonly Taken[]) =>
	own.every((it) => all.every((other) => !inWay(it, other)));

const isAlong = (side: Beside["side"]) => side === "front" || side === "back";
const halfAlong = ({ half }: Box, side: Beside["side"]) =>
	half[isAlong(side) ? 1 : 0];
const halfAcross = ({ half }: Box, side: Beside["side"]) =>
	half[isAlong(side) ? 0 : 1];
export const gapOf = ({ gap = "near" }: Beside) => GAPS[gap];
export const turnOf = ({ side }: Beside) => TURNS[side];
const isApart = ({ gap }: Beside) => gap === "steps" || gap === "far";

/** Turned as from one place to another: straight, or halfway between that. */
export function towards([x, z]: P, [u, v]: P, step = Math.PI / 4): number {
	const [dx, dz] = [u - x, v - z];
	return Math.hypot(dx, dz) < 0.05
		? 0
		: Math.round(Math.atan2(dx, dz) / step) * step;
}

/**
 * All lots of a set, laid out, in the order in which they are put into the room. `before`: where all was found to be the last
 * time, for what looks to something in another lot.
 */
export function groupsOf(
	set: WorkSet,
	props: Props,
	before?: ReadonlyMap<string, Box>,
): { groups: Group[]; amiss: Amiss[] } {
	// (A row is drawn apart only where what comes beside each of it does not fit in as it is: all others are laid out as ever.)
	const spaced = new Set<string>();
	for (;;) {
		const { tight, ...out } = laidOut(set, props, before, spaced);
		const more = tight.filter((id) => !spaced.has(id));
		if (!more.length) return out;
		for (const id of more) spaced.add(id);
	}
}
/** `spaced`: those things for which the rows that they are beside are as far apart as they need; `tight`: those for which there was no room beside each. */
function laidOut(
	{ things, spots, laid }: WorkSet,
	props: Props,
	before: ReadonlyMap<string, Box> | undefined,
	spaced: ReadonlySet<string>,
): { groups: Group[]; amiss: Amiss[]; tight: string[] } {
	const drawn = laid === 2;
	const tight: string[] = [];
	const groups: Group[] = [];
	const amiss: Amiss[] = [];
	const of = new Map<string, Group>();
	const raised = new Map<string, number>();
	const copies = copiesIn(things);
	const stuffs = new Map(
		things.map((it) => [it.id, stuffOf(it, props, drawn)] as const),
	);
	/** Those for which there was no room: what is at them has none either. */
	const full = new Set<string>();
	/** What it is to be at is not there: for want of room, or because nothing is called so. */
	const lacks = (id: string, other: string, names: readonly string[] = []) => {
		const is = full.has(other) ? "full" : "nothing";
		amiss.push({ id, is, of: other });
		if (is === "full") for (const name of [id, ...names]) full.add(name);
	};
	/** Those things on which somebody sits. */
	const used = new Set(
		spots.flatMap(({ at }) => ("sits" in at ? [at.sits] : [])),
	);

	/** Metres that whoever sits there needs besides, to stand up before it. */
	const roomAt = (names: readonly string[]) =>
		Math.max(
			0,
			...spots.map(({ at, room = 0 }) =>
				"sits" in at && names.includes(at.sits) ? room : 0,
			),
		);

	/** Metres that those of a row are further apart for what comes beside each of them: from one row to the next, and from one to the next of a row. */
	const lanesOf = (id: string): P => {
		const all: [number, number] = [0, 0];
		for (const { id: name, at } of things) {
			const it = stuffs.get(name);
			if (!it || !("of" in at) || !at.each || at.of !== id) continue;
			const [wide, , deep] = it.size;
			const seated =
				it.sits === undefined
					? undefined
					: deep / 2 - it.ahead + it.sits + DESK;
			if (isAlong(at.side)) all[0] += seated ?? deep + gapOf(at);
			else all[1] += wide + gapOf(at);
			if (!spaced.has(name)) continue;
			// (Turned to the table or as that is: whichever takes more.)
			const long = Math.max(wide, deep) + ROW.aside;
			const [own, its] = [stuffs.get(id)?.size ?? [0, 0, 0], isAlong(at.side)];
			if (its) all[1] = Math.max(all[1], long - own[0]);
			else {
				all[1] += Math.max(0, (seated ?? long) - wide);
				all[0] = Math.max(all[0], long - own[2]);
			}
		}
		return all;
	};
	/** What is there already, as a box of its own lot. */
	function known(name: string): { group: Group; box: Box } | undefined {
		const group = of.get(name);
		if (!group) return undefined;
		const stood = group.stood.find(({ id }) => id === name);
		const box =
			group.rows.get(name) ??
			group.laid.find(({ id }) => id === name)?.box ??
			(stood && bodyOf(stood, group));
		return box && { group, box };
	}
	const begun = (link: Region | Beside): Group => {
		const group = {
			link,
			laid: [],
			stood: [],
			taken: [],
			rows: new Map<string, Box>(),
		};
		groups.push(group);
		return group;
	};
	/** The lot that it is a part of, being right beside something in that. */
	const beside = (at: SetThing["at"] | SetSpot["at"], own?: number) => {
		if (!("of" in at) || (isApart(at) && !at.each)) return undefined;
		// (What is before something on a wall stands by itself, on the floor.)
		if (of.get(at.of)?.hangs) return undefined;
		// (What stands higher than what it is beside stands on a platform of its own.)
		if (own !== undefined && own !== (raised.get(at.of) ?? 0)) return undefined;
		return known(at.of);
	};
	/** Which way something looks that is at a side of something else, or in a lot of its own. */
	function yawOf(
		{ id, faces, at }: SetThing | SetSpot,
		other: Box | undefined,
		usual: "at" | "as" | "audience",
	): number {
		const its = "of" in at && other ? other.yaw + TURNS[at.side] : undefined;
		if (faces === undefined)
			return its === undefined || usual === "audience"
				? 0
				: usual === "at"
					? its + Math.PI
					: other!.yaw;
		if (typeof faces === "string") return LOOKS[faces];
		if (its !== undefined && (at as Beside).of === faces.to)
			return its + Math.PI;
		const to = known(faces.to);
		if (to && other && to.group === known((at as Beside).of)?.group) {
			const side = off(
				other.at,
				its!,
				0,
				halfAlong(other, (at as Beside).side) + 0.5,
			);
			return towards(side, to.box.at);
		}
		const [own, there] = [before?.get(id), before?.get(faces.to)];
		return own && there ? towards(own.at, there.at) : 0;
	}
	/** Those that come to one side of the same thing are spread along it: how far aside this one is to be. */
	const spread = (
		all: readonly { id: string; at: SetThing["at"] | SetSpot["at"] }[],
		id: string,
		{ of: name, side, gap = "near" }: Beside,
		wide: (id: string) => number,
	) => {
		const same = all.filter(
			({ at }) =>
				"of" in at &&
				at.of === name &&
				at.side === side &&
				(at.gap ?? "near") === gap,
		);
		const widths = same.map((it) => wide(it.id));
		const i = same.findIndex((it) => it.id === id);
		const before = widths.slice(0, i).reduce((sum, it) => sum + it, 0);
		const whole = widths.reduce((sum, it) => sum + it, 0);
		return before + widths[i]! / 2 - whole / 2;
	};

	for (const thing of things) {
		const stuff = stuffs.get(thing.id);
		if (!stuff || of.has(thing.id)) continue;
		const { id, at } = thing;
		const names = copies.get(id)!;
		if ("on" in at) {
			const under = known(at.on);
			const on = (at.each && copies.get(at.on)) || [at.on];
			if (!under) lacks(id, at.on, names);
			else if (
				names.every((it, i) =>
					laidOn(it, thing, stuff, on[i] ?? at.on, under.group, i),
				)
			)
				for (const name of [id, ...names]) of.set(name, under.group);
			else amiss.push({ id, is: "full", of: at.on });
			continue;
		}
		if ("of" in at && !known(at.of)) {
			lacks(id, at.of, names);
			continue;
		}
		const { hung } = stuff;
		const by = hung === undefined ? beside(at, thing.raised) : undefined;
		const group = by?.group ?? begun(at as Region | Beside);
		if (hung !== undefined) group.hangs = stuff.covers ?? "beside";
		const low =
			hung ??
			thing.raised ??
			("of" in at ? (raised.get(at.of) ?? 0) : undefined) ??
			0;
		raised.set(id, low);
		const box = (name: string, at: P, yaw: number): Taken => ({
			of: name,
			is: hung === undefined ? "thing" : "hung",
			at: off(at, yaw, 0, stuff.ahead),
			yaw,
			half: [stuff.size[0] / 2, stuff.size[2] / 2],
			low,
			high: low + stuff.size[1],
		});
		const laid = (name: string, at: P, yaw: number): Laid => ({
			id: name,
			thing,
			at,
			yaw,
			box: box(name, at, yaw),
			stuff,
			...(hung !== undefined && { high: hung }),
		});
		const takes = (all: readonly Laid[]) =>
			all.flatMap((it) => [
				it.box,
				...(stuff.sits !== undefined && used.has(it.id) ? [sitting(it)] : []),
			]);
		const put = (all: readonly Laid[], row: Box) => {
			group.laid.push(...all);
			group.taken.push(...takes(all));
			group.rows.set(id, row);
			for (const name of [id, ...names]) of.set(name, group);
		};
		if (!by) {
			const whole = wholeOf(thing, stuff, lanesOf(id));
			const other = "of" in at ? before?.get(at.of) : undefined;
			const yaw = yawOf(thing, other, "audience");
			const all = whole.places([0, 0], yaw, names, laid);
			put(all, rowBox(all, whole.half, yaw, low));
			continue;
		}
		const link = at as Beside;
		const atTable = stuff.sits !== undefined && isTable(link.of) ? "at" : "as";
		/** Beside one box, so far aside and so much further off than need be. */
		const besideOf = (other: Box, names: readonly string[]) => {
			const whole = link.each
				? wholeOf({}, stuff)
				: wholeOf(thing, stuff, lanesOf(id));
			const out = other.yaw + TURNS[link.side];
			const yaw = yawOf(thing, other, atTable);
			const turned = yaw - out;
			const own =
				Math.abs(Math.cos(turned)) * whole.half[1] +
				Math.abs(Math.sin(turned)) * whole.half[0];
			// (A seat at a table is so far from it that one gets in between.)
			const far =
				stuff.sits !== undefined && Math.cos(turned) < -0.7
					? whole.half[1] -
						stuff.size[2] / 2 +
						stuff.sits +
						roomAt([id, ...names]) +
						DESK -
						stuff.ahead
					: own + gapOf(link);
			const edge = halfAlong(other, link.side) + far;
			return (it: Try) => {
				const middle = off(other.at, out, it.aside, edge + it.ahead);
				const all = whole.places(middle, yaw, names, laid);
				return { all, row: rowBox(all, whole.half, yaw, low) };
			};
		};
		if (link.each && names.length > 1) {
			// (Not all are there if two are called the same: that is told by whoever checks it.)
			const each = copies.get(link.of)!.flatMap((name, i) => {
				const other = known(name);
				return other ? [besideOf(other.box, [names[i]!])] : [];
			});
			if (!each.length) {
				amiss.push({ id, is: "nothing", of: link.of });
				continue;
			}
			const found = TRIES.find((it) => {
				const own = takes(each.flatMap((one) => one(it).all));
				return (
					free(own, group.taken) &&
					own.every((one, i) => free([one], own.slice(i + 1)))
				);
			});
			if (!found) {
				tight.push(id);
				amiss.push({ id, is: "full", of: link.of });
				for (const name of [id, ...names]) full.add(name);
				continue;
			}
			const all = each.flatMap((one) => one(found).all);
			put(all, { ...around(all.map(({ box }) => box)) });
			continue;
		}
		const place = besideOf(by.box, names);
		const aside = spread(things, id, link, (name) => {
			const { size, sits } = stuffs.get(name) ?? stuff;
			const own = things.find((it) => it.id === name)!;
			const wide = wholeOf(own, { size, sits, ahead: 0 }).half[0] * 2;
			return Math.max(wide + ROW.beside, sits === undefined ? 0 : ROW.seats);
		});
		const moved = TRIES.map((it) => ({ ...it, aside: it.aside + aside }));
		const found = moved.find((it) => free(takes(place(it).all), group.taken));
		const { all, row } = place(found ?? { aside, ahead: 3 });
		if (!found && !free(takes(all), group.taken)) {
			amiss.push({ id, is: "full", of: link.of });
			for (const name of [id, ...names]) full.add(name);
			continue;
		}
		put(all, row);
	}

	for (const spot of spots) {
		const { id, at } = spot;
		if (of.has(id)) continue;
		if ("sits" in at) {
			const group = of.get(at.sits);
			const seat = group?.laid.find((it) => it.id === at.sits);
			if (!group || !seat || seat.stuff.sits === undefined) {
				if (seat) amiss.push({ id, is: "seat", of: at.sits });
				else lacks(id, at.sits);
				continue;
			}
			const place = seatOf(seat, spot.room);
			const table = tableBefore(place, seat.yaw, group);
			group.stood.push({
				id,
				spot,
				at: place,
				yaw: seat.yaw,
				sits: at.sits,
				...(table && { table }),
			});
			of.set(id, group);
			continue;
		}
		if ("of" in at && !known(at.of)) {
			lacks(id, at.of);
			continue;
		}
		const by = beside(at);
		const group = by?.group ?? begun(at as Region | Beside);
		let stood: Stood = {
			id,
			spot,
			at: [0, 0],
			yaw: yawOf(spot, undefined, "audience"),
		};
		if (by) {
			const link = at as Beside;
			const { box } = by;
			const out = box.yaw + TURNS[link.side];
			const yaw = yawOf(spot, box, "at");
			const table = isTable(link.of) && Math.cos(yaw - out) < -0.7;
			const its = group.laid.find((it) => it.id === link.of);
			const edge =
				halfAlong(box, link.side) +
				(table ? (its ? edgeOf(its.stuff) : DESK) : OFF) +
				(spot.room ?? 0);
			const place = ({ aside, ahead }: Try): Stood => ({
				id,
				spot,
				at: off(box.at, out, aside, edge + ahead),
				yaw,
			});
			const aside = spread(
				spots.filter(({ at }) => !("sits" in at)),
				id,
				link,
				() => BODY.apart + 0.04,
			);
			const fits = (it: Stood) =>
				free([bodyOf(it, group)], group.taken) &&
				group.stood.every(({ at }) => apart(at, it.at) >= BODY.apart);
			const reach = halfAcross(box, link.side) + 0.35;
			// (One right before or behind another would hide them from those who watch, or be hidden.)
			const lined = drawn && isSpot(link.of) && Math.abs(Math.cos(out)) > LINED;
			// (And those who stand side by side do not do so as soldiers: each second one is a little before the line, or behind it.)
			const abreast =
				drawn && isSpot(link.of) && Math.abs(Math.sin(out)) > LINED;
			const step = group.stood.length % 2 ? STEPS : -STEPS;
			const all = [
				...(abreast ? [{ aside: step, ahead: 0 }] : []),
				...(lined ? PAST : ALONG),
			].map((it) => ({ ...it, aside: it.aside + aside }));
			const found =
				all.find((it) => Math.abs(it.aside) <= reach && fits(place(it))) ??
				all.find((it) => fits(place(it)));
			stood = place(found ?? { aside, ahead: 2.4 });
			if (!found && !free([bodyOf(stood, group)], group.taken)) {
				amiss.push({ id, is: "full", of: link.of });
				full.add(id);
				continue;
			}
			if (table && its) stood.table = its.id;
			raised.set(id, raised.get(link.of) ?? 0);
		}
		group.stood.push(stood);
		group.taken.push(bodyOf(stood, group));
		of.set(id, group);
	}
	return { groups: groups.map(onLevel), amiss, tight };

	function isSpot(name: string) {
		return spots.some(({ id }) => id === name);
	}
	function isTable(name: string) {
		const it = known(name)?.group.laid.find(
			({ id, thing }) => id === name || thing.id === name,
		);
		return !!it?.stuff.flat && it.high === undefined;
	}
}

const apart = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const seatOf = ({ at, yaw, stuff }: Laid, room = 0): P =>
	off(at, yaw, 0, (stuff.sits ?? 0) + room);
/** What whoever sits on it takes. */
function sitting({ at, yaw, stuff, id, box }: Laid): Taken {
	const [from, to] = [-SITS.behind, stuff.sits! + SITS.before];
	return {
		of: id,
		is: "body",
		at: off(at, yaw, 0, (from + to) / 2),
		yaw,
		half: [SITS.half, (to - from) / 2],
		low: box.low,
		high: box.low + SITS.high,
	};
}
/** What whoever stands there takes, on a floor as high as what their lot stands on. */
function bodyOf(
	{ id, at, spot }: Pick<Stood, "id" | "at" | "spot">,
	{ laid }: Group,
): Taken {
	const low = highOf(laid);
	const half = BODY.half + (spot.room ?? 0);
	return {
		of: id,
		is: "body",
		at,
		yaw: 0,
		half: [half, half],
		low,
		high: low + BODY.high,
	};
}
const highOf = (laid: readonly Laid[]) =>
	Math.max(
		0,
		...laid.filter(({ high }) => high === undefined).map(({ box }) => box.low),
	);

/** How much a thing takes that stands there more than once, and where each of it is. */
function wholeOf(
	{ row }: { row?: SetThing["row"] },
	{
		size,
		sits,
		ahead,
	}: Pick<Stuff, "size" | "ahead"> & { sits?: number | undefined },
	[between, beside]: P = [0, 0],
) {
	const { across, deep = 1 } = row ?? { across: 1 };
	const pitch =
		Math.max(
			size[0] + ROW.aside,
			sits !== undefined && size[0] < 1 ? ROW.seats : 0,
		) + beside;
	const lane = size[2] + ROW.behind + between;
	return {
		half: [
			((across - 1) * pitch + size[0]) / 2,
			((deep - 1) * lane + size[2]) / 2,
		] as P,
		places: (
			middle: P,
			yaw: number,
			names: readonly string[],
			laid: (name: string, at: P, yaw: number) => Laid,
		) =>
			names.map((name, i) => {
				const [k, row] = [i % across, Math.floor(i / across)];
				const [aside, before] = [
					((across - 1) / 2 - k) * pitch,
					((deep - 1) / 2 - row) * lane - ahead,
				];
				return laid(name, off(middle, yaw, aside, before), yaw);
			}),
	};
}
/** All of a row as one box, which looks as each of it does. */
function rowBox(all: readonly Laid[], half: P, yaw: number, low: number): Box {
	const sum = all.reduce(
		([x, z], { box: { at } }): P => [x + at[0], z + at[1]],
		[0, 0] as P,
	);
	const at: P = [sum[0] / all.length, sum[1] / all.length];
	return { at, yaw, half, low, high: low + all[0]!.stuff.size[1] };
}

/** The table whose edge is right before somebody. */
function tableBefore(at: P, yaw: number, { laid }: Group) {
	return laid.find(({ stuff, box, high }) => {
		if (!stuff.flat || high !== undefined) return false;
		const before = off(at, yaw, 0, edgeOf(stuff) + 0.12);
		const [u, v] = axes(box.yaw);
		const [dx, dz] = [before[0] - box.at[0], before[1] - box.at[1]];
		return (
			Math.abs(dx * u[0] + dz * u[1]) < box.half[0] &&
			Math.abs(dx * v[0] + dz * v[1]) < box.half[1]
		);
	})?.id;
}

/** Puts something on the top of something else, clear of what stands there already: the nearest to the middle, or to its place in a row, and not where whoever is at a table has their things. Says whether there is room for it. */
function laidOn(
	id: string,
	thing: SetThing,
	stuff: Stuff,
	on: string,
	group: Group,
	/** The how manieth of its row it is. */
	i = 0,
): boolean {
	const under = group.laid.find(
		({ id, thing }) => id === on || thing.id === on,
	);
	if (!under) return false;
	const { box, yaw: turned } = under;
	const [wide, high, deep] = stuff.size;
	const [a, b] = [box.half[0] - wide / 2, box.half[1] - deep / 2];
	if (a < -0.06 || b < -0.06) return false;
	const { faces } = thing;
	const to =
		typeof faces === "object"
			? group.laid.find(
					({ id, thing }) => id === faces.to || thing.id === faces.to,
				)
			: undefined;
	const yaw = to
		? towards(box.at, to.at, Math.PI / 2)
		: typeof faces === "string"
			? LOOKS[faces]
			: turned;
	const up = (under.high ?? 0) + under.stuff.top;
	const { across, deep: rows = 1 } = ("each" in thing.at && thing.at.each
		? undefined
		: thing.row) ?? { across: 1 };
	/** From the middle of so many to one of them, as a part of the way to the edge: close to each other where there is more room than they need. */
	const slot = (many: number, k: number, size: number, most: number) =>
		many < 2 || most <= 0
			? 0
			: (((many - 1) / 2 - k) *
					Math.min(size + BETWEEN, (2 * most) / (many - 1))) /
				most;
	const [toX, toZ] = [
		slot(across, i % across, wide, a),
		slot(rows, Math.floor(i / across), deep, b),
	];
	const steps = [0, 0.25, -0.25, 0.5, -0.5, 0.75, -0.75, 1, -1];
	const all = [toX, ...steps]
		.flatMap((x) => [toZ, ...steps].map((z) => [x, z] as const))
		.toSorted(
			(p, q) =>
				Math.hypot(p[0] - toX, p[1] - toZ) - Math.hypot(q[0] - toX, q[1] - toZ),
		);
	for (const [x, z] of all) {
		const at = off(box.at, turned, x * Math.max(0, a), z * Math.max(0, b));
		const own: Taken = {
			of: id,
			is: "thing",
			on: under.id,
			at,
			yaw,
			half: [wide / 2, deep / 2],
			low: box.low + under.stuff.top,
			high: box.low + under.stuff.top + high,
		};
		if (!free([own], group.taken)) continue;
		group.laid.push({
			id,
			thing,
			at: off(at, yaw, 0, -stuff.ahead),
			yaw,
			box: own,
			stuff,
			high: up,
			on: under.id,
		});
		group.taken.push(own);
		return true;
	}
	return false;
}

/** With the platform under it, if it stands on one. */
function onLevel(group: Group): Group {
	const high = highOf(group.laid);
	if (high < 0.02) return group;
	const bodies = group.taken.some(({ is }) => is === "body");
	const { at, half } = around(group.taken.filter(({ on }) => !on));
	const more = bodies ? EDGE : 0.03;
	return {
		...group,
		level: {
			from: [at[0] - half[0] - more, at[1] - half[1] - more],
			to: [at[0] + half[0] + more, at[1] + half[1] + more],
			high,
			step: bodies && high > 0.21 ? 0.3 : 0,
		},
	};
}

/** The same lot somewhere else. */
/** What hangs on one wall, as it would on each of the others that are seen. */
export function onOthers(group: Group): Group[] {
	const own =
		"in" in group.link && !group.link.in.includes("back")
			? group.link.in.includes("left")
				? "left"
				: "right"
			: "back";
	const looks = { back: 0, left: Math.PI / 2, right: -Math.PI / 2 };
	return (["back", "left", "right"] as const)
		.filter((wall) => wall !== own)
		.map((wall) => {
			const by = looks[wall] - looks[own];
			const [s, c] = [Math.sin(by), Math.cos(by)];
			const turned = <T extends { at: P; yaw: number }>(it: T): T => ({
				...it,
				at: [it.at[0] * c + it.at[1] * s, it.at[1] * c - it.at[0] * s],
				yaw: it.yaw + by,
			});
			return {
				...group,
				link: { in: wall },
				laid: group.laid.map((it) => ({ ...turned(it), box: turned(it.box) })),
				taken: group.taken.map(turned),
				rows: new Map([...group.rows].map(([id, it]) => [id, turned(it)])),
			};
		});
}
/** The same so many metres higher on its wall. */
export function liftedBy(group: Group, by: number): Group {
	const up = <T extends Box>(it: T): T => ({
		...it,
		low: it.low + by,
		high: it.high + by,
	});
	return {
		...group,
		laid: group.laid.map((it) => ({
			...it,
			box: up(it.box),
			high: (it.high ?? 0) + by,
		})),
		taken: group.taken.map(up),
		rows: new Map([...group.rows].map(([id, it]) => [id, up(it)])),
	};
}
export function movedBy(group: Group, by: P): Group {
	const to = ([x, z]: P): P => [x + by[0], z + by[1]];
	const { level } = group;
	return {
		...group,
		laid: group.laid.map((it) => ({
			...it,
			at: to(it.at),
			box: shifted(it.box, by),
		})),
		stood: group.stood.map((it) => ({ ...it, at: to(it.at) })),
		taken: group.taken.map((it) => shifted(it, by)),
		rows: new Map([...group.rows].map(([id, it]) => [id, shifted(it, by)])),
		...(level && {
			level: { ...level, from: to(level.from), to: to(level.to) },
		}),
	};
}
