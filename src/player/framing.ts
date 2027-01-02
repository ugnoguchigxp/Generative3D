/**
 * Where the lens is for a picture of a scene that is told as a film is (../play/film.ts): beside those whom it is of,
 * wherever there is room, and so far off that all is in it that is to be. Of two who have to do with each other it stays
 * on one side, whichever of them it is of, so that they go on looking at each other from one picture to the next. It is
 * settled by how all stood as it was cut to; from then on it stays, comes nearer, goes further off, goes round them, or
 * goes along with whoever walks. Nothing hangs on the picture before.
 */
import { MathUtils } from "three";
import {
	eyesAt,
	hasRoom,
	headOf,
	type Scene,
	type StagePlan,
	stopped,
	TAKES,
} from "../play";
import type { Aimed, Frame, Size } from "../play/film";
import { own, type Spot } from "../play/registered";
import { isIn } from "../play/within";
import { apart } from "../play/ways";
import type { Seen } from "./drawn";
import { type Heights, inWay, largeness, WIDE } from "./near";
import { wentRound } from "./roving";
import { flawsOf, type Head, headsOf, straysOf } from "./flaws";

type V = Seen["eye"];
type Stage = Pick<
	StagePlan,
	"shots" | "opening" | "around" | "within" | "roam" | "sides"
>;
type Asked = {
	frame: Frame;
	scene: Pick<Scene, "camera" | "bodies"> &
		Partial<Pick<Scene, "people" | "things" | "of">>;
	stage: Stage;
	heights: Heights;
	aspect: number;
};
const DEGREES = Math.PI / 180;
const turned = (it: number) =>
	it - 2 * Math.PI * Math.round(it / (2 * Math.PI));
const gap = (a: Spot, b: Spot) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const from = ([x, z]: Spot, angle: number, far: number): Spot => [
	x + far * Math.sin(angle),
	z + far * Math.cos(angle),
];
const minus = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Metres of somebody over their eyes and under them that a picture has, and through what lens it is seen: a face through a long one. */
const SIZES: Readonly<
	Record<Size, { over: number; under: number; fov: number }>
> = {
	close: { over: 0.17, under: 0.3, fov: 20 },
	chest: { over: 0.22, under: 0.62, fov: 24 },
	knees: { over: 0.26, under: 1.15, fov: 28 },
	whole: { over: 0.32, under: Infinity, fov: 32 },
	far: { over: 2.2, under: Infinity, fov: 38 },
};
/** Metres over somebody's eyes from which each size is seen from above. */
const ABOVE: Readonly<Record<Size, number>> = {
	close: 0.4,
	chest: 0.65,
	knees: 1.1,
	whole: 1.8,
	far: 3.6,
};
/** And under them, from which it is seen from below: a face from far down is a chin. */
const BELOW: Readonly<Record<Size, number>> = {
	close: 0.2,
	chest: 0.45,
	knees: 0.85,
	whole: 1.3,
	far: 1.4,
};
/** How far over a thing it is seen from, of what is round it in the picture: things are looked down on. */
const OVERS = { low: 0.1, eye: 1.7, high: 3.4, above: 3.4 };
/** Straight down on it: so far aside for each metre up, that the picture has an upper side; how much of its width and depth is in it to each side; and metres over it from which on nothing is seen, so that no head is before the hands, or the share of the way up to the eye if that is less. */
const DOWN = { aside: 0.1, more: 0.54, clear: 0.42, share: 0.6 };
/** Metres round a thing that a picture of it has. */
const ROUND: Readonly<Record<Size, number>> = {
	close: 0.24,
	chest: 0.42,
	knees: 0.75,
	whole: 1.1,
	far: 2.6,
};
/** Metres from the middle of somebody to their shoulder, and of the picture that are left free before a face, of what it has to that side. */
const [WIDTH, FREE] = [0.26, 0.24];
/** The same of a picture that has them down to their feet, to the hem of a wide skirt; and of whoever starts back in it, arms and all. */
const [SKIRT, STARTS] = [0.4, 0.56];
/** From which way each side of somebody is seen, from where they look, and how far it may be off. */
const SIDES = {
	front: { at: 32, most: 40 },
	side: { at: 84, most: 38 },
	back: { at: 148, most: 34 },
};
/** Whoever has a thing before one eye: from further round it is beside that eye. */
const PEEPS = { at: 10, most: 20 };
/** What is to be seen from straight before it is, or as near to that as there is room. */
const STRAIGHT = { at: 0, most: 24 };
/** From further round than that one sees no more of what is on the front of a thing: of the way from its front to its side. */
const EDGE_ON = 0.25;
/** Right before what goes under a bridge, or behind it: only there is there room for the lens too; and so far it is from the arch. */
const LANE = {
	front: { at: 0, most: 0 },
	back: { at: 180, most: 0 },
	free: 0.2,
};
/** Never from further round than this: from there on what is on a board is a line, or its back is seen. */
const READ = 76;
/** Degrees aside that are as bad as a place where no more than half of it is free: rather nearer than askew, if it is to be read. */
const ASIDE = { read: 10, else: 60 };
const STEP = 4;
/** So bad is a place where no lens can be, and one from where a horse is before a face. */
const [NOWHERE, HIDES] = [50, 2.4];
/** Whoever speaks is looked for from all round, if they are not seen as well as that. */
const SEEN = 0.9;
/** Degrees from before whoever speaks from which on less is seen of their face, till there is nothing of it; and how bad that is. */
const AWAY = { from: [55, 100], costs: 5 } as const;
/** Metres beside what stands there from which on somebody's face is seen past it. */
const PASSES = 0.12;
/** The same from the middle of somebody who is not in the picture. */
const HEAD = 0.25;
/** Who is not whole in the picture all along their way is worse than that they are not seen for a part of it. */
const CUT = 30;
/** A lens that goes along stops at a wall: so much of how far off it was is left at the least, and so bad is it to lose all of it. */
const STOPS = { least: 0.62, costs: 6 };
/** Degrees that somebody is seen from further round than was asked for, if a horse is before their face from there. */
const ROUNDER = 30;
/** It comes nearer than it should, and has a wider lens for that, rather than be where there is no room. */
const NEARER = [1, 0.86, 0.72, 0.6, 0.48, 0.38, 0.28];
/** Where nothing nearer does, whoever speaks in a room that is full is seen past what stands before them: from so much further off, by a longer lens. */
const FURTHER = [1.35, 1.8, 2.4];
/** As near it comes out of doors to what is larger than the square that it stands on: beyond that are houses and trees. */
const NEARER_STILL = [...NEARER, 0.2, 0.14, 0.1, 0.07, 0.05];
/** Degrees that no lens is wider than, and metres that it is at the least from anybody, and over the ground. */
const [WIDEST, NEAREST, OVER] = [62, 0.7, 0.16];
/** Metres from the middle of somebody within which a lens is in them, or has nothing but them before it. */
const BODY = 0.55;
/** Metres that a lens is at the least off a thing that there is no room in. */
const CLEAR = 0.3;
/** Metres of somebody that hide what is behind them. */
const BROAD = 0.42;
/** Seconds in which it comes nearer, or goes off, and goes round; how much of the way is left then, and how far round it is. */
const MOVES = { long: 7, in: 0.7, out: 1.9, round: 11, sweep: 40 };
/** Degrees that it goes round where nothing is built behind those who watch, and it cannot go all the way. */
const FRONT = 140;
/** From the feet to the face: seconds that it rests at the feet, how high over them it looks at first, of half of what the picture has from its top to its bottom, and metres that the lens is over that. */
const RISES = { rests: 0.8, low: 0.8, over: 0.2 };

