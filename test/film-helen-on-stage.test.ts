import { test, expect } from "bun:test";
import { join } from "node:path";
import { faultsOfFile } from "../scripts/models/check";
import { lines } from "../scripts/film/helen-on-stage/voices";
import { PerspectiveCamera } from "three";
import { fileURLToPath } from "node:url";
import cast from "../works/helen-on-stage/cast.json";
import { readPart } from "../scripts/film/json/source";
import type {
	Camera,
	EpisodePart,
	Main,
	Takes,
	Timing,
} from "../scripts/film/helen-on-stage/parts";

const {
	at,
	beats,
	caption,
	cue,
	fps,
	ticks,
	chapters,
	duration,
	freeze,
	marks,
	speaking,
} = await readPart<Timing>("works/helen-on-stage/timing.json");
const { episode } = await readPart<EpisodePart>(
	"works/helen-on-stage/episode.json",
);
const { default: film } = await readPart<Main>(
	"works/helen-on-stage/main.json",
);
const { takes } = await readPart<Takes>("works/helen-on-stage/takes.json");
const { cameraAt } = await readPart<Camera>("works/helen-on-stage/camera.json");

test.each([
	["carbon-microphone", "works/helen-on-stage"],
	["silver-microphone", "models/microphones"],
])(
	"%s has a Blender source and a valid GLB up to 20 KB",
	async (name, folder) => {
		const root = join(import.meta.dir, "..");
		const source = Bun.file(join(root, "scripts/microphones", `${name}.blend`));
		expect(await source.exists()).toBe(true);
		const bytes = await Bun.file(join(root, folder, `${name}.glb`)).bytes();
		expect(bytes.length).toBeLessThanOrEqual(20_000);
		expect(await faultsOfFile(bytes)).toEqual([]);
	},
);

test("the younger players keep their adult identities", () => {
	expect(cast.child.seed).toBe(cast.helen.seed);
	expect(cast.young.seed).toBe(cast.anne.seed);
});
test("the player and the recording use the same lines with a pause between scenes", async () => {
	expect(film.duration).toBe(duration);
	expect(episode.scenes.at(-1)!.to).toBe(duration);
	expect(episode.scenes.flatMap((x) => x.lines.map((l) => l.text))).toEqual(
		lines.map((x) => x.text),
	);
	expect(Object.keys(takes)).toHaveLength(lines.length);
	for (const { view, file } of lines) {
		const b = marks[view];
		expect(fileURLToPath(b.speech!.take.url)).toBe(file);
		expect(await Bun.file(file).exists()).toBe(true);
		expect(b.stop).toBeLessThan(b.end);
		expect(at(b.start).view).toBe(view);
		for (const [l, r] of b.speech!.take.rests)
			expect(speaking(at(b.start + (l + r) / 2))).toBeUndefined();
	}
	const spoken = beats.filter((x) => x.text);
	for (const [i, b] of spoken.entries()) {
		const previous = spoken[i - 1];
		if (previous && previous.scene !== b.scene)
			expect(b.start - previous.stop).toBeGreaterThanOrEqual(1);
	}
	expect(chapters).toHaveLength(7);
	expect(spoken).toHaveLength(51);
	expect(spoken.at(-1)).toBe(marks.heart);
	expect(caption(at(freeze))).toBe("");
});
test("questions leave time to think, then the original words return", () => {
	for (const [view, wait] of [
		["choose", 3],
		["water", 2],
		["where", 2],
		["pattern", 3],
		["bloom", 2],
		["fear", 3],
		["yourTurn", 7],
		["flavour", 3],
		["empty", 2],
	] as const) {
		const b = marks[view];
		expect(b.end - b.stop).toBeGreaterThanOrEqual(wait);
		expect(caption(at(b.stop + wait / 2))).toBe("");
	}
	expect(marks.question.text).toBe(marks.again.text);
	expect(marks.question.speech!.take.url.href).toBe(
		marks.again.speech!.take.url.href,
	);
	expect(caption(at(marks.choice.start))).toBe("私は、自分の意志で出ました。");
	expect(caption(at(cue("choice", 1)))).toStartWith("先生を説得して");
	expect(ticks).toHaveLength(15);
	for (const [i, t] of ticks.entries()) {
		expect(t).toBeGreaterThan(ticks[i - 1] ?? marks.pattern.start);
		expect(t).toBeLessThan(marks.pattern.stop);
	}
	expect(duration - freeze).toBeCloseTo(10);
});
test("every shot covers its frame and each spoken caption is shown in order", () => {
	const camera = new PerspectiveCamera();
	for (const b of beats) {
		const shown: string[] = [];
		for (let f = 0; f < (b.end - b.start) * fps - 1e-5; f++) {
			const now = at(b.start + f / fps),
				text = caption(now);
			if (text && shown.at(-1) !== text) shown.push(text);
			const cut = cameraAt(now, camera);
			if (
				cut.start > now.t ||
				cut.end <= now.t ||
				!Number.isFinite(camera.position.length())
			)
				throw Error("uncovered shot " + b.view);
		}
		expect(shown.join("")).toBe(b.text);
		for (const phrase of shown) expect(phrase.length).toBeLessThanOrEqual(32);
	}
});
test("Helen's discovery leads from the well to the stage", () => {
	const camera = new PerspectiveCamera();
	const atStage = cue("bridge", 1);
	expect(marks.liveThings.end).toBe(marks.bloom.start);
	expect(marks.bloom.text).toBe(
		"私にとって、世界を花開かせることになる言葉でした。",
	);
	expect(cameraAt(at(marks.bloom.start), camera).kind).toBe("well");
	expect(marks.mind.end).toBe(marks.bridge.start);
	expect(cameraAt(at(atStage - 1 / fps), camera).kind).toBe("well");
	expect(cameraAt(at(atStage), camera).kind).toBe("stage");
	expect(marks.letter.end).toBe(marks.choice.start);
	expect(marks.choice.end).toBe(marks.glare.start);
	expect(marks.glare.text).toContain("騒がしさ");
	expect(marks.breath.text).toContain("客席の息づかい");
});
test("the audience gets the last turn before Helen's words return", () => {
	expect(marks.dream.end).toBe(marks.book.start);
	expect(marks.again.end).toBe(marks.yourTurn.start);
	expect(marks.yourTurn.end).toBe(marks.return.start);
	let start = 0,
		longest = 0;
	for (const b of beats) {
		if (b.role !== "narrator") start = b.end;
		else longest = Math.max(longest, b.end - start);
	}
	expect(longest).toBeLessThan(60);
});
