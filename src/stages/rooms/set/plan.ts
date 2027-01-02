/**
 * A room with what a work puts into it (../../../play/set.ts) as a stage: the marks are the places that the work names, what
 * stands there is built in, and ways, shots and all else follow from where it was found to have room.
 */
import { boundsOf, inside, type P, toWalls } from "../../../algorithms/rooms";
import { copiesIn, MOST } from "../../../algorithms/rooms/copies";
import { mended } from "../../../algorithms/values";
import type {
	Fixture,
	Mark,
	Place,
	Registered,
	Shot,
	StagePlan,
	Within,
} from "../../../play/registered";
import type { Amiss, SetSpot, SetThing, WorkSet } from "../../../play/set";
import { planRoom, roomAsked, roomValues } from "../../../rooms";
import { seenFrom, type View } from "../../view";
import type { Box, Site, Sites } from "../../site";
import { around, axes, off, toSide } from "./boxes";
import { type Group, type Laid, type Stood, TABLES } from "./groups";
import { openingOf, openings } from "./opening";
import { roomSite } from "./site";
import { inRoom, LANES, type Settled } from "./solve";
import { clear, hiddenBy, SEATED, FACES, TALL } from "./sight";

type Props = Registered["props"];
type Asked = Readonly<Record<string, unknown>>;

/** Metres that a room has at the least in which people act, and how much larger the next one is that is tried. */
const LEAST = { wide: 4.6, deep: 4 };
const rooms: Sites = {
	name: "room",
	means: "A room with what the work has put into it",
	most: { wide: roomValues.wide.most, deep: roomValues.deep.most },
	raises: true,
	at(asked, wide, deep) {
		const own = mended(roomValues, asked) as Record<string, string | number>;
		const values = { ...own, wide, deep };
		return { site: roomSite(planRoom(roomAsked(values))), values };
	},
};
const LARGER = 1.13;
/** Metres that things may be further from where they were to be, for the room to be one size smaller. */
const GROWS = 0.9;
/** The same where much bare floor is worse than that one thing is not quite where it was to be. */
const CLOSER = 2.2;
/** And that whoever goes through it may as well have room for. */
const EVEN = 0.1;
/** Metres from which on something has found no place at all. */
const LOST = 10;
/** Metres that whoever is at a mark falls over, for which there has to be room; and how much to either side. */
const FALLS = [0.3, 0.6, 0.9, 1.2, 1.5, 1.8];
const FALLEN = 0.27;
/** From whoever is at a table to what lies before them on it, and from others to what lies on the floor. */
const [ON_TABLE, ON_FLOOR] = [0.51, 0.6] as const;
/** Metres from whoever stands at a table to what they can take from it, or lay down there, without lying over it. */
const ARM = 0.7;
/** Metres that a chair is drawn up to a table, if it is no wider than so much; and less to one that is so small that its legs are before one's knees, or that has something under its top. */
const DRAWS = { by: 0.24, near: 0.12, wide: 0.75, small: 1.4 };
const hasFront = ({ cloth, stands, below = "none" }: Asked) =>
	cloth === "full" || stands === "box" || below !== "none";
const round = (v: number) => Math.round(v * 1000) / 1000;
const rounded = ([x, z]: P): P => [round(x), round(z)];
const gap = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const own = (yaw: number) => {
	const turned = Math.atan2(Math.sin(yaw), Math.cos(yaw));
	return round(turned);
};

/** A room to begin with that is about as large as all that comes into it needs. */
function sizeFor(asked: Asked, { things, spots }: WorkSet, props: Props) {
	let [area, wide, deep] = [6 + spots.length * 0.7, 0, 0];
	for (const { prop, values = {}, at, row } of things) {
		if ("on" in at || !Object.hasOwn(props, prop)) continue;
		if (props[prop]!.hung?.(values) !== undefined) continue;
		const [w = 0.5, , d = 0.5] = props[prop]!.room?.(values).size ?? [];
		const [n, m] = [row?.across ?? 1, row?.deep ?? 1];
		area += (w * n + 0.5) * (d + 0.75) * m;
		wide = Math.max(wide, Math.min(w * n, d * m) + 0.3);
		deep = Math.max(deep, Math.min(w * n, d * m) + 0.3);
	}
	const by = Math.sqrt(area);
	const size = (name: "wide" | "deep", needed: number) => {
		const said = Number(asked[name]);
		return Math.max(LEAST[name], Number.isFinite(said) ? said : needed);
	};
	return {
		wide: size("wide", Math.max(by * 1.18, wide)),
		deep: size("deep", Math.max(by * 0.94, deep)),
	};
}

