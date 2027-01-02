/**
 * From a request to a work that can be played: its edits are written, checked and, if need be, put right once. What can
 * be played, but is silent for long or has bodies go through one another, goes back once as well.
 */
import { z } from "zod";
import {
	check,
	cramped,
	edited,
	editForm,
	orderForm,
	partsOf,
	type Edit,
	type Fault,
	type Order,
	type Registered,
	type Work,
} from "../../src/play";
import { withOwn } from "../../src/play/own-stages";
import { said } from "../../src/play/wrong";
import type { Clash } from "../play/clashes/look";
import { namedAssets, namedCostumes } from "./catalog";
import type { Clashing } from "./clashing";
import { clashesIn, putApart, toldOf, toldTo } from "./clear";
import { filled, type Quiet, quietIn } from "./fill";
import type { Finding } from "./finding";
import { amissIn, begunLate, fewerIn, goneFrom, mended, rowsOut } from "./mend";
import {
	addProfile,
	castProfile,
	described,
	namedProfiles,
	resolveProfiles,
} from "./profiles";
import { rules } from "./rules";
import { silent, unheard } from "./silent";
import { examplesFor } from "./situations";
import { watching, type Watched } from "./watched";

export type Prompt = {
	system: string;
	user: string;
	schema: object;
	/** What is to be looked at besides, in base64. */
	picture?: { type: "image/jpeg" | "image/png"; data: string } | undefined;
};
/** What came back, and what it took, as far as whoever answers can tell. */
export type Answer = {
	text: string;
	seconds?: number;
	tokensIn?: number;
	tokensOut?: number;
	/** How often the model was called for it. */
	turns?: number;
};
/** Whoever writes: anything that makes an answer of a prompt. It gives up when `signal` says so. */
export type Ask = (prompt: Prompt, signal?: AbortSignal) => Promise<Answer>;

/** What a writer is helped with. Without either it knows less, and all goes on as it would. */
export type Helps = {
	/** Has what is written looked at as it is drawn, for bodies that go through one another. */
	clashing?: Clashing | undefined;
	/** Looks for the places and things that a request needs among what there is. */
	finding?: Finding | undefined;
};

export type Request = {
	text: string;
	/** What there is already; it need not be such that it can be played. */
	work: Work;
	/** The ids of what the request speaks of. */
	selected?: readonly string[];
	/** There if it is being watched: what of it has been played stays as it is, and it may be told what to do. */
	watched?: Watched | undefined;
	effectCues?: { prompt: string; schema: z.ZodType };
};
export type Written = {
	edits: Edit[];
	/** The work with the edits done. */
	work: Work;
	/** What the edits do, and what was asked for and could not be had, in the writer's words. */
	says: string;
	without: string[];
	/** What was changed or left as it is besides, so that it can be played: each in a sentence without its stop. */
	notes: string[];
	/** What the show is to do, once the edits are done. */
	order?: Order | undefined;
	effectCues?: unknown;
};
export type Try = Answer & {
	faults: Fault[];
	/** There if it can be played. */
	quiet?: Quiet[];
	/** What goes through one another in it to be seen, after what could be put apart has been. */
	clashes?: Clash[];
};
export type Round = {
	/** One, and more if it had faults, was silent for long or had bodies in one another. */
	tries: Try[];
	/** There if a try had none that the work did not have before: the last of these, or whichever has less that is wrong with it. */
	written?: Written;
};

const answer = z.strictObject({
	edits: z.array(editForm).max(200),
	says: z.string().max(200),
	without: z.array(z.string().max(200)).max(8),
});
const profileAnswer = answer.extend({
	edits: z
		.array(
			z.discriminatedUnion("op", [
				...editForm.options,
				addProfile,
				castProfile,
			]),
		)
		.max(200),
});
const watch = { order: orderForm.optional() };
const watchedAnswer = profileAnswer.extend(watch);
/** Only a request to the writer needs a JSON schema. The command line tool knows no later draft than this. */
function schemaFor(form: z.ZodType) {
	let schema: object | undefined;
	return () =>
		(schema ??= silent(
			z.toJSONSchema(form, { reused: "ref", target: "draft-7" }),
		));
}
const schemas = {
	plain: { usual: schemaFor(answer), watched: schemaFor(answer.extend(watch)) },
	profiles: {
		usual: schemaFor(profileAnswer),
		watched: schemaFor(watchedAnswer),
	},
};

/**
 * Letters of a work that are shown at once. Of a longer one only those scenes are shown whole that have to do with what
 * is selected, and the ones beside them; without any, all are.
 */
