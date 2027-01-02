/** Rooms that a work puts together out of parts (src/play/set.ts): it says what is beside what, and nothing stands or sits in anything. */
import { expect, test } from "bun:test";
import { registered } from "../scripts/play/registered";
import { clashingIn } from "../scripts/write/clashing";
import { clashesIn } from "../scripts/write/clear";
import places from "../scripts/write/places.json";
import {
	check,
	cramped,
	edited,
	type StagePlan,
	type Work,
	withOwn,
} from "../src/play";
import type { WorkSet } from "../src/play/set";
import { layouts, planned } from "../src/algorithms/grounds";
import { facing, gap, routeOf } from "../src/play/ways";
import { openingOf, type Setting } from "../src/stages/rooms/set/opening";
import { clear } from "../src/stages/rooms/set/sight";
import type { Taken } from "../src/stages/site";
import { seenFrom, type View } from "../src/stages/view";

const classroom: WorkSet = {
	things: [
		{
			id: "blackboard",
			prop: "board",
			values: { kind: "green", words: "3x + 5 = 20", wide: 2.4, up: 0.9 },
			at: { in: "back" },
		},
		{
			id: "teacher-desk",
			prop: "table",
			values: { wide: 1.4, deep: 0.6, high: 0.8, stands: "box" },
			at: { of: "blackboard", side: "front", gap: "steps" },
		},
		{
			id: "desk",
			prop: "table",
			values: { wide: 0.65, deep: 0.45, high: 0.7 },
			at: { of: "teacher-desk", side: "front", gap: "steps" },
			faces: "back",
			row: { across: 3, deep: 2 },
		},
		{
			id: "seat",
			prop: "chair",
			at: { of: "desk", side: "back", each: true },
		},
	],
	spots: [
		{ id: "teacher", at: { of: "teacher-desk", side: "back" } },
		...[1, 2, 3, 4, 5, 6].map((i) => ({
			id: `pupil-${i}`,
			at: { sits: `seat-${i}` },
		})),
		{ id: "door-side", at: { in: "front-right" as const } },
	],
};
const sets: Record<string, NonNullable<Work["stages"]>[string]> = {
	...(places as unknown as NonNullable<Work["stages"]>),
	classroom: { like: "room", set: classroom },
};
/** Somebody at each of the first spots of a room, seated where that is a seat, if they do not all stand. */
function peopled(
	stage: NonNullable<Work["stages"]>[string],
	{ most = 6, stands = false } = {},
): Work {
	const spots = stage.set!.spots.slice(0, most);
	const cast = spots.map((_, i) => ({
		id: `one-${i}`,
		name: `その${i}`,
		person: {
			seed: 11 + 17 * i,
			sex: i % 2 ? 1 : -1,
			age: 24 + 9 * i,
			costume: "today.smart" as const,
		},
	}));
	const sits = spots.flatMap(({ at }, i) =>
		"sits" in at && !stands ? [{ who: `one-${i}`, on: at.sits }] : [],
	);
	return {
		format: 2,
		title: "部屋",
		seed: 1,
		cast,
		props: [],
		stages: { place: stage },
		scenes: [
			{
				id: "s1",
				title: "部屋",
				time: "day",
				stage: "place",
				seen: "by-rule",
				begins: {
					at: Object.fromEntries(spots.map(({ id }, i) => [`one-${i}`, id])),
				},
				beats: [
					{
						id: "b1",
						events: [
							...sits.map(({ who, on }, i) => ({
								id: `e${i}`,
								do: "sit" as const,
								who,
								on,
								already: true as const,
							})),
							{ id: "wait", do: "wait", long: "long" },
						],
					},
				],
			},
		],
	} as unknown as Work;
}
const planOf = (stage: NonNullable<Work["stages"]>[string]): StagePlan =>
	withOwn({ stages: { place: stage } }, registered).stages.place!;