/** The room in which there is a place for all of it: the least that will do; if none will, what of it there is room for. */
function settled(asked: Asked, set: WorkSet, props: Props, sites: Sites) {
	const { wide, deep } = sizeFor(asked, set, props);
	const { most } = sites;
	const sizes: [number, number][] = [];
	for (let by = 1; ; by *= LARGER) {
		const [w, d] = [
			Math.min(most.wide, wide * by),
			Math.min(most.deep, deep * by),
		];
		sizes.push([round(w), round(d)]);
		if (w === most.wide && d === most.deep) break;
	}
	const known = new Map<number, ReturnType<Sites["at"]>>();
	const room = (i: number) => {
		let made = known.get(i);
		if (!made) known.set(i, (made = sites.at(asked, ...sizes[i]!)));
		return made;
	};
	const close = set.laid === 2;
	const grows = close ? CLOSER : GROWS;
	// (Rather a room a little larger than one in which one hardly gets through; and rather that than half of it left out.)
	for (const lanes of [LANES.slice(0, 2), LANES.slice(2)]) {
		let best: { i: number; made: Settled; bad: number } | undefined;
		for (const i of sizes.keys()) {
			// (In one that is larger still all may be nearer to where it was to be.)
			if (best && (close ? i * grows >= best.bad : i > best.i + 2)) break;
			// (Where there is less room to go through, more of it may be where it was to be; and with more there is seldom less amiss: that is tried only where the other is about as good as any.)
			for (const lane of close ? lanes.toReversed() : lanes) {
				const made = inRoom(room(i).site, set, props, lane, false);
				if (!made) continue;
				const bad = made.off + i * grows;
				const even = close && lane === lanes[0] ? EVEN : 0;
				if (!best || bad < best.bad + even) best = { i, made, bad };
				if (!close || made.off > LOST || bad > best.bad + 1) break;
			}
		}
		if (best) return { made: best.made, ...room(best.i) };
	}
	const last = sizes.length - 1;
	const made = inRoom(room(last).site, set, props, LANES.at(-1)!, true)!;
	return { made, ...room(last) };
}

/** A name of no more than so many letters: the how manieth of its row it is stays. */
function short(id: string, long: number): string {
	if (id.length <= long) return id;
	const [end = ""] = /-\d+$/.exec(id) ?? [];
	return id.slice(0, long - end.length) + end;
}

type Levels = NonNullable<StagePlan["made"]>["levels"];
/** The platforms, each with its step, cut off at the walls. */
function levelsOf(groups: readonly Group[], { outline }: Site): Levels {
	const { left, right, back, front } = boundsOf(outline);
	return groups.flatMap(({ level }) => {
		if (!level) return [];
		const { from, to, high, step } = level;
		return (step ? [step, 0] : [0]).map((by) => ({
			from: rounded([
				Math.max(left, from[0] - by),
				Math.max(back, from[1] - by),
			]),
			to: rounded([Math.min(right, to[0] + by), Math.min(front, to[1] + by)]),
			high: by ? high / 2 : high,
		}));
	});
}

/** Metres up to the head of whoever sits. */
const SITTING = 1.35;
/** What there is to be read on what is lower than this is for those who stand there. */
const SIGN = 1.3;
/** Whoever is no further from a table than this is at it. */
const AT = 0.75;

/** For a place where nothing stands. */
const NOTHING: Box = { at: [0, 0], yaw: 0, half: [1, 1], low: 0, high: 1.8 };

