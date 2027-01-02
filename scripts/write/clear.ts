/**
 * A work that has been written, looked at as it is drawn before anybody sees it: what goes through one another in it is put
 * apart where that can be done without another word of the writer, and what is left is told.
 */
import {
	check,
	cramped,
	edited,
	type Edit,
	type Played,
	type Registered,
	type StagePlan,
	type Work,
	withOwn,
} from "../../src/play";
import { HANDS_ON } from "../../src/play/uses";
import type { Clash } from "../play/clashes/look";
import type { Clashing, Looked } from "./clashing";
import { type Event, eventsOf, keptOf } from "./mend";
import { waysApart } from "./ways";

type Scene = Work["scenes"][number];
/** Metres that are to be seen as a fault: they are told in steps, and what is out after this one goes less deep. */
const DEEP = 0.031;
/** How often something is put elsewhere at the most, and how many ways are tried each time, all at once; and after how many milliseconds no more is tried: somebody waits. */
const [ROUNDS, TRIES, LONG] = [5, 18, 40_000] as const;
/** Of those so many are looked at to the end. */
const BEST = 3;
/** Metres that two may as well go into one another as that something more is changed. */
const CHANGED = 0.005;

/** What is done and leaves all where and as they were: a scene that goes on from it is the same without it. */
const PASSES: ReadonlySet<Event["do"]> = new Set([
	"say",
	"narrate",
	"look",
	"feel",
	"shot",
	"light",
	"gesture",
	"wait",
]);
/** How a scene is begun, and what is done in it that the next one goes on from. */
const leaves = ({ stage, begins, beats }: Scene) =>
	JSON.stringify([
		stage,
		begins,
		beats.flatMap(({ events }) =>
			events.filter((it) =>
				it.do === "cast" ? it.into !== undefined : !PASSES.has(it.do),
			),
		),
	]);

/** The scenes of a work that are not as they were, or in which something that they need is not. */
export function changedIn(work: Work, before: Work): string[] {
	const same = (a: unknown, b: unknown) =>
		JSON.stringify(a) === JSON.stringify(b);
	const parts = ({ cast, props }: Work) =>
		new Map([...cast, ...props].map((it) => [it.id, it]));
	const [now, then] = [parts(work), parts(before)];
	/** The scene before it leaves them otherwise than it did. */
	let other = false;
	return work.scenes.flatMap((scene) => {
		const old = before.scenes.find(({ id }) => id === scene.id);
		const follows = other && scene.begins === "as-left";
		other = follows || !old || leaves(scene) !== leaves(old);
		const text = JSON.stringify(scene);
		const others = [...now].some(
			([id, it]) => text.includes(`"${id}"`) && !same(it, then.get(id)),
		);
		const stage = !same(
			work.stages?.[scene.stage],
			before.stages?.[scene.stage],
		);
		return same(scene, old) && !others && !stage && !follows ? [] : [scene.id];
	});
}
/** Metres that a hand may be in whoever it is laid on; and in the edge of a table whoever bends over it for something. */
const [HANDS, EDGE] = [0.15, 0.15] as const;
/** The same of whoever works at somebody with both hands, as at their hair; and of whoever reaches into what stands open for what lies in it, past its sides. */
const [WORKS, INTO] = [0.2, 0.3] as const;
type Touch = { pair: string[]; most: number };
/** What an event has touch each other, or one alone touch whatever is there, and how deep that may be seen to go: two who have hold of each other touch, and so do hands and what they take or lay down. */
function touched(event: Event, inside: ReadonlyMap<string, string>): Touch[] {
	switch (event.do) {
		case "together":
			return [{ pair: [event.who, event.with], most: Infinity }];
		case "gesture":
			return event.to === undefined
				? []
				: [
						{
							pair: [event.who, event.to],
							most: HANDS_ON.has(event.how) ? WORKS : HANDS,
						},
					];
		case "give":
			return [{ pair: [event.who, event.to, event.what], most: HANDS }];
		case "open":
			return [{ pair: [event.who, event.what], most: HANDS }];
		case "pickUp":
		case "putDown":
			return [
				{ pair: [event.who, event.what], most: Infinity },
				{ pair: [event.who], most: EDGE },
				...(event.do === "pickUp" && inside.has(event.what)
					? [{ pair: [event.who, inside.get(event.what)!], most: INTO }]
					: []),
			];
		case "use":
			return [{ pair: [event.who], most: EDGE }];
		default:
			return [];
	}
}
/** What is to be seen of it, and has to do with what the work has brought: how a stage stands in itself is not for a work to say. */
const faulty = (all: readonly Clash[], { cast, props, scenes }: Work) => {
	const own = new Set([...cast, ...props].map(({ id }) => id));
	/** What lies in what, as any scene begins. */
	const inside = new Map(
		scenes.flatMap(({ begins }) =>
			begins === "as-left"
				? []
				: Object.entries(begins.at).filter(([, at]) =>
						props.some(({ id }) => id === at),
					),
		),
	);
	const meant = new Map(
		scenes.flatMap(({ beats }) =>
			beats.flatMap(({ events }) =>
				events.map((it) => [it.id, touched(it, inside)] as const),
			),
		),
	);
	return all.filter(
		({ shown, deep, one, other, during }) =>
			shown.length > 0 &&
			deep >= DEEP &&
			(own.has(one) || own.has(other)) &&
			!during
				.flatMap((id) => meant.get(id) ?? [])
				.some(
					({ pair, most }) =>
						deep <= most &&
						[one, other].filter((name) => pair.includes(name)).length >=
							Math.min(2, pair.length),
				),
	);
};
const pairOf = ({ scene, one, other }: Clash) =>
	[scene, ...[one, other].toSorted()].join(" ");
