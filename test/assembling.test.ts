/** Who writes a work is told what there is for it, and is asked again for what cannot be played or stands in something else. */
import { expect, test } from "bun:test";
import tale from "./fixtures/peach-house.json" with { type: "json" };
import { registered } from "../scripts/play/registered";
import type { Clash } from "../scripts/play/clashes/look";
import { findingWith } from "../scripts/write/finding";
import { changedIn, clashesIn, putApart } from "../scripts/write/clear";
import { round } from "../scripts/write/round";
import {
	check,
	type Edit,
	edited,
	emptyWork,
	form,
	withOwn,
} from "../src/play";
import { canned } from "./canned";
import { real, work as actedWork } from "./acted.fixture";

const work = form.parse(tale);
const title = (to: string): Edit =>
	({ op: "change", set: { title: to } }) as Edit;
const answer = (...edits: unknown[]) => ({
	says: "しました",
	without: [],
	edits,
});
const wrong = answer({ op: "remove", id: "nobody-is-called-so" });
const right = answer(title("ももの家"));
const asked = { text: "題を変えて", work };

test("a work that cannot be played is put right twice at the most, and only once for whoever watches", async () => {
	const twice = canned(wrong, wrong, right);
	const { written, tries } = await round(asked, registered, twice.ask);
	expect(tries.map(({ faults }) => faults.length > 0)).toEqual([
		true,
		true,
		false,
	]);
	expect(written?.work.title).toBe("ももの家");
	const never = canned(wrong, wrong, wrong);
	const none = await round(asked, registered, never.ask);
	expect(none.written).toBeUndefined();
	expect(none.tries).toHaveLength(3);
});

test("one fault that is behind another is put right with it: what goes into no pocket is had in the hand, and not taken out", async () => {
	const [river] = work.scenes;
	const begins = { ...(river!.begins as object), are: { washing: "kept" } };
	const events = [
		{ id: "told", do: "narrate", text: "むかしむかし。" },
		{
			id: "out",
			do: "use",
			who: "grandmother",
			what: "washing",
			how: "take-out",
		},
	];
	const { ask, prompts } = canned(
		answer(
			{ op: "change", id: "river", set: { begins } },
			{
				op: "addBeat",
				to: "river",
				beat: { id: "b0", events },
				place: "first",
			},
		),
	);
	const { written } = await round(asked, registered, ask);
	expect(prompts).toHaveLength(1);
	const [first] = written!.work.scenes;
	expect(first!.begins).toMatchObject({ are: {} });
	expect(first!.beats[0]!.events.map(({ id }) => id)).toEqual(["told"]);
	expect(written!.without).toEqual([]);
});

test("what was found is told before the request, and what cannot be found is done without", async () => {
	const { ask, prompts } = canned(right);
	const finding = async () => ["FOUND: a court of law"];
	await round(asked, registered, ask, undefined, { finding });
	const { user } = prompts[0]!;
	expect(user.indexOf("FOUND: a court")).toBeGreaterThan(0);
	expect(user.indexOf("FOUND: a court")).toBeLessThan(
		user.indexOf("The request:"),
	);
	const mute = findingWith(
		async () => ({ text: "not JSON" }),
		() => registered,
	);
	expect(await mute("法廷", emptyWork())).toEqual([]);
	const nothing = findingWith(
		async () => ({ text: JSON.stringify({ place: "", things: [] }) }),
		() => registered,
	);
	expect(await nothing("色を赤に", work)).toEqual([]);
});

const clash = (one: string, other: string, deep: number): Clash => ({
	scene: work.scenes[0]!.id,
	one,
	other,
	at: [1],
	shown: [1],
	worst: 1,
	during: [],
	often: [],
	deep,
	way: [1, 0, 0],
	place: [0, 1, 0],
});

