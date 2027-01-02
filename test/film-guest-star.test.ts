import { expect, test } from "bun:test";
import { score } from "../scripts/film/guest-star/music";
import { lines } from "../scripts/film/guest-star/voices";
import { secondsOfMp3 } from "../scripts/sound/mp3";
import lengths from "../works/guest-star/lengths.json" with { type: "json" };
import { readPart } from "../scripts/film/json/source";
import type {
	Cuts,
	CutsE,
	CutsF,
	Main,
	Moves,
	Script,
	Timing,
	Tries,
} from "../scripts/film/guest-star/parts";

const { cuts, rehearsed } = await readPart<Cuts>("works/guest-star/cuts.json");
const {
	FORWARD,
	FORWARDED,
	HALT,
	REACHED,
	STEADY_IN,
	TOGETHER,
	tried,
	TRIED,
	TRY_BIG,
	yearBack,
	yearOn,
} = await readPart<CutsE>("works/guest-star/cuts-e.json");
const { COUNTED, FULL, RATE, turns } = await readPart<CutsF>(
	"works/guest-star/cuts-f.json",
);
const { default: film } = await readPart<Main>("works/guest-star/main.json");
const { DROP } = await readPart<Moves>("works/guest-star/moves.json");
const { credit } = await readPart<Script>("works/guest-star/script.json");
const { beats, duration, off, on } = await readPart<Timing>(
	"works/guest-star/timing.json",
);
const { EARLY_STEPS, NOW, paced, POINT, RECORD, stepsTo, STRIDE } =
	await readPart<Tries>("works/guest-star/tries.json");

test("台本の全行が、画面と収録の行に一致し、出典は読まない", async () => {
	const script = await Bun.file(
		new URL("../works/guest-star/screenplay.md", import.meta.url),
	).text();
	const words = [...script.matchAll(/^(?:[^\s「（#]+)?「(.+)」$/gm)]
		.map((it) => it[1])
		.join("")
		.replaceAll("　", "");
	expect(words).toBe(lines.map((it) => it.text.replaceAll("　", "")).join(""));
	expect(beats.map((it) => it.text)).toEqual(lines.map((it) => it.text));
	expect(lines).toHaveLength(75);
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

test("年の目盛りは、1138年と1054年でちょうど止まり、道の順に今へもどる", () => {
	const all = (of: (t: number) => number, from: number, to: number) =>
		Array.from({ length: 200 }, (_, i) => of(from + ((to - from) * i) / 199));
	const back = all(yearBack, TOGETHER, REACHED);
	const forth = all(yearOn, FORWARD, FORWARDED);
	for (let i = 1; i < 200; i++) {
		expect(back[i]!).toBeLessThanOrEqual(back[i - 1]!);
		expect(forth[i]!).toBeGreaterThanOrEqual(forth[i - 1]!);
	}
	expect(Math.round(back.at(-1)!)).toBe(1054);
	expect(Math.round(forth[0]!)).toBe(1054);
});

test("昔の一歩を大きくすると歩数がへり、小さくすると、1054年まで歩数がふえる", () => {
	expect([EARLY_STEPS, stepsTo(POINT), stepsTo(RECORD)]).toEqual([14, 20, 22]);
	// 今の一歩は、写真で測った大きさ。どの道でも、ほとんど変わらない。
	const now = (born: number) => paced(born)(NOW) - paced(born)(NOW - STRIDE);
	const old = (born: number) => paced(born)(born + STRIDE);
	const early = NOW - STRIDE * EARLY_STEPS;
	for (const born of [early, RECORD])
		expect(Math.abs(now(born) / now(POINT) - 1)).toBeLessThan(0.04);
	expect(old(early)).toBeGreaterThan(old(POINT));
	expect(old(RECORD)).toBeLessThan(old(POINT));
	expect([tried(TRY_BIG), tried(TRIED)]).toEqual([0, EARLY_STEPS]);
	expect(TRIED).toBeLessThan(TOGETHER);
});

test("電波は、だんだん速くなって、一秒に三十回になる", () => {
	expect(RATE).toBe(30);
	expect(turns(FULL + 1) - turns(FULL)).toBeCloseTo(RATE, 3);
	expect(COUNTED).toBeGreaterThan(FULL);
});

test("止まった所、いちばん大きなコトン、二度の「いますね」では、曲が鳴らない", () => {
	for (const [i, [name, , from, to]] of score.entries()) {
		expect(`${name} ${to > from}`).toBe(`${name} true`);
		if (i) expect(from).toBeGreaterThanOrEqual(score[i - 1]![3]);
	}
	expect(score.at(-1)![3]).toBeLessThanOrEqual(duration);
	const quiet = (from: number, to: number) =>
		score.every(([, , a, b]) => b <= from || a >= to);
	const land = STEADY_IN + DROP;
	expect(quiet(HALT, HALT + 3)).toBe(true);
	expect(quiet(land - 1, land + 1.5)).toBe(true);
	for (const id of ["1-3", "5-11", "6-4", "6-6", "6-7", "7-4", "7-9"])
		expect(`${id} ${quiet(on(id), off(id))}`).toBe(`${id} true`);
});
