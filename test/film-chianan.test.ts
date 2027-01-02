import { expect, test } from "bun:test";
import { readPart } from "../scripts/film/json/source";
import type { SpokenLine } from "../scripts/film/lines";
import { secondsOfMp3 } from "../scripts/sound/mp3";
import cast from "../works/chianan/cast.json" with { type: "json" };

type Script = {
	announced: { lead: string; main: string; under: string };
	title: string;
	credit: string;
	scenes: { name: string; where: string; players: string[]; last: string }[];
	said: {
		id: string;
		scene: number;
		who: string;
		text: string;
		stage?: string;
		source: string;
		after?: number;
	}[];
};

const { announced, title, credit, scenes, said } = await readPart<Script>(
	"works/chianan/script.json",
);

test("読む台本と原本で、話者、全台詞、ト書きと順序が一致する", async () => {
	const script = await Bun.file(
		new URL("../works/chianan/screenplay.md", import.meta.url),
	).text();
	expect(script.startsWith("# " + title + "\n")).toBe(true);
	expect(script).toContain("**終幕字幕**　" + credit);
	expect(said.some((line) => line.text === credit)).toBe(false);
	const acts = script.split(/^## /m).slice(1);
	expect(acts).toHaveLength(10);
	expect(scenes).toHaveLength(acts.length);
	for (const [i, scene] of scenes.entries()) {
		const act = acts[i]!;
		expect(
			act.startsWith(i + 1 + "　" + scene.name + "\n\n*" + scene.where + "*"),
		).toBe(true);
		const actual = act
			.split("\n")
			.filter((s) => s.startsWith("（") || s.includes("**　「"))
			.map((s) => s.replace(/　\*（間）\*$/, ""));
		const expected = [];
		for (const { stage, who, text } of said.filter(
			(line) => line.scene === i,
		)) {
			if (stage) expected.push("（" + stage + "）");
			const speaker = who === "冊子" ? "冊子を読む声" : who;
			expected.push("**" + speaker + "**　「" + text + "」");
		}
		expected.push("（" + scene.last + "）");
		expect(actual).toEqual(expected);
	}
});

test("全行から出典をたどれ、各場の配役がそろっている", async () => {
	const notes = await Bun.file(
		new URL("../spec/.archived/theater-chianan-2026-12-31.md", import.meta.url),
	).text();
	const sources = new Set(
		[...notes.matchAll(/^\|([A-Z])\|/gm)].map((m) => m[1]),
	);
	expect(said).toHaveLength(146);
	expect(new Set(said.map((line) => line.id)).size).toBe(said.length);
	const missing = said.filter(
		({ source }) => !source || [...source].some((key) => !sources.has(key)),
	);
	expect(missing).toEqual([]);
	expect(new Set(scenes.flatMap((scene) => scene.players))).toEqual(
		new Set(Object.keys(cast)),
	);
});

test("冒頭の問いを陳情書の同じ声で再び聞き、最後の言葉は八田の碑文", () => {
	const petition = said.filter((line) => line.scene === 7);
	const words = ({ who, text, source }: Script["said"][number]) => [
		who,
		text,
		source,
	];
	expect(petition.slice(6, 8).map(words)).toEqual(said.slice(0, 2).map(words));
	expect(petition[8]?.who).toBe("陳油");
	const column = said.filter((line) => line.scene === 8);
	expect(words(column[11]!)).toEqual(
		words(said.find((line) => line.scene === 4)!),
	);
	expect(column[12]).toMatchObject({ who: "楊深江", source: "B" });
	expect(said.at(-1)).toMatchObject({ who: "八田", source: "I" });
});

test("駅での問答と報告書を分け、八田の反論を創作しない", () => {
	const review = said.filter((line) => line.scene === 3);
	expect(
		review.filter((line) => line.who === "八田").map((line) => line.text),
	).toEqual([said.find((line) => line.id === "2-11")!.text]);
	expect(review[9]).toMatchObject({ who: "ジャスチン", source: "H" });
	expect(review[10]!.stage).toContain("報告書");
	expect(review[12]!.text).toContain("鉄筋コンクリート");
	expect(review[16]!.text).toContain("文面は、わかっていません");
});

test("二人の提案は語りで伝え、碑文の後に最初の問いを返す楊の顔へ戻る", () => {
	const column = said.filter((line) => line.scene === 8);
	expect(column[12]!.after).toBeGreaterThanOrEqual(3);
	expect(column.slice(16).map((line) => [line.who, line.source])).toEqual([
		["語り", "D"],
		["語り", "D"],
		["語り", "D"],
	]);
	expect(column[17]!.text).toContain("小組合");
	expect(column[18]!.text).toContain("いつ、どの畑に");
	const end = scenes.at(-1)!;
	expect(end.players).toContain("yang");
	expect(end.last).toMatch(
		/1920年.*1930年.*1931年.*陳の記事.*楊.*返事を待つ顔/,
	);
});

type Beat = {
	id: string;
	key: number;
	scene: number;
	begin: number;
	from: number;
	to: number;
	end: number;
};
type Cut = {
	key: number;
	place: string;
	mode: string;
	at: number;
	to: number;
};
type Sound = { file: URL; at: number; long?: number; music?: boolean };
const { cuts, shotAt } = await readPart<{
	cuts: Cut[];
	shotAt: (t: number) => Cut;
}>("works/chianan/cuts.json");
const { beats, cue, here, duration, fps } = await readPart<{
	beats: Beat[];
	cue: (key: number) => Beat;
	here: (t: number) => Beat;
	duration: number;
	fps: number;
}>("works/chianan/timing.json");
const { sounds } = await readPart<{ sounds: Sound[] }>(
	"works/chianan/sound.json",
);

test("0秒から5秒までの共通ポスターに一覧の撮影時刻が入り、陳情書から第一声が始まる", async () => {
	const { episode } = await readPart<{ episode: { titleAt: number } }>(
		"works/chianan/episode.json",
	);
	expect(announced.main).toBe("二つの署名");
	expect(announced.lead).toBe("八田與一と嘉南大圳");
	expect(title).toBe(announced.main + "　" + announced.lead);
	expect(episode.titleAt).toBe(2.6);
	for (const at of [0, episode.titleAt, 5 - 1 / fps]) {
		expect(shotAt(at)).toMatchObject({
			place: "o",
			mode: "title",
			at: 0,
			to: 5,
		});
	}
	expect(shotAt(5)).toMatchObject({ place: "d", mode: "drop" });
	expect(cue(101).from).toBeGreaterThan(5);
	expect(shotAt(cue(101).from)).toBe(shotAt(5));
});

test("146行の原文と話者、収録済みの長さ、字幕の出入りを照合する", async () => {
	const { lines } = await readPart<{ lines: SpokenLine[] }>(
		"works/chianan/voices.json",
	);
	const lengths: Record<string, { seconds: number }> = await Bun.file(
		new URL("../works/chianan/lengths.json", import.meta.url),
	).json();
	const { episode } = await readPart<{
		episode: {
			title: string;
			scenes: {
				name: string;
				lines: { who: string; text: string; from: number; to: number }[];
			}[];
		};
	}>("works/chianan/episode.json");
	expect(episode.title).toBe(title);
	expect(episode.scenes.map((s) => s.name)).toEqual(scenes.map((s) => s.name));
	const captions = episode.scenes.flatMap((scene) => scene.lines);
	expect(Object.keys(lengths)).toEqual(said.map((line) => line.id));
	expect(beats.map((line) => line.id)).toEqual(said.map((line) => line.id));
	expect(lines).toHaveLength(said.length);
	expect(captions).toHaveLength(said.length);
	for (const [i, b] of beats.entries()) {
		const { who, text, id } = said[i]!;
		expect(lines[i]).toMatchObject({ id, who, text });
		expect(captions[i]).toEqual({
			who: who === "冊子" ? "冊子を読む声" : who,
			text,
			from: b.from,
			to: b.to,
		});
		const recorded = secondsOfMp3(await Bun.file(lines[i]!.file).bytes()) ?? 0;
		expect(lengths[id]!.seconds).toBeGreaterThan(0);
		expect(recorded).toBeGreaterThanOrEqual(lengths[id]!.seconds - 0.03);
		expect(b.to - b.from).toBeCloseTo(lengths[id]!.seconds, 5);
		expect(here(b.from).id).toBe(id);
		if (i) {
			const prev = beats[i - 1]!;
			expect(b.begin).toBe(prev.end);
			expect(b.from - prev.to).toBeGreaterThanOrEqual(
				b.scene === prev.scene ? 0 : 1,
			);
		}
	}
});

test("最初から終わりまでカットが途切れず、直接飛んでも該当の絵が出る", () => {
	expect(fps).toBe(24);
	expect(cuts[0]!.at).toBe(0);
	expect(cuts.at(-1)!.to).toBe(duration);
	for (const [i, c] of cuts.entries()) {
		if (i) expect(c.at).toBe(cuts[i - 1]!.to);
		expect(c.to - c.at).toBeGreaterThan(1 / fps);
		expect(shotAt(c.at)).toBe(c);
		expect(shotAt(c.to - 1 / fps)).toBe(c);
	}
	expect(shotAt(cue(102).from).mode).toBe("ask");
	expect(shotAt(cue(808).from).mode).toBe("ask");
	expect(shotAt(cue(913).to + 3.5).mode).toBe("insist");
	expect(shotAt(cue(1008).to + 1).mode).toBe("names");
});

test("八田の回想と、村側から見た掘削の前後、楊の納付が順に読める", () => {
	const sequence = (...keys: number[]) =>
		cuts.filter((c) => keys.includes(c.key)).map((c) => `${c.place}:${c.mode}`);
	expect(sequence(401)).toEqual(sequence(211));
	expect(sequence(702)).toEqual(["s:whole"]);
	expect(sequence(709, 710, 711)).toEqual([
		"d:meeting",
		"p:meeting",
		"p:riverbank",
		"f:before",
		"f:furrow",
		"f:after",
	]);
	expect(shotAt(cue(711).end - 3).mode).toBe("after");
	expect(sequence(901, 902, 903)).toEqual(["d:three", "d:paid", "p:paid"]);
	expect(shotAt(cue(902).to)).toMatchObject({ place: "d", mode: "paid" });
	expect(shotAt(cue(903).from)).toMatchObject({ place: "p", mode: "paid" });
	expect(sequence(915, 916)).toEqual(["p:grant", "p:lastPage", "d:split"]);
});

test("爆発と掘削の三打は画に合い、通水の六秒が終わると同時に紙の音へ切り替わる", async () => {
	const effects = (name: string) =>
		sounds.filter((s) => s.file.pathname.endsWith("/" + name + ".mp3"));
	const boom = effects("dark-boom")[0]!;
	expect(boom.at).toBeCloseTo(cue(308).to + 0.16, 6);
	expect(shotAt(boom.at).mode).toBe("blast");
	const strikes = effects("hands-dig");
	expect(strikes).toHaveLength(3);
	for (const hit of strikes) expect(shotAt(hit.at).mode).toBe("furrow");
	const flow = effects("pipe-falls").at(-1)!;
	expect(shotAt(cue(714).from).mode).toBe("mouth");
	expect(shotAt(flow.at - 2).mode).toBe("open");
	expect(flow.long).toBeCloseTo(6, 6);
	const stop = flow.at + flow.long!;
	expect(stop).toBeCloseTo(cue(801).begin, 6);
	expect(shotAt(stop - 1 / fps).mode).toBe("open");
	expect(shotAt(stop).mode).toBe("notice");
	expect(effects("rubs-out").some((s) => s.at === stop)).toBe(true);
	expect(
		new Set(sounds.filter((s) => s.music).map((s) => s.file.href)).size,
	).toBe(9);
	for (const file of new Set(sounds.map((s) => s.file.href))) {
		expect(
			secondsOfMp3(await Bun.file(new URL(file)).bytes()) ?? 0,
		).toBeGreaterThan(0);
	}
});

test("実際の声の後も水路と署名、寄稿、楊を経て出典だけが残る", () => {
	expect(
		cuts.slice(-5).map((c) => [c.mode, Math.round((c.to - c.at) * fps)]),
	).toEqual([
		["ditch", 144],
		["two", 96],
		["third", 168],
		["ask", 96],
		["credit", 72],
	]);
	expect(cuts.at(-5)!.at).toBeGreaterThanOrEqual(beats.at(-1)!.to);
	expect(sounds.every((s) => s.at < duration - 3)).toBe(true);
});