test("bodies that go through one another are told of, and an answer with less of that is taken", async () => {
	const [who] = work.cast;
	const { id } = work.scenes[0]!;
	const called = (to: string) =>
		answer({ op: "change", id, set: { title: to } });
	const { ask, prompts } = canned(called("一度目"), called("二度目"));
	const { written, tries } = await round(asked, registered, ask, undefined, {
		clashing: async ({ scenes }) =>
			scenes[0]!.title === "一度目" ? [clash(who!.id, "room:shelf", 0.4)] : [],
	});
	expect(tries.map(({ clashes }) => clashes?.length)).toEqual([1, 0]);
	expect(prompts[1]!.user).toContain("40 cm");
	expect(written?.work.scenes[0]!.title).toBe("二度目");
	expect(written?.without).toEqual([]);
	// (No better the second time: the first is kept, and whoever asked is told.)
	const same = await round(
		asked,
		registered,
		canned(called("一度目"), called("一度目")).ask,
		undefined,
		{
			clashing: async ({ scenes }) =>
				scenes[0]!.title === "一度目"
					? [clash(who!.id, "room:shelf", 0.4)]
					: [],
		},
	);
	expect(same.written?.notes.join()).toContain("重なって見える所が残りました");
	// (So does one that had to be put right before it could be played.)
	const late = canned(wrong, called("一度目"), called("二度目"));
	const third = await round(asked, registered, late.ask, undefined, {
		clashing: async ({ scenes }) =>
			scenes[0]!.title === "一度目" ? [clash(who!.id, "room:shelf", 0.4)] : [],
	});
	expect(late.prompts[2]!.user).toContain("40 cm");
	expect(third.written?.work.scenes[0]!.title).toBe("二度目");
});

test("whoever leans on a chair with a bag on their back is without it, but not if it was asked for", async () => {
	const [who, ...others] = work.cast;
	const id = who!.id;
	const slungOf = (it: typeof work) =>
		(it.cast[0]!.person.wear as { slung?: string } | undefined)?.slung;
	const clashing = async (it: typeof work) =>
		slungOf(it) === "none" ? [] : [clash(id, "chairs-1", 0.22)];
	const done = await putApart(
		work,
		[clash(id, "chairs-1", 0.22)],
		registered,
		clashing,
	);
	expect(slungOf(done.work)).toBe("none");
	expect(done.left).toEqual([]);
	const laden = {
		...work,
		cast: [
			{ ...who!, person: { ...who!.person, wear: { slung: "rucksack" } } },
			...others,
		],
	} as typeof work;
	const kept = await putApart(
		laden,
		[clash(id, "chairs-1", 0.22)],
		registered,
		clashing,
	);
	expect(kept.work).toBe(laden);
	expect(kept.left).toHaveLength(1);
});

test("whose arm goes into something as they make a sign does without it, but not without what was there before; and whoever is broad gets more room", async () => {
	const like = {
		like: "room",
		set: {
			things: [{ id: "desk", prop: "table", at: { in: "middle" } }],
			spots: [{ id: "by-it", at: { of: "desk", side: "back" } }],
		},
	};
	const scene = {
		id: "s",
		title: "部屋",
		stage: "office",
		time: "day",
		begins: { at: { ann: "by-it" } },
		beats: [
			{
				id: "b",
				events: [
					{ id: "tells", do: "say", who: "ann", text: "ここです。" },
					{ id: "sign", do: "gesture", who: "ann", how: "nod" },
				],
			},
		],
	};
	const one = {
		...emptyWork(),
		cast: [{ id: "ann", name: "アン", person: {} }],
		stages: { office: like },
		scenes: [scene],
	} as unknown as typeof work;
	const deep = { ...clash("ann", "desk", 0.05), scene: "s" };
	const at = withOwn(one, registered).stages.office!.marks["by-it"]!.at;
	const amiss = {
		...deep,
		during: ["sign"],
		often: ["sign"],
		place: [at[0], 1, at[1]],
	} as Clash;
	const signs = (it: typeof one) => JSON.stringify(it).includes("sign");
	const apart = (before: typeof one, still: (it: typeof one) => boolean) =>
		putApart(
			one,
			[amiss],
			registered,
			async (it) => (still(it) ? [amiss] : []),
			{ before },
		);
	const quiet = await apart(emptyWork(), signs);
	expect(quiet.left).toEqual([]);
	expect(quiet.edits).toEqual([{ op: "remove", id: "sign" }]);
	expect(quiet.gone.map(({ id }) => id)).toEqual(["sign"]);
	expect((await apart(one, signs)).left).toHaveLength(1);
	const farOf = (it: typeof one) => {
		const { marks, fixtures } = withOwn(it, registered).stages.office!;
		return Math.abs(marks["by-it"]!.at[1] - fixtures!.desk!.at[1]);
	};
	const broad = await apart(one, (it) => farOf(it) < farOf(one) + 0.07);
	expect(broad.left).toEqual([]);
	expect(check(broad.work, registered).faults).toEqual([]);
	// (So it goes in a scene that only goes on from that one.)
	const [first] = one.scenes;
	const next = {
		...one,
		scenes: [
			{
				...first!,
				beats: [
					{ id: "b0", events: [{ id: "e0", do: "wait", long: "short" }] },
				],
			},
			{ ...first!, id: "s2", begins: "as-left" },
		],
	} as unknown as typeof work;
	const later = { ...amiss, scene: "s2" };
	const goes = (still: (it: typeof one) => boolean) =>
		putApart(next, [later], registered, async (it) =>
			still(it) ? [later] : [],
		);
	expect((await goes(signs)).edits).toEqual([{ op: "remove", id: "sign" }]);
	const far = await goes((it) => farOf(it) < farOf(next) + 0.07);
	expect(far.left).toEqual([]);
	expect(far.work.stages!.office!.set!.spots[0]!.room).toBeGreaterThan(0.05);
});

