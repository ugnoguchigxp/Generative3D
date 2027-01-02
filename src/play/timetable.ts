/**
 * When everything of a work happens. All that adds up, from event to event and from scene to scene, is added up here
 * and once: what there is to see at a time (./scene.ts) is then read off, whichever time it is and whatever was asked
 * for before.
 */
import type { Judged, Judgement } from "./check";
import { atMouth, made, wearerOf, WORKS } from "./deeds";
import { digLong, dug } from "./digging";
import { type Cast, casting, spent, struckAt } from "./casting";
import {
	type Asks,
	type Feeds,
	creatures,
	creaturesOf,
	enliven,
	type Gone,
	type Life,
} from "./creatures";
import { choreLies, choreLong, chores } from "./chores";
import { crowdsOf } from "./crowds";
import { dresser } from "./dressing";
import { ended, titled } from "./ends";
import { begun, FEEL, had, lastYaw, LOOK, lying, seenBy } from "./beginning";
import { openedFor, type There } from "./opens";
import { withOwn } from "./own-stages";
import {
	known,
	type Body,
	type Crowd,
	type Registered,
	type Spot,
	type StagePlan,
} from "./registered";
import { ruling, type Subject } from "./by-rule";
import { type Camera, showing } from "./camera";
import type { LightCue } from "./lighting";
import { litBy } from "./lit";
import type { Struck } from "./blows";
import { type Rally, rallying } from "./rallying";
import { striking } from "./striking";
import { setsOf } from "./gaps";
import { GESTURES, type Gesture, lasting } from "./gestures";
import { mannering, type Manners } from "./manners";
import { pairing, type Pairing } from "./pairs";
import { linesOf, passed, walking } from "./passing";
import {
	type Beat,
	type Event,
	type Gloss,
	type Hour,
	type Lies,
	type Mood,
	type Reaction,
	type SceneScript,
	type Starts,
	TAKES,
	type Use,
	voicedBy,
} from "./script";
import {
	aheadOf,
	placed,
	seatOf,
	type Sits,
	sittable,
	sitter,
	sitting,
} from "./seats";
import { copied, done, shutIn, whereOf, type Standing } from "./standing";
import { falling, START, type Was } from "./falling";
import { filming, shapesIn } from "./film";
import { spokenIn } from "./spoken";
import { rides } from "./riding";
import { GETS, pockets } from "./pocketing";
import { LANDS, LEAVES, LONG_AGO } from "./weightless";
import {
	FOR_NOW,
	GRIPS,
	HANDS_ON,
	HELD,
	isHeldUp,
	LOWERS,
	THIGH,
	TOWARD,
	TURNS,
	USES,
} from "./uses";
import { carried, facing, type Goes, type Step, walked, onStage } from "./ways";

export type Span = { from: number; to: number };
/** How a thing lies when nobody has it: on the ground, on the water, so high up on something, or in another thing that lies so. */
export type Lying = {
	at: Spot;
	yaw: number;
	afloat: boolean;
	high?: number;
	in?: string;
	/** What it lies on goes down to the ground. */
	closed?: true;
	/** The table that it lies on, if the arm that has no part in it is kept off that. */
	clears?: readonly [Spot, Spot];
	/** Opened by its handle from the pulling side. */
	pull?: true;
	/** It is a table itself: what is done on it is done so high up. */
	top?: number;
	/** It is the wrong way round for whoever stands before it. */
	turned?: true;
	/** Its lid goes over until it is flat, for it would stand before those who watch. */
	flat?: true;
	/** How long it has been going over backwards, with whoever sat on it, 0 to 1: at 1 it lies there. */
	over?: number;
};
/** What somebody's body does. `has`: from when on the hands have the thing, or no longer have it; what is opened begins to open then. */
export type Move = Span &
	/** `rides`: they do not go on their own feet, but stand in that. */
	(
		| { act: "walk"; steps: Step[]; how?: Goes; rides?: string }
		| {
				/** `reach`: they put their hands out to a thing, and start back as it opens before these are there. */
				act: "pickUp" | "putDown" | "open" | "reach";
				what: string;
				has: number;
				lies: Lying;
		  }
		| {
				act: "give" | "take";
				what: string;
				has: number;
				/** Whoever takes it from them or gives it to them; the two face each other. */
				with: string;
				/** The thing is the wrong way round for them. */
				turned?: true;
				/** Metres of the stage by which the two have it before them there, if one of them sits. */
				before?: Spot;
		  }
		/** `lies`: how the thing lies that it is done to, `on`, or that is worked where it stands; of whoever it is shown to, nothing more is said. */
		| {
				act: "use";
				what: string;
				how: Use;
				grip?: "tripod";
				/** Of what is done to a thing that another has on: whoever that is. */
				on?: string;
				lies?: Lying;
				blow?: Struck;
		  }
		/** `has`: when what is put on or taken off goes from their hands to where it is worn, or back. */
		| {
				act: "use";
				what: string;
				how: Use;
				on?: string;
				lies?: never;
				blow?: never;
				has: number;
				/** What goes into a pocket is the wrong way round for them. */
				turned?: true;
		  }
		/** Another, `by`, puts something on them, or lowers or lifts what they have on. */
		| { act: "dressed"; what: string; how: Use; by: string }
		| { act: "dressed"; what: string; how: Use; by: string; has: number }
		/** A spell gathers before their hand and leaves it. */
		| ({ act: "cast" } & Pick<Cast, "how" | "on" | "leaves">)
		/** `first` and `last`: when it began and is over, of what goes on through more than one group. */
		| {
				act: "gesture";
				how: Gesture;
				at?: string;
				blow?: Struck;
				rally?: Rally;
				first?: number;
				last?: number;
		  }
		/** `leads`: it was written of them, and not of the other. */
		| { act: "together"; how: Pairing; with: string; leads?: true }
		| { act: "startle"; how: Starts | "totter" }
		/** `rises`: when whoever has staggered back begins to come to where they stood; or whoever has sat down, to get up. */
		| { act: "startle"; how: "stagger"; rises: number }
		/** `at`: where they come to sit on the ground who have slid off what they sat on. */
		| {
				act: "startle";
				how: "down" | "slip";
				rises: number;
				at?: Spot;
				was?: Was;
		  }
		/** Until they get up, they stay on the ground: if nothing comes after it, for good. */
		// (`was`: where they stood who lay down by themselves; that is where their feet come to be.)
		| { act: "startle"; how: Lies; was?: Was }
		/** They get up there, turned so. */
		| { act: "rise"; how: Lies; at: Spot; yaw: number; was: Was }
	);
