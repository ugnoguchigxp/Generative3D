import { expect, test } from "bun:test";
import { fileURLToPath } from "node:url";
import { book } from "../scripts/film/gallery-stories/book";
import { speechSegment } from "../scripts/film/gallery-stories/mix";
import { platePath } from "../scripts/film/gallery-stories/plates";
import sources from "../scripts/film/gallery-stories/sources.json";
import { lines } from "../scripts/film/gallery-stories/voices";
import { secondsOfMp3 } from "../scripts/sound/mp3";
import lengths from "../works/gallery-stories/lengths.json";
import { readPart } from "../scripts/film/json/source";
import type {
	Details,
	Display,
	Episode,
	Images,
	Main,
	Moves,
	Script,
	Timing,
} from "../scripts/film/gallery-stories/parts";

const { details } = await readPart<Details>(
	"works/gallery-stories/details.json",
);
const { installation } = await readPart<Display>(
	"works/gallery-stories/display.json",
);
const { episode } = await readPart<Episode>(
	"works/gallery-stories/episode.json",
);
const { images } = await readPart<Images>("works/gallery-stories/images.json");
const { default: film } = await readPart<Main>(
	"works/gallery-stories/main.json",
);
const { framing, takes } = await readPart<Moves>(
	"works/gallery-stories/moves.json",
);
const { credit, cuts, lenses, names, plates, script } = await readPart<Script>(
	"works/gallery-stories/script.json",
);
const { captionAt, captionEnd, exhibit, rooms, speech, windowOf } =
	await readPart<Timing>("works/gallery-stories/timing.json");
const { editTime, kept } = await readPart<{
	editTime: (time: number) => number;
	kept: (from: number, to: number) => boolean;
}>("works/gallery-stories/edit.json");

test("6室25点の案内と125カットを台本・展示札・共通画面で照合する", async () => {
	expect(await book()).toEqual({ credit, cuts, lenses, names, plates, script });
	expect(plates).toHaveLength(25);
	expect(cuts).toHaveLength(125);
	expect(lenses).toHaveLength(cuts.length);
	expect(takes.map((row) => row[0])).toEqual(cuts);
	expect(film.fps * film.duration).toBe(19200);
	expect(rooms).toEqual([0, 155, 290, 490, 620, 755, 930]);
	expect(episode.scenes.map((s) => s.name)).toEqual(names);
	expect(episode.scenes.flatMap((s) => s.lines)).toEqual(
		speech
			.filter((s) => s.from >= 9 && kept(s.from, s.to))
			.map((s) => ({
				...s,
				from: editTime(s.from),
				to: editTime(s.to),
				opening: s.opening
					? { ...s.opening, until: editTime(s.opening.until) }
					: undefined,
			})),
	);
	expect(episode.revealOnCue).toBe(true);
	expect([...new Set(cuts.map(exhibit).filter(Boolean))]).toEqual(
		plates.map((p) => p.n),
	);
	for (let frame = 0; frame < 22320; frame++) {
		const t = frame / 24;
		const { x, y, height, card } = framing(t, 1);
		if (
			!Number.isFinite(x + y + height + card) ||
			height <= 0 ||
			card < 0 ||
			card > 1
		)
			throw Error("画角 " + t);
	}
});

test("比較に使う8点と主図を区別し、試写用の画像を配布しない", async () => {
	expect(images).toHaveLength(33);
	expect(sources).toHaveLength(images.length);
	for (const [i, url] of images.entries()) {
		expect(fileURLToPath(url)).toBe(platePath(i + 1));
		if ([5, 18, 20, 31].includes(i)) {
			expect(url.pathname.endsWith("/art/woodbury.webp")).toBe(true);
			continue;
		}
		expect(url.pathname.includes("/downloads/")).toBe(sources[i]!.local);
		if (!sources[i]!.local || (await Bun.file(url).exists()))
			expect(await Bun.file(url).slice(8, 12).text()).toBe("WEBP");
	}
	for (const i of [6, 21, 29]) expect(sources[i - 1]!.local).toBe(true);
});

test("差し替えた赤富士とアメリカン・ゴシックを出典と再生画像に反映する", () => {
	expect(sources[4]!.id).toBe("ccby-gothic");
	expect(images[4]!.pathname.endsWith("/art/5.webp")).toBe(true);
	expect(sources[14]!.id).toBe("cc0-red-fuji");
	expect(images[14]!.pathname.endsWith("/art/15.webp")).toBe(true);
	expect(plates[14]!.place).toBe("東京富士美術館（赤）、茂木本家美術館（青）");
});

