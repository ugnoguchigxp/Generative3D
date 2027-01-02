import { expect, test } from "bun:test";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { validateBytes } from "gltf-validator";
import { rowsOf } from "../film/caption";
import { roles } from "../scripts/film/portraits";
import { plan, sampleAt } from "../scripts/film/clock";
import { secondsOfMp3 } from "../scripts/sound/mp3";
import { lines as recordings } from "../scripts/quantum-cat/voices";
import cast from "../works/quantum-cat/cast.json";
import { readPart } from "../scripts/film/json/source";
import type {
	Assets,
	EpisodePart,
	Ink,
	Lettering,
	Main,
	Script,
	Spots,
	Takes,
	Timing,
	Track,
} from "../scripts/quantum-cat/parts";

const { clips, backing, effects } = await readPart<Track>(
	"works/quantum-cat/track.json",
);
const { countAt } = await readPart<Ink>("works/quantum-cat/ink.json");
const { lettering } = await readPart<Lettering>(
	"works/quantum-cat/lettering.json",
);
const { takes } = await readPart<Takes>("works/quantum-cat/takes.json");
const { assets } = await readPart<Assets>("works/quantum-cat/assets.json");
const { episode } = await readPart<EpisodePart>(
	"works/quantum-cat/episode.json",
);
const { default: film, inserts } = await readPart<Main>(
	"works/quantum-cat/main.json",
);
const { kai, shino, credit } = await readPart<Script>(
	"works/quantum-cat/script.json",
);
const { experiment, secondSeed, radius, halfWidth, total, weight, windows } =
	await readPart<Spots>("works/quantum-cat/spots.json");
const { at, beats, chapters, cuts, duration, fps, startOf } =
	await readPart<Timing>("works/quantum-cat/timing.json");

test.each(Object.entries(assets))(
	"%s has a Blender master and a checked GLB within 50,000 bytes",
	async (name, url) => {
		const master = Bun.file(
			join(import.meta.dir, "../scripts/quantum-cat", name + ".blend"),
		);
		expect(master.size).toBeGreaterThan(0);
		const bytes = await Bun.file(url).bytes();
		expect(bytes.length).toBeLessThanOrEqual(50_000);
		const { issues } = await validateBytes(bytes);
		expect(issues.messages.filter((m) => m.severity === 0)).toEqual([]);
	},
);
test("four different faces, only the two colleagues have lines and reaction shots", () => {
	const people = roles("quantum-cat", cast);
	expect(people.flatMap((p) => p.missing)).toEqual([]);
	expect(new Set(people.map((p) => p.p.seed)).size).toBe(4);
	const lines = episode.scenes.flatMap((s) => s.lines);
	expect(new Set(lines.map((l) => l.who))).toEqual(new Set([kai, shino]));
	for (const [speaker, reverse] of [
		[kai, "nearS"],
		[shino, "nearK"],
	] as const)
		expect(
			beats.some(
				(b) => b.voice === speaker && b.cuts.some((c) => c.lens === reverse),
			),
		).toBe(true);
	expect(
		cuts
			.filter((c) => !inserts.has(c.lens))
			.reduce((n, c) => n + c.to - c.from, 0),
	).toBeGreaterThan((duration * fps) / 2);
});
test("the whole episode can be sought in frames, from either side of each cut", () => {
	let frame = 0;
	for (const cut of cuts) {
		expect(cut.from).toBe(frame);
		expect(cut.to).toBeGreaterThan(frame);
		for (const f of [frame, cut.to - 1])
			expect(at(f / fps).from).toBe(cut.from);
		frame = cut.to;
	}
	expect(frame / fps).toBe(film.duration);
	expect(episode.scenes.at(-1)!.to).toBe(duration);
	expect(new Set(beats.map((b) => b.view)).size).toBe(beats.length);
});
test("the bets precede the reveals, and the source caption is silent", () => {
	for (const [wait, reveal] of [
		[startOf.wait, startOf.miss],
		[startOf.think, startOf.choice],
		[startOf.hold, startOf.hit],
	]) {
		expect(reveal! - wait!).toBeGreaterThanOrEqual(3);
		expect(at(wait!).text).toBe("");
	}
	const last = episode.scenes.flatMap((s) => s.lines).at(-1)!;
	expect(last.text).toContain("一緒に、縞の場所を当ててみよう");
	expect(last.to).toBeLessThan(startOf.credit);
	expect(at(startOf.credit).speech).toBeUndefined();
	for (const text of [...beats.map((b) => b.text), credit])
		expect(rowsOf(text, (s) => s.length * 47).length).toBeLessThanOrEqual(2);
});
test("the two equal windows count independent hits in the same five fringes", () => {
	expect(weight(windows[0])).toBe(1);
	expect(weight(windows[1])).toBeCloseTo(0, 10);
	const trials = [experiment(1989), experiment(secondSeed)];
	const distance = (hit: { x: number; y: number }) =>
		Math.hypot(1080 * (hit.x - 0.5), 492 * (hit.y - 0.5));
	expect(distance(trials[0]![1]!)).toBeGreaterThan(radius);
	expect(distance(trials[1]![0]!)).toBeLessThan(radius);
	expect(distance(trials[1]![1]!)).toBeGreaterThan(radius);
	for (const hits of trials) {
		expect(hits.length).toBe(total);
		const [bright, dark] = windows.map(
			(mid) => hits.filter((p) => Math.abs(p.x - mid) < halfWidth).length,
		);
		expect(hits.at(-1)).toMatchObject({ bright, dark });
		expect(dark!).toBeGreaterThan(0);
		expect(bright!).toBeGreaterThan(10 * dark!);
		for (const mid of [0.1, 0.3, 0.5, 0.7, 0.9]) {
			const near = (x: number) =>
				hits.filter((p) => Math.abs(p.x - x) < halfWidth).length;
			expect(near(mid)).toBeGreaterThan(near(mid - 0.1) + near(mid + 0.1));
		}
	}
});

