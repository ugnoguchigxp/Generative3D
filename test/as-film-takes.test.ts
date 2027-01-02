/** Pictures of a film that take their time: once all the way round, and from the feet up to the face. And what is read on the front of something deep. */
import { expect, test } from "bun:test";
import { registered } from "../scripts/play/registered";
import { check, sceneAt, TAKES, timetables } from "../src/play";
import { createView } from "../src/player/view";
import { lightAt } from "../src/stages/hours";
import { body, type Loose } from "./play.fixture";

const EYES = 1.5;
const work = (stage: string, shot: Loose, more: Loose = {}) => ({
	format: 2,
	title: "映画",
	seed: 1,
	cast: [{ id: "ann", name: "アン", person: {} }],
	props: [],
	...more,
	scenes: [
		{
			id: "s",
			title: "場面",
			stage,
			time: "day",
			seen: "as-film",
			begins: { at: { ann: Object.keys(registered.stages[stage]!.marks)[0]! } },
			...(more.scene as Loose),
			beats: [{ id: "b", events: [{ id: "e", do: "shot", ...shot }] }],
		},
	],
	scene: undefined,
});
function filmed(stage: string, shot: Loose, more?: Loose) {
	const { scene: _, ...asked } = work(stage, shot, more);
	const judged = check(JSON.parse(JSON.stringify(asked)), registered);
	expect(judged.faults.map((it) => it.why)).toEqual([]);
	if (!judged.work) throw new Error("that is no work");
	const table = timetables(judged, registered, { bodies: { ann: body } })[0]!;
	const heights = { groundAt: () => 0, eyes: () => EYES };
	const long = table.to - table.from;
	return {
		long,
		seen: Array.from({ length: 57 }, (_, i) =>
			createView().seen(
				sceneAt(table, table.from + ((long - 0.01) * i) / 56),
				registered.stages[stage]!,
				heights,
			),
		),
	};
}
/** Degrees that the lens goes round what it looks at, all in all. */
function round({ seen }: ReturnType<typeof filmed>) {
	const ways = seen.map(({ eye, to }) =>
		Math.atan2(eye[0] - to[0], eye[2] - to[2]),
	);
	return ways.slice(1).reduce((sum, way, i) => {
		const by = way - ways[i]!;
		return (
			sum + (Math.abs(Math.atan2(Math.sin(by), Math.cos(by))) * 180) / Math.PI
		);
	}, 0);
}

