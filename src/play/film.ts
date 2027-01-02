/**
 * A scene that is told as a film is, and not as a play before a house (`seen: "as-film"`): whoever is in it is turned to
 * those whom they have to do with, and never to those who watch; and it is seen from beside them, wherever they are, and
 * not from where the stage has its shots. What is said here of a picture is who is in it, how much of them, from which
 * side and how high; where the lens comes to be for that follows from it (../player/framing.ts).
 */
import type { V } from "../algorithms/vector";
import type { Laid, Subject } from "./by-rule";
import { type Camera, seated } from "./camera";
import { struckAt } from "./casting";
import { crowdAt } from "./crowds";
import {
	type Mark,
	own,
	type Registered,
	type Spot,
	type StagePlan,
	type Within,
} from "./registered";
import type {
	angles,
	Event,
	heights,
	SceneScript,
	sizes,
	Work,
} from "./script";
import { isStart } from "./script";
import type { Spoken } from "./spoken";
import { goalOf, type Standing } from "./standing";
import type { PersonTrack, Timetable } from "./timetable";
import { facing, gap, nearest, onStage, stepAt } from "./ways";
import { afloatAt } from "./weightless";

type Shot = Extract<Event, { do: "shot" }>;
export type Size = (typeof sizes)[number];
/** Whom or what a picture is of. */
export type Aimed = {
	id: string;
	/** Where they are; if they go anywhere in it, all along that. */
	way: readonly Spot[];
	/** Metres that they sit over the ground. */
	sits?: number;
	/** Metres that they hang over the floor as it begins, and as it ends. */
	lift?: readonly [number, number];
	/** They start back from something in it, on their feet. */
	starts?: true;
	/** They sit down or get up from a seat in it: how high they sat before that, if they did. */
	gets?: { from?: number };
	/** They go along in something: that is to be seen with them, and what draws it. */
	rides?: true;
	/** They lie there, or sit on the ground: which way they were turned, and how far before where they stood their head is and how high, of the height of their eyes. */
	down?: {
		yaw: number;
		far: number;
		high: number;
		/** They are still up for a part of it, or come to be up again: where that is. */
		stands?: Spot;
	};
	/** It is a thing: how high it lies, or who has it, and how high up on them that is, of the height of their eyes: over the seat, if they have it on their lap. */
	thing?: {
		high: number;
		tall?: number;
		/** How much of the ground it takes, as it lies there: from one side to the other, and from its front to its back. */
		ground?: readonly [wide: number, deep: number];
		/** It is to be seen from straight before it: which way it is turned, from how far over its middle, and how wide and how deep it is. */
		read?: { yaw: number; over: number; wide: number; deep?: number };
		/** Its front is its own: which way that is. */
		fronts?: number;
		/** What there is to be read on it: how high the middle of that is, how tall it is and how wide, and where, if not over its middle. */
		page?: { high: number; tall: number; wide: number; at?: Spot };
		/** There is no room for a lens in it: how wide and how deep it is, and which way it is turned. */
		bulk?: { yaw: number; wide: number; deep: number };
		/** It goes along in the picture: how long it is, so that all of it is seen as it does. */
		long?: number;
		/** It is many who go about by themselves: how much of the ground they take, and which way that is turned. */
		many?: { yaw: number; wide: number; deep: number };
		/** It is on the water. */
		afloat?: true;
		/** It goes under a bridge, which is so high over the water: the lens goes there with it. */
		lane?: number;
		by?: string;
		hand?: "left" | "right";
		seat?: number;
	};
	/** It is alive and no person: where its head is, how high its back is, and where on the ground its chest and its rump are. */
	alive?: { head: V; high: number; ends: readonly [Spot, Spot] };
};
export type Frame = {
	of: readonly [Aimed, Aimed?];
	size: Size;
	from: (typeof angles)[number];
	height: (typeof heights)[number];
	/** Which way the first looks, or to the second: a yaw. */
	line: number;
	/** On which side of that the lens stays, for all pictures of the same two: a yaw a quarter of a turn from it. */
	side: number;
	moves?: "in" | "out" | "round" | "all-round" | "rise" | "with";
	/** The first is no more than a shoulder at the edge of the picture. */
	past?: true;
	/** Of whoever else is there nobody's head is cut off at its edge, or looks out from behind another, if that can be helped; and the one at the edge takes no more of it than a part. */
	neat?: true;
	/** Of these whoever is bent over something in it: their face is not where it is as they stand. */
	bends?: readonly string[];
	/** It is seen from straight before it, so many metres over its middle: a circle on a board is a circle in the picture. */
	straight?: number;
	/** Which way the front is of a thing in it that has one of its own: its back is not to be seen. */
	shows?: number;
	/** Two things that are seen from straight before their row, so that left is left there. */
	laid?: true;
	/** The first has a thing before one eye: seen from nearly straight before them, so that it hides that eye and not the nose. */
	peeps?: true;
	/** It is asked for from that side: nothing else is looked for. */
	asked?: true;
	/** Which way whoever speaks in it looks meanwhile: their face is seen then, and not their back (./spoken.ts). */
	speaks?: readonly Spoken[];
	/** What a work has brought that is as high as somebody, as that stood there: no lens is in it, nor behind it. */
	stands?: Within["stands"];
	/** So many seconds after it is cut to it begins to tremble. */
	shakes?: number;
	/** Who else comes by where the lens may be: where they are, one moment after the other, for a lens that itself stays where it is at the end. */
	passes?: readonly { who: string; way: readonly Spot[] }[];
};

