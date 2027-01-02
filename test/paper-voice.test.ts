import { expect, test } from "bun:test";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { validateBytes } from "gltf-validator";
import { NodeIO } from "@gltf-transform/core";
import { Raycaster, Vector3 } from "three";
import { rowsOf } from "../film/caption";
import { lines } from "../scripts/paper-voice/voices";
import { readPart } from "../scripts/film/json/source";
import type {
	Assets,
	Cuts,
	EpisodePart,
	Main,
	Office,
	Script,
	Takes,
	Timing,
	Track,
} from "../scripts/paper-voice/parts";

const { assets } = await readPart<Assets>("works/paper-voice/assets.json");
const { office } = await readPart<Office>("works/paper-voice/office.json");
const { cuts, shots, shotAt } = await readPart<Cuts>(
	"works/paper-voice/cuts.json",
);
const { episode } = await readPart<EpisodePart>(
	"works/paper-voice/episode.json",
);
const { takes, envelope } = await readPart<Takes>(
	"works/paper-voice/takes.json",
);
const { soundtrack } = await readPart<Track>("works/paper-voice/track.json");
const { default: paperVoice } = await readPart<Main>(
	"works/paper-voice/main.json",
);
const { credit, scenes, scott1857, scott1860 } = await readPart<Script>(
	"works/paper-voice/script.json",
);
const { at, beats, chapters, duration, fps, starts } = await readPart<Timing>(
	"works/paper-voice/timing.json",
);

test.each(Object.entries(assets))(
	"%s has a Blender original and a valid GLB up to 50,000 bytes",
	async (name, url) => {
		const source = join(
			import.meta.dir,
			"../scripts/paper-voice",
			`${name}.blend`,
		);
		expect(await Bun.file(source).exists()).toBe(true);
		const glb = await Bun.file(url).bytes();
		expect(glb.length).toBeLessThanOrEqual(50_000);
		expect((await validateBytes(glb)).issues).toMatchObject({ numErrors: 0 });
	},
);

test("the office supplies the desk under the scanner, documents and speaker", async () => {
	const { json } = await new NodeIO().binaryToJSON(
		await Bun.file(assets.scanner).bytes(),
	);
	expect(json.nodes?.map(({ name }) => name).sort()).toEqual([
		"bar",
		"bed",
		"monitor",
	]);
	const lab = office();
	try {
		lab.group.updateMatrixWorld();
		for (const [x, z] of [
			[-0.42, -0.11],
			[-0.2, -0.23],
			[0.624, 0.145],
		] as const) {
			const down = new Raycaster(
				new Vector3(x, 1, z),
				new Vector3(0, -1, 0),
				0,
				0.5,
			);
			const [top] = down.intersectObject(lab.group);
			expect(top?.point.y).toBeCloseTo(0.745, 5);
		}
	} finally {
		lab.dispose();
	}
});

test("twelve scenes follow one another without a gap, in whole frames", () => {
	expect(chapters).toHaveLength(12);
	let frame = 0;
	for (const b of beats) {
		expect(Math.round(b.start * fps)).toBe(frame);
		frame = Math.round(b.end * fps);
		expect(at((frame - 1) / fps).id).toBe(b.id);
	}
	expect(frame / fps).toBe(duration);
	expect(paperVoice.duration).toBe(duration);
});

test("every caption fits in two lines", () => {
	for (const { text, voice } of beats)
		if (text)
			expect(
				rowsOf(voice ? `「${text}」` : text, (s) => s.length * 47).length,
			).toBeLessThanOrEqual(2);
});

test("only verified Scott writings are quoted, and ending keeps credit separate from voice", () => {
	const voices = new Set(beats.map((b) => b.voice).filter(Boolean));
	expect([...voices].sort()).toEqual([scott1857, scott1860].sort());
	const [notice, hold, fade] = beats.slice(-3);
	expect([notice!.text, hold!.text, fade!.text]).toEqual(["", "", ""]);
	expect([hold!.end - hold!.start, fade!.end - fade!.start]).toEqual([10, 2]);
	expect(credit).toBe(
		"スコット・ド・マルタンヴィルの記録とFirst Soundsの研究をもとに、実験の様子と音の図を想像して描きました。",
	);
});

