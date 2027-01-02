/** 声の行と置き場所。録るのは `bun scripts/sound/fill.ts works/not-one-step`、読みの照合は `voices.ts reads`。 */
import { join } from "node:path";
import { readOut } from "../../../src/player/reading";
import { tellReads } from "../../sound/reads";
import { clipOf } from "../../sound/score";
import { voices } from "../../sound/shelf";
import { readPart } from "../json/source";
import type { Reader, Script } from "./parts";

const { scenes } = await readPart<Script>("works/not-one-step/script.json");

const dictionary = {
	沈括: "しんかつ",
	海の音: "うみのおと",
	崖: "がけ",
	巻き貝: "まきがい",
	貝がら: "かいがら",
	貝: "かい",
	会う人: "あうひと",
	大地: "だいち",
	三百キロ: "さんびゃっきろ",
	一歩も: "いっぽも",
	平らな: "たいらな",
	土地: "とち",
	山に: "やまに",
	山で: "やまで",
	山です: "やまです",
	山ごと: "やまごと",
	山の: "やまの",
	灰が: "はいが",
	灰を: "はいを",
	降って: "ふって",
	丸い石: "まるいいし",
	上へ: "うえへ",
	上は: "うえは",
	"上。": "うえ。",
	"もっと、上です": "もっと、うえです",
	わたしの上の: "わたしのうえの",
	その上に: "そのうえに",
	石に: "いしに",
	石を: "いしを",
	石は: "いしは",
	その前の雨: "そのまえのあめ",
	前の雨: "まえのあめ",
	九百五十年: "きゅうひゃくごじゅうねん",
	一枚: "いちまい",
	三億年: "さんおくねん",
	五百十二メートル: "ごひゃくじゅうにめーとる",
	昔: "むかし",
	今では: "いまでは",
	今ある: "いまある",
	今ある氷: "いまある、こおり",
	陸: "りく",
	年ごとに: "としごとに",
	何年も: "なんねんも",
	泥: "どろ",
	物だ: "ものだ",
	犯人: "はんにん",
	遠さは: "とおさは",
	氷: "こおり",
	高い所: "たかいところ",
	の所: "のところ",
	浅い: "あさい",
	嵐: "あらし",
	小石: "こいし",
	平野の土: "へいやのつち",
	途中: "とちゅう",
	行ってしまった: "いってしまった",
	行ったんですか: "いったんですか",
	行っちゃい: "、いっちゃい",
	通っていた: "とおっていた",
	横から: "よこから",
	続き: "つづき",
	足もと: "あしもと",
	この人が: "このひとが",
	空に: "そらに",
	東: "ひがし",
};
const readers: Record<Reader, string> = {
	沈括: "man-calm",
};
export const work = join(import.meta.dir, "../../../works/not-one-step");
export const out = join(
	import.meta.dir,
	"../../../verification-reports/film/not-one-step",
);
export const lines = scenes.flatMap(({ lines }, s) =>
	lines.map(({ text, who }, i) => {
		const voice = voices[who ? readers[who] : "older-woman-warm"]!;
		const read = readOut(text, dictionary)
			.replace(/^……/g, "")
			.replace(/……。?$/, "。");
		const key = clipOf(read, { ...voice, pace: 1 });
		return {
			id: `${s + 1}-${i + 1}`,
			text,
			read,
			who: who ?? "貝",
			voice,
			key,
			file: join(work, "voices", key + ".mp3"),
		};
	}),
);
if (import.meta.main && process.argv[2] === "reads" && (await tellReads(lines)))
	process.exitCode = 1;
