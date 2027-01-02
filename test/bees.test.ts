/** The evidence the viewer can actually use in The Bees' Map. */
import { expect, test } from "bun:test";
import { join } from "node:path";
import { registered } from "../scripts/play/registered";
import tale from "../scripts/play/tales/bee-map.json" with { type: "json" };
import { scores } from "../scripts/sound/scores";
import { check, timetables } from "../src/play";
import { cuesOf, timingOf, trackOf } from "../src/player";
import { bees } from "../src/props/modelled/bees";
import { playedAt } from "../src/props/modelled/playing";
import { body } from "./play.fixture";

test.each(Object.keys(bees))("%s fits in 20 kB", (file) => {
	const { size } = Bun.file(
		join(import.meta.dir, "../src/props/modelled/assets", file + ".glb"),
	);
	expect(size).toBeGreaterThan(0);
	expect(size).toBeLessThanOrEqual(20_000);
});

test("beedish goes quiet between the scout leaving and the foragers returning", () => {
	const guests = Object.values(bees.beedish.plays[""]);
	const count = (at: number) =>
		guests.filter((guest) => playedAt(guest, at).seen).length;
	expect(count(0)).toBe(1);
	expect(count(3)).toBe(0);
	expect(count(6.5)).toBe(1);
	expect(count(10)).toBe(4);
	expect(count(0)).toBe(1);
});

test("scentfield keeps the feeder direction when the comb is stood back up", () => {
	const field = bees.scentfield.plays;
	const scattered = field["all-ways"];
	const together = field["one-way"];
	for (const part of ["other", "towards"] as const) {
		expect(playedAt(scattered[part], 0).seen).toBe(false);
		expect(playedAt(scattered[part], 2).seen).toBe(true);
		expect(playedAt(together[part], 0).seen).toBe(true);
	}
	expect(playedAt(together.other, 2).seen).toBe(false);
	expect(playedAt(together.towards, 2).seen).toBe(true);
});

test("only a straight waggle run counts towards the announced time", () => {
	const hive = bees.glasshive.plays;
	for (const [name, seconds] of [
		["short-run", 0.5],
		["long-run", 4],
		["left-run", 4],
	] as const) {
		const { dancer, abdomen } = hive[name];
		expect(abdomen.with).toBe("dancer");
		expect(playedAt(abdomen, 0.0625).turn).toBeGreaterThan(0);
		expect(playedAt(abdomen, seconds - 0.0625).turn).toBeLessThan(0);
		for (const t of [seconds, seconds + 0.4, seconds + 2])
			expect(playedAt(abdomen, t).turn).toBe(0);
		const start = playedAt(dancer, 0);
		const end = playedAt(dancer, seconds);
		expect(end.turn).toBe(start.turn);
		expect(end.to[0]).toBeCloseTo(-start.to[0]);
		expect(end.to[1]).toBeCloseTo(-start.to[1]);
		expect(playedAt(dancer, seconds + 0.1).turn).toBeGreaterThan(end.turn);
	}
	const round = hive["round-dance"];
	expect(playedAt(round.abdomen, 0.0625).turn).toBe(0);
	expect(playedAt(round.dancer, 1.2).to[0]).toBeGreaterThan(0);
	expect(playedAt(round.dancer, 3.6).to[0]).toBeLessThan(0);
});

test("bee-map marks just the straight run with two taps and no musical beat", () => {
	const { scenes, deeds } = scores["bee-map"]!.heard;
	expect(Object.keys(scenes).sort()).toEqual(
		tale.scenes.map((s) => s.id).sort(),
	);
	for (const [id, duration] of [
		["half", 0.5],
		["four", 4],
		["riddle", 4],
	] as const) {
		expect(scenes[id]!.music).toEqual([]);
		const taps = deeds.filter((cue) => cue.event === id + " comeOpen");
		expect(taps.map(({ clip, after }) => [clip, after])).toEqual([
			["tap-1", 0],
			["tap-2", duration],
		]);
	}
});