test("虎の展示はCC BYの写真を使う", () => {
	expect(sources[17]!.id).toBe("ccby-tiger-sailko");
	expect(sources[17]!.local).toBe(false);
	expect(images[17]!.pathname.endsWith("/art/18.webp")).toBe(true);
});

test("二枚目のサージェントで眼鏡のふちを探し、白い筆跡から顔全体へ引く", () => {
	expect(episode.about).toContain("22点");
	expect(script[0]!.text).toContain("二十五点");
	expect(plates[10]!.title).toBe(
		"サージェント《チャールズ・ハーバート・ウッドベリー》",
	);
	expect(sources[10]!.id).toBe("woodbury");
	expect(images[10]!.pathname.endsWith("/art/woodbury.webp")).toBe(true);
	expect([351.96, 352, 381.96, 382].map(exhibit)).toEqual([10, 11, 11, 12]);
	const aspect = 2364 / 4000;
	expect(framing(353, aspect).card).toBe(1);
	const { x, y, height } = framing(363, aspect);
	expect(framing(365.96, aspect)).toMatchObject({ x, y, height });
	for (const [t, px, py] of [
		[365, 1200, 1310],
		[371, 1200, 1145],
		[374.9, 1350, 1240],
		[381, 1670, 1190],
	] as const) {
		const v = framing(t, aspect);
		const h = 4000 * v.height;
		expect(Math.abs(px - 1182 - v.x * 4000)).toBeLessThan(h * 0.75);
		expect(0.5 + (py - (0.5 - v.y) * 4000) / h).toBeWithin(0.15, 0.79);
	}
	expect(framing(381, aspect).height).toBeGreaterThan(0.5);
});

test("修復前後で窓の位置を保ち、署名を見直してから花に戻る", () => {
	const at = (t: number) => installation(t, exhibit(t));
	expect([330, 331, 347, 382, 398].map(at)).toEqual([
		"10",
		"strap",
		"10",
		"letter",
		"12",
	]);
	expect([438, 439, 457, 466, 472, 485].map(at)).toEqual([
		"13",
		"hats",
		"radiograph",
		"theft",
		"garden",
		"13",
	]);
	expect([541, 542, 547, 556, 571.99, 572, 580].map(at)).toEqual([
		"15",
		"blue",
		"fuji",
		"16",
		"16",
		"scrolls",
		"scrolls",
	]);
	expect([875, 876, 883, 884].map(exhibit)).toEqual([25, 23, 23, 25]);
	for (const [a, b] of [
		[397.95, 398],
		[541.95, 542],
		[821, 878],
	] as const) {
		const before = framing(a, 0.8),
			after = framing(b, 0.8);
		expect([before.x, before.y, before.height]).toEqual([
			after.x,
			after.y,
			after.height,
		]);
	}
	expect(framing(915, 1.27).card).toBe(0);
});

test("学芸員の116行と24か所の鑑賞時間、答えの字幕、出口の15秒", async () => {
	expect(script).toHaveLength(116);
	expect(lines).toHaveLength(116);
	expect(Object.keys(lengths)).toHaveLength(lines.length);
	expect(script.filter((s) => s.pause)).toHaveLength(24);
	expect(script.reduce((n, s) => n + s.pause, 0)).toBe(67);
	for (const [i, l] of speech.entries()) {
		const take = lines[i]!;
		expect(l.text).toBe(take.text);
		expect(
			secondsOfMp3(await Bun.file(take.file).bytes())!,
		).toBeGreaterThanOrEqual(l.to - l.from - 0.05);
		expect(l.to - l.from).toBeLessThanOrEqual(windowOf(i) + 0.001);
		expect(l.to - l.from).toBeGreaterThan(0.55);
		if (l.opening) {
			expect(l.opening.text.length).toBeGreaterThan(0);
			expect(l.opening.until).toBeLessThan(l.to);
			expect(captionAt(l.opening.until - 0.01)).toBe(l.opening.text);
			expect(captionAt(l.opening.until)).toBe(l.text);
		}
		expect(captionAt(l.to - 0.01)).toBe(l.text);
		const end = captionEnd(l);
		expect(captionAt(end - 0.01)).toBe(l.text);
		expect(captionAt(end + 0.01)).toBeUndefined();
		expect(end).toBeLessThanOrEqual(l.from + windowOf(i) + 0.001);
		expect(end - (l.opening?.until ?? l.from)).toBeGreaterThanOrEqual(1.8999);
	}
	for (const t of [
		27, 111.99, 363, 365.95, 397.95, 484.9, 544.9, 732.9, 882, 915, 922.9,
		929.95,
	])
		expect(captionAt(t)).toBeUndefined();
	expect(captionAt(909)).not.toContain("美術館");
	expect(speech.at(-1)!.to).toBeLessThanOrEqual(915);
});

