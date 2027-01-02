import { test, expect } from "bun:test";
import { join } from "node:path";
import { validateBytes } from "gltf-validator";
import { secondsOfMp3 } from "../scripts/sound/mp3";
import { lines } from "../scripts/pascal/voices";
import { readPart } from "../scripts/film/json/source";
import type {
	Assets,
	Levels,
	Main,
	Puy,
	Script,
	Timing,
	Track,
} from "../scripts/pascal/parts";

const { credit } = await readPart<Script>("works/pascal/script.json");
const { assets } = await readPart<Assets>("works/pascal/assets.json");
const { default: pascal } = await readPart<Main>("works/pascal/main.json");
const { at, beats, chapters } = await readPart<Timing>(
	"works/pascal/timing.json",
);
const { height, level } = await readPart<Levels>("works/pascal/levels.json");
const { groundAt } = await readPart<Puy>("works/pascal/puy.json");
const { soundtrack } = await readPart<Track>("works/pascal/track.json");

test.each(Object.entries(assets))(
	"%s has a Blender original and a valid GLB up to 20,000 bytes",
	async (name, url) => {
		const source = Bun.file(
			join(import.meta.dir, "../scripts/pascal", name + ".blend"),
		);
		expect(await source.exists()).toBe(true);
		const glb = await Bun.file(url).bytes();
		expect(glb.length).toBeLessThanOrEqual(20_000);
		expect(new TextDecoder().decode(glb.slice(0, 4))).toBe("glTF");
		expect((await validateBytes(glb)).issues).toMatchObject({ numErrors: 0 });
	},
);

test("the seven scenes have two readings, uninterrupted cues and a standalone closing notice", () => {
	expect(Object.keys(assets).sort()).toEqual([
		"cloister",
		"letter",
		"party",
		"puy",
		"reeds",
		"storm",
		"tubes",
	]);
	expect(new Set(beats.map((b) => b.scene)).size).toBe(7);
	expect(beats.filter((b) => b.voice).map((b) => b.voice)).toEqual([
		"パスカルの手紙",
		"ペリエの報告",
	]);
	let frame = 0;
	for (const b of beats) {
		expect(b.start * pascal.fps).toBe(frame);
		frame = b.end * pascal.fps;
		expect(at((frame - 1) / pascal.fps).text).toBe(b.text);
	}
	expect(frame).toBe(pascal.duration * pascal.fps);
	expect(credit).toBe(
		"パスカルの手紙とペリエの実験報告をもとに、庭や山の風景と人の身ぶりを補いました。",
	);
	expect(beats[0]!.end).toBe(5);
	expect(beats.at(-1)!.end - beats.at(-1)!.start).toBe(12);
	expect(beats.at(-1)!.text).toBe("");
	expect(beats.at(-1)!.speech).toBeUndefined();
});

test("questions and the first garden observation precede their reveals", () => {
	for (const [question, answer] of [
		["summitAsk", "summitResult"],
		["slopeAsk", "slopeTest"],
		["rainWatch", "rainAnswer"],
	] as const) {
		const asking = beats.find((b) => b.view === question)!;
		const showing = beats.find((b) => b.view === answer)!;
		expect(showing.start - asking.start).toBeGreaterThanOrEqual(3);
		expect(
			showing.start - (asking.speech!.start + asking.speech!.take.seconds),
		).toBeGreaterThan(0);
	}
	const release = beats.find((b) => b.view === "depart")!;
	expect(at(release.end).view).toBe("watch");
	expect(at(chapters[6]!.end - 12).view).toBe("credit");
});

test("all 34 lines use the right recording, with a full second between scenes", async () => {
	const { voices } = soundtrack();
	expect(lines).toHaveLength(34);
	expect(voices).toHaveLength(34);
	let previous = 0,
		scene = 0,
		cursor = 0;
	for (const b of beats) {
		if (!b.text) {
			expect(b.speech).toBeUndefined();
			continue;
		}
		const line = lines[cursor]!;
		const v = voices[cursor++]!;
		const stop = v.start + v.duration!;
		expect(b.id).toBe(line.id);
		expect(at(v.start).text).toBe(line.text);
		expect(at(stop - 1 / 48000).text).toBe(line.text);
		expect(v.url.pathname.split("/").at(-1)).toBe(line.key + ".mp3");
		expect(v.start).toBeGreaterThanOrEqual(b.start);
		expect(stop).toBeLessThanOrEqual(b.end);
		expect(v.start - previous).toBeGreaterThanOrEqual(
			scene && scene !== b.scene ? 1 : 0,
		);
		if (cursor > 1) expect(v.start - previous).toBeLessThanOrEqual(5);
		const full = secondsOfMp3(await Bun.file(v.url).bytes())!;
		expect(full).toBeGreaterThan(0);
		expect(v.duration! + v.offset!).toBeLessThanOrEqual(full + 1 / 48000);
		expect(v.gain!).toBeGreaterThan(0);
		previous = stop;
		scene = b.scene;
	}
	expect(cursor).toBe(34);
});

test("all music and effects are local, and the summit revelatory pause has no music", async () => {
	const { bed } = soundtrack();
	const cues = bed.filter((c) => c.url.pathname.includes("/music/"));
	expect(cues).toHaveLength(7);
	for (const [i, ch] of chapters.entries()) {
		expect(cues[i]!.start).toBe(ch.start);
		expect(cues[i]!.start + cues[i]!.duration!).toBeLessThanOrEqual(ch.end);
	}
	const summit = beats.find((b) => b.view === "summitResult")!;
	expect(
		cues.some(
			(cue) =>
				cue.start < summit.end && cue.start + cue.duration! > summit.start,
		),
	).toBe(false);
	for (const c of bed) {
		expect(c.url.protocol).toBe("file:");
		const full = secondsOfMp3(await Bun.file(c.url).bytes())!;
		expect(full).toBeGreaterThan(0);
		const length = c.duration ?? full;
		expect(length).toBeLessThanOrEqual(full);
		expect(c.start + length / (c.rate ?? 1)).toBeLessThanOrEqual(
			pascal.duration + 1 / 48000,
		);
	}
});

test("the mountain path rises to two level sites for the measuring table", () => {
	const slope = -0.1;
	const summit = -6.5;
	for (const z of [slope, summit]) {
		const ground = groundAt(0, z);
		for (const foot of [-0.53, 0.53])
			for (const offset of [-0.2, 0.2])
				expect(groundAt(foot, z + offset)).toBeCloseTo(ground, 6);
	}
	expect(groundAt(0, summit)).toBeGreaterThan(groundAt(0, slope));
	for (const x of [-0.75, 0, 0.75])
		for (let z = 6; z > 0.75; z -= 0.25)
			expect(groundAt(x, z - 0.25)).toBeGreaterThan(groundAt(x, z));
});

test("liquid heights share the reported scale at all three stops", () => {
	expect(height.garden - height.summit).toBe(37.5);
	expect(level(height.slope) / level(height.garden)).toBeCloseTo(
		300 / 315.5,
		8,
	);
	expect(level(height.summit) / level(height.garden)).toBeCloseTo(
		278 / 315.5,
		8,
	);
	expect((level(height.garden) - level(height.summit)) * 100).toBeCloseTo(
		8.49,
		2,
	);
});
