import { expect, test } from "bun:test";
import { score } from "../scripts/film/late-moon/music";
import { lines } from "../scripts/film/late-moon/voices";
import { secondsOfMp3 } from "../scripts/sound/mp3";
import lengths from "../works/late-moon/lengths.json" with { type: "json" };
import { readPart } from "../scripts/film/json/source";
import type {
	Corridor,
	Cuts,
	CutsB,
	CutsC,
	EpisodePart,
	Main,
	Orbit,
	Script,
	Timing,
} from "../scripts/film/late-moon/parts";

const { cuts } = await readPart<Cuts>("works/late-moon/cuts.json");
const { landing, trials } = await readPart<CutsB>(
	"works/late-moon/cuts-b.json",
);
const { ARRIVE, BRIGHT, FREED, FREEZE, glow } = await readPart<CutsC>(
	"works/late-moon/cuts-c.json",
);
const { EVERY } = await readPart<Corridor>("works/late-moon/corridor.json");
const { episode } = await readPart<EpisodePart>("works/late-moon/episode.json");
const { default: film } = await readPart<Main>("works/late-moon/main.json");
const { JUPITER, LAP, LAPS, laterAt, minutesAt, NOVEMBER } =
	await readPart<Orbit>("works/late-moon/orbit.json");
const { credit, scenes } = await readPart<Script>(
	"works/late-moon/script.json",
);
const { beats, chapters, CLICK, duration, fps, off, on } =
	await readPart<Timing>("works/late-moon/timing.json");

test("台本の全行が、画面と収録の行に一致し、出典は読まない", async () => {
	const script = await Bun.file(
		new URL("../works/late-moon/screenplay.md", import.meta.url),
	).text();
	const words = [...script.matchAll(/^(?:[^\s「（#]+)?「(.+)」$/gm)]
		.map((it) => it[1])
		.join("")
		.replaceAll("　", "");
	expect(words).toBe(lines.map((it) => it.text.replaceAll("　", "")).join(""));
	expect(beats.map((it) => it.text)).toEqual(lines.map((it) => it.text));
	expect(lines).toHaveLength(124);
	expect(script).toContain(credit);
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
});

test("一つの時計で十場を送る。場の間は1秒以上、終わりは光だけを10秒", () => {
	expect(film.fps).toBe(fps);
	expect(film.duration).toBe(duration);
	expect(chapters).toHaveLength(10);
	expect(episode.revealOnCue).toBe(true);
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
});

test("指をさして待つ十秒は、声の長さが変わっても十秒のまま", () => {
	expect(CLICK - on("1-12")).toBe(10);
	expect(on("1-13") - off("1-12")).toBeGreaterThan(4);
	expect(off("1-13")).toBeLessThan(CLICK);
	expect(on("1-14") - CLICK).toBeGreaterThan(2);
});

test("玉は三秒ごとに出て、受ける人が遠ざかれば間がのび、近づけばちぢむ", () => {
	const gaps = (it: (typeof trials)["still"]) =>
		Array.from(
			{ length: it.many - 1 },
			(_, k) => landing(it, k + 1) - landing(it, k),
		);
	for (const gap of gaps(trials.still)) expect(gap).toBeCloseTo(EVERY, 6);
	// 最後の一つは、人が止まってから届くので数えない。
	for (const gap of gaps(trials.back).slice(0, -1))
		expect(gap).toBeGreaterThan(EVERY + 0.5);
	for (const gap of gaps(trials.early).slice(0, -1))
		expect(gap).toBeLessThan(EVERY - 0.5);
	for (const gap of gaps(trials.none)) expect(gap).toBeCloseTo(EVERY, 6);
});

test("月と光の時刻は、惑星の動きから出した値に合う", () => {
	expect(NOVEMBER).toBeCloseTo(LAPS * LAP, 9);
	expect(JUPITER).toBeCloseTo(5.17, 1);
	expect(minutesAt(0)).toBeCloseTo(35.4, 1);
	expect(minutesAt(NOVEMBER)).toBeCloseTo(46, 1);
	expect(laterAt(NOVEMBER)).toBeCloseTo(10.6, 1);
});

test("待つ所と、最後に光が届く前は、曲を止める", () => {
	let last = 0;
	for (const [name, , from, to] of score) {
		expect(`${name} ${from >= last && to > from}`).toBe(`${name} true`);
		last = to;
	}
	expect(last).toBeLessThanOrEqual(duration);
	const quiet = (from: number, to: number) =>
		score.every(([, , a, b]) => b <= from || a >= to);
	expect(quiet(on("1-12"), CLICK + 2)).toBe(true);
	expect(quiet(on("7-3"), BRIGHT)).toBe(true);
	expect(quiet(FREEZE, on("9-12"))).toBe(true);
	expect(quiet(ARRIVE - 2, ARRIVE + 2)).toBe(true);
	expect(glow(on("7-3"))).toBe(0);
	expect(glow(BRIGHT)).toBe(1);
	expect(FREED).toBeLessThan(ARRIVE);
});

test("名前のある人の行は、台本の二人だけ", () => {
	const said = new Set(
		scenes.flatMap((it) => it.lines.flatMap(({ who }) => who ?? [])),
	);
	expect(said).toEqual(new Set(["カッシーニ", "レーマー"]));
});