/** How far the eyes of somebody who sits are over the seat, of the metres that these are over the ground as they stand: so it is of ten of differing builds. (The pictures of a play go by less.) */
const SAT = 0.55;
/** Metres before whoever goes along in something, and behind them, that are taken up by that and by what draws it, and how high that is. */
const DRAWN = { before: 3.1, behind: 0.5, high: 1.5, wide: 0.5 };

type Point = { at: V; wide: number };
type Body = { points: Point[]; face: V; times: number };

/** All of somebody or of something that is to be in a picture. */
function bodyOf(
	{
		id,
		way,
		sits,
		gets,
		down,
		starts,
		thing,
		alive,
		rides,
		lift = [0, 0],
	}: Aimed,
	size: Size,
	{ eyes, groundAt, waterAt }: Heights,
	now?: Spot,
): Body {
	const on = now ? [now] : way;
	const last = on.at(-1)!;
	const floats = thing?.afloat && waterAt;
	const ground = floats ? floats(...last) : groundAt(...last);
	if (thing) {
		// (From near it is what there is to be read on it that is seen, not its feet.)
		const page = size === "whole" || size === "far" ? undefined : thing.page;
		const [x, z] = page?.at ?? last;
		const high =
			ground +
			(thing.by === undefined
				? Math.max((page ?? thing).high, 0.1)
				: (thing.seat ?? 0) + thing.high * eyes(thing.by) + lift[1]);
		const takes = thing.bulk ?? thing.many;
		if (takes && (size === "whole" || size === "far")) {
			const { yaw, wide, deep } = takes;
			const cos = Math.cos(yaw);
			const sin = Math.sin(yaw);
			const half = 0.56;
			const points = [-wide * half, wide * half].flatMap((x) =>
				[-deep * half, deep * half].flatMap((z) =>
					[-1, 1].map((up): Point => ({
						at: [
							last[0] + x * cos + z * sin,
							high + up * (thing.tall ?? 0) * half,
							last[1] - x * sin + z * cos,
						],
						wide: 0,
					})),
				),
			);
			return { points, face: [last[0], high, last[1]], times: 1 };
		}
		// (Of a tall one all is seen, but from near; and of what is as large as a car more than a hand's breadth of its side.)
		const near = thing.bulk ? 0.28 : 0;
		const part = size === "close" ? near : size === "chest" ? 0.35 : 0.58;
		const round = Math.max(ROUND[size], part * ((page ?? thing).tall ?? 0));
		return {
			points: [-1, 1].map((it) => ({
				at: [x, high + it * round, z] as V,
				wide: Math.max(
					round,
					part * ((page ?? thing.read)?.wide ?? thing.long ?? 0),
				),
			})),
			face: [x, high, z],
			times: 1,
		};
	}
	if (alive) return living(alive, size, ground);
	const times = largeness(eyes(id));
	const { over, under } = SIZES[size];
	if (down) {
		const tall = eyes(id);
		const [x, z] = from(last, down.yaw, down.far * tall);
		const head: V = [x, groundAt(x, z) + down.high * tall, z];
		const all =
			size === "close" || size === "chest"
				? [head]
				: [head, [last[0], ground + 0.2, last[1]] as V];
		return {
			points: [
				...all.flatMap(([x, y, z]) =>
					[-0.3, 0.5].map((up) => ({
						at: [x, y + up * times, z] as V,
						wide: 0.45 * times,
					})),
				),
				...(down.stands ? [down.stands] : []).map(([x, z]) => ({
					at: [x, groundAt(x, z) + tall + over * times, z] as V,
					wide: WIDTH * times,
				})),
			],
			face: head,
			times,
		};
	}
	const eye = eyesAt(eyes(id), sits, SAT) + lift[1];
	// (Of whoever sits down or gets up, or comes off the floor, both are seen.)
	const was = gets ? eyesAt(eyes(id), gets.from, SAT) : eye - lift[1] + lift[0];
	const feet = size === "whole" || size === "far";
	const wide = (feet ? (starts ? STARTS : SKIRT) : WIDTH) * times;
	const points = on.flatMap(([x, z]) => {
		const foot = groundAt(x, z);
		// (Of whoever walks through a picture that stays, all is seen to where the size has it.)
		return [
			Math.max(eye, was) + over * times,
			Math.max(-0.06, Math.min(eye, was) - under * times),
		].map((y) => ({ at: [x, foot + y, z] as V, wide }));
	});
	if (rides && way.length > 1 && size !== "close" && size !== "chest") {
		const [first, end] = [way[0]!, way.at(-1)!];
		const long = gap(first, end) || 1;
		const [dx, dz] = [(end[0] - first[0]) / long, (end[1] - first[1]) / long];
		for (const off of [DRAWN.before, -DRAWN.behind])
			for (const up of [0, DRAWN.high])
				points.push({
					at: [last[0] + dx * off, ground + up, last[1] + dz * off],
					wide: DRAWN.wide,
				});
	}
	return { points, face: [last[0], ground + eye, last[1]], times };
}