const LONG = 16_000;
function shown(work: Work, selected: readonly string[]) {
	// (What it was made with is nothing that a writer could use.)
	const { scenes, madeWith: _, ...rest } = unheard(work);
	const all = JSON.stringify({ ...rest, scenes });
	if (all.length <= LONG) return all;
	const near = new Set(
		scenes.flatMap((scene, i) => {
			// (Its own id, one of its parts, or whoever is in it.)
			const text = JSON.stringify(scene);
			return selected.some((id) => text.includes(`"${id}"`))
				? [i - 1, i, i + 1]
				: [];
		}),
	);
	if (!near.size) return all;
	return JSON.stringify({
		...rest,
		scenes: scenes.map(({ beats, ...scene }, i) =>
			near.has(i) ? { ...scene, beats } : { ...scene, beats: "not shown" },
		),
	});
}

/** Seconds that nobody is heard for which it is worth as much as half a minute that it is written again. */
const WORTH = 7;
/** Whoever has asked is told so, if it took too long. */
const UNSEEN = "体や物が重なっていないかは、時間内に確かめられませんでした";
export async function round(
	{ text, work, selected = [], watched, effectCues }: Request,
	registered: Registered,
	ask: Ask,
	signal?: AbortSignal,
	{ clashing, finding }: Helps = {},
): Promise<Round> {
	const [profiles, assets, found] = await Promise.all([
		namedProfiles(text, work),
		namedAssets(text, registered),
		// (Whoever watches waits for it, and mostly in a place that is there.)
		watched ? [] : (finding?.(text, work, signal) ?? []),
	]);
	const costumes = namedCostumes(text);
	const system = rules(registered, watched !== undefined);
	// (What is played now is to be shown, however long the work is.)
	const near = [
		...selected,
		...(watched?.played ? [watched.played.scene] : []),
	];
	const asked = [
		`The work:\n${shown(work, near)}`,
		...(watched ? [watching(work, watched, registered)] : []),
		...(selected.length ? [`Selected: ${selected.join(", ")}`] : []),
		`Registered people matching the request or cast:\n${JSON.stringify([...profiles.values()].map(described))}`,
		...(costumes.length
			? [
					`Costumes matching role names in the request. For an unnamed role use addCast with the matching costume in person.person.costume. For a named person use their registered profile:\n${JSON.stringify(costumes)}`,
				]
			: []),
		...(assets.length
			? [
					`Registered asset names matching the request (check their capabilities in the digest):\n${JSON.stringify(assets)}`,
				]
			: []),
		...found,
		...examplesFor(text, registered),
		...(effectCues ? [effectCues.prompt] : []),
		`The request:\n${JSON.stringify(text)}`,
	].join("\n\n");
	const tries: Try[] = [];
	const format = profiles.size ? schemas.profiles : schemas.plain;
	const schema = effectCues
		? schemaFor(
				(profiles.size ? profileAnswer : answer).extend({
					...(watched ? watch : {}),
					effectCues: effectCues.schema.optional(),
				}),
			)()
		: watched
			? format.watched()
			: format.usual();
	const judge = (text: string, last: boolean) =>
		judged(text, work, registered, watched, profiles, !!effectCues, last);
	const attempt = async (user: string, last = false): Promise<Round> => {
		const given = await ask({ system, user, schema }, signal);
		const { faults, written } = judge(given.text, last);
		if (!written) {
			tries.push({ ...given, faults });
			return { tries };
		}
		const { written: heard, quiet } = heardIn(written);
		const { written: clear, clashes } = await apart(heard);
		tries.push({ ...given, faults, quiet, ...(clashes && { clashes }) });
		return { tries, written: clear };
	};
	/** Where nobody is heard for long, what is done is done while somebody speaks, if that is all that it takes. */
	const heardIn = (written: Written): { written: Written; quiet: Quiet[] } => {
		const had = new Set(
			[...faultsOf(work, registered), ...cramped(work, registered)].map(keyOf),
		);
		const done = filled(written.work, registered, {
			before: work,
			faultsIn: (one) =>
				[...faultsOf(one, registered), ...cramped(one, registered)].filter(
					(it) => !had.has(keyOf(it)),
				).length,
			...(watched?.played && { played: watched.played }),
		});
		// (All of it at once is what will be done with it.)
		const whole = done.edits.length
			? edited(
					work,
					[...written.edits, ...done.edits],
					registered,
					watched?.played,
				)
			: undefined;
		if (!whole?.work)
			return { written, quiet: quietIn(written.work, work, registered) };
		return {
			written: { ...written, work: whole.work, edits: whole.edits },
			quiet: done.quiet,
		};
	};
	/** What goes through something else is put elsewhere, if that is all that it takes. */
	const apart = async (
		written: Written,
	): Promise<{ written: Written; clashes?: Clash[] }> => {
		if (!clashing || !written.edits.length) return { written };
		const { clashes, had, looked } = await clashesIn(
			written.work,
			work,
			clashing,
			signal,
		);
		if (!looked) {
			const notes = [...written.notes, UNSEEN];
			return { written: { ...written, notes } };
		}
		if (!clashes.length) return { written, clashes };
		const done = await putApart(written.work, clashes, registered, clashing, {
			signal,
			before: work,
			had,
			...(watched?.played && { played: watched.played }),
		});
		if (!done.edits.length) return { written, clashes };
		// (All of it at once is what will be done with it.)
		const whole = edited(
			work,
			[...written.edits, ...done.edits],
			registered,
			watched?.played,
		);
		if (!whole.work) return { written, clashes };
		return {
			written: {
				...written,
				work: whole.work,
				edits: whole.edits,
				notes: [
					...written.notes,
					...goneFrom(done.gone, whole.work),
					...fewerIn(written.work, whole.work),
				],
			},
			clashes: done.left,
		};
	};
	/** Whoever has asked is told of what is still in something else. */
	const told = (one: Round, of: Try): Round =>
		one.written && of.clashes?.length
			? {
					...one,
					written: {
						...one.written,
						notes: [
							...one.written.notes,
							...toldOf(of.clashes, one.written.work),
						],
					},
				}
			: one;
	/** One that can be played goes back once for what is wrong with it all the same, and the better of the two is taken. */
	const again = async (first: Round & { written: Written }, one: Try) => {
		const { text: before, quiet = [], clashes = [] } = one;
		const { work: had } = first.written;
		const wrong = [
			...(quiet.length
				? [
						`Nobody is heard for long, though somebody watches:\n${quiet
							.map(
								({ beats, seconds }) =>
									`- ${seconds.toFixed(0)} seconds, in ${beats.map(namedBy(had)).join(", ")}`,
							)
							.join(
								"\n",
							)}\nHave something told or said there, another voice in the same beat, or a wait where the silence is meant.`,
					]
				: []),
			...(clashes.length
				? [
						`As it is drawn, bodies go through one another:\n${toldTo(clashes, had)}\nPut them further apart: at other marks, with fewer in a crowd, by another way, or with something else done there.`,
					]
				: []),
		].join("\n\n");
		const once = attempt(
			`${asked}\n\nYou answered:\n${before}\n\nThat can be played. But this is wrong with it.\n\n${wrong}\n\nNone of your edits has been done. Answer again with all of them, the same but for this.`,
		);
		// (Whatever comes of that, there is a work that can be played.)
		const second = await once.catch((error: unknown) => {
			if (signal?.aborted) throw error;
			return first;
		});
		const two = tries.at(-1)!;
		const things = clashes.flatMap(({ one, other }) => [one, other]);
		return second !== first &&
			second.written &&
			keeps(second.written, first.written, new Set(things), work) &&
			lessIn(two, one)
			? told(second, two)
			: told(first, one);
	};
	const first = await attempt(asked);
	if (first.written) {
		const [one] = tries as [Try];
		const { quiet = [], clashes = [] } = one;
		// (Whoever watches waits for it: they are not made to wait twice. Nor is anybody for a silence that is hardly too long.)
		const long = quiet.some(({ seconds }) => seconds > WORTH);
		return watched || !(long || clashes.length)
			? told(first, one)
			: again({ ...first, written: first.written }, one);
	}
	let failed: unknown;
	/** The same again, with what is wrong. */
	const repaired = ({ text: before, faults }: Try, last: boolean) =>
		attempt(
			`${asked}\n\nYou answered:\n${before}\n\nWith that the work cannot be played. What is wrong, with the names that would do under "may", and under "fix" edits that would help:\n${faults
				.map(({ step, of, why, may, fix }) =>
					JSON.stringify({ step, of, why, may, fix }),
				)
				.join(
					"\n",
				)}\n\nNone of your edits has been done. Answer again with all of them, put right. Change what is wrong and what hangs on it, and keep the rest.`,
			last,
		);
	// (What is wrong then is mostly another thing, that was behind the first. Whoever watches is not made to wait for more.)
	const most = watched ? 1 : 2;
	for (let i = 1; i <= most; i++) {
		const next = await repaired(tries.at(-1)!, i === most).catch(
			(error: unknown) => {
				if (signal?.aborted) throw error;
				failed = error;
			},
		);
		if (!next) break;
		if (next.written) {
			const one = tries.at(-1)!;
			// (For a silence alone whoever has waited so long is not made to wait on.)
			return watched || !one.clashes?.length
				? told(next, one)
				: again({ ...next, written: next.written }, one);
		}
	}
	// What cannot be done is left out of the latest that can be played so: that is more than nothing.
	for (const { text } of tries.toReversed()) {
		const { written } = judge(text, true);
		if (!written) continue;
		const { written: clear, clashes = [] } = await apart(written);
		return told({ tries, written: clear }, { text, faults: [], clashes });
	}
	if (failed) throw failed;
	return { tries };
}