const QUARTER = Math.PI / 2;
/** Metres off at which somebody still turns to who is nearest as a scene begins. */
const NEAR = 7;
/** Radians that somebody turns their head for without their feet, and that they do while somebody else speaks. */
const TURNS = { looks: 0.35, hears: 0.9 };
/** The same where whoever listens is to be seen to. */
const LISTENS = 0.5;
/** Where the head is of whoever has fallen (../player/fallen.ts), from where they are then: of the height of their eyes. */
const FALLEN = {
	down: { far: -0.27, high: 0.48 },
	flat: { far: -1, high: 0.13 },
	asleep: { far: -0.57, high: 0.13 },
	prone: { far: 1, high: 0.13 },
};
/** And of whoever stands bent over what they look into. */
const LOOKS_IN = { far: 0.27, high: 0.76 };
/** How high up on somebody a thing is that hangs from their hand, and one that they have on; and metres that it is to their right and before them. */
const HANGS = { high: 0.5, aside: 0.28, ahead: 0.16 };
/** The same of what one hand has upright before them, as a cup. */
const UPRIGHT = { high: 0.7, aside: 0.2, ahead: 0.3 };
/** What both hands have is before the middle of them; and what they show, in one hand or both, is raised to be seen. */
const BOTH = { high: 0.68, aside: 0, ahead: 0.32 };
const SHOWN = {
	both: { high: 0.8, aside: 0, ahead: 0.36 },
	one: { high: 0.95, aside: 0.14, ahead: 0.42 },
};
/** How much less high over a seat than over the ground a raised hand is, of the height of their eyes. */
const SEATED = 0.45;
const LAP = 0.07;
const WORN = { high: 0.86, aside: 0, ahead: 0.1 };
/** Metres that one has to go for it to be more than a turn on the spot. */
const GOES = 0.1;
/** Metres that two may come nearer to each other, or apart, and still be seen from what goes along with them. */
const ABREAST = 0.8;
const between = (a: number, b: number) => Math.abs(nearest(a, b) - b);

/** Which way somebody is turned as such a scene begins. */
export function facedAt(
	who: string,
	{ begins }: SceneScript,
	cast: readonly { id: string }[],
	now: Standing,
	stage: StagePlan,
): number {
	const { at, spot } = stage.marks[now.at.get(who)!]!;
	const own = facing(at, spot, 0);
	const to = begins === "as-left" ? undefined : begins.faces?.[who];
	if (to !== undefined) return facing(at, struckAt(to, stage, now), own);
	const [next] = cast
		.flatMap(({ id }) => {
			const mark = id === who ? undefined : now.at.get(id);
			return mark === undefined ? [] : [stage.marks[mark]!.at];
		})
		.filter((it) => gap(it, at) < NEAR)
		.toSorted((a, b) => gap(a, at) - gap(b, at));
	return next ? facing(at, next, own) : own;
}

/** Which way those are turned as a scene begins who stand about while somebody is about to speak: to them, but for what their head turns. */
export function listensAt(
	who: string,
	{ beats }: SceneScript,
	now: Standing,
	stage: StagePlan,
): number | undefined {
	const soon = beats.slice(0, 2).flatMap(({ events }) => events);
	const says = soon.find((it) => it.do === "say" && now.at.has(it.who));
	const first = says?.do === "say" ? says.who : undefined;
	const { at, spot, high } = stage.marks[now.at.get(who)!]!;
	const busy =
		high !== undefined ||
		now.sits.has(who) ||
		now.down.has(who) ||
		now.looks.has(who) ||
		beats[0]?.events.some(
			(it) => "who" in it && it.who === who && !FREE.has(it.do),
		);
	if (first === undefined || first === who || busy) return undefined;
	const there = stage.marks[now.at.get(first)!]!.at;
	if (gap(at, there) < GOES || gap(at, there) > NEAR) return undefined;
	const own = facing(at, spot, 0);
	const yaw = facing(at, there, own);
	const off = Math.atan2(Math.sin(yaw - own), Math.cos(yaw - own));
	const most = TURNS.looks;
	return Math.abs(off) > most ? yaw - Math.sign(off) * most : undefined;
}

/** What somebody may do in a beat and still turn first to what they look at. */
const FREE: ReadonlySet<Event["do"]> = new Set([
	"say",
	"feel",
	"look",
	"gesture",
]);
/** How wide and how tall the things of a work are that say so, and which of them are to be seen from straight before them. */
export function shapesIn(
	{ props }: Pick<Work, "props">,
	plans: Registered["props"],
) {
	return (what: string) => {
		const it = props.find(({ id }) => id === what);
		const plan = it && plans[it.prop];
		const { size, solid, ahead = 0 } = plan?.room?.(it?.values ?? {}) ?? {};
		const [wide, tall, deep] = size ?? [];
		return {
			wide,
			tall,
			deep,
			ahead: solid && ahead,
			straight: plan?.straight,
			inBoth: plan !== undefined && plan.hand !== "one",
			hangs: plan?.hangs,
			back: plan?.looksBack ? Math.PI : 0,
			fronts: plan?.fronts,
			page: plan?.page?.(it?.values ?? {}),
		};
	};
}
export type Filming = ReturnType<typeof filming>;