/** Metres round the middle of the head of something alive that are its head, over its back that a picture has, and how much of its height is a person's. */
const LIVING = { head: 0.32, over: 0.14, as: 0.8 };
/** The same of what is alive and no person: its head, or as much of it from its ears down as of a person. */
function living(
	{ head: [x, up, z], high, ends }: NonNullable<Aimed["alive"]>,
	size: Size,
	ground: number,
): Body {
	const face: V = [x, ground + up, z];
	const head = [-1, 1].map((it) => ({
		at: [x, face[1] + it * LIVING.head * high * 0.5, z] as V,
		wide: LIVING.head * high * 0.7,
	}));
	const under = size === "close" || size === "chest" ? undefined : size;
	return {
		points: [
			...head,
			...(under ? ends : []).flatMap(([x, z]) =>
				[under === "knees" ? 0.55 * high : -0.06, high + LIVING.over].map(
					(y) => ({ at: [x, ground + y, z] as V, wide: 0.2 * high }),
				),
			),
		],
		face,
		times: LIVING.as * high,
	};
}

/** Metres from the middle of a thing to where one comes out of it on that side, as a box that lies as it is turned. */
function outOf({ yaw, wide, deep }: Bulk, angle: number) {
	const [x, z] = [Math.sin(angle - yaw), Math.cos(angle - yaw)].map(Math.abs);
	return Math.min(wide / 2 / (x! || 1e-9), deep / 2 / (z! || 1e-9));
}
type Bulk = NonNullable<NonNullable<Aimed["thing"]>["bulk"]>;
type Lens = { angle: number; far: number };
type Shape = {
	/** What is looked at. */
	to: V;
	/** Metres over that of the lens. */
	up: number;
	/** What is to be in it, as it lies about that. */
	points: readonly Point[];
	aspect: number;
};
/** How far off the lens is to be on that side for all to be in it; or how wide it has to be there. */
function fits({ to, up, points, aspect }: Shape, angle: number) {
	const axes = (far: number) => {
		const long = Math.hypot(far, up);
		const back: V = [
			(Math.sin(angle) * far) / long,
			up / long,
			(Math.cos(angle) * far) / long,
		];
		const right: V = [Math.cos(angle), 0, -Math.sin(angle)];
		const high: V = [
			(-Math.sin(angle) * up) / long,
			far / long,
			(-Math.cos(angle) * up) / long,
		];
		return { back, right, high, long };
	};
	const edges = (far: number) => {
		const { back, right, high, long } = axes(far);
		return points.map(({ at, wide }) => {
			const it = minus(at, to);
			return {
				side: Math.max(
					Math.abs(dot(it, high)),
					(Math.abs(dot(it, right)) + wide) / aspect,
				),
				deep: dot(it, back),
				long,
			};
		});
	};
	return {
		far(fov: number) {
			const half = Math.tan((fov * DEGREES) / 2);
			let far = 3;
			for (let i = 0; i < 6; i++) {
				const need = Math.max(
					...edges(far).map(({ side, deep }) => side / half + deep),
				);
				far = Math.max(0.5, Math.sqrt(Math.max(0.25, need ** 2 - up ** 2)));
			}
			return far;
		},
		fov(far: number) {
			const half = Math.max(
				...edges(far).map(
					({ side, deep, long }) => side / Math.max(0.2, long - deep),
				),
			);
			return (2 * Math.atan(half)) / DEGREES;
		},
	};
}
const middleOf = (points: readonly Point[]): V => {
	const ends = [0, 1, 2].map((i) => {
		const all = points.map(({ at }) => at[i]!);
		return (Math.min(...all) + Math.max(...all)) / 2;
	});
	return ends as unknown as V;
};

type Free = {
	stage: Stage;
	bodies: NonNullable<Scene["bodies"]>;
	/** Those who are in the picture, and who are not. */
	seen: readonly Spot[];
	others: readonly Spot[];
	/** Whether nothing is to be before those who are in it: but the shoulder that is looked over. */
	faces: readonly Spot[];
	/** Which way they look who speak in it. */
	speaks?: NonNullable<Frame["speaks"]>;
	/** Of these the one that is no person's: its own body is none that hides it. */
	own?: Spot;
};
/** How bad a place for the lens is: nothing if there is no room at all. */
function worthOf(
	eye: Spot,
	{ stage, bodies, seen, others, faces, own: living }: Free,
) {
	const room = stage.roam ?? stage.within;
	if (room ? !hasRoom(room, eye) : !stage.around && !before(eye, stage, seen))
		return undefined;
	if ([...seen, ...others].some((it) => gap(it, eye) < NEAREST))
		return undefined;
	if (bodies.some((it) => inWay(it, eye, eye))) return undefined;
	let bad = 0;
	for (const face of faces) {
		for (const it of others) if (apart([eye, face], [it, it]) < BROAD) bad++;
		for (const it of seen)
			if (gap(it, face) > 0.3 && apart([eye, face], [it, it]) < BROAD) bad++;
		if (face !== living)
			for (const it of bodies) if (inWay(it, eye, face)) bad += HIDES;
		for (const it of room?.stands ?? [])
			if (apart([eye, face], [it.from, it.to]) < it.wide / 2) bad += 0.7;
	}
	return bad;
}
/** How bad it is to look at those who speak from there, or from that side for a lens that goes along: from their side it is not, and from behind them it is as if something were before them. */
const behind = ({ speaks = [], stage, others }: Free, lens: Spot | number) => {
	const { stands = [] } = stage.roam ?? stage.within ?? {};
	return speaks.reduce((sum, { at, yaw, much }) => {
		const goes = typeof lens === "number";
		const to = goes ? lens : Math.atan2(lens[0] - at[0], lens[1] - at[1]);
		const off = Math.abs(turned(to - yaw)) / DEGREES;
		const hidden =
			!goes &&
			(stands.some(
				(it) => apart([lens, at], [it.from, it.to]) < it.wide / 2 + PASSES,
			) ||
				others.some((it) => apart([lens, at], [it, it]) < HEAD));
		const bad = hidden ? 1 : MathUtils.smoothstep(off, ...AWAY.from);
		return sum + much * AWAY.costs * bad;
	}, 0);
};
/**
 * Where nothing is known of what is built there, no lens is further back than that from which all of the stage is seen, nor
 * in the houses of a street: no further out than those who are seen, if they are on a porch.
 */
