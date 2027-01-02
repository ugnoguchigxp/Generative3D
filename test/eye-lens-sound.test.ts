import { expect, test } from "bun:test";
import { secondsOfMp3 } from "../scripts/sound/mp3";
import { speechAt } from "../src/play/speech";
import { readPart } from "../scripts/film/json/source";
import type { Timing } from "../scripts/eye-lens/parts";

const { beats } = await readPart<Timing>("works/eye-lens/timing.json");

test("the eye-lens film has a timed recording for each spoken line", async () => {
	const spoken = beats.filter(({ text }) => text);
	expect(spoken.length).toBeGreaterThan(0);
	let previous: { end: number; scene: number } | undefined;
	for (const beat of beats) {
		if (!beat.text) {
			expect(beat.speech, beat.view).toBeUndefined();
			continue;
		}
		const speech = beat.speech;
		expect(speech, beat.view).toBeDefined();
		if (!speech) throw new Error(beat.view);
		const { start, take } = speech;
		expect(!!take.levels, beat.view).toBe(beat.voice !== "語り");
		const length = secondsOfMp3(await Bun.file(take.url).bytes());
		expect(length, beat.view).toBeGreaterThan(0);
		expect(take.offset + take.seconds).toBeLessThanOrEqual(length! + 0.0001);
		expect(start).toBeGreaterThanOrEqual(beat.start);
		expect(start + take.seconds).toBeLessThanOrEqual(beat.end);
		if (previous && beat.scene !== previous.scene)
			expect(start - previous.end).toBeGreaterThanOrEqual(1 - 1e-7);
		previous = { end: start + take.seconds, scene: beat.scene };
	}
	expect(spoken.at(-1)!.view).toBe("closingAdvice");
});

test("the patient opens her mouth three times to read the chart, with a rest between each letter", () => {
	const { seconds, levels } = beats.find((b) => b.view === "read")!.speech!
		.take;
	for (const t of [0.2, 1.22, 1.92])
		expect(speechAt(t, seconds, levels).strength).toBeGreaterThan(0.45);
	for (const t of [0.76, 1.58])
		expect(speechAt(t, seconds, levels).strength).toBe(0);
});