const clashing = clashingIn(new URL("..", import.meta.url).pathname);
const none = { cast: [], props: [], scenes: [] } as unknown as Work;
const found = async (work: Work) => {
	const { clashes, looked } = await clashesIn(work, none, clashing);
	expect(looked).toBe(true);
	return clashes;
};

test.each(Object.entries(sets))(
	"%s: all of it has room, and everybody gets everywhere",
	(_, stage) => {
		const plan = planOf(stage);
		expect(plan.made?.amiss).toBeUndefined();
		const marks = Object.keys(plan.marks);
		expect(marks).toEqual(
			expect.arrayContaining(stage.set!.spots.map(({ id }) => id)),
		);
		for (const to of marks.slice(1))
			expect(
				routeOf(plan, marks[0]!, to),
				`${marks[0]} to ${to}`,
			).toBeDefined();
		for (const [a, one] of Object.entries(plan.marks))
			for (const [b, other] of Object.entries(plan.marks))
				if (a < b) expect(gap(one.at, other.at)).toBeGreaterThan(0.45);
	},
);

test.each(Object.entries(sets))(
	"%s: with people in it, nobody and nothing is in anything",
	async (_, stage) => {
		const work = peopled(stage);
		expect(check(work, registered).faults).toEqual([]);
		expect(await found(work)).toEqual([]);
		expect(await found(peopled(stage, { stands: true }))).toEqual([]);
	},
	60_000,
);

test("the same set is the same room each time, and is no other for what is asked first", () => {
	const stage = sets.classroom!;
	const { marks } = planOf(stage);
	planOf({ ...stage, values: { high: 3.4 } });
	expect(planOf(structuredClone(stage)).marks).toEqual(marks);
});

test("a chair at a desk looks at it, whatever side it is on", () => {
	for (const side of ["front", "back", "left", "right"] as const) {
		const { marks, fixtures } = planOf({
			like: "room",
			set: {
				things: [
					{
						id: "desk",
						prop: "table",
						values: { wide: 1.2, deep: 0.7 },
						at: { in: "middle" },
					},
					{ id: "seat", prop: "chair", at: { of: "desk", side } },
				],
				spots: [{ id: "who", at: { sits: "seat" } }],
			},
		});
		const { at, spot } = marks.who!;
		const off = facing(at, spot, 0) - facing(at, fixtures!.desk!.at, 0);
		expect(Math.cos(off), side).toBeGreaterThan(0.9);
	}
});

test("what is laid on a wide table is within reach of whoever stands at it, and a table that nobody is at has a spot of its own", () => {
	const { marks, places } = planOf({
		like: "room",
		set: {
			things: [
				{
					id: "counter",
					prop: "table",
					values: { wide: 1.8, deep: 0.7, high: 0.85 },
					at: { in: "middle" },
				},
				{
					id: "shelf",
					prop: "table",
					values: { wide: 0.8, deep: 0.5, high: 0.8 },
					at: { in: "back-left" },
				},
			],
			spots: [
				{ id: "cook", at: { of: "counter", side: "back" } },
				{ id: "helper", at: { of: "counter", side: "left" } },
			],
		},
	});
	expect(Object.keys(marks)).toEqual(
		expect.arrayContaining(["by-shelf", "cook", "helper"]),
	);
	expect(Object.keys(places!).toSorted()).toEqual([
		"counter-top",
		"counter-top-left",
		"counter-top-right",
		"shelf-top",
	]);
	expect(places!["shelf-top"]!.by).toEqual(["by-shelf"]);
	for (const [name, { at, by }] of Object.entries(places!))
		for (const mark of by)
			expect(gap(marks[mark]!.at, at), `${mark} to ${name}`).toBeLessThan(0.9);
	// (Whoever is at its end gets to what lies at that end, and not to its middle.)
	expect(places!["counter-top"]!.by).toEqual(["cook"]);
});

test("a desk on a platform is higher by that, and so are they who sit at it", () => {
	const { made } = planOf(sets.courtroom!);
	const levels = made!.levels.map(({ high }) => high);
	expect(Math.max(...levels)).toBeCloseTo(0.45, 5);
});

