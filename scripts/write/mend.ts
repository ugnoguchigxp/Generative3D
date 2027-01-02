/**
 * What is wrong with a work that has been written, put right without another word of the writer: by whichever of many small
 * changes (./ways.ts) leaves the least wrong, and else without what cannot be done. Somebody waits, and to ask again takes as long as the first time.
 */
import { copiesIn } from "../../src/algorithms/rooms/copies";
import {
	type Edit,
	edited,
	type Fault,
	partsOf,
	type Played,
	type Registered,
	type Work,
} from "../../src/play";
import { deeds } from "../play/japanese";
import { waysOut } from "./ways";

export type Event = Work["scenes"][number]["beats"][number]["events"][number];
export const eventsOf = ({ scenes }: Work): Event[] =>
	scenes.flatMap(({ beats }) => beats.flatMap(({ events }) => events));
/** What a story is as well told without. */
const SPARE: ReadonlySet<Event["do"]> = new Set([
	"gesture",
	"shot",
	"look",
	"feel",
	"wait",
	"light",
]);
/** What of that nobody misses: they are not told of it. */
const QUIET: ReadonlySet<Event["do"]> = new Set([
	"shot",
	"look",
	"feel",
	"wait",
]);
/** What it is not told without. */
const TOLD: ReadonlySet<Event["do"]> = new Set(["say", "narrate"]);
/** How much is left out at the most, of what is spare and of anything; and how often something is put right. */
const [FEW, MANY, TIMES] = [4, 12, 16] as const;
/** What is spare is left out rather than that more than so much is changed for it; what a change counts as against a fault that is left; and after how many milliseconds no more are tried: somebody waits. */
const [LEAVES, COST, LONG] = [1.4, 0.3, 6_000] as const;

export type Mended = {
	work: Work;
	edits: Edit[];
	/** What is no longer done, though somebody might have asked for it. */
	gone: Event[];
};
/**
 * The same work with nothing wrong in it, if there is a way to that. `all`: whatever cannot be done is left out; without
 * it only what is spare is, and whoever has written it is asked for the rest. Nothing is left out that was in the work
 * `before`: that is not what was asked for.
 */
export function mended(
	work: Work,
	faultsIn: (work: Work) => readonly Fault[],
	registered: Registered,
	{
		before,
		all = false,
		played,
	}: { before: Work; all?: boolean; played?: Played | undefined },
): Mended | undefined {
	const had = new Set(eventsOf(before).map(({ id }) => id));
	const until = performance.now() + LONG;
	let now: Mended = { work, edits: [], gone: [] };
	let less = 0;
	for (let i = 0; i <= TIMES; i++) {
		const faults = faultsIn(now.work);
		const [first] = faults;
		if (!first) return now;
		const event = eventsOf(now.work).find(({ id }) => id === first.of);
		const spare = !!event && SPARE.has(event.do) && !had.has(event.id);
		const best = bestOf(now.work, faults, faultsIn, registered, {
			// (What is spare is as well left out as anything that makes more of it.)
			most: spare && less < FEW ? LEAVES : Infinity,
			before,
			played,
			until,
		});
		if (best) {
			// (Else what is taken out was so already: they stand, or have it in their hand.)
			const still = new Set(eventsOf(best.work).map(({ id }) => id));
			const lost =
				event && first.kind === "noPocket" && !still.has(event.id)
					? [event]
					: [];
			now = {
				work: best.work,
				edits: [...now.edits, ...best.edits],
				gone: [...now.gone, ...lost],
			};
			continue;
		}
		if (!event || TOLD.has(event.do) || had.has(event.id)) return undefined;
		if (++less > (all ? MANY : FEW)) return undefined;
		if (!spare && !all) return undefined;
		const left = edited(
			now.work,
			[{ op: "remove", id: event.id }],
			registered,
			played,
		);
		if (!left.work) return undefined;
		now = {
			work: left.work,
			edits: [...now.edits, ...left.edits],
			gone: QUIET.has(event.do) ? now.gone : [...now.gone, event],
		};
	}
	return undefined;
}

/** What was there `before` is not the writer's slip: whether an edit of the `work` leaves it as it is. */
export function keptOf(before: Work | undefined, work: Work) {
	const had = new Set(
		before ? [...partsOf(before)].map(({ it }) => it.id) : [],
	);
	const stages = Object.entries(before?.stages ?? {});
	return (one: Edit): boolean =>
		"id" in one && one.id !== undefined
			? !had.has(one.id)
			: one.op !== "change" ||
				stages.every(([name, it]) => {
					const now = work.stages?.[name];
					const next = (one.set as Pick<Work, "stages">).stages?.[name];
					return JSON.stringify(next ?? now) === JSON.stringify(now ?? it);
				});
}

/** What is wrong, as one number: what keeps the rest from being looked at weighs more. */
const weighed = (faults: readonly Fault[]) =>
	faults.reduce((sum, { step }) => sum + (step < 3 ? 3 : 1), 0);