test("a scene that goes on from one in which somebody has come to be elsewhere is looked at again too, but not for a word", () => {
	const [first, ...rest] = work.scenes;
	const next = { ...first!, id: "after", begins: "as-left" as const };
	const before = { ...work, scenes: [first!, next, ...rest] };
	const to = (beats: unknown) =>
		changedIn(
			{ ...before, scenes: [{ ...first!, beats }, next, ...rest] } as never,
			before,
		);
	expect(to(first!.beats.slice(1))).toContain("after");
	const [one, ...others] = first!.beats;
	const said = { id: "new", do: "narrate", text: "それから。" };
	expect(to([{ ...one!, events: [...one!.events, said] }, ...others])).toEqual([
		first!.id,
	]);
});

test("changing who was transformed checks the next scene for collisions", async () => {
	const transformed = (on: string) =>
		form.parse(
			actedWork([[{ do: "cast", how: "change", on, into: "kuro" }]], {
				props: { kuro: "horse" },
				next: { begins: "as-left", beats: [[{ do: "wait", long: "short" }]] },
			}),
		);
	const before = transformed("ann");
	const after = transformed("ben");
	expect(check(before, real).faults).toEqual([]);
	expect(check(after, real).faults).toEqual([]);
	const collision = { ...clash("ann", "kuro", 0.1), scene: "s1" };
	const found = await clashesIn(after, before, async (one, scenes) =>
		one === after && scenes?.includes("s1") ? [collision] : [],
	);
	expect(found.clashes).toEqual([collision]);
});

test("a hand in an open box for what lies in it is meant, and so are those of whoever does somebody's hair", async () => {
	const events = [
		{ id: "takes", do: "pickUp", who: "ann", what: "toy" },
		{ id: "combs", do: "gesture", who: "ann", how: "tend", to: "ben" },
		{ id: "waves", do: "gesture", who: "ann", how: "wave", to: "ben" },
	];
	const at = { ann: "centre", ben: "centre", toy: "box", box: "centre" };
	const one = {
		...emptyWork(),
		cast: [{ id: "ann" }, { id: "ben" }],
		props: [{ id: "toy" }, { id: "box" }],
		scenes: [{ id: "s", begins: { at }, beats: [{ id: "b", events }] }],
	} as unknown as typeof work;
	const told = async (id: string, other: string, deep: number) => {
		const during = [id];
		const own = { ...clash("ann", other, deep), scene: "s", during };
		return (await clashesIn(one, emptyWork(), async () => [own])).clashes
			.length;
	};
	expect(await told("takes", "box", 0.2)).toBe(0);
	expect(await told("takes", "ben", 0.2)).toBe(1);
	expect(await told("combs", "ben", 0.17)).toBe(0);
	expect(await told("waves", "ben", 0.17)).toBe(1);
});