const depthOf = (all: readonly Clash[]) =>
	all.reduce((sum, { deep }) => sum + deep, 0);

/** What was found in a work: what is not to be, those pairs that were so before, and whether it could be looked at in time. */
export type Seen = {
	clashes: Clash[];
	had: ReadonlySet<string>;
	looked: boolean;
};
/** What of a new scene is not to be: and of one that was there, what was not so before. */
export async function clashesIn(
	work: Work,
	before: Work,
	clashing: Clashing,
	signal?: AbortSignal,
): Promise<Seen> {
	const none = { clashes: [], had: new Set<string>() };
	const scenes = changedIn(work, before);
	if (!scenes.length) return { ...none, looked: true };
	const found = await clashing(work, scenes, signal);
	if (!found) return { ...none, looked: false };
	const all = faulty(found, work);
	const old = [...new Set(all.map(({ scene }) => scene))].filter((id) =>
		before.scenes.some((it) => it.id === id),
	);
	if (!old.length) return { ...none, clashes: all, looked: true };
	const had = new Set(
		faulty((await clashing(before, old, signal)) ?? [], before).map(pairOf),
	);
	const clashes = all.filter((it) => !had.has(pairOf(it)));
	return { clashes, had, looked: true };
}

/** A crowd of fewer, side by side and in all: a half, or a quarter. */
function thinned(
	to: number,
	{ id, values = {} }: Work["props"][number],
	asked: Registered["props"][string]["values"] = {},
): Edit[] {
	const some = (name: "count" | "columns") => {
		const { usual } = asked[name] ?? {};
		return Math.ceil(Number(values[name] ?? usual) * to);
	};
	if (!asked.count || !asked.columns || some("count") < 2) return [];
	const fewer = { count: some("count"), columns: some("columns") };
	return [{ op: "change", id, set: { values: { ...values, ...fewer } } }];
}

/** Somebody without what the costume has them carry on their back, if nobody has asked for that: it goes through what they lean on. */
function unladen({ id, person }: Work["cast"][number]): Edit[] {
	const wear = (person.wear ?? {}) as Readonly<Record<string, unknown>>;
	if (wear.slung !== undefined) return [];
	const without = { ...person, wear: { ...wear, slung: "none" } };
	return [{ op: "change", id, set: { person: without } }];
}

