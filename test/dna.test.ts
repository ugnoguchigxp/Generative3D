import { expect, test } from "bun:test";
import { lines } from "../scripts/film/dna/voices";
import { secondsOfMp3 } from "../scripts/sound/mp3";
import { readPart } from "../scripts/film/json/source";
import type {
	EpisodePart,
	Helix,
	Lengths,
	Main,
	Phrases,
	Script,
	Sound,
	Timing,
} from "../scripts/film/dna/parts";

const { episode } = await readPart<EpisodePart>("works/dna/episode.json");
const { mate, problem } = await readPart<Helix>("works/dna/helix.json");
const { lengths } = await readPart<Lengths>("works/dna/lengths.json");
const { default: film } = await readPart<Main>("works/dna/main.json");
const { phrases } = await readPart<Phrases>("works/dna/phrases.json");
const { credit, scenes } = await readPart<Script>("works/dna/script.json");
const { effects, pieces } = await readPart<Sound>("works/dna/sound.json");
const { at, beats, chapters, close, duration, fps } = await readPart<Timing>(
	"works/dna/timing.json",
);

test("the 15 minute programme has a 5 second poster and a separate silent source caption", () => {
	expect(film.duration * film.fps).toBe(21600);
	expect(duration).toBe(900);
	expect(at(0).view).toBe("title");
	expect(at(5 - 1 / fps).view).toBe("title");
	expect(at(5).view).toBe("pots");
	expect(at(close - 1 / fps).view).toBe("finish");
	expect(at(close).view).toBe("credit");
	expect(lines.some((l) => l.text === credit)).toBe(false);
	expect(episode.scenes.flatMap((s) => s.lines.map((l) => l.text))).toEqual(
		lines.map((l) => l.text),
	);
	expect(episode.scenes.at(-1)!.to).toBe(900);
	expect(new Set(lines.map((l) => l.id)).size).toBe(lines.length);
});
test("every cut can be reached directly, the readings are separate, and questions have thinking time", () => {
	let prev = 0,
		lastScene = 0;
	for (const [i, b] of beats.entries()) {
		expect(b.start).toBe(i ? beats[i - 1]!.end : 0);
		expect(at(b.start).view).toBe(b.view);
		expect(at(b.end - 0.5 / fps).view).toBe(b.view);
		if (!b.speech) continue;
		const { start, take } = b.speech;
		const line = lines[i - 1]!;
		expect(b.view).toBe(line.id);
		expect(b.voice).toBe(line.who);
		expect(line.read).not.toMatch(/[ATGCRN]/);
		expect(start - prev).toBeGreaterThanOrEqual(lastScene === b.scene ? 0 : 1);
		prev = start + take.seconds;
		lastScene = b.scene;
		expect(prev).toBeLessThan(b.end);
		if (
			[
				"half",
				"quiz",
				"answer",
				"pageQuiz",
				"trace",
				"water",
				"grid",
				"recall",
			].includes(b.view)
		)
			expect(b.end - prev).toBeGreaterThan(3.5);
	}
	expect(chapters.length).toBe(scenes.length);
	expect(episode.scenes.map((ch) => ch.name)).toEqual(
		chapters.map((ch) => ch.name),
	);
});
test("the pea mystery returns throughout the discovery and the complete answer stays in view", () => {
	const cue = (v: string) => beats.find((b) => b.view === v)!;
	const story = [
		"hidden",
		"job",
		"pocket",
		"lettersPea",
		"promise",
		"same",
		"back",
		"tool",
		"trace",
		"path",
		"correct",
		"answerSeed",
		"cheek",
		"finish",
	].map(cue);
	for (let i = 1; i < story.length; i++) {
		const interval = story[i]!.start - story[i - 1]!.end;
		expect(interval).toBeGreaterThanOrEqual(0);
		expect(interval).toBeLessThan(3 * 60);
	}
	expect(cue("path").end - cue("path").start).toBeGreaterThan(7);
	expect(cue("follow").end - cue("recipe").start).toBeGreaterThan(60);
	expect(cue("path").start).toBe(cue("trace").end);
	expect(cue("finish").start).toBe(cue("curious").end);
});
test("Sora speaks only during the recorded phrases, including after seeking", () => {
	for (const b of beats) {
		const voice = phrases[b.view];
		if (b.voice !== "ソラ") {
			expect(voice).toBeUndefined();
			continue;
		}
		expect(voice?.length).toBeGreaterThan(0);
		let last = 0;
		for (const [start, end] of voice!) {
			expect(start).toBeGreaterThanOrEqual(last);
			expect(end).toBeGreaterThan(start);
			expect(end).toBeLessThanOrEqual(b.speech!.take.seconds + 0.05);
			expect(at(b.speech!.start + start).view).toBe(b.view);
			last = end;
		}
	}
});
test("the same opposite bases answer the puzzle and supply both copies", () => {
	expect(problem.map((b) => mate[b])).toEqual(["T", "C", "A", "G"]);
	for (const b of problem) expect(mate[mate[b]]).toBe(b);
});
test("every voice has a recording and a measured duration that fits it", async () => {
	expect(Object.keys(lengths)).toEqual(lines.map((line) => line.id));
	for (const { file, id } of lines) {
		const seconds = secondsOfMp3(await Bun.file(file).bytes());
		expect(lengths[id]).toBeGreaterThan(0);
		expect(seconds).toBeGreaterThanOrEqual(lengths[id]! - 0.001);
	}
});
test("each piece of music and every effect is present and has a cue", async () => {
	expect(pieces).toHaveLength(chapters.length + 2);
	for (const [view, part] of effects) {
		expect(beats.some((b) => b.view === view)).toBe(true);
		expect(part).toBeGreaterThanOrEqual(0);
		expect(part).toBeLessThan(1);
	}
	for (const url of new Set([...pieces, ...effects.map((e) => e[2])])) {
		expect(secondsOfMp3(await Bun.file(url).bytes())).toBeGreaterThan(0.1);
	}
});