/** Somebody or something, from before it and a little aside, where nothing is in between: `face`: what is to be seen of it, `to`: how high the picture has its middle, `far`: from how far off. */
function facing(
	{ at, yaw }: { at: P; yaw: number },
	{ face, to: middle, far: wanted }: Record<"face" | "to" | "far", number>,
	{ lens, frames }: Site,
	others: readonly Box[],
	high: number,
): Omit<Shot, "means"> {
	const to: [number, number, number] = [at[0], middle, at[1]];
	let best: { eye: [number, number, number]; bad: number } | undefined;
	for (const more of [1, 0.84, 1.2, 0.71, 1.47, 1.8])
		for (const turn of [20, -20, 35, -35, 5, 50, -50, 70, -70, 95, -95, 130]) {
			const far = wanted * more;
			const [x, z] = off(at, yaw + (turn * Math.PI) / 180, 0, far);
			for (const up of [0.05, 0.45]) {
				const y = Math.min(high, face + up);
				const eye: [number, number, number] = [x, y, z];
				const open = inside(lens, [x, z]) && toWalls(lens, [x, z]) > 0.35;
				const bad =
					Math.abs(turn) / 60 +
					Math.abs(far - wanted) +
					up +
					(open ? 0 : 4) +
					(clear(eye, [at[0], face, at[1]], others) ? 0 : 6) +
					(frames({ eye, to, fov: 36 }) ? 0 : 2);
				if (!best || bad < best.bad) best = { eye, bad };
			}
		}
	return {
		eye: best!.eye.map(round) as unknown as Shot["eye"],
		to: to.map(round) as unknown as Shot["eye"],
		fov: 36,
	};
}
/** All who act there in one picture, from as near as that goes. */
function all(
	marks: readonly P[],
	view: (far: number) => View,
	fits: (view: View) => boolean,
	last: View,
): Omit<Shot, "means"> {
	for (let far = 2.4; far < 12; far += 0.2) {
		const one = view(far);
		const seen = seenFrom(one);
		const shown = marks.every((at) =>
			[0.6, 1.75].every((up) => {
				const { x, y, far } = seen(at, up);
				return far > 0.8 && Math.min(x, 1 - x, y, 1 - y) > 0.04;
			}),
		);
		if (shown && fits(one)) return one;
	}
	return last;
}

/** What stands in the way of a lens, and of whoever looks past it. */
function standsIn(site: Site, groups: readonly Group[]): Within["stands"] {
	return [
		...site.stands,
		...groups.flatMap(({ taken }) =>
			taken
				.filter(({ is, high }) => is === "thing" && high > TALL)
				.map(({ at, yaw, half: [a, b], high }) => {
					const [u, v] = axes(yaw);
					const [way, long, wide] = a > b ? [u, a - b, b] : [v, b - a, a];
					return {
						from: rounded([at[0] - way[0] * long, at[1] - way[1] * long]),
						to: rounded([at[0] + way[0] * long, at[1] + way[1] * long]),
						wide: round(wide * 2),
						head: round(high),
					};
				}),
		),
	];
}

/** What a side of the room is called, by the degrees that it is from the front to the right of whoever watches. */
const SIDES: Readonly<Record<number, string>> = {
	45: "front-right",
	90: "right",
	135: "back-right",
	180: "back",
	225: "back-left",
	270: "left",
	315: "front-left",
};
const MEANS: Record<string, string> = {
	thing: "Stands there",
	seat: "One sits there",
};

/** The corners of a table that stands straight in the room, from its back left one to its front right one. */
function cornersIn(box: Box): readonly [P, P] | undefined {
	if (Math.abs(Math.sin(box.yaw * 2)) > 0.02) return undefined;
	const { at, half } = around([box]);
	return [
		rounded([at[0] - half[0], at[1] - half[1]]),
		rounded([at[0] + half[0], at[1] + half[1]]),
	];
}

