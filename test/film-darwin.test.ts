import { expect, test } from "bun:test";
import { lines } from "../scripts/film/darwin/voices";
import { darwin } from "../src/props/modelled/darwin";
import { darwinSeeds } from "../src/props/modelled/darwin-seeds";
import type { Model } from "../src/props/modelled/plans";
import { playedAt } from "../src/props/modelled/playing";
import cast from "../works/darwin/cast.json";
import { readPart } from "../scripts/film/json/source";
import type {
	Cards,
	EpisodePart,
	Letters,
	Main,
	Put,
	Script,
	Shots,
	Timing,
	Track,
} from "../scripts/film/darwin/parts";

const { credit } = await readPart<Script>("works/darwin/script.json");
const { cardsOf } = await readPart<Cards>("works/darwin/cards.json");
const { subtitles } = await readPart<Letters>("works/darwin/letters.json");
const { episode } = await readPart<EpisodePart>("works/darwin/episode.json");
const { default: film, clock } = await readPart<Main>("works/darwin/main.json");
const { shotsOf } = await readPart<Shots>("works/darwin/shots.json");
const { fps, REST } = await readPart<Timing>("works/darwin/timing.json");
const { soundtrack } = await readPart<Track>("works/darwin/track.json");

const { beats, chapters, duration, ending, voice: v, stop } = clock;
const shots = shotsOf(clock);
const said = subtitles(clock);
const shotAt = (time: number) => shots.findLast(({ at }) => at <= time + 1e-6)!;
const thingsAt = (time: number): readonly Put[] => {
	const { things = [] } = shotAt(time);
	return typeof things === "function" ? things(time) : things;
};
const models: Record<string, Model> = { ...darwin, ...darwinSeeds };
/** What moves in a modelled thing, as it is at a second of the film. */
function partsAt(what: string, time: number) {
	const put = thingsAt(time).find((it) => it.what === what);
	if (!put) throw new Error(`${what} が ${time} 秒の絵にありません`);
	const plays = models[what]!.plays![put.does ?? ""]!;
	const seconds =
		put.stays ?? (put.since === undefined ? 0 : Math.max(0, time - put.since));
	return (part: string) => playedAt(plays[part]!, seconds);
}

test("五秒の題で始まり、最後の絵が十秒止まって二秒で暗くなる", () => {
	expect(chapters).toHaveLength(17);
	expect(shotAt(0).name).toBe("題");
	expect(shotAt(5 - 1 / fps).name).toBe("題");
	expect(shotAt(5).name).not.toBe("題");
	expect(film.duration).toBe(duration);
	expect(duration - ending).toBe(REST);
	expect(Number.isInteger(duration)).toBe(true);
	expect(credit).toBe(
		"ダーウィンの自伝や研究の記録をもとに、当時の様子を想像して描きました。",
	);
	expect(beats.at(-2)!.text).toBe("そのときこそ。にげる前に、つかまえろ。");
	expect(said(ending + 0.5)).toBeUndefined();
	expect(shotAt(ending)).toBe(shotAt(duration));
});

test("一一三行が台本の順に録音とそろい、場面の替わり目は一秒以上空く", async () => {
	const spoken = beats.filter(({ speech }) => speech);
	expect(spoken).toHaveLength(113);
	const { voices, bed } = soundtrack(clock);
	expect(voices).toHaveLength(113);
	for (const [i, { speech, scene, text }] of spoken.entries()) {
		const { start, take } = speech!;
		expect(take.url.pathname).toBe(lines[i]!.file);
		const before = spoken[i - 1];
		if (before) {
			const gap = start - before.speech!.start - before.speech!.take.seconds;
			expect(gap).toBeGreaterThanOrEqual(
				(before.scene === scene ? 0 : 1) - 1e-6,
			);
			expect(gap).toBeLessThanOrEqual(5);
		}
		let words = "";
		for (let t = start; t < start + take.seconds; t += 1 / fps) {
			const now = said(t)!.words;
			expect(now.length).toBeLessThanOrEqual(26);
			if (!words.endsWith(now)) words += now;
		}
		expect(words.replaceAll("　", "")).toBe(text.replaceAll("　", ""));
	}
	for (const { href } of new Set([...voices, ...bed].map(({ url }) => url)))
		expect(await Bun.file(new URL(href)).exists()).toBe(true);
});