export type PersonTrack = {
	at: Spot;
	yaw: number;
	moves: Move[];
	/** What they turn their eyes to, until the next. */
	looks: (Span & { at: string })[];
	/** How their face changes, until the next. */
	moods: (Span & { mood: Mood })[];
	/** When they nod to whom they listen to. */
	nods?: Span[];
	/** A smaller reaction while still looking at the speaker. */
	listens?: (Span & {
		who: string;
		tilt: number;
		reaction?: Reaction;
		/** Where the expression left by a directed reaction has faded. */
		settled?: number;
	})[];
	sits?: Sits[];
	/** From when on they hang in the air, and until when. */
	floats?: { from: number; until?: number }[];
	/** From when on they are a thing, and not to be seen. */
	until?: number;
	/** What they do of themselves, where a scene leaves it to be made up. */
	manners?: Manners;
	/** When they have asked something of what is alive, and give away what they expect of it. */
	asks?: Asks[];
	/** When something that is no taller than a child eats out of their hand. */
	feeds?: Feeds[];
};
/** Where a thing is from a time on. */
export type Stay = { from: number } & (
	| Lying
	/** It is drawn up to there from where it was, until then. */
	| (Lying & { was: Spot; until: number })
	/** It goes over backwards with whoever sits on it, until then. */
	| (Lying & { topples: number })
	/** `rolls`: over the ground, and not on the water. */
	| { steps: Step[]; rolls?: true }
	/** It goes there by itself, on its own feet. */
	| { gone: Gone }
	| { by: string; turned?: true }
	/** Somebody has it on: since long ago, if it does not settle first. */
	| { worn: string; settles?: true }
	/** In another, where nobody sees it; or it is not there yet. */
	/** `kept`: whoever has it in a pocket. */
	| { shut: true; kept?: string }
);
/** One scene. All seconds are counted from the beginning of the work: so nothing jumps where one scene goes on from another. */
export type Timetable = Span &
	Hour & {
		/** Its id. */
		scene: string;
		stage: string;
		/** It is the title of the work: nobody has to be heard in it. */
		title?: true;
		/** What is seen over all of it then. */
		poster?: SceneScript["poster"];
		/** It is the last, and that comes to an end: from when on all of it stands still, and goes dark, until it is over. */
		ends?: { still: number; dark: number; note?: string };
		/** In the order they are written; those of one beat have the same `from`, but for a voice that waits for another, and for whoever is startled by what comes open or strikes them. */
		events: (Span & { id: string; beat: string })[];
		/** Those who are in it, and nobody else. */
		people: ReadonlyMap<string, PersonTrack>;
		things: Map<string, Stay[]>;
		/** Of these, what is alive, and what each does. */
		lives: Map<string, Life>;
		/** When each thing opens that does; what is open to begin with has done so. */
		opens: Map<string, Span>;
		/** Of these, what is many who go about by themselves. */
		crowds?: ReadonlyMap<string, Crowd>;
		/** Of what has two states and is not always in the first: from when to when it comes to be so much in the second. */
		turns: Map<string, (Span & { much: number })[]>;
		/** The same of what goes on by itself once such a thing has been opened or shut (`sets`), by the name of that. */
		goes: Map<string, (Span & { much: number })[]>;
		casts: Cast[];
		/** What is said, by the event that says it: by `who` is there and says it, or only heard `as` somebody says it. */
		words: (Span & {
			event: string;
			who?: string;
			as?: string;
			/** Opening of the speaking mouth, measured once the recording is available. */
			levels?: string;
			/** Time-aligned lip shapes for the same recording. */
			shapes?: string;
			text: string;
			gloss?: Gloss;
		})[];
		/**
		 * `of`: what is to be seen from near, if the shot is made up (./by-rule.ts), or somebody is asked for in it; `camera`:
		 * how it is taken then, if it does not stand still or is not seen as the stage's shots see it (./camera.ts).
		 */
		shots: {
			from: number;
			shot: string;
			of?: Subject;
			camera?: Camera;
			/** Of a picture of all of the stage: who is there then, for it to be taken from where they are seen best. */
			there?: readonly There[];
		}[];
		/** Lighting cues (explicit overrides and/or automatic cues from ./by-rule.ts). */
		lights: LightCue[];
	};

