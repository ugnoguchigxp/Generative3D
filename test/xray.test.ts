import { expect, test } from "bun:test";
import { join } from "node:path";
import { validateBytes } from "gltf-validator";
import { secondsOfMp3 } from "../scripts/sound/mp3";
import { roles } from "../scripts/film/portraits";
import { lines } from "../scripts/xray/voices";
import { sceneFrom } from "../src/play/finding";
import people from "../works/xray/cast.json";
import { readPart } from "../scripts/film/json/source";
import type {
	Assets,
	Cuts,
	EpisodePart,
	Main,
	Script,
	Timing,
	Track,
	View,
} from "../scripts/xray/parts";

const { assets } = await readPart<Assets>("works/xray/assets.json");
const { cuts, sceneAt } = await readPart<Cuts>("works/xray/cuts.json");
const { episode } = await readPart<EpisodePart>("works/xray/episode.json");
const { credit } = await readPart<Script>("works/xray/script.json");
const { default: xray } = await readPart<Main>("works/xray/main.json");
const {
	at,
	beats,
	chapters,
	counted,
	densityGuide,
	graspLead,
	polarity,
	releaseCatch,
	transmission,
	weightCount,
	wordsAt,
} = await readPart<Timing>("works/xray/timing.json");
const { soundtrack } = await readPart<Track>("works/xray/track.json");

test.each(Object.entries(assets))(
	"%s has a Blender original and a valid GLB up to 20,000 bytes",
	async (name, url) => {
		const source = Bun.file(
			join(import.meta.dir, "../scripts/xray", name + ".blend"),
		);
		expect(await source.exists()).toBe(true);
		const glb = await Bun.file(url).bytes();
		expect(glb.length).toBeLessThanOrEqual(20_000);
		expect(new TextDecoder().decode(glb.slice(0, 4))).toBe("glTF");
		expect((await validateBytes(glb)).issues).toMatchObject({ numErrors: 0 });
	},
);

test("the twelve scenes cover all beats continuously with a standalone closing notice", () => {
	expect(Object.keys(assets).sort()).toEqual([
		"apron",
		"book",
		"cards",
		"cassette",
		"magnet",
		"plates",
		"screen",
		"tube",
		"weightbox",
	]);
	expect(chapters).toHaveLength(12);
	let frame = 0;
	for (const b of beats) {
		expect(b.start * xray.fps).toBe(frame);
		frame = Math.round(b.end * xray.fps);
		expect(at((frame - 1) / xray.fps).view).toBe(b.view);
	}
	expect(frame).toBe(Math.round(xray.duration * xray.fps));

	const readings = beats.filter((b) => b.voice).map((b) => b.voice);
	expect(readings.length).toBeGreaterThanOrEqual(4);
	expect(readings.every((v) => v === "レントゲンの論文")).toBe(true);

	const notice = beats.find((b) => b.view === "notice")!;
	expect(credit).toBe(
		"レントゲンの論文をもとに、実験の様子を想像して描きました。",
	);
	expect(notice.text).toBe("");
	expect(notice.speech).toBeUndefined();
	const hold = beats.find((b) => b.view === "holdEnd")!;
	const fade = beats.find((b) => b.view === "fadeEnd")!;
	expect(hold.end - hold.start).toBe(10);
	expect(fade.end - fade.start).toBeGreaterThanOrEqual(2);
	expect(fade.end - fade.start).toBeLessThanOrEqual(2.125);
});

test("next scene advances while paused even when the audio clock truncates to microseconds", () => {
	let time = 0;
	for (const chapter of chapters.slice(1)) {
		const next = sceneFrom(episode.scenes, time, 1)!;
		time = Math.trunc(next * 1_000_000) / 1_000_000;
		expect(Math.floor(time * xray.fps + 1e-4)).toBe(chapter.start * xray.fps);
	}
	expect(sceneFrom(episode.scenes, time, 1)).toBeUndefined();
});

test("all four prediction pauses wait at least 3 seconds silently before the reveal", () => {
	for (const [waitView, answerView] of [
		["cardsWait", "cardsShow"],
		["metalWait", "aluShow"],
		["boxWait", "boxOpen"],
		["polarityWait", "polarityShow"],
	] as const) {
		const idx = beats.findIndex((b) => b.view === waitView);
		const pause = beats[idx]!;
		const answer = beats[idx + 1]!;
		expect(pause.text).toBe("");
		expect(pause.speech).toBeUndefined();
		expect(pause.end - pause.start).toBeGreaterThanOrEqual(3);
		expect(answer.view).toBe(answerView);
	}
});

