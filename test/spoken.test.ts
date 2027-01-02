/** From where whoever speaks is seen in a room that a work puts together: from before them, whomever they turn to; and older stages are seen as they were. */
import { expect, test } from "bun:test";
import { registered } from "../scripts/play/registered";
import {
	check,
	sceneAt,
	type StagePlan,
	timetables,
	type Work,
	withOwn,
} from "../src/play";
import { gazing } from "../src/play/spoken";
import type { WorkSet } from "../src/play/set";
import { createView } from "../src/player/view";
import { beat, body, type Loose } from "./play.fixture";

const EYES = 1.5;
const set: WorkSet = {
	things: [
		{
			id: "desk",
			prop: "table",
			values: { wide: 1.4, deep: 0.7, high: 0.75 },
			at: { in: "back" },
		},
		{ id: "chair", prop: "chair", at: { of: "desk", side: "back" } },
		{
			id: "case",
			prop: "bookcase",
			at: { in: "back-left" },
		},
	],
	spots: [
		{ id: "boss-place", at: { sits: "chair" } },
		{ id: "left-place", at: { in: "left" } },
		{ id: "right-place", at: { of: "left-place", side: "left" } },
		{ id: "front-place", at: { in: "front" }, faces: "back" },
	],
};
const at = {
	ann: "boss-place",
	ben: "left-place",
	cat: "right-place",
	dan: "front-place",
};
const says = (who: string) => ({
	do: "say",
	who,
	text: "それは、たしかにそのとおりだと思います。",
});
/** Each of them speaks to another, and one goes from here to there. */
const beats = [
	beat(
		"b0",
		{ id: "sits", do: "sit", who: "ann", on: "chair", already: true },
		{ id: "e0", do: "wait", long: "long" },
	),
	...(
		[
			["ann", "dan"],
			["dan", "ann"],
			["ben", "cat"],
			["cat", "ben"],
			["dan", "cat"],
			["ann", "ben"],
			["cat", "ann"],
			["ben", "dan"],
			["cat", "dan"],
			["ben", "ann"],
			["cat", "ann"],
			["ben", "ann"],
		] as const
	).map(([who, to], i) =>
		beat(
			`b${i + 1}`,
			{ id: `look${i}`, do: "look", who, at: to },
			{ id: `say${i}`, ...says(who) },
		),
	),
];
function told(
	stage: string,
	begins: Loose,
	own?: Work["stages"],
	asked?: Loose[],
	/** What the first of them has in their hands: a prop. */
	held?: string,
	/** Whoever speaks is to be seen from before them, wherever they are. */
	marked = false,
) {
	const judged = check(
		{
			format: 2,
			title: "部屋",
			seed: 1,
			cast: Object.keys(begins).map((id) => ({ id, name: id, person: {} })),
			props: held ? [{ id: "held", name: "物", prop: held }] : [],
			...(own && { stages: own }),
			scenes: [
				{
					id: "s",
					title: "場面",
					stage,
					time: "day",
					seen: asked ? "as-film" : "by-rule",
					...(marked && { faced: true }),
					begins: {
						at: { ...begins, ...(held && { held: Object.keys(begins)[0] }) },
					},
					beats: asked ?? (own ? beats : beats.slice(2)),
				},
			],
		},
		registered,
	);
	expect(judged.faults.map((it) => it.why)).toEqual([]);
	const all = withOwn({ stages: own }, registered);
	const table = timetables(judged as never, all, {
		bodies: Object.fromEntries(Object.keys(begins).map((id) => [id, body])),
	})[0]!;
	return { table, plan: all.stages[stage]! };
}
const office: NonNullable<Work["stages"]> = {
	office: { like: "room", set },
} as never;

/** The part of all that is said in which the face of whoever says it is turned to the lens, and in the picture. */
function faced({
	table,
	plan,
}: {
	table: ReturnType<typeof told>["table"];
	plan: StagePlan;
}) {
	const heights = { groundAt: () => 0, eyes: () => EYES };
	const look = gazing(table, plan, {
		at: new Map(),
		people: new Set(),
	} as never);
	const moments = table.words.flatMap(({ who, from, to }) =>
		who === undefined
			? []
			: [0.25, 0.5, 0.75, 0.95].map((t) => ({
					who,
					t: from + (to - from) * t,
				})),
	);
	const good = moments.filter(({ who, t }) => {
		const { eye, to, fov } = createView().seen(
			sceneAt(table, t),
			plan,
			heights,
		);
		const { at, yaw } = look(who, t);
		const [x, z] = [eye[0] - at[0], eye[2] - at[1]];
		const off = Math.cos(Math.atan2(x, z) - yaw);
		const line = Math.atan2(to[0] - eye[0], to[2] - eye[2]);
		const aside = Math.cos(Math.atan2(-x, -z) - line);
		const half = Math.atan(Math.tan((fov * Math.PI) / 360) * (16 / 9));
		return off > Math.cos((100 * Math.PI) / 180) && aside > Math.cos(half);
	});
	return good.length / moments.length;
}

test("whoever speaks in a room that is put together is seen from before them, whomever they speak to", () => {
	expect(faced(told("office", at, office))).toBeGreaterThanOrEqual(0.95);
});

test("whoever is asked for from the front is seen from before them as they speak, though they turn to somebody else", () => {
	const { table, plan } = told(
		"office",
		at,
		office,
		(["ben", "cat", "dan"] as const).flatMap((who, i, all) => [
			beat(
				`f${i}`,
				{ id: `shot${i}`, do: "shot", on: who, size: "chest", from: "front" },
				{ id: `at${i}`, do: "look", who, at: all[(i + 1) % 3]! },
				{ id: `tells${i}`, ...says(who) },
			),
		]),
	);
	expect(table.shots.some(({ camera }) => camera?.frame?.asked)).toBe(true);
	expect(faced({ table, plan })).toBeGreaterThanOrEqual(0.95);
});