test("カットは順に並んで名前が一つずつ違い、作った小道具が出る", () => {
	expect(new Set(shots.map(({ name }) => name)).size).toBe(shots.length);
	const seen = new Set<string>();
	for (const [i, { at }] of shots.entries()) {
		const until = shots[i + 1]?.at ?? duration;
		expect(until - at).toBeGreaterThan(0.5);
		for (const { what } of thingsAt((at + until) / 2)) seen.add(what);
	}
	const unused = Object.keys(models).filter((name) => !seen.has(name));
	// (Kept for later works: the script no longer has them, and the ship is made from the shared one.)
	expect(unused.sort()).toEqual([
		"eyesteps",
		"mudglass",
		"mudleg",
		"rollingship",
	]);
	// The page that stands alone holds the files of these, and of no others.
	expect([...episode.props!].sort()).toEqual(
		Object.keys(models)
			.filter((name) => seen.has(name))
			.sort(),
	);
});

test("どのコマでも、同じ物は一つだけで、人が手に取る物と見る所がそこにある", () => {
	const wrong = new Set<string>();
	for (let frame = 0; frame / fps <= ending; frame++) {
		const time = frame / fps;
		const { name, set, people = () => [] } = shotAt(time);
		const things = [...thingsAt(time), ...set];
		const named = things.map(({ what, does, n, values }) =>
			JSON.stringify([what, does, n, values]),
		);
		if (new Set(named).size < named.length) wrong.add(`${name}: 同じ物`);
		const called = new Set(things.map((it) => it.called));
		const there = people(time);
		for (const { who, now, sees = {} } of there) {
			if (!(who in cast)) wrong.add(`${name}: ${who}`);
			for (const id of [now.holds, now.lift?.what, now.use?.what, now.use?.on])
				if (id && !called.has(id)) wrong.add(`${name}: ${id}`);
			const to = now.gesture?.to;
			if (to && !sees[to]) wrong.add(`${name}: ${to}`);
		}
		for (const { what, in: hand } of things)
			if (hand && !there.some(({ who }) => who === hand[0]))
				wrong.add(`${name}: ${what} を持つ人`);
	}
	expect([...wrong]).toEqual([]);
});

test("なぞの鳥は、足に土を付けて、名前より先に最初の林を歩いている", () => {
	const walks = shots.filter(({ at }) =>
		thingsAt(at + 0.1).some(({ what }) => what === "mudbird"),
	);
	expect(walks[0]!.at).toBeGreaterThanOrEqual(5);
	expect(walks[0]!.at).toBeLessThan(v("1-1") + 3);
	const again = walks.filter(({ at }) => at > v("15-6"));
	expect(again.length).toBeGreaterThan(0);
	expect(again.every(({ at }) => at >= stop("15-6") + 1.5)).toBe(true);
});

test("合わない事実は「にげた」でにげ、二度めと最後は、ペンが止める", () => {
	const run = (time: number, part: string) => partsAt("factpage", time)(part);
	expect(run(v("6-3") - 0.8, "runs-0").seen).toBe(true);
	expect(run(v("6-3") + 1.5, "runs-0").seen).toBe(false);
	for (const [id, part] of [
		["9-2", "runs-2"],
		["16-6", "runs-3"],
	] as const) {
		const [caught, later] = [run(v(id) + 1, part), run(v(id) + 1.5, part)];
		expect(caught.seen).toBe(true);
		expect(caught.to[0]).toBeCloseTo(0.2, 1);
		expect(later.to[0]).toBeCloseTo(caught.to[0], 5);
	}
});

test("存命の学者は札だけで、姿を出さない", () => {
	const named = cardsOf(clock).filter(({ rows }) =>
		rows.join("").includes("グラント"),
	);
	expect(named).toHaveLength(1);
	for (let t = named[0]!.from; t < named[0]!.till; t += 0.25)
		expect(shotAt(t).people?.(t) ?? []).toHaveLength(0);
});
