/**
 * What might put right what cannot be done in a work: small changes about the place where it is, whatever is wrong there.
 * Nothing here knows whether one of them helps, or asks what kind of fault it is: that is for the check to say, which is
 * asked of each (./mend.ts). So a slip that nobody has thought of is put right as well as one that is well known.
 */
import {
	type Edit,
	type Fault,
	type Registered,
	type Spot,
	type StagePlan,
	type Work,
	withOwn,
} from "../../src/play";
import { own } from "../../src/play/registered";

type Scene = Work["scenes"][number];
type Beat = Scene["beats"][number];
type Event = Beat["events"][number];
/** Something that might help, and how much of what was written it leaves otherwise: 1 is a thing that nobody minds. */
export type Way = {
	edits: Edit[];
	cost: number;
	/** It is a guess at what was meant: it will do if none of the other guesses does. */
	guess?: true;
	/** The check itself says that it would help: it may be done to what was there before, too. */
	told?: true;
};

/** What of an event names something, and what it is done to or where. */
const NAMES = [
	"to",
	"on",
	"at",
	"what",
	"with",
	"who",
	"beside",
	"shot",
] as const;
const naming = (event: Event) =>
	event as unknown as Partial<Record<(typeof NAMES)[number], string>>;
/** So many marks are tried for one, the nearest first. */
const MARKS = 8;
/** So much rather something is done while something else is. */
const DURING = 0.02;
/** As of two names so much is the same at the least, the one is taken for the other. */
const ALIKE = 0.5;

/** How much two names have in common, from 0 to 1: their pairs of letters, in whatever order. */
function alike(a: string, b: string): number {
	const pairs = (name: string) => {
		const all = `-${name}-`;
		return new Set(
			Array.from({ length: all.length - 1 }, (_, i) => all.slice(i, i + 2)),
		);
	};
	const [one, other] = [pairs(a), pairs(b)];
	const both = [...one].filter((it) => other.has(it)).length;
	return (2 * both) / (one.size + other.size);
}

/** The marks of a stage from the nearest to some place to the furthest. */
function marksFrom(
	{ marks, places = {} }: StagePlan,
	from: string | undefined,
) {
	const at = (name: string): Spot | undefined =>
		own(marks, name)?.at ?? own(places, name)?.at;
	const here = from === undefined ? undefined : at(from);
	const names = Object.keys(marks);
	if (!here) return names;
	const far = (name: string) =>
		Math.hypot(marks[name]!.at[0] - here[0], marks[name]!.at[1] - here[1]);
	return names
		.filter((name) => name !== from)
		.toSorted((a, b) => far(a) - far(b));
}

/** Where a fault is: its scene, and its beat and event, if it is about one. */
function whereIs({ scenes }: Work, of: string | undefined) {
	for (const scene of scenes) {
		if (scene.id === of) return { scene };
		for (const [b, beat] of scene.beats.entries()) {
			if (beat.id === of) return { scene, beat, b };
			const event = beat.events.find(({ id }) => id === of);
			if (event) return { scene, beat, b, event };
		}
	}
	return undefined;
}

/**
 * Another name for one that there is not, or that will not do: those that would, if they are much like it.
 * (Of what is not there at all, nothing says that it is the one thing that is: a moon is no peach.)
 */
function renamed({ kind, may = [], names }: Fault, event: Event): Way[] {
	return NAMES.flatMap((key) => {
		const had = naming(event)[key];
		if (had === undefined || !names.includes(had)) return [];
		return may
			.map((name) => ({ name, like: alike(had, name) }))
			.filter(
				({ like }) => like >= ALIKE || (may.length === 1 && kind !== "missing"),
			)
			.toSorted((a, b) => b.like - a.like)
			.slice(0, 4)
			.map(({ name, like }) => ({
				edits: [{ op: "change" as const, id: event.id, set: { [key]: name } }],
				cost: 2 - like,
			}));
	});
}