test("whoever only listens is seen from before them as well, if the picture is of them alone", () => {
	const people = [
		["ben", "ann"],
		["cat", "dan"],
		["dan", "cat"],
		["ann", "ben"],
	] as const;
	const { table, plan } = told(
		"office",
		at,
		office,
		people.map(([who, to], i) =>
			beat(
				`h${i}`,
				{ id: `shot${i}`, do: "shot", on: who, size: "chest" },
				{ id: `at${i}`, do: "look", who, at: to },
				{ id: `long${i}`, do: "wait", long: "long" },
			),
		),
	);
	const look = gazing(table, plan, {
		at: new Map(),
		people: new Set(),
	} as never);
	const heights = { groundAt: () => 0, eyes: () => EYES };
	const alone = table.shots.filter(({ camera }) =>
		camera?.frame?.of.every((it) => it && !it.thing),
	);
	expect(alone.length).toBeGreaterThanOrEqual(people.length);
	for (const { camera, from } of alone) {
		const { of } = camera!.frame!;
		if (of.length !== 1) continue;
		// (It is this that has the lens go round what stands before them, and not behind their back.)
		expect(camera!.frame!.speaks?.map(({ who }) => who)).toContain(of[0]!.id);
		const t = from + 1.2;
		const { at: stands, yaw } = look(of[0]!.id, t);
		const { eye } = createView().seen(sceneAt(table, t), plan, heights);
		const off = Math.atan2(eye[0] - stands[0], eye[2] - stands[1]) - yaw;
		expect(Math.cos(off)).toBeGreaterThan(0.3);
	}
});

test("no picture there is cut to and away again at once, and none goes on without whoever speaks", () => {
	const { table } = told("office", at, office);
	const { shots } = table;
	for (const [i, { from }] of shots.entries())
		if (i) expect(from - shots[i - 1]!.from).toBeGreaterThanOrEqual(1);
	expect(shots.map(({ from }) => from)).toEqual(
		shots.map(({ from }) => from).toSorted((a, b) => a - b),
	);
});

test("on the stages that there were, the rule takes the pictures that it took", () => {
	const { table } = told("room", {
		ann: "behind-table",
		ben: "inside-door",
		cat: "by-the-window",
		dan: "floor-middle",
	});
	expect(table.shots.length).toBeGreaterThan(3);
	expect(table.shots.some(({ camera }) => camera?.frame)).toBe(false);
});

test("a place that nobody is at is not looked at as if somebody were: what is there is seen, or all of the room", () => {
	const { table } = told("office", { ann: "boss-place" }, office, [
		beat(
			"o0",
			{ id: "shot0", do: "shot", shot: "at-left-place" },
			{ id: "says0", ...says("ann") },
		),
		beat(
			"o1",
			{ id: "shot1", do: "shot", shot: "at-boss-place" },
			{ id: "says1", ...says("ann") },
		),
	]);
	expect(new Set(table.shots.map(({ shot }) => shot))).toEqual(
		new Set(["wide", "at-boss-place"]),
	);
	expect(table.shots.at(-1)!.shot).toBe("at-boss-place");
});

test("whoever speaks as they bend to something is seen whole, and not over a shoulder where their face would be if they stood", () => {
	const { table } = told(
		"office",
		{ ben: "left-place", cat: "right-place" },
		{
			office: {
				like: "room",
				set: {
					...set,
					things: [
						...set.things,
						{
							id: "low",
							prop: "table",
							values: { high: 0.4 },
							at: { in: "left" },
						},
					],
					spots: [
						{ id: "left-place", at: { of: "low", side: "back" } },
						{ id: "right-place", at: { of: "low", side: "front" } },
					],
				},
			},
		} as never,
		[
			beat(
				"w0",
				{
					id: "shot0",
					do: "shot",
					how: "over-shoulder",
					on: "ben",
					with: "cat",
				},
				{ id: "wipes", do: "use", who: "ben", what: "held", how: "wipe" },
				{ id: "says0", ...says("ben") },
			),
		],
		"dish-towel",
	);
	const { frame } = table.shots.at(-1)!.camera!;
	expect(frame!.of.map((it) => it?.id)).toEqual(["ben"]);
	expect(frame).toMatchObject({ size: "whole", from: "front" });
	expect(frame!.past).toBeUndefined();
});

test("a scene that asks for it has whoever speaks seen from before them on any stage, and one that does not is seen as it was", () => {
	const people = {
		ann: "behind-table",
		ben: "inside-door",
		cat: "by-the-window",
		dan: "floor-middle",
	};
	const facedOf = (marked: boolean) =>
		faced(told("room", people, undefined, undefined, undefined, marked));
	expect(facedOf(true)).toBeGreaterThanOrEqual(0.9);
	expect(facedOf(true)).toBeGreaterThan(facedOf(false));
	// (Where the stage's own pictures have all of them from before them, it goes by those.)
	const [pilot, other] = ["captain", "first-officer"];
	const shots = (marked: boolean) =>
		told(
			"cockpit",
			{ ann: pilot, ben: other },
			undefined,
			[beat("c0", { id: "c1", ...says("ann") })],
			undefined,
			marked,
		).table.shots.map(({ shot, from }) => [shot, from]);
	expect(shots(true)).toEqual(shots(false));
});
