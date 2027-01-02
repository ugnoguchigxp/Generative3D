/** 声の行と置き場所。録るのは `bun scripts/sound/fill.ts works/ibn-al-nafis`、読みの照合は `voices.ts reads`。 */
import { join } from "node:path";
import { readOut } from "../../../src/player/reading";
import { tellReads } from "../../sound/reads";
import { clipOf } from "../../sound/score";
import { voices } from "../../sound/shelf";
import { readPart } from "../json/source";
import type { Reader, Script } from "./parts";

const { scenes } = await readPart<Script>("works/ibn-al-nafis/script.json");

// 読みが割れる語だけ。かなに開きすぎると、「血は」が「ちわ」、「二本の管」が「日本の」に聞こえる。
const dictionary = {
	"1924年": "千九百二十四年",
	二本の管: "二本の、くだ",
	管: "くだ",
	札: "ふだ",
	何も: "なにも",
	何ごと: "なにごと",
	入口: "入り口",
	外がわ: "そとがわ",
	の外へ: "の、そとへ",
	外へ出た: "そとへ出た",
	心臓を開いて: "心臓を、ひらいて",
	開けて見る: "あけてみる",
	"開けて、見てみる": "あけて、見てみる",
	直す所: "なおすところ",
	膜: "まく",
	一つを開きます: "ひとつを、ひらきます",
	今の模型: "いまの模型",
	血は肺を: "血は、肺を",
	輪のように: "わのように",
};
const readers: Record<Reader, string> = {
	"イブン・ナフィース": "man-calm",
	ガレノス: "man-commanding",
	ハーヴィー: "older-man-sharp",
	マルピーギ: "young-man-serious",
};
export const work = join(import.meta.dir, "../../../works/ibn-al-nafis");
export const out = join(
	import.meta.dir,
	"../../../verification-reports/film/ibn-al-nafis",
);
export const lines = scenes.flatMap(({ lines }, s) =>
	lines.map(({ text, who }, i) => {
		const voice = voices[who ? readers[who] : "young-woman-calm"]!;
		const read = readOut(text, dictionary)
			.replace(/^……/, "")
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
