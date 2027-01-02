import { expect, test } from "bun:test";
import { wheelNames } from "../film/rover";
import { score } from "../scripts/film/six-wheels/music";
import { lines } from "../scripts/film/six-wheels/voices";
import { secondsOfMp3 } from "../scripts/sound/mp3";
import flight from "../works/six-wheels/flight.json" with { type: "json" };
import lengths from "../works/six-wheels/lengths.json" with { type: "json" };
import { readPart } from "../scripts/film/json/source";
import type {
	Cuts,
	CutsA,
	CutsB,
	CutsC,
	CutsD,
	Drive,
	Main,
	Places,
	Script,
	Timing,
} from "../scripts/film/six-wheels/parts";

const { cuts } = await readPart<Cuts>("works/six-wheels/cuts.json");
const { LAUNCH, START, landingAt } = await readPart<CutsA>(
	"works/six-wheels/cuts-a.json",
);
const { TEAR } = await readPart<CutsB>("works/six-wheels/cuts-b.json");
const { waited } = await readPart<CutsC>("works/six-wheels/cuts-c.json");
const { FIELD, HIT, LANDS, LANDS2, WAITS, WAITS2 } = await readPart<CutsD>(
	"works/six-wheels/cuts-d.json",
);
const { meets } = await readPart<Drive>("works/six-wheels/drive.json");
const { hubs } = await readPart<Places>("works/six-wheels/places.json");
const { default: film } = await readPart<Main>("works/six-wheels/main.json");
const { credit } = await readPart<Script>("works/six-wheels/script.json");
const { beats, duration, off, on, spoken } = await readPart<Timing>(
	"works/six-wheels/timing.json",
);

test("台本の全行が、画面と収録の行に一致し、出典は読まない", async () => {
	const script = await Bun.file(
		new URL("../works/six-wheels/screenplay.md", import.meta.url),
	).text();
	for (const { text } of lines)
		expect(script.replaceAll("　", "")).toContain(text.replaceAll("　", ""));
	expect(beats.map((it) => it.text)).toEqual(lines.map((it) => it.text));
	expect(lines).toHaveLength(98);
	expect(lines.map((it) => it.text).join("")).not.toContain(credit);
});

test("全行の声があり、測った秒は録音の中に収まる", async () => {
	const measured: Record<string, { seconds: number }> = lengths;
	expect(Object.keys(measured)).toEqual(beats.map((it) => it.id));
	for (const { id, file } of lines)
		expect(secondsOfMp3(await Bun.file(file).bytes()) ?? 0).toBeGreaterThan(
			measured[id]!.seconds - 0.03,
		);
});

test("カットは時刻の順に並び、場の間は1秒以上、最後の声のあとは10秒以上", () => {
	expect(film.duration).toBe(duration);
	for (const [i, cut] of cuts.entries())
		if (i) expect(cut.at).toBeGreaterThan(cuts[i - 1]!.at);
	expect(cuts.at(-1)!.at).toBeLessThan(duration);
	for (const [i, it] of beats.entries()) {
		const next = beats[i + 1];
		if (next && next.scene !== it.scene)
			expect(next.from - it.to).toBeGreaterThanOrEqual(1);
	}
	expect(duration - spoken).toBeGreaterThanOrEqual(10);
});

test("冒頭の問いと車体紹介の間に打ち上げから着地までが収まり、接地後に機体が離れる", () => {
	expect(off("1-8")).toBeLessThan(LAUNCH);
	expect(START).toBeLessThan(on("2-1"));
	const starts = cuts.filter((cut) => cut.at >= LAUNCH && cut.at < START);
	expect(starts.map((cut) => cut.at)).toEqual(
		[
			0,
			flight.approach,
			flight.entry,
			flight.chute,
			flight.split,
			flight.lower,
			flight.close,
			flight.away,
		].map((t) => LAUNCH + t),
	);
	expect(flight.lines).toHaveLength(3);
	expect(landingAt(flight.lower).gap).toBeLessThan(landingAt(flight.close).gap);
	expect(landingAt(flight.touch - 1).height).toBeCloseTo(0.75);
	expect(landingAt(flight.touch)).toEqual({ height: 0, gap: 7.5, fly: 0 });
	expect(flight.release).toBeGreaterThan(flight.touch);
	const end = landingAt(flight.seconds);
	expect(end.fly).toBeGreaterThan(0);
	expect(end.height).toBe(0);
});

test("曲は重ならず、録音の中に収まり、考える間と、石をこえる間は鳴らない", async () => {
	let before = 0;
	for (const [name, , from, to] of score) {
		expect(from).toBeGreaterThanOrEqual(before - 1e-6);
		expect(to).toBeGreaterThan(from);
		before = to;
		const file = Bun.file(
			new URL(`../works/six-wheels/music/${name}.mp3`, import.meta.url),
		);
		expect(secondsOfMp3(await file.bytes()) ?? 0).toBeGreaterThanOrEqual(
			to - from,
		);
	}
	const quiet = (from: number, to: number) =>
		score.every(([, , a, b]) => b <= from || a >= to);
	// 仲間の五つが光って裂けるまで、答えを待つ間、三つの石をこえる間。
	expect(quiet(off("5-8"), TEAR + 1)).toBe(true);
	expect(quiet(waited.slow - 0.5, waited.back)).toBe(true);
	expect(quiet(FIELD, LANDS2)).toBe(true);
	expect(quiet(on("4-5"), off("4-5"))).toBe(true);
});

test("五つが待つのは車輪が石に当たってからで、こえてから速さをもどす", () => {
	expect(wheelNames).toHaveLength(6);
	expect(HIT).toBeLessThan(WAITS);
	expect(WAITS).toBeLessThan(LANDS);
	expect(LANDS).toBeLessThan(WAITS2);
	expect(WAITS2).toBeLessThan(LANDS2);
	// 石は z = 0。車体の位置に軸の位置を足すと、車輪が石の上にいる。
	for (const place of ["front", "middle", "rear"] as const)
		expect(meets[place].top + hubs[place][0]).toBeCloseTo(0, 9);
});
