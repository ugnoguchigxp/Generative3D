import { join } from "node:path";
import { readOut } from "../../../src/player/reading";
import { tellReads } from "../../sound/reads";
import { clipOf } from "../../sound/score";
import { voices } from "../../sound/shelf";
import { readPart } from "../json/source";
import type { Script } from "./parts";

const { script } = await readPart<Script>("works/vinland/script.json");

const dictionary = {
	帆: "ほ",
	二そう: "にそう",
	一人: "ひとり",
	一つ: "ひとつ",
	二つ: "ふたつ",
	一族: "いちぞく",
	赤毛: "あかげ",
	一歩: "いっぽ",
	三十五人: "さんじゅうごにん",
	十五人: "じゅうごにん",
	二組: "ふたくみ",
	十二人: "じゅうににん",
	四日: "よっか",
	氷河: "ひょうが",
	陸: "りく",
	手前: "てまえ",
	木と水: "きとみず",
	"木、木、木": "き、き、き",
	潮: "しお",
	年輪: "ねんりん",
	一年: "いちねん",
	刃: "は",
	炭素十四: "たんそじゅうよん",
	見当: "けんとう",
	氷の島: "こおりのしま",
	ビャルニの船: "びゃるにの船",
	もう年だ: "もう、としだ",
	"父さんが、": "とうさんが、",
	冬を越す: "ふゆをこす",
	ブドウの実: "ぶどうのみ",
	つるも実も: "つるもみも",
	九百九十三年: "きゅうひゃくきゅうじゅうさんねん",
	九百九十四年: "きゅうひゃくきゅうじゅうよねん",
	九百九十五年: "きゅうひゃくきゅうじゅうごねん",
	九年: "きゅうねん",
	千十九年: "せんじゅうきゅうねん",
	千二十年: "せんにじゅうねん",
	千二十一年: "せんにじゅういちねん",
	三本: "さんぼん",
	風上: "かざかみ",
	率いて: "ひきいて",
	後の航海: "のちのこうかい",
	一つくらい: "ひとつくらい",
	あの海: "あのうみ",
	足もと: "あしもと",
	積み荷: "つみに",
	流された: "ながされた",
	名づけ: "なづけ",
	造り: "つくり",
	真っ先: "まっさき",
	切った: "きった",
	拾った: "ひろった",
	名を: "なを",
	岩: "いわ",
	水: "みず",
};
const casting = {
	語り: "young-woman-calm",
	船乗り: "young-man-bright",
	レイフ: "young-man-serious",
	ビャルニ: "man-calm",
	エイリーク: "older-man-sharp",
	テュルキル: "older-man-kind",
	トーリル: "man-rough",
} as const;
export const lines = script.map(({ id, who, text }) => {
	const voice = voices[casting[who]]!;
	const read = readOut(text, dictionary);
	const file = join(
		import.meta.dir,
		"../../../works/vinland/voices",
		clipOf(read, { ...voice, pace: 1 }) + ".mp3",
	);
	return { id, text, read, who, voice, file };
});
if (import.meta.main && process.argv[2] === "reads" && (await tellReads(lines)))
	process.exitCode = 1;