test("Kai keeps the lucky point, draws the conclusion and changes the board himself", () => {
	expect(countAt(startOf.hit)).toBe(1);
	expect(countAt(startOf.second + 2.4)).toBe(1);
	expect(countAt(startOf.compare)).toBe(total);
	for (const view of [
		"justOne",
		"luck",
		"blast",
		"sum",
		"ask",
		"promise",
		"answer",
		"welcome",
	] as const)
		expect(at(startOf[view]).voice).toBe(kai);
	const talk = beats.filter((b) => b.scene === 8 || b.scene === 9);
	const spoken = (lines: typeof talk) =>
		lines.reduce((n, b) => n + (b.speech?.take.seconds ?? 0), 0);
	expect(
		spoken(talk.filter((b) => b.voice === kai)) / spoken(talk),
	).toBeGreaterThan(0.4);
	for (const view of ["flip", "write"] as const) {
		const shot = at(startOf[view]);
		expect(shot.speech).toBeUndefined();
		expect(inserts.has(shot.lens)).toBe(false);
		expect(shot.lens).toBe(view);
	}
	expect(lettering(0.16).x).toBeGreaterThan(lettering(3.79).x);
	expect(lettering(4).y).toBeGreaterThan(lettering(3.79).y);
	expect(at(startOf.louis).text).toContain("博士論文");
});
test("all recorded lines match the script and fit the 48 kHz film clock", async () => {
	expect(plan(film).total).toBe(cuts.at(-1)!.to);
	expect(sampleAt(plan(film).total, fps)).toBe(duration * 48000);
	expect(recordings).toHaveLength(86);
	expect(takes).toHaveLength(recordings.length);
	expect(clips).toHaveLength(takes.length);
	const dialogue = beats.filter((b) => b.speech);
	let last = 0;
	for (const [i, clip] of clips.entries()) {
		const beat = dialogue[i]!;
		const voice = recordings[i]!;
		expect(beat.view).toBe(voice.view);
		expect(fileURLToPath(clip.url)).toBe(voice.file);
		expect(clip.duration + clip.offset).toBeLessThanOrEqual(
			secondsOfMp3(await Bun.file(clip.url).bytes())! + 0.000001,
		);
		expect(clip.gain).toBeGreaterThan(0);
		expect(clip.start).toBeGreaterThanOrEqual(beat.start);
		const gap = clip.start - last;
		if (i > 0) {
			expect(gap).toBeGreaterThanOrEqual(
				beat.scene === dialogue[i - 1]!.scene ? 0 : 1,
			);
			expect(gap).toBeLessThanOrEqual(5);
		}
		last = clip.start + clip.duration;
		expect(last).toBeLessThan(beat.end);
		const phrases = beat.speech!.take.phrases;
		expect(phrases.length).toBeGreaterThan(0);
		for (const [j, [a, b]] of phrases.entries()) {
			const now = at(clip.start + (a + b) / 2);
			expect(now.saying).toBeDefined();
			expect(now.voice).toBe(voice.who);
			expect(now.subtitle).not.toBe("");
			if (j)
				expect(
					at(clip.start + (a + phrases[j - 1]![1]) / 2).saying,
				).toBeUndefined();
		}
		expect(at(last + 0.01).saying).toBeUndefined();
		const first = at(clip.start).subtitle;
		const second = beat.next ? at(beat.next.at + 0.001).subtitle : "";
		expect(first + second).toBe(voice.text);
	}
	expect(at(startOf.winner + 0.2).subtitle.trimEnd()).toBe("やった！");
	expect(at(startOf.safe + 0.2).subtitle).not.toContain("もし");
});

test("music covers each scene and the physical sounds follow their cues", async () => {
	expect(backing).toHaveLength(chapters.length);
	for (const [i, clip] of backing.entries()) {
		expect(clip.start + clip.duration).toBeCloseTo(chapters[i]!.end, 8);
		expect(
			secondsOfMp3(await Bun.file(clip.url).bytes()),
		).toBeGreaterThanOrEqual(clip.duration);
	}
	for (const { url, start, duration: long, rate = 1 } of effects) {
		const seconds = secondsOfMp3(await Bun.file(url).bytes())!;
		expect(seconds).toBeGreaterThan(0);
		expect(start).toBeGreaterThanOrEqual(0);
		expect(start + (long ?? seconds) / rate).toBeLessThanOrEqual(
			startOf.credit + 0.000001,
		);
	}
	for (const [from, to, file] of [
		[startOf.flip, startOf.bet, "turn"],
		[startOf.write, startOf.answer, "pen"],
		[startOf.answer, startOf.welcome, "doorbell"],
	] as const)
		expect(
			effects.some(
				(e) =>
					e.start >= from &&
					e.start < to &&
					e.url.pathname.endsWith("/" + file + ".mp3"),
			),
		).toBe(true);
	for (const reveal of [startOf.miss, startOf.hit])
		expect(
			effects.some(
				(e) => e.start === reveal && e.url.pathname.endsWith("/point.mp3"),
			),
		).toBe(true);
});