/** Seconds that a pause lasts. */
const pauses = { short: 0.5, usual: 1.2, long: 2.5 };
/** Of the time from when hands are on a thing until they have left it again, the part in which it opens. */
const OPENING = 0.62;
/** Seconds after somebody has set out in which they begin to do something else on the way. */
const SETS_OFF = 0.35;
/** Seconds between two groups after which a hand that stays where it was in the first is not there any more. */
const STILL = 1;
/** Metres from the ground to the eyes of somebody of whom that is not said. */
const TALL = 1.55;
/** Seconds between two voices of one beat. */
const BREATH = 0.35;
/** How long the words stay after their recording ends. */
export const VOICE_REST = 0.25;
/** Minimum time from the end of a recording to the first voice of another scene. */
export const SCENE_GAP = 1;
/** Seconds before a scene at which whoever is there already has sat down: it takes less to do so. */
const SAT = 12;
/** Seconds in which a thing opens by itself. */
const SPRINGS = 1.4;
/** How many times as fast as usual. */
const drifting = { slow: 0.6, usual: 1, fast: 1.5 };

/** Seconds that a text stays to be read: a letter of the Latin kind takes less than a Japanese one. */
export const reading = (text: string) =>
	0.6 + [...text].reduce((sum, c) => sum + (c < "\u0300" ? 0.06 : 0.14), 0);

export type Timing = {
	/** How each of the cast moves, by their id. */
	bodies: Readonly<Record<string, Body>>;
	/** Seconds the words stay, including VOICE_REST for a recording. */
	saying?: (text: string, who?: string, event?: string) => number;
	/** The second of the work before which no voice is heard, unless the work says it. All else begins at once: nothing stands and waits for it. */
	prelude?: number;
};

/**
 * Of each scene that can be shown, when all of it happens, one scene after the other: as far as it can be played, and
 * no further.
 */
export function timetables(
	{ work, scenes }: Judgement,
	registered: Registered,
	timing: Timing,
): Timetable[] {
	const { stages, props, spells } = withOwn(work, registered);
	const tables: Timetable[] = [];
	const prelude = work.sound?.prelude ?? timing.prelude ?? 0;
	const perchOf = sittable(work, props);
	const lives = creaturesOf(work, props);
	const crowds = crowdsOf(work, props);
	/** How much slower one walks with a thing. */
	const slowed = (what?: string) =>
		props[work.props.find(({ id }) => id === what)?.prop ?? ""]?.slows ?? 1;
	/** The scene right before, if that has been played to its end. */
	let last: Timetable | undefined;
	let voiceFrom = 0;
	for (const [i, judged] of scenes.entries()) {
		const scene = work.scenes[i]!;
		const { opening, other, plays } = judged;
		if (!opening || other) {
			last = undefined;
			continue;
		}
		const stage = known(stages, scene.stage, "stage");
		// Keep a line in the opening beat together with its shot, gestures and effects.
		// Count any delay already written for it, and hold the preceding shot only as needed.
		const previous = tables.at(-1);
		const first =
			plays &&
			scene.beats[0]?.events.find(
				(it) => it.do === "say" || it.do === "narrate",
			);
		if (previous && first)
			previous.to = Math.max(
				previous.to,
				voiceFrom - (first.voice?.after ?? 0),
			);
		const table = begun(scene, opening, work, stage, {
			from: previous?.to ?? 0,
			last: scene.begins === "as-left" ? last : undefined,
		});
		enliven(table, scene, lives, work.seed, last);
		if (crowds.size) table.crowds = crowds;
		const shapeOf = shapesIn(work, props);
		const by = {
			...timing,
			prelude,
			voiceFrom,
			spells,
			perchOf,
			slowed,
			shapeOf,
		};
		lay(table, scene, { opening, plays }, stage, by, work.seed);
		if (scene.faced || stage.made?.laid) openedFor(table, stage);
		if (scene.as === "title" && plays) titled(table, scene.poster);
		const spoken = table.words.at(-1);
		if (timing.saying && spoken) voiceFrom = spoken.to - VOICE_REST + SCENE_GAP;
		tables.push(table);
		last = plays === scene.beats.length ? table : undefined;
	}
	// (What cannot be played to its end does not come to one.)
	if (work.ends && last && tables.length === scenes.length)
		ended(last, work.ends);
	return tables;
}