/** Metres that somebody is further off than they have to be, and within how many of a spot they are at it. */
const [OVER, NEAR] = [0.03, 0.9] as const;
/** The room that a work puts together with more of it for whoever goes into what stands there: they are broad, or wear much. */
function roomier(
	{ stages = {} }: Work,
	{ stage: name, begins, beats }: Scene,
	who: string,
	{ deep, place }: Clash,
	marks: StagePlan["marks"],
): Edit[] {
	const stage = stages[name];
	if (!stage?.set) return [];
	const goes = new Set([
		...(begins === "as-left" ? [] : [begins.at[who]]),
		...beats.flatMap(({ events }) =>
			events.flatMap((it) =>
				it.do === "walk" && it.who === who ? [it.to] : [],
			),
		),
	]);
	const far = (id: string) => {
		const [x, z] = marks[id]?.at ?? [Infinity, Infinity];
		return Math.hypot(x - place[0], z - place[2]);
	};
	const near = stage.set.spots.filter(
		({ id }) => goes.has(id) && far(id) < NEAR,
	);
	if (!near.length) return [];
	const spots = stage.set.spots.map((it) =>
		near.includes(it)
			? {
					...it,
					room: Math.min(
						0.3,
						Math.round(((it.room ?? 0) + deep + OVER) * 100) / 100,
					),
				}
			: it,
	);
	const own = { ...stage, set: { ...stage.set, spots } };
	return [{ op: "change", set: { stages: { ...stages, [name]: own } } }];
}
/** So many signs are left out at once at the most. */
const SIGNS = 3;
/** What somebody does without having to, as their arm goes into something: they do not do that, as it goes in deepest or at all; and if they walk beside somebody they go by themselves. */
function stiller(
	work: Work,
	before: Work | undefined,
	who: string,
	{ during, often }: Clash,
): Edit[][] {
	const had = new Set(before && eventsOf(before).map(({ id }) => id));
	const own = eventsOf(work).filter(
		(it) => "who" in it && it.who === who && !had.has(it.id),
	);
	const signs = own.flatMap(({ do: kind, id }): (Edit & { id: string })[] =>
		kind === "gesture" && often.includes(id) ? [{ op: "remove", id }] : [],
	);
	return [
		...signs.filter(({ id }) => during.includes(id)).map((it) => [it]),
		...(signs.length > 1 && signs.length <= SIGNS ? [signs] : []),
		...own.flatMap((it): Edit[][] =>
			it.do === "walk" && it.beside !== undefined && during.includes(it.id)
				? [[{ op: "change", id: it.id, set: { beside: null } }]]
				: [],
		),
	];
}
/** Somebody is further from what they go into, does less, carries nothing or is fewer: what is known to help, before what might. */
function known(
	work: Work,
	before: Work | undefined,
	what: string,
	clash: Clash,
	registered: Registered,
): Edit[][] {
	const thing = work.props.find((it) => it.id === what);
	const who = work.cast.find((it) => it.id === what);
	const at = work.scenes.findIndex(({ id }) => id === clash.scene);
	const from = work.scenes.findLastIndex(
		({ begins }, i) => i <= at && begins !== "as-left",
	);
	const scene = {
		...work.scenes[Math.max(0, from)]!,
		beats: work.scenes
			.slice(Math.max(0, from), at + 1)
			.flatMap(({ beats }) => beats),
	};
	const { marks } = withOwn(work, registered).stages[scene.stage]!;
	if (thing)
		// (A crowd that was there before is as large as somebody wanted it; and what lies at a spot is as large as it is.)
		return before?.props.some((it) => it.id === what)
			? []
			: [
					...[0.5, 0.25].map((to) =>
						thinned(to, thing, registered.props[thing.prop]?.values),
					),
					...(at < 0 ? [] : [roomier(work, scene, what, clash, marks)]),
				];
	if (!who || at < 0) return [];
	return [
		...stiller(work, before, what, clash),
		roomier(work, scene, what, clash, marks),
		unladen(who),
	];
}

/** Those that two who go through one another have to do with: they, and whoever has one of them in hand or does something with it then. */
function aboutOf(
	{ scenes, cast, props }: Work,
	{ scene: id, one, other, during }: Clash,
): string[] {
	const scene = scenes.find((it) => it.id === id)!;
	const own = new Set([...cast, ...props].map((it) => it.id));
	const two = [one, other].filter((it) => own.has(it));
	const things = two.filter((it) => props.some(({ id }) => id === it));
	const people = new Set(cast.map((it) => it.id));
	const text = (event: Event) => JSON.stringify(event);
	const by = things.flatMap((it) => [
		...(scene.begins === "as-left" ? [] : [scene.begins.at[it] ?? ""]),
		...scene.beats.flatMap(({ events }) =>
			events.flatMap((event) =>
				"who" in event &&
				(during.includes(event.id) || event.do === "pickUp") &&
				text(event).includes(`"${it}"`)
					? [event.who ?? ""]
					: [],
			),
		),
	]);
	// (And what of the set it is.)
	return [
		...new Set([...two, ...by.filter((it) => people.has(it)), one, other]),
	];
}

