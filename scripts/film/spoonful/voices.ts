import { join } from "node:path";
import { readOut } from "../../../src/player/reading";
import { tellReads } from "../../sound/reads";
import { clipOf } from "../../sound/score";
import { voices } from "../../sound/shelf";
import { readPart } from "../json/source";
import type { RoleName as Role, Script } from "./parts";

const { scenes } = await readPart<Script>("works/spoonful/script.json");

/** 字幕は変えずに、読みだけを決める。 */
const dictionary: Record<string, string> = {
	まっさい中: "まっさいちゅう",
	光らない: "ひからない",
	薬のない四ひき: "くすりの、ない、よんひき",
	薬は効いていた: "くすりは、きいていた",
	びんの中: "びんの、なか",
	十三年と半年前: "じゅうさんねんと、はんとしまえ",
	大さじ一杯: "おおさじいっぱい",
	四十一度: "よんじゅういちど",
	四週間: "よんしゅうかん",
	二週間: "にしゅうかん",
	一週間: "いっしゅうかん",
	四時間: "よじかん",
	右の四ひき: "みぎの、よんひき",
	四ひき: "よんひき",
	八ひき: "はっぴき",
	十ぱい: "じゅっぱい",
	一人分: "ひとりぶん",
	もう一人: "もうひとり",
	六人: "ろくにん",
	何人: "なんにん",
	何日: "なんにち",
	五日で: "いつかで",
	三月十五日: "さんがつ、じゅうごにち",
	三月二十五日: "さんがつ、にじゅうごにち",
	一日: "いちにち",
	一年: "いちねん",
	三年後: "さんねんご",
	十年あまり: "じゅうねんあまり",
	五十七年: "ごじゅうななねん",
	九十歳: "きゅうじゅっさい",
	十倍: "じゅうばい",
	二回: "にかい",
	粒: "つぶ",
	管の先: "くだのさき",
	汁: "しる",
	まざり物: "まざりもの",
	生えた: "はえた",
	青いカビ: "あおい、かび",
	カビ: "かび",
	ばい菌: "ばいきん",
	人の体: "ひとのからだ",
	重い病気の人: "おもい、びょうきのひと",
	上へ: "うえへ",
	上に: "うえに",
	下の水: "したの、みず",
	次の日: "つぎのひ",
	この水: "このみず",
	亡くなった: "なくなった",
	亡くなって: "なくなって",
	毒: "どく",
	"……お、お先に": "お、おさきに",
	お先に: "おさきに",
	"あとは、たの": "あとは、たのっ",
	"どう……": "どうっ",
	行ってきまーす: "いってきまあす",
	行ってらっしゃーい: "いってらっしゃあい",
	こわれるー: "こわれるう",
	にげろー: "にげろお",
	もどれー: "もどれえ",
	好きー: "すきい",
	やったよー: "やったよお",
};
/** 一人なら一つ、大ぜいなら、同じ言葉をその人数の声で。先頭の声の長さで時刻を決める。 */
const who: Record<Role, readonly string[]> = {
	ツブ: ["boy-thoughtful"],
	ツブの語り: ["boy-thoughtful"],
	リン: ["girl-bright"],
	先輩の粒: ["man-rough"],
	先輩の粒たち: ["man-rough", "older-man-kind", "older-woman-sharp"],
	新しい粒たち: ["boy-adventurous", "girl-gentle"],
	吸い上げられた粒たち: ["girl-gentle", "boy-adventurous"],
	仲間たち: ["boy-adventurous", "girl-gentle", "young-woman-bright"],
	ツブとリン: ["boy-thoughtful", "girl-bright"],
	みんな: ["boy-thoughtful", "girl-bright", "boy-adventurous", "girl-gentle"],
	ヒートリー: ["man-soft"],
	ヒートリーの日記: ["man-soft"],
	年上の医者: ["older-man-kind"],
};
export const out = join(
	import.meta.dir,
	"../../../verification-reports/film/spoonful",
);
export const lines = scenes.flatMap(({ lines }) =>
	lines.flatMap(({ id, text, voice: name }) =>
		who[name].map((of, i) => {
			const voice = voices[of]!;
			const read = readOut(text, dictionary).replace(/^……/, "");
			return {
				/** 大ぜいの、二人目からは「場面-何番目+何人目」。 */
				id: i ? `${id}+${i + 1}` : id,
				text,
				who: name,
				read,
				voice,
				file: join(
					import.meta.dir,
					"../../../works/spoonful/voices",
					`${clipOf(read, { ...voice, pace: 1 })}.mp3`,
				),
			};
		}),
	),
);
if (import.meta.main && process.argv[2] === "reads" && (await tellReads(lines)))
	process.exitCode = 1;
