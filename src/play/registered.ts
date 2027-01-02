/**
 * What a script may name, as those who draw it have registered it: names, places and what may be done, in numbers
 * and words alone. Metres; x and z lie on the ground, and how high that is there the stage knows. A yaw is in
 * radians about the way up, and 0 looks along +z.
 */

import type { Values, WordedValues } from "../algorithms/values";
import type { V } from "../algorithms/vector";
import type { Bearing } from "./manners";
import type { State, Time, Use } from "./script";
import type { Amiss, WorkSet } from "./set";

/** A place on the ground. */
export type Spot = readonly [x: number, z: number];

/** Where one may stand, and what may lie before one there. */
export type Mark = {
	/** What the place is for, in one sentence: whoever writes a script chooses by it. */
	means: string;
	/** Where one stands. */
	at: Spot;
	/** Where a thing lies there; who stands there faces it. */
	spot: Spot;
	/** What lies there floats. */
	afloat?: boolean;
	/** No shot shows what lies there: it may lie in what is at another such mark. */
	unseen?: true;
	/** Metres from the ground up to where a thing lies there: on a table. */
	high?: number;
	/** That table, as with `Place`. */
	clears?: readonly [Spot, Spot];
	/** Where a cloth wipes there, if not where things lie: beside a sink or a fire. */
	wipes?: Spot;
	/** Water within reach from there, to wash things in: where, and how high it stands over its bed. */
	water?: { at: Spot; high: number };
	/** There is no room behind who stands there to fall flat on their back. */
	tight?: true;
	/** The ground is level and free round it: who is there can fall on their face, slide off a chair, or go over with it. */
	open?: true;
};

/** Where a thing may lie besides, and not right before a mark. */
export type Place = {
	means: string;
	/** The marks from which one gets to it. */
	by: readonly [string, ...string[]];
	at: Spot;
	high?: number;
	/** What it is on goes down to the ground: no foot gets under it. */
	closed?: true;
	/** The table that it is on, from its back left corner to its front right one: what stands on the ground stands off it. */
	table?: readonly [Spot, Spot];
	/** The same of one that whoever gets something there keeps their other arm off, and does not hold it through. (What older stages have goes without: works were made with them.) */
	clears?: readonly [Spot, Spot];
	/** Which way what lies there looks, if not away from the mark that a scene has it turned to: a board before a wall. */
	yaw?: number;
};

/** Where one may sit, built in or on the floor: whoever sits there is at the mark `by` as before. */
export type Seat = {
	means: string;
	by: string;
	/** `chair`: their feet are before it; `edge`: they sit on the floor that they stand on, their legs over its edge; `floor`: they kneel at the mark. */
	kind: "chair" | "edge" | "floor";
	/** The middle of what one sits on; or the edge, right before the mark. */
	at: Spot;
	high?: number;
};

/** What is built into a stage: it is in all of its scenes, and may be used from the marks named. */
export type Fixture = Place & {
	/** The prop that it is, and what is asked of that. */
	prop: string;
	values?: Readonly<Record<string, number | string>>;
	/** Which way whoever stands right before it looks. */
	yaw: number;
	/** At this mark the person faces its spot and pulls the handle on the other side. */
	pullFrom?: string;
	/** The times of day at which it is on when a scene begins. */
	on?: readonly Time[];
	/** Metres that whoever sits on it draws it up to what stands before it. */
	draws?: number;
	/** One could sit on it, but nobody does here: there is no mark before it. */
	idle?: true;
	/**
	 * What opens and shuts by itself once this has been opened or shut, as a bridge does: the seconds that it takes, and the
	 * gap that it leaves, its middle and how far that goes to either side. Nobody gets over it until it is shut again.
	 */
	sets?: { takes: number; gap: { at: Spot; half: Spot } };
};

/** What one may walk between two marks, either way; `by` is what it passes, from the first to the second. */
export type Way = {
	between: readonly [string, string];
	by?: readonly Spot[];
	/** The fixture that must be open to take this way in either direction. */
	through?: string;
};

/** What carries a thing from the spot of one mark to that of another. */
export type Stream = {
	means: string;
	from: string;
	to: string;
	by?: readonly Spot[];
	/** Metres a second. */
	speed: number;
	/** How high something may stand out of the water that goes under a bridge there; or, if a fixture opens that, higher too. */
	under?: { high: number; opens?: string };
	/** Metres from one bank to the other: nothing wider goes there. */
	wide?: number;
};

