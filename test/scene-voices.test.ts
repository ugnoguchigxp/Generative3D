import { expect, test } from "bun:test";
import { join } from "node:path";
import { registered } from "../scripts/play/registered";
import { scores } from "../scripts/sound/scores";
import { check, timetables, type Work } from "../src/play";
import { cuesOf, timingOf, type Track } from "../src/player";
import { beat, body, registered as bank, twoScenes } from "./play.fixture";

// Give every line its own recording, including narration, repetitions and lines still to be recorded.
function recorded(work: Work, durations: number[]) {
	const voices = work.scenes.flatMap(({ beats }) =>
		beats.flatMap(({ events }) =>
			events.flatMap((it) =>
				it.do === "say" || it.do === "narrate"
					? [{ event: it.id, clip: it.id, text: it.text }]
					: [],
			),
		),
	);
	const clips = Object.fromEntries(
		voices.map(({ clip }, i) => [
			clip,
			{ data: "", seconds: durations[i % durations.length]! },
		]),
	);
	return {
		voices,
		clips,
		scenes: {},
		deeds: [],
		steps: {},
		wet: [],
	} satisfies Track;
}

test.each(Object.entries(scores))(
	"%s keeps a second between recordings across scenes",
	async (_, score) => {
		const judged = check(
			await Bun.file(join(import.meta.dir, "..", score.work)).json(),
			registered,
		);
		expect(judged.faults).toEqual([]);
		if (!judged.work) throw new Error("no work");
		const { work } = judged;
		const bodies = Object.fromEntries(work.cast.map(({ id }) => [id, body]));
		const track = recorded(work, [0.375, 9.625, 4.5]);
		const tables = timetables(judged, registered, {
			bodies,
			...timingOf(track),
		});
		expect(tables).toHaveLength(work.scenes.length);
		const voices = cuesOf(tables, track, () => []).filter(
			(c) => c.kind === "voice",
		);
		expect(voices).toHaveLength(track.voices.length);
		let last;
		for (const table of tables) {
			for (const word of table.words) {
				const cue = voices.find((c) => c.event === word.event)!;
				expect(cue.scene).toBe(table.scene);
				expect(cue.from).toBe(word.from);
				if (last)
					expect(cue.from, word.event).toBeGreaterThanOrEqual(
						last.to + (last.scene === table.scene ? 0 : 1),
					);
				last = cue;
			}
		}
	},
);

function crossing(seconds: number, after = 0, wait?: string) {
	const work = twoScenes();
	const opening = work.scenes[1]!.beats;
	opening.unshift(
		beat("story", {
			id: "next",
			do: "narrate",
			text: "それから。",
			voice: { after },
		}),
	);
	if (wait)
		opening.unshift(beat("pause", { id: "hold", do: "wait", long: wait }));
	const judged = check(work, bank);
	expect(judged.faults).toEqual([]);
	if (!judged.work) throw new Error("no work");
	// Only the last line on the bank is retaken. The opening narration stays the same.
	const track = recorded(judged.work, [2, seconds, 2]);
	const tables = timetables(judged, bank, {
		bodies: { grandmother: body },
		...timingOf(track),
	});
	const cues = cuesOf(tables, track, () => []);
	const before = cues.find((c) => c.event === "e6")!;
	const next = cues.find((c) => c.event === "next")!;
	expect(next.from).toBe(tables[1]!.words[0]!.from);
	expect(tables[1]!.from).toBe(tables[0]!.to);
	return { start: next.from, gap: next.from - before.to };
}

test("a longer take pushes the next scene back, counting pauses already in the script", () => {
	const brief = crossing(1);
	const long = crossing(12);
	expect(long.start - brief.start).toBeCloseTo(11);
	expect(brief.gap).toBeCloseTo(1);
	expect(long.gap).toBeCloseTo(1);
	expect(crossing(12, 0.75).gap).toBeCloseTo(1);
	expect(crossing(12, 2).gap).toBeCloseTo(2.25);
	expect(crossing(12, 0, "short").gap).toBeCloseTo(1);
	expect(crossing(12, 0, "long").gap).toBeCloseTo(2.75);
});