test("声の後にも答えを残し、次の台詞や次の作品に持ち越さない", () => {
	for (const [t, word] of [
		[113.95, "頭蓋骨"],
		[277.89, "お母さん"],
		[736.3, "懐中時計"],
		[911.92, "ゴッホ美術館"],
	] as const) {
		expect(captionAt(t - 0.05)).not.toContain(word);
		expect(captionAt(t + 1.8)).toContain(word);
		expect(captionAt(t + 2)).toBeUndefined();
	}
	expect(captionAt(253)).toBe("川と浴槽の境目、見えますか。");
	expect(captionAt(488.62)).toBe("あの人です。");
	expect(captionAt(490)).toBeUndefined();
});

test("白い翼の比較からラファエロの左右の翼に戻り、右の色は声を待って出す", () => {
	const at = (t: number) => installation(t, exhibit(t));
	expect([37.99, 38, 59.99, 60, 64.99, 65, 81.99, 82].map(at)).toEqual([
		"1",
		"2",
		"2",
		"white-wing",
		"white-wing",
		"2",
		"2",
		"3",
	]);
	const right = 1623 / film.fps;
	expect(captionAt(right - 1 / film.fps)).not.toContain("赤茶色");
	expect(captionAt(right)).toContain("赤茶色");
	expect(framing(right - 1 / film.fps, 0.73).x).toBeLessThan(0);
	expect(framing(right, 0.73).x).toBeGreaterThan(0);
	expect(framing(79.7, 0.73).height).toBeGreaterThan(framing(76, 0.73).height);
});

test("細部は全図と同じ座標で、両翼、銘文と鏡の二人が字幕の上に残る", async () => {
	for (const d of details) {
		expect(d.left + d.w).toBeLessThanOrEqual(d.width);
		expect(d.top + d.h).toBeLessThanOrEqual(d.height);
		if (await Bun.file(d.url).exists())
			expect(await Bun.file(d.url).slice(8, 12).text()).toBe("WEBP");
	}
	for (const [n, t, x, y] of [
		[2, 66, 990, 3810],
		[2, 69, 2200, 3944],
		[4, 134.25, 4220, 3370],
		[9, 312, 2130, 3369],
		[9, 318.5, 2520, 3369],
		[20, 690, 7780, 5540],
	] as const) {
		const d = details.find((s) => s.n === n)!;
		const { height, width } = d;
		const v = framing(t, width / height);
		const cx = width / 2 + v.x * height,
			cy = height * (0.5 - v.y),
			h = height * v.height;
		expect(Math.abs(x - cx)).toBeLessThan(h * 0.8);
		expect(0.5 + (y - cy) / h).toBeWithin(0.2, 0.72);
		expect(cx - (h * 8) / 9).toBeGreaterThan(d.left);
		expect(cx + (h * 8) / 9).toBeLessThan(d.left + d.w);
		expect(cy - h / 2).toBeGreaterThan(d.top);
		expect(cy + h / 2).toBeLessThan(d.top + d.h);
	}
});

test("「あの人です」の短さでも語頭と余韻を残し、無音・音割れ・短い物音は使わない", () => {
	const data = new Float32Array(48000);
	const start = 9600,
		end = start + 29760;
	data.fill(0.25, start, end);
	const clip = speechSegment(data, "short");
	expect(clip.voice.indexOf(0.25)).toBe(3120);
	expect(clip.voice.lastIndexOf(0.25)).toBe(3120 + end - start - 1);
	expect(clip.voice.length).toBe(3120 + end - start + 6720);
	expect(() => speechSegment(data.fill(0), "silence")).toThrow();
	expect(() => speechSegment(data.fill(1), "clipped")).toThrow();
	expect(() =>
		speechSegment(data.fill(0).fill(0.25, start, start + 960), "tick"),
	).toThrow();
});

test("一覧には学芸員の最初の字幕が出る前の題を使う", () => {
	expect(episode.titleAt).toBeGreaterThanOrEqual(0);
	expect(episode.titleAt).toBeLessThan(speech[0]!.from);
	expect(captionAt(episode.titleAt)).toBeUndefined();
});
