import { expect, test } from "bun:test";
import tale from "./fixtures/peach-house.json" with { type: "json" };
import { compared, revisedReadings } from "../scripts/sound/rerecord";
import { writtenIn } from "../scripts/sound/written";
import { form } from "../src/play";

const text = "乳母が館へ。";
function story() {
	const work = form.parse(tale);
	work.sound = { ...work.sound, dictionary: { 館: "かん" } };
	const lines = work.scenes.flatMap(({ beats }) =>
		beats.flatMap(({ events }) => events.filter((it) => it.do === "say")),
	);
	for (const line of lines.slice(0, 3)) {
		line.who = lines[0]!.who;
		line.text = text;
		line.voice = { after: 0.5, loud: -3 };
	}
	lines[2]!.voice!.read = "めのとがやかたへ。";
	lines[3]!.text = "図書館の館長。";
	lines[3]!.voice = undefined;
	const heard = writtenIn(work, { steps: {}, wet: [] });
	return { work, heard, first: lines[0]!.id, second: lines[1]!.id };
}

test("a preview lists every affected event, preserving subtitles, other readings and the original script", () => {
	const { work, heard, first, second } = story();
	const original = structuredClone(work);
	const patch = { dictionary: { 乳母: "うば" } };
	const revised = revisedReadings(work, heard, patch);
	expect(work).toEqual(original);
	expect(revised.changed).toEqual(
		[first, second].map((id) => ({
			id,
			text,
			before: "乳母がかんへ。",
			read: "うばがかんへ。",
		})),
	);
	expect(revised.work.scenes).toEqual(original.scenes);
	expect(revised.work.sound?.dictionary).toEqual({ 館: "かん", 乳母: "うば" });
	const fresh = revised.after.filter(
		(it) => !revised.before.some((old) => old.name === it.name),
	);
	expect(fresh).toMatchObject([
		{ read: "うばがかんへ。", events: [first, second] },
	]);
	expect(revisedReadings(revised.work, heard, patch).changed).toEqual([]);
});

test("one occurrence can override the dictionary and an older score without changing timing or volume", () => {
	const { work, heard, first, second } = story();
	const old = { ...heard, readings: { [text]: "めのとがかんへ。" } };
	expect(
		revisedReadings(work, old, { dictionary: { 乳母: "うば" } }).changed,
	).toEqual([]);
	const read = "うばがやかたへ。";
	const revised = revisedReadings(work, old, { lines: { [second]: read } });
	expect(revised.changed).toEqual([
		{ id: second, text, before: old.readings[text], read },
	]);
	expect(revised.after.find((it) => it.events.includes(first))?.read).toBe(
		old.readings[text],
	);
	const event = revised.work.scenes
		.flatMap(({ beats }) => beats.flatMap(({ events }) => events))
		.find((it) => it.id === second);
	expect(event).toMatchObject({ text, voice: { read, after: 0.5, loud: -3 } });
});

test("an invalid correction cannot be applied together with a valid one", () => {
	const { work, heard, first } = story();
	for (const patch of [
		{ lines: { missing: "よみ" } },
		{ lines: { [first]: "   " } },
		{ lines: { [first]: "あ".repeat(151) } },
		{ lines: { [first]: "……" } },
		{ text: "変えた字幕" },
	]) {
		expect(() =>
			revisedReadings(work, heard, { dictionary: { 乳母: "うば" }, ...patch }),
		).toThrow();
	}
});

test("a successful change cannot hide a word inside a compound or an edit to a song", () => {
	const { work, heard, first } = story();
	expect(() =>
		revisedReadings(work, heard, {
			dictionary: { 乳母: "うば", 図書: "としょ" },
		}),
	).toThrow("「図書」");
	const sung = { [text]: { clip: "song", from: 0, to: 2 } };
	expect(() =>
		revisedReadings(
			work,
			{ ...heard, sung },
			{ lines: { [first]: "うばがやかたへ。" } },
		),
	).toThrow("読み上げの対象外");
});

test("a trial is only called better if what was wrong is gone", () => {
	expect(compared(["…の[か → そ]らの…"], [])).toBe("良くなった");
	expect(compared(["…の[か → そ]らの…"], ["…の[か → そ]らの…"])).toBe(
		"直っていない",
	);
	expect(compared([], ["…の[か → ]らの…"])).toBe("直っていない");
	expect(compared([], [])).toBe("前から指摘なし");
});