test("what cannot be is told of by its name, and is no room that is drawn wrongly", () => {
	const amissOf = (set: WorkSet) => planOf({ like: "room", set }).made?.amiss;
	const desk = {
		id: "desk",
		prop: "table",
		at: { in: "middle" as const },
	};
	expect(
		amissOf({
			things: [{ ...desk, at: { of: "nowhere", side: "front" } }],
			spots: [],
		}),
	).toEqual([{ id: "desk", is: "nothing", of: "nowhere" }]);
	expect(
		amissOf({
			things: [desk],
			spots: [{ id: "who", at: { sits: "desk" } }],
		}),
	).toEqual([{ id: "who", is: "seat", of: "desk" }]);
});

test("whoever is at a low block that goes down to the ground has room for their knees, and is still at it", () => {
	const off = (values: Record<string, string | number>) => {
		const { marks, places, fixtures } = planOf({
			like: "room",
			set: {
				things: [
					{
						id: "bench",
						prop: "table",
						values: { wide: 1.2, deep: 0.6, high: 0.65, ...values },
						at: { in: "middle" },
					},
				],
				spots: [{ id: "who", at: { of: "bench", side: "back" } }],
			},
		} as never);
		expect(places!["bench-top"]!.by).toContain("who");
		return gap(marks.who!.at, fixtures!.bench!.at);
	};
	expect(off({ stands: "box" }) - off({})).toBeGreaterThan(0.1);
	expect(off({ stands: "box" })).toBeLessThan(0.9);
	expect(off({ stands: "box", high: 0.9 })).toBeCloseTo(off({}), 1);
});

test("so many of a thing lie side by side on one table, none in another", () => {
	const { made, fixtures } = planOf({
		like: "room",
		set: {
			things: [
				{
					id: "counter",
					prop: "table",
					values: { wide: 1.8, deep: 0.6 },
					at: { in: "middle" },
				},
				{
					id: "bread",
					prop: "basket",
					values: { holds: "bread" },
					at: { on: "counter" },
					row: { across: 3, deep: 1 },
				},
			],
			spots: [{ id: "who", at: { of: "counter", side: "back" } }],
		},
	} as never);
	expect(made?.amiss).toBeUndefined();
	const loaves = [1, 2, 3].map((i) => fixtures![`bread-${i}`]!.at);
	const [a, b, c] = loaves as [never, never, never];
	expect(Math.min(gap(a, b), gap(b, c))).toBeGreaterThan(0.36);
});

test("the picture of a table has the heads of those who are at it in it", () => {
	const { shots, marks } = planOf({
		like: "room",
		set: {
			things: [
				{
					id: "counter",
					prop: "table",
					values: { wide: 1.8, deep: 0.6, high: 0.9, stands: "box" },
					at: { in: "middle" },
				},
				{
					id: "staff-chair",
					prop: "chair",
					at: { of: "counter", side: "back" },
				},
			],
			spots: [
				{ id: "clerk", at: { sits: "staff-chair" } },
				{ id: "asks", at: { of: "counter", side: "front" } },
			],
		},
	} as never);
	const { eye, to, fov } = shots["at-counter"]!;
	const flat = Math.hypot(to[0] - eye[0], to[2] - eye[2]);
	const middle = Math.atan2(to[1] - eye[1], flat);
	for (const [who, high] of [
		["clerk", 1.3],
		["asks", 1.7],
	] as const) {
		const { at } = marks[who]!;
		const up = Math.atan2(high - eye[1], gap([eye[0], eye[2]], at));
		expect(Math.abs(up - middle), who).toBeLessThan((fov * Math.PI) / 360);
	}
});

