/** 声の行と置き場所。録るのは `bun scripts/sound/fill.ts works/name-tags`、読みの照合は `voices.ts reads`。 */
import { join } from "node:path";
import { readOut } from "../../../src/player/reading";
import { tellReads } from "../../sound/reads";
import { clipOf } from "../../sound/score";
import { voices } from "../../sound/shelf";
import { readPart } from "../json/source";
import type { Reader, Script } from "./parts";

const { scenes } = await readPart<Script>("works/name-tags/script.json");

const dictionary = {
	"1981年": "千九百八十一年",
	幕の向こう: "まくのむこう",
	幕: "まく",
	名札: "なふだ",
	札: "ふだ",
	一番上: "いちばん上",
	一番に: "いちばんに",
	何と: "なんと",
	何も: "なにも",
	何を: "なにを",
	何でも: "なんでも",
	何が: "なにが",
	何か: "なにか",
	暇: "ひま",
	職人: "しょくにん",
	盤: "ばん",
	市場: "いちば",
	焼き菓子: "やきがし",
	傘: "かさ",
	一人: "ひとり",
	九十二: "きゅうじゅうに",
	せんさく好き: "せんさくずき",
	善い人: "よいひと",
	正しくは解けない: "ただしくは、とけない",
};
const readers: Record<Reader, string> = {
	町の悪口: "man-rough",
	ソクラテス: "older-man-kind",
	聖書: "older-woman-warm",
};
export const work = join(import.meta.dir, "../../../works/name-tags");
export const out = join(
	import.meta.dir,
	"../../../verification-reports/film/name-tags",
);
export const lines = scenes.flatMap(({ lines }, s) =>
	lines.map(({ text, who }, i) => {
		const voice = voices[who ? readers[who] : "young-woman-calm"]!;
		const read = readOut(text, dictionary)
			.replace(/^……/, "")
			.replaceAll("』『", "』、『")
			.replace(/[『』]/g, "")
			.replaceAll("　", "");
		const key = clipOf(read, { ...voice, pace: 1 });
		return {
			id: `${s + 1}-${i + 1}`,
			text,
			read,
			who: who ?? "語り",
			voice,
			key,
			file: join(work, "voices", key + ".mp3"),
		};
	}),
);
if (import.meta.main && process.argv[2] === "reads" && (await tellReads(lines)))
	process.exitCode = 1;
