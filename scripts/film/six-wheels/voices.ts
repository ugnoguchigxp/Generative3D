/** 声の行と置き場所。録るのは `bun scripts/sound/fill.ts works/six-wheels`、読みの照合は `voices.ts reads`。 */
import { join } from "node:path";
import { readOut } from "../../../src/player/reading";
import { tellReads } from "../../sound/reads";
import { clipOf } from "../../sound/score";
import { voices } from "../../sound/shelf";
import { readPart } from "../json/source";
import type { Script } from "./parts";

const { scenes } = await readPart<Script>("works/six-wheels/script.json");

const dictionary = {
	六つとも: "むっつとも",
	六つそれぞれ: "むっつそれぞれ",
	六つです: "むっつです",
	車輪が六つ: "しゃりんが、むっつ",
	車輪一つ: "しゃりん、ひとつ",
	二本折れて: "にほん、おれて",
	十本折れて: "じゅっぽん、おれて",
	二つ: "ふたつ",
	三つ: "みっつ",
	五つ: "いつつ",
	一つ: "ひとつ",
	一人: "ひとり",
	一枚: "いちまい",
	一本: "いっぽん",
	二本: "にほん",
	三本: "さんぼん",
	十本: "じゅっぽん",
	十九本: "じゅうきゅうほん",
	十三人: "じゅうさんにん",
	二年目: "にねんめ",
	二か月: "にかげつ",
	四か月: "よんかげつ",
	二月: "にがつ",
	三月: "さんがつ",
	四月: "しがつ",
	三日後: "みっかご",
	一年半: "いちねんはん",
	二十キロ: "にじゅっキロ",
	四キロ半: "よんキロはん",
	あと四キロ: "あとよんキロ",
	五メートル: "ごメートル",
	二十メートル: "にじゅうメートル",
	三メートル三十四センチ: "さんメートルさんじゅうよんセンチ",
	一秒に四センチ: "いちびょうによんセンチ",
	十あったのが九ほどに: "じゅうあったのが、きゅうほどに",
	"463日目": "よんひゃくろくじゅうさんにちめ",
	"2012年": "にせんじゅうにねん",
	"2014年": "にせんじゅうよねん",
	"2017年": "にせんじゅうななねん",
	"2021年": "にせんにじゅういちねん",
	"2026年": "にせんにじゅうろくねん",
	傷んで: "いたんで",
	傷む: "いたむ",
	傷: "きず",
	骨: "ほね",
	腕: "うで",
	皮: "かわ",
	段: "だん",
	首の上: "くびのうえ",
	背中: "せなか",
	仲間: "なかま",
	何が: "なにが",
	何度も: "なんども",
	行く方: "いくほう",
	行って: "いって",
	石の道の方: "いしのみちのほう",
	開けて: "あけて",
	降りた: "おりた",
	探査車が降りた所では: "たんさしゃが、おりた所では",
	運悪く: "うんわるく",
	番: "ばん",
	車輪の皮: "しゃりんのかわ",
	破れていません: "やぶれていません",
	ななめ上へ: "ななめうえへ",
	平らな道: "たいらなみち",
};
const voice = voices["young-woman-calm"]!;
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
export const work = join(import.meta.dir, "../../../works/six-wheels");
export const out = join(
	import.meta.dir,
	"../../../verification-reports/film/six-wheels",
);
export const lines = scenes.flatMap(({ lines }, s) =>
	lines.map(({ text }, i) => {
		const read = readOut(flowing(text), dictionary)
			.replace(/^……/, "")
			.replace(/……$/, "。")
			.replaceAll("……", "。")
			.replaceAll("。。", "。")
			.replace(/^『(.+)』$/, "$1。")
			.replace(/[『』]/g, "");
		const key = clipOf(read, { ...voice, pace: 1 });
		return {
			id: `${s + 1}-${i + 1}`,
			text,
			read,
			who: "語り",
			voice,
			key,
			file: join(work, "voices", key + ".mp3"),
		};
	}),
);
if (import.meta.main && process.argv[2] === "reads" && (await tellReads(lines)))
	process.exitCode = 1;
