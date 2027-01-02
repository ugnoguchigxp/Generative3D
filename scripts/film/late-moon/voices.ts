/** 声の行と置き場所。録るのは `bun scripts/sound/fill.ts works/late-moon`、読みの照合は `voices.ts reads`。 */
import { join } from "node:path";
import { readOut } from "../../../src/player/reading";
import { tellReads } from "../../sound/reads";
import { clipOf } from "../../sound/score";
import { voices } from "../../sound/shelf";
import { readPart } from "../json/source";
import type { Reader, Script } from "./parts";

const { scenes } = await readPart<Script>("works/late-moon/script.json");

const dictionary = {
	"コン、の間": "コン、のあいだ",
	"間が、のびた": "あいだが、のびた",
	間がのびる: "あいだがのびる",
	四十六分ぶん: "よんじゅうろっぷんぶん",
	一つ: "ひとつ",
	二つ: "ふたつ",
	三つ: "みっつ",
	四つ目: "よっつめ",
	四つ: "よっつ",
	二人: "ふたり",
	二通り: "ふたとおり",
	二倍か三倍: "にばいかさんばい",
	八年ぶん: "はちねんぶん",
	"三、二、一": "さん、に、いち",
	二十八分: "にじゅうはっぷん",
	五時二十七分: "ごじ、にじゅうななふん",
	五時三十七分: "ごじ、さんじゅうななふん",
	五時三十六分: "ごじ、さんじゅうろっぷん",
	四時五十分: "よじ、ごじゅっぷん",
	二十七分: "にじゅうななふん",
	三十五分: "さんじゅうごふん",
	三十七分: "さんじゅうななふん",
	四十六分: "よんじゅうろっぷん",
	十一分: "じゅういっぷん",
	二十分早: "にじゅっぷんはや",
	十分早: "じゅっぷんはや",
	十分遅: "じゅっぷんおく",
	十分: "じゅっぷん",
	百五十キロ: "ひゃくごじゅっきろ",
	九分: "きゅうふん",
	何分: "なんぷん",
	十秒: "じゅうびょう",
	三秒: "さんびょう",
	十八時間半: "じゅうはちじかんはん",
	一日と: "いちにちと",
	一周: "いっしゅう",
	四十周: "よんじゅっしゅう",
	五十三周: "ごじゅうさんしゅう",
	一週間後: "いっしゅうかんご",
	十一月十六日: "じゅういちがつ、じゅうろくにち",
	十一月九日: "じゅういちがつ、ここのか",
	十一月: "じゅういちがつ",
	八月: "はちがつ",
	九月: "くがつ",
	五日後: "いつかご",
	次の年: "つぎのとし",
	一瞬: "いっしゅん",
	内側: "うちがわ",
	東の島: "ひがしの島",
	東か: "ひがしか",
	今度: "こんど",
	影の外: "かげのそと",
	外: "そと",
	早足: "はやあし",
	玉: "たま",
	青い側: "あおいがわ",
	赤い側: "あかいがわ",
	いた所: "いたところ",
	前もって: "まえもって",
	世を去った: "よをさった",
	日の光: "ひのひかり",
	// 初めの収録で、音が抜けたり、助詞に取り違えられたりした所。
	"天文学者の、カッシーニ": "天文学者のカッシーニ",
	三十七分の前後に見え: "さんじゅうななふんのぜんごに、みえ",
	どの月も: "どの、つきも",
	予想からはずれて: "予想から、はずれて",
	木星のそばでは: "もくせいのそばでは",
	ほかの三つの月は: "ほかの、みっつの、つきは",
	あの日の木星: "あのひの、もくせい",
	着いているころ: "ついているころ",
};
const readers: Record<Reader, string> = {
	カッシーニ: "man-calm",
	レーマー: "young-man-serious",
};
export const work = join(import.meta.dir, "../../../works/late-moon");
export const out = join(
	import.meta.dir,
	"../../../verification-reports/film/late-moon",
);
export const lines = scenes.flatMap(({ lines }, s) =>
	lines.map(({ text, who }, i) => {
		const voice = voices[who ? readers[who] : "young-woman-calm"]!;
		const read = readOut(text, dictionary)
			.replace(/^……|　/g, "")
			.replace(/……$/, "。");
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