function before(
	eye: Spot,
	{ shots, opening, sides = Infinity }: Stage,
	seen: readonly Spot[],
) {
	if (Math.abs(eye[0]) > Math.max(sides, ...seen.map(([x]) => Math.abs(x))))
		return false;
	const { eye: at, to } = own(shots, opening)!;
	const line = Math.atan2(to[0] - at[0], to[2] - at[2]);
	const by = (it: Spot) =>
		(it[0] - at[0]) * Math.sin(line) + (it[1] - at[2]) * Math.cos(line);
	return by(eye) > 0;
}

/** Seconds in which it comes to stand still again; how often in a second it goes to and fro; and of half the picture how far. */
type Place = Lens & { shape: Shape; cost: number };
const TREMBLES = { long: 0.7, aside: 6.7, up: 8.9, far: 0.045 };
/** Where the lens was found to be for each picture: it is looked for as it is cut to, and not again while nothing else is to be in it. */
const found = new WeakMap<Frame, { key: string; lens: Place }>();
function kept(frame: Frame, key: string, find: () => Place): Place {
	const known = found.get(frame);
	if (known?.key === key) return known.lens;
	const lens = find();
	found.set(frame, { key, lens });
	return lens;
}
/** The stage as it is for these: one that has a side of its own out there leaves the lens free for whoever stays on that. */
function boundsFor(stage: Stage, all: readonly Aimed[]): Stage {
	const { roam } = stage;
	// (Many who are on open land, or run on over it, need more room than one walks in.)
	if (roam?.open && all.some(({ thing }) => thing?.many))
		return { ...stage, roam: undefined, around: true };
	if (!roam?.beyond) return stage;
	const inside = all.some(({ way }) => way.some((at) => isIn(roam.walls, at)));
	return inside ? stage : { ...stage, roam: undefined };
}
/** With what the work has brought that hides somebody. */
function standingIn(stage: Stage, { stands }: Frame): Stage {
	const { roam, within } = stage;
	if (!stands) return stage;
	const more = <T extends NonNullable<Stage["within"]>>(it: T): T => ({
		...it,
		stands: [...it.stands, ...stands],
	});
	return {
		...stage,
		...(roam && { roam: more(roam) }),
		...(within && { within: more(within) }),
	};
}
/** The picture at a moment since it was cut to. */
export function framing(given: Asked): Seen {
	const asked = given.frame.neat ? { ...given, frame: bestOf(given) } : given;
	const seen = still(asked);
	const { shakes } = asked.frame;
	const since = (asked.scene.camera?.since ?? 0) - (shakes ?? Infinity);
	if (since < 0) return seen;
	const { long, aside, up, far } = TREMBLES;
	const { eye, to, fov } = seen;
	const off = Math.hypot(...minus(to, eye)) * Math.tan((fov * DEGREES) / 2);
	const much = off * far * Math.exp(-since / long);
	const wave = (often: number) => much * Math.sin(2 * Math.PI * often * since);
	const line = Math.atan2(to[0] - eye[0], to[2] - eye[2]);
	const [x, y] = [wave(aside), wave(up)];
	return {
		...seen,
		to: [to[0] + x * Math.cos(line), to[1] + y, to[2] - x * Math.sin(line)],
	};
}
/** So bad it is, of the most that it can be, not to see the faces of those who speak, that whoever speaks most is rather seen alone. */
const ALONE = 0.3 * AWAY.costs;
/** The part of all that is said from which on the other of two is not left out for that: they would be heard, and not seen. */
const BOTH = 0.2;
/** The picture of nobody but whoever speaks most in one of two. */
const alone = new WeakMap<Frame, Frame>();
function ofSpeaker(frame: Frame, nowhere: boolean): Frame | undefined {
	const { speaks = [], of, ...rest } = frame;
	const much = (id: string) =>
		speaks.reduce((sum, it) => sum + (it.who === id ? it.much : 0), 0);
	const [one, other] = of.flatMap((it) => (it ? [it] : []));
	if (!one || !other || frame.moves === "with") return undefined;
	if (!nowhere && Math.min(much(one.id), much(other.id)) > BOTH)
		return undefined;
	const known = alone.get(frame);
	if (known) return known;
	const most = much(one.id) >= much(other.id) ? one : other;
	const own = speaks.filter(({ who }) => who === most.id);
	if (!own.length || most.way.length > 1) return undefined;
	const line = own.toSorted((a, b) => b.much - a.much)[0]!.yaw;
	const { past: _, ...plain } = rest;
	const it: Frame = {
		...plain,
		of: [most],
		from: "front",
		size: "chest",
		line,
		side: line + (turned(frame.side - frame.line) >= 0 ? 1 : -1),
		speaks: own,
	};
	alone.set(frame, it);
	return it;
}
const headIn = ({ face, times }: Body): Head => ({ at: face, times });
/** From one size to the next. */
const ORDER: readonly Size[] = ["close", "chest", "knees", "whole"];
/** So much worse it has to be as it was asked for, for another to be taken: of another size, from higher up, from another side, over the other shoulder, of both from beside them, of nobody but whoever speaks. And how bad it is that whoever bows does so out of the picture. */
const INSTEAD = {
	size: 0.2,
	high: 0.3,
	from: 0.25,
	alone: 0.6,
	both: 0.25,
	over: 0.4,
	misses: 0.5,
};
/** What is no fault that anybody sees. */
const FINE = 0.2;
type Other = { frame: Frame; costs: number };
/** Other pictures of the same: what somebody would try who finds a head cut off in this one. */
function othersOf(frame: Frame): Other[] {
	const { size, past, asked, height, of } = frame;
	const at = ORDER.indexOf(size);
	const sizes = [-1, 1, -2, 2].flatMap((by): Other[] => {
		const to = ORDER[at + by];
		if (at < 0 || !to || (of[0].thing && !of[0].thing.by)) return [];
		if (frame.bends && ORDER.indexOf(to) < 2) return [];
		// (A face alone says something of itself: it is for whoever writes to ask for.)
		if (to === "close") return [];
		const costs = INSTEAD.size * Math.abs(by);
		return [{ frame: { ...frame, size: to }, costs }];
	});
	const { past: _, ...plain } = frame;
	const single: Frame | undefined =
		past && of[1]
			? { ...plain, of: [of[1]], line: frame.line + Math.PI, from: "front" }
			: of[1] && ofSpeaker(frame, true);
	// (A face that is bent over something is not where that of whoever stands is.)
	if (single && single.of.some((it) => it && frame.bends?.includes(it.id)))
		single.size = "knees";
	const sides = (["front", "side", "back"] as const).filter(
		(it) => !past && !asked && of[1] && it !== "back" && it !== frame.from,
	);
	// (Over the other shoulder, as in any film where there is no room over this one.)
	const over: Frame = { ...frame, side: 2 * frame.line - frame.side };
	// (Who speaks to whom is to be seen: rather both from beside them than one alone.)
	const both: readonly Frame[] =
		past && of[1]
			? (["knees", "chest"] as const).map((size) => ({
					...plain,
					of: [of[1]!, of[0]],
					line: frame.line + Math.PI,
					from: "side",
					size,
				}))
			: [];
	return [
		...sizes,
		...both.map((it) => ({ frame: it, costs: INSTEAD.both })),
		{ frame: over, costs: INSTEAD.over },
		...(single ? [{ frame: single, costs: INSTEAD.alone }] : []),
		...(height === "eye" && !past
			? [{ frame: { ...frame, height: "high" as const }, costs: INSTEAD.high }]
			: []),
		...sides.map((from) => ({
			frame: { ...frame, from },
			costs: INSTEAD.from,
		})),
	];
}
/** The same of whoever goes along with the lens, where they are on their way. */
const by = ([x, y, z]: V, dx: number, dz: number): V => [x + dx, y, z + dz];
const shifted = ({ eye, to, fov }: Seen, dx: number, dz: number): Seen => ({
	eye: by(eye, dx, dz),
	to: by(to, dx, dz),
	fov,
});
const moved = (all: Parameters<typeof flawsOf>[1], dx: number, dz: number) => ({
	...all,
	own: all.own.map((it) => ({ ...it, at: by(it.at, dx, dz) })),
});
const tried = new WeakMap<Frame, { key: string; best: Frame }>();
/** The picture that is asked for, or if somebody is cut off or hidden in that another one of the same in which nobody is. */
function bestOf(asked: Asked): Frame {
	const { frame, scene, heights, aspect } = asked;
	const by = scene.of?.by ?? [];
	const goes = frame.moves === "with" && !frame.of[0].thing;
	if ((frame.moves && !goes) || frame.straight !== undefined || frame.peeps)
		return frame;
	const key = JSON.stringify([aspect, by, scene.camera?.stood?.people]);
	const known = tried.get(frame);
	if (known?.key === key) return known.best;
	const ids = new Set(frame.of.flatMap((it) => (it ? [it.id] : [])));
	const rest = headsOf(
		by.filter(({ who }) => !ids.has(who)),
		heights,
	);
	const { roam, within } = standingIn(asked.stage, frame);
	const { stands = [] } = roam ?? within ?? {};
	const worth = ({ frame: it, costs }: Other) => {
		const own = it.of.flatMap((one) =>
			one && !(one.thing && !one.thing.by) && !one.alive
				? [headIn(bodyOf(one, it.size, heights))]
				: [],
		);
		// (Whoever is left out of it is there all the same.)
		const out = frame.of.flatMap((one) =>
			one && !one.thing && !one.alive && !it.of.includes(one)
				? [headIn(bodyOf(one, it.size, heights))]
				: [],
		);
		const past = it.past && own.length === 2 ? own[0] : undefined;
		const all = {
			own: own.filter((one) => one !== past),
			past,
			others: [...rest, ...out],
			stands,
		};
		const seen = still({ ...asked, frame: it });
		const { way } = it.of[0];
		const end = way.at(-1)!;
		const places = goes ? [way[0]!, way[way.length >> 1]!, end] : [end];
		const bad = places.map(([x, z]) => {
			const [dx, dz] = [x - end[0], z - end[1]];
			return flawsOf(shifted(seen, dx, dz), moved(all, dx, dz), aspect);
		});
		const low = it.of.some((one) => one && frame.bends?.includes(one.id));
		const misses =
			low && !it.past && ORDER.indexOf(it.size) < 2 ? INSTEAD.misses : 0;
		return costs + misses + bad.reduce((sum, one) => sum + one, 0) / bad.length;
	};
	let [best, least] = [frame, worth({ frame, costs: 0 })];
	if (least > FINE)
		for (const it of othersOf(frame)) {
			if (it.costs >= least) continue;
			const all = worth(it);
			if (all < least) [best, least] = [it.frame, all];
		}
	tried.set(frame, { key, best });
	return best;
}
function still(asked: Asked): Seen {
	const { frame, scene, heights, aspect: whole } = asked;
	const aspect = Math.min(whole, WIDE * 1.2);
	const since = scene.camera?.since ?? 0;
	const { of, size, moves } = frame;
	const both = of.flatMap((it) => (it ? [it] : []));
	const goes = moves === "with";
	const stage = standingIn(boundsFor(asked.stage, both), frame);
	const outdoors = stage.roam && stage.roam.high === undefined;
	const nearer =
		outdoors && !goes && both.some(({ thing }) => thing)
			? NEARER_STILL
			: frame.speaks
				? [...NEARER, ...FURTHER]
				: NEARER;
	const all = both.map((it) =>
		bodyOf(it, size, heights, goes ? it.way.at(-1) : undefined),
	);
	const headOn = ({ head: [x, , z] }: NonNullable<Aimed["alive"]>): Spot => [
		x,
		z,
	];
	const ends = both.map(({ way, alive }) =>
		alive ? headOn(alive) : way.at(-1)!,
	);
	const seen = both.flatMap((it) =>
		it.thing || it.alive ? [] : [it.way.at(-1)!],
	);
	const own = ends[both.findIndex((it) => it.alive)];
	const others = (scene.camera?.stood?.people ?? [])
		.filter(({ who }) => !both.some(({ id }) => id === who))
		.map(({ at }) => at);
	const free: Free = {
		stage,
		bodies: scene.bodies ?? [],
		seen,
		others,
		faces: ends,
		...(frame.speaks && { speaks: frame.speaks }),
		...(own && { own }),
	};
	const down = straightDown(frame, both, all, stage, aspect, since);
	if (down) return down;
	const strays = frame.neat
		? straysOf(headsOf(scene.of?.by ?? [], heights), all.map(headIn), aspect)
		: () => 0;
	const over =
		frame.past && all[1] && shoulder(frame, all, ends, free, aspect, strays);
	if (over) return over;
	// (Where there is no room behind a shoulder, whoever is spoken to is seen alone.)
	const [bodies, line] = frame.past
		? [[all[1] ?? all[0]!], frame.line + Math.PI]
		: [all, frame.line];
	const side = turned(frame.side - line) >= 0 ? 1 : -1;
	const lane = goes ? both[0]!.thing?.lane : undefined;
	const way =
		lane !== undefined
			? LANE[frame.from === "back" ? "back" : "front"]
			: frame.straight !== undefined
				? STRAIGHT
				: frame.peeps
					? PEEPS
					: frame.laid && frame.from === "front"
						? STRAIGHT
						: SIDES[frame.past ? "front" : frame.from];
	const aside = frame.straight === undefined ? ASIDE.else : ASIDE.read;
	const points = bodies.flatMap((it) => it.points);
	const [first] = bodies as [Body];
	const times = Math.max(...bodies.map((it) => it.times));
	const middle = middleOf(points);
	const eyes =
		bodies.reduce((sum, { face }) => sum + face[1], 0) / bodies.length;
	const ground = heights.groundAt(middle[0], middle[2]);
	const roof = stage.roam?.high ?? Infinity;
	const high = Math.min(
		roof,
		both[0]!.thing
			? eyes +
					(frame.height === "eye" && frame.straight !== undefined
						? frame.straight
						: OVERS[frame.height] * ROUND[size])
			: frame.height === "low"
				? Math.max(ground + 0.3, eyes - BELOW[size] * times)
				: frame.height === "high" || frame.height === "above"
					? eyes + ABOVE[size] * times
					: eyes - 0.04,
	);
	/** The picture is a little to where somebody looks: there is more free before a face than behind it. */
	const lead = bodies.length === 1 && !both[0]!.thing && size !== "far";
	const shapeAt = (angle: number): Shape => {
		const half = points.reduce((most, { at, wide }) => {
			const aside = Math.abs(
				dot(minus(at, middle), [Math.cos(angle), 0, -Math.sin(angle)]),
			);
			return Math.max(most, aside + wide, Math.abs(at[1] - middle[1]) * aspect);
		}, 0);
		const by = lead ? FREE * half * Math.abs(Math.sin(angle - line)) : 0;
		const to: V = [
			middle[0] + by * Math.sin(line),
			middle[1],
			middle[2] + by * Math.cos(line),
		];
		return { to, up: high - middle[1], points, aspect };
	};
	/** Not in what is seen: as far off on that side as it is large, at the least. */
	const { bulk, tall = 0 } = (bodies.length === 1 && both[0]!.thing) || {};
	const outside = (far: number, angle: number) =>
		bulk && high < first.face[1] + tall / 2 + CLEAR
			? Math.max(far, outOf(bulk, angle) + CLEAR)
			: far;
	const wide = moves === "out" ? MOVES.out : 1;
	const circles = moves === "all-round";
	const drawnRound = !!(stage.around || stage.roam || stage.within);
	const sweep = circles ? (drawnRound ? 360 : FRONT) : MOVES.sweep;
	const turns =
		moves === "round"
			? [-0.5, 0, 0.5].map((it) => it * sweep)
			: circles
				? Array.from({ length: 12 }, (_, i) => (i / 11 - 0.5) * sweep)
				: [0];
	const places = goes ? both[0]!.way : [ends.at(-1)!];
	const comeBy = (frame.passes ?? []).map(({ who, way }) => ({
		way,
		wide: BODY * largeness(heights.eyes(who)),
	}));
	/** Whether somebody goes right through where the lens is, or it through them. */
	const met = (eye: Spot) =>
		comeBy.some(({ way, wide }) =>
			way.some((it, i) => apart([way[i - 1] ?? it, it], [eye, eye]) < wide),
		);
	/** Where a lens gets to that goes along: not through a wall. */
	const room =
		(goes && !both[0]!.thing) || circles
			? (stage.roam ?? stage.within)
			: undefined;
	const along = (eye: Spot) => (room ? stopped(room, eye) : eye);
	/** How bad that is, if it does. */
	const stoppedAt = (eye: Spot, base: Spot, by: Free) => {
		const on = along(eye);
		if (!room || on === eye) return undefined;
		// (Whoever comes on is not to be too near to it there.)
		const left = gap(on, base) / gap(eye, base);
		const worth = left < STOPS.least ? undefined : worthOf(on, by);
		return (worth ?? 2 * NOWHERE) + STOPS.costs * Math.max(0, 1 - left);
	};
	const find = () => {
		let best: (Lens & { cost: number; shape: Shape }) | undefined;
		// (With one's back to a wall there is nothing to be seen from behind: then from any side.)
		const rounder = free.bodies.length ? [way.most + ROUNDER] : [];
		const all = frame.straight === undefined ? 180 : READ;
		for (const most of [way.most, ...rounder, all]) {
			const will = free.speaks ? SEEN : HIDES;
			if (best && best.cost < (most < all ? will : NOWHERE)) break;
			for (const [k, part] of nearer.entries()) {
				// (Nothing that is nearer can be better than that.)
				if (best && best.cost <= 0.35 * k) break;
				for (const one of [side, -side])
					for (let off = -most; off <= most; off += STEP) {
						const angle = line + one * (way.at + off) * DEGREES;
						const shape = shapeAt(angle);
						const far = outside(
							fits(shape, angle).far(SIZES[size].fov) * part,
							angle,
						);
						// (Not all of it is in the picture, if there is no other place at all.)
						const nowhere = best !== undefined && best.cost >= NOWHERE;
						if (part < 1 && !nowhere && fits(shape, angle).fov(far) > WIDEST)
							continue;
						// (Who goes along is rather seen for a part of the way only than never whole.)
						let bad =
							goes && fits(shape, angle).fov(far) > WIDEST
								? CUT * places.length
								: 0;
						for (const place of places)
							for (const turn of turns) {
								const base = goes
									? ([
											shape.to[0] + place[0] - ends[0]![0],
											shape.to[2] + place[1] - ends[0]![1],
										] as const)
									: ([shape.to[0], shape.to[2]] as const);
								const eye = from(base, angle + turn * DEGREES, far * wide);
								const by = goes
									? { ...free, seen: [place], faces: [place] }
									: free;
								bad +=
									stoppedAt(eye, base, by) ?? worthOf(eye, by) ?? 2 * NOWHERE;
							}
						const many = places.length * turns.length;
						const base = [shape.to[0], shape.to[2]] as const;
						if (
							turns.some((it) =>
								met(from(base, angle + it * DEGREES, far * wide)),
							)
						)
							bad += 2 * NOWHERE * many;
						// (On the other side whoever looked to the left looks to the right: that is worse than any other way.)
						const cost =
							bad / many +
							behind(free, goes ? angle : from(base, angle, far)) +
							Math.abs(off) / aside +
							0.35 * k +
							(one === side ? 0 : 1.1) +
							(frame.shows !== undefined &&
							Math.cos(angle - frame.shows) < EDGE_ON
								? HIDES
								: 0);
						if (best && best.cost <= cost) continue;
						const [x, z] = from(base, angle, far);
						const eye: V = [x, Math.min(roof, shape.to[1] + shape.up), z];
						const fov = Math.min(WIDEST, fits(shape, angle).fov(far));
						const whole =
							cost + (goes ? 0 : strays({ eye, to: shape.to, fov }));
						if (!best || whole < best.cost)
							best = { angle, far, cost: whole, shape };
					}
			}
		}
		return best!;
	};
	const { angle, far, shape, cost } = kept(
		frame,
		JSON.stringify([aspect, all, free.bodies, others, high]),
		find,
	);
	const middling = from([shape.to[0], shape.to[2]], angle, far);
	const speaker =
		frame.speaks &&
		!goes &&
		// (Or there is no room for a lens that has both in it.)
		(cost >= NOWHERE || behind(free, middling) > ALONE)
			? ofSpeaker(frame, cost >= NOWHERE)
			: undefined;
	if (speaker) return still({ ...asked, frame: speaker });
	const much = MathUtils.smoothstep(since, 0, MOVES.long);
	const asFar = Math.min(WIDEST, fits(shape, angle).fov(far));
	const near =
		moves === "in"
			? 1 - (1 - MOVES.in) * much
			: moves === "out"
				? 1 + (wide - 1) * much
				: 1;
	const round =
		moves === "round"
			? side * sweep * (0.5 - MathUtils.smoothstep(since, 0, MOVES.round))
			: circles
				? side * sweep * ((drawnRound ? 0 : 0.5) - wentRound(since))
				: 0;
	const shift = goes ? gone(both, ends, scene, heights) : ([0, 0, 0] as const);
	// (As it comes nearer it comes to look at the face.)
	const to = shape.to.map((it, i) => {
		const face = i === 1 ? first.face[1] - 0.06 * times : it;
		return (
			MathUtils.lerp(it, face, moves === "in" ? 0.7 * much : 0) + shift[i]!
		);
	}) as unknown as V;
	const about: Spot = [to[0], to[2]];
	const asks = from(about, angle + round * DEGREES, far * near);
	const [x, z] = along(asks);
	// (Whoever comes on to where it has stopped is as large in the picture as before: they are not cut off.)
	const less = gap(asks, about) / Math.max(0.3, gap([x, z], about));
	const fov = Math.min(
		WIDEST,
		less > 1
			? (2 * Math.atan(Math.tan((asFar * DEGREES) / 2) * less)) / DEGREES
			: asFar,
	);
	const under = both[0]!.thing?.afloat ? heights.waterAt : undefined;
	if (lane !== undefined && under) {
		const high = under(x, z) + lane - LANE.free;
		return { eye: [x, Math.min(high, to[1] + shape.up * near), z], to, fov };
	}
	const floor =
		Math.max(heights.groundAt(x, z), under?.(x, z) ?? -Infinity) + OVER;
	const y = Math.max(Math.min(roof, to[1] + shape.up * near), floor);
	if (moves !== "rise") return { eye: [x, y, z], to, fov };
	// (First what they stand on is seen, then the lens goes up by them, looking at them all the way.)
	const { thing } = both[0]!;
	const foot = thing
		? first.face[1] - (thing.tall ?? 0) / 2
		: heights.groundAt(first.face[0], first.face[2]);
	const half = gap([x, z], [to[0], to[2]]) * Math.tan((fov * DEGREES) / 2);
	const low = Math.min(to[1], foot + RISES.low * half);
	const risen = MathUtils.smoothstep(since, RISES.rests, TAKES.rise);
	return {
		eye: [x, Math.max(floor, MathUtils.lerp(low + RISES.over, y, risen)), z],
		to: [to[0], MathUtils.lerp(low, to[1], risen), to[2]],
		fov,
	};
}
/** Straight down on one thing that lies there by itself: nobody who bends over it is before it. */
function straightDown(
	{ height, size, from: side, line, moves }: Frame,
	[one, other]: readonly Aimed[],
	[body]: readonly Body[],
	stage: Stage,
	aspect: number,
	since: number,
): Seen | undefined {
	const thing = one!.thing;
	if (height !== "above" || other || !thing || thing.by !== undefined)
		return undefined;
	const to = body!.face;
	const { wide = 0, deep = 0 } = thing.read ?? {};
	/** Of what is larger than such a picture all is seen from there, however it is turned. */
	const [across = 0, along = 0] =
		size === "whole" || size === "far" ? (thing.ground ?? []) : [];
	const large = Math.max(across, along) > 2 * ROUND[size];
	const half =
		size === "close"
			? ROUND.close / aspect
			: Math.max(
					ROUND[size] / aspect,
					(DOWN.more * wide) / aspect,
					DOWN.more * deep,
					large ? (DOWN.more * across) / aspect : 0,
					large ? DOWN.more * along : 0,
				);
	// (What is over it is cut away: where there is no room for all of it under the roof, it is seen from over that.)
	const under = (stage.roam?.high ?? Infinity) - to[1];
	const roof =
		large && half / Math.tan((WIDEST * DEGREES) / 2) > under ? Infinity : under;
	const much = MathUtils.smoothstep(since, 0, MOVES.long);
	const near = moves === "in" ? 1 - (1 - MOVES.in) * much : 1;
	/** Not in what there is no room in: over the top of it, at its nearest too. */
	const over = thing.bulk
		? ((thing.tall ?? 0) / 2 + CLEAR) / (moves === "in" ? MOVES.in : 1)
		: 0;
	const up = Math.min(
		roof,
		Math.max(over, half / Math.tan((SIZES[size].fov * DEGREES) / 2)),
	);
	const [x, z] = from(
		[to[0], to[2]],
		line + (side === "back" ? Math.PI : 0),
		DOWN.aside * up * near,
	);
	// (From close by, the eye itself is hardly higher than that: some of the way down to the thing is cut away all the same.)
	const past = Math.min(DOWN.clear, DOWN.share * up * near);
	const clear = up * near - Math.max(past, (thing.tall ?? 0) + 0.05);
	return {
		eye: [x, to[1] + up * near, z],
		to,
		fov: Math.min(WIDEST, (2 * Math.atan(half / up)) / DEGREES),
		...(clear > 0.1 && { near: clear }),
	};
}
/** Metres up or down within a step or two of somebody that are no stair. */
const DROP = 0.5;
/** How far those who walk are now from where they get to. */
function gone(
	both: readonly Aimed[],
	ends: readonly Spot[],
	{ people, things }: Asked["scene"],
	{ eyes, groundAt, waterAt }: Heights,
): V {
	const all = both.flatMap(({ id, thing }, i) => {
		const now = thing ? undefined : people?.get(id);
		const it = things?.get(id);
		const at = now ? headOf(now, eyes(id)).at : (it?.crowd ?? it?.at);
		if (!at) return [];
		const end = ends[i]!;
		if (thing?.afloat && waterAt)
			return [[at[0] - end[0], 0, at[1] - end[1]] as V];
		// (The ground is evened out: it does not go up a stair step by step. What is under the edge of a bridge is none of it.)
		const level = ([x, z]: Spot) => {
			const own = groundAt(x, z);
			const round = [-0.6, 0, 0.6].flatMap((it) => [
				groundAt(x + it, z),
				groundAt(x, z + it),
			]);
			return (
				round.reduce(
					(sum, it) => sum + (Math.abs(it - own) > DROP ? own : it),
					0,
				) / round.length
			);
		};
		return [[at[0] - end[0], level(at) - level(end), at[1] - end[1]] as V];
	});
	const mean = (i: 0 | 1 | 2) =>
		all.reduce((sum, it) => sum + it[i], 0) / (all.length || 1);
	return [mean(0), mean(1), mean(2)];
}

