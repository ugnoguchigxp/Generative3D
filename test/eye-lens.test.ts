import { test, expect } from "bun:test";
import { join } from "node:path";
import { validateBytes } from "gltf-validator";
import { lines } from "../scripts/eye-lens/voices";
import { secondsOfMp3 } from "../scripts/sound/mp3";
import roles from "../works/eye-lens/cast.json";
import { readPart } from "../scripts/film/json/source";
import type {
	Assets,
	EpisodePart,
	Script,
	Shots,
	Timing,
	Track,
} from "../scripts/eye-lens/parts";

const { assets } = await readPart<Assets>("works/eye-lens/assets.json");
const { episode } = await readPart<EpisodePart>("works/eye-lens/episode.json");
const { credit } = await readPart<Script>("works/eye-lens/script.json");
const { cuts, framing } = await readPart<Shots>("works/eye-lens/shots.json");
const {
	at,
	beats,
	caption,
	chapters,
	duration,
	fps,
	starts,
	focalRatio,
	relativePower,
	N_NATURAL,
	N_PMMA,
	MATCHED_PMMA_CURVATURE,
} = await readPart<Timing>("works/eye-lens/timing.json");
const { music, effects, clips } = await readPart<Track>(
	"works/eye-lens/track.json",
);

test.each(Object.entries(assets))(
	"%s stays within the 20,000 byte delivery budget",
	async (name, file) => {
		expect(
			Bun.file(join(import.meta.dir, "../scripts/eye-lens", name + ".blend"))
				.size,
		).toBeGreaterThan(0);
		const bytes = await Bun.file(file).bytes();
		expect(bytes.length).toBeLessThanOrEqual(20000);
		const { issues } = await validateBytes(bytes);
		expect(issues.messages.filter((issue) => issue.severity === 0)).toEqual([]);
	},
);
test("five separate portraits and three credited voices", () => {
	const all = Object.values(roles);
	expect(all).toHaveLength(5);
	expect(all.every((r) => r.portrait && r.look.relief > 0)).toBe(true);
	expect(new Set(all.map((r) => r.seed)).size).toBe(5);
	expect(new Set(all.map((r) => r.hair.kind)).size).toBe(4);
	expect(new Set(lines.map((l) => l.voice.voice)).size).toBe(3);
	const list = episode.scenes.flatMap((s) => s.lines);
	expect(list).toHaveLength(48);
	expect(list.map(({ text, who }) => [text, who])).toEqual(
		lines.map((l) => [l.text, l.who]),
	);
	expect(list.some((l) => l.text === credit)).toBe(false);
});
test("cuts cover every frame and the pauses do not reveal the answer", () => {
	let next = 0;
	for (const s of cuts) {
		expect(s.from).toBe(next);
		expect(s.until).toBeGreaterThan(s.from);
		for (const n of [s.from, s.until - 1]) {
			const b = at(n / fps);
			expect(b.view).toBe(s.view);
			expect(framing(b).from).toBe(s.from);
		}
		next = s.until;
	}
	expect(next).toBe(duration * fps);
	for (const b of beats.filter((b) => b.view.startsWith("wait"))) {
		expect(b.end - b.start).toBeCloseTo(3.5);
		expect(caption(at(b.start))).toBe("");
	}
	expect(at(0).view).toBe("title");
	expect(starts.test - starts.title).toBe(5);
	expect(at(episode.titleAt).view).toBe("title");
});
test("captions follow the actual takes and together keep the entire spoken line", () => {
	for (const b of beats) {
		if (!b.speech) continue;
		const { take, start } = b.speech;
		expect(
			take.url.pathname.endsWith(
				"/" + lines.find((l) => l.view === b.view)!.key + ".mp3",
			),
		).toBe(true);
		const subtitles = [0, ...take.parts.map(([, t]) => t)].map((t) =>
			caption(at(start + t + 0.001)),
		);
		expect(subtitles.join("").replaceAll(/\s/g, "")).toBe(
			b.text.replaceAll(/\s/g, ""),
		);
		expect(caption(at(start + take.seconds + 0.35))).toBe("");
	}
	const question = at(starts.indexCompare + 0.35);
	expect(caption(question)).not.toContain("そう、アクリル");
});
test("the comparison waits for the spoken answer before highlighting acrylic", () => {
	const { start, take } = at(starts.indexCompare).speech!;
	const answer = Math.ceil((start + take.parts[2]![1]) * fps);
	const question = at((answer - 1) / fps);
	expect(caption(question)).toContain("どっち");
	expect(framing(question).angle).toBe("indices");
	const reveal = at(answer / fps);
	expect(caption(reveal)).toStartWith("そう、アクリル");
	expect(framing(reveal).angle).toBe("difference");
	expect(framing(at(starts.focusEarly - 1 / fps)).angle).toBe("refraction");
});
test("the clinic returns between the journal, the displaced lens and the improved support", () => {
	const scene = cuts.filter(
		(c) =>
			c.from >= starts.lecture1951 * fps && c.until <= starts.modernStand * fps,
	);
	let away = 0;
	for (const cut of scene) {
		if (["shoulder", "pair", "reader", "lensToReader"].includes(cut.angle))
			away = 0;
		else away += cut.until - cut.from;
		expect(away).toBeLessThanOrEqual(9 * fps);
	}
	const shoulder = scene.find((c) => c.angle === "shoulder")!;
	expect(caption(at(shoulder.from / fps))).toStartWith("ところが");
	const slip = scene.find((c) => c.angle === "slip")!;
	expect(caption(at((slip.until - 1) / fps))).toContain("ずれる");
	expect(framing(at(slip.until / fps)).angle).toBe("pair");
});
test("the patient reads the first row as soon as the chart comes into focus", () => {
	const row = at(starts.read);
	expect(row.scene).toBe(9);
	expect(row.voice).toBe("患者");
	expect(framing(row).angle).toBe("clear");
	expect(caption(at(starts.read + 11 / fps))).toBe("");
	expect(row.speech!.start).toBe(starts.read + 12 / fps);
	expect(caption(at(row.speech!.start))).toBe("ひ、か、り。");
	expect(framing(at(row.end)).angle).toBe("reader");
	expect(framing(at(starts.smaller - 1 / fps)).angle).toBe("readRow");
	expect(framing(at(starts.smaller)).angle).toBe("optician");
	expect(framing(at(starts.answer)).angle).toBe("reveal");
});
test("the same curvature puts the focus in front, removing the lens puts it behind", () => {
	expect(focalRatio(0)).toBeGreaterThan(1);
	expect(focalRatio(relativePower(N_NATURAL))).toBe(1);
	expect(focalRatio(relativePower(N_PMMA))).toBeLessThan(1);
	expect(focalRatio(relativePower(N_PMMA, MATCHED_PMMA_CURVATURE))).toBeCloseTo(
		1,
		8,
	);
});
test("the twelve scores cover their cues and sound ends before the credit", async () => {
	expect(music.length).toBe(chapters.length);
	expect(clips).toHaveLength(lines.length);
	for (const [i, clip] of clips.entries()) {
		expect(clip.start + clip.duration).toBeLessThanOrEqual(starts.breath);
		const next = clips[i + 1];
		if (next)
			expect(next.start - clip.start - clip.duration).toBeLessThanOrEqual(
				5 + 1e-7,
			);
	}
	expect(chapters.length).toBe(12);
	for (const [i, url] of music.entries()) {
		const c = chapters[i]!;
		expect(secondsOfMp3(await Bun.file(url).bytes())!).toBeGreaterThanOrEqual(
			Math.min(c.end, starts.notice) - c.start,
		);
	}
	expect(new Set(effects.map((e) => e.url.href)).size).toBe(9);
	for (const fx of effects) {
		const seconds = secondsOfMp3(await Bun.file(fx.url).bytes())!;
		expect(seconds).toBeGreaterThan(0);
		expect(
			fx.start + (fx.duration ?? seconds) / (fx.rate ?? 1),
		).toBeLessThanOrEqual(starts.notice);
	}
});
