import { expect, test } from "bun:test";
import { score } from "../scripts/film/not-one-step/music";
import { lines } from "../scripts/film/not-one-step/voices";
import { secondsOfMp3 } from "../scripts/sound/mp3";
import lengths from "../works/not-one-step/lengths.json" with { type: "json" };
import { readPart } from "../scripts/film/json/source";
import type {
	Cuts,
	Cuts6,
	Main,
	Script,
	Times,
	Timing,
} from "../scripts/film/not-one-step/parts";

const { cuts, rehearsed } = await readPart<Cuts>(
	"works/not-one-step/cuts.json",
);
const { rising } = await readPart<Cuts6>("works/not-one-step/cuts-6.json");
const { default: film } = await readPart<Main>("works/not-one-step/main.json");
const { credit } = await readPart<Script>("works/not-one-step/script.json");
const T = await readPart<Times>("works/not-one-step/times.json");
const { beats, duration, off, on } = await readPart<Timing>(
	"works/not-one-step/timing.json",
);

test("台本の全行が、画面と収録の行に一致し、出典は読まない", async () => {
	const script = await Bun.file(
		new URL("../works/not-one-step/screenplay.md", import.meta.url),
	).text();
	const words = [...script.matchAll(/^(?:[^\s「（#]+)?「(.+)」$/gm)]
		.map((it) => it[1])
		.join("")
		.replaceAll("　", "");
	expect(words).toBe(lines.map((it) => it.text.replaceAll("　", "")).join(""));
	expect(beats.map((it) => it.text)).toEqual(lines.map((it) => it.text));
	expect(words).not.toContain(credit);
	// 作り話の断りだけは、声で言う。
	expect(words).toContain("わたしも、この崖も、作り話です。");
});

test("全行の声があり、測った秒は録音の中に収まる", async () => {
	const measured: Record<string, { seconds: number }> = lengths;
	expect(Object.keys(measured)).toEqual(beats.map((it) => it.id));
	for (const { id, file } of lines) {
		const long = secondsOfMp3(await Bun.file(file).bytes()) ?? 0;
		expect(long).toBeGreaterThanOrEqual(measured[id]!.seconds - 0.03);
	}
});

test("カットは時刻の順に並び、場の間は1秒以上、最後の声のあとは10秒以上", () => {
	expect(film.duration).toBe(duration);
	for (const [i, cut] of cuts.entries())
		if (i) expect(cut.at).toBeGreaterThan(cuts[i - 1]!.at);
	expect(cuts.at(-1)!.at).toBeLessThan(duration);
	expect(rehearsed.every(({ cut }) => cut)).toBe(true);
	for (const [i, it] of beats.entries()) {
		const next = beats[i + 1];
		if (next && next.scene !== it.scene)
			expect(next.from - it.to).toBeGreaterThanOrEqual(1);
	}
	expect(duration - beats.at(-1)!.to).toBeGreaterThanOrEqual(10);
});

test("考える間と、気づく所では、曲が鳴らない", () => {
	for (const [from, to] of [
		// 石の中で、音だけを聞く。
		[T.DARK + 1.3, off("2-14")],
		[on("4-4"), off("4-4")],
		// 「この海は、どうなるでしょう」のあと。
		[off("4-13") + 0.2, T.FILL],
		// 「動いたものが、あるんでしょうか」から、みんながこちらを見るまで。
		[on("5-10"), off("5-12")],
		[on("6-1"), off("6-3")],
		// 音のない三秒と、「……わたしだ」。
		[T.HUSH, off("6-8")],
		// くぼみの、ちいさな波。
		[T.LAPS + 0.1, off("8-7")],
	] as const)
		for (const [name, , start, end] of score)
			expect(
				end <= from + 1e-6 || start >= to - 1e-6 ? "" : `${name} ${from}`,
			).toBe("");
	for (const [i, [, , from, to]] of score.entries()) {
		expect(to).toBeGreaterThan(from);
		if (i) expect(from).toBeGreaterThanOrEqual(score[i - 1]![3] - 1);
	}
});

test("上がるのは大地だけで、青い目印は動かない", () => {
	let last = -1;
	for (let t = T.FLASH; t < T.COVERED; t += 0.1) {
		const { up, level } = rising(t);
		expect(up).toBeGreaterThanOrEqual(last);
		expect(level).toBe(0);
		last = up;
	}
	expect(rising(T.FLASH).up).toBe(0);
	expect(last).toBeCloseTo(1, 5);
});

test("まっ暗な石の中でも、同じ画は25秒までにする", () => {
	const dark = cuts.filter(({ at }) => at >= T.DARK - 1e-6 && at < T.OUTSIDE);
	expect(dark.length).toBeGreaterThanOrEqual(4);
	for (const [i, { at }] of dark.entries())
		expect((dark[i + 1]?.at ?? T.OUTSIDE) - at).toBeLessThan(25);
});