function staged(
	site: Site,
	{ groups, ways, door, amiss, free }: Settled,
	values: Readonly<Record<string, string | number>>,
	set: WorkSet,
	props: Props,
	means: string,
	/** The spots that the work itself has in it. */
	said: ReadonlySet<string>,
): StagePlan {
	const laid = groups.flatMap((it) => it.laid);
	const stood = groups.flatMap((it) => it.stood);
	const taken = groups.flatMap((it) => it.taken);
	const levels = levelsOf(groups, site);
	const floorAt = (at: P) => highAt(levels, at);
	const boxOf = new Map<string, Box>(laid.map((it) => [it.id, it.box]));
	for (const { rows } of groups)
		for (const [name, box] of rows) if (!boxOf.has(name)) boxOf.set(name, box);
	const at = new Map(stood.map((it) => [it.id, it.at]));

	/** Which way they look who stand there: straight at what they face, wherever that has come to be. */
	const looks = ({ spot: { faces }, at: here, yaw, sits }: Stood) => {
		const to =
			!sits && typeof faces === "object"
				? (at.get(faces.to) ?? boxOf.get(faces.to)?.at)
				: undefined;
		return to && gap(to, here) > 0.05
			? Math.atan2(to[0] - here[0], to[1] - here[1])
			: yaw;
	};
	const clearOf = (at: P, by: number, but?: string) =>
		laid.every(
			({ id, box, high }) =>
				id === but || high === undefined || toSide(at, box) > by,
		);
	const hasRoom = (at: P, yaw: number, way: 1 | -1) =>
		FALLS.every((far) => free(off(at, yaw, 0, far * way)) > FALLEN);
	const markOf = (it: Stood): Mark => {
		const { at, table, sits, spot } = it;
		const yaw = looks(it);
		const under = laid.find(({ id }) => id === table);
		let lies: P;
		if (under) {
			const all = [0, 0.12, -0.12, 0.24, -0.24, 0.36, -0.36].flatMap((aside) =>
				[0, 0.1, -0.08].map((more) => off(at, it.yaw, aside, ON_TABLE + more)),
			);
			lies =
				all.find(
					(one) => toSide(one, under.box) < -0.08 && clearOf(one, 0.13),
				) ?? all[0]!;
		} else {
			const fars = [ON_FLOOR, 0.52, 0.44, 0.38];
			lies = off(
				at,
				yaw,
				0,
				fars.find((far) => free(off(at, yaw, 0, far)) > 0.12) ?? fars.at(-1)!,
			);
		}
		const open = !sits && !under && hasRoom(at, yaw, 1);
		const edges = under && cornersIn(under.box);
		return {
			means:
				spot.means ??
				(sits ? `Before ${sits}, to sit down on it` : "Where somebody acts"),
			at: rounded(at),
			spot: rounded(lies),
			...(under && { high: round(under.stuff.top) }),
			...(edges && { clears: edges }),
			...((sits || under || !hasRoom(at, yaw, -1)) && { tight: true as const }),
			...(open && { open: true as const }),
		};
	};
	const marks: Record<string, Mark> = Object.fromEntries(
		stood.map((it) => [it.id, markOf(it)]),
	);
	if (
		door &&
		!marks["inside-door"] &&
		ways.some(({ between }) => between.includes("inside-door"))
	)
		marks["inside-door"] = {
			means: "Just inside the door, where one comes in",
			at: rounded(door.at),
			spot: rounded(off(door.at, door.yaw, 0, ON_FLOOR)),
			tight: true,
		};

	/** From where one gets to something: the nearest first. */
	const from = (box: Box): readonly [string, ...string[]] => {
		const near = Object.entries(marks)
			.map(([name, { at }]) => ({ name, far: toSide(at, box) }))
			.toSorted((a, b) => a.far - b.far);
		const some = near.filter(({ far }) => far < 0.62).map(({ name }) => name);
		return (some.length ? some : [near[0]?.name ?? ""]) as [string];
	};
	const fixtureOf = (it: Laid): Fixture => {
		const { id, thing, box, yaw, stuff, high, on } = it;
		const sitter = stood.find(({ sits }) => sits === id);
		const plan = props[thing.prop]!;
		const light = stuff.size[0] < DRAWS.wide;
		const table = sitter && laid.find(({ id }) => id === sitter.table);
		return {
			means:
				thing.means ?? (stuff.sits === undefined ? MEANS.thing! : MEANS.seat!),
			prop: thing.prop,
			...(thing.values && { values: thing.values }),
			by: sitter ? [sitter.id] : from(on ? (boxOf.get(on) ?? box) : box),
			at: rounded(it.at),
			yaw: own(yaw + stuff.drawn),
			...(high !== undefined && { high: round(high) }),
			...(table &&
				light &&
				table.stuff.top > TABLES.knees && {
					draws:
						table.box.half[0] * 2 < DRAWS.small ||
						hasFront(table.thing.values ?? {})
							? DRAWS.near
							: DRAWS.by,
				}),
			...(plan.sits && !sitter && { idle: true as const }),
		};
	};
	/**
	 * Where things lie on a table: at its middle, and on a wide one at both ends too, each as near to those who are at that
	 * part of it as it can be. Nobody has to lie over a table to get at something.
	 */
	const placesOf = (it: Laid): [string, Place][] => {
		const { id, box, yaw, thing } = it;
		const table = cornersIn(box);
		const [a, b] = box.half;
		const near = Object.entries(marks).filter(
			([, { at }]) => toSide(at, box) < 0.62,
		);
		const wide = a > 0.48;
		const taken = Object.values(marks).map(({ spot }) => spot);
		const place = (means: string, least: number, most: number): Place => {
			let best: { at: P; bad: number } | undefined;
			for (let i = 0; i <= 8; i++)
				for (const z of [0, 0.15, -0.15, 0.3, -0.3, 0.45, -0.45, 0.6, -0.6]) {
					const x = least + ((most - least) * i) / 8;
					const one = off(box.at, yaw, x, z * b);
					const far = near.map(([, { at }]) => gap(at, one));
					// (That all who are at it get at it comes before all but that something is there: one lays down what the other takes.)
					const reached = near
						.filter((_, i) => far[i]! <= ARM)
						.reduce((sum, [id]) => sum + (id === "inside-door" ? 1 : 12), 0);
					const bad =
						(clearOf(one, 0.12) ? 0 : 20) +
						(taken.every((spot) => gap(spot, one) > 0.2) ? 0 : 10) -
						reached +
						Math.min(1, ...far) +
						Math.abs(x - (least + most) / 2) * 0.3;
					if (!best || bad < best.bad - 1e-6) best = { at: one, bad };
				}
			const { at: lies } = best!;
			taken.push(lies);
			const by = near
				.map(([name, { at }]) => ({ name, far: gap(at, lies) }))
				.filter(({ far }) => far <= ARM)
				.toSorted((a, b) => a.far - b.far)
				.map(({ name }) => name);
			return {
				means,
				by: by.length ? (by as [string]) : [from(box)[0]],
				at: rounded(lies),
				high: round(it.stuff.top),
				...(props[thing.prop]?.bears?.(thing.values ?? {})?.closed && {
					closed: true as const,
				}),
				...(table && { table, clears: table }),
			};
		};
		const name = `${short(id, 30)}-top`;
		const middle = wide ? Math.max(0, a - 0.46) : a * 0.6;
		return [
			[name, place(`On ${id}`, -middle, middle)],
			...(wide
				? ([
						[
							`${name}-left`,
							place(`On ${id}, at its left end`, a - 0.34, a - 0.14),
						],
						[
							`${name}-right`,
							place(`On ${id}, at its right end`, 0.34 - a, 0.14 - a),
						],
					] satisfies [string, Place][])
				: []),
		];
	};

	const tall = taken.filter(({ is, high }) => is === "thing" && high > TALL);
	const room = site.whole(around(taken.length ? taken : [NOTHING]));
	const signs = laid.flatMap(({ thing, box }) => {
		const { prop, values: asked = {} } = thing;
		const says = set.laid === 2 ? props[prop]?.says?.(asked) : undefined;
		const page = props[prop]?.page?.(asked) ?? says;
		return page && box.high > SIGN
			? [
					{
						at: box.at,
						up: box.low + (page.from + page.to) / 2,
						half: Math.max(...box.half),
					},
				]
			: [];
	});
	const setting = { taken, signs, site, floorAt, whole: room };
	const actors = stood.filter(({ id }) => said.has(id));
	const whole = set.laid === 2 ? openingOf(actors, setting) : room;
	/** What stands before somebody as those who watch see them. */
	const hiding = stood.flatMap((it): Amiss[] => {
		const by = hiddenBy(whole.eye, it, floorAt(it.at), tall);
		return by ? [{ id: by.of, is: "hides", of: it.id }] : [];
	});
	const wrong = [...amiss, ...hiding];
	const { roof, lens } = site;
	const within = { walls: lens, stands: standsIn(site, groups) };
	const things = taken.filter(({ is }) => is === "thing");
	const bodies = taken.filter(({ is }) => is === "body");
	const here = Object.values(marks).map(({ at }) => at);
	const middle = around(
		(here.length ? here : [[0, 0] as P]).map((at) => ({
			at,
			yaw: 0,
			half: [0, 0],
			low: 0,
			high: 0,
		})),
	).at;
	const names = Object.keys(marks);
	const shotOf = (it: Stood): Shot => {
		const face = floorAt(it.at) + (it.sits ? SEATED : FACES);
		return {
			means: `Whoever is at ${it.id}, from before them`,
			faced: true,
			...facing(
				{ at: it.at, yaw: looks(it) },
				{ face, to: face - 0.12, far: 1.9 },
				site,
				things.filter((box) => toSide(it.at, box) > 0.02 || box.low > face),
				roof,
			),
		};
	};
	const sightOf = ({ id, box, yaw, on, stuff }: Laid): Shot => {
		const [wide, tall] = [box.half[0] * 2, box.high - box.low];
		const middle = (box.low + box.high) / 2;
		// (With a table whoever is at it is seen, and that not from behind somebody.)
		const at = on
			? []
			: bodies.filter((it) => stuff.flat && toSide(it.at, box) < AT);
		if (at.length) {
			const all = around([box, ...at]);
			const long = Math.max(...all.half);
			// (Whoever stands there has their head higher up than whoever sits.)
			const up = Math.max(...at.map((it) => it.high - it.low)) - SITTING;
			return {
				means: `${id}, and whoever is at it`,
				faced: true,
				...facing(
					{ at: all.at, yaw },
					{
						face: SEATED + box.low,
						to: 1 + 0.4 * up + box.low,
						far: long + 2.1 + 0.8 * up,
					},
					site,
					[...things.filter((it) => it.high > box.high + 0.1), ...at],
					roof,
				),
			};
		}
		return {
			means: `${id}, from before it`,
			faced: true,
			...facing(
				{ at: box.at, yaw },
				{
					face: Math.max(middle, Math.min(box.high, on ? middle : 0.9)),
					to: middle,
					far: box.half[1] + Math.max(0.7, wide * 1.15, tall * 2),
				},
				site,
				// (What it lies on, and what is in it or right at it, is seen with it.)
				things.filter((other) => toSide(box.at, other) > 0),
				roof,
			),
		};
	};
	/** From all sides of the room to those who act there: whoever looks to the back or to a side is seen from before then. */
	const sideShots = [45, 90, 135, 180, 225, 270, 315].flatMap(
		(turn): [string, Shot][] => {
			const yaw = (turn * Math.PI) / 180;
			for (let far = 8; far > 1.8; far -= 0.2) {
				const [x, z] = off(middle, yaw, 0, far);
				const free =
					inside(lens, [x, z]) &&
					toWalls(lens, [x, z]) > 0.35 &&
					tall.every((box) => toSide([x, z], box) > 0.3);
				if (!free) continue;
				const eye = [x, Math.min(roof, 1.75), z] as const;
				return [
					[
						`from-${SIDES[turn]}`,
						{
							means: `All who act there, from the ${SIDES[turn]!.replace("-", " ")}`,
							eye: eye.map(round) as unknown as Shot["eye"],
							to: [round(middle[0]), 1.05, round(middle[1])],
							fov: 62,
							faced: true,
						},
					],
				];
			}
			return [];
		},
	);
	return {
		version: 1,
		means,
		marks,
		places: Object.fromEntries(
			laid
				.filter(({ stuff, high }) => stuff.flat && high === undefined)
				.flatMap(placesOf),
		),
		fixtures: Object.fromEntries(laid.map((it) => [it.id, fixtureOf(it)])),
		ways,
		narrow: true,
		reach: names.flatMap((a, i) =>
			names
				.slice(i + 1)
				.filter((b) => {
					const far = gap(marks[a]!.at, marks[b]!.at);
					const [x, z] = [floorAt(marks[a]!.at), floorAt(marks[b]!.at)];
					return far < 1.12 && Math.abs(x - z) < 0.25;
				})
				.map((b) => [a, b] as const),
		),
		streams: {},
		shots: {
			wide: { means: "All of the room", ...whole },
			medium: {
				means: "All who act there, from as near as that goes",
				...all(
					here,
					(far) => ({
						eye: [middle[0], 1.5, middle[1] + far],
						to: [middle[0], 1.12, middle[1]],
						fov: 40,
					}),
					site.frames,
					whole,
				),
			},
			above: {
				means: "All the marks from high up: who is where",
				...all(
					here,
					(far) => ({
						eye: [middle[0], far * 0.86, middle[1] + far * 0.51],
						to: [middle[0], 0, middle[1] - 0.2],
						fov: 42,
					}),
					() => true,
					{
						eye: [middle[0], 10, middle[1] + 6],
						to: [middle[0], 0, middle[1]],
						fov: 60,
					},
				),
			},
			...Object.fromEntries([
				...sideShots,
				...stood.map((it) => [`at-${short(it.id, 37)}`, shotOf(it)] as const),
				...laid.map((it) => [`at-${short(it.id, 37)}`, sightOf(it)] as const),
			]),
		},
		opening: "wide",
		...(site.walled && { within }),
		// (No picture is taken from between the beams.)
		roam: { ...within, ...(site.walled && { high: roof }) },
		made: {
			values,
			levels,
			...(wrong.length && { amiss: wrong }),
			...(set.laid && { laid: set.laid, opens: openings(setting) }),
		},
	};
}

