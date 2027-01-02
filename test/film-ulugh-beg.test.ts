import { expect, test } from "bun:test";
import { score } from "../scripts/film/ulugh-beg/music";
import { lines } from "../scripts/film/ulugh-beg/voices";
import { secondsOfMp3 } from "../scripts/sound/mp3";
import lengths from "../works/ulugh-beg/lengths.json" with { type: "json" };
import { readPart } from "../scripts/film/json/source";
import type {
	Cuts,
	CutsA,
	CutsD,
	CutsG,
	CutsI,
	EpisodePart,
	Main,
	Script,
	Sun,
	Timing,
} from "../scripts/film/ulugh-beg/parts";

const { cuts, rehearsed } = await readPart<Cuts>("works/ulugh-beg/cuts.json");
const { BLOWS } = await readPart<CutsA>("works/ulugh-beg/cuts-a.json");
const { FELL } = await readPart<CutsD>("works/ulugh-beg/cuts-d.json");
const { NOONAT } = await readPart<CutsG>("works/ulugh-beg/cuts-g.json");
const { CLINK } = await readPart<CutsI>("works/ulugh-beg/cuts-i.json");
const { episode } = await readPart<EpisodePart>("works/ulugh-beg/episode.json");
const { default: film } = await readPart<Main>("works/ulugh-beg/main.json");
const { credit, scenes } = await readPart<Script>(
	"works/ulugh-beg/script.json",
);
const { DEEP, GAP, HALF_YEAR, HOLE, lands, onDay, R, STEP, SUMMER, WINTER } =
	await readPart<Sun>("works/ulugh-beg/sun.json");
const { beats, chapters, duration, fps, off, on } = await readPart<Timing>(
	"works/ulugh-beg/timing.json",
);

test("台本の全行が、画面と収録の行に一致し、出典は読まない", async () => {
	const script = await Bun.file(
		new URL("../works/ulugh-beg/screenplay.md", import.meta.url),
	).text();
	const words = [...script.matchAll(/^(?:[^\s「（#]+)?「(.+)」$/gm)]
		.map((it) => it[1])
		.join("")
		.replaceAll("　", "");
	expect(words).toBe(lines.map((it) => it.text.replaceAll("　", "")).join(""));
	expect(beats.map((it) => it.text)).toEqual(lines.map((it) => it.text));
	expect(lines).toHaveLength(152);
	expect(words).not.toContain(credit);
});

test("全行の声があり、測った秒は録音の中に収まる", async () => {
	const measured: Record<string, { seconds: number; levels?: string }> =
		lengths;
	expect(Object.keys(measured)).toEqual(beats.map((it) => it.id));
	for (const { id, file, who } of lines) {
		const long = secondsOfMp3(await Bun.file(file).bytes()) ?? 0;
		expect(long).toBeGreaterThanOrEqual(measured[id]!.seconds - 0.03);
		// 口を動かす人の行だけが、口の開きを持つ。
		expect(measured[id]!.levels !== undefined).toBe(who !== "語り");
	}
	const said = new Set(
		scenes.flatMap((it) => it.lines.flatMap(({ who }) => who ?? [])),
	);
	expect(said).toEqual(new Set(["カーシー", "ウルグ・ベク"]));
});

test("一つの時計で九場を送る。場の間は1秒以上、最後の声のあとは10秒以上", () => {
	expect(film.fps).toBe(fps);
	expect(film.duration).toBe(duration);
	expect(chapters).toHaveLength(9);
	let end = 0;
	for (const it of episode.scenes) {
		expect(it.from).toBe(end);
		end = it.to;
	}
	expect(end).toBe(duration);
	for (const [i, it] of beats.entries()) {
		const before = beats[i - 1];
		if (before)
			expect(it.from - before.to).toBeGreaterThanOrEqual(
				before.scene === it.scene ? 0 : 1,
			);
	}
	expect(duration - beats.at(-1)!.to).toBeGreaterThanOrEqual(10);
	for (const [i, it] of cuts.entries())
		if (i) expect(it.at).toBeGreaterThan(cuts[i - 1]!.at);
	expect(cuts[0]!.at).toBeLessThanOrEqual(5);
	expect(cuts.at(-1)!.at).toBeLessThan(duration);
	for (const { cut, time } of rehearsed)
		expect(time).toBeGreaterThanOrEqual(cut.at);
});

test("夏の光は地面の下、冬の光は上に落ち、一度は大人の一歩ぶん", () => {
	expect(SUMMER).toBeCloseTo(73.8, 1);
	expect(WINTER).toBeCloseTo(26.8, 1);
	expect(onDay(0)).toBeCloseTo(SUMMER, 6);
	expect(onDay(HALF_YEAR)).toBeCloseTo(WINTER, 2);
	expect(STEP).toBeCloseTo(0.702, 3);
	expect(lands(SUMMER)[1]).toBeCloseTo(-9.4, 1);
	expect(lands(WINTER)[1]).toBeCloseTo(11.1, 1);
	// 坂のいちばん下は穴の真下で、ほった深さのぶん、穴は低い。
	expect(HOLE + DEEP).toBe(R);
	expect(lands(90)[1]).toBeCloseTo(-DEEP, 9);
	// 本の値と、当時の空との差は、坂の上で一センチと少し。
	expect(GAP).toBeWithin(0.01, 0.015);
});

test("輪をこわす所、答えを待つ所、正午と、石に当たる所は、曲を止める", () => {
	let last = 0;
	for (const [name, , from, to] of score) {
		expect(`${name} ${from >= last && to > from}`).toBe(`${name} true`);
		last = to;
	}
	expect(last).toBeLessThanOrEqual(duration);
	const quiet = (from: number, to: number) =>
		score.every(([, , a, b]) => b <= from || a >= to);
	expect(quiet(BLOWS[0] - 1, off("1-5"))).toBe(true);
	expect(quiet(on("4-14"), on("4-15"))).toBe(true);
	expect(quiet(FELL - 1, off("4-26"))).toBe(true);
	expect(quiet(on("7-5"), NOONAT)).toBe(true);
	expect(quiet(CLINK - 1, CLINK + 2)).toBe(true);
	expect(quiet(on("9-13"), off("9-13"))).toBe(true);
});