test("nobody's knees are in a table, high or low, that they take something from, write on or put something on", async () => {
	const tables = [0.75, 0.33].map((high, i) => ({
		id: `desk-${i}`,
		prop: "table",
		values: { high, wide: 1.2, deep: 0.5 },
		at: { in: i ? ("left" as const) : ("right" as const) },
	}));
	const does = (who: string, i: number) =>
		(
			[
				["pickUp", { what: `cup-${i}` }],
				["putDown", { what: `cup-${i}`, at: `desk-${i}-top` }],
				["pickUp", { what: `pen-${i}` }],
				["use", { what: `pen-${i}`, how: "write" }],
				["putDown", { what: `pen-${i}`, at: `desk-${i}-top-right` }],
			] as const
		).map(([act, rest], j) => ({ id: `d${i}${j}`, do: act, who, ...rest }));
	const work = peopled({
		name: "部屋",
		like: "room",
		set: {
			things: tables,
			spots: [0, 1].map((i) => ({
				id: `at-${i}`,
				at: { of: `desk-${i}`, side: "back" },
			})),
		},
	} as never);
	const [scene] = work.scenes;
	const [one, other] = [does("one-0", 0), does("one-1", 1)];
	const busy = {
		...work,
		props: [0, 1].flatMap((i) => [
			{ id: `cup-${i}`, name: "カップ", prop: "mug" },
			{ id: `pen-${i}`, name: "ペン", prop: "pen" },
		]),
		scenes: [
			{
				...scene,
				begins: {
					at: {
						...(scene!.begins as { at: object }).at,
						...Object.fromEntries(
							[0, 1].flatMap((i) => [
								[`cup-${i}`, `desk-${i}-top-left`],
								[`pen-${i}`, `desk-${i}-top-right`],
							]),
						),
					},
				},
				beats: one.map((event, j) => ({
					id: `b${j}`,
					events: [event, other[j]],
				})),
			},
		],
	} as unknown as Work;
	expect(check(busy, registered).faults).toEqual([]);
	expect(await found(busy)).toEqual([]);
}, 60_000);

test("whoever has their hands at the wheel of a seat is not in it with them", async () => {
	const pilot = {
		id: "s",
		title: "操縦室",
		stage: "cockpit",
		time: "day",
		begins: { at: { pilot: "captain" } },
		beats: [
			{
				id: "b",
				events: [
					{
						id: "sits",
						do: "sit",
						who: "pilot",
						on: "captains-seat",
						already: true,
					},
				],
			},
			{
				id: "c",
				events: [
					{
						id: "flies",
						do: "use",
						who: "pilot",
						what: "captains-seat",
						how: "drive",
					},
					{ id: "says", do: "say", who: "pilot", text: "下りていきます。" },
				],
			},
		],
	};
	const work = {
		...none,
		format: 2,
		title: "操縦室",
		seed: 1,
		cast: [{ id: "pilot", name: "機長", person: { costume: "today.smart" } }],
		scenes: [pilot],
	} as unknown as Work;
	expect(check(work, registered).faults).toEqual([]);
	expect(await found(work)).toEqual([]);
}, 60_000);

test("whoever lays a sheet on a table leans over it, and has no arm hang through it", async () => {
	const work = peopled({
		name: "部屋",
		like: "room",
		set: {
			things: [
				{
					id: "desk",
					prop: "table",
					values: { high: 0.8, wide: 1.2, deep: 0.7 },
					at: { in: "middle" },
				},
			],
			spots: [{ id: "at-it", at: { of: "desk", side: "back" } }],
		},
	} as never);
	const [scene] = work.scenes;
	const lays = {
		...work,
		props: [
			{
				id: "sheet",
				name: "刷り物",
				prop: "letter",
				values: { wide: 0.3, deep: 0.34 },
			},
		],
		scenes: [
			{
				...scene,
				begins: { at: { "one-0": "at-it", sheet: "one-0" } },
				beats: [
					{
						id: "b",
						events: [
							{
								id: "lays",
								do: "putDown",
								who: "one-0",
								what: "sheet",
								at: "desk-top",
							},
						],
					},
				],
			},
		],
	} as unknown as Work;
	expect(check(lays, registered).faults).toEqual([]);
	expect(await found(lays)).toEqual([]);
}, 60_000);