/** How high the floor is at a place. */
export const highAt = (levels: Levels, [x, z]: P): number =>
	levels.reduce(
		(most, { from, to, high }) =>
			x >= from[0] && x <= to[0] && z >= from[1] && z <= to[1]
				? Math.max(most, high)
				: most,
		0,
	);

/**
 * An armchair for one is as wide between its arms as whoever sits in it, clothes and all: a chair that somebody can carry
 * is too narrow for that. The bench of the same make is taken for it, which stays where it is as all does that is built in.
 */
const ARMS = { wide: 0.62, deep: 0.5, lean: 0.2 };
function withArms(thing: SetThing): SetThing {
	const { prop, values = {} } = thing;
	const { arms = "none", wide = 0.4, deep = 0, lean = 0 } = values;
	if (arms === "none" || !["chair", "settle"].includes(prop)) return thing;
	const { back = "upright", stands = "rungs" } = values;
	return {
		...thing,
		prop: "settle",
		values: {
			...values,
			back,
			stands,
			wide: Math.max(ARMS.wide, Number(wide)),
			deep: Math.max(ARMS.deep, Number(deep)),
			lean: Math.max(ARMS.lean, Number(lean)),
		},
	};
}

/** A spot before each table that nobody is said to be at, so that somebody can go there and lay something on it: `by-` and what the table is called. */
function before({ things, spots }: WorkSet, props: Props): SetSpot[] {
	const at = (id: string) => (it: SetThing | SetSpot) =>
		"of" in it.at && it.at.of === id;
	return things
		.filter(({ id, prop, values = {}, row }) => {
			const top = props[prop]?.bears?.(values)?.high ?? 0;
			const name = `by-${short(id, 37)}`;
			return (
				top > TABLES.least &&
				!row &&
				!spots.some((it) => at(id)(it) || it.id === name) &&
				!things.some(
					(it) => it.id === name || (at(id)(it) && props[it.prop]?.sits),
				)
			);
		})
		.slice(0, 4)
		.map(({ id }) => ({
			id: `by-${short(id, 37)}`,
			means: `Before ${id}`,
			at: { of: id, side: "front" },
			faces: { to: id },
		}));
}

