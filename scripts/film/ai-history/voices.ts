import { join } from "node:path";
import { readOut } from "../../../src/player/reading";
import { tellReads } from "../../sound/reads";
import { clipOf } from "../../sound/score";
import { voices } from "../../sound/shelf";
import { readPart } from "../json/source";
import type { Script } from "./parts";

const { chapters } = await readPart<Script>("works/ai-history/script.json");

const dictionary = {
	見本から: "みほんから、",
	訳すたびに: "やくすたびに",
	八人: "はちにん",
	第一問: "だいいちもん",
	一か所: "いっかしょ",
	二か所: "にかしょ",
	ウシュコライトの提案: "うしゅこらいとの、ていあん",
	九つの点: "ここのつの、てん",
	せいぜい八か所: "せいぜい、はっかしょ",
	四本: "よんほん",
	六問: "ろくもん",
	五問: "ごもん",
	三十五点: "さんじゅうごてん",
	ＡＩ: "エーアイ",
	辺とも: "へんとも",
	"同じ年、チャットジーピーティー": "おなじとし、チャットジーピーティー",
	直線: "ちょくせん",
	一行: "いちぎょう",
	百四問: "ひゃくよんもん",
	百問: "ひゃくもん",
	四問: "よんもん",
	三問: "さんもん",
	三十文字: "さんじゅうもじ",
	誤差逆伝播: "ごさぎゃくでんぱ",
	続き柄: "つづきがら",
	神経の細胞: "しんけいのさいぼう",
	家系図: "かけいず",
	小窓: "こまど",
	後ろの言葉: "うしろのことば",
	訳の後半: "やくのこうはん",
	訳の成績: "やくのせいせき",
	訳し分けた: "やくしわけた",
	一語: "いちご",
	一億個: "いちおくこ",
	二十三個: "にじゅうさんこ",
	二十七個: "にじゅうななこ",
	二十個使い: "にじゅっこつかい",
	六個買い足しました: "ろっこ、かいたしました",
	九個: "きゅうこ",
	質問した: "しつもんした",
};
const casting = {
	語り: "young-woman-calm",
	"読み手・問題": "man-calm",
	"読み手・返事": "older-man-kind",
	"読み手・論文": "man-calm",
	"読み手・イリヤの回想": "young-man-serious",
	"読み手・ヒントンの回想": "older-man-kind",
} as const;

export const lines = chapters.flatMap((scene) =>
	scene.lines.map(({ id, text, who }) => {
		const voice = voices[casting[who]]!;
		const read = readOut(text, dictionary);
		const file = join(
			import.meta.dir,
			"../../../works/ai-history/voices",
			clipOf(read, { ...voice, pace: 1 }) + ".mp3",
		);
		return { id, who, text, read, voice, file };
	}),
);
if (
	import.meta.main &&
	process.argv[2] === "reads" &&
	(await tellReads(lines))
) {
	process.exitCode = 1;
}
