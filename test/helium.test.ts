import { test, expect } from "bun:test";
import { join } from "node:path";
import { validateBytes } from "gltf-validator";
import { rowsOf } from "../film/caption";
import { plan, sampleAt } from "../scripts/film/clock";
import { lines as recorded } from "../scripts/helium/voices";
import { secondsOfMp3 } from "../scripts/sound/mp3";
import roles from "../works/helium/cast.json";
import { readPart } from "../scripts/film/json/source";
import type {
	Assets,
	Cuts,
	EpisodePart,
	Main,
	Script,
	Spectrum,
	Timing,
	Track,
} from "../scripts/helium/parts";

const { assets } = await readPart<Assets>("works/helium/assets.json");
const { shots, shotAt, angles } = await readPart<Cuts>(
	"works/helium/cuts.json",
);
const { default: film } = await readPart<Main>("works/helium/main.json");
const { episode } = await readPart<EpisodePart>("works/helium/episode.json");
const { credit, scenes } = await readPart<Script>("works/helium/script.json");
const { spectrum, position, measureByHand } = await readPart<Spectrum>(
	"works/helium/spectrum.json",
);
const { at, beats, chapters, fps, line, marks, moment, total } =
	await readPart<Timing>("works/helium/timing.json");
const { soundtrack } = await readPart<Track>("works/helium/track.json");

test.each(Object.entries(assets))(
	"%s is a Blender prop, valid and within 20,000 bytes",
	async (name, url) => {
		expect(
			Bun.file(join(import.meta.dir, "../scripts/helium", name + ".blend"))
				.size,
		).toBeGreaterThan(0);
		const bytes = await Bun.file(url).bytes();
		expect(bytes.length).toBeLessThanOrEqual(20_000);
		expect((await validateBytes(bytes)).issues).toMatchObject({
			numErrors: 0,
			numWarnings: 0,
		});
	},
);