/** What else of the scene could be meant, if what is named there cannot be: that is plain only if there is but one. */
function meant(
	{ kind, names, may = [] }: Fault,
	event: Event,
	{ begins, beats }: Scene,
	stage: StagePlan,
	known: ReadonlySet<string>,
): Way[] {
	const guessed = (key: (typeof NAMES)[number], name: string): Way => ({
		edits: [{ op: "change", id: event.id, set: { [key]: name } }],
		cost: 2.5,
		guess: true,
	});
	// (A spot that is named for its seat, or a top for its table: it is there, but is another kind of thing.)
	if (kind === "missing")
		return NAMES.flatMap((key) => {
			const had = naming(event)[key];
			if (had === undefined || !names.includes(had) || !known.has(had))
				return [];
			return may.map((name) => guessed(key, name));
		});
	const text = JSON.stringify(beats);
	const all = [
		...(begins === "as-left" ? [] : Object.keys(begins.at)),
		...Object.keys(stage.fixtures ?? {}).filter((it) =>
			text.includes(`"${it}"`),
		),
	];
	return (["on", "what", "to", "at"] as const).flatMap((key) => {
		const had = naming(event)[key];
		// (Of whom or what nothing is said that can be: what there is of such a kind is told by its name.)
		if (had === undefined || !(names.includes(had) || key === "on")) return [];
		return all
			.filter((it) => it !== had && it !== naming(event).who)
			.map((name) => guessed(key, name));
	});
}

/** It is done without what is said besides of whom or what it is done to, or where. */
const without = (event: Event): Way[] =>
	(["on", "at", "with", "beside"] as const)
		.filter((key) => naming(event)[key] !== undefined)
		.map((key) => ({
			edits: [{ op: "change", id: event.id, set: { [key]: null } }],
			cost: 2.3,
		}));

/** All that has a name where a scene is played. */
const knownIn = ({ cast, props }: Work, stage: StagePlan) =>
	new Set([
		...[...cast, ...props].map(({ id }) => id),
		...[
			stage.marks,
			stage.places,
			stage.seats,
			stage.fixtures,
			stage.shots,
		].flatMap((all) => Object.keys(all ?? {})),
	]);

/** An event in a beat of its own, before or after the one that it is in; or in one that is next to it. */
function apart(
	{ beats, id }: Scene,
	beat: Beat,
	b: number,
	event: Event,
): Way[] {
	if (beat.events.length < 2) return [];
	const again = (place: "first" | { after: string }): Edit[] => [
		{ op: "move", id: event.id, to: id, place },
	];
	const before = beats[b - 1];
	const after = beats[b + 1];
	const into = (to: Beat): Edit[] => [{ op: "move", id: event.id, to: to.id }];
	return [
		{ edits: again({ after: beat.id }), cost: 1 },
		{ edits: again(before ? { after: before.id } : "first"), cost: 1.2 },
		...(after ? [{ edits: into(after), cost: 1.1 }] : []),
		...(before ? [{ edits: into(before), cost: 1.3 }] : []),
	];
}

