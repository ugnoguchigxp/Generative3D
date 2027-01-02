/** 声の行と置き場所。録るのは `bun scripts/sound/fill.ts works/guest-star`、読みの照合は `voices.ts reads`。 */
import { join } from "node:path";
import { readOut } from "../../../src/player/reading";
import { tellReads } from "../../sound/reads";
import { clipOf } from "../../sound/score";
import { voices } from "../../sound/shelf";
import { readPart } from "../json/source";
import type { Reader, Script } from "./parts";

const { scenes } = await readPart<Script>("works/guest-star/script.json");

const dictionary = {
	都には: "みやこには",
	客星: "きゃくせい",
	天関: "てんかん",
	南東: "なんとう",
	超新星: "ちょうしんせい",
	昼の空: "ひるのそら",
	毎晩空を: "まいばん、そらを",
	"『かに星雲』と": "『かにせいうん』と",
	望遠鏡: "ぼうえんきょう",
	電波: "でんぱ",
	オールトとメイオールは: "オールトと、メイ・オールは",
	昼に: "ひるに",
	金星: "きんせい",
	占った: "うらなった",
	占い: "うらない",
	札: "ふだ",
	芯: "しん",
	二枚: "にまい",
	四枚: "よんまい",
	一枚だけ: "いちまいだけ",
	一歩: "いっぽ",
	一回: "いっかい",
	一つ: "ひとつ",
	二つ: "ふたつ",
	二十三日: "にじゅうさんにち",
	二十九年: "にじゅうきゅうねん",
	二十六年: "にじゅうろくねん",
	十一年半: "じゅういちねんはん",
	八十四年も: "はちじゅうよねんも",
	九百年前: "きゅうひゃくねんまえ",
	九百年: "きゅうひゃくねん",
	"九百年、見て": "きゅうひゃくねん、みて",
	一年と: "いちねんと",
	九か月: "きゅうかげつ",
	一秒に: "いちびょうに",
	三十回: "さんじゅっかい",
	"1054年": "せんごじゅうよねん",
	"1968年": "せんきゅうひゃくろくじゅうはちねん",
	何を: "なにを",
	何と: "なんと",
	何か: "なにか",
	外へ: "そとへ",
	外がわ: "そとがわ",
	外に: "そとに",
	内がわ: "うちがわ",
	反対がわ: "はんたいがわ",
	今も: "いまも",
	今へ: "いまへ",
	今は: "いまは",
	行って: "いって",
	行くんでしょう: "いくんでしょう",
	行きません: "いきません",
	行ったのか: "いったのか",
	そこにいた星: "そこにいたほし",
	ひろがり方: "ひろがりかた",
	前の年: "まえのとし",
	年は: "としは",
	年を: "としを",
	年の: "としの",
	その年: "そのとし",
	旗: "はた",
	数: "かず",
};
const readers: Record<Reader, string> = {
	記録: "man-calm",
	楊惟徳: "older-man-kind",
	ハッブル: "man-commanding",
	ダイフェンダク: "man-soft",
	オールト: "young-man-serious",
	メイオールとオールト: "young-man-serious",
};
/** 字幕の読点は、目で切れ目を追うための物で、声には多すぎる。八文字に満たない切れ目を、つなげて読む。 */
export function flowing(text: string) {
	let since = 0;
	return Array.from(text, (sign) => {
		if (/[。？！…]/.test(sign)) since = 0;
		else if (sign === "、") {
			if (since < 8) return "";
			since = 0;
		} else since++;
		return sign;
	}).join("");
}
export const work = join(import.meta.dir, "../../../works/guest-star");
export const out = join(
	import.meta.dir,
	"../../../verification-reports/film/guest-star",
);
export const lines = scenes.flatMap(({ lines }, s) =>
	lines.map(({ text, who }, i) => {
		const voice = voices[who ? readers[who] : "young-woman-calm"]!;
		const read = readOut(flowing(text), dictionary)
			.replace(/^……/, "")
			.replaceAll("……", "")
			.replace(/^『(.+)』。/, "$1。")
			.replace(/[『』]/g, "");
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