/** Whether less is wrong with one that can be played than with another: less of silence or of bodies in one another, and no more of either. */
function lessIn(one: Try, other: Try): boolean {
	const quiet = ({ quiet = [] }: Try) =>
		quiet.reduce((sum, { seconds }) => sum + seconds, 0);
	const deep = ({ clashes = [] }: Try) =>
		clashes.reduce((sum, { deep }) => sum + deep, 0);
	const [a, b] = [quiet(one) - quiet(other), deep(one) - deep(other)];
	return a <= 0 && b <= 0 && a + b < 0;
}

/** What fills a silence, or is as well left out for it: of all else there is as much in the second answer. */
const FILLS = new Set(["wait", "look", "shot", "feel"]);
/** Whether an answer does all that another did: the same changes to what was there, and no less put in, but for things that were `amiss`. */
function keeps(
	second: Written,
	first: Written,
	amiss: ReadonlySet<string>,
	before: Work,
): boolean {
	const there = new Set([...partsOf(before)].map(({ it }) => it.id));
	const changes = ({ edits }: Written) =>
		edits.flatMap((it) => {
			// (What is new may be otherwise in the second: that it was moved here so that all goes well is no matter.)
			if ("id" in it && it.id !== undefined && !there.has(it.id)) return [];
			if (it.op === "change")
				return Object.keys(it.set).map((key) => `${it.id} ${key}`);
			return it.op === "move" || it.op === "remove"
				? [`${it.op} ${it.id}`]
				: [];
		});
	const parts = ({ work }: Written) => {
		const { cast, props, scenes } = work;
		const events = scenes.flatMap(({ beats }) =>
			beats.flatMap(({ events }) => events),
		);
		const many = new Map([
			["cast", cast.length],
			["props", props.length],
			["scenes", scenes.length],
		]);
		for (const { do: kind } of events)
			if (!FILLS.has(kind)) many.set(kind, (many.get(kind) ?? 0) + 1);
		return many;
	};
	const changed = new Set(changes(second));
	const now = parts(second);
	const less = first.work.props.filter(({ id }) => amiss.has(id)).length;
	return (
		changes(first).every((it) => changed.has(it)) &&
		[...parts(first)].every(
			([kind, many]) =>
				(now.get(kind) ?? 0) >= many - (kind === "props" ? less : 0),
		)
	);
}