/** Has those who are in such a scene turn to what they look at, and come to stand as they please; and says how they are seen. */
export function filming(
	table: Timetable,
	stage: StagePlan,
	{
		turned,
		lastYaw,
		shapeOf,
		faced,
		neat,
	}: {
		turned(who: string, when: number, yaw: number, at: Spot): number;
		lastYaw(track: PersonTrack): number;
		shapeOf: ReturnType<typeof shapesIn>;
		/** Of more than two who are to be seen, whoever speaks is, and whom they have to do with. */
		faced: boolean;
		/** As each frame has it (`neat`). */
		neat: boolean;
	},
) {
	/** What is done in the beat that is laid down. */
	let events: readonly Event[] = [];
	const place = (at: string, now: Standing) =>
		now.at.has(at) || stage.marks[at] ? struckAt(at, stage, now) : undefined;
	const lookOf = (who: string) => {
		const look = events.find((it) => it.do === "look" && it.who === who);
		return look?.do === "look" ? look.at : undefined;
	};
	/** Only an uninterrupted line may give its reverse to the listener. Leave the
	 * authored picture in place for movement, action and short answers. */
	function reverse(beat: Laid) {
		const { events, from, to } = beat;
		const shot = events.find((it) => it.do === "shot");
		const original = table.shots.at(-1);
		if (
			!shot?.reaction ||
			!shot.on ||
			shot.shot ||
			shot.shakes ||
			shot.height ||
			shot.from ||
			(shot.size && shot.size !== "chest") ||
			(shot.how && shot.how !== "over-shoulder") ||
			(shot.with && shot.how !== "over-shoulder") ||
			original?.from !== from ||
			!original.camera?.frame ||
			original.camera.frame.moves ||
			events.some((it) => !["shot", "say", "feel", "look"].includes(it.do)) ||
			events.filter((it) => it.do === "say").length !== 1
		)
			return;
		for (const [id, track] of table.people) {
			const cue = track.listens?.at(-1);
			if (
				!cue ||
				cue.who !== shot.on ||
				(shot.with && id !== shot.with) ||
				cue.from < from ||
				cue.to > to
			)
				continue;
			// See the face settle before the eyes change. Never flash back to the speaker for a few frames.
			const cut = cue.from - 0.18;
			const back = Math.max(cue.to + 0.32, cut + 1.5);
			if (
				cut - from < 1.6 ||
				to - cut < 1.5 ||
				track.moves.some((it) => it.to > cut && it.from < back)
			)
				return;
			const picture = framed(
				{ on: id, size: "chest" },
				{ ...beat, from: cut },
				table,
				stage,
				shapeOf,
				neat,
			);
			if (!picture || picture.camera.frame?.moves) return;
			cue.reaction = shot.reaction;
			// A trace may reach the reply, without holding a pose across a long pause.
			cue.settled = Math.min(to + 1.05, cue.to + 4.5);
			table.shots.push({ from: cut, shot: "medium", ...picture });
			if (to - back >= 1.6) table.shots.push({ ...original, from: back });
			return;
		}
	}
	return {
		/** Turns whoever is told to look at something, and says from when on they do what else they do. */
		turns(all: readonly Event[], from: number, before: Standing) {
			events = all;
			const ready = new Map<string, number>();
			for (const who of table.people.keys()) {
				const at = lookOf(who);
				if (at === undefined || before.down.has(who)) continue;
				const own = events.filter(
					(it) =>
						("who" in it && it.who === who) ||
						("to" in it && it.to === who && it.do === "give") ||
						(it.do === "together" && it.with === who) ||
						(it.do === "use" && it.on === who),
				);
				if (own.some((it) => !FREE.has(it.do))) continue;
				if (own.some((it) => it.do === "gesture" && it.to !== undefined))
					continue;
				const here = stage.marks[before.at.get(who)!]!.at;
				const there = place(at, before);
				if (!there || gap(here, there) < GOES) continue;
				const now = lastYaw(table.people.get(who)!);
				const yaw = facing(here, there, now);
				if (between(yaw, now) > TURNS.looks)
					ready.set(who, turned(who, from, yaw, here));
			}
			return (event: Event) =>
				event.do === "gesture" ? ready.get(event.who) : undefined;
		},
		/** Has those who listen turn too, if they would have to look over their shoulder. */
		hears(beat: Laid) {
			const { before, now, from, to } = beat;
			for (const [who, track] of table.people) {
				const last = track.looks.at(-1);
				if (!last || last.from <= from || !now.at.has(who)) continue;
				if (now.down.has(who) || lookOf(who) !== undefined) continue;
				if (track.moves.some((it) => it.to > last.from)) continue;
				const here = stage.marks[now.at.get(who)!]!.at;
				const there = place(last.at, before);
				if (!there || gap(here, there) < GOES) continue;
				const yaw = facing(here, there, 0);
				const most = neat ? LISTENS : TURNS.hears;
				if (between(yaw, lastYaw(track)) > most && last.from + 1.2 < to)
					turned(who, last.from, yaw, here);
			}
			reverse(beat);
		},
		/** Which way somebody is turned as they get where they go: to what they look at then, or on as they went. */
		arrives(
			{ who }: Extract<Event, { do: "walk" }>,
			line: readonly Spot[],
			before: Standing,
			yaw: number,
		): number {
			const end = line.at(-1)!;
			const at = lookOf(who);
			const goes = events.find((it) => it.do === "walk" && it.who === at);
			const there =
				goes?.do === "walk"
					? stage.marks[goalOf(goes, stage, before)]!.at
					: at === undefined
						? undefined
						: place(at, before);
			if (there && gap(there, end) > GOES) return facing(end, there, yaw);
			const last = line.findLast((it) => gap(it, end) > GOES);
			return last ? facing(last, end, yaw) : yaw;
		},
		/** A mark as whoever stands there is turned: what is before it is before them. */
		marked(who: string, { at, ...mark }: Mark): Mark {
			const yaw = lastYaw(table.people.get(who)!);
			const spot = [at[0] + 0.6 * Math.sin(yaw), at[1] + 0.6 * Math.cos(yaw)];
			return { ...mark, at, spot: spot as [number, number] };
		},
		/** The picture that is written. */
		takes: (asked: Asked, beat: Laid) =>
			framed(asked, beat, table, stage, shapeOf, neat),
		/** One that is made up: of whoever is to be seen, if they are no more than two. */
		made({ heads, low }: Subject, how: Asked["how"], beat: Laid) {
			const whos = [...new Set(heads.map(({ who }) => who))];
			const [on, other, more] = faced ? speaking(whos, beat) : whos;
			if (on === undefined || more !== undefined) return undefined;
			const size = low.length ? ("whole" as const) : undefined;
			return framed(
				{ on, with: other, how, size },
				beat,
				table,
				stage,
				shapeOf,
				neat,
			);
		},
	};
}

