import { expect, test } from "bun:test";
import { score } from "../scripts/film/divide-by-zero/music";
import { silent, sounds } from "../scripts/film/divide-by-zero/sounds";
import { lines } from "../scripts/film/divide-by-zero/voices";
import { secondsOfMp3 } from "../scripts/sound/mp3";
import lengths from "../works/divide-by-zero/lengths.json" with { type: "json" };
import { readPart } from "../scripts/film/json/source";
import type {
	Clank,
	Cuts,
	Cuts1,
	Cuts3,
	Cuts5,
	Cuts6,
	Cuts7,
	Cuts8,
	Cuts9,
	EpisodePart,
	Main,
	Script,
	Timing,
} from "../scripts/film/divide-by-zero/parts";

const { clanks, EVERY, morning } = await readPart<Clank>(
	"works/divide-by-zero/clank.json",
);
const { cuts } = await readPart<Cuts>("works/divide-by-zero/cuts.json");
const { FIRST } = await readPart<Cuts1>("works/divide-by-zero/cuts-1.json");
const { TURNS_LAMP } = await readPart<Cuts3>(
	"works/divide-by-zero/cuts-3.json",
);
const { OUT } = await readPart<Cuts5>("works/divide-by-zero/cuts-5.json");
const { CARD, FULL, ONE, SET, SEVEN, sevenAt, SKY1000, SKY7, ZERO } =
	await readPart<Cuts6>("works/divide-by-zero/cuts-6.json");
const { BURSTS, CREAKS, ODD, SAME, THREE, TURNED } = await readPart<Cuts7>(
	"works/divide-by-zero/cuts-7.json",
);
const { BIRD, LAST_CLANK, STOP } = await readPart<Cuts8>(
	"works/divide-by-zero/cuts-8.json",
);
const { GIVES, HANDS, PUTS, SHOWS, TILTS } = await readPart<Cuts9>(
	"works/divide-by-zero/cuts-9.json",
);
const { episode } = await readPart<EpisodePart>(
	"works/divide-by-zero/episode.json",
);
const { default: film } = await readPart<Main>(
	"works/divide-by-zero/main.json",
);
const { credit, scenes } = await readPart<Script>(
	"works/divide-by-zero/script.json",
);
const { beats, captionAt, chapters, duration, fps, off, on, opens, word } =
	await readPart<Timing>("works/divide-by-zero/timing.json");

test("台本の全行が、画面と収録の行に一致し、出典は読まない", async () => {
	const script = await Bun.file(
		new URL("../works/divide-by-zero/screenplay.md", import.meta.url),
	).text();
	const words = [...script.matchAll(/^(?:\*\*[^*]+\*\*)?「(.+)」$/gm)].map(
		(it) => it[1]!,
	);
	expect(words).toEqual(lines.map((it) => it.text));
	expect(beats.map((it) => it.text)).toEqual(words);
	expect(words).toHaveLength(56);
	expect(words.join("")).not.toContain(credit);
});

test("全行の声があり、測った秒は録音の中に収まる", async () => {
	const measured: Record<string, { seconds: number; levels?: string }> =
		lengths;
	expect(Object.keys(measured)).toEqual(beats.map((it) => it.id));
	for (const { id, file, who } of lines) {
		const long = secondsOfMp3(await Bun.file(file).bytes()) ?? 0;
		expect(long).toBeGreaterThanOrEqual(measured[id]!.seconds - 0.03);
		// 口を映すのは、ブラーマグプタだけ。
		expect(measured[id]!.levels !== undefined).toBe(who === "ブラーマグプタ");
	}
	expect(
		new Set(scenes.flatMap((it) => it.lines.map(({ who }) => who))),
	).toEqual(new Set([undefined, "実験室の人", "ブラーマグプタ"]));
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
	expect(cuts[0]!.at).toBeLessThanOrEqual(5);
	for (const [i, it] of cuts.entries())
		if (i)
			// 一瞬だけ映るカットを、作らない。
			expect(`${i} ${it.at - cuts[i - 1]!.at > 1.2}`).toBe(`${i} true`);
	expect(cuts.at(-1)!.at).toBeLessThan(duration - 12);
});

