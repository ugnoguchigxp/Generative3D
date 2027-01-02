/** Whoever weighs nothing, as a script has it: when they leave the floor and are back on it, what they can do up there, and that no feet are heard. */
import { expect, test } from "bun:test";
import { registered } from "../scripts/play/registered";
import {
	check,
	type Judgement,
	sceneAt,
	timetables,
	type Work,
} from "../src/play";
import { LANDS, LEAVES, LIFT } from "../src/play/weightless";
import { cuesOf } from "../src/player";
import { body } from "./play.fixture";

type Event = Record<string, unknown>;
const who = "ann";
const floats = { do: "float", who };
const stands = { do: "stand", who };
const says = { do: "say", who, text: "わあ、ういています。" };
/** Events one after the other, each a beat of its own; `more` in a scene that goes on from there. */
const work = (events: readonly Event[], more: readonly Event[] = []) => {
	const scene = { title: "", stage: "stone-square", time: "day" };
	const beats = (all: readonly Event[], of: string) =>
		all.map((it, i) => ({
			id: `${of}${i}`,
			events: [{ id: `${of}${i}e`, ...it }],
		}));
	const begins = { at: { ann: "square", bob: "tower" } };
	return {
		format: 2,
		title: "",
		seed: 1,
		cast: [who, "bob"].map((id) => ({ id, name: "", person: {} })),
		props: [],
		sound: {},
		scenes: [
			{ ...scene, id: "one", begins, beats: beats(events, "a") },
			...(more.length
				? [{ ...scene, id: "two", begins: "as-left", beats: beats(more, "b") }]
				: []),
		],
	};
};
const kinds = (raw: unknown) =>
	check(raw, registered).faults.map(({ kind, names }) => [kind, ...names]);
const played = (raw: unknown) => {
	const judged = check(raw, registered);
	expect(judged.faults).toEqual([]);
	return timetables(judged as Judgement & { work: Work }, registered, {
		bodies: { ann: body, bob: body },
	});
};

test("whoever floats leaves the floor slowly, hangs there into the next scene, and is back on it once they are to stand", () => {
	const [one, two] = played(work([floats, says], [says, stands, says]));
	const { from } = one!.events[0]!;
	const high = (table: typeof one, t: number) =>
		sceneAt(table!, t).people.get(who)!.afloat?.high ?? 0;
	expect(high(one, from)).toBe(0);
	expect(high(one, from + LEAVES / 2)).toBeWithin(0.05, LIFT - 0.05);
	expect(high(one, from + LEAVES)).toBeCloseTo(LIFT);
	expect(high(two, two!.from + 0.1)).toBeCloseTo(LIFT);
	const down = two!.events.find(({ id }) => id === "b1e")!.from;
	expect(high(two, down + LANDS)).toBe(0);
	expect(
		sceneAt(one!, from + LEAVES).people.get("bob")!.afloat,
	).toBeUndefined();
});

test("whoever has floated since before a scene is up there as it begins", () => {
	const [table] = played(work([{ ...floats, already: true }, says]));
	expect(sceneAt(table!, table!.from).people.get(who)!.afloat).toMatchObject({
		much: 1,
		high: LIFT,
	});
	expect(
		check(work([says, { ...floats, already: true }]), registered).work,
	).toBe(undefined);
});

test("up there one speaks, looks and points, but does not walk, leap or fall", () => {
	const can = [
		{ do: "gesture", who, how: "point", to: "bob" },
		{ do: "look", who, at: "bob" },
		{ do: "startle", who, how: "flinch" },
	];
	expect(kinds(work([floats, ...can, stands]))).toEqual([]);
	for (const cannot of [
		{ do: "walk", who, to: "tower" },
		{ do: "gesture", who, how: "jump" },
		{ do: "startle", who, how: "down" },
	])
		expect(kinds(work([floats, cannot]))[0]).toEqual(["afloat", who]);
	expect(kinds(work([stands]))[0]).toEqual(["stands", who]);
});

test("whoever turns up there is not heard to step", () => {
	const turns = { do: "gesture", who, how: "wave", to: "tower" };
	const track = {
		clips: { shoe: { seconds: 0.3, data: "" } },
		steps: { "stone-square": ["shoe"] },
		voices: [],
		scenes: {},
		deeds: [],
		wet: [],
		prelude: 0,
	};
	const heard = (events: readonly Event[]) =>
		cuesOf(played(work(events)), track, (_, _who, way) =>
			way.map(({ when }) => ({ second: when, wet: false })),
		).filter(({ clip }) => clip === "shoe").length;
	expect(heard([turns, says])).toBeGreaterThan(0);
	expect(heard([floats, turns, says])).toBe(0);
	expect(heard([floats, stands, turns, says])).toBeGreaterThan(0);
});

test("a scene that goes on from one that could not be played to its end has them up there all the same", () => {
	const raw = work([floats, { do: "walk", who, to: "tower" }], [says, stands]);
	const judged = check(raw, registered);
	expect(judged.faults).not.toEqual([]);
	const tables = timetables(judged as Judgement & { work: Work }, registered, {
		bodies: { ann: body, bob: body },
	});
	const two = tables.find(({ scene }) => scene === "two")!;
	expect(sceneAt(two, two.from).people.get(who)!.afloat).toMatchObject({
		high: LIFT,
	});
});

test("nobody folds their arms or puts them behind their back up there, and they let go as they leave the floor", () => {
	const long = Array.from({ length: 5 }, () => says);
	const raw = work([...long, floats, ...long, stands, ...long]);
	for (const scene of raw.scenes) Object.assign(scene, { seen: "by-rule" });
	const [table] = played(raw);
	const { floats: up, manners } = table!.people.get(who)!;
	const [{ from, until }] = up as [{ from: number; until: number }];
	const { bears } = manners!;
	const hangs = ({ arms, weight }: (typeof bears)[number]) =>
		arms === "hanging" && !weight;
	expect(bears.some((it) => it.from < from && !hangs(it))).toBe(true);
	expect(hangs(bears.findLast((it) => it.from <= from)!)).toBe(true);
	expect(
		bears.filter((it) => it.from >= from && it.from < until + LANDS),
	).toSatisfy((all) => all.every(hangs));
	expect(bears.some((it) => it.from >= until + LANDS)).toBe(true);
	// A picture has room for them up there.
	const seen = table!.shots.filter((it) => it.from > from && it.from < until);
	expect(JSON.stringify(seen)).toContain('"lift":0.36');
});

test("nobody is told to get up in a beat before the one in which they float there already", () => {
	const [wrong] = check(
		work(
			[{ do: "startle", who, how: "asleep" }],
			[{ ...floats, already: true }],
		),
		registered,
	).faults;
	expect(wrong).toMatchObject({ kind: "lies", names: [who] });
	expect(wrong!.fix).toBeUndefined();
});