test("the nine scenes reproduce the approved fourth draft, down to every speaker and subtitle", async () => {
	const draft = await Bun.file(
		join(
			import.meta.dir,
			"../spec/.archived/theater-helium-script-v4-2026-12-28.md",
		),
	).text();
	const blocks = draft.split(/^## \d+　/m).slice(1);
	expect(blocks).toHaveLength(9);
	for (const [i, { name, lines }] of scenes.entries()) {
		const block = blocks[i]!;
		expect(block.split("\n")[0]).toBe(name);
		expect(
			lines
				.filter(([, text]) => text)
				.map(([, text, , who]): [string, string] => [who, text]),
		).toEqual(
			Array.from(
				block.matchAll(/^\*\*([^*]+)\*\*「(.+)」$/gm),
				([, who, text]): [string, string] => [
					who!.replace(/の(?:声|回想)$/u, ""),
					text!,
				],
			),
		);
	}
	expect(draft).toContain(credit);
});

test("continuous timeline, one caption per beat and separate unspoken end credit", () => {
	expect(Object.keys(assets)).toHaveLength(12);
	expect(scenes).toHaveLength(9);
	expect(chapters.map((ch) => at(ch.frame).scene)).toEqual([
		0, 1, 2, 3, 4, 5, 6, 7, 8,
	]);
	expect(beats[0]!.view).toBe("title");
	expect(line("title").end - line("title").start).toBe(5 * fps);
	expect(line("title").end).toBe(line("headline").start);
	expect(line("how").end).toBe(line("eclipse").start);
	expect(at(Math.round(episode.titleAt * fps)).view).toBe("title");
	expect(beats.filter((b) => b.text)).toHaveLength(91);
	expect(new Set(beats.map((b) => b.view)).size).toBe(beats.length);
	let cursor = 0;
	for (const b of beats) {
		expect(b.start).toBe(cursor);
		expect(Number.isInteger(b.end) && b.end > cursor).toBe(true);
		expect(at(b.end - 1)).toBe(b);
		const lines = rowsOf(b.text, (text) => text.length * 47);
		// The shared caption component trims spaces at line breaks.
		if (b.view === "read")
			expect(lines).toEqual([
				"ねえ。あれ、どうして線になるの？",
				"太陽に、しま模様なんてなかったよ。",
			]);
		expect(lines.join(b.view === "read" ? "　" : "")).toBe(b.text);
		expect(lines.length).toBeLessThanOrEqual(2);
		for (const line of lines) expect(line.length).toBeLessThanOrEqual(36);
		expect(b.text).not.toContain(credit);
		cursor = b.end;
	}
	expect(cursor).toBe(total);
	expect(film.duration).toBe(total / fps);
	expect(beats.at(-4)!.text).toContain("光のほうが、こっちまで来てたんだ。");
	expect(
		beats.slice(-3).map((b) => [b.view, b.text, (b.end - b.start) / fps]),
	).toEqual([
		["note", "", 6],
		["hold", "", 10],
		["fade", "", 2],
	]);
});

test("dialogue and camera changes run on separate, frame-accurate timelines", () => {
	expect(roles.mina.seed).not.toBe(roles.ritsu.seed);
	expect(roles.mina.hair.kind).not.toBe(roles.ritsu.hair.kind);
	expect(
		["ミナ", "リツ", "語り", "ロッキャー", "ラムゼー", "クルックス"].map(
			(name) => beats.filter((b) => b.who === name).length,
		),
	).toEqual([39, 27, 0, 6, 13, 6]);
	expect(shots).toHaveLength(157);
	expect(new Set<string>(shots.map((s) => s.angle))).toEqual(
		new Set(Object.keys(angles)),
	);
	let cursor = 0;
	for (const shot of shots) {
		expect(shot.start).toBe(cursor);
		expect(shot.end).toBeGreaterThan(cursor);
		expect(shotAt(cursor)).toBe(shot);
		expect(shotAt(shot.end - 1)).toBe(shot);
		expect(at(cursor)).toBe(shot.beat);
		expect(at(shot.end - 1)).toBe(shot.beat);
		cursor = shot.end;
	}
	expect(cursor).toBe(total);
	for (const { frame, end } of chapters) {
		const part = shots.filter((s) => s.start >= frame && s.end <= end * fps);
		expect(part.some((s) => s.angle === "plate")).toBe(true);
		expect(
			part.some((s) =>
				["mina", "ritsu", "left", "right", "wide", "side"].includes(s.angle),
			),
		).toBe(true);
	}
	const durations = shots
		.filter((s) => s.beat.text)
		.map((s) => (s.end - s.start) / fps)
		.sort((a, b) => a - b);
	const middle = durations[Math.floor(durations.length / 2)]!;
	expect(middle).toBeGreaterThanOrEqual(3);
	expect(middle).toBeLessThanOrEqual(5);
	const order = (view: string) =>
		shots.filter((s) => s.beat.view === view).map((s) => s.angle);
	expect(order("first")).toEqual(["right", "projected"]);
	expect(order("far")).toEqual(["left"]);
	expect(order("scope")).toEqual(["track", "instrument"]);
	expect(order("retry")).toEqual(["mina"]);
	expect(order("base")).toEqual(["discharge", "plate"]);
	expect(order("bet")).toEqual(["left", "plate", "discharge"]);
	expect(order("show")).toEqual(["plate"]);
	expect(shotAt(Math.round(moment("bet", marks.withdraw) * fps)).angle).toBe(
		"discharge",
	);
	expect(shotAt(Math.floor(moment("show", marks.third) * fps)).angle).toBe(
		"plate",
	);
	expect(order("hit")).toEqual(["plate", "ritsu"]);
	expect(order("close")).toEqual(["stone", "mina", "plate"]);
});
test("the three scientists are credited with their own records and have distinct voices", () => {
	const rows = episode.scenes.flatMap((scene) => scene.lines);
	const narrators = new Map<string, Set<string>>();
	for (const [i, { who, text, voice, view }] of recorded.entries()) {
		let key: string = who;
		if (who === "ロッキャー" || who === "クルックス" || view === "send")
			key = who + "の報告（抄訳）";
		else if (who === "ラムゼー")
			key = [
				"headline",
				"newYellow",
				"shared",
				"third",
				"telegram",
				"wonder",
			].includes(view)
				? "ラムゼーの手紙（抄訳）"
				: "ラムゼーの回想（抄訳）";
		expect(rows[i]).toMatchObject({ who: key, text });
		if (!narrators.has(who)) narrators.set(who, new Set());
		narrators.get(who)!.add(voice.model + "/" + voice.voice);
	}
	for (const voices of narrators.values()) expect(voices.size).toBe(1);
	expect(
		new Set([...narrators.values()].flatMap((names) => [...names])).size,
	).toBe(5);
	expect(line("headline").who).toBe("ラムゼー");
	expect(line("search").who).toBe("ラムゼー");
	expect(line("tubes").text).toContain("二本の管");
	expect(line("tubes").who).toBe("クルックス");
	expect(line("measure").start).toBeGreaterThan(line("join").end);
	expect(line("others").who).toBe("ラムゼー");
});

test("Ritsu introduces the sources and the scientists explain their observations", () => {
	for (const [intro, author, name] of [
		["bright", "again", "ロッキャー"],
		["unknown", "maybe", "ロッキャー"],
		["handoff", "tubes", "クルックス"],
		["hunt", "argon", "ラムゼー"],
		["notebook", "newYellow", "ラムゼー"],
	] as const) {
		expect(line(intro).who).toBe("リツ");
		const introduction =
			intro === "unknown"
				? line("ask").text
				: intro === "handoff"
					? line("send").text
					: line(intro).text;
		expect(introduction).toContain(name);
		expect(line(intro).end).toBe(line(author).start);
		expect(line(author).who).toBe(name);
	}
	expect(line("maybe").text).toContain("水素");
	expect(line("change").who).toBe("ロッキャー");
	expect(line("name").who).toBe("ロッキャー");
	expect(line("gas").who).toBe("ラムゼー");
	expect(line("third").who).toBe("ラムゼー");
	expect(line("send").who).toBe("ラムゼー");
	expect(line("send").end).toBe(line("handoff").start);
	expect(line("echo").who).toBe("ミナ");
	expect(line("single").text).toContain("一本のまま");
	for (const id of ["single", "both", "confirm", "measure"] as const)
		expect(line(id).who).toBe("クルックス");
	const enlarged = spectrum("single", 1);
	expect(enlarged.zoom).toBe(1);
	expect(enlarged.bottom.lines).toEqual([]);
	expect(
		enlarged.top.lines.filter(
			(nm) => position(nm, 1) >= 474 && position(nm, 1) <= 1784,
		),
	).toEqual([587.56148]);
});

test("argon stays on the same scale as the mineral sample, before the sodium comparison", () => {
	const before = spectrum("newYellow", 1);
	const seen = spectrum("third", 1);
	expect(before.bottom.label).toBe("アルゴン");
	expect(before.bottom.lines).toEqual([
		415.859, 420.0674, 425.9362, 451.0733, 603.2127, 667.7282, 675.2834,
		687.1289, 696.5431,
	]);
	expect(before.add).toBe(0);
	expect(seen.add).toBe(1);
	expect(before.zoom).toBe(seen.zoom);
	expect(seen.bottom).toEqual(before.bottom);
	expect(seen.top.lines.filter((nm) => seen.bottom.lines.includes(nm))).toEqual(
		seen.bottom.lines,
	);
	expect(
		seen.top.lines.filter((nm) => !seen.bottom.lines.includes(nm)),
	).toEqual([447.15, 501.57, 587.56148]);
	expect(seen.top.lines).toEqual(spectrum("blue", 1).bottom.lines);
	expect(line("argon").start).toBeLessThan(line("search").start);
	expect(line("third").end).toBeLessThan(line("tubes").start);
	expect(line("tubes").end).toBeLessThanOrEqual(line("crookes").start);
});

test("the same wavelength scale separates sodium and then joins the terrestrial and solar lines", () => {
	const solar = spectrum("space", 1);
	const filtered = (values: number[]) =>
		values.filter((v) => v > 586 && v < 591);
	const gas = filtered(spectrum("third", 1).top.lines);
	expect(gas).toEqual([587.56148]);
	expect(filtered(solar.top.lines)).toEqual(gas);
	expect(solar.bottom.lines).toEqual([588.995, 589.5924]);
	expect(spectrum("bet", 1).bottom.lines).toEqual(solar.bottom.lines);
	const reveal = spectrum("join", 1);
	expect(reveal.bottom.lines).toEqual([...gas, ...solar.bottom.lines]);
	expect(reveal.top.lines).toContain(gas[0]!);
	expect(spectrum("bet", 1).bottom.lines).not.toContain(gas[0]!);
	expect(spectrum("show", 0).add).toBe(1);
	expect(spectrum("show", 0).bottom.lines).toEqual(reveal.bottom.lines);
	expect(spectrum("three", 0).add).toBe(1);
	expect(reveal.join).toBe(1);
	expect(reveal.zoom).toBe(1);
	expect(solar.zoom).toBe(reveal.zoom);
	const [a, b, c] = reveal.bottom.lines.map((n) => position(n, 1)) as [
		number,
		number,
		number,
	];
	expect((b - a) / (c - b)).toBeCloseTo(2.4, 2);
	expect(c - b).toBeGreaterThan(200);
	expect(position(589.5924, 0) - position(588.995, 0)).toBeLessThan(3);
	const { top, bottom } = spectrum("blue", 1);
	expect(bottom.lines.filter((v) => top.lines.includes(v))).toEqual([
		447.15, 501.57, 587.56148,
	]);
});

test("Mina measures with the same fingers, retrieves the bookmark and covers only the yellow", () => {
	const initial = spectrum("interval", 0.95);
	expect(initial.zoom).toBe(1);
	expect(initial.top.label).toBe("太陽のふち");
	expect(initial.bottom.label).toBe("ナトリウム");
	expect(spectrum("shared", 1).cropped).toBe(true);
	expect(spectrum("shared", 1).add).toBe(0);
	expect(spectrum("third", 0).cropped).toBe(false);
	const before = measureByHand("space", 0.45);
	expect(before.left).toBe(position(588.995, 1));
	expect(before.right).toBe(position(589.5924, 1));
	const step = before.right - before.left;
	for (const key of ["space", "gap"] as const) {
		const moved = measureByHand(key, 1);
		expect(moved.right - moved.left).toBeCloseTo(step, 8);
		expect(before.left - moved.left).toBeCloseTo(2 * step, 8);
		expect(moved.left).toBeGreaterThan(position(587.56148, 1));
	}
	for (const key of ["bet", "show", "gap", "return", "confirm"] as const) {
		expect(spectrum(key, 1).top.lines).toEqual([]);
		expect(spectrum(key, 1).zoom).toBe(initial.zoom);
	}
	expect(line("gap").who).toBe("ミナ");
	expect(line("return").end).toBe(line("confirm").start);
	expect(line("join").end - line("join").start).toBe(3 * fps);
	expect(spectrum("pattern", 1).cover).toBe(1);
	expect(spectrum("blue", marks.secondBlue).cover).toBe(1);
	expect(spectrum("blue", 1).cover).toBe(0);
});

test("there is time to guess and see each answer before it is announced", () => {
	for (const view of ["first", "guess", "bet", "pattern"])
		expect(beats.find((b) => b.view === view)!.pause).toBeGreaterThanOrEqual(3);
	for (const [pause, answer] of [
		["show", "three"],
		["join", "hit"],
	] as const) {
		const b = beats.find((v) => v.view === pause)!;
		expect(b.text).toBe("");
		expect(b.end - b.start).toBeGreaterThanOrEqual(2 * fps);
		expect(at(b.end).view).toBe(answer);
	}
});

test("the three yellow lines stay inside the chart for every frame of the zoom", () => {
	const { start, end } = beats.find((b) => b.view === "zoom")!;
	for (let frame = start; frame < end; frame++) {
		const { top, bottom, zoom } = spectrum(
			"zoom",
			(frame - start) / (end - start),
		);
		const xs = [...top.lines, ...bottom.lines]
			.filter((v) => v > 586 && v < 591)
			.map((v) => position(v, zoom));
		expect(xs).toHaveLength(3);
		expect(Math.min(...xs)).toBeGreaterThan(481);
		expect(Math.max(...xs)).toBeLessThan(1777);
		expect(xs[0]!).toBeLessThan(xs[1]!);
		expect(xs[1]!).toBeLessThan(xs[2]!);
	}
});

test("the 91 recordings for both performers and three readers match the script and fit their captions", async () => {
	const { voices } = soundtrack();
	expect(voices).toHaveLength(91);
	expect(recorded).toHaveLength(91);
	expect(plan(film).total).toBe(total);
	expect(sampleAt(total, fps)).toBe(film.duration * 48000);
	let end = 0,
		scene = -1;
	for (const [i, source] of recorded.entries()) {
		const b = line(source.view);
		const clip = voices[i]!;
		const file = Bun.file(clip.url);
		expect(clip.url.pathname.endsWith("/" + source.key + ".mp3")).toBe(true);
		expect(b.text).toBe(source.text);
		expect(b.who).toBe(source.who);
		expect(clip.start).toBe(b.speech!.start);
		expect(clip.start).toBeGreaterThanOrEqual(b.start / fps);
		expect(clip.start + clip.duration!).toBeLessThanOrEqual(b.end / fps);
		expect(clip.duration!).toBeGreaterThan(0.5);
		expect(clip.offset! + clip.duration!).toBeLessThanOrEqual(
			secondsOfMp3(await file.bytes())! + 1 / 24000,
		);
		const gap = Math.round(48000 * (clip.start - end));
		expect(gap).toBeGreaterThanOrEqual(scene === b.scene ? 0 : 48000);
		if (i) expect(gap).toBeLessThanOrEqual(5 * 48000);
		end = clip.start + clip.duration!;
		scene = b.scene;
	}
	expect(end).toBeLessThan(moment("note"));
	expect(voices.at(-1)!.start).toBe(line("close").speech!.start);
});

test("each scene has its full score and the sound of the match follows the picture, before the words", async () => {
	const { bed } = soundtrack();
	const score = bed.slice(0, chapters.length);
	expect(new Set(score.map((c) => c.url.href)).size).toBe(9);
	for (const [i, { start, end }] of chapters.entries()) {
		const clip = score[i]!;
		expect(clip.start).toBe(start);
		expect(clip.duration).toBe(end - start);
		expect(
			secondsOfMp3(await Bun.file(clip.url).bytes())!,
		).toBeGreaterThanOrEqual(end - start);
	}
	const effects = bed.slice(chapters.length);
	expect(new Set(effects.map((c) => c.url.href)).size).toBe(10);
	for (const clip of effects) {
		const len = secondsOfMp3(await Bun.file(clip.url).bytes())!;
		expect(len).toBeGreaterThan(0);
		expect(clip.duration ?? len).toBeLessThanOrEqual(len);
		expect(clip.start).toBeGreaterThanOrEqual(0);
		expect(clip.start + (clip.duration ?? len) / (clip.rate ?? 1)).toBeLessThan(
			moment("note"),
		);
	}
	const footsteps = effects.filter((c) => c.url.pathname.includes("/foot"));
	expect(footsteps).toHaveLength(11);
	for (const foot of footsteps)
		expect(shotAt(Math.floor(foot.start * fps)).angle).toBe("track");
	expect(
		effects.some(
			(c) =>
				c.url.pathname.endsWith("/flap.mp3") &&
				c.start === moment("bet", marks.withdraw),
		),
	).toBe(true);
	expect(
		effects
			.filter((c) => c.url.pathname.endsWith("/tube.mp3"))
			.map((c) => c.start),
	).toEqual([
		moment("hydrogen", marks.light),
		moment("gas", marks.gas),
		moment("argon", marks.argon),
	]);
	expect(
		effects
			.filter(
				(c) =>
					c.url.pathname.endsWith("/glass.mp3") && c.start >= moment("tubes"),
			)
			.map((c) => c.start),
	).toEqual([
		moment("tubes", marks.firstTube),
		moment("tubes", marks.secondTube),
	]);
	const match = effects.find((c) => c.url.pathname.endsWith("/match.mp3"))!;
	expect(match.start).toBe(moment("join", marks.match));
	expect(spectrum("join", marks.match).join).toBe(1);
	expect(match.start).toBeLessThan(moment("hit"));
	expect(effects.some((c) => c.start === moment("show", marks.third))).toBe(
		true,
	);
});
