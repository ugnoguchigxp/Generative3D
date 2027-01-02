import { expect, test } from "bun:test";
import { join } from "node:path";
import { validateBytes } from "gltf-validator";
import { rowsOf } from "../film/caption";
import { secondsOfMp3 } from "../scripts/sound/mp3";
import { readPart } from "../scripts/film/json/source";
import type {
	Assets,
	ExtraFood,
	Food,
	Main,
	Music,
	Script,
	Spare,
	Timing,
} from "../scripts/bread/parts";

const { assets } = await readPart<Assets>("works/bread/assets.json");
const { extraFood } = await readPart<ExtraFood>("works/bread/extra-food.json");
const { tableFood } = await readPart<Food>("works/bread/food.json");
const { default: bread } = await readPart<Main>("works/bread/main.json");
const { music } = await readPart<Music>("works/bread/music.json");
const { bosch, credit, familyNote, haber, later, scenes } =
	await readPart<Script>("works/bread/script.json");
const { spare } = await readPart<Spare>("works/bread/spare.json");
const { at, beats, chapters, duration, fps, starts } = await readPart<Timing>(
	"works/bread/timing.json",
);

const food = new Set([...Object.keys(tableFood), ...Object.keys(extraFood)]);
test.each(
	Object.entries({ ...assets, ...extraFood, ...spare }).map(([name, url]) => ({
		name,
		url,
		maximum: food.has(name) ? 40_000 : 20_000,
	})),
)(
	"$name has a Blender original and a valid GLB up to $maximum bytes",
	async ({ name, url, maximum }) => {
		const source = join(import.meta.dir, "../scripts/bread", `${name}.blend`);
		expect(await Bun.file(source).exists()).toBe(true);
		const glb = await Bun.file(url).bytes();
		expect(glb.length).toBeLessThanOrEqual(maximum);
		expect((await validateBytes(glb)).issues).toMatchObject({ numErrors: 0 });
	},
);

test("twelve scenes follow one another without a gap, in whole frames", () => {
	expect(chapters).toHaveLength(12);
	let frame = 0;
	for (const b of beats) {
		expect(Math.round(b.start * fps)).toBe(frame);
		frame = Math.round(b.end * fps);
		expect(at((frame - 1) / fps).id).toBe(b.id);
	}
	expect(frame / fps).toBe(duration);
	expect(bread.duration).toBe(duration);
});

test("the title, each scene and the closing credits have music for their full duration", async () => {
	const cuts = [
		0,
		starts.tube,
		...chapters.slice(1).map((chapter) => chapter.start),
		starts.holdEnd,
		duration,
	];
	expect(music).toHaveLength(cuts.length - 1);
	for (const [i, clip] of music.entries()) {
		expect(clip.start).toBe(cuts[i]!);
		expect(clip.start + clip.duration).toBeCloseTo(cuts[i + 1]!, 6);
		const seconds = secondsOfMp3(await Bun.file(clip.url).bytes());
		expect(seconds).toBeGreaterThanOrEqual(clip.duration);
	}
});

test("every caption fits in two lines", () => {
	for (const { text, voice } of beats)
		if (text)
			expect(
				rowsOf(voice ? `「${text}」` : text, (s) => s.length * 47).length,
			).toBeLessThanOrEqual(2);
});

test("only the two lectures and the later speech are quoted", () => {
	const voices = new Set(beats.map((b) => b.voice).filter(Boolean));
	expect([...voices].sort()).toEqual([haber, bosch, later].sort());
});

test("the family note follows the last voice and leaves ten seconds for the credit before the fade", () => {
	const [closing, notice, hold, fade] = beats.slice(-4);
	expect(closing!.view).toBe("choose");
	const last = closing!.speech!;
	expect(last.start + last.take.seconds).toBeLessThan(notice!.start);
	expect(beats.slice(-3).map((b) => b.view)).toEqual([
		"notice",
		"holdEnd",
		"fadeEnd",
	]);
	for (const beat of beats.slice(-3)) {
		expect(beat.text).toBe("");
		expect(beat.speech).toBeUndefined();
	}
	expect(notice!.end - notice!.start).toBeGreaterThanOrEqual(9);
	expect(familyNote.join("")).toContain("創業者ロバート・ボッシュの甥");
	expect([hold!.end - hold!.start, fade!.end - fade!.start]).toEqual([10, 2]);
	expect(credit).toBe(
		"ハーバーとボッシュの研究の記録をもとに、部屋や工場、人の動きは、想像して描きました。",
	);
});

test("whoever is asked has three seconds to think", () => {
	const waits = new Map(
		scenes.flatMap((s) =>
			s.lines.map((l: readonly unknown[]) => [l[0], l[3] ?? 0] as const),
		),
	);
	for (const view of ["guess", "why"])
		expect(waits.get(view)).toBeGreaterThanOrEqual(3);
});