/** The change that leaves the least wrong, and of those that leave as little the one that changes least: nothing, if none helps. */
function bestOf(
	work: Work,
	faults: readonly Fault[],
	faultsIn: (work: Work) => readonly Fault[],
	registered: Registered,
	{
		most,
		before,
		played,
		until,
	}: {
		most: number;
		before: Work;
		played: Played | undefined;
		until: number;
	},
) {
	const keeps = keptOf(before, work);
	const [first] = faults;
	const same = (it: Fault) => it.of === first!.of && it.why === first!.why;
	const wrong = weighed(faults);
	type Found = { work: Work; edits: Edit[]; bad: number };
	let best: Found | undefined;
	const guesses: Found[] = [];
	for (const { edits, cost, guess, told } of waysOut(
		work,
		first!,
		registered,
	)) {
		// (None that comes after can be better than one that leaves nothing wrong.)
		if (cost > most || (best && cost * COST >= best.bad)) break;
		if (performance.now() > until) break;
		if (!told && !edits.every(keeps)) continue;
		const done = edited(work, edits, registered, played);
		if (!done.work) continue;
		const rest = faultsIn(done.work);
		const left = weighed(rest);
		// (It may bring up what was behind it, but not more than that.)
		if (left > wrong || rest.some(same)) continue;
		const bad = left + cost * COST;
		const found = { work: done.work, edits: done.edits, bad };
		if (guess) guesses.push(found);
		else if (!best || bad < best.bad) best = found;
	}
	// (A guess is plain where no other leaves as little wrong.)
	const [only, another] = guesses.toSorted((p, q) => p.bad - q.bad);
	return only &&
		!(another && another.bad <= only.bad) &&
		(!best || only.bad < best.bad)
		? only
		: best;
}

/** A scene with nobody who has sat or floated there "already" but as it begins: later on they come down there as others do. */
export function begunLate(one: Edit): Edit {
	if (one.op !== "addScene") return one;
	const beats = one.scene.beats.map((beat, b) => ({
		...beat,
		events: beat.events.map((it) =>
			b && "already" in it ? { ...it, already: undefined } : it,
		),
	}));
	return { ...one, scene: { ...one.scene, beats } };
}

type Loose = Record<string, unknown>;
const loose = (it: unknown): Loose | undefined =>
	it && typeof it === "object" && !Array.isArray(it)
		? (it as Loose)
		: undefined;
/** What is written into a room of its own, with how often a thing stands there where that is said: it is easily put among where it stands. */
export function rowsOut(one: Edit): Edit {
	const stages =
		one.op === "change" ? loose(loose(one.set)?.stages) : undefined;
	if (!stages) return one;
	const righted = (thing: unknown) => {
		const { row, ...at } = loose(loose(thing)?.at) ?? {};
		return row === undefined ? thing : { row, ...loose(thing), at };
	};
	const all = Object.entries(stages).map(([name, stage]) => {
		const set = loose(loose(stage)?.set);
		return [
			name,
			Array.isArray(set?.things)
				? { ...loose(stage), set: { ...set, things: set.things.map(righted) } }
				: stage,
		];
	});
	const { set } = one as { set: Loose };
	return { ...one, set: { ...set, stages: Object.fromEntries(all) } } as Edit;
}

/** What is no longer done, in the words of whoever has asked. */
export function goneFrom(gone: readonly Event[], work: Work): string[] {
	if (!gone.length) return [];
	const named = (id: unknown) =>
		[...work.cast, ...work.props].find((it) => it.id === id)?.name;
	const each = gone.map((event) => {
		const { who, what } = event as { who?: string; what?: string };
		const about = [named(who), named(what)].filter(Boolean).join("・");
		return `${deeds[event.do]}${about && `（${about}）`}`;
	});
	return [
		`できなかった動きを省きました：${[...new Set(each)].join("、")}`.slice(
			0,
			200,
		),
	];
}
/** What there is less of in a work than there was as it was written, in the same words. */
export function fewerIn(from: Work, to: Work): string[] {
	const things = ({ stages = {} }: Work) =>
		Object.values(stages).reduce(
			(sum, { set }) =>
				[...copiesIn(set?.things ?? []).values()].reduce(
					(sum, it) => sum + it.length,
					sum,
				),
			0,
		);
	const less = things(from) - things(to);
	const thinned = to.props.filter(({ id, values }) => {
		const had = from.props.find((it) => it.id === id)?.values;
		return (
			values?.count !== undefined &&
			values.count !== had?.count &&
			Number(values.count) < Number(had?.count ?? Infinity)
		);
	});
	const beside = (one: Work) =>
		eventsOf(one).flatMap((it) =>
			it.do === "walk" && it.beside !== undefined ? [it.id] : [],
		);
	const still = new Set(eventsOf(to).map(({ id }) => id));
	const kept = new Set(beside(to));
	const alone = beside(from).some((id) => still.has(id) && !kept.has(id));
	return [
		...(less > 0 ? [`部屋に入りきらない物を${less}個減らしました`] : []),
		...(thinned.length
			? [
					`重なるので人数を減らしました：${thinned.map(({ name }) => name).join("、")}`.slice(
						0,
						200,
					),
				]
			: []),
		...(alone ? ["並んで歩くと物に当たる所は、別々に歩かせました"] : []),
	];
}
/** What is not as it was meant in the rooms of a work, in the same words. */
export function amissIn(faults: readonly Fault[]): string[] {
	const has = (kind: Fault["kind"]) => faults.some((it) => it.kind === kind);
	return [
		...(has("noSpace") ? ["部屋に入りきらず、置けなかった物があります"] : []),
		...(has("hides") ? ["高い物の陰になって、見えにくい人がいます"] : []),
	];
}