/** Of those who are to be seen the one who speaks in a beat, and whom that one has to do with. */
function speaking(all: readonly string[], { events }: Laid): string[] {
	const says = events.find((it) => it.do === "say" && all.includes(it.who));
	if (all.length < 3 || says?.do !== "say") return [...all];
	const { who } = says;
	const doers = events.flatMap((it) =>
		it.do === "say" || !("who" in it) || it.who === undefined ? [] : [it.who],
	);
	const other = [...doers, ...all].find((it) => it !== who && all.includes(it));
	return other === undefined ? [who] : [who, other];
}
/** Where somebody is and how they are turned at a second, by all that they have done until then. */
export function stoodAt({ at, yaw, moves }: PersonTrack, t: number) {
	const walk = moves.findLast(({ act, from }) => act === "walk" && from <= t);
	return walk?.act === "walk" ? stepAt(walk.steps, t) : { at, yaw };
}
/** The way that somebody goes in a beat, if they go anywhere. */
function wentIn({ moves }: PersonTrack, { from, to }: Laid) {
	const walk = moves.find(
		(it) =>
			it.act === "walk" &&
			it.from < to &&
			it.to > from &&
			gap(it.steps[0]!.at, it.steps.at(-1)!.at) > GOES,
	);
	return walk?.act === "walk" ? walk : undefined;
}

/** The hand with which somebody has a thing before their eye in a beat, if they do. */
function peepsWith(
	who: string,
	{ from, to }: Laid,
	{ people, things }: Pick<Timetable, "people" | "things">,
) {
	const peeps = people
		.get(who)
		?.moves.find(
			(it) =>
				it.act === "use" && it.how === "peep" && it.from < to && it.to > from,
		);
	if (peeps?.act !== "use") return undefined;
	const stay = things.get(peeps.what)?.findLast((it) => it.from <= peeps.from);
	if (!stay || !("by" in stay)) return undefined;
	return stay.turned ? "left" : "right";
}

/** Which way two things are looked at from the front of all that is there: but never along their row, one behind the other. */
function across(one: Spot, other: Spot, open: Spot) {
	const middle = [0, 1].map((i) => (one[i]! + other[i]!) / 2) as never as Spot;
	const front = facing(middle, open, 0);
	const row = facing(one, other, front);
	const off = Math.sin(front - row);
	if (Math.abs(off) > ENDWAYS) return front;
	return row + (off >= 0 ? QUARTER : -QUARTER);
}
/** The sine of the angle between a row and the way that it is seen from which it is seen from its end. */
const ENDWAYS = 0.6;

/** How far off the line between two they are seen from before the first of them, from beside them and from behind: of half the way round. */
const ROUND_BY = { front: 0.18, side: 0.47, back: 0.82 } as const;
/** From where the front of a thing is seen that is in a picture with somebody, or with another one: a screen, not its back. */
function showing(
	both: readonly Aimed[],
	line: number,
	asked: Asked["from"],
): { from: keyof typeof ROUND_BY; lefts: boolean } | undefined {
	const front = both.find(({ thing }) => thing?.fronts !== undefined);
	if (!front) return undefined;
	const off = (at: number) => Math.cos(at - front.thing!.fronts!);
	// (Its own front is asked for, not that of who is with it.)
	const from = front === both[0] && asked === "front" ? undefined : asked;
	return (Object.keys(ROUND_BY) as (keyof typeof ROUND_BY)[])
		.filter((it) => it === (from ?? it))
		.flatMap((it) => [true, false].map((lefts) => ({ from: it, lefts })))
		.reduce((best, it) => {
			const [a, b] = [best, it].map(({ from: by, lefts }) =>
				off(line + (lefts ? 1 : -1) * ROUND_BY[by] * Math.PI),
			);
			return b! > a! + 0.01 ? it : best;
		});
}