/** What of a set is looked at: as many as there may be, and what stands or is at one of those. The rest finds no room. */
function bounded(set: WorkSet): { set: WorkSet; over: Amiss[] } {
	const { things, spots } = set;
	const copies = copiesIn(things);
	const out = new Set<string>();
	const hangs = ({ at }: SetThing | SetSpot) =>
		"of" in at
			? out.has(at.of)
			: "on" in at
				? out.has(at.on)
				: "sits" in at && out.has(at.sits);
	const all = [...copies.values()].reduce((sum, it) => sum + it.length, 0);
	if (all <= MOST) return { set, over: [] };
	let left: number = MOST;
	const some = things.filter((it) => {
		const own = copies.get(it.id)!;
		if (own.length <= left && !hangs(it)) return (left -= own.length) >= 0;
		for (const name of [it.id, ...own]) out.add(name);
		return false;
	});
	const here = spots.filter((it) => !hangs(it));
	const over = [...things, ...spots].flatMap((it): Amiss[] =>
		some.includes(it as SetThing) || here.includes(it as SetSpot)
			? []
			: [{ id: it.id, is: "full", of: "" }],
	);
	return { set: { ...set, things: some, spots: here }, over };
}
/** Metres that a table may be from one side to the other for two who are at both to get at what lies between them; and up to how much it is made so. */
const ACROSS = { most: 0.72, up: 1 } as const;
/** A table that two are at, one before the other, is no deeper than that. */
function shared(thing: SetThing, all: WorkSet, props: Props): SetThing {
	const { id, prop, values = {}, row } = thing;
	const plan = Object.hasOwn(props, prop) ? props[prop]! : undefined;
	if (row || (plan?.bears?.(values)?.high ?? 0) <= TABLES.least) return thing;
	const at = new Set(
		[...all.things, ...all.spots].flatMap((it) =>
			"of" in it.at &&
			it.at.of === id &&
			(!("prop" in it) || props[it.prop]?.sits)
				? [it.at.side]
				: [],
		),
	);
	const less = (name: "wide" | "deep") => {
		const own = values[name];
		return typeof own === "number" && own > ACROSS.most && own <= ACROSS.up
			? { [name]: ACROSS.most }
			: {};
	};
	return {
		...thing,
		values: {
			...values,
			...(at.has("front") && at.has("back") && less("deep")),
			...(at.has("left") && at.has("right") && less("wide")),
		},
	};
}
/** What hangs on a wall looks into the room from there, on the one at the back if it is not said to be at a side; of a place without walls it stands on posts of its own, if it has any. */
function hung(it: SetThing, props: Props, walled: boolean): SetThing {
	const plan = Object.hasOwn(props, it.prop) ? props[it.prop]! : undefined;
	if (plan?.hung?.(it.values ?? {}) === undefined) return it;
	const { at, row: _, raised: __, faces: ___, ...own } = it;
	const posts = (["hangs", "stands"] as const).find((name) => {
		const value = plan.values?.[name];
		return value && "of" in value && value.of.includes("posts");
	});
	if (!walled)
		return posts ? { ...it, values: { ...it.values, [posts]: "posts" } } : it;
	if ("in" in at) {
		const side = at.in.includes("back") ? "" : at.in;
		return {
			...own,
			at: side || at.in.includes("back") ? at : { in: "back" },
			faces: side.includes("left")
				? "right"
				: side.includes("right")
					? "left"
					: "audience",
		};
	}
	const of = "on" in at ? at.on : at.of;
	return { ...own, at: { of, side: "back", gap: "far" }, faces: "audience" };
}
/** A set as it is laid out: with nothing asked of a thing that is not to be had, and somebody who can be there. */
function meant(set: WorkSet, props: Props, walled: boolean): WorkSet {
	const { things, spots } = set;
	const own = {
		...set,
		things: things.map((one) => {
			const it = hung(one, props, walled);
			const plan = Object.hasOwn(props, it.prop) ? props[it.prop]! : undefined;
			const { values } = it;
			return withArms(
				values && plan?.values
					? { ...it, values: mended(plan.values, values) }
					: it,
			);
		}),
		spots: spots.length
			? spots
			: [{ id: "in-front", at: { in: "front" as const } }],
	};
	return { ...own, things: own.things.map((it) => shared(it, own, props)) };
}