/** The faults of a work that has nothing but one room. */
const roomOf = (set: unknown): Work =>
	({
		...none,
		format: 2,
		title: "部屋",
		seed: 1,
		stages: { place: { like: "room", set } },
	}) as unknown as Work;
const desks = (across: number, deep: number) => ({
	things: [
		{
			id: "desk",
			prop: "table",
			values: { wide: 0.6 },
			row: { across, deep },
			at: { in: "middle" },
		},
		{ id: "seat", prop: "chair", at: { of: "desk", side: "back", each: true } },
	],
	spots: [{ id: "teacher", at: { in: "back" } }],
});

test("a table that two are at, one before the other, is no deeper than both can reach over", () => {
	const across = (deep: number, side: "front" | "left") => {
		const { marks } = withOwn(
			roomOf({
				things: [
					{
						id: "desk",
						prop: "table",
						values: { wide: 1.6, deep },
						at: { in: "middle" },
					},
				],
				spots: [
					{ id: "behind", at: { of: "desk", side: "back" } },
					{ id: "other", at: { of: "desk", side } },
				],
			}),
			registered,
		).stages.place!;
		return Math.abs(marks.behind!.at[1] - marks.other!.at[1]);
	};
	expect(across(0.9, "front")).toBeCloseTo(across(0.72, "front"), 5);
	expect(across(0.6, "front")).toBeLessThan(across(0.72, "front") - 0.05);
	// (Nobody has to get over one that all are at from other sides.)
	expect(across(0.9, "left")).toBeGreaterThan(across(0.72, "left") + 0.05);
});

test("whoever needs more room to stand up has their chair further from the table", () => {
	const far = (room?: number) => {
		const { fixtures } = withOwn(
			roomOf({
				things: [
					{ id: "desk", prop: "table", at: { in: "middle" } },
					{ id: "seat", prop: "chair", at: { of: "desk", side: "left" } },
				],
				spots: [
					{ id: "sits", at: { sits: "seat" }, ...(room && { room }) },
					{ id: "stands", at: { in: "front" } },
				],
			}),
			registered,
		).stages.place!;
		return Math.abs(fixtures!.desk!.at[0] - fixtures!.seat!.at[0]);
	};
	expect(far(0.2)).toBeCloseTo(far() + 0.2, 5);
});

test("whoever is there may be turned to what stands in the room as a film begins", () => {
	const work = peopled(sets.classroom!, { most: 1, stands: true });
	const why = (to: string) => {
		const [scene] = work.scenes;
		const { at } = scene!.begins as { at: Record<string, string> };
		const begins = { at, faces: { "one-0": to } };
		const film = { ...scene, seen: "as-film", begins };
		return check({ ...work, scenes: [film] } as unknown as Work, registered)
			.faults.map(({ why }) => why)
			.join();
	};
	expect(why("blackboard")).toBe("");
	expect(why("window-seat")).toContain("window-seat");
});

test("a row for which there is no room is told of and not dropped in silence, and one of fewer is what helps", () => {
	let work = roomOf(desks(6, 5));
	const [first] = cramped(work, registered);
	expect(first).toMatchObject({ kind: "noSpace", of: "place" });
	expect(first!.why).toContain("30 of desk");
	let times = 0;
	for (; times < 12; times++) {
		const [fault] = cramped(work, registered);
		if (!fault) break;
		work = edited(work, fault.fix, registered).work!;
	}
	expect(cramped(work, registered)).toEqual([]);
	const { fixtures } = withOwn(work, registered).stages.place!;
	expect(Object.keys(fixtures!).length).toBeGreaterThan(30);
	expect(check(work, registered).faults).toEqual([]);
});