test("all-round goes once all the way round where a place is built on all sides, and else only before them", () => {
	const shot = { on: "ann", how: "all-round" };
	const whole = filmed("log-yard", shot);
	expect(whole.long).toBeGreaterThanOrEqual(TAKES["all-round"]);
	expect(round(whole)).toBeGreaterThan(330);
	expect(round(whole)).toBeLessThan(362);
	const park = registered.stages["city-park"]!;
	expect(park.around ?? park.roam ?? park.within).toBeUndefined();
	const half = round(filmed("city-park", shot));
	expect(half).toBeGreaterThan(60);
	expect(half).toBeLessThan(141);
});
test("rise goes from their feet up to their face, and stays there", () => {
	const { long, seen } = filmed("log-yard", { on: "ann", how: "rise" });
	expect(long).toBeGreaterThanOrEqual(TAKES.rise);
	const looks = seen.map(({ to }) => to[1]);
	expect(looks[0]!).toBeLessThan(EYES * 0.45);
	expect(looks.at(-1)!).toBeGreaterThan(EYES * 0.8);
	for (const [i, high] of looks.entries())
		if (i) expect(high).toBeGreaterThanOrEqual(looks[i - 1]! - 1e-6);
});
test("both are only for a film", () => {
	for (const how of ["all-round", "rise"]) {
		const { scene: _, ...asked } = work("log-yard", { on: "ann", how });
		const loose = JSON.parse(JSON.stringify(asked));
		loose.scenes[0].seen = "by-rule";
		expect(check(loose, registered).faults[0]?.why).toContain("as-film");
	}
});
test("what is to be read on the front of something deep is looked at there, and not in its middle", () => {
	const more = {
		cast: [],
		props: [{ id: "box", name: "箱", prop: "pinholebox" }],
		scene: { begins: { at: { box: "floor-middle" } } },
	};
	const { page } = registered.props.pinholebox!;
	const { ahead, from, to: top } = page!({ does: "shows" })!;
	const near = filmed("room", { on: "box", size: "close" }, more).seen[0]!;
	const all = filmed("room", { on: "box", size: "whole" }, more).seen[0]!;
	const { eye, to } = near;
	expect(to[2]).toBeCloseTo(all.to[2] + ahead!, 1);
	expect(to[1]).toBeGreaterThan(from);
	expect(to[1]).toBeLessThan(top);
	expect(eye[2]).toBeGreaterThan(to[2]);
});
test("a square has the time of the year that is asked for, and else what goes with the weather", () => {
	const own = { sunset: 0, night: { sky: 1, moon: 1 } };
	const when = (weather: "clear" | "snow", season?: "autumn" | "summer") =>
		lightAt({ time: "day", weather }, { ...own, ...(season && { season }) })
			.seen.season;
	expect(when("clear", "autumn")).not.toBe(when("clear"));
	expect(when("clear", "summer")).not.toBe(when("clear"));
	expect(when("snow", "autumn")).toBe(when("clear", "autumn"));
	expect(when("snow")).not.toBe(when("clear"));
	expect(registered.stages["city-park"]!.values!.season).toMatchObject({
		usual: "auto",
	});
});
test("whoever is on the porch of a street is seen from the street, and nobody from inside its houses", () => {
	const street = registered.stages["frontier-street"]!;
	const [x] = street.marks["left-porch"]!.at;
	expect(Math.abs(x)).toBeGreaterThan(street.sides!);
	const begins = { at: { ann: "left-porch" } };
	const { seen } = filmed(
		"frontier-street",
		{ on: "ann" },
		{ scene: { begins } },
	);
	for (const { eye, to } of seen) {
		expect(Math.abs(eye[0])).toBeLessThanOrEqual(Math.abs(x));
		expect(Math.hypot(eye[0] - to[0], eye[2] - to[2])).toBeGreaterThan(0.45);
	}
});
/** Degrees that the lens is off what is before a thing, at the most of all the seconds of its picture. */
const offFront = (seen: ReturnType<typeof filmed>["seen"], front: number) =>
	Math.max(
		...seen.map(({ eye, to }) => {
			const by = Math.atan2(eye[0] - to[0], eye[2] - to[2]) - front;
			return (Math.abs(Math.atan2(Math.sin(by), Math.cos(by))) * 180) / Math.PI;
		}),
	);
test("what has a front of its own looks at whatever it is turned to, and is seen from there", () => {
	const { marks } = registered.stages.room!;
	const [from, to] = [marks["by-the-window"]!.spot, marks["behind-table"]!.at];
	const front = Math.atan2(to[0] - from[0], to[1] - from[1]);
	const props = [
		{ id: "it", name: "画面", prop: "bigscreen", values: { shows: "chart" } },
	];
	const begins = {
		at: { ann: "floor-middle", it: "by-the-window" },
		faces: { it: "behind-table" },
	};
	for (const shot of [
		{ on: "it" },
		{ on: "it", from: "front", size: "whole" },
		{ on: "it", with: "ann", size: "whole" },
		{ on: "it", with: "ann", from: "front", size: "whole" },
	]) {
		const { seen } = filmed("room", shot, { props, scene: { begins } });
		expect(offFront(seen, front)).toBeLessThan(76);
	}
});
test("things in a row are seen from before it, on whichever side of the stage all is seen from", () => {
	const props = ["left", "right"].map((id) => ({
		id,
		name: "樽",
		prop: "barrel",
	}));
	const shot = { on: "left", with: "right", from: "front", size: "whole" };
	for (const [stage, a, b] of [
		["shopping-street", "left-side", "right-side"],
		["steam-street", "shops-middle", "shops-middle-across"],
	] as const) {
		const { marks } = registered.stages[stage]!;
		const [[x, z], [far, off]] = [marks[a]!.spot, marks[b]!.spot];
		const row = Math.atan2(far - x, off - z);
		const { seen } = filmed(stage, shot, {
			props,
			scene: {
				begins: { at: { ann: Object.keys(marks).at(-1)!, left: a, right: b } },
			},
		});
		const { eye, to } = seen[0]!;
		const way = Math.atan2(eye[0] - to[0], eye[2] - to[2]);
		expect(Math.abs(Math.sin(way - row))).toBeGreaterThan(0.85);
	}
});