test("all three thinking pauses wait at least three seconds", () => {
	const waits = new Map(
		scenes.flatMap((s) =>
			s.lines.map((l: readonly unknown[]) => [l[0], l[3] ?? 0] as const),
		),
	);
	for (const view of ["thinkScan", "thinkLine", "thinkWho"])
		expect(waits.get(view)).toBeGreaterThanOrEqual(3);
});

test("key numerical facts hold", () => {
	expect(2008 - 1860).toBe(148);
	expect(1877 - 1860).toBe(17);
	expect(500 / 2).toBe(250);
});

test("a direct seek lands on the right shot, including at every cut", () => {
	let frame = 0;
	for (const { from, to, angle, view } of cuts) {
		expect(from).toBe(frame);
		expect(to).toBeGreaterThan(from);
		for (const f of [to - 1, from])
			expect(shotAt(f)).toMatchObject({ angle, view });
		frame = to;
	}
	expect(frame).toBe(Math.round(duration * fps));
	for (const { from, to } of shots) {
		expect(shotAt(from).k).toBe(0);
		for (const cut of cuts.filter((c) => c.from > from && c.from < to)) {
			expect(shotAt(cut.from).k).toBeGreaterThanOrEqual(shotAt(cut.from - 1).k);
		}
	}
});

test("the title and the correction of the two words survive a seek in the full episode", () => {
	expect(episode.about).toBeUndefined();
	const angleAt = (t: number) => shotAt(Math.floor(t * fps)).angle;
	expect(angleAt(episode.titleAt)).toBe("title");
	// 語りの「フォルメ」「ウマーネ」、朗読で訂正した瞬間、終幕の回想。
	for (const offset of [1.96, 3.03])
		expect(angleAt(starts.marginNote + offset)).toBe("words");
	expect(angleAt(starts.quote1860 + 1.5)).toBe("correction");
	expect(angleAt(starts.closeNote + 4)).toBe("correction");
});

test("each caption and its reading still have the measured recording", async () => {
	expect(Object.keys(takes)).toHaveLength(lines.length);
	for (const { view, file } of lines) {
		const take = takes[view as keyof typeof takes];
		expect(take.url.href).toBe(pathToFileURL(file).href);
		expect(await Bun.file(take.url).exists()).toBe(true);
		expect(take.seconds).toBeGreaterThan(0);
		expect(take.gain).toBeGreaterThan(0);
	}
});

test("the player, speech and marked waveform use the same sample at both speeds", () => {
	const { speech, bed } = soundtrack();
	const listed = episode.scenes.flatMap((scene) => scene.lines);
	const demos = beats.flatMap((b) => b.demos);
	expect(demos.map((d) => d.rate)).toEqual([2, 1, 2, 1]);
	expect(envelope).toHaveLength(300);
	expect(Math.max(...envelope)).toBe(100);
	expect(speech).toHaveLength(lines.length - 1 + demos.length);
	expect(listed).toHaveLength(speech.length);
	expect(bed.slice(0, chapters.length).map((clip) => clip.start)).toEqual(
		chapters.map((c) => c.start),
	);
	let previous = 0;
	for (const [i, clip] of speech.entries()) {
		const row = listed[i]!;
		const end = clip.start + clip.duration! / (clip.rate ?? 1);
		expect(clip.start).toBeGreaterThanOrEqual(previous);
		expect(row.to).toBeCloseTo(end, 5);
		if (clip.rate) {
			expect(clip.url).toEqual(takes.sample.url);
			expect(clip.start).toBe(row.from);
			expect(demos.find((d) => d.start === clip.start)).toMatchObject({
				end,
				rate: clip.rate,
			});
			expect(shotAt(Math.ceil(clip.start * fps)).angle).toBe("demo");
		} else {
			expect(clip.start - row.from).toBeCloseTo(3 / fps, 5);
		}
		previous = end;
	}
	expect(previous).toBeLessThan(starts.notice);
	expect(listed.at(-1)!.text).toBe(at(starts.finale).text);
});
