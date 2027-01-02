import { expect, test } from "bun:test";
import {
	digest,
	edited,
	emptyWork,
	recorded,
	type Registered,
	type StagePlan,
	type Work,
} from "../src/play";
import { registered as everything } from "../scripts/play/registered";
import { common } from "../src/people/wear-kinds";
import { closet } from "../src/people/understood";
import { choices, spare, traits } from "../scripts/write/people";
import { misasked } from "../scripts/play/asked";
import { beards } from "../src/people/choices";
import { rowsOut } from "../scripts/write/mend";
import { namedCostumes } from "../scripts/write/catalog";
import { round } from "../scripts/write/round";
import { canned } from "./canned";
import { peachWork, registered, twoScenes, type Raw } from "./play.fixture";

/** The edits that write a work from nothing. */
const writes = ({ title, cast, props, scenes }: Raw) => [
	{ op: "change", set: { title } },
	...cast.map((person) => ({ op: "addCast", person })),
	...props.map((thing) => ({ op: "addProp", thing })),
	...scenes.map((scene) => ({ op: "addScene", scene })),
];
const answered = (edits: unknown, without: string[] = []) => ({
	edits,
	says: "桃を拾う場面を書きました。",
	without,
});
/** The same, with as much to hear as takes the peach to float down, and her to go there and pick it up. */
const toldWork = () => {
	const work = peachWork();
	const { beats } = work.scenes[0]!;
	beats[0]!.events[0]!.text = "川から大きな桃が、どんぶらこ、と。".repeat(4);
	const text = "おばあさんは、ざぶざぶと川の中へ入っていきました。";
	beats[1]!.events.push({ id: "e8", do: "narrate", text });
	beats[2]!.events.push({ id: "e9", do: "narrate", text: "よいしょ。" });
	return work;
};
const good = answered(writes(toldWork()), ["犬"]);
/** She picks the peach up without having gone to it. */
const far = () => {
	const work = peachWork();
	work.scenes[0]!.beats.splice(1, 1);
	return answered(writes(work));
};
/** She picks something up that is not there. */
const bad = () => {
	const work = peachWork();
	const { events } = work.scenes[0]!.beats.at(-1)!;
	events.push({ id: "e99", do: "pickUp", who: "grandmother", what: "moon" });
	return answered(writes(work));
};
/** Of what there is nothing is like it, and nothing else would do. */
const never = () => {
	const work = peachWork();
	work.props[0]!.prop = "unicorn";
	return answered(writes(work));
};
const nothing = { text: "桃", work: emptyWork() };

test("the digest names all that is registered, with what it means, and nothing else", () => {
	for (const all of [registered, everything]) {
		const text = digest(all);
		const named = [...text.matchAll(/^(?:Stage|-) ([\w-]+)/gm)].map(
			([, name]) => name!,
		);
		const stages = Object.values(all.stages);
		const may: Readonly<Record<string, { means: string }>>[] = [
			all.stages,
			// (What is built into stages is told of there.)
			Object.fromEntries(
				Object.entries(all.props).filter(([, { built }]) => !built),
			),
			...stages.flatMap(
				({ marks, places = {}, seats = {}, fixtures = {}, streams, shots }) => [
					marks,
					places,
					seats,
					fixtures,
					streams,
					shots,
				],
			),
			all.spells ?? {},
		];
		const names = new Set(may.flatMap((some) => Object.keys(some)));
		expect(new Set(named)).toEqual(names);
		for (const { means } of may.flatMap((some) => Object.values(some)))
			expect(text).toContain(means);
	}
});