/** Has a thing be there from a second on, and whoever it is made of no longer: all who look at them, or at what they have on, look at it. */
function becomes(
	table: Timetable,
	stage: StagePlan,
	{ who, what, from }: { who: string; what: string; from: number },
	now: Standing,
) {
	table.people.get(who)!.until = from;
	table.things.set(what, [
		{ from: table.from, shut: true },
		{ from, ...lying(stage, what, now) },
	]);
	for (const { looks } of table.people.values()) {
		const last = looks.at(-1);
		if (!last || (last.at !== who && now.wears.get(last.at) !== who)) continue;
		const since = Math.max(from, last.to);
		looks.push({ from: since, to: since + LOOK, at: what });
	}
}

/** Puts all that happens in a scene into its table. */
function lay(
	table: Timetable,
	{ beats, seen, faced }: SceneScript,
	{ opening, plays }: Required<Pick<Judged, "opening" | "plays">>,
	stage: StagePlan,
	{
		bodies,
		saying = reading,
		prelude = 0,
		voiceFrom,
		spells,
		perchOf,
		slowed,
		shapeOf,
	}: Timing &
		Pick<Registered, "spells"> & {
			voiceFrom: number;
			perchOf: ReturnType<typeof sittable>;
			slowed(what?: string): number;
			shapeOf: ReturnType<typeof shapesIn>;
		},
	seed: number,
) {
	const now = copied(opening);
	const { turned, faces, lyingFor, used, dressing, given, paired, after } =
		doing(table, stage, bodies);
	/** Whoever speaks is seen from before them. */
	const bySpeaker = !!stage.made || (!!faced && !stage.ahead);
	const film =
		seen === "as-film" || (seen && bySpeaker)
			? filming(table, stage, {
					turned,
					lastYaw,
					shapeOf,
					faced: bySpeaker,
					neat: !!faced || !!stage.made?.laid,
				})
			: undefined;
	const look = { seed, look: LOOK, film: film?.made };
	const rule = seen && ruling(table, stage, look);
	const shown = showing(table, stage, !seen, film?.takes);
	const manner =
		seen && mannering(table, stage, { seed, bodies, ready: !!faced });
	const { sits, rises } = sitter(table, turned);
	const bodyOf = (who: string) => known(bodies, who, "body");
	const by = { bodyOf, rises, ...film };
	const { falls, getsUp } = falling(table, stage, { turned, lastYaw, ...by });
	/** How those walk who may have to go by somebody. */
	const asides = new Map<Event, Step[]>();
	const walks = walking(table, stage, { slowed, asides, ...by });
	const acted = creatures(table, stage, (who) => bodyOf(who).tall ?? TALL);
	/** When whoever reaches for what comes open is turned to it. */
	const reaches = new Map<Event, number>();
	let { from } = table;
	const played = beats.slice(0, plays);
	for (const [i, beat] of played.entries())
		from = laid(beat, from, played[i + 1]);
	if (from > table.from) table.to = Math.max(from, spent(table));
	if (film && bySpeaker) spokenIn(table, stage, now, shapeOf);
	// (What stays till the end of the scene is not let go before that is over.)
	for (const { moves } of table.people.values()) {
		const it = moves.at(-1);
		if (it?.act !== "gesture" || !GESTURES[it.how].stays) continue;
		if (table.to - it.to < STILL) it.last = (it.to = table.to) + STILL;
	}

	/** Lays a beat down from a second on, and says when it is over. */
	function laid({ id: beat, events }: Beat, from: number, next?: Beat): number {
		const before = copied(now);
		const heard = voices(events, from);
		const quiet = Math.max(from, ...[...heard.values()].map(({ to }) => to));
		const all = new Map<Event, Span>();
		for (const it of events)
			if (it.do === "comeOpen" && it.who !== undefined) {
				const { at } = whereOf(it.what, stage, before);
				reaches.set(it, faces(it.who, at, from, before));
			}
		/** When the first thing comes open that does so in this beat: that is what startles whoever is startled in it. */
		const springs = events.flatMap((it) =>
			it.do === "comeOpen" ? [springsAt(it, reaches.get(it) ?? from)] : [],
		);
		const startles = springs.length ? Math.min(...springs) : from;
		const turns = film?.turns(events, from, before);
		const by = { table, stage, spells, from, before, seed, faces };
		const { ends, changed, strikes } = casting(events, by);
		const blows = striking(events, { ...by, bodyOf, lastYaw });
		const lines = linesOf(events, stage, before);
		const goes = new Set(
			events.flatMap((it) => (it.do === "walk" ? [it.who] : [])),
		);
		/** What goes along with a walk is laid down when that is, and what is done to somebody once they sit there. */
		const late = (it: Event) =>
			it.do === "walk" && it.beside !== undefined
				? 1
				: it.do === "gesture" && (goes.has(it.who) || HANDS_ON.has(it.how))
					? 2
					: 0;
		/** Who is hurt as a tooth is drawn: not before it is taken hold of. */
		const hurt = (it: Event) =>
			it.do === "feel" &&
			it.mood === "pained" &&
			events.some(
				(by) => by.do === "use" && atMouth(by.how) && by.on === it.who,
			);
		for (const event of events.toSorted((a, b) => late(a) - late(b))) {
			const since =
				strikes(event) ??
				blows.hits(event) ??
				blows.keepsOff(event) ??
				(event.do === "startle"
					? startles
					: hurt(event)
						? from + GRIPS
						: (turns?.(event) ?? from));
			const span =
				event.do === "narrate" || event.do === "say"
					? heard.get(event)!
					: event.do === "cast" || blows.ends.has(event)
						? { from, to: (ends.get(event) ?? blows.ends.get(event))! }
						: {
								from: since,
								to: since + happens(event, since, before, quiet, lines),
							};
			all.set(event, span);
			done(event, stage, before, now);
		}
		rallying(events, all, { table, stage, before, bodyOf });
		const spans = events.map((it) => all.get(it)!);
		passed(events, asides, spans, table.people);
		for (const [i, { id }] of events.entries())
			table.events.push({ id, beat, ...spans[i]! });
		const end = Math.max(from, ...spans.map(({ to }) => to));
		const goesOn = !!next && !next.events.some((it) => it.do === "shot");
		const laid = { events, spans, before, now, from, to: end, goesOn };
		shown(laid);
		rule?.(laid);
		film?.hears(laid);
		manner?.({ before, now, from, to: end });
		for (const it of changed) becomes(table, stage, it, now);
		return end;
	}

	/** When a thing opens by itself: at once, or when the hands of whoever is about to open it are nearly on it. */
	function springsAt({ who }: { who?: string | undefined }, from: number) {
		if (who === undefined) return from;
		const { lifting, grasp } = known(bodies, who, "body");
		return from + lifting * grasp;
	}
	/** Has a thing open from one second to another, and what is in it be there from then on. */
	function opened(what: string, { from, to }: Span, before: Standing) {
		table.opens.set(what, { from, to });
		for (const [inner, stays] of table.things)
			if (shutIn(inner, before) === what)
				stays.push({ from, ...lying(stage, inner, before) });
	}

	/** When each voice of a beat is heard: one after the other, as they are written. */
	function voices(events: readonly Event[], from: number) {
		const all = new Map<Event, Span>();
		let next = Math.max(from, prelude);
		for (const event of events) {
			if (event.do !== "narrate" && event.do !== "say") continue;
			const { text, gloss } = event;
			const voice = voicedBy(event);
			const by = voice && { [event.do === "say" ? "who" : "as"]: voice };
			const long = saying(text, voice, event.id);
			if (!(long > 0 && long < 600))
				throw new RangeError(`"${text}" cannot take ${long} seconds`);
			// A silent opening may already have given part or all of the scene break.
			next = Math.max(next + (event.voice?.after ?? 0), voiceFrom);
			const span = { from: next, to: next + long };
			all.set(event, span);
			table.words.push({
				...span,
				event: event.id,
				...by,
				text,
				...(gloss && { gloss }),
			});
			next = span.to + BREATH;
		}
		return all;
	}

	/** Puts what happens into its track, and says how many seconds it takes. `quiet`: when no voice of the beat is heard any more. */
	function happens(
		event: Exclude<Event, { do: "narrate" | "say" | "cast" }>,
		from: number,
		before: Standing,
		quiet: number,
		lines: ReturnType<typeof linesOf>,
	): number {
		switch (event.do) {
			case "wait":
				return pauses[event.long];
			case "shot":
				// (Laid down once it is known where all of the beat walk. What goes all the way is not cut off before it is there.)
				return event.how === "all-round" || event.how === "rise"
					? TAKES[event.how]
					: 0;
			case "light":
				if (!rule || film) table.lights.push(litBy(event, from));
				return 0;
			case "look":
				table.people
					.get(event.who)!
					.looks.push({ from, to: from + LOOK, at: event.at });
				return LOOK;
			case "walk":
				return (
					(rides(event, from, before, stage, table) ??
						walks(event, from, before, lines.get(event)!)) - from
				);
			case "drift": {
				const { what, along, pace = "usual" } = event;
				const { from: a, to: b, by = [], speed } = stage.streams[along]!;
				const line = [stage.marks[a]!.spot, ...by, stage.marks[b]!.spot];
				const there = after(event, before);
				const lies = lying(stage, what, there);
				const steps = carried(line, from, speed * drifting[pace], [
					lying(stage, what, before).yaw,
					lies.yaw,
				]);
				const { when } = steps.at(-1)!;
				table.things.get(what)!.push({ from, steps }, { from: when, ...lies });
				return when - from;
			}
			case "pickUp":
			case "putDown": {
				const { do: act, who, what } = event;
				const { lifting, grasp } = known(bodies, who, "body");
				const up = act === "pickUp";
				const now = after(event, before);
				const there = up ? before : now;
				const begins = faces(who, whereOf(what, stage, there).at, from, before);
				const has = begins + lifting * (up ? grasp : 1 - grasp);
				const to = begins + lifting;
				const lies = lying(stage, what, there);
				table.people.get(who)!.moves.push({
					from: begins,
					to,
					act,
					what,
					has,
					lies: seenBy(lies, up ? now.turned.has(what) : !!lies.turned),
				});
				table.things
					.get(what)!
					.push({ from: has, ...(up ? had(who, what, now) : lies) });
				return to - from;
			}
			case "open": {
				const { who, what } = event;
				const { lifting, grasp } = known(bodies, who, "body");
				const begins = faces(
					who,
					whereOf(what, stage, before).at,
					from,
					before,
				);
				const has = begins + lifting * grasp;
				const to = begins + lifting;
				const lies = lyingFor(who, what, before);
				table.people
					.get(who)!
					.moves.push({ from: begins, to, act: "open", what, has, lies });
				opened(what, { from: has, to: has + (to - has) * OPENING }, before);
				return to - from;
			}
			case "comeOpen": {
				const { who, what } = event;
				const begins = reaches.get(event) ?? from;
				const has = springsAt(event, begins);
				opened(what, { from: has, to: has + SPRINGS }, before);
				if (who === undefined) return SPRINGS;
				const to = has + START;
				const lies = lyingFor(who, what, before);
				table.people
					.get(who)!
					.moves.push({ from: begins, to, act: "reach", what, has, lies });
				return to - from;
			}
			case "act":
				return acted(event, from, before, quiet) - from;
			case "startle":
				return falls(event, from, before, quiet) - from;
			case "sit": {
				const seat = seatOf(event.on, stage, before, perchOf)!;
				const { at } = stage.marks[seat.by[0]!]!;
				if (!event.already) return sits(event.who, seat, from, at) - from;
				// (So they are turned as one is there, and all of it is over as the scene begins.)
				table.people.get(event.who)!.yaw = seat.yaw;
				sits(event.who, seat, from - SAT, at);
				return 0;
			}
			case "float": {
				const track = table.people.get(event.who)!;
				const begins = event.already ? from - LONG_AGO : from;
				track.floats = [...(track.floats ?? []), { from: begins }];
				return event.already ? 0 : LEAVES;
			}
			case "stand":
				if (before.afloat.has(event.who)) {
					table.people.get(event.who)!.floats!.at(-1)!.until = from;
					return LANDS;
				}
				return (
					(before.down.has(event.who)
						? getsUp(event.who, from, before)
						: rises(event.who, from)) - from
				);
			case "gesture": {
				const { who, how, to, times } = event;
				const goes = [...lines.keys()].some(
					(it) => it.do === "walk" && it.who === who,
				);
				const track = table.people.get(who)!;
				const { moves } = track;
				const last = moves.findLast(({ act }) => act === "gesture");
				// (What stays goes on from the group before as if it had been one: all of it knows when that began and ends.)
				const goesOn =
					GESTURES[how].stays &&
					last?.act === "gesture" &&
					last.how === how &&
					last.at === to &&
					from - last.to < STILL
						? last
						: undefined;
				const handsOn = to !== undefined && !goesOn && HANDS_ON.has(how);
				const place = () => workedAt(table, stage, how, to!, before);
				// (At the beginning of a scene they have long turned to whoever that is.)
				if (handsOn && from === table.from && !moves.length)
					track.yaw = facing(track.at, place(), track.yaw);
				/** When whoever has their hands on somebody is turned to them. */
				const turned = handsOn ? faces(who, place(), from, before) : undefined;
				// (Who does so from the beginning of a scene has done so before that, but for whoever has yet to turn for it.)
				const held =
					goesOn?.first ??
					goesOn?.from ??
					(GESTURES[how].stays &&
					from === table.from &&
					(turned ?? from) === from
						? from - 2
						: undefined);
				const begins =
					held !== undefined
						? from
						: goes
							? moves.at(-1)!.from + SETS_OFF
							: to === undefined
								? from
								: (turned ??
									faces(
										who,
										workedAt(table, stage, how, to, before),
										from,
										before,
									));
				const ends = begins + lasting(how, quiet - begins, times);
				if (goesOn) {
					goesOn.to = from;
					for (const it of moves)
						if (it.act === "gesture" && (it.first ?? it.from) === held)
							it.last = ends;
				}
				moves.push({
					from: begins,
					to: ends,
					act: "gesture",
					how,
					...(to !== undefined && { at: to }),
					...(held !== undefined && { first: held }),
				});
				return ends - from;
			}
			case "give":
				return given(event, from, before) - from;
			case "together":
				return paired(event, from, before, quiet) - from;
			case "use":
				return (
					(wearerOf(event, before.wears) === undefined
						? used(event, from, before, quiet)
						: dressing(event, from, before)) - from
				);
			case "feel": {
				// (Whoever is `under` as a scene begins has been so before that.)
				const been = event.mood === "under" && from === table.from ? FEEL : 0;
				table.people.get(event.who)!.moods.push({
					from: from - been,
					to: from + FEEL - been,
					mood: event.mood,
				});
				return FEEL - been;
			}
		}
	}
}