/** Something that is done before it, so that it can be done: whoever is in it gets up, lays down what they hold, takes what they need, goes there, or opens what it is in. */
function prepared(
	work: Work,
	{ beats, id }: Scene,
	b: number,
	event: Event,
	marks: readonly string[],
): Way[] {
	const before = beats[b - 1];
	const named = NAMES.flatMap((key) => {
		const name = naming(event)[key];
		return name === undefined ? [] : [name];
	});
	const people = named.filter((it) => work.cast.some(({ id }) => id === it));
	const text = JSON.stringify(beats);
	const things = work.props
		.map(({ id }) => id)
		.filter((it) => named.includes(it) || text.includes(`"${it}"`));
	/** As what is said before it is said, if they are not busy then, so that nobody waits for it; or in a beat of its own. */
	const first = (event: object, cost: number): Way[] => [
		...(before
			? [
					{
						edits: [{ op: "addEvent", to: before.id, event } as Edit],
						cost: cost - DURING,
					},
				]
			: []),
		{
			edits: [
				{
					op: "addBeat",
					to: id,
					beat: { events: [event] },
					place: before ? { after: before.id } : "first",
				} as Edit,
			],
			cost,
		},
	];
	const needed = things.filter((it) => named.includes(it));
	return people.flatMap((who): Way[] => [
		...first({ do: "stand", who }, 1.5),
		...needed.flatMap((what) => first({ do: "pickUp", who, what }, 1.5)),
		...needed.flatMap((what) => first({ do: "open", who, what }, 2.2)),
		...things.flatMap((what) => first({ do: "putDown", who, what }, 1.8)),
		...marks
			.slice(0, MARKS)
			.flatMap((to, i) => first({ do: "walk", who, to }, 1.6 + i * 0.05)),
	]);
}

/** It is done elsewhere: at another mark, the nearest first. */
function elsewhere(
	event: Event,
	stage: StagePlan,
	from: string | undefined,
): Way[] {
	const all = [...marksFrom(stage, from), ...Object.keys(stage.places ?? {})];
	return (["to", "at", "on"] as const).flatMap((key) => {
		const had = naming(event)[key];
		const place = (name: string) =>
			own(stage.marks, name) ?? own(stage.places ?? {}, name);
		if (had === undefined || !place(had)) return [];
		const near = marksFrom(stage, had);
		const names = [
			...near.slice(0, MARKS),
			...all.filter((it) => !own(stage.marks, it)).slice(0, MARKS),
		];
		return names.map((name, i) => ({
			edits: [{ op: "change" as const, id: event.id, set: { [key]: name } }],
			cost: 2 + i * 0.05,
		}));
	});
}

/** Whoever or whatever it is about begins at another mark, or is in the scene at all. */
function begun(
	work: Work,
	{ begins, id }: Scene,
	stage: StagePlan,
	names: readonly string[],
): Way[] {
	if (begins === "as-left") return [];
	const all = [...work.cast, ...work.props].map(({ id }) => id);
	const about = [
		...new Set(
			names.flatMap((it) =>
				all.includes(it)
					? [it]
					: // (A mark: whoever is at it.)
						Object.keys(begins.at).filter((one) => begins.at[one] === it),
			),
		),
	];
	return about.flatMap((one) => {
		const from = begins.at[one];
		const places = work.cast.some(({ id }) => id === one)
			? []
			: [...Object.keys(stage.places ?? {}), ...work.cast.map(({ id }) => id)];
		return [...marksFrom(stage, from).slice(0, MARKS), ...places]
			.filter((to) => to !== from)
			.slice(0, 2 * MARKS)
			.map((to, i) => ({
				edits: [
					{
						op: "change" as const,
						id,
						set: { begins: { ...begins, at: { ...begins.at, [one]: to } } },
					},
				],
				cost: (from === undefined ? 1.5 : 2.4) + i * 0.05,
			}));
	});
}

/** A thing as such things are, in one of the values that were asked of it: it is too large for something, mostly. */
const usual = ({ props }: Work, names: readonly string[]): Way[] =>
	props
		.filter(({ id }) => names.includes(id))
		.flatMap(({ id, values = {} }) => {
			const without = (key: string) =>
				Object.fromEntries(Object.entries(values).filter(([it]) => it !== key));
			const numbers = Object.keys(values).filter(
				(key) => typeof values[key] === "number",
			);
			const one = numbers.map((key) => without(key));
			const all = Object.fromEntries(
				Object.entries(values).filter(([key]) => !numbers.includes(key)),
			);
			return [...one, ...(numbers.length > 1 ? [all] : [])].map((set, i) => ({
				edits: [{ op: "change" as const, id, set: { values: set } }],
				cost: i < one.length ? 1.3 : 1.6,
			}));
		});