test("all 51 lines use the right recording, with at least a second between scenes", async () => {
	const { voices } = soundtrack();
	expect(lines).toHaveLength(51);
	expect(voices).toHaveLength(51);
	let previous = 0;
	let scene = 0;
	let cursor = 0;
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
		if (scene) {
			expect(v.start - previous).toBeGreaterThanOrEqual(
				scene !== b.scene ? 1 - 1e-7 : 0,
			);
			expect(v.start - previous).toBeLessThanOrEqual(5);
		}
		const full = secondsOfMp3(await Bun.file(v.url).bytes())!;
		expect(full).toBeGreaterThan(0);
		expect(v.duration! + v.offset!).toBeLessThanOrEqual(full + 1 / 48000);
		expect(v.gain!).toBeGreaterThan(0);
		previous = stop;
		scene = b.scene;
	}
	expect(cursor).toBe(51);
});

test("all 12 BGM tracks and effects are local and cover each scene", async () => {
	const { bed } = soundtrack();
	const cues = bed.filter((c) => c.url.pathname.includes("/music/"));
	expect(cues).toHaveLength(12);
	for (const [i, ch] of chapters.entries()) {
		expect(cues[i]!.start).toBe(ch.start);
		expect(cues[i]!.duration).toBe(ch.end - ch.start);
	}
	for (const c of bed) {
		expect(c.url.protocol).toBe("file:");
		const full = secondsOfMp3(await Bun.file(c.url).bytes())!;
		expect(full).toBeGreaterThan(0);
		const length = c.duration ?? full;
		expect(length).toBeLessThanOrEqual(full);
		expect(c.start + length / (c.rate ?? 1)).toBeLessThanOrEqual(
			xray.duration + 1 / 48000,
		);
	}
});

test("transmission, density, weight count, and screen/plate polarity match the explanation", () => {
	expect(transmission.blackPaper).toBeGreaterThan(transmission.book1000);
	expect(transmission.book1000).toBeGreaterThan(transmission.alu15mm);
	expect(transmission.alu15mm).toBeGreaterThan(transmission.bone);
	expect(transmission.bone).toBeGreaterThan(transmission.lead1_5mm);
	expect(transmission.foil1).toBeGreaterThan(transmission.foilStack);
	expect(transmission.flesh).toBeGreaterThan(transmission.bone);

	expect(densityGuide.wood).toBeLessThan(densityGuide.alu);
	expect(densityGuide.alu).toBeLessThan(densityGuide.lead);
	expect(weightCount).toBe(5);

	expect(polarity("screen").background).toBe("#9fd6a8");
	expect(polarity("screen").bone).toBe("#1a2b20");
	expect(polarity("plate").background).toBe("#11161d");
	expect(polarity("plate").bone).toBe("#e3e8ee");
	expect(polarity("print").bone).toBe("#26282c");
});

test("both demonstrators have their own parametric faces and hair", () => {
	const cast = roles("works/xray/cast.json", people);
	expect(cast.map((r) => r.missing)).toEqual([[], []]);
	expect(new Set(cast.map((r) => r.p.seed)).size).toBe(2);
	expect(new Set(cast.map((r) => r.p.hair.kind)).size).toBe(2);
});

test("each frame belongs to one shot even across the counting pause and closing credit", () => {
	let next = 0;
	for (const cut of cuts) {
		expect(cut.start).toBe(next);
		expect(cut.end).toBeGreaterThan(cut.start);
		const first = Math.round(cut.start * xray.fps);
		const end = Math.round(cut.end * xray.fps);
		expect(first / xray.fps).toBe(cut.start);
		expect(end / xray.fps).toBe(cut.end);
		for (let i = first; i < end; i++) {
			const shot = sceneAt(i / xray.fps);
			if (
				shot.lens !== cut.lens ||
				shot.cutStart !== cut.start ||
				shot.cutEnd !== cut.end ||
				!(shot.push >= 0 && shot.push <= 1)
			)
				throw new Error("camera at frame " + i);
		}
		next = cut.end;
	}
	expect(next).toBe(xray.duration);
	const view = (name: View) => beats.find((b) => b.view === name)!;
	const wait = view("boxWait");
	expect(sceneAt(wait.start).lens).toBe("light");
	expect(sceneAt(wait.start).cutEnd).toBeGreaterThan(wait.end + 4);
	expect(sceneAt(view("boxOpen").start + releaseCatch).lens).toBe("above");
	expect(sceneAt(view("notice").start).cutEnd).toBe(xray.duration);
	expect(sceneAt(view("leadAgain").start + 2.5).lens).toBe("lining");
	expect(sceneAt(view("wifeHand").end - 0.2).lens).toBe("rings");
});