test("長い行の字幕は文で分かれ、つなぐと元の行になる", () => {
	for (const it of beats) {
		const pages: string[] = [];
		for (let t = it.from; t < it.to; t += 0.05) {
			const { text } = captionAt(t)!;
			if (pages.at(-1) !== text) pages.push(text);
		}
		expect(pages.join("")).toBe(it.text);
	}
	// 手品の数も、止める手も、声より先には出さない。
	expect(captionAt(on("8-3") + 0.5)!.text).not.toContain("かわりに");
});

test("「ガシャン」は始めから止めるまで同じ間で、入れた数は0、残りは5のまま", () => {
	const all = clanks(FIRST - 0.01, STOP);
	for (const [i, at] of all.entries())
		if (i) expect(at - all[i - 1]!).toBeCloseTo(EVERY, 6);
	expect(all.at(-1)).toBeCloseTo(LAST_CLANK, 6);
	expect(STOP - LAST_CLANK).toBeWithin(0.2, 0.8);
	for (const t of [FIRST, on("2-1"), on("3-4"), STOP])
		expect(morning(t)).toMatchObject({ entry: 0, main: 5 });
	expect(morning(STOP).count).toBeGreaterThan(morning(on("2-1")).count);
});

test("話の順に、手と星と戸が動く", () => {
	const inOrder = (...times: readonly number[]) =>
		expect(times.toSorted((a, b) => a - b)).toEqual([...times]);
	// 「ゼロです」と言う前に、ランプの手が答えを照らす。
	inOrder(off("3-4"), ...TURNS_LAMP, on("3-5"));
	// 星が消えるのは、考える時間のあと。答えの声は、そのまたあと。
	inOrder(off("5-6") + 3, OUT, on("5-7") - 2);
	inOrder(on("6-4"), ZERO, off("6-5"), SET, on("6-6"), ONE, off("6-7"), SEVEN);
	inOrder(off("6-9"), CARD, SKY7, SKY1000, FULL, on("6-10") - 3);
	expect(new Set([0, 1, 2, 3, 4, 5, 6].map((i) => sevenAt(i)[0])).size).toBe(7);
	inOrder(off("7-3") + 2, ...THREE, ...SAME, on("7-4") + 0.6);
	inOrder(off("7-4"), TURNED, on("7-5"));
	inOrder(off("7-5") + 3, ...ODD, ...CREAKS, off("7-6"), BURSTS, on("7-7") - 6);
	inOrder(off("8-3"), STOP, BIRD, on("8-4"));
	inOrder(
		GIVES,
		word("9-1", "問題は"),
		SHOWS,
		...PUTS,
		TILTS,
		HANDS,
		on("9-2"),
	);
});

test("暗やみと、機械が止まった後と、四つ目の戸では、曲を止める", () => {
	let last = 0;
	for (const [name, , from, to] of score) {
		expect(`${name} ${from >= last && to > from}`).toBe(`${name} true`);
		last = to;
	}
	expect(last).toBeLessThanOrEqual(duration);
	const quiet = (from: number, to: number) =>
		score.every(([, , a, b]) => b <= from || a >= to);
	expect(quiet(FIRST - 0.2, on("2-1"))).toBe(true);
	expect(quiet(OUT, opens(6) - 0.01)).toBe(true);
	expect(quiet(off("6-3") + 1, SEVEN - 0.5)).toBe(true);
	expect(quiet(CREAKS[0], on("7-7") - 0.5)).toBe(true);
	expect(quiet(on("8-3"), off("8-4"))).toBe(true);
	for (const [from, to] of silent) {
		expect(to - from).toBeGreaterThan(2);
		expect(sounds.filter(({ at }) => at > from && at < to)).toEqual([]);
	}
	for (const { at, long = 0 } of sounds)
		expect(at > 5 && at + long < duration).toBe(true);
});