const [SIDES, GAPS] = [
	["front", "back", "left", "right"],
	["touching", "near", "steps", "far"],
] as const;
/** In what a work puts together, something that it is about stands nearer to what it is beside, further from it, on another of its sides or in another part. */
function laidOut(
	{ stages = {} }: Work,
	{ stage: name }: { stage: string },
	names: readonly string[],
): Way[] {
	const stage = own(stages, name);
	if (!stage?.set) return [];
	const { set } = stage;
	const changed = (
		kind: "things" | "spots",
		id: string,
		at: object,
	): Edit[] => [
		{
			op: "change",
			set: {
				stages: {
					...stages,
					[name]: {
						...stage,
						set: {
							...set,
							[kind]: set[kind].map((it) =>
								it.id === id ? { ...it, at: { ...it.at, ...at } } : it,
							),
						},
					},
				},
			},
		},
	];
	return (["spots", "things"] as const).flatMap((kind) =>
		[...set[kind]]
			.filter(({ id }) => names.includes(id))
			.flatMap(({ id, at }): Way[] => {
				if (!("of" in at)) return [];
				const now = GAPS.indexOf(at.gap ?? "near");
				return [
					...GAPS.map((gap, i) => ({
						edits: changed(kind, id, { gap }),
						cost: 1.8 + Math.abs(i - now) * 0.1,
					})).filter((_, i) => i !== now),
					...SIDES.filter((side) => side !== at.side).map((side) => ({
						edits: changed(kind, id, { side }),
						cost: 2.6,
					})),
				];
			}),
	);
}

/** All that might help with a fault, what changes least first. */
export function waysOut(
	work: Work,
	fault: Fault,
	registered: Registered,
): Way[] {
	const { of, names, fix } = fault;
	const helped: Way[] = fix ? [{ edits: fix, cost: 0.5, told: true }] : [];
	const where = whereIs(work, of);
	// (A stage of the work's own: what is told of it names what stands there.)
	if (!where)
		return [
			...helped,
			...(own(work.stages ?? {}, of ?? "")
				? laidOut(work, { stage: of! }, names)
				: []),
		];
	const { scene, beat, b, event } = where;
	const stage = own(withOwn(work, registered).stages, scene.stage);
	if (!stage) return helped;
	const ways = [
		...helped,
		...begun(work, scene, stage, names),
		...usual(work, names),
	];
	if (event) {
		const from = names.find((it) => own(stage.marks, it));
		const marks = marksFrom(stage, from);
		const about = [
			...names,
			...NAMES.flatMap((key) => naming(event)[key] ?? []),
		];
		ways.push(
			...renamed(fault, event),
			...meant(fault, event, scene, stage, knownIn(work, stage)),
			...without(event),
			...apart(scene, beat, b, event),
			...prepared(work, scene, b, event, marks),
			...elsewhere(event, stage, from),
			...laidOut(work, scene, about),
		);
	} else ways.push(...laidOut(work, scene, names));
	return ways.toSorted((p, q) => p.cost - q.cost);
}

/** What nobody moves for: it may as well be done where it is. */
const STILL: ReadonlySet<Event["do"]> = new Set([
	"say",
	"narrate",
	"feel",
	"shot",
	"light",
	"wait",
	"cast",
]);
/**
 * All that might keep two apart that go through one another in a scene, by what is changed, and of each what changes least first. `about`: who and what
 * has to do with that, the two and whoever has one of them in hand; `during`: what is done then, by its ids.
 */