test("more than anybody can wait for is not looked for, and is told of", () => {
	const many = Array.from({ length: 30 }, (_, i) => ({
		id: `lot-${i}`,
		prop: "chair",
		row: { across: 12, deep: 6 },
		at: { in: "middle" },
	}));
	const from = performance.now();
	const faults = cramped(roomOf({ things: many, spots: [] }), registered);
	expect(performance.now() - from).toBeLessThan(10_000);
	expect(faults.length).toBeGreaterThan(20);
});

test("a tall thing before somebody can be played, and is told of with what would help", () => {
	const work = roomOf({
		things: [
			{ id: "shelf", prop: "bookcase", at: { in: "front" } },
			{ id: "desk", prop: "table", at: { in: "middle" } },
		],
		spots: [{ id: "clerk", at: { of: "desk", side: "back" } }],
	});
	expect(check(work, registered).faults).toEqual([]);
	const [fault] = cramped(work, registered);
	expect(fault).toMatchObject({ kind: "hides" });
	const { work: better } = edited(work, fault!.fix, registered);
	expect(cramped(better!, registered)).toEqual([]);
});

test("names that are there twice, or that mean one of a row, are told of and break nothing", () => {
	const why = (set: unknown) =>
		check(roomOf(set), registered).faults.map((it) => it.why);
	const chair = { id: "a", prop: "chair", at: { in: "middle" } };
	const spots = [{ id: "x", at: { in: "front" } }];
	expect(
		why({ things: [chair, { ...chair, prop: "table" }], spots }),
	).toContain("two are called a");
	const row = { ...chair, id: "a", row: { across: 2 } };
	const same = { ...chair, id: "a-1", row: { across: 3 } };
	const by = { of: "a-1", side: "left", each: true };
	expect(
		why({ things: [row, same, { ...chair, id: "b", at: by }], spots }),
	).toContain("two are called a-1");
	const table = { ...row, prop: "table" };
	const cup = { id: "cup", prop: "mug", at: { on: "a-1", each: true } };
	expect(why({ things: [table, cup], spots })).toEqual([]);
	const pony = { ...chair, prop: "horse", values: { breed: "pony" } };
	expect(why({ things: [pony], spots }).join()).toContain("pony");
	// (Whoever has a spot called as the door is stands there.)
	const { marks } = planOf({
		like: "room",
		set: {
			things: [],
			spots: [
				{ id: "inside-door", at: { in: "middle" } },
				{ id: "y", at: { in: "front" } },
			],
		},
	} as never);
	expect(Math.hypot(...marks["inside-door"]!.at)).toBeLessThan(1.2);
});

test("all of a row have places of their own on them, however long its name is", () => {
	const id = "a-very-long-name-of-a-table-in-a-row";
	const { places: tops, shots } = planOf({
		like: "room",
		set: {
			things: [{ id, prop: "table", row: { across: 3 }, at: { in: "middle" } }],
			spots: [],
		},
	} as never);
	expect(Object.keys(tops!).filter((it) => it.endsWith("-top"))).toHaveLength(
		3,
	);
	expect(
		Object.keys(shots).filter((it) => it.startsWith("at-a-very")),
	).toHaveLength(3);
});

test("what stands beside each of a row is in none of the others, though it is wider than those are", () => {
	const row = { across: 2 };
	const table = { wide: 0.62, deep: 1.1, high: 0.72 };
	const set = {
		things: [
			{ id: "table", prop: "table", values: table, at: { in: "left" }, row },
			{
				id: "bed",
				prop: "bed",
				at: { of: "table", side: "front", each: true },
			},
		],
		spots: [{ id: "here", at: { in: "front" } }],
	} as WorkSet;
	const { fixtures, made } = planOf({ like: "room", set });
	expect(made?.amiss).toBeUndefined();
	const wide = registered.props.bed!.room!({}).size[0];
	const [one, other] = [fixtures!["bed-1"]!.at, fixtures!["bed-2"]!.at];
	expect(gap(one, other)).toBeGreaterThan(wide);
});

