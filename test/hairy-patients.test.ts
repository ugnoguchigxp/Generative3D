/** The comparisons which tell the story have to survive a change of pace or a seek. */
import { expect, test } from "bun:test";
import { Mesh } from "three";
import { registered } from "../scripts/play/registered";
import tale from "../scripts/play/tales/hairy-patients.json" with { type: "json" };
import { hairyPatients } from "../scripts/sound/hairy-patients";
import { check, timetables } from "../src/play";
import { cuesOf } from "../src/player";
import { booking } from "../src/props/modelled/booking";
import { playedAt, playing } from "../src/props/modelled/playing";
import { barking } from "../src/props/modelled/sheepdog";
import { body } from "./play.fixture";

test("the protective film reaches the roller as it moves and never shows under the sheet", () => {
	const moves = booking.skinmodel.plays;
	const { roller, film, patch } = moves["roll-film"];
	for (const t of [2.4, 0, 4, 2, 2.9]) {
		expect(playedAt(moves["lay-sheet"].film, t).seen).toBe(false);
		expect(playedAt(patch, t).seen).toBe(false);
		const width = playedAt(film, t).size[0];
		if (t === 0) expect(width).toBeLessThanOrEqual(0.001);
		else expect(0.26 * width).toBeCloseTo(playedAt(roller, t).to[0], 3);
	}
	expect(playedAt(film, 4).size[0]).toBe(1);
});

function played() {
	const judged = check(tale, registered);
	expect(judged.faults).toEqual([]);
	if (!judged.work) throw new Error("The booking scene cannot be played");
	const tables = timetables(judged, registered, {
		bodies: Object.fromEntries(judged.work.cast.map(({ id }) => [id, body])),
	});
	return { tables, work: judged.work };
}

test("the patient's mouth and collar follow the bark cue even when seeking", () => {
	const { tables } = played();
	const patient = tables.find(({ scene }) => scene === "patient")!;
	const start = patient.opens.get("dog")!.from;
	expect(tables.filter(({ opens }) => opens.has("dog"))).toEqual([patient]);
	expect(patient.shots.at(-1)!.from - start).toBeCloseTo(2.5, 5);
	const deed = hairyPatients.heard.deeds.find(({ event }) => event === "bark")!;
	const [cue] = cuesOf(
		[patient],
		{
			clips: { [deed.clip]: { data: "", seconds: 1.3 } },
			voices: [],
			scenes: {},
			deeds: [deed],
			steps: {},
			wet: [],
		},
		() => [],
	);
	expect(cue!.from - start).toBeCloseTo(0.15, 5);

	const action = playing(barking, [0, 0, 0]);
	const pieces = ["dog", "mouth", "tongue", "elizabethan-collar"].map(
		(part) => {
			const mesh = new Mesh();
			mesh.morphTargetInfluences = [0];
			action.groups.get(part)!.add(mesh);
			return mesh;
		},
	);
	const pose = (at: number) => {
		action.set(at - start);
		return pieces.map((mesh) => mesh.morphTargetInfluences![0]);
	};
	const peak = cue!.from + 0.074;
	expect(pose(peak)).toEqual(pieces.map(() => 1));
	expect(pose(start - 1)).toEqual(pieces.map(() => 0));
	expect(pose(cue!.from + 0.45)).toEqual(pieces.map(() => 0));
	expect(pose(peak)).toEqual(pieces.map(() => 1));
});

test("the neighbour catches the booking from the slip before it appears on the second screen", () => {
	const scene = played().tables.find((it) => it.scene === "reception")!;
	const when = (id: string) => scene.events.find((e) => e.id === id)!.from;
	const comes = (what: string) => when(`open-${what}`);
	for (const [id, does] of [
		["one", "post-slip"],
		["other", "catch-up"],
	])
		expect(tale.props.find((it) => it.id === id)).toMatchObject({
			prop: "bookingdesk",
			values: { does },
		});
	const first = booking.bookingdesk.plays["post-slip"];
	const neighbour = booking.bookingdesk.plays["catch-up"];
	for (const id of [
		"say-late",
		"say-call",
		"say-empty",
		"say-hold",
		"say-when",
	]) {
		const own = when(id) - comes("one");
		expect(playedAt(first.slip, own)).toMatchObject({
			to: [0, 0, 0],
			seen: true,
			tip: 0,
		});
		expect(playedAt(first.taken, own).seen).toBe(true);
		const other = when(id) - comes("other");
		expect(playedAt(neighbour.free, other).seen).toBe(id !== "say-late");
		expect(playedAt(neighbour.taken, other).seen).toBe(id === "say-late");
	}
});

test("the slip stays up until the neighbour has answered and lifting it leaves the slot booked", () => {
	const events = played().tables.flatMap((scene) => scene.events);
	const event = (id: string) => events.find((it) => it.id === id)!;
	const posting = booking.bookingdesk.plays["post-slip"];
	const lifting = booking.bookingdesk.plays["take-slip"];
	const start = event("open-slip-back").from;
	expect(event("say-when").to).toBeLessThanOrEqual(event("open-other").from);
	expect(event("say-late").to).toBeLessThan(start);
	expect(tale.props.find((it) => it.id === "slip-back")).toMatchObject({
		prop: "bookingdesk",
		values: { does: "take-slip" },
	});
	const end = event("say-reply").from - start;
	expect(playedAt(lifting.slip, end)).toEqual(playedAt(posting.slip, 0));
	expect(playedAt(lifting.slip, 0)).toEqual(playedAt(posting.slip, 4));
	for (const t of [end, 1.9, 0]) {
		expect(playedAt(lifting.taken, t).seen).toBe(true);
		expect(playedAt(lifting.free, t).seen).toBe(false);
	}
});

test("both goals are fully written before the listener notices the missing word", () => {
	const { tables, work } = played();
	const events = tables.flatMap((scene) => scene.events);
	const when = (id: string) => events.find((it) => it.id === id)!.from;
	for (const [what, model, who, reaction] of [
		["pad", "planpad", "shor", "say-gone"],
		["job", "bookingpad", "junior", "say-echo"],
	] as const) {
		expect(tale.props.find((it) => it.id === what)?.prop).toBe(model);
		const beat = work.scenes
			.flatMap((s) => s.beats)
			.find((b) => b.events.some((e) => e.id === `open-${what}`))!;
		expect(beat.events).toContainEqual(
			expect.objectContaining({
				do: "gesture",
				how: "handle",
				who,
				to: what,
			}),
		);
		const writing = booking[model].plays[""];
		const start = when(`open-${what}`);
		const after = when(reaction) - start;
		// The last letter may be visible before the pen is back on the desk.
		const returned = start + booking[model].handled[""][0].to;
		const scene = tables.find((it) => it.from <= start && start < it.to)!;
		const moves = scene.people.get(who)!.moves;
		expect(
			moves.some(
				(move) =>
					move.act === "gesture" &&
					move.how === "handle" &&
					move.at === what &&
					(move.first ?? move.from) <= start &&
					(move.last ?? move.to) >= returned,
			),
		).toBe(true);
		for (let i = 0; i < 8; i++) {
			const sign = writing[`sign-${i}`]!;
			expect(playedAt(sign, after).seen).toBe(true);
			expect(playedAt(sign, 0).seen).toBe(false);
		}
	}
});