/** A room of its own as the first scene, with a line by somebody who is there. */
const madeAs = (set: object, at: string) =>
	answer(
		{ op: "change", set: { stages: { hall: { like: "room", set } } } },
		{ op: "addCast", person: { id: "ann", name: "アン", person: {} } },
		{
			op: "addScene",
			scene: {
				title: "部屋",
				stage: "hall",
				time: "day",
				begins: { at: { ann: at } },
				beats: [{ events: [{ do: "say", who: "ann", text: "ここです。" }] }],
			},
		},
	);
const nothing = { text: "", work: emptyWork() };

test("a room that is too full has fewer of a row in it, and whoever asked is told", async () => {
	const full = {
		things: [
			{
				id: "desk",
				prop: "table",
				values: { wide: 0.6 },
				row: { across: 6, deep: 5 },
				at: { in: "middle" },
			},
			{
				id: "seat",
				prop: "chair",
				at: { of: "desk", side: "back", each: true },
			},
		],
		spots: [{ id: "front", at: { in: "back" } }],
	};
	const { ask, prompts } = canned(madeAs(full, "front"));
	const { written } = await round(nothing, registered, ask);
	expect(prompts).toHaveLength(1);
	expect(written!.notes.join()).toMatch(
		/部屋に入りきらない物を\d+個減らしました/,
	);
	const again = edited(emptyWork(), written!.edits, registered);
	expect(again.work).toEqual(written!.work);
});

test("nobody is put behind what is tall: it stands elsewhere, and where there is no such place whoever asked is told, and nobody is asked again", async () => {
	const shelf = { id: "shelf", prop: "bookcase", at: { in: "middle" } };
	const hiddenIn = (one: { stages?: unknown }) => {
		const { made } = withOwn(one as typeof work, registered).stages.hall!;
		return (made!.amiss ?? []).filter(({ is }) => is === "hides");
	};
	for (const at of [{ in: "back" }, { of: "shelf", side: "back" }]) {
		const spots = [{ id: "behind", at }];
		const given = madeAs({ things: [shelf], spots }, "behind");
		// (So it would be without it.)
		const as = edited(emptyWork(), given.edits as Edit[], registered).work!;
		expect(hiddenIn(as)).toHaveLength(1);
		const { ask, prompts } = canned(given);
		const { written } = await round(nothing, registered, ask);
		expect(prompts).toHaveLength(1);
		expect(hiddenIn(written!.work)).toEqual([]);
	}
	// (Not of a place before a table that is there by itself, if nobody goes there.)
	const table = { id: "table", prop: "table", at: { in: "back" } };
	const before = { of: "table", side: "front", gap: "steps" };
	const alone = {
		things: [table, { id: "shelf", prop: "bookcase", at: before }],
		spots: [{ id: "side", at: { in: "front-right" } }],
	};
	const { stages } = edited(
		emptyWork(),
		madeAs(alone, "side").edits as Edit[],
		registered,
	).work!;
	const { made } = withOwn({ stages }, registered).stages.hall!;
	expect(made!.amiss).toContainEqual({
		id: "shelf",
		is: "hides",
		of: "by-table",
	});
	const once = canned(madeAs(alone, "side"));
	await round(nothing, registered, once.ask);
	expect(once.prompts).toHaveLength(1);
});

test("what could not be looked at in time is told of, and what was so before is not held against what is new", async () => {
	const called = answer({
		op: "change",
		id: work.scenes[0]!.id,
		set: { title: "川辺" },
	});
	const late = await round(asked, registered, canned(called).ask, undefined, {
		clashing: async () => undefined,
	});
	expect(late.written!.notes.join()).toContain("確かめられませんでした");
	const who = work.cast[0]!.id;
	const [old, fresh] = [
		clash(who, "room:shelf", 0.3),
		clash(who, "washing", 0.1),
	];
	const had = new Set([
		[old.scene, ...[old.one, old.other].toSorted()].join(" "),
	]);
	const moved = await putApart(work, [fresh], registered, async () => [old], {
		had,
	});
	expect(moved.left).toEqual([]);
});