/** Where the stage may be looked at from. */
export type Shot = {
	means: string;
	eye: readonly [x: number, y: number, z: number];
	to: readonly [x: number, y: number, z: number];
	/** Degrees from the bottom of the picture to its top. */
	fov: number;
	/** It is a picture of its own, as one from near the ground: nobody is brought near from there for another. */
	alone?: true;
	/** Only whoever looks to that side is brought near from there: it has no other use for a picture of somebody. */
	faced?: true;
};

/**
 * One more each time that works which were made with it would look or go otherwise than they did: such a work is then
 * not played before somebody has said that it may be (./versions.ts).
 */
type Version = { version: number };

/** The walls of a room, corner after corner, and what stands in it from the floor to over people's heads: from one place to another, so wide. */
export type Within = {
	walls: readonly Spot[];
	stands: readonly {
		from: Spot;
		to: Spot;
		wide: number;
		/** Metres from the ground up to the top of its head, which is where it ends: no picture goes through that. */
		head?: number;
	}[];
};
export type StagePlan = Version & {
	means: string;
	marks: Readonly<Record<string, Mark>>;
	/** Not called as any of the marks is, nor as each other. */
	places?: Readonly<Record<string, Place>>;
	fixtures?: Readonly<Record<string, Fixture>>;
	seats?: Readonly<Record<string, Seat>>;
	ways: readonly Way[];
	/** Its ways have no room for two to go by each other. */
	narrow?: true;
	/** Pairs of marks so near to each other that a thing can be handed over from one to the other. */
	reach?: readonly (readonly [string, string])[];
	streams: Readonly<Record<string, Stream>>;
	/** Three that every stage has: all of it, those who act from near, and all of it from above, to see where they are. */
	shots: Readonly<Record<"wide" | "medium" | "above", Shot>> &
		Readonly<Record<string, Shot>>;
	/** The shot that a scene opens with. */
	opening: string;
	/** It goes on all round: whichever way one looks from a place in it, there is no end of it to be seen. */
	around?: true;
	/** It is a room, drawn on all sides for whoever is in it: a lens there may look any way. */
	within?: Within;
	/** Where on it a lens may be, and look any way, in a scene that is told as a film is (./film.ts): it is drawn on all sides from there. Under a roof with how high that may be, in metres. */
	roam?: Within & {
		high?: number;
		/** Whoever is out of it, and stays out, is seen from out there: it holds for the others alone. */
		beyond?: true;
		/** Nothing is built further out either: for many who go about by themselves a lens goes as far off as it has to. */
		open?: true;
	};
	/** Metres to either side of x = 0 within which a lens stays, where houses stand further out and nothing is said of where it may `roam`. */
	sides?: number;
	/** What of its own stands within that as high as somebody's breast: only a scene that is `faced` has its lens go round it. */
	fills?: Within["stands"];
	/** All who are at its marks sit with their faces to its own shots, and there is hardly room for a lens beside them: these are not left for one (`faced` in ./script.ts). */
	ahead?: true;
	/** What is alive and no person goes only where its middle line stays within these corners; without, wherever it likes. */
	treads?: readonly Spot[];
	/**
	 * What may be asked of it, if there is anything to choose, and its plan as it is asked for: a work makes stages of its own
	 * of it (./own-stages.ts). Its marks, places and shots are called the same whatever is asked.
	 */
	values?: WordedValues;
	as?(asked: Readonly<Record<string, unknown>>): StagePlan;
	/** The same with what a work puts into it (./set.ts), if that can be done with it: its marks, places and fixtures are what the work names there. */
	with?(
		asked: Readonly<Record<string, unknown>>,
		set: WorkSet,
		props: Registered["props"],
	): StagePlan;
	/** What came of that, for whoever draws it and whoever checks it: the values that it has now, the platforms in it, which its floor goes up by, and what could not be put there. */
	made?: {
		values: Readonly<Record<string, number | string>>;
		levels: readonly { from: Spot; to: Spot; high: number }[];
		amiss?: readonly Amiss[];
		/** As it says in the set (`laid`): what is seen there is nearer, and whoever is looked past smaller. */
		laid?: 2;
		/** From where those are seen best who are at such places, and what is there about them (./opens.ts). */
		opens?(
			all: readonly { at: Spot; sits?: boolean }[],
		): Pick<Shot, "eye" | "to" | "fov"> | undefined;
	};
	/** What of that it has come to be otherwise, where there was no room for it as it was asked for: value by value, what it is. */
	instead?: Readonly<Record<string, number | string>>;
};