/** Where on the ground somebody or something is that this is done to: whoever has hands at work on them, where they sit. */
function workedAt(
	{ people }: Timetable,
	stage: StagePlan,
	how: string,
	on: string,
	now: Standing,
): Spot {
	const at = struckAt(on, stage, now);
	const track = people.get(on);
	if (!track || !HANDS_ON.has(how)) return at;
	const [x, z] = placed(track, at);
	const sits = how === "tend-leg" && sitting(track);
	if (!sits) return [x, z];
	return [x + THIGH * Math.sin(sits.yaw), z + THIGH * Math.cos(sits.yaw)];
}

/** How two get on with a thing, or one with what lies there: they turn to it first, and it takes them its time. */
function doing(table: Timetable, stage: StagePlan, bodies: Timing["bodies"]) {
	const { faced, dressing } = dresser(table, stage, { turned, lastYaw });
	const bodyOf = (who: string) => known(bodies, who, "body");
	const paired = pairing(table, stage, { faced, bodyOf, lastYaw });
	return { turned, faces, lyingFor, used, dressing, given, paired, after };

	/** Has somebody turn on the spot from a second on, as they walk, and says when they have. */
	function turned(who: string, when: number, yaw: number, at: Spot) {
		const track = table.people.get(who)!;
		// (Whoever sits turns no more than their head and their breast.)
		if (sitting(track)) return when;
		const body = known(bodies, who, "body");
		const steps = walked([at], when, lastYaw(track), yaw, body);
		const end = steps.at(-1)!.when;
		if (end > when)
			track.moves.push({ from: when, to: end, act: "walk", steps });
		return end;
	}

	/** Has somebody turn to a place from where they are, and says when they have: at once, if it lies right before them. */
	function faces(who: string, to: Spot, when: number, { at }: Standing) {
		const own = stage.marks[at.get(who)!]!.at;
		const yaw = lastYaw(table.people.get(who)!);
		return turned(who, when, facing(own, to, yaw), own);
	}
	/** How a thing lies for whoever goes for it: from across, what is the right way round is the wrong one. */
	function lyingFor(who: string, what: string, before: Standing): Lying {
		const now = after({ id: "", do: "pickUp", who, what }, before);
		return seenBy(lying(stage, what, before), now.turned.has(what));
	}

	/** Somebody does with a thing what it is there for. Whoever shows it turns to whom they show it to, and back. */
	function used(
		event: Extract<Event, { do: "use" }>,
		from: number,
		before: Standing,
		quiet: number,
	): number {
		const { who, what, how } = event;
		const top = before.bears.get(event.on!);
		// (On a table they do it before them, beside what lies there: as if nothing had been said of it.)
		const clears = top && (how === "wipe" || how === "write");
		const on = clears ? undefined : event.on;
		const track = table.people.get(who)!;
		if (how === "drive") {
			// (From then on, whatever else they do, until they get up.)
			track.sits!.at(-1)!.drives ??= from;
			return Math.max(quiet, from + USES.drive);
		}
		if (pockets(how)) {
			const to = from + USES[how];
			const has = from + GETS[how] * USES[how];
			// (They put it away with the hand that has it.)
			const turned = before.turned.has(what);
			track.moves.push({
				from,
				to,
				act: "use",
				what,
				how,
				has,
				...(turned && { turned }),
			});
			table.things
				.get(what)!
				.push(
					how === "take-out"
						? { from: has, by: who }
						: { from: has, shut: true, kept: who },
				);
			return to;
		}
		const mark = before.at.get(who)!;
		const { at, spot } = stage.marks[mark]!;
		const yaw = lastYaw(track);
		const shows = TOWARD.has(how);
		const other = shows && on !== undefined ? before.at.get(on) : undefined;
		const [x, , z] = stage.shots.wide.eye;
		// (To what is alive it is held out where its nose is, and a little before that: it comes for it.)
		const life = table.lives.get(on!);
		const to = life
			? onStage(lying(stage, on!, before), [0, 0, life.is.muzzle[2] + 0.35])
			: other === undefined
				? ([x, z] as const)
				: workedAt(table, stage, how, on!, before);
		/** What lies or stands there for it. */
		const there = shows
			? undefined
			: WORKS[how] !== undefined || before.holds.get(who) !== what
				? what
				: on;
		const pull = how === "open" && stage.fixtures?.[what]?.pullFrom === mark;
		const lies: Lying | undefined =
			there !== undefined
				? {
						...lying(stage, there, before),
						...(pull && { pull: true }),
						...(top && { top: top.high }),
						...(top?.closed && { closed: top.closed }),
					}
				: choreLies(event, before, stage, (down) =>
						lying(stage, what, after(down, before)),
					);
		// (A tool that was at that tooth in the group before stays there, and does not come out between the two.)
		const last = track.moves.findLastIndex(({ act }) => act === "use");
		const still = how === "treat" ? track.moves[last] : undefined;
		if (
			still?.act === "use" &&
			still.how === how &&
			still.what === what &&
			still.on === on &&
			// (Since then they have but turned back.)
			track.moves
				.slice(last + 1)
				.every((it) => it.act === "walk" && it.steps.at(-1)!.gone === 0) &&
			from - track.moves.at(-1)!.to < STILL
		) {
			track.moves.splice(last + 1);
			still.to = Math.max(from + HELD, quiet + LOWERS);
			return turned(who, still.to, yaw, at);
		}
		// (With nobody there it is shown to the house, and aimed ahead.)
		const stays = other === undefined && how !== "show";
		const begins = shows
			? stays
				? from
				: turned(who, from, facing(at, to, yaw), at)
			: !lies
				? from
				: faces(who, pull ? spot : lies.at, from, before);
		const long = isHeldUp(how)
			? Math.max(HELD, quiet - begins + LOWERS)
			: chores(how)
				? choreLong(how, lies)
				: USES[how];
		const ends = begins + (how === "dig" ? digLong(quiet - begins) : long);
		track.moves.push({
			from: begins,
			to: ends,
			act: "use",
			what,
			how,
			...(how === "write" && event.grip && { grip: event.grip }),
			...(on !== undefined && { on }),
			...(lies && { lies }),
		});
		if (how === "dig") dug(table, event, [begins, ends], before, lies!);
		const turns = made(event, (it) => before.much.get(it) ?? 0);
		if (turns && how in TURNS) {
			const [a, b] = TURNS[how as keyof typeof TURNS];
			const span = { from: begins + a * long, to: begins + b * long };
			const own = table.turns.get(turns.what) ?? [];
			own.push({ ...span, much: turns.much });
			table.turns.set(turns.what, own);
			const sets = setsOf(stage, turns.what);
			if (sets) {
				const to = span.to + sets.takes;
				const goes = table.goes.get(turns.what) ?? [];
				goes.push({ from: span.to, to, much: turns.much });
				table.goes.set(turns.what, goes);
				return Math.max(ends, to);
			}
		}
		return FOR_NOW.has(how) ? turned(who, ends, yaw, at) : ends;
	}

	/** Two turn to each other, one gives what the other takes, and both turn back. Says when that is over. */
	function given(
		event: Extract<Event, { do: "give" }>,
		from: number,
		before: Standing,
	): number {
		const { who, what, to } = event;
		const { begins, back } = faced([who, to], from, before);
		const ends =
			begins +
			Math.max(...[who, to].map((it) => known(bodies, it, "body").handing));
		const has = (begins + ends) / 2;
		const ahead = aheadOf([who, to].map((it) => table.people.get(it)!));
		table.things.get(what)!.push({
			from: has,
			...had(to, what, after(event, before)),
		});
		for (const [one, other, act] of [
			[who, to, "give"],
			[to, who, "take"],
		] as const) {
			// (Face to face, it is round the right way for one of them alone.)
			const wrong = before.turned.has(what) === (act === "give");
			table.people.get(one)!.moves.push({
				from: begins,
				to: ends,
				act,
				what,
				has,
				with: other,
				...(wrong && { turned: true }),
				...(ahead && { before: ahead }),
			});
		}
		return back(ends);
	}

	/** How things stand when nothing but this has been done. */
	function after(event: Event, before: Standing) {
		const now = copied(before);
		done(event, stage, before, now);
		return now;
	}
}
