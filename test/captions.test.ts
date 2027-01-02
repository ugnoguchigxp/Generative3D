/** Where the rows end of what is said, as it is written over the picture (../film/caption.ts). */
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "bun:test";
import { drawDialogue, rowsOf, subtitleText } from "../film/caption";
import { spokenText } from "../scripts/play/captions";
import { recordSrt } from "../scripts/play/srt";

/** As wide as the letters are about, on a picture of 1920 by 1080. */
const wideOf = (text: string) =>
	[...text].reduce(
		(all, it) => all + (it.charCodeAt(0) <= 0x024f ? 26 : 47),
		0,
	);
const rows = (text: string, grown = 1) => rowsOf(text, wideOf, 1692 / grown);
const folder = join(import.meta.dir, "../scripts/play/tales");
type Tale = { scenes: { beats: { events: { text?: string }[] }[] }[] };
const tales = readdirSync(folder).filter((name) => name.endsWith(".json"));

test("the film records only the released part of a line", () => {
	const dataset: Record<string, string> = { dialogue: "record" };
	const context = {
		canvas: { dataset },
	} as unknown as CanvasRenderingContext2D;
	drawDialogue(context, "先に答えを言わない。", { reveal: -1 });
	expect(dataset.dialogueText).toBeUndefined();
	drawDialogue(context, "先に答えを言わない。", { reveal: 2 });
	expect(dataset.dialogueText).toBe("先に");
});

test("Japanese SRT follows visible changes, excluding glosses and credits", () => {
	const subtitles = recordSrt(24);
	const words = {
		who: "girl",
		text: "答えは、",
		gloss: { term: "答え", meaning: "注釈" },
	};
	const name = () => "花子";
	subtitles.see(0, "");
	subtitles.see(24, spokenText(words, name));
	subtitles.see(25, spokenText(words, name));
	subtitles.see(37, spokenText({ ...words, text: "答えは、\n六個。" }, name));
	subtitles.see(49, spokenText({ text: "出典", credit: true }, name));
	subtitles.see(72, subtitleText("おわり。", "語り"));
	expect(subtitles.finish(96)).toBe(
		[
			"1\r\n00:00:01,000 --> 00:00:01,542\r\n花子：答えは、\r\n",
			"2\r\n00:00:01,542 --> 00:00:02,042\r\n花子：答えは、\r\n六個。\r\n",
			"3\r\n00:00:03,000 --> 00:00:04,000\r\nおわり。\r\n",
		].join("\r\n"),
	);
});

test("a short line stays in one row, and a longer one is in two that end where one takes a breath", () => {
	expect(rows("はりがねは、ただの点です。")).toEqual([
		"はりがねは、ただの点です。",
	]);
	expect(
		rows(
			"オレンジ色のまるが、その銅。見やすいように、磁石は棒の形でかきます。",
		),
	).toEqual([
		"オレンジ色のまるが、その銅。",
		"見やすいように、磁石は棒の形でかきます。",
	]);
	expect(rows("一行目\n二行目")).toEqual(["一行目", "二行目"]);
	expect(rows("")).toEqual([]);
});

test("no reading is parted from its word, however small the picture is", () => {
	const verse =
		"八雲立つ、出雲八重垣、妻籠み（つまごみ）に、八重垣作る、その八重垣を。";
	for (const grown of [1, 1.3, 1.6, 2])
		expect(
			rows(verse, grown).filter((it) => it.includes("妻籠み（つまごみ）に、")),
		).toHaveLength(1);
});

test("what has no words is cut where a row is full, and none of it is lost", () => {
	const long = "W".repeat(200);
	expect(rows(long).join("")).toBe(long);
	for (const row of rows(long)) expect(wideOf(row)).toBeLessThanOrEqual(1692);
});

test.each(tales)(
	"%s: all that is said is in rows that fit, and none begins with a sign that belongs to the one before",
	async (name) => {
		const { scenes }: Tale = await Bun.file(join(folder, name)).json();
		const said = scenes.flatMap(({ beats }) =>
			beats.flatMap(({ events }) => events.flatMap(({ text }) => text ?? [])),
		);
		const bare = (text: string) => text.replaceAll(/\s/gu, "");
		for (const text of said)
			for (const grown of [1, 1.6]) {
				const all = rows(text, grown);
				expect(bare(all.join(""))).toBe(bare(text));
				expect(all.length).toBeLessThanOrEqual(grown === 1 ? 4 : 7);
				for (const row of all)
					expect(wideOf(row)).toBeLessThanOrEqual(1692 / grown);
				for (const row of all.slice(1))
					expect(row).not.toMatch(/^[、。！？!?ー」』）]/u);
			}
	},
);