/** A market out of doors: stalls with what they sell, somebody behind each, and those who come. */
const market: WorkSet = {
	things: [
		{
			id: "fruit-table",
			prop: "table",
			values: { wide: 1.6, deep: 0.7 },
			at: { in: "left" },
		},
		{ id: "fruit", prop: "basket", at: { on: "fruit-table" } },
		{
			id: "bread-table",
			prop: "table",
			values: { wide: 1.6, deep: 0.7 },
			at: { in: "right" },
		},
		{
			id: "barrels",
			prop: "barrel",
			at: { in: "back" },
			row: { across: 4, deep: 2 },
		},
	],
	spots: [
		{ id: "fruit-seller", at: { of: "fruit-table", side: "back" } },
		{ id: "baker", at: { of: "bread-table", side: "back" } },
		{ id: "buyer", at: { of: "bread-table", side: "front" } },
		{ id: "comes", at: { in: "front" } },
	],
};
const squares = Object.keys(registered.stages).filter(
	(name) => name !== "room" && registered.stages[name]!.with,
);

test("out of doors as well a set is put where nothing stands, be there a fountain, trees or steps, and everybody gets everywhere", () => {
	expect(squares.length).toBeGreaterThanOrEqual(5);
	for (const like of squares)
		for (const values of [
			{},
			{ trees: "scattered", centre: "fountain" },
			{ trees: "corners", steps: 0.4 },
		]) {
			const plan = planOf({ like, values, set: market } as never);
			const marks = Object.keys(plan.marks);
			expect(marks).toEqual(
				expect.arrayContaining(market.spots.map(({ id }) => id)),
			);
			expect(
				plan.made!.amiss?.filter(({ is }) => is !== "hides") ?? [],
			).toEqual([]);
			for (const to of marks.slice(1))
				expect(routeOf(plan, marks[0]!, to), `${like}: ${to}`).toBeDefined();
		}
	const { taken } = planned("square", { centre: "fountain" }, 0);
	const [middle] = taken;
	const { marks, fixtures } = planOf({
		like: "stone-town",
		values: { centre: "fountain" },
		set: market,
	} as never);
	for (const { at } of [...Object.values(marks), ...Object.values(fixtures!)])
		expect(gap(at, [middle!.x, middle!.z])).toBeGreaterThan(middle!.round);
	expect(Object.keys(layouts)).toContain("square");
});

test("on a square nothing is raised, and one on which nothing is put is as it was", () => {
	const raised = {
		...market,
		things: market.things.map((it) => ({ ...it, raised: 0.3 })),
	};
	const { made } = planOf({ like: "stone-town", set: raised });
	expect(made!.levels).toEqual([]);
	const { marks } = withOwn(
		{ stages: { place: { like: "stone-town" } } } as never,
		registered,
	).stages.place!;
	expect(marks).toEqual(registered.stages["stone-town"]!.marks);
});

test("if it is asked for, what is tall stands where it hides nobody, and without that all is where it was", () => {
	const set: WorkSet = {
		things: [{ id: "shelf", prop: "bookcase", at: { in: "middle" } }],
		spots: [{ id: "behind", at: { in: "back" } }],
	};
	const was = planOf({ like: "room", set });
	expect(was.made!.amiss).toEqual([{ id: "shelf", is: "hides", of: "behind" }]);
	const now = planOf({ like: "room", set: { ...set, laid: 2 } });
	expect(now.made!.amiss).toBeUndefined();
	// (Where nobody is hidden all stays near to where it was: whoever is at the very front only steps back from there.)
	const stage = sets.classroom!;
	const { marks } = planOf(stage);
	const other = planOf({ ...stage, set: { ...stage.set!, laid: 2 } } as never);
	expect(Object.keys(other.marks)).toEqual(Object.keys(marks));
	for (const [id, { at }] of Object.entries(other.marks))
		expect(gap(at, marks[id]!.at)).toBeLessThan(1);
});