/** When two are seen to go through one another: as it is worst, and as it begins and ends. */
const momentsOf = ({ worst, shown }: Clash) => [
	...new Set([shown[0] ?? worst, worst, shown.at(-1) ?? worst]),
];
type Apart = { work: Work; edits: Edit[]; left: Clash[] };
type Try = Looked & { edits: Edit[]; cost: number };
/** Puts apart what goes through one another: of all small changes about the two that go in deepest the one is taken that leaves the least of that, and so on with the next. What is left is told, and what is no longer done. */
export async function putApart(
	work: Work,
	found: readonly Clash[],
	registered: Registered,
	clashing: Clashing,
	{
		signal,
		played,
		before,
		had = new Set(),
	}: {
		signal?: AbortSignal | undefined;
		played?: Played;
		/** The work as it was: what was done in it is not left out. */
		before?: Work;
		/** Pairs that went through one another in it already. */
		had?: ReadonlySet<string>;
	} = {},
): Promise<Apart & { gone: Event[] }> {
	let now: Apart = { work, edits: [], left: [...found] };
	/** (What would find no room any more is no way out either.) */
	const wrongIn = (one: Work) =>
		check(one, registered).faults.length + cramped(one, registered).length;
	const wrong = wrongIn(work);
	const keeps = keptOf(before, work);
	const from = performance.now();
	/** What nothing helps against. */
	const stuck = new Set<string>();
	for (let i = 0; i < ROUNDS; i++) {
		if (performance.now() - from > LONG) break;
		const [worst] = now.left
			.filter((it) => !stuck.has(pairOf(it)))
			.toSorted((a, b) => b.deep - a.deep);
		if (!worst) break;
		const { work: here, left, edits } = now;
		const about = aboutOf(here, worst);
		const ways = [
			...about.flatMap((it) =>
				known(here, before, it, worst, registered).map((edits) => [
					{ edits, cost: 1 },
				]),
			),
			// (What was there before is not moved about for what is new.)
			...waysApart(
				here,
				{ scene: worst.scene, about, during: worst.often },
				registered,
			).map((all) => all.filter(({ edits }) => edits.every(keeps))),
		];
		const tries: Try[] = [];
		// (One of each kind before another of any: what helps against one thing seldom does against the next.)
		for (let k = 0; ways.some((it) => it.length > k); k++)
			for (const { edits, cost } of ways.flatMap((it) => it[k] ?? [])) {
				if (tries.length >= TRIES) break;
				if (!edits.length) continue;
				const done = edited(here, edits, registered, played);
				if (!done.work || wrongIn(done.work) > wrong) continue;
				// (A room, a crowd and somebody's clothes are the same in other scenes.)
				const scenes = changedIn(done.work, here);
				if (scenes.length)
					tries.push({ work: done.work, edits: done.edits, scenes, cost });
			}
		/** What is left after each of them, the best first. */
		const judged = async (all: readonly Try[], at?: readonly number[]) => {
			const seen = clashing.each
				? await clashing.each(
						all.map((it) => (at ? { ...it, at } : it)),
						signal,
					)
				: await Promise.all(
						all.map(({ work, scenes }) => clashing(work, scenes, signal)),
					);
			return all
				.flatMap((one, k): (Try & { left: Clash[]; bad: number })[] => {
					const found = seen[k];
					if (!found) return [];
					const own = faulty(found, one.work);
					const after = [
						...left.filter((it) => !one.scenes.includes(it.scene)),
						...own.filter((it) => !had.has(pairOf(it))),
					];
					const bad = depthOf(after) + one.cost * CHANGED;
					return depthOf(after) < depthOf(left)
						? [{ ...one, left: after, bad }]
						: [];
				})
				.toSorted((p, q) => p.bad - q.bad);
		};
		// (To look at all of each takes long: that is done with those that seem best.)
		const few = clashing.each
			? (await judged(tries, momentsOf(worst))).slice(0, BEST)
			: tries;
		const [found] = few.length ? await judged(few) : [];
		const best = found && {
			work: found.work,
			edits: [...edits, ...found.edits],
			left: found.left,
		};
		if (best) now = best;
		else stuck.add(pairOf(worst));
	}
	const still = new Set(eventsOf(now.work).map(({ id }) => id));
	const gone = eventsOf(work).filter(({ id }) => !still.has(id));
	const { edits, left } = now;
	return { work: now.work, edits, left, gone };
}

/** What is left, for whoever writes to put it right. */
export function toldTo(left: readonly Clash[], work: Work): string {
	const events = new Map(
		work.scenes.flatMap(({ beats }) =>
			beats.flatMap(({ events }) => events.map((it) => [it.id, it] as const)),
		),
	);
	return left
		.map(({ scene: id, one, other, deep, way, during }) => {
			const { begins } = work.scenes.find((it) => it.id === id)!;
			const at = begins === "as-left" ? {} : begins.at;
			const where = [one, other]
				.filter((it) => at[it])
				.map((it) => `${it} begins at ${at[it]}`);
			const by = `${way ? "" : "more than "}${Math.round(deep * 100)} cm`;
			const done = during
				.map((it) => events.get(it))
				.filter((it) => it && it.do !== "shot")
				.map((it) => JSON.stringify(it).slice(0, 200));
			return `- in the scene ${id}: ${one} goes ${by} into ${other}${where.length ? ` (${where.join(", ")})` : ""}${done.length ? `, while this is done: ${done.join(", ")}` : ""}`;
		})
		.join("\n");
}
/** And for whoever has asked for the work. */
export function toldOf(left: readonly Clash[], work: Work): string[] {
	const named = (id: string) =>
		[...work.cast, ...work.props].find((it) => it.id === id)?.name ??
		(id.startsWith("room:") ? "部屋の家具" : "置いてある物");
	const pairs = left.map(({ one, other }) => `${named(one)}と${named(other)}`);
	const own = [...new Set(pairs)].slice(0, 3);
	return own.length ? [`${own.join("、")}が重なって見える所が残りました`] : [];
}