type Asked = Pick<
	Shot,
	"how" | "with" | "size" | "from" | "height" | "shakes"
> & {
	on: string;
};
/** The picture that is asked for, as its beat has been laid down: whom it is of, and from where they are seen. */
export function framed(
	{ how, on, with: other, size, from, height, shakes }: Asked,
	beat: Laid,
	table: Pick<
		Timetable,
		"people" | "things" | "casts" | "lives" | "opens" | "crowds"
	>,
	stage: StagePlan,
	shapeOf: ReturnType<typeof shapesIn>,
	neat = false,
): { of: Subject; camera: Camera } | undefined {
	const { people } = table;
	const one = aimed(on, beat, table, stage, shapeOf);
	if (!one) return undefined;
	const way = one.way;
	const here = way.at(-1)!;
	const goes = way.length > 1;
	// (Nobody who walks is seen over a shoulder, or is one to look past.)
	const talks = how === "over-shoulder" && !goes;
	const rises = how === "rise" && !goes;
	const looks = lookedAt(on, beat, people);
	const partner =
		other ?? (talks ? spokenTo(on, looks, beat, people) : undefined);
	const beside =
		partner === undefined || partner === on
			? undefined
			: aimed(partner, beat, table, stage, shapeOf);
	// (What drifts goes so far that it is always gone along with; and nobody on the bank stays in a picture with it.)
	const drifts = drifting(one);
	const second = drifts || (beside && drifting(beside)) ? undefined : beside;
	const stands = second?.way.length === 1;
	const two = other === undefined && !stands ? undefined : second;
	const there =
		looks === undefined
			? undefined
			: lookedTo(looks, beat, table, stage, shapeOf);
	const bearer = people.get(one.thing?.by ?? on);
	const own = bearer ? stoodAt(bearer, beat.to).yaw : 0;
	const [face, sight] = [two, there].map((it) => it && faceOf(it));
	const gaze = goes
		? facing(way[0]!, here, own)
		: sight && gap(sight, here) > GOES
			? facing(here, sight, own)
			: own;
	const down = height === "above";
	const read = two || (from && !down) ? undefined : one.thing?.read;
	const open = stage.shots[stage.opening]!.eye;
	const laid =
		from === "front" &&
		[one, two].every((it) => it?.thing && !it.thing.by && !it.alive);
	/** Which way its front is, if it has one of its own or was turned to something: else it is seen from the front of all that is there. */
	const turned = two
		? undefined
		: (one.thing?.fronts ??
			(from && beat.now.faces.has(on) ? one.thing?.read?.yaw : undefined));
	const middle = face ?? sight ?? here;
	const line =
		read?.yaw ??
		turned ??
		(laid
			? across(here, middle, [open[0], open[2]])
			: face
				? facing(here, face, gaze)
				: gaze);
	const [dx, dz] = [
		open[0] - (here[0] + middle[0]) / 2,
		open[2] - (here[1] + middle[1]) / 2,
	];
	// (One lens for all of them: whoever looks to the left goes on doing so.)
	const left = Math.sin(line + QUARTER) * dx + Math.cos(line + QUARTER) * dz;
	// (From further off nobody sees which eye it is.)
	const eyed =
		!two &&
		(from ?? "front") === "front" &&
		(size === "close" || size === "chest")
			? peepsWith(on, beat, table)
			: undefined;
	// (A thing in a hand is seen from the side of that hand; one before an eye from the other: from there it is not before the nose.)
	const lefts = eyed
		? eyed !== "left"
		: one.thing?.hand === undefined
			? left >= 0
			: one.thing.hand === "left";
	const past = talks && stands && two;
	const shows = [one, two].find((it) => it?.thing?.fronts !== undefined)?.thing!
		.fronts;
	const shown =
		two && !past && !laid ? showing([one, two], line, from) : undefined;
	const side = line + ((shown?.lefts ?? lefts) ? QUARTER : -QUARTER);
	/** (It goes with whoever walks, if all who are in it go the same way; else it stays, and has all of the way.) */
	const along = goes && size !== "far" && (!two || abreast(way, two.way));
	const moves = drifts
		? "with"
		: how === "push-in"
			? "in"
			: how === "pull-out"
				? "out"
				: how === "round" || how === "all-round"
					? how
					: rises
						? "rise"
						: along
							? "with"
							: undefined;
	const frame: Frame = {
		of: past ? [two, one] : two ? [one, two] : [one],
		size:
			// (It gets from the feet to the face: what has both in it at once goes nowhere.)
			(rises && (size === "whole" || size === "far") ? undefined : size) ??
			(how === "all-round" ? "whole" : undefined) ??
			(how === "face" || how === "pull-out"
				? "close"
				: two && !past
					? "knees"
					: how === "follow" || how === "low"
						? "knees"
						: "chest"),
		from: past ? "back" : (shown?.from ?? from ?? (two ? "side" : "front")),
		height: height ?? (how === "low" ? "low" : "eye"),
		line: past ? line + Math.PI : line,
		side,
		...(moves && { moves }),
		...(past && { past: true as const }),
		...(neat && { neat: true as const }),
		...(read && { straight: read.over }),
		...(eyed && { peeps: true as const }),
		...(laid && { laid: true as const }),
		...(shows !== undefined && { shows }),
		...(from && { asked: true as const }),
		...(shakes && { shakes: struck(beat, table.casts) }),
	};
	const passes = passing(frame, beat, people);
	if (passes.length) frame.passes = passes;
	const heads = frame.of.flatMap((it) =>
		it && !it.thing && !it.alive
			? it.way.map((at) => ({
					who: it.id,
					at,
					...(it.sits !== undefined && { sits: it.sits }),
					...(it.lift && { lift: it.lift[1] }),
				}))
			: [],
	);
	const seen = new Set(heads.map(({ who }) => who));
	const by = [...people].flatMap(([who, track]) =>
		seen.has(who) || !beat.now.at.has(who)
			? []
			: [
					{
						who,
						at: stoodAt(track, beat.from).at,
						...(stage.made?.laid && seated(people, who, beat.from)),
					},
				],
	);
	return { of: { heads, low: [], by }, camera: { how: how ?? "face", frame } };
}