/** A beat by its id and what is done in it: whoever has written it need not have given it one. */
const namedBy = (work: Work) => (id: string) => {
	const beat = work.scenes
		.flatMap(({ beats }) => beats)
		.find((it) => it.id === id)!;
	const done = beat.events.map((it) =>
		JSON.stringify({ ...it, id: undefined }),
	);
	return `the beat ${id} (${done.join(", ")})`;
};
/** A room or a square that is new is laid out by the latest rules. */
const laidNew =
	({ stages: had = {} }: Work) =>
	(one: Edit): Edit => {
		if (one.op !== "change" || one.id !== undefined) return one;
		const { stages } = one.set as Pick<Work, "stages">;
		if (!stages) return one;
		const all = Object.entries(stages).map(([name, stage]) =>
			stage?.set && !had[name]?.set
				? [name, { ...stage, set: { laid: 2, ...stage.set } }]
				: [name, stage],
		);
		return { ...one, set: { ...one.set, stages: Object.fromEntries(all) } };
	};
/** Of a scene that is new the rule makes up what is left open, and whoever speaks is seen from where their face is. */
const byRule = (one: Edit): Edit =>
	one.op === "addScene"
		? { ...one, scene: { seen: "by-rule", faced: true, ...one.scene } }
		: one;

function judged(
	text: string,
	work: Work,
	registered: Registered,
	watched: Watched | undefined,
	profiles: Awaited<ReturnType<typeof namedProfiles>>,
	withEffects: boolean,
	/** Nobody is asked for it again: what still cannot be done is left out of it. */
	last: boolean,
): { faults: Fault[]; written?: Written } {
	const formless = (why: string) => ({
		faults: [{ step: 1 as const, ...said("form", ["the answer", why]) }],
	});
	let raw: unknown;
	try {
		raw = JSON.parse(text);
	} catch {
		return formless("it is not JSON");
	}
	const standard = watched ? watchedAnswer : profileAnswer;
	const form: z.ZodType<
		z.infer<typeof watchedAnswer> & { effectCues?: unknown }
	> = withEffects
		? standard.extend({ effectCues: z.unknown().optional() })
		: standard;
	const read = form.safeParse(raw);
	if (!read.success)
		return {
			faults: read.error.issues.map(({ path, message }) => ({
				step: 1,
				...said("form", [path.join(".") || "the answer", message]),
			})),
		};
	const { edits, ...rest } = read.data;
	const resolved = resolveProfiles(edits, work, profiles);
	if (resolved.faults.length) return { faults: resolved.faults };
	const wanted = resolved.edits
		.map(byRule)
		.map(rowsOut)
		.map(begunLate)
		.map(laidNew(work));
	const { order } = rest;
	if (!wanted.length) {
		const faults = order ? disobeyed(order, work, registered, watched) : [];
		if (faults.length) return { faults };
		return { faults, written: { edits: wanted, work, notes: [], ...rest } };
	}
	const done = edited(work, wanted, registered, watched?.played);
	if (!done.work) return { faults: done.faults };
	const had = new Set(
		[...faultsOf(work, registered), ...cramped(work, registered)].map(keyOf),
	);
	const isNew = (fault: Fault) => !had.has(keyOf(fault));
	const unplayable = (one: Work) => faultsOf(one, registered).filter(isNew);
	const amiss = (one: Work) => cramped(one, registered).filter(isNew);
	// (Where a whole row finds no room, nor does whoever is to be at it: that comes first.)
	const newIn = (one: Work) => [...amiss(one), ...unplayable(one)];
	const faults = [
		...newIn(done.work),
		...(order ? disobeyed(order, done.work, registered, watched) : []),
	];
	if (!faults.length)
		return {
			faults,
			written: { edits: done.edits, work: done.work, notes: [], ...rest },
		};
	// (Somebody whom a shelf hides in the picture of all of it is seen in those that are taken as they speak: nobody is asked again for that. And a thing that is not there is better than nothing in the end.)
	const wrong = [
		newIn,
		(one: Work) => newIn(one).filter(({ kind }) => kind !== "hides"),
		...(last ? [unplayable] : []),
	];
	for (const faultsIn of wrong) {
		const put = mended(done.work, faultsIn, registered, {
			before: work,
			all: last,
			played: watched?.played,
		});
		if (!put) continue;
		if (order && disobeyed(order, put.work, registered, watched).length)
			continue;
		// (All of it at once is what will be done with it.)
		const whole = edited(
			work,
			[...done.edits, ...put.edits],
			registered,
			watched?.played,
		);
		if (!whole.work || unplayable(whole.work).length) continue;
		return {
			faults: [],
			written: {
				...rest,
				edits: whole.edits,
				work: whole.work,
				notes: [
					...goneFrom(put.gone, whole.work),
					...fewerIn(done.work, whole.work),
					...amissIn(amiss(whole.work)),
				],
			},
		};
	}
	return { faults };
}
/** What an order names that is not there. */
function disobeyed(
	order: Order,
	work: Work,
	registered: Registered,
	watched: Watched | undefined,
): Fault[] {
	const { stages } = withOwn(work, registered);
	if (order.do === "again" && order.of !== undefined) {
		const may = work.scenes.flatMap(({ id, beats }) => [
			id,
			...beats.flatMap(({ id, events }) => [id, ...events.map(({ id }) => id)]),
		]);
		if (!may.includes(order.of))
			return [
				{ step: 2, ...said("missing", ["part of the work", order.of], may) },
			];
	}
	if (order.do === "view" && order.shot !== undefined) {
		const scene =
			work.scenes.find(({ id }) => id === watched?.played?.scene) ??
			work.scenes[0];
		const may = Object.keys(stages[scene?.stage ?? ""]?.shots ?? {});
		if (!may.includes(order.shot))
			return [{ step: 2, ...said("missing", ["shot", order.shot], may) }];
	}
	return [];
}
/** (That it was made with another version is no fault of whoever writes.) */
const faultsOf = (work: Work, registered: Registered) =>
	check(work, registered).faults.filter(({ kind }) => kind !== "version");
/** A fault is the same one as before if it is of the same kind, about the same part. */
const keyOf = ({ step, of }: Fault) => `${step} ${of}`;
