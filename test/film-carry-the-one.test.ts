import { expect, test } from "bun:test";
import { join } from "node:path";
import { lines as recorded } from "../scripts/film/carry-the-one/voices";
import { readPart } from "../scripts/film/json/source";
import type {
	Claw,
	Cues,
	EpisodePart,
	Models,
	Script,
	Sound,
	Timing,
} from "../scripts/film/carry-the-one/parts";

const { train } = await readPart<Claw>("works/carry-the-one/claw.json");
const { imaginedNotes, songAt, songNotes, songTurns } = await readPart<Cues>(
	"works/carry-the-one/cues.json",
);
const { episode } = await readPart<EpisodePart>(
	"works/carry-the-one/episode.json",
);
const { counted } = await readPart<Models>("works/carry-the-one/models.json");
const { credit, scenes } = await readPart<Script>(
	"works/carry-the-one/script.json",
);
const { effects, pieces, urlOf } = await readPart<Sound>(
	"works/carry-the-one/sound.json",
);
const { at, beats, close, cover, duration, finaleAt } = await readPart<Timing>(
	"works/carry-the-one/timing.json",
);

const plus = (starts: readonly number[]) => train(starts, [1], 0.7);

test("爪は、9の歯車が進んだときだけ落ち、となりを一つ送る", () => {
	for (const [starts, answer] of [
		[[9, 9, 9, 0], 1000],
		[[9, 0], 10],
		[[4, 0], 5],
		[[9, 4, 0], 50],
	] as const) {
		const turns = plus(starts);
		const shown = starts.reduce<number>(
			(sum, _, i) => sum + (Math.round(turns.shown(i, 9)) % 10) * 10 ** i,
			0,
		);
		expect(shown).toBe(answer);
		const nines = starts.findIndex((digit) => digit !== 9);
		expect(turns.drops.flat()).toHaveLength(nines);
	}
});
test("落ちた爪は、そのまま下にいる", () => {
	const turns = plus([9, 9, 9, 0]);
	for (const [i, [drop]] of turns.drops.entries()) {
		const low = turns.arm(i, drop! + 0.18);
		expect(turns.arm(i, drop! - 0.01)).toBeGreaterThan(low);
		for (let t = drop! + 0.18; t < 4; t += 1 / 48)
			expect(turns.arm(i, t)).toBeCloseTo(low, 6);
	}
});
test("0と1の窓も、999に1を足すと1000になる", () => {
	const value = (t: number) =>
		counted(999, 10, t, 0.9).reduce(
			(sum, bit, i) => sum + Math.round(bit) * 2 ** i,
			0,
		);
	expect(value(-1)).toBe(999);
	expect(value(9)).toBe(1000);
});
test("最後の曲は、決まりだけで進み、場面6の続きから始まる", () => {
	for (const voice of [0, 1]) {
		const keys = songNotes
			.filter((it) => it.voice === voice)
			.map(({ key }) => key);
		for (const [i, key] of keys.slice(1).entries()) {
			const next = keys[i]! + 2;
			expect(key).toBe(next > 8 ? next - 8 : next);
		}
	}
	const lead = songNotes.slice(0, 5);
	expect(lead.slice(0, 4).map(({ key }) => key)).toEqual(
		imaginedNotes.map(({ key }) => key),
	);
	// 札がめくれてから、五つ目が鳴る。
	expect(lead[3]!.at).toBeLessThan(songTurns);
	expect(lead[4]!.at).toBeGreaterThan(songTurns);
	expect(songNotes.at(-1)!.at).toBeLessThan(close);
});
test("台本の全行を一度ずつ録り、断りは最後の字幕だけに置く", () => {
	const said = scenes.flatMap(({ lines }) => lines);
	expect(recorded.map(({ id, text }) => [id, text])).toEqual(
		said.map(({ id, text }) => [id, text]),
	);
	expect(episode.scenes.flatMap(({ lines }) => lines)).toHaveLength(
		said.length,
	);
	expect(said.some(({ text }) => text === credit)).toBe(false);
	expect(said.at(-1)!.text).toBe("同じ機械。ちがう指示。");
	expect(beats[0]!.spoken).toBeGreaterThan(cover);
	expect(duration).toBeGreaterThan(15 * 60);
	expect(duration).toBeLessThan(30 * 60);
	for (const [i, beat] of beats.entries()) {
		expect(at(beat.start).id).toBe(beat.id);
		expect(beat.stop).toBeLessThanOrEqual(beat.end);
		if (i) expect(beat.start).toBe(beats[i - 1]!.end);
	}
});
test("曲と効果音は、映像の中に収まり、録音がある", async () => {
	for (const { name, from, to } of pieces) {
		expect(to - from).toBeGreaterThan(4);
		expect(to).toBeLessThanOrEqual(duration);
		expect(
			await Bun.file(
				join(import.meta.dir, `../works/carry-the-one/music/${name}.mp3`),
			).exists(),
		).toBe(true);
	}
	for (const [i, { from }] of pieces.slice(1).entries())
		expect(from).toBeGreaterThanOrEqual(pieces[i]!.to - 0.1);
	for (const { at: when, of } of effects) {
		expect(when).toBeGreaterThanOrEqual(0);
		expect(when).toBeLessThan(close);
		expect(await Bun.file(urlOf(of)).exists()).toBe(true);
	}
	expect(pieces.at(-1)!.from).toBe(songAt);
	expect(songAt).toBeGreaterThan(finaleAt);
});