test("bee-map leaves a second between voices across every scene change", () => {
	const judged = check(tale, registered);
	if (!judged.work) throw new Error("no work");
	// Use the playback clock. A subtitle includes the rest at the end of a recording.
	const track = trackOf(
		judged.work,
		registered,
		{ clips: {}, steps: {}, wet: [] },
		() => ({ name: "line", clip: { data: "", seconds: 6 } }),
	)!;
	const tables = timetables(judged, registered, {
		bodies: { haru: body, nagi: body },
		...timingOf(track),
	});
	expect(tables).toHaveLength(tale.scenes.length);
	const voices = cuesOf(tables, track, () => []).filter(
		(cue) => cue.kind === "voice",
	);
	// (Nobody speaks in the title.)
	expect(tables[0]!.title).toBe(true);
	for (let i = 2; i < tables.length; i++) {
		const { scene, from } = tables[i]!;
		const last = voices.findLast((cue) => cue.from < from)!;
		const first = voices.find((cue) => cue.from >= from)!;
		expect(first.from - last.to, scene).toBeGreaterThanOrEqual(1);
	}
});

test("bee-map leaves time to measure, choose and see the landing before the answer", () => {
	const judged = check(tale, registered);
	expect(judged.faults).toEqual([]);
	if (!judged.work) throw new Error("no work");
	const tables = timetables(judged, registered, {
		bodies: { haru: body, nagi: body },
	});
	const scene = (id: string) => tables.find((table) => table.scene === id)!;
	for (const [id, hive] of [
		["four", "longer"],
		["riddle", "slant"],
	] as const) {
		const { opens, words } = scene(id);
		const start = opens.get(hive)!.from;
		expect(words.some(({ from, to }) => to > start && from < start + 4)).toBe(
			false,
		);
	}
	const choice = scene("choice");
	const firstGuess = choice.words.findIndex(({ who }) => who === "haru");
	expect(
		choice.words[firstGuess]!.from - choice.words[firstGuess - 1]!.to,
	).toBeGreaterThanOrEqual(3.5);
	expect(choice.to - choice.words.at(-1)!.to).toBeGreaterThanOrEqual(3.5);
	const { opens, words } = scene("arrival");
	const takeoff = opens.get("landing")!.from;
	const replies = words.filter(({ from }) => from >= takeoff);
	// Haru notices the search, then names the flower.
	expect(replies[0]!.from - takeoff).toBeGreaterThanOrEqual(4);
	expect(replies[1]!.from - takeoff).toBeGreaterThanOrEqual(7.6);
});

test("the hive and map agree, and the flight passes the near flower before searching", () => {
	const map = bees.flowermap.plays;
	const bearing = playedAt(bees.glasshive.plays["left-run"].dancer, 2).turn;
	expect(bearing).toBe(-40);
	const answer = map["match-sun"];
	expect(playedAt(answer.course, -Infinity).seen).toBe(false);
	for (const t of [1, 7.5, 9])
		expect(
			playedAt(answer.course, t).turn - playedAt(answer.guide, t).turn,
		).toBeCloseTo(bearing);
	const sun = playedAt(answer.sun, 9).turn;
	expect(playedAt(answer.guide, 9).turn).toBe(sun);
	const flier = map["find-flower"].flier;
	const start = playedAt(flier, 0);
	const end = playedAt(flier, 7.6);
	expect(start.seen).toBe(false);
	const near = playedAt(flier, 2.18);
	expect(Math.hypot(...near.to)).toBeCloseTo(0.32);
	expect(near.turn).toBe(sun + bearing);
	expect(Math.hypot(...playedAt(flier, 3.8).to)).toBeGreaterThan(0.32);
	expect(playedAt(flier, 3.8).turn).toBe(sun + bearing);
	expect(playedAt(flier, 4.6).turn).not.toBe(sun + bearing);
	expect(Math.hypot(...end.to)).toBeCloseTo(0.68);
	expect((Math.atan2(end.to[0], end.to[1]) * 180) / Math.PI).toBeCloseTo(25);
	expect(playedAt(flier, 0)).toEqual(start);
});