/** The marks that no way leads to, where there are ways: things may be there, and nobody stands. */
export function unreached({ marks, ways }: StagePlan): string[] {
	const joined = new Set(ways.flatMap(({ between }) => between));
	return ways.length ? Object.keys(marks).filter((it) => !joined.has(it)) : [];
}

/** Whether what somebody at one mark has can be handed to somebody at the other. */
export const near = ({ reach = [] }: StagePlan, a: string, b: string) =>
	reach.some((pair) => pair.includes(a) && pair.includes(b) && a !== b);

/** Where a thing lies: before the mark of that name, at the place, or where the fixture is; `by`: from which marks one gets to it. */
export type Laid = Omit<Place, "means"> &
	Pick<Mark, "afloat"> & {
		/** It stands on the other side of a table from its mark: nobody gets at it across that. */
		beyond?: true;
	};
export function placeOf(
	{
		marks,
		places = {},
		fixtures = {},
	}: Pick<StagePlan, "marks" | "places" | "fixtures">,
	name: string,
): Laid | undefined {
	const mark = own(marks, name);
	if (!mark) return own(places, name) ?? own(fixtures, name);
	const { at: _, spot, means: __, tight: ___, open: ____, ...more } = mark;
	return { ...more, at: spot, by: [name] };
}
/** Metres from whoever is at a mark to the middle of what stands behind them: its feet are a step from theirs. */
const BEHIND = 0.65;
/** Where that is, on the ground; there is no such place but behind a mark. */
export function behind({ marks }: Pick<StagePlan, "marks">, name: string) {
	const mark = own(marks, name);
	if (!mark || mark.afloat) return undefined;
	const { at, spot } = mark;
	const long = Math.hypot(spot[0] - at[0], spot[1] - at[1]) || 1;
	const by = (i: 0 | 1) => at[i] - ((spot[i] - at[i]) / long) * BEHIND;
	return { at: [by(0), by(1)], by: [name] } satisfies Laid;
}
/** All where something may be put down. */
export const restingPlaces = ({ marks, places = {} }: StagePlan) => [
	...Object.keys(marks),
	...Object.keys(places),
];

/**
 * What a work may have done to a thing. What can be picked up can be given; in what can be opened, something may be. What
 * can only `comeOpen` does so by itself, and by nobody's hands: a piece of it comes off once it has been struck.
 */
export type Deed = "pickUp" | "putDown" | "drift" | "open" | "comeOpen";
/** Whether it can stand open at all. */
export const opening = (can: readonly Deed[]) =>
	can.includes("open") || can.includes("comeOpen");
/**
 * How something alive is built that is no person, for those who are about it and look at it: metres, from the middle
 * between its feet as it stands and looks along +z; +x is its left.
 */
