import { expect, test } from "bun:test";
import { check, cramped, emptyWork, type Work } from "../src/play";
import { registered } from "../scripts/play/registered";
import { round } from "../scripts/write/round";
import { canned } from "./canned";

const room = {
	things: [
		{ id: "desk", prop: "table", at: { in: "middle" } },
		{ id: "seat", prop: "chair", at: { of: "desk", side: "left" } },
	],
	spots: [
		{ id: "sitting", at: { sits: "seat" } },
		{ id: "behind", at: { of: "desk", side: "back" } },
		{ id: "aside", at: { in: "right" } },
	],
};
const says = { do: "say", who: "ann", text: "ここです。" };
type Slip = {
	at?: Record<string, string>;
	beats: object[][];
	spots?: object[];
};
/** A scene for two and a cup, as somebody writes it who has made a slip. */
const answer = ({ at, beats, spots = room.spots }: Slip) => ({
	edits: [
		{
			op: "change",
			set: { stages: { hall: { like: "room", set: { ...room, spots } } } },
		},
		{ op: "addCast", person: { id: "ann", name: "アン", person: {} } },
		{ op: "addCast", person: { id: "ben", name: "ベン", person: {} } },
		{ op: "addProp", thing: { id: "cup", name: "カップ", prop: "mug" } },
		{
			op: "addScene",
			scene: {
				id: "s",
				title: "部屋",
				stage: "hall",
				time: "day",
				begins: {
					at: { ann: "behind", ben: "aside", cup: "desk-top", ...at },
				},
				// (Somebody is heard all the while, or it would be asked for again for that.)
				beats: beats.map((events) => ({
					events: [
						{ do: "narrate", text: "二人は、しばらく部屋で話をしていました。" },
						...events,
					],
				})),
			},
		},
	],
	says: "書きました。",
	without: [],
});
const mendedOf = async (slip: Slip) => {
	const { ask, prompts } = canned(answer(slip));
	const { written } = await round(
		{ text: "", work: emptyWork() },
		registered,
		ask,
	).catch(() => ({ written: undefined }));
	expect(prompts).toHaveLength(1);
	const { work } = written!;
	expect(check(work, registered).faults).toEqual([]);
	expect(cramped(work, registered)).toEqual([]);
	return work;
};
const doneIn = ({ scenes: [scene] }: Work) =>
	scene!.beats.flatMap(({ events }) => events.map((it) => it.do));

/** Slips of quite different kinds, none of which has a rule of its own: each is put right by what the check finds to help, and all that was to be done still is. */
const slips: Record<string, { slip: Slip; does: string[] }> = {
	"two things at once that one body cannot do": {
		slip: {
			beats: [
				[says],
				[
					{ do: "gesture", who: "ann", how: "bow" },
					{ do: "walk", who: "ann", to: "sitting" },
				],
			],
		},
		does: ["say", "gesture", "walk"],
	},
	"two at one mark": {
		slip: {
			at: { ann: "aside" },
			beats: [[says]],
		},
		does: ["say"],
	},
	"somebody who is not there": {
		slip: {
			at: { ben: undefined as unknown as string },
			beats: [[says], [{ do: "say", who: "ben", text: "はい。" }]],
		},
		does: ["say", "say"],
	},
	"a name that is nearly right": {
		slip: {
			beats: [[says], [{ do: "walk", who: "ben", to: "sitting-spot" }]],
		},
		does: ["say", "walk"],
	},
	"a thing that nobody has picked up yet": {
		slip: {
			beats: [[says], [{ do: "putDown", who: "ann", what: "cup" }]],
		},
		does: ["say", "pickUp"],
	},
	"a mark that is named where its seat is meant": {
		slip: {
			at: { ann: "sitting" },
			beats: [[says], [{ do: "sit", who: "ann", on: "sitting" }]],
		},
		does: ["say", "sit"],
	},
	"what was so as the scene began, but is said later": {
		slip: {
			at: { ann: "sitting" },
			beats: [[says], [{ do: "sit", who: "ann", on: "seat", already: true }]],
		},
		does: ["say", "sit"],
	},
};
for (const [name, { slip, does }] of Object.entries(slips))
	test(`put right without being asked again: ${name}`, async () => {
		const done: string[] = doneIn(await mendedOf(slip));
		for (const it of does) expect(done).toContain(it);
	});

test("what was there before the request is left as it was, whatever that would help", async () => {
	const { ask } = canned(answer({ beats: [[says]] }));
	const { written } = await round(
		{ text: "", work: emptyWork() },
		registered,
		ask,
	);
	const before = written!.work;
	const event = { do: "walk", who: "ben", to: "behind" };
	const more = {
		edits: [{ op: "addBeat", to: "s", beat: { events: [event] } }],
		says: "歩かせました。",
		without: [],
	};
	const { written: next } = await round(
		{ text: "", work: before },
		registered,
		canned(more, more, more).ask,
	);
	const { work } = next!;
	expect(work.stages).toEqual(before.stages!);
	expect(work.scenes[0]!.begins).toEqual(before.scenes[0]!.begins);
});