test("whoever cannot be got to does not keep the others from going about", () => {
	const plan = planOf({
		like: "stone-town",
		set: {
			things: [
				{
					id: "wall",
					prop: "barrel",
					at: { in: "middle" },
					row: { across: 12, deep: 6 },
				},
			],
			spots: [
				{ id: "here", at: { in: "front" } },
				{ id: "there", at: { in: "front-left" } },
			],
		},
	} as never);
	expect(routeOf(plan, "here", "there")).toBeDefined();
});

test("as it opens a set is seen so near that people are no dwarfs in an empty hall, and nobody in it stands behind another", () => {
	const shop = {
		things: [
			{ id: "counter", prop: "table", at: { in: "middle" } },
			{ id: "plant", prop: "furnishing", at: { in: "back-left" } },
		],
		spots: [
			{ id: "clerk", at: { of: "counter", side: "back" } },
			{ id: "buyer", at: { of: "counter", side: "left" } },
			{
				id: "next",
				at: { of: "buyer", side: "front" },
				faces: { to: "buyer" },
			},
		],
	};
	const seenIn = (laid: object) => {
		const set = { ...shop, ...laid } as unknown as WorkSet;
		const { marks, shots, reach = [] } = planOf({ like: "room", set });
		expect(
			reach.some((it) => it.includes("buyer") && it.includes("next")),
		).toBe(true);
		const see = seenFrom(shots.wide as unknown as View);
		return shop.spots.map(({ id }) => {
			const [feet, head] = [0, 1.7].map((up) => see(marks[id]!.at, up));
			return { x: head!.x, high: feet!.y - head!.y };
		});
	};
	const [was, now] = [seenIn({}), seenIn({ laid: 2 })];
	const high = (all: typeof was) => Math.min(...all.map((it) => it.high));
	expect(high(now)).toBeGreaterThan(Math.max(0.33, high(was)));
	for (const [i, a] of now.entries()) {
		expect(a.x).toBeGreaterThan(0.03);
		expect(a.x).toBeLessThan(0.97);
		for (const b of now.slice(i + 1))
			expect(Math.abs(a.x - b.x)).toBeGreaterThan(0.06);
	}
});

/** A place without walls, with so much in it, and two who stand there. */
const open = (taken: Taken[], all: { at: [number, number] }[]) => {
	const site = { off: { from: 12, to: 3.6 }, frames: () => true };
	const whole: View = { eye: [0, 1.5, 12], to: [0, 1.5, 0], fov: 50 };
	const setting = { taken, signs: [], site, floorAt: () => 0, whole };
	return openingOf(all, setting as unknown as Setting);
};
const thing = (at: [number, number], half: [number, number], high: number) =>
	({ of: "it", is: "thing", at, yaw: 0, half, low: 0, high }) as Taken;
const two: { at: [number, number] }[] = [{ at: [-1, 0] }, { at: [1, 0] }];

test("what stands far off to either side is no reason to see those who are there small", () => {
	const far = [-6, 6].map((x) => thing([x, -1], [0.5, 0.5], 1));
	const see = seenFrom(open(far, two));
	for (const { at } of two) {
		const high = see(at, 0).y - see(at, 1.7).y;
		expect(high).toBeGreaterThan(0.4);
		expect(Math.abs(see(at, 1.5).x - 0.5)).toBeLessThan(0.45);
	}
});

test("what is low and before somebody is seen past, and nobody is half behind another", () => {
	const bales = thing([-1, 1.2], [0.6, 0.3], 1.2);
	const { eye } = open([bales], two);
	expect(clear([0, 1.5, 8], [-1, 1.15, 0], [bales])).toBe(false);
	expect(clear(eye, [-1, 1.15, 0], [bales])).toBe(true);
	const behind: typeof two = [{ at: [0, 0] }, { at: [0.3, -1.5] }];
	const see = seenFrom(open([], behind));
	const [a, b] = behind.map(({ at }) => see(at, 1.5).x);
	expect(Math.abs(a! - b!)).toBeGreaterThan(0.08);
});