test("the numbers on the screen follow the count, and the answer precedes the catch", () => {
	const box = beats.find((b) => b.view === "boxOpen")!;
	const caption = (t: number) => wordsAt(at(box.start + t));
	const calls = [0.22, 1.25, 2, 2.75, 3.45];
	expect(caption(-0.1)).toBe("");
	for (const [i, t] of calls.entries()) {
		expect(counted(t)).toBe(i + 1);
		expect(caption(t).split("、")).toHaveLength(i + 1);
		expect(caption(t)).not.toContain("五つ");
	}
	expect(caption(4.7)).toBe("五つ！");
	expect(sceneAt(box.start + 4.7).lens).toBe("light");
	expect(caption(4.7)).toBe(caption(releaseCatch - 0.1));
	expect(caption(3.45) + caption(4.7) + caption(releaseCatch + 0.1)).toBe(
		box.text,
	);
});

test("Toko shows the magnet before the diagram, then Yui reacts", () => {
	const magnet = beats.find((b) => b.view === "magnetTest")!;
	const shot = (t: number) => sceneAt(magnet.start + t);
	expect(shot(1.5).lens).toBe("toko");
	expect(shot(3.5).lens).toBe("optics");
	expect(shot(7.5).lens).toBe("optics");
	expect(shot(9.25).lens).toBe("overToko");
	expect(wordsAt(shot(3.5)) + wordsAt(shot(7.5))).toBe(magnet.text);
});

test("both returns to the experiment replace the book before showing bones", () => {
	for (const view of ["handBack", "recap"] as const) {
		const line = beats.find((b) => b.view === view)!;
		const change = cuts.find(
			(c) => c.view === view && c.lens === "sample",
		)!.start;
		const stop = beats.find(
			(b) => b.view === (view === "recap" ? "notice" : "mirrorTest"),
		)!.start;
		for (let f = line.start * xray.fps; f < stop * xray.fps; f++) {
			const t = f / xray.fps;
			const s = sceneAt(t);
			if (s.lens === "end") continue;
			if (s.book !== t < change || s.hand !== t >= change)
				throw new Error("sample at frame " + f);
		}
		expect(sceneAt(change - 1 / xray.fps)).toMatchObject({
			view,
			lens: "edge",
			book: true,
			hand: false,
		});
		expect(sceneAt(change)).toMatchObject({
			view,
			lens: "sample",
			book: false,
			hand: true,
		});
	}
	const continuation = beats.find((b) => b.view === "recap2")!;
	expect(sceneAt(continuation.start)).toMatchObject({
		view: "recap2",
		book: false,
		hand: true,
	});
});

test("Yui carries the lead sample from the rack to the protective apron", () => {
	const line = (view: View) => beats.find((b) => b.view === view)!;
	const lift = line("publish").start + graspLead;
	expect(sceneAt(lift - 2).lens).toBe("follow");
	expect(sceneAt(lift).lens).toBe("pickup");
	expect(
		soundtrack().bed.some(
			(c) => c.start === lift && c.url.pathname.endsWith("/metal.mp3"),
		),
	).toBe(true);
	expect(sceneAt(line("shield").start + 3.8).lens).toBe("shoulder");
	expect(sceneAt(line("leadAgain").start + 2.5).lens).toBe("lining");
	expect(sceneAt(line("hospitalEnd").start + 1.7).lens).toBe("discovery");
	for (const cut of cuts.filter((c) => c.lens === "window"))
		expect(cut.end - cut.start).toBeLessThan(5);
});

test("caption changes keep every spoken word and do not reveal the next clause early", () => {
	for (const [view, mark, second] of [
		["modelCompare", "また、", 6.9],
		["publish", "1901", 6.63],
		["shield", "撮影室", 4.94],
		["leadAgain", "鉛と", 2.75],
	] as const) {
		const line = beats.find((b) => b.view === view)!;
		const frame = Math.ceil((line.start + second) * xray.fps);
		const before = wordsAt(at((frame - 1) / xray.fps));
		const after = wordsAt(at(frame / xray.fps));
		expect(before).not.toContain(mark);
		expect(after.startsWith(mark)).toBe(true);
		expect(before + after).toBe(line.text);
	}
});