test("the digest has no places in numbers, is short, and always the same", () => {
	const text = digest(everything);
	const { stages, props, spells = {} } = everything;
	const long = (all: string[]) =>
		new TextEncoder().encode(all.join("\n")).length;
	// (What may be asked of a thing is told by itself, and has numbers.)
	const [asked, rest] = [true, false].map((of) =>
		text.split("\n").filter((line) => line.startsWith("  ") === of),
	) as [string[], string[]];
	// (Nor how long it takes to get anywhere.)
	const placed = rest.filter(
		(line) =>
			!line.startsWith("In seconds, ") &&
			// (Nor what a stage may be asked for: that is told once, however many may.)
			!/^(May be asked for in|All else is as on) /.test(line),
	);
	const walks = rest.filter((line) => line.startsWith("In seconds, ")).length;
	// (Those that differ only in what is seen round them are told of by one, if anything may be asked of them.)
	const kinds = new Set(
		Object.values(stages).map((it) => (it.values ? it.marks : it)),
	).size;
	expect(walks).toBe(kinds);
	// (What a thing does may be told in seconds, and when it was made in years: only where things are is not.)
	const ofStages = placed.filter(
		(line) => !Object.hasOwn(props, /^- ([\w-]+) \(/.exec(line)?.[1] ?? ""),
	);
	expect(ofStages.length).toBeGreaterThan(20 * Object.keys(stages).length);
	expect(ofStages.join("\n")).not.toMatch(/\d/);
	const chosen = Object.values(stages).filter(({ values }) => values).length;
	expect(rest.length - placed.length - walks).toBe(chosen);
	const [some, many] = [stages, props].map((all) => Object.keys(all).length);
	const cast = Object.keys(spells).length;
	// (A line for all that is built in or can be sat on.)
	const own = Object.values(stages).flatMap(({ fixtures = {}, seats = {} }) =>
		Object.keys({ ...fixtures, ...seats }),
	).length;
	expect(long(placed)).toBeLessThan(
		1536 * some! + 192 * (many! + cast) + 96 * own,
	);
	// (Each value that a stage may be asked for is told of once, and besides what is usual here and not there.)
	const values = new Set(
		Object.values(stages).flatMap(({ values = {} }) =>
			Object.values(values).map(({ means }) => means),
		),
	).size;
	expect(long(rest) - long(placed)).toBeLessThan(256 * some! + 64 * values);
	const things = [...Object.values(props), ...Object.values(spells)].filter(
		({ values }) => values,
	);
	expect(long(asked)).toBeLessThan(640 * things.length);
	const same = JSON.parse(
		JSON.stringify({ stages, props, spells }),
	) as Registered;
	// (How high one sits on a thing, and what lies on it, is asked of it, and no JSON has that.)
	for (const [name, { sits, bears }] of Object.entries(props))
		Object.assign(same.props[name]!, {
			...(sits && { sits }),
			...(bears && { bears }),
		});
	// (Nor whether two stages are the same but for what is seen round them.)
	for (const [name, { marks, shots }] of Object.entries(stages))
		Object.assign(same.stages[name]!, { marks, shots });
	expect(digest(same)).toBe(text);
});

test("the digest lists the ways one can walk, unless they lead from everywhere to everywhere past nobody", () => {
	const told = (stage: StagePlan) => digest({ stages: { stage }, props: {} });
	const bank = registered.stages["river-bank"]!;
	const { "garden-pond": pond } = everything.stages;
	for (const [stage, all] of [
		[bank, false],
		[pond!, true],
		[{ ...pond!, ways: pond!.ways.slice(1) }, false],
	] as const) {
		const [text] = told(stage).split("One can hand");
		expect(text!.includes("from every mark to every other")).toBe(all);
		for (const { between } of stage.ways)
			expect(text!.includes(`- ${between.join(" and ")}\n`)).toBe(!all);
	}
});

test("the digest says where whoever sits is seen from before, for nobody else is worth a look as they drive", () => {
	const told = (name: string) =>
		digest({
			stages: { [name]: everything.stages[name]! },
			props: everything.props,
		})
			.split("\n")
			.find((it) => it.startsWith("Whoever sits"));
	expect(told("room")).toContain(
		"their face to those who watch at by-the-window,",
	);
	expect(told("stone-square")).toContain("their back to them wherever it is");
});

test("the digest says where nobody can walk, and what nothing can be done to", () => {
	const text = digest(registered);
	expect(text).toContain("Nobody can be at: upstream\n");
	expect(text).toContain("- stone (nothing): ");
	expect(text).toContain("- giant-peach (pickUp, putDown, drift): ");
	expect(text).toContain("- river-flow, from upstream to shallows: ");
});

test("a Japanese role title supplies a costume without picking a named person", async () => {
	const pope = { label: "教皇", costume: "work.pope" };
	for (const text of ["教皇", "教皇を出して", "ローマ教皇"])
		expect(namedCostumes(text)).toEqual([pope]);
	expect(namedCostumes("神父")).toEqual([
		{ label: "神父", costume: "work.priest" },
	]);
	const person = {
		id: "actor",
		name: pope.label,
		person: { seed: 10, costume: pope.costume },
	};
	const { ask, prompts } = canned(answered([{ op: "addCast", person }]));
	const { written } = await round(
		{ ...nothing, text: "教皇" },
		registered,
		ask,
	);
	expect(prompts[0]!.user).toContain(JSON.stringify([pope]));
	expect(prompts[0]!.user).not.toContain("leo-xiv");
	expect(prompts[0]!.user).not.toContain("pope-francis");
	expect(written?.work.cast).toEqual([person]);
});

test("a work that passes is asked for once", async () => {
	const { ask, prompts } = canned(good);
	const { written, tries } = await round(nothing, registered, ask);
	const should = { ...toldWork(), seed: 1 } as unknown as Work;
	// (What it leaves open is made up.)
	Object.assign(should.scenes[0]!, { seen: "by-rule", faced: true });
	expect(written!.work).toEqual(recorded(should, registered));
	expect(written).toMatchObject({ without: ["犬"], says: good.says });
	expect(tries).toMatchObject([{ faults: [] }]);
	expect(prompts).toHaveLength(1);
	expect(prompts[0]!.system).toContain(digest(registered));
	expect(prompts[0]!.user).toContain("桃");
	expect(JSON.stringify(prompts[0]!.schema)).toContain("pickUp");
	// (All that can happen is in it, what a horse does and whoever floats too.)
	expect(JSON.stringify(prompts[0]!.schema).length).toBeLessThan(12_500);
});

test("a work that can be played but is silent for long goes back once, and what is silent for less is kept", async () => {
	const nothingSaid = peachWork();
	// (With words after it, what is done is done while they are said, and nobody is asked for that.)
	nothingSaid.scenes[0]!.beats[3]!.events.shift();
	const silent = answered(writes(nothingSaid));
	const ask = canned(silent, good);
	const { written, tries } = await round(nothing, registered, ask.ask);
	expect(tries.map(({ quiet }) => quiet!.map(({ beats }) => beats))).toEqual([
		[["b1", "b3"]],
		[],
	]);
	expect(ask.prompts[1]!.user).toContain("seconds, in the beat b1 (");
	expect(written).toMatchObject({ says: good.says, without: ["犬"] });
	// (An answer that is worse, or none, does no harm.)
	// (Nor does one that has the silence filled, and leaves out what was asked for.)
	const less = toldWork();
	less.scenes[0]!.beats.splice(1, 1);
	for (const worse of [
		bad(),
		silent,
		"no JSON",
		answered([]),
		answered(writes(less)),
	]) {
		const { written, tries } = await round(
			nothing,
			registered,
			canned(silent, worse).ask,
		);
		expect(tries).toHaveLength(2);
		// (She goes to it while it floats down.)
		expect(written!.work.scenes[0]!.beats).toHaveLength(3);
	}
	// Of a work that was there, what was asked for is kept too, and not only what fills the silence.
	const there = toldWork() as unknown as Work;
	const quieter = ["e1", "e8"].map((id) => ({ op: "remove", id }));
	const filled = [{ op: "change", id: "river", set: { title: "川" } }];
	const kept = await round(
		{ text: "", work: there },
		registered,
		canned(answered(quieter), answered(filled)).ask,
	);
	expect(kept.tries).toHaveLength(2);
	expect(kept.written!.edits).toEqual(quieter as never);
	// What was silent before, or is meant to be, is nobody's fault now.
	const work = peachWork() as unknown as Work;
	const slower = [{ op: "change", id: "e6", set: { text: "まあ。" } }];
	const pause = { op: "addBeat", to: "river", beat: { events: [wait] } };
	for (const edits of [slower, [pause]]) {
		const { ask, prompts } = canned(answered(edits));
		await round({ text: "", work }, registered, ask);
		expect(prompts).toHaveLength(1);
	}
});
const wait = { do: "wait", long: "long" };

test("edits with a fault go back once, with what is wrong with them", async () => {
	const { ask, prompts } = canned(bad(), good);
	const { written, tries } = await round(nothing, registered, ask);
	expect(written).toBeDefined();
	expect(tries.map(({ faults }) => faults.length)).toEqual([1, 0]);
	expect(prompts[1]!.system).toBe(prompts[0]!.system);
	expect(prompts[1]!.user).toContain(tries[0]!.text);
	expect(prompts[1]!.user).toContain("moon");
});

test("what has a plain remedy, or is only a gesture that cannot be made, is put right without asking again", async () => {
	const walks = canned(far());
	const { written } = await round(nothing, registered, walks.ask);
	const events = written!.work.scenes[0]!.beats.flatMap((it) => it.events);
	expect(events.findIndex((it) => it.do === "walk")).toBeLessThan(
		events.findIndex((it) => it.do === "pickUp"),
	);
	const work = toldWork();
	const last = work.scenes[0]!.beats.at(-1)!.events;
	last.push({ id: "e99", do: "gesture", who: "grandmother", how: "clap" });
	const claps = canned(answered(writes(work)));
	const without = await round(nothing, registered, claps.ask);
	const left = without.written!.work.scenes[0]!.beats.at(-1)!.events;
	expect(left.map((it) => it.do)).toEqual(["say", "shot"]);
	// (Whoever applies the edits gets the same work as is handed on with them.)
	for (const { edits, work } of [written!, without.written!])
		expect(edited(nothing.work, edits, registered).work).toEqual(work);
});

test("what is done where nobody is heard for long is done while somebody speaks, with no word less and in their order", async () => {
	const silent = peachWork();
	const { ask, prompts } = canned(answered(writes(silent)));
	const { written, tries } = await round(nothing, registered, ask);
	expect(prompts).toHaveLength(1);
	expect(tries[0]!.quiet).toEqual([]);
	const done = ({
		scenes,
	}: {
		scenes: readonly { beats: readonly { events: readonly object[] }[] }[];
	}) => scenes.flatMap(({ beats }) => beats.flatMap(({ events }) => events));
	const words = (events: readonly object[]) =>
		events.flatMap((it) => ("text" in it ? [it.text] : []));
	const [were, are] = [done(silent), done(written!.work)];
	expect(words(are)).toEqual(words(were));
	expect(are.map((it) => (it as { id: string }).id).toSorted()).toEqual(
		were.map((it) => (it as { id: string }).id).toSorted(),
	);
	expect(written!.notes).toEqual([]);
});

test("how often a thing stands in a room is understood where it is easily put, too", () => {
	const row = { across: 3 };
	const written = (thing: object) =>
		({
			op: "change",
			set: {
				stages: { shop: { like: "room", set: { things: [thing], spots: [] } } },
			},
		}) as never;
	const plain = { id: "jars", prop: "vase" };
	expect(
		rowsOut(written({ ...plain, at: { on: "shelf", row } })) as object,
	).toEqual(written({ ...plain, row, at: { on: "shelf" } }));
	const right = written({ ...plain, row, at: { on: "shelf" } }) as object;
	expect(rowsOut(right as never) as object).toEqual(right);
});

test("edits that have faults go back twice, each time with what is wrong then, and are given up after that", async () => {
	const formless = "Once upon a time";
	const { ask, prompts } = canned(never(), formless, good);
	const { written, tries } = await round(nothing, registered, ask);
	expect(written).toBeDefined();
	expect(tries.map(({ faults }) => faults.length)).toEqual([1, 1, 0]);
	expect(prompts[2]!.user).toContain("it is not JSON");
	expect(prompts[2]!.user).not.toContain("unicorn");

	const vain = canned(never(), never(), never());
	const none = await round(nothing, registered, vain.ask);
	expect(none.written).toBeUndefined();
	expect(none.tries[2]!.faults[0]).toMatchObject({ step: 2, of: "peach" });
	expect(vain.prompts).toHaveLength(3);
});

test("what still cannot be done after that is left out and told of, and so it is if nobody answers any more", async () => {
	const left = canned(bad(), bad(), bad());
	const { written, tries } = await round(nothing, registered, left.ask);
	expect(tries).toHaveLength(3);
	expect(JSON.stringify(written!.work)).not.toContain("moon");
	expect(written!.notes.join()).toContain("拾う（おばあさん）");
	// (`canned` throws once it has no more to say.)
	const gone = await round(nothing, registered, canned(bad()).ask);
	expect(JSON.stringify(gone.written!.work)).not.toContain("moon");
});

test("an answer that is no JSON, or no edits, is a fault of form", async () => {
	const { ask } = canned("Once upon a time", peachWork(), peachWork());
	const { written, tries } = await round(nothing, registered, ask);
	expect(written).toBeUndefined();
	const [first, second] = tries;
	expect(first!.faults).toMatchObject([
		{ step: 1, why: "the answer: it is not JSON" },
	]);
	expect(second!.faults[0]).toMatchObject({ step: 1 });
});

test("what nobody can be made to have is told of, not dropped", async () => {
	const work = peachWork();
	Object.assign(work.cast[0]!.person, {
		age: 3,
		hair: { kind: "bun", hat: "wreath" },
	});
	const { ask } = canned(answered(writes(work)), good);
	const { tries } = await round(nothing, everything, ask);
	expect(tries[0]!.faults).toMatchObject([
		{
			step: 2,
			of: "grandmother",
			why: "the person of grandmother: cannot have age 3",
			may: ["5"],
		},
		{
			step: 2,
			why: 'the person of grandmother: cannot have hair.hat "wreath"',
		},
	]);
	expect(tries[1]!.faults).toEqual([]);
});

test("a beard is asked for by its name: the writer is told the names, and is told them again with one that is none", () => {
	const [wrong] = misasked({ seed: 1, sex: 1, age: 60, look: { beard: 0.5 } });
	expect(wrong!.may).toEqual(beards.map(({ name }) => name));
	for (const { name } of beards) expect(traits).toContain(name);
	for (const name of wrong!.may!)
		expect(
			misasked({ seed: 1, sex: 1, age: 60, look: { beard: name } }),
		).toEqual([]);
});

test("a work that was broken before may be changed where it is not, and be broken no further", async () => {
	const broken = twoScenes();
	broken.scenes[0]!.beats[3]!.events[0]!.text = "";
	const work = broken as unknown as Work;
	const change = answered([{ op: "change", id: "e8", set: { pace: "slow" } }]);
	const worse = answered([
		{ op: "change", id: "e6", set: { text: "まあ。" } },
		{ op: "change", id: "e8", set: { to: "upstream" } },
	]);
	const { written } = await round(
		{ text: "ゆっくり", work, selected: ["e8"] },
		registered,
		canned(change).ask,
	);
	expect(written!.work).toEqual(
		edited(work, change.edits as never, registered).work as Work,
	);
	const { ask, prompts } = canned(worse, worse, worse);
	const again = await round({ text: "川へ", work }, registered, ask);
	expect(again.written).toBeUndefined();
	expect(again.tries[1]!.faults[0]).toMatchObject({ of: "e8" });
	expect(prompts[0]!.user).toContain(JSON.stringify(work));
});

test("whoever writes is not told what the work was made with, nor blamed for it", async () => {
	const madeWith = { stages: { "river-bank": 9 }, props: { "giant-peach": 1 } };
	const work = { ...twoScenes(), madeWith } as unknown as Work;
	// (With the first scene gone, that is told of beside the second.)
	const { ask, prompts } = canned(
		answered([
			{ op: "remove", id: "river" },
			{
				op: "change",
				id: "home",
				set: { begins: { at: { grandmother: "washing-place" } } },
			},
			{ op: "remove", id: "b6" },
		]),
	);
	const { written } = await round({ text: "土手だけ", work }, registered, ask);
	expect(written!.work.madeWith).toEqual(madeWith);
	expect(prompts[0]!.user).not.toContain("madeWith");
});

test("nothing need be changed, if what is asked for is not to be had", async () => {
	const work = peachWork() as unknown as Work;
	const { ask } = canned(answered([], ["踊り"]));
	const { written } = await round({ text: "踊って", work }, registered, ask);
	expect(written).toMatchObject({ work, edits: [], without: ["踊り"] });
});

test("of a long work, what is far from what is selected is told of in short", async () => {
	const long = peachWork();
	const [scene] = long.scenes;
	scene!.beats[0]!.events[0]!.text = "桃".repeat(120);
	scene!.title = "川".repeat(60);
	long.scenes = Array.from({ length: 20 }, (_, i) => ({
		...(JSON.parse(
			JSON.stringify(scene).replaceAll(
				/"id":"(\w+)"/g,
				(_, id: string) => `"id":"${id}-${i}"`,
			),
		) as NonNullable<typeof scene>),
	}));
	const { ask, prompts } = canned(answered([]));
	await round(
		{ text: "直して", work: long as unknown as Work, selected: ["e6-9"] },
		registered,
		ask,
	);
	const { user } = prompts[0]!;
	for (const near of ["e6-8", "e6-9", "e6-10", "river-0", "river-19"])
		expect(user).toContain(`"id":"${near}"`);
	for (const far of ["e6-1", "e6-7", "e6-11"])
		expect(user).not.toContain(`"id":"${far}"`);
});

test("all that may be chosen of a person is understood by whoever makes them", () => {
	for (const { way, label, ...choice } of choices) {
		expect(label).not.toMatch(/[a-z]/);
		const values =
			"kinds" in choice
				? choice.kinds.map(({ value }) => value)
				: [choice.low, choice.high];
		expect(values.length).toBeGreaterThan(1);
		for (const value of values) {
			const person = way.reduceRight<unknown>(
				(it, key) => ({ [key]: it }),
				value,
			);
			expect(everything.people!.misasked(person as never)).toEqual([]);
			// (Of a costume the role stands beside its world, and what only one world wears is had by its costumes.)
			if (typeof value !== "string") continue;
			const slot = way[1] as keyof typeof common;
			if (
				!spare.has(value) &&
				(way[0] !== "wear" ||
					(common[slot] ?? closet[slot]).some((it) => it.name === value))
			)
				expect(traits).toContain(value.split(".").at(-1)!);
		}
	}
});

test("of a long work what is spoken of is shown whole, and all of it if nobody knows what that is", async () => {
	const long = twoScenes() as unknown as Work;
	const [first, last] = [long.scenes[0]!, long.scenes.at(-1)!];
	long.scenes = [
		first,
		...Array.from({ length: 6 }, (_, i) => ({
			...last,
			id: `s${i}`,
			begins: "as-left" as const,
			beats: Array.from({ length: 30 }, (_, k) => ({
				id: `b${i}x${k}`,
				events: [
					{ id: `e${i}x${k}`, do: "narrate" as const, text: "語".repeat(60) },
				],
			})),
		})),
	];
	const seen = async (selected: string[]) => {
		const { ask, prompts } = canned(answered([]));
		await round({ text: "短く", work: long, selected }, registered, ask);
		return [first.id, "s0", "s1", "s2", "s3", "s4", "s5"].filter((_, i) =>
			prompts[0]!.user.includes(
				`"${long.scenes[i]!.beats.at(-1)!.events[0]!.id}"`,
			),
		);
	};
	const all = [first.id, "s0", "s1", "s2", "s3", "s4", "s5"];
	expect(await seen([])).toEqual(all);
	expect(await seen(["e3x5"])).toEqual(["s2", "s3", "s4"]);
	expect(await seen(["s5"])).toEqual(["s4", "s5"]);
	// Somebody is where they do something.
	expect(await seen([long.cast[0]!.id])).toEqual([first.id, "s0"]);
	expect(await seen(["nobody"])).toEqual(all);
});

test("what nobody can be asked for is told of, whatever it is called", () => {
	for (const name of ["constructor", "toString", "wings"])
		expect(misasked({ seed: 1, sex: 1, age: 40, [name]: 1 })).toEqual([
			{ why: `cannot have ${name} 1` },
		]);
});
