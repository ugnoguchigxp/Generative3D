import { expect, test } from "bun:test";
import { join } from "node:path";
import { fx } from "../scripts/film/perspective/mix";
import { beds } from "../scripts/film/perspective/music";
import { lines as voices, work } from "../scripts/film/perspective/voices";
import { secondsOfMp3 } from "../scripts/sound/mp3";
import { readPart } from "../scripts/film/json/source";
import type {
	Edit,
	Episode,
	Machine,
	Main,
	Script,
	Timing,
} from "../scripts/film/perspective/parts";

const { setup, seatedView, rehearsal } = await readPart<Edit>(
	"works/perspective/edit.json",
);
const { episode } = await readPart<Episode>("works/perspective/episode.json");
const { projectBar } = await readPart<Machine>(
	"works/perspective/machine.json",
);
const { default: film } = await readPart<Main>("works/perspective/main.json");
const { credit, script } = await readPart<Script>(
	"works/perspective/script.json",
);
const { cue, lineAt, lines, shots, shotAt } = await readPart<Timing>(
	"works/perspective/timing.json",
);

test("字幕・収録・共通の再生画面が台本の54行を同じ順にたどる。出典は読まない", async () => {
	const expected = script.map((s) => s.text);
	expect(expected).toHaveLength(54);
	const book = await Bun.file(join(work, "screenplay-2.md")).text();
	expect(
		Array.from(book.matchAll(/\*\*語り\*\*「(.+?)」/g), (m) => m[1]),
	).toEqual(expected);
	expect(voices.map((s) => s.text)).toEqual(expected);
	expect(episode.scenes.flatMap((c) => c.lines.map((l) => l.text))).toEqual(
		expected,
	);
	expect(expected).not.toContain(credit);
	expect(lines.at(-1)!.text).toContain("見上げて");
	expect(lineAt(cue(65, 0.4))).toBeUndefined();
});

test("6場をつなぎ、声と声の間を確保する。収録の尺が入ったら口の開きも全行必要", async () => {
	expect(episode.scenes).toHaveLength(6);
	expect(shots).toHaveLength(65);
	expect(film.duration).toBe(shots.at(-1)!.to);
	const live = lines.some((l) => l.levels !== undefined);
	for (const l of lines) {
		expect(l.from).toBeGreaterThanOrEqual(cue(l.cut));
		expect(l.to).toBeLessThan(cue(l.cut, 1));
		expect(lineAt((l.from + l.to) / 2)?.id).toBe(l.id);
		if (live) {
			expect(l.levels?.length).toBeGreaterThan(0);
			expect(l.shapes?.length).toBeGreaterThan(0);
			const v = voices.find((a) => a.id === l.id)!;
			expect(
				secondsOfMp3(await Bun.file(v.file).bytes())! + 0.05,
			).toBeGreaterThanOrEqual(l.seconds);
		}
	}
	for (const [i, c] of episode.scenes.entries()) {
		if (i === 0) continue;
		const prev = episode.scenes[i - 1]!;
		expect(prev.to).toBe(c.from);
		expect(c.lines[0]!.from - prev.lines.at(-1)!.to).toBeGreaterThanOrEqual(1);
	}
	for (const [id] of beds)
		expect(
			secondsOfMp3(await Bun.file(join(work, "music", id + ".mp3")).bytes()),
		).toBeGreaterThan(35);
});

test("効果音が映像の中で鳴り終わり、窓の二本目を探す五秒には音を足さない", async () => {
	for (const [name, n, u] of fx) {
		const length = secondsOfMp3(
			await Bun.file(join(work, "fx", name + ".mp3")).bytes(),
		)!;
		const from = cue(n, u);
		expect(length).toBeGreaterThan(0);
		expect(from + length).toBeLessThan(film.duration);
		expect(from >= cue(53) || from + length <= cue(52)).toBe(true);
	}
});

test("二倍の奥行きで像は半分。両端を延ばすと目の正面で会う", () => {
	const a = projectBar(2),
		b = projectBar(4);
	expect(2 * b.h).toBeCloseTo(a.h, 8);
	expect(2 * b.x).toBeCloseTo(a.x, 8);
	for (const sign of [-1, 1]) {
		const slope = (sign * (b.h - a.h)) / (b.x - a.x);
		expect(sign * a.h - slope * a.x).toBeCloseTo(0, 8);
	}
});
test("シークしても区間の頭に戻り、答えの直前には予想する時間が残る", () => {
	for (const s of [...shots].reverse()) {
		expect(shotAt(s.from).n).toBe(s.n);
		expect(shotAt(s.to - 1 / 24).n).toBe(s.n);
	}
	for (const [n, span] of [
		[32, 4],
		[45, 5],
		[52, 5],
		[59, 4],
	] as const) {
		expect(shots[n - 1]!.span).toBeGreaterThanOrEqual(span);
		expect(lines.some((l) => l.to > cue(n) && l.from < cue(n, 1))).toBe(false);
	}
	expect(setup(14, 0.45)).toBe("guide");
	expect(setup(18, 0.96)).toBe("door");
	expect(setup(19, 0.8)).toBe("guide");
	expect(setup(44, 0.92)).toBe("seat");
	expect(seatedView(rehearsal(46, 0.52))).toBe(true);
	expect(seatedView(rehearsal(47, 0.4))).toBe(true);
	expect(seatedView(rehearsal(47, 0.82))).toBe(false);
});