export function waysApart(
	work: Work,
	{
		scene: id,
		about,
		during,
	}: {
		scene: string;
		about: readonly string[];
		during: readonly string[];
	},
	registered: Registered,
): Way[][] {
	const at = work.scenes.findIndex((it) => it.id === id);
	const scene = work.scenes[at];
	const stage = scene && own(withOwn(work, registered).stages, scene.stage);
	if (!scene || !stage) return [];
	// (Where they are put was said as the first of those scenes began that go on one from the other.)
	const from = work.scenes.findLastIndex(
		({ begins }, i) => i <= at && begins !== "as-left",
	);
	const opening = work.scenes[Math.max(0, from)]!;
	const marks = new Set(
		about.flatMap((it) =>
			opening.begins === "as-left" ? [] : (opening.begins.at[it] ?? []),
		),
	);
	const done = work.scenes
		.slice(Math.max(0, from), at + 1)
		.flatMap((one) =>
			one.beats.flatMap((beat, b) =>
				beat.events.map((event) => ({ one, beat, b, event })),
			),
		);
	const walks = done.filter(
		({ event }) => event.do === "walk" && about.includes(event.who),
	);
	for (const { event } of walks) marks.add(naming(event).to!);
	return [
		...about.map((it) => begun(work, opening, stage, [it])),
		walks.flatMap(({ event }) => elsewhere(event, stage, undefined)),
		done.flatMap(({ one, beat, b, event }) =>
			during.includes(event.id) &&
			!STILL.has(event.do) &&
			NAMES.some((key) => about.includes(naming(event)[key] ?? ""))
				? apart(one, beat, b, event)
				: [],
		),
		usual(work, about),
		laidOut(work, scene, [...about, ...marks]),
	].map((ways) => ways.toSorted((p, q) => p.cost - q.cost));
}

/** What one gets on with while somebody speaks, whoever it is. */
const AMID: ReadonlySet<Event["do"]> = new Set([
	"walk",
	"sit",
	"stand",
	"pickUp",
	"putDown",
	"give",
	"drift",
]);
const VOICES: ReadonlySet<Event["do"]> = new Set(["say", "narrate"]);
/**
 * All that might have somebody heard where nobody is for long, in these beats, one after the other: what is done then is done
 * already while the last words before it are spoken, or the next are spoken meanwhile. All is said in its order, word for word.
 */
export function waysHeard(work: Work, silent: readonly string[]): Way[] {
	return work.scenes
		.flatMap(({ beats }) =>
			beats.flatMap((beat, b): Way[] => {
				if (!silent.includes(beat.id)) return [];
				const [before, after] = [beats[b - 1], beats[b + 1]];
				const into = (to: Beat, events: readonly Event[]): Edit[] =>
					events.map(({ id }) => ({ op: "move", id, to: to.id }));
				const acts = beat.events.filter(
					({ do: kind }) => !VOICES.has(kind) && kind !== "wait",
				);
				const amid = acts.every(
					({ do: kind }) => AMID.has(kind) || STILL.has(kind),
				);
				const spoken = before?.events.some((it) => VOICES.has(it.do));
				// (What one is to see happen is not told of before it does.)
				const next = after?.events.find((it) => VOICES.has(it.do));
				return [
					...(before && spoken
						? [
								...(beat.events.length > 1
									? acts
											.filter((it) => !STILL.has(it.do))
											.map((it) => ({
												edits: into(before, [it]),
												cost: AMID.has(it.do) ? 1 : 1.6,
											}))
									: []),
								{ edits: into(before, beat.events), cost: amid ? 1.1 : 1.7 },
							]
						: []),
					...(after && next && (amid || next.do === "narrate")
						? [
								{ edits: into(beat, [next]), cost: amid ? 1.2 : 1.8 },
								{ edits: into(beat, after.events), cost: amid ? 1.3 : 1.9 },
							]
						: []),
					...acts.flatMap((it) =>
						it.do === "walk" && it.pace === undefined
							? [
									{
										edits: [
											{
												op: "change" as const,
												id: it.id,
												set: { pace: "fast" },
											},
										],
										cost: 2.2,
									},
								]
							: [],
					),
				];
			}),
		)
		.toSorted((p, q) => p.cost - q.cost);
}
