import { expect, test } from "bun:test";
import { score } from "../scripts/film/ibn-al-nafis/music";
import { lines } from "../scripts/film/ibn-al-nafis/voices";
import { secondsOfMp3 } from "../scripts/sound/mp3";
import lengths from "../works/ibn-al-nafis/lengths.json" with { type: "json" };
import { readPart } from "../scripts/film/json/source";
import type {
	Cuts,
	CutsA,
	CutsE,
	CutsG,
	CutsH,
	CutsI,
	CutsJ,
	EpisodePart,
	Layout,
	Main,
	Script,
	Timing,
} from "../scripts/film/ibn-al-nafis/parts";

const { cuts, rehearsed } = await readPart<Cuts>(
	"works/ibn-al-nafis/cuts.json",
);
const { DROPS } = await readPart<CutsA>("works/ibn-al-nafis/cuts-a.json");
const { GO, LAND } = await readPart<CutsE>("works/ibn-al-nafis/cuts-e.json");
const { BURST, DRY, PUSH, PUSH2 } = await readPart<CutsG>(
	"works/ibn-al-nafis/cuts-g.json",
);
const { SHARP } = await readPart<CutsH>("works/ibn-al-nafis/cuts-h.json");
const { PEN } = await readPart<CutsI>("works/ibn-al-nafis/cuts-i.json");
const { FALLS } = await readPart<CutsJ>("works/ibn-al-nafis/cuts-j.json");
const { episode } = await readPart<EpisodePart>(
	"works/ibn-al-nafis/episode.json",
);
const { PITS, tunnel, wallAt } = await readPart<Layout>(
	"works/ibn-al-nafis/layout.json",
);
const { default: film } = await readPart<Main>("works/ibn-al-nafis/main.json");
const { credit, scenes } = await readPart<Script>(
	"works/ibn-al-nafis/script.json",
);
const { beats, chapters, duration, fps, off, on } = await readPart<Timing>(
	"works/ibn-al-nafis/timing.json",
);

test("台本の全行が、画面と収録の行に一致し、出典は読まない", async () => {
	const script = await Bun.file(
		new URL("../works/ibn-al-nafis/screenplay.md", import.meta.url),
	).text();
	const words = [...script.matchAll(/^(?:\*\*[^*]+\*\*)?「(.+)」$/gm)]
		.map((it) => it[1])
		.join("");
	const bare = (text: string) => text.replaceAll(/[　\s]/g, "");
	expect(bare(words)).toBe(bare(lines.map((it) => it.text).join("")));
	expect(beats.map((it) => it.text)).toEqual(lines.map((it) => it.text));
	expect(lines).toHaveLength(121);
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
	expect(said).toEqual(
		new Set(["イブン・ナフィース", "ガレノス", "ハーヴィー", "マルピーギ"]),
	);
});

test("一つの時計で十場を送る。場の間は1秒以上、最後の声のあとは10秒以上", () => {
	expect(film.fps).toBe(fps);
	expect(film.duration).toBe(duration);
	expect(chapters).toHaveLength(10);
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

test("くぼみは壁を通りぬけず、見えた線はくぼみの底で終わる", () => {
	for (const { y, deep } of PITS) {
		expect(deep).toBeGreaterThan(0);
		expect(deep).toBeLessThan(wallAt(y) - tunnel.guessed.at(-1)![0]);
	}
	const { y, deep } = PITS[1];
	expect(tunnel.seen.at(-1)![0]).toBeCloseTo(wallAt(y) - deep, 6);
	expect(tunnel.guessed[0]![0]).toBeCloseTo(wallAt(y) - deep, 6);
});

test("問いの答えは、考える間をおいてから見せる", () => {
	expect(GO - off("5-5")).toBeGreaterThanOrEqual(5);
	expect(LAND).toBeLessThan(on("5-6"));
	expect(PUSH - off("7-8")).toBeGreaterThanOrEqual(3.5);
	expect(PUSH2 - off("7-16")).toBeGreaterThanOrEqual(2.5);
	expect(BURST).toBeLessThan(on("7-17"));
	expect(SHARP).toBeLessThan(on("8-12"));
	expect(FALLS).toBeGreaterThan(on("10-3"));
});

test("ペンの落ちる所、考える間、実験の結果、網が見える所は、曲を止める", () => {
	let last = 0;
	for (const [name, , from, to] of score) {
		expect(`${name} ${from >= last && to > from}`).toBe(`${name} true`);
		last = to;
	}
	expect(last).toBeLessThanOrEqual(duration);
	const quiet = (from: number, to: number) =>
		score.every(([, , a, b]) => b <= from || a >= to);
	for (const at of DROPS) expect(quiet(at - 1, at + 1)).toBe(true);
	expect(quiet(off("5-5"), GO - 0.5)).toBe(true);
	expect(quiet(on("7-8"), DRY + 3)).toBe(true);
	expect(quiet(off("7-16"), BURST + 3)).toBe(true);
	expect(quiet(SHARP, on("8-13"))).toBe(true);
	expect(quiet(off("9-6"), PEN + 1)).toBe(true);
	expect(quiet(on("10-3"), FALLS + 1.5)).toBe(true);
	expect(quiet(on("10-10"), off("10-12"))).toBe(true);
});
