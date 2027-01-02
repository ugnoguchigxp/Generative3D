import { expect, test } from "bun:test";
import { fileURLToPath } from "node:url";
import { book } from "../scripts/film/gallery/book";
import { editSound, fit } from "../scripts/film/gallery/mix";
import { platePath } from "../scripts/film/gallery/plates";
import { lines } from "../scripts/film/gallery/voices";
import { secondsOfMp3 } from "../scripts/sound/mp3";
import lengths from "../works/gallery/lengths.json";
import { readPart } from "../scripts/film/json/source";
import type {
	Display,
	Episode,
	Images,
	Main,
	Moves,
	Script,
	Timing,
} from "../scripts/film/gallery/parts";

const { installation } = await readPart<Display>("works/gallery/display.json");
const { episode } = await readPart<Episode>("works/gallery/episode.json");
const { images } = await readPart<Images>("works/gallery/images.json");
const { default: film } = await readPart<Main>("works/gallery/main.json");
const { viewAt } = await readPart<Moves>("works/gallery/moves.json");
const { credit, cuts, names, plates, script } = await readPart<Script>(
	"works/gallery/script.json",
);
const { captionAt, exhibit, speech, windowOf } = await readPart<Timing>(
	"works/gallery/timing.json",
);

test("第二稿、展示札、カット表から再生画面まで、六室26点を同じ順に巡る", async () => {
	expect(await book()).toEqual({ credit, cuts, names, plates, script });
	expect(plates).toHaveLength(26);
	expect(cuts).toHaveLength(106);
	expect(film.fps * film.duration).toBe(18936);
	expect(episode.scenes).toHaveLength(6);
	expect(episode.scenes.at(-1)!.to).toBe(film.duration);
	expect(episode.scenes.flatMap((s) => s.lines)).toEqual(
		speech.filter((s) => s.from >= 9 && s.to <= 782),
	);
	expect(episode.revealOnCue).toBe(true);
	expect(images).toHaveLength(27);
	for (const [i, url] of images.entries()) {
		if (i === 24 || i === 25) {
			expect(fileURLToPath(url)).toBe(platePath(24));
			continue;
		}
		expect(fileURLToPath(url)).toBe(platePath(i === 26 ? "bridge" : i + 1));
		expect(await Bun.file(url).slice(8, 12).text()).toBe("WEBP");
	}
	const order = new Set(cuts.map((t) => exhibit(t)).filter(Boolean));
	expect([...order]).toEqual(plates.map((p) => p.n));
});

test("長い行では文中の無音だけを詰め、発声のサンプル数と高さを保つ", () => {
	const sample = new Float32Array(60000);
	sample.fill(0.25, 0, 12000);
	sample.fill(-0.125, 48000);
	const result = fit(sample, 1);
	expect(result.length).toBe(48000);
	expect(result.filter((x) => x === 0.25).length).toBe(12000);
	expect(result.filter((x) => x === -0.125).length).toBe(12000);
	expect(() => fit(sample, 0.8)).toThrow();
});

test("音声も画像と同じ境界で切り、作品数を読む冒頭は無音にする", () => {
	const rate = 48000;
	const pcm = new Float32Array(13 * rate);
	pcm.fill(1, 0, 10 * rate);
	pcm.fill(2, 10 * rate, 12 * rate);
	pcm.fill(3, 12 * rate);
	const result = editSound(pcm, [
		[0, 10],
		[12, 13],
	]);
	expect(result.length).toBe(11 * rate);
	expect(result[8 * rate]).toBe(0);
	expect(result[9 * rate]).toBe(1);
	expect(result[10 * rate - 1]).toBe(1);
	expect(result[10 * rate]).toBe(3);
	expect(() => editSound(pcm, [[0, 14]])).toThrow();
});

test("101行の収録に対応する字幕を出し、問いの後の間と最後の無言を保つ", async () => {
	expect(lines).toHaveLength(101);
	expect(Object.keys(lengths)).toHaveLength(lines.length);
	expect(script.reduce((sum, s) => sum + s.pause, 0)).toBe(46);
	for (const [i, line] of speech.entries()) {
		const take = lines[i]!;
		const { from, to, text, opening } = line;
		expect(take.text).toBe(text);
		const seconds = secondsOfMp3(await Bun.file(take.file).bytes())!;
		expect(seconds).toBeGreaterThanOrEqual(to - from - 0.05);
		expect(to - from).toBeGreaterThan(1);
		expect(to - from).toBeLessThanOrEqual(windowOf(i) + 0.001);
		if (opening) {
			expect(opening.until).toBeLessThan(to);
			expect(opening.text.length).toBeGreaterThan(0);
			expect(text.startsWith(opening.text)).toBe(true);
			expect(captionAt(opening.until - 1 / 24)).toBe(opening.text);
			expect(captionAt(opening.until)).toBe(text);
		}
		expect(captionAt(to - 0.01)).toBe(text);
		expect(captionAt(to + 0.01)).toBeUndefined();
	}
	for (const t of [
		128, 257, 342, 480, 539, 565, 568.95, 592, 641, 722, 824, 885, 892.96, 899,
	]) {
		expect(captionAt(t)).toBeUndefined();
	}
	expect(speech.at(-1)!.text).toContain("声になった");
	expect(script.map((s) => s.text)).not.toContain(credit);
});

test("橋の細部、二つの比較、食堂への回想、文字の消えた全景を任意の時刻から引ける", () => {
	const at = (t: number) => installation(t, exhibit(t));
	expect([75, 76, 95, 96, 104, 112].map(at)).toEqual([
		"3",
		"bridge",
		"bridge",
		"3",
		"bridge",
		"4",
	]);
	expect([538, 539, 547, 548].map(at)).toEqual([
		"17",
		"firing",
		"firing",
		"18",
	]);
	expect([683, 684, 724, 725].map(at)).toEqual(["21", "22", "22", "23"]);
	expect([781, 782, 789, 790].map(at)).toEqual(["24", "6", "6", "25"]);
	expect(viewAt(559)).toEqual(viewAt(565));
	expect(viewAt(566).zoom).toBeGreaterThan(viewAt(568).zoom);
	expect(viewAt(569)).toEqual(viewAt(573));
	expect(viewAt(591)).toEqual(viewAt(594));
	expect(viewAt(885)).toEqual(viewAt(892.95));
});

test("一覧には学芸員の最初の字幕が出る前の題を使う", () => {
	expect(episode.titleAt).toBeGreaterThanOrEqual(0);
	expect(episode.titleAt).toBeLessThan(speech[0]!.from);
	expect(captionAt(episode.titleAt)).toBeUndefined();
});