/** What has been asked for: a page and a check ask for the same one again and again. */
const known = new WeakMap<Props, Map<string, StagePlan>>();
const KEPT = 40;
/** The room that is asked for, with all of the set in it. */
export const setFor = (asked: Asked, set: WorkSet, props: Props) =>
	// (What a style brings of itself is for an office: a shop or a waiting room has what its set puts there, and nothing else.)
	setOn(
		rooms,
		set.laid === 2 ? { filing: "none", ...asked } : asked,
		set,
		props,
	);
/** The same in one of such places. */
export function setOn(
	sites: Sites,
	asked: Asked,
	set: WorkSet,
	props: Props,
): StagePlan {
	let kept = known.get(props);
	if (!kept) known.set(props, (kept = new Map()));
	const key = JSON.stringify([sites.name, asked, set]);
	const old = kept.get(key);
	if (old) return old;
	const { set: some, over } = bounded(set);
	const meantAs = meant(some, props, sites.raises);
	// (Out of doors there is no wall for what has none of its own to stand on.)
	const all = sites.raises
		? meantAs
		: {
				...meantAs,
				things: meantAs.things.filter(
					({ prop, values = {} }) =>
						!Object.hasOwn(props, prop) ||
						props[prop]!.hung?.(values) === undefined,
				),
			};
	const level = (it: SetThing): SetThing =>
		it.raised === undefined ? it : { ...it, raised: undefined };
	const own = sites.raises ? all : { ...all, things: all.things.map(level) };
	// (Nobody has asked for a spot at a table that is but there: it is done without where there is no room for it.)
	const more = { ...own, spots: [...own.spots, ...before(own, props)] };
	const found = settled(asked, more, props, sites);
	const cramped = found.made.amiss.length || !found.made.ways.length;
	const wanted = cramped && more.spots.length > own.spots.length ? own : more;
	const { site, made, values } =
		wanted === more ? found : settled(asked, own, props, sites);
	const whole = { ...made, amiss: [...made.amiss, ...over] };
	const said = new Set(own.spots.map(({ id }) => id));
	const plan = staged(site, whole, values, wanted, props, sites.means, said);
	if (kept.size >= KEPT) kept.delete(kept.keys().next().value!);
	kept.set(key, plan);
	return plan;
}
