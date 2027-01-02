/** What a voice reads out of what is written: the screen goes on showing what is written. */
import { expect, test } from "bun:test";
import tale from "./fixtures/peach-house.json" with { type: "json" };
import { saidIn } from "../scripts/sound/score";
import { writtenIn } from "../scripts/sound/written";
import { form } from "../src/play";
import { readOut } from "../src/player/reading";
import { linesOf } from "../src/player/track";

test("a number that is written sign by sign is read as one number", () => {
	for (const [text, read] of [
		["一八八二年。", "1882年。"],
		["十五年後の、二〇二一年六月。", "十五年後の、2021年六月。"],
		["あと三〇分。", "あと30分。"],
	] as const)
		expect(readOut(text)).toBe(read);
});

test("what may be no such number is read as it is written", () => {
	for (const text of [
		"七十年です。",
		"千八百八十二年。",
		"二三人、来た。",
		"一、二、三。",
		"〇〇さん。",
		"1882年。",
	])
		expect(readOut(text)).toBe(text);
});

test("the shared dictionary reads whole words, including at the edges of a line", () => {
	expect(readOut("館を出て、巨人の館へ。夏至に日時計を録って。館")).toBe(
		"やかたを出て、巨人のやかたへ。げしにひどけいをとって。やかた",
	);
	const text = "自然館や博物館、図書館の館長と館内を歩き、旅館で泊まる。";
	expect(readOut(text)).toBe(text);
	expect(readOut(text, { 館: "かん" })).toBe(text);
});

test("a work overrides shared words and can name a longer phrase without replacing a reading twice", () => {
	const dictionary = {
		館: "かん",
		館の主: "やかたのあるじ",
		北館: "きたかん",
		星: "館",
		"A+B": "えーぷらすびー",
	};
	expect(readOut("北館と館。館の主は星。夏至のA+B。", dictionary)).toBe(
		"きたかんとかん。やかたのあるじは館。げしのえーぷらすびー。",
	);
	expect(readOut("星の館")).toBe("星のやかた");
});

test("a line overrides both dictionaries even when its words recur, and a dictionary edit changes only the affected recording", () => {
	const work = form.parse(tale);
	const text = "館に日時計。";
	const [first, second, third] = work.scenes.flatMap(({ beats }) =>
		beats.flatMap(({ events }) => events.filter((it) => it.do === "say")),
	);
	first!.text = second!.text = third!.text = text;
	second!.who = third!.who = first!.who;
	first!.voice = third!.voice = undefined;
	second!.voice = { read: "一八八二年の館に日時計。" };
	work.sound = { ...work.sound, dictionary: { 館: "かん" } };
	const score = writtenIn(work, { steps: {}, wet: [] });
	const recordings = () => saidIn(work, score).filter((it) => it.text === text);
	const before = recordings();
	expect(before).toMatchObject([
		{ read: "かんにひどけい。", events: [first!.id, third!.id] },
		{ read: "1882年の館に日時計。", events: [second!.id] },
	]);
	expect(
		linesOf(work)
			.filter((it) => it.text === text)
			.map((it) => it.asked.read),
	).toEqual([before[0]!.read, before[1]!.read, before[0]!.read]);
	delete work.sound.dictionary;
	const after = recordings();
	expect(after[0]!.read).toBe("やかたにひどけい。");
	expect(after[0]!.clip).not.toBe(before[0]!.clip);
	expect(after[1]).toEqual(before[1]!);
	const legacy = saidIn(work, { ...score, readings: { [text]: "古い館。" } });
	expect(legacy.filter((it) => it.text === text).map((it) => it.read)).toEqual([
		"古い館。",
		"1882年の館に日時計。",
	]);
});

test("empty entries and readings that grow beyond the voice limit are rejected before recording", () => {
	const work = form.parse(tale);
	for (const dictionary of [
		{ "": "あ" },
		{ " 館": "あ" },
		{ 館: "  " },
		{ 館: "、" },
	])
		expect(form.safeParse({ ...work, sound: { dictionary } }).success).toBe(
			false,
		);
	const line = work.scenes
		.flatMap(({ beats }) => beats.flatMap(({ events }) => events))
		.find((it) => it.do === "narrate")!;
	line.text = "館、館";
	line.voice = undefined;
	work.sound = { ...work.sound, dictionary: { 館: "あ".repeat(75) } };
	expect(() => form.parse(work)).toThrow(/150文字/);
	line.voice = { read: "やかた、やかた" };
	expect(form.parse(work)).toEqual(work);
});

test("a line is shown as it is written and said as it is read, whichever way it is asked for", () => {
	const work = form.parse(tale);
	const [first, second] = work.scenes
		.flatMap(({ beats }) => beats.flatMap(({ events }) => events))
		.filter((it) => it.do === "say");
	first!.text = "一八八二年の桃。";
	first!.voice = undefined;
	second!.text = "金の桃。";
	second!.voice = { read: "一九五〇年の、きんの桃。" };
	const lines = linesOf(work);
	const said = saidIn(work, writtenIn(work, { steps: {}, wet: [] }));
	for (const [text, read] of [
		["一八八二年の桃。", "1882年の桃。"],
		["金の桃。", "1950年の、きんの桃。"],
	] as const) {
		expect(lines.find((it) => it.text === text)?.asked.read).toBe(read);
		expect(said.find((it) => it.text === text)?.read).toBe(read);
	}
});