/** Seconds from one moment to the next at which it is seen who comes by. */
const MOMENT = 0.25;
/** Whoever goes anywhere in a picture that stays; and in one that goes along with somebody, all others that it may come by. */
function passing(
	{ of, moves }: Frame,
	{ from, to, now }: Laid,
	people: Timetable["people"],
) {
	const own = of.flatMap((it) => (it ? [it] : []));
	const seen = new Set(own.flatMap(({ id, thing }) => [id, thing?.by]));
	const along = moves === "with";
	const when = Array.from(
		{ length: Math.ceil((to - from) / MOMENT) + 1 },
		(_, i) => Math.min(to, from + i * MOMENT),
	);
	/** How far the lens has still to go then. */
	const left = when.map((t): Spot => {
		const all = own.flatMap(({ id, way }) => {
			const track = along && people.get(id);
			if (!track) return [];
			const [{ at }, end] = [stoodAt(track, t), way.at(-1)!];
			return [[end[0] - at[0], end[1] - at[1]] as const];
		});
		const mean = (i: 0 | 1) =>
			all.reduce((sum, it) => sum + it[i], 0) / (all.length || 1);
		return [mean(0), mean(1)];
	});
	return [...people].flatMap(([who, track]) => {
		if (seen.has(who) || !now.at.has(who)) return [];
		const walks = track.moves.some(
			(it) => it.act === "walk" && it.from < to && it.to > from,
		);
		if (!along && !walks) return [];
		const way = when.map((t, i): Spot => {
			const { at } = stoodAt(track, t);
			return [at[0] + left[i]![0], at[1] + left[i]![1]];
		});
		return [{ who, way }];
	});
}

/** Whether two ways go to the same side and as far. */
const abreast = (one: readonly Spot[], other: readonly Spot[]) => {
	const [a, b] = [one, other].map((way) => {
		const [first, last] = [way[0]!, way.at(-1)!];
		return [last[0] - first[0], last[1] - first[1]] as const;
	}) as [Spot, Spot];
	return other.length > 1 && gap(a, b) < ABREAST;
};
/** Seconds from the beginning of a beat until a spell lands in it. */
const struck = ({ from, to }: Laid, casts: Timetable["casts"]) => {
	const [first] = casts
		.flatMap(({ from: begins, lands }) =>
			begins >= from - 0.01 && lands !== undefined && lands < to ? [lands] : [],
		)
		.toSorted((a, b) => a - b);
	return first === undefined ? 0 : first - from;
};
/** Where the face is that is looked at: of a horse that is a long way before the middle of it. */
const faceOf = ({ way, alive }: Aimed): Spot =>
	alive ? [alive.head[0], alive.head[2]] : way.at(-1)!;
/** Whom or what somebody looks at in a beat. */
const lookedAt = (who: string, { from }: Laid, people: Timetable["people"]) =>
	people.get(who)?.looks.findLast((it) => it.from <= from + 0.01)?.at;