export type Creature = {
	/** From the ground to the top of its back. */
	high: number;
	/** How far its trunk goes before the middle and behind it, and from its one side to the other. */
	long: readonly [before: number, behind: number];
	wide: number;
	/** The middle of its head, and the end of its nose. */
	head: V;
	muzzle: V;
	/** The foot that it strikes the ground with. */
	foot: V;
};
/** Of many who go about by themselves, as ranks of soldiers do: how much there is of them, and where they are. */
export type Crowd = {
	/** Metres of the ground that they take, from their left to their right and from their front to their back as the thing is put, and from there to the top of their heads. */
	wide: number;
	deep: number;
	tall: number;
	/** All the while they are far off that place: nothing else there is in their way. */
	far?: true;
	/** The middle of them, metres to the left of where the thing is put and before it, so many seconds after it opens. */
	at(since: number): Spot;
};
/** Wide, high and deep, in metres. */
export type Size = readonly [number, number, number];
/** What there is to be read on something: from so many metres over its foot to so many, and how wide that is; `ahead`: so many metres before its middle. */
export type Page = { from: number; to: number; wide: number; ahead?: number };
export type Covers = "gladly" | "else";
export type PropPlan = Version & {
	means: string;
	can: readonly Deed[];
	/**
	 * Shut, it is the same after half a turn: handed over it is the right way round for whoever has it now, and opens
	 * towards them.
	 */
	alike?: true;
	/**
	 * It is there for what is in it to be seen: opened by somebody who has those who watch before them, its lid goes over
	 * until it is flat, and does not stand before what is in it.
	 */
	seenInto?: true;
	/**
	 * It is to be looked at from straight before it, as a picture on a board is: a shot of it alone that does not say from
	 * where is taken from there, so many metres over its middle; from the knees on (`knees`, `whole`, `far`) it has it from end to end.
	 */
	straight?: number;
	/** Nobody has it in their hands, and its front is its own: a shot from the front is from there, whichever way it stands. */
	fronts?: true;
	/** Its face is turned half round from the way of its mark: before a wall it looks into the room. (`straight` is seen from there.) */
	looksBack?: true;
	/**
	 * What of it there is to be read, as it is asked for: from so many metres over its foot to so many, and how wide that
	 * is. What is near (`close`, `chest`, `knees`) is a picture of that alone; `whole` and `far` have all of it.
	 */
	page?(asked: Readonly<Record<string, unknown>>): Page | undefined;
	/** The same of what stands or hangs there with words on it, that is looked at as any other thing is. */
	says?(asked: Readonly<Record<string, unknown>>): Page | undefined;
	/** It stands behind whoever is at its mark (`behind`), whatever there is before them, for those who watch to look at. */
	backs?: true;
	/**
	 * One goes along in it: whoever walks from its mark has it go with them and stands in it, and so does whoever walks at
	 * their side. Metres a second that it goes, and metres from those who stand in it to its own middle.
	 */
	carries?: { speed: number; ahead: number };
	/** It is heavy: how fast one walks with it, as a part of how fast one does else. */
	slows?: number;
	/** It is alive: it stands there on its own feet, goes by itself, and does what is asked of it (`act`). */
	lives?(asked: Readonly<Record<string, unknown>>): Creature;
	/** It is many who go about by themselves: a shot of it is of them, wherever they are by then, and goes along with them. */
	crowd?(asked: Readonly<Record<string, unknown>>): Crowd;
	/** Whoever has it has a hand free. */
	hand?: "one";
	/** One hand has it at the end of a hanging arm, as a hammer, and not before them, as a cup. */
	hangs?: true;
	/** One can have it on. */
	wears?: Worn;
	/** One can sit on it; nothing, if it is too high for that as it is asked for. */
	sits?(asked: Readonly<Record<string, unknown>>): Perch | undefined;
	/** Metres that it stands out of the water as it floats. */
	rises?(asked: Readonly<Record<string, unknown>>): number;
	/** Metres across it, with its sail and its oars. */
	spans?(asked: Readonly<Record<string, unknown>>): number;
	/** It has a top that one can wipe. */
	wiped?: true;
	/** It is open from above, and long things go into it. */
	hollow?: true;
	/** Whether there is something for a hand to do with it as it runs (`handle`). */
	handled?(asked: Readonly<Record<string, unknown>>): boolean;
	/** Nobody moves it, and another thing at the same mark lies on it: how high its top is, and how much room there is. */
	bears?(asked: Readonly<Record<string, unknown>>): Tabletop;
	/** It is a part of a stage (`fixtures`), and nothing that a work brings. */
	built?: true;
	/** It hangs on a wall, as it is asked for: metres from the floor to its foot; nothing, if it stands. */
	hung?(asked: Readonly<Record<string, unknown>>): number | undefined;
	/** Whether it may be before a window: as soon as beside it, as a curtain is, or where there is no room there. */
	covers?(asked: Readonly<Record<string, unknown>>): Covers | undefined;
	/** What can be done with it: by whoever holds it, or, if it can be turned or drawn, where it stands. */
	uses?: readonly Use[];
	/** What there is to be seen of it that changes, if anything: as it is to begin with, and otherwise. */
	states?: readonly [State, State];
	/** What may be asked of one, if there is anything to choose. */
	values?: WordedValues;
	/**
	 * How much room one takes, as far to one side of its middle as to the other, and how much there is in it once it is
	 * open: for whatever is asked, however wrong. `ahead`: metres that this middle is before the place where the thing is
	 * put, as it looks, if it is not over that. `solid`: it is as large as a car or larger and there is no room in it, so
	 * that it is seen from outside of that. `full`: nobody stands in what it takes of the ground. `stands`: of one that
	 * stands out further before that middle than behind it, or the other way about, how deep it is in truth, and how far
	 * the middle of that is before the other: for whoever puts something right beside it.
	 */
	room?(asked: Readonly<Record<string, unknown>>): {
		size: Size;
		in?: Size;
		ahead?: number;
		solid?: true;
		full?: true;
		stands?: { deep: number; ahead: number };
	};
};

