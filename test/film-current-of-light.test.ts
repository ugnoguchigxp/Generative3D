import { expect, test } from "bun:test";
import { lines } from "../scripts/film/current-of-light/voices";
import { trainKinds } from "../src/algorithms/train";
import cast from "../works/current-of-light/cast.json";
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
} from "../scripts/film/current-of-light/parts";

const { cardsOf } = await readPart<Cards>("works/current-of-light/cards.json");
const { episode } = await readPart<EpisodePart>(
	"works/current-of-light/episode.json",
);
const { subtitles } = await readPart<Letters>(
	"works/current-of-light/letters.json",
);
const { default: film, clock } = await readPart<Main>(
	"works/current-of-light/main.json",
);
const { credit, scenes } = await readPart<Script>(
	"works/current-of-light/script.json",
);
const { shotsOf } = await readPart<Shots>("works/current-of-light/shots.json");
const { fps, REST } = await readPart<Timing>(
	"works/current-of-light/timing.json",
);
const { soundtrack } = await readPart<Track>(
	"works/current-of-light/track.json",
);

const { beats, chapters, duration, ending, voice: v, stop, cue } = clock;
const shots = shotsOf(clock);
const said = subtitles(clock);
const shotAt = (time: number) => shots.findLast(({ at }) => at <= time + 1e-6)!;
const thingsAt = (time: number): readonly Put[] => {
	const { things = [], set } = shotAt(time);
	return [...(typeof things === "function" ? things(time) : things), ...set];
};
const litAt = (time: number) => shotAt(time).lamps!(time);

test("五秒の題で始まり、最後の絵が十秒止まって二秒で暗くなる", () => {
	expect(chapters).toHaveLength(scenes.length + 1);
	expect(shotAt(5 - 1 / fps).name).toBe("題");
	expect(shotAt(5).name).not.toBe("題");
	expect(film.duration).toBe(duration);
	expect(duration - ending).toBe(REST);
	expect(Number.isInteger(duration)).toBe(true);
	expect(said(ending + 0.5)).toBeUndefined();
	expect(shotAt(ending)).toBe(shotAt(duration));
	expect(credit).not.toMatch(/第.+[話回]|最終/);
});

test("全行が台本の順に録音とそろい、字幕に台詞が残らず出る", async () => {
	const spoken = beats.filter(({ speech }) => speech);
	const { voices, bed } = soundtrack(clock);
	expect(spoken).toHaveLength(lines.length);
	expect(voices).toHaveLength(lines.length);
	for (const [i, { speech, scene, text }] of spoken.entries()) {
		const { start, take } = speech!;
		expect(take.url.pathname).toBe(lines[i]!.file);
		const before = spoken[i - 1];
		if (before)
			expect(
				start - before.speech!.start - before.speech!.take.seconds,
			).toBeGreaterThanOrEqual((before.scene === scene ? 0 : 1) - 1e-6);
		let words = "";
		for (let t = start; t < start + take.seconds; t += 1 / fps) {
			const now = said(t)!.words;
			expect(now.length).toBeLessThanOrEqual(26);
			if (!words.endsWith(now)) words += now;
		}
		expect(words).toBe(text);
	}
	for (const { href } of new Set([...voices, ...bed].map(({ url }) => url)))
		expect(await Bun.file(new URL(href)).exists()).toBe(true);
});

test("どのコマでも、同じ物は一つだけで、人が手に取る物と見る所がそこにある", () => {
	const wrong = new Set<string>();
	const seen = new Set<string>();
	for (let frame = 0; frame / fps <= ending; frame++) {
		const time = frame / fps;
		const { name, people = () => [] } = shotAt(time);
		const things = thingsAt(time);
		const named = things.map(({ what, does, n, values }) =>
			JSON.stringify([what, does, n, values]),
		);
		if (new Set(named).size < named.length) wrong.add(`${name}: 同じ物`);
		const called = new Set(things.map((it) => it.called));
		const there = people(time);
		for (const { what } of things) seen.add(what);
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
	// The page that stands alone holds the files of these models.
	expect(episode.props!.filter((name) => !seen.has(name))).toEqual([]);
});

test("万博は、暗いまま待たせてから、声に合わせてともる", () => {
	expect(litAt(v("blaze") - 1.2)).toBe(0);
	expect(litAt(stop("blaze") + 2)).toBe(1);
	// Nobody speaks while it is looked at.
	expect(cue("blaze").end - stop("blaze")).toBeGreaterThan(6);
});

test("真夜中のスイッチは、「入ります」と言い終わる時に入る", () => {
	const at = (time: number) =>
		thingsAt(time).find(({ what }) => what === "knifeswitch")!.much!;
	expect(at(stop("switch") - 0.4)).toBe(0);
	expect(at(stop("switch") + 0.1)).toBe(1);
});

test("街の路面電車は固定した線路を進み、運転士は前の運転台に立ち続ける", () => {
	const shot = shotAt(v("buffalo"));
	const way = thingsAt(shot.at).find(({ what }) => what === "tramway")!;
	expect(way).toBeDefined();
	const { floor, long, wide } = trainKinds.tram;
	let previous: number | undefined;
	let speed: number | undefined;
	for (
		let frame = Math.ceil(shot.at * fps);
		frame / fps < duration && shotAt(frame / fps) === shot;
		frame++
	) {
		const t = frame / fps;
		const things = thingsAt(t);
		expect(things.find(({ what }) => what === "tramway")).toEqual(way);
		const car = things.find(({ what }) => what === "tram")!;
		const [x, y, z] = car.at;
		expect([x, y]).toEqual(way.at.slice(0, 2));
		expect(car.yaw ?? 0).toBe(0);
		if (previous !== undefined) {
			const next = (z - previous) * fps;
			expect(next).toBeGreaterThan(1.8);
			expect(next).toBeLessThan(3.2);
			if (speed !== undefined)
				expect(Math.abs(next - speed) * fps).toBeLessThan(1.01);
			speed = next;
		}
		previous = z;
		const driver = shot.people!(t).find(({ who }) => who === "motorman")!;
		expect(driver.up).toBeCloseTo(y + floor);
		expect(driver.now.at[1]).toBeCloseTo(z + long / 2 - 0.88);
		expect(Math.abs(driver.now.at[0] - x)).toBeLessThan(wide / 2);
		for (const crowd of shot.crowds!)
			for (const i of crowd.extras.keys())
				expect(Math.abs(crowd.stand(i, t)!.now.at[0] - x)).toBeGreaterThan(
					wide / 2 + 0.5,
				);
	}
});

test("たとえや見立ての絵には、その場で断りの札が出る", () => {
	const plain = cardsOf(clock).filter((it) => it.plain);
	const told = (time: number) =>
		plain
			.filter(({ from, till }) => time >= from && time < till)
			.flatMap(({ rows }) => rows)
			.join("");
	expect(told(v("haystack") + 1)).toContain("たとえ話");
	expect(told(v("weak") + 1)).toContain("見立て");
	expect(told(shotAt(ending).at + 1)).toContain("たとえ");
});