/** Over whose shoulder they are seen: whom they look at, or who is nearest. */
function spokenTo(
	who: string,
	looks: string | undefined,
	{ from, now }: Laid,
	people: Timetable["people"],
) {
	const track = people.get(who);
	if (!track) return undefined;
	if (looks !== undefined && looks !== who && people.has(looks)) return looks;
	const { at } = stoodAt(track, from);
	const [next] = [...people]
		.filter(([it]) => it !== who && now.at.has(it))
		.map(([it, track]) => ({ it, far: gap(stoodAt(track, from).at, at) }))
		.toSorted((a, b) => a.far - b.far);
	return next?.it;
}
/** Over which place somebody is by then who does not walk: a chair that was put there is behind where they stood, and one at a table is drawn up to it. */
function satOver({ sits = [] }: PersonTrack, at: Spot, t: number): Spot {
	const on = sits.findLast((it) => it.down <= t);
	return on && t < (on.rises ?? Infinity)
		? onStage({ at, yaw: on.yaw }, [0, 0, on.draws - Math.max(0, on.back)])
		: at;
}
/** Where somebody is all through a beat, and whether they sit or lie there. */
function somebody(
	id: string,
	track: PersonTrack,
	beat: Laid,
	people: Timetable["people"],
): Aimed {
	const { from, to } = beat;
	const { moves } = track;
	const falls = moves.findLastIndex(
		(it) => it.act === "startle" && it.from < to && own(FALLEN, it.how),
	);
	const up = moves.findLastIndex(({ act }) => act === "rise");
	const fell = falls < 0 ? undefined : moves[falls]!;
	/** They get up in this beat, or lie down to sleep: what they go for that is a part of it. */
	const gets = up > falls && moves[up]!.from >= from - 0.01;
	const lays =
		up < falls &&
		fell?.act === "startle" &&
		fell.how === "asleep" &&
		fell.from >= from;
	const goes = moves.filter(
		(it) => it.act === "walk" && it.from >= from - 0.01 && it.from < to,
	);
	const settles = (gets || lays) && goes.length < 2;
	const last = moves.findLastIndex(({ act }) => act === "walk");
	const lies =
		fell?.act === "startle" && (settles || (up < falls && last < falls))
			? fell
			: undefined;
	const lying = lies?.act === "startle" && own(FALLEN, lies.how);
	const rises = lies && "rises" in lies ? lies.rises : Infinity;
	const walk = settles ? undefined : wentIn(track, beat);
	const there = stoodAt(track, lays ? to : from);
	const steps = walk?.steps;
	const way = steps
		? PARTS.map((part) => {
				const [a, b] = [steps[0]!.when, steps.at(-1)!.when];
				return stepAt(steps, a + (b - a) * part).at;
			})
		: [satOver(track, there.at, to)];
	const [sat, sits] = [from, to].map((t) => seated(people, id, t).sits);
	const lift = [from, to].map((t) => afloatAt(track, t)?.high ?? 0);
	const looksIn =
		sits === undefined &&
		moves.some(
			(it) =>
				it.act === "gesture" &&
				it.how === "look-into" &&
				it.from >= from - 0.01 &&
				it.from < to,
		);
	const starts =
		sits === undefined &&
		moves.some(
			(it) =>
				it.act === "startle" &&
				isStart(it.how) &&
				it.from >= from - 0.01 &&
				it.from < to,
		);
	return {
		id,
		way,
		...(starts && { starts }),
		...(looksIn && { down: { yaw: there.yaw, ...LOOKS_IN } }),
		...(sits !== undefined && { sits }),
		...(lift.some(Boolean) && { lift: [lift[0]!, lift[1]!] as const }),
		...(sat !== sits && {
			gets: { ...(sat !== undefined && { from: sat }) },
		}),
		...(walk?.rides !== undefined && { rides: true as const }),
		...(lying &&
			rises > from && {
				down: {
					yaw: there.yaw,
					...lying,
					...((gets || lies!.from >= from || rises < to) && {
						stands: stoodAt(track, gets ? to : from).at,
					}),
				},
			}),
	};
}
/** Parts of a way that are looked at, for what goes along it. */
const PARTS = [0, 0.25, 0.5, 0.75, 1];
/** Where someone or something is, all through a beat. */
function aimed(
	id: string,
	beat: Laid,
	table: Pick<Timetable, "people" | "things" | "lives" | "opens" | "crowds">,
	stage: StagePlan,
	shapeOf: ReturnType<typeof shapesIn>,
): Aimed | undefined {
	const { people, things, lives } = table;
	const { from, before, now } = beat;
	const track = people.get(id);
	if (track)
		return before.at.has(id) || now.at.has(id)
			? somebody(id, track, beat, people)
			: undefined;
	const stay = things.get(id)?.findLast((it) => it.from <= from + 0.01);
	if (stay) {
		if ("by" in stay && stay.by !== undefined)
			return had(
				id,
				stay.by,
				heldAs(id, stay, beat, people, shapeOf),
				people,
				from,
			);
		if ("worn" in stay && stay.worn !== undefined)
			return had(id, stay.worn, WORN, people, from);
		// (It drifts, or rolls: the lens goes along with it.)
		if ("steps" in stay && !stay.rolls) {
			const { steps } = stay;
			const [a, b] = [steps[0]!.when, steps.at(-1)!.when];
			const { wide = 0, tall = 0, deep = 0 } = shapeOf(id);
			const [along] = beat.events.flatMap((it) =>
				it.do === "drift" && it.what === id ? [it.along] : [],
			);
			const lane = along && stage.streams[along]?.under?.high;
			return {
				id,
				way: PARTS.map((part) => stepAt(steps, a + (b - a) * part).at),
				thing: {
					high: tall / 2,
					tall,
					long: Math.max(wide, deep),
					afloat: true,
					...(lane && { lane }),
				},
			};
		}
		const is = lives.get(id)?.is;
		if (is && "at" in stay && stay.at !== undefined) {
			const stands = { at: stay.at, yaw: stay.yaw ?? 0 };
			const [x, z] = onStage(stands, is.head);
			const [before, behind] = is.long;
			return {
				id,
				way: [stay.at],
				alive: {
					head: [x, is.head[1], z],
					high: is.high,
					ends: [
						onStage(stands, [0, 0, before]),
						onStage(stands, [0, 0, -behind]),
					],
				},
			};
		}
		const many = table.crowds?.get(id);
		if (many && "at" in stay && stay.at !== undefined) {
			const lies = { at: stay.at, yaw: stay.yaw };
			const way = PARTS.map(
				(part) =>
					crowdAt(table, id, lies, from + (beat.to - from) * part) ?? lies.at,
			);
			const goes = gap(way[0]!, way.at(-1)!) > GOES;
			// (All of them are seen, and the lens goes along with them.)
			return {
				id,
				way: goes ? way : way.slice(-1),
				thing: {
					high: many.tall / 2,
					tall: many.tall,
					long: Math.hypot(many.wide, many.deep),
					many: {
						yaw: stay.yaw ?? 0,
						wide: many.wide,
						deep: many.deep,
					},
				},
			};
		}
		if ("at" in stay && stay.at !== undefined) {
			const top = now.bears.get(id)?.high;
			const { wide, tall, deep, ahead, straight, back, page, fronts } =
				top === undefined ? shapeOf(id) : {};
			const under = stay.high ?? 0;
			return {
				id,
				way: [
					ahead
						? onStage({ at: stay.at, yaw: stay.yaw ?? 0 }, [0, 0, ahead])
						: stay.at,
				],
				// (Of what other things lie on, it is the top that is looked at; of what is tall, the middle.)
				thing: {
					high: under + (top ?? (tall ?? 0) / 2),
					...(stay.afloat && { afloat: true as const }),
					...(fronts && { fronts: (stay.yaw ?? 0) + (back ?? 0) }),
					...(tall !== undefined && { tall }),
					...(wide && deep && { ground: [wide, deep] as const }),
					...(ahead !== undefined && {
						bulk: { yaw: stay.yaw ?? 0, wide: wide ?? 0, deep: deep ?? 0 },
					}),
					...(straight !== undefined && {
						read: {
							yaw: (stay.yaw ?? 0) + (back ?? 0),
							over: straight,
							wide: wide ?? 0,
							...(deep !== undefined && { deep }),
						},
					}),
					...(page && {
						page: {
							high: under + (page.from + page.to) / 2,
							tall: page.to - page.from,
							wide: page.wide,
							...(page.ahead !== undefined && {
								at: onStage(
									{ at: stay.at, yaw: (stay.yaw ?? 0) + (back ?? 0) },
									[0, 0, page.ahead],
								),
							}),
						},
					}),
				},
			};
		}
	}
	const mark = stage.marks[id];
	return mark && { id, way: [mark.at], thing: { high: mark.high ?? 0.8 } };
}
/** What goes along by itself, as a boat does. */
const drifting = ({ way, thing }: Aimed) =>
	way.length > 1 && thing !== undefined;
