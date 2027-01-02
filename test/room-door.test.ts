import { expect, test } from "bun:test";
import { registered } from "../scripts/play/registered";
import { check, sceneAt, timetables } from "../src/play";
import { buildRoom } from "../src/rooms";
import { roomFor } from "../src/stages/rooms/plan";
import { body } from "./play.fixture";

const entrance = { entrance: "swing" };
const outside = "outside-door";
const middle = "floor-middle";
const opens = {
	id: "push",
	events: [{ id: "open", do: "use", who: "guest", what: "door", how: "open" }],
};
const walks = (to: string) => ({
	id: `pass-${to}`,
	events: [{ id: `walk-${to}`, do: "walk", who: "guest", to }],
});
function judged(
	beats: (typeof opens | ReturnType<typeof walks>)[],
	from = outside,
	doorOpen = 0,
) {
	return check(
		{
			format: 2,
			title: "入室",
			seed: 2,
			stages: { study: { like: "room", values: { ...entrance, doorOpen } } },
			cast: [{ id: "guest", name: "客", person: { seed: 1, age: 30 } }],
			props: [],
			scenes: [
				{
					id: "entry",
					title: "戸口",
					stage: "study",
					time: "day",
					begins: { at: { guest: from } },
					beats,
				},
			],
		},
		registered,
	);
}

test("the room keeps its hall and threshold and hangs a single working door in the opening", () => {
	for (const door of ["panelled", "flush", "plank"]) {
		const { stage, planned } = roomFor({
			...entrance,
			door,
			doorStuff: "walnut",
		});
		expect(stage.fixtures!.door).toMatchObject({
			prop: "room-door",
			by: [outside, "inside-door"],
			pullFrom: "inside-door",
			values: { kind: door, wide: 0.88, high: 2.04, stuff: "walnut" },
		});
		const pieces = buildRoom(planned).pieces.map((it) => it.name);
		expect(pieces).toContain("hall-floor");
		expect(pieces).toContain("threshold");
		expect(
			planned.walls
				.flatMap((wall) => wall.openings)
				.filter(({ is }) => is === "door")
				.map(({ kind }) => kind),
		).toEqual(["none"]);
	}
	expect(registered.props["room-door"]!.uses).toEqual(["open"]);
	expect(roomFor().stage.fixtures!.door).toBeUndefined();
	expect(roomFor({ doorOpen: 0.5 }).stage.marks[outside]).toBeUndefined();
	for (const values of [{ doors: 0 }, { door: "slide" }, { doorOpen: 0.5 }]) {
		const { stage } = roomFor({ ...entrance, ...values });
		expect(stage.instead?.entrance).toBe("none");
		expect(stage.marks[outside]).toBeUndefined();
	}
});

test("the door opens before an ordinary walk through the frame, even on a direct seek", () => {
	const ok = judged([opens, walks(middle)]);
	expect(ok.faults).toEqual([]);
	if (!ok.work) throw new Error("missing work");
	const table = timetables(ok, registered, { bodies: { guest: body } })[0]!;
	const [push, walk] = table.events;
	const sample = (time: number) => {
		const scene = sceneAt(table, time);
		return {
			at: scene.people.get("guest")!.at,
			open: scene.things.get("door")!.much ?? 0,
		};
	};
	const { marks } = roomFor(entrance).stage;
	const end = sample(walk!.to);
	expect(end.open).toBe(1);
	expect(end.at).toEqual(marks[middle]!.at);
	expect(sample(0)).toEqual({ open: 0, at: marks[outside]!.at });
	const halfway = sample((push!.from + push!.to) / 2);
	expect(halfway.at).toEqual(marks[outside]!.at);
	expect(halfway.open).toBeWithin(0.05, 0.95);
	let crossing = 0;
	for (let time = walk!.from; time < walk!.to; time += 1 / 24) {
		const {
			at: [x, z],
			open,
		} = sample(time);
		expect(open).toBe(1);
		// The left wall of this room is at x = -3, with its frame centred on z = 0.
		if (x >= -3.16 && x <= -3) {
			crossing++;
			expect(Math.abs(z)).toBeLessThan(0.1);
		}
	}
	expect(crossing).toBeGreaterThan(2);
	expect(sample(walk!.to)).toEqual(end);
});

test("closed doors stop walks in both directions, including walks via another mark", () => {
	for (const to of [middle, "inside-door", "by-the-window"]) {
		for (const [a, b] of [
			[outside, to],
			[to, outside],
		] as const) {
			expect(
				judged([walks(b)], a).faults.map(({ kind, names }) => [kind, ...names]),
			).toEqual([["isNot", "door", "open"]]);
			expect(judged([walks(b)], a, 1).faults).toEqual([]);
		}
	}
});

test("pulling from inside opens the same door before walking out to the hall", () => {
	const inside = "inside-door";
	for (const doorWide of [0.8, 0.88, 1.2]) {
		const { stage } = roomFor({ ...entrance, doorWide });
		expect(stage.fixtures!.door!.pullFrom).toBe(inside);
		expect(stage.marks[inside]!.at[1]).toBeLessThan(-doorWide / 2);
	}
	const ok = judged([walks(inside), opens, walks(outside)], middle);
	expect(ok.faults).toEqual([]);
	if (!ok.work) throw new Error("missing work");
	const table = timetables(ok, registered, { bodies: { guest: body } })[0]!;
	const [, pull, walk] = table.events;
	const end = sceneAt(table, walk!.to);
	expect(end.people.get("guest")!.at).toEqual(
		roomFor(entrance).stage.marks[outside]!.at,
	);
	expect(end.things.get("door")!.much).toBe(1);
	const part = sceneAt(table, pull!.to - 1.7);
	expect(part.people.get("guest")!.use!.lies!.pull).toBe(true);
	expect(part.things.get("door")!.much).toBeWithin(0.05, 0.95);
	expect(sceneAt(table, walk!.from).things.get("door")!.much).toBe(1);
});