/** Where one sits on a thing: how high that is, and how far before its middle, for what is deep is sat on near its edge. */
export type Perch = {
	high: number;
	ahead: number;
	/** One has a wheel before one there, and can drive. */
	steers?: true;
	/** A blanket is over whoever is in it. */
	covers?: true;
};

/**
 * A top that something may lie on: how high it is, and how wide and how deep that may be at the most, in metres. (It may
 * stand out over the edge a little.)
 */
export type Tabletop = {
	high: number;
	wide: number;
	deep: number;
	/** Metres from where that lies to the nearer end of it. */
	aside: number;
	/** It goes down to the ground before whoever stands at it: no foot gets under it. */
	closed?: true;
	/** It is no furniture, but stands on a table itself, as a telephone does under its receiver. */
	small?: true;
};

/** Where one has a thing on: round the neck, over the head and before the face, in the hair, or at the side as a sword. */
export type Worn =
	| "neck"
	| "face"
	| "nose"
	| "hair"
	| "waist"
	| "quiver"
	| "noh"
	| "eyes"
	| "wrist"
	| "finger";
/**
 * What may be cast. `times`: seconds from when it begins to gather until it leaves whoever casts it, until it lands on what
 * is so many metres away, and until nothing is left of it; without these it is only held up, and never lands.
 */
export type SpellPlan = Version & {
	means: string;
	times(far?: number): { leaves: number; lands?: number; ends: number };
	/** Whoever it lands on may be a thing so many seconds later; without it, nobody is changed by it. */
	changes?: number;
	/** What may be asked of it, if there is anything to choose. */
	values?: Values;
};
/** All that there is to choose from. */
export type Registered = {
	stages: Readonly<Record<string, StagePlan>>;
	props: Readonly<Record<string, PropPlan>>;
	spells?: Readonly<Record<string, SpellPlan>>;
	/** Those who make people, if they are to be asked: `misasked` says what is wrong with what a script asks of a person. */
	people?: Version & {
		misasked(asked: Readonly<Record<string, unknown>>): Wrong[];
		/** Whether they are several times as large as others. */
		large?(asked: Readonly<Record<string, unknown>>): boolean;
	};
	/** What may be heard. Only what is there for it goes on all the time, and only music is played as such. */
	sounds?: Readonly<
		Record<string, { means: string; kind: "around" | "effect" | "music" }>
	>;
	/** Who may speak. */
	/** `former`: works that have one keep it, and to others it is not named. */
	voices?: Readonly<Record<string, { means: string; former?: true }>>;
};
/** Why something will not do, and what would. */
export type Wrong = { why: string; may?: string[] };

/** How somebody moves: it follows from how they are built. */
export type Body = {
	/** Metres a second at a walk, and how fast that is reached, in metres a second each second. */
	speed: number;
	quickening: number;
	/** Radians a second. */
	turning: number;
	/** Seconds to pick a thing up, to put it down, or to open it. */
	lifting: number;
	/** At what part of picking it up the hands have it, 0 to 1; put down, they let go as long before the end. */
	grasp: number;
	/** Seconds to hand a thing to somebody whom they face, or to take it from them. */
	handing: number;
	/** Metres from their shoulders to the middle of their palms, and from where they stand to the front of them, clothes and all. */
	reach: number;
	front: number;
	/** Metres from the ground to their eyes, as they stand; about as high as of most, if it is not said. */
	tall?: number;
	/** The ways in which they can bear their arms with nothing going into them or what they wear: all, if it is not said. */
	bears?: readonly Bearing[];
	/** They bat and kick with the left. */
	left?: true;
};

/** What `name` stands for, if it is one of the names given: never what every object has, such as `constructor`. */
export const own = <T>(
	names: Readonly<Record<string, T>>,
	name: string,
): T | undefined => (Object.hasOwn(names, name) ? names[name] : undefined);

/** The same where a script that has been checked names it. */
export function known<T>(
	names: Readonly<Record<string, T>>,
	name: string,
	what: string,
): T {
	const found = own(names, name);
	if (found === undefined) throw new RangeError(`no such ${what}: ${name}`);
	return found;
}