/** Where somebody looks, for the side that they are seen from: at a thing in a hand to where that hand hangs, however it is held; and after nothing that drifts by. */
function lookedTo(...[id, beat, table, ...rest]: Parameters<typeof aimed>) {
	const { from } = beat;
	const stay = table.things.get(id)?.findLast((it) => it.from <= from + 0.01);
	if (stay && "by" in stay && stay.by !== undefined) {
		const { aside } = HANGS;
		const hangs = { ...HANGS, aside: stay.turned ? -aside : aside };
		return had(id, stay.by, hangs, table.people, from);
	}
	const it = aimed(id, beat, table, ...rest);
	return it && drifting(it) ? undefined : it;
}
/** Where on somebody a thing is that they hold: by how many hands have it, and whether it is shown in this beat. */
function heldAs(
	id: string,
	{ by, turned }: { by?: string; turned?: boolean },
	{ from, to }: Laid,
	people: Timetable["people"],
	shapeOf: ReturnType<typeof shapesIn>,
) {
	const shown = people
		.get(by!)!
		.moves.some(
			(it) =>
				it.act === "use" &&
				it.how === "show" &&
				it.what === id &&
				it.from < to &&
				it.to > from,
		);
	const { inBoth, hangs } = shapeOf(id);
	if (inBoth) return shown ? { ...SHOWN.both, shown } : BOTH;
	const one = shown ? { ...SHOWN.one, shown } : hangs ? HANGS : UPRIGHT;
	return { ...one, aside: turned ? -one.aside : one.aside };
}
function had(
	id: string,
	by: string,
	{ high, aside, ahead, shown }: typeof HANGS & { shown?: boolean },
	people: Timetable["people"],
	t: number,
): Aimed {
	const track = people.get(by)!;
	const { at: stood, yaw } = stoodAt(track, t);
	const at = satOver(track, stood, t);
	const way = [
		[
			at[0] + ahead * Math.sin(yaw) - aside * Math.cos(yaw),
			at[1] + ahead * Math.cos(yaw) + aside * Math.sin(yaw),
		],
	] as const;
	const hand = aside < 0 ? "left" : aside > 0 ? "right" : undefined;
	// (Whoever sits has it on their lap, if they do not show it.)
	const seat = high === WORN.high ? undefined : seated(people, by, t).sits;
	const lap = seat !== undefined && {
		high: shown ? high - SEATED : LAP,
		seat,
	};
	const lift = afloatAt(track, t)?.high;
	return {
		id,
		way,
		...(lift && { lift: [lift, lift] as const }),
		thing: { high, by, ...(hand && { hand }), ...lap },
	};
}
