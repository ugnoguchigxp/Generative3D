import { expect, test } from "bun:test";
import { score } from "../scripts/film/ai-history/music";
import { secondsOfMp3 } from "../scripts/sound/mp3";
import lengths from "../works/ai-history/lengths.json";
import { readPart } from "../scripts/film/json/source";
import type { Edit, Episode, Script } from "../scripts/film/ai-history/parts";

const { cueAt, duration, scenes } = await readPart<Edit>(
	"works/ai-history/edit.json",
);
const { fps } = await readPart<Script>("works/ai-history/script.json");
const { episode } = await readPart<Episode>("works/ai-history/episode.json");

test("機械は考えられるかの曲が題から出典の終わりまで編集後の尺に合う", async () => {
	let end = 0;
	for (const { name, from, to, file } of score) {
		expect(end, name).toBe(from);
		expect(to, name).toBeGreaterThan(from);
		const seconds = secondsOfMp3(await Bun.file(file).bytes());
		expect(seconds, name).toBe(to - from);
		end = to;
	}
	expect(end).toBe(episode.scenes.at(-1)!.to);
});

test("第4稿の全行に声があり、シークしても話者・字幕・場面が戻る", async () => {
	const manuscript = await Bun.file(
		new URL("../works/ai-history/screenplay.md", import.meta.url),
	).text();
	const script = Array.from(
		manuscript.matchAll(/^\*\*(.+?)\*\*「(.+)」$/gm),
		([, who, text]) => ({ who: who!, text: text! }),
	);
	const takes = scenes.flatMap((s) => s.voices);
	expect(script).toEqual(takes.map(({ who, text }) => ({ who, text })));
	expect(script).toHaveLength(123);
	expect(Object.keys(lengths)).toEqual(takes.map((v) => v.id));
	expect(scenes).toHaveLength(10);
	expect(duration).toBe(894);
	expect(episode.revealOnCue).toBe(true);
	for (const [i, s] of scenes.entries()) {
		expect(s.from).toBe(scenes[i - 1]?.to ?? 0);
		expect(cueAt(s.from).scene).toBe(i);
		const lines = episode.scenes[i]!.lines;
		expect(lines.map((l) => l.text).join("")).toBe(
			s.voices.map((v) => v.text).join(""),
		);
		for (const [j, v] of s.voices.entries()) {
			const gap = (s.voices[j + 1]?.at ?? s.to) - v.to;
			expect(gap, v.id).toBeGreaterThanOrEqual(0.2);
			expect(v.at * fps).toBeCloseTo(Math.round(v.at * fps));
			expect(cueAt(v.to).line).toBeUndefined();
			expect(cueAt(v.at).line?.id).toBe(v.id);
		}
	}
	expect(takes.at(-1)!.to).toBeLessThanOrEqual(duration - 10);
});

test("答えを伏せる間と、声の途中で答えが出る箇所を復習欄でも守る", () => {
	const waits: Record<string, number> = {
		"03-08": 3,
		"03-10": 3,
		"05-08": 4,
		"07-03": 3,
		"07-07": 3,
		"07-12": 3,
		"08-03": 3,
		"08-09": 3,
		"08-14": 4,
		"08-15": 4,
		"09-07": 3,
		"10-06": 3,
		"10-p3": 2.6,
		"10-p6": 1.3,
	};
	for (const s of scenes)
		for (const [j, line] of s.voices.entries()) {
			const min = waits[line.id];
			if (min)
				expect(s.voices[j + 1]!.at - line.to, line.id).toBeGreaterThanOrEqual(
					min - 1 / fps,
				);
		}
	const trial = scenes[2]!.voices[5]!;
	const parts = episode.scenes[2]!.lines.filter(
		(l) => l.from >= trial.at && l.from < trial.to,
	);
	expect(parts).toHaveLength(2);
	expect(parts[0]!.text).not.toContain("右");
	expect(parts[1]!.text).toBe("右。");
	expect(parts[0]!.to).toBe(parts[1]!.from);
	expect(parts[1]!.from).toBeGreaterThan(trial.to - 0.5);
	expect(episode.scenes[8]!.name).not.toContain("おじさん");
});

test("八人の署名を読む時間を取り、証明の書き手と金メダルの基準は声に合わせて明かす", () => {
	const authors = scenes[7]!.voices;
	expect(authors[12]!.at - authors[11]!.at).toBeGreaterThanOrEqual(8.5);
	const finale = scenes[9]!;
	for (const [id, word] of [
		["10-p7", "ジェミニ"],
		["10-p9", "金メダル"],
	] as const) {
		const take = finale.voices.find((v) => v.id === id)!;
		const first = episode.scenes[9]!.lines.find((v) => v.text.includes(word))!;
		expect(first.from).toBeGreaterThan(take.at + 1);
		expect(first.to).toBe(take.to);
	}
});