/** Metres that the lens is behind whoever is looked past, and to their side. */
const BACK = [1.15, 1.4, 0.95, 1.7, 0.75];
const BESIDE = [0.36, 0.46, 0.58, 0.72, 0.9];
/** Degrees from the bottom of such a picture to its top, at the least and at the most. */
const LENS = [17, 38] as const;
/** Metres from the chin of whoever is looked past to the top of their hair; and of the height of the picture that this is at the most, where no more than a part of it is to be theirs. */
const SLIGHT = { head: 0.28, most: 0.5, costs: 0.5 };
/** One of two over the shoulder of the other: that is at one edge of the picture, and the face is free. */
function shoulder(
	{ side, size, neat }: Frame,
	[near, one]: readonly Body[],
	[here, there]: readonly Spot[],
	all: Free,
	aspect: number,
	strays: (seen: Seen) => number,
): Seen | undefined {
	if (!near || !one || !here || !there || aspect < 1) return undefined;
	const line = Math.atan2(there[0] - here[0], there[1] - here[1]);
	const { over, under } = SIZES[size];
	const half = ((over + Math.min(under, 1.2)) / 2) * one.times;
	let best: { cost: number; seen: Seen } | undefined;
	for (const [k, back] of BACK.entries())
		for (const beside of BESIDE) {
			const lens = from(
				from(here, line, -back * near.times),
				side,
				beside * near.times,
			);
			const free = worthOf(lens, { ...all, seen: [], faces: [there] });
			const bad = free === undefined ? undefined : free + behind(all, lens);
			if (bad === undefined || gap(lens, here) < 0.55 * near.times) continue;
			const far = gap(lens, there);
			const face = Math.atan2(there[0] - lens[0], there[1] - lens[1]);
			const edge = turned(
				Math.atan2(here[0] - lens[0], here[1] - lens[1]) - face,
			);
			const up = near.face[1] + 0.05 - one.face[1];
			const long = Math.hypot(far, up);
			/** So much of the picture is to be seen where whoever is looked past is, and so much is. */
			const open = neat
				? (SLIGHT.head * near.times) / SLIGHT.most / gap(lens, here) / 2
				: 0;
			const wider = Math.max(0, open / (half / long) - 1);
			const lensOf = MathUtils.clamp(
				(2 * Math.atan(Math.max(half / long, open))) / DEGREES,
				...LENS,
			);
			const across = Math.atan(aspect * Math.tan((lensOf * DEGREES) / 2));
			// (The face is away from the shoulder by a third of the picture.)
			const aim = face + Math.sign(edge) * 0.26 * across;
			const out = Math.abs(edge) - 0.26 * across;
			const wide = Math.asin(Math.min(1, (0.2 * near.times) / gap(lens, here)));
			const covers =
				Math.abs(edge) -
				wide -
				Math.asin(Math.min(1, (0.14 * one.times) / far));
			if (covers < 0.02 || out - wide > 0.92 * across) continue;
			const cost =
				bad +
				Math.abs(out / across - 0.98) +
				0.08 * k +
				0.2 * Math.max(0, 0.06 - covers) +
				SLIGHT.costs * wider;
			if (best && best.cost <= cost) continue;
			const y = one.face[1] - (under > 1 ? 0.45 : 0.2) * half;
			const seen: Seen = {
				eye: [lens[0], near.face[1] + 0.05, lens[1]],
				to: [lens[0] + Math.sin(aim) * far, y, lens[1] + Math.cos(aim) * far],
				fov: lensOf,
			};
			const whole = cost + strays(seen);
			if (!best || whole < best.cost) best = { cost: whole, seen };
		}
	return best && best.cost < 1 ? best.seen : undefined;
}
