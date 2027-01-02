/** 声の行と置き場所。録るのは `bun scripts/sound/fill.ts works/ulugh-beg`、読みの照合は `voices.ts reads`。 */
import { join } from "node:path";
import { readOut } from "../../../src/player/reading";
import { tellReads } from "../../sound/reads";
import { clipOf } from "../../sound/score";
import { voices } from "../../sound/shelf";
import { readPart } from "../json/source";
import type { Reader, Script } from "./parts";

const { scenes } = await readPart<Script>("works/ulugh-beg/script.json");

const dictionary = {
	輪: "わ",
	町を治める: "まちを、おさめる",
	夏にはかって: "なつに、はかって",
	冬にはかる: "ふゆに、はかる",
	いくつ分か: "いくつぶんか",
	望遠鏡: "ぼうえんきょう",
	空: "そら",
	四百六十年: "よんひゃくろくじゅうねん",
	四百年: "よんひゃくねん",
	四十七度: "よんじゅうななど",
	七十四度: "ななじゅうよんど",
	二十七度: "にじゅうななど",
	千年以上前: "せんねんいじょうまえ",
	傾: "かたむ",
	直して: "なおして",
	四十メートル: "よんじゅうメートル",
	三十三メートル: "さんじゅうさんメートル",
	十一メートル: "じゅういちメートル",
	十三階: "じゅうさんかい",
	七十センチ: "ななじゅっセンチ",
	四センチ: "よんセンチ",
	一センチ: "いっセンチ",
	一ミリ: "いちミリ",
	一年考えて: "いちねんかんがえて",
	一度: "いちど",
	一歩: "いっぽ",
	二本ぶん: "にほんぶん",
	三人: "さんにん",
	二つ: "ふたつ",
	一つ: "ひとつ",
	何度: "なんど",
	その日: "そのひ",
	日がさしこむ: "ひがさしこむ",
	日ごと: "ひごと",
	今日: "きょう",
	いちばん下: "いちばんした",
	真下: "ました",
	真南: "まみなみ",
	"上？　下？": "うえ？　した？",
	"上です。": "うえです。",
	上へ動く: "うえへうごく",
	坂の上で: "さかのうえで",
	上に来: "うえにき",
	地面より下: "じめんよりした",
	下のほう: "したのほう",
	下の所: "したのところ",
	下へほった: "したへほった",
	違う所: "ちがうところ",
	ちがう所: "ちがうところ",
	当たる所: "あたるところ",
	この間: "このあいだ",
	内側: "うちがわ",
	外側: "そとがわ",
	父上: "ちちうえ",
	王: "おう",
	丘: "おか",
	無かった: "なかった",
};
const readers: Record<Reader, string> = {
	カーシー: "man-calm",
	"ウルグ・ベク": "young-man-serious",
};
export const work = join(import.meta.dir, "../../../works/ulugh-beg");
export const out = join(
	import.meta.dir,
	"../../../verification-reports/film/ulugh-beg",
);
export const lines = scenes.flatMap(({ lines }, s) =>
	lines.map(({ text, who }, i) => {
		const voice = voices[who ? readers[who] : "young-woman-calm"]!;
		const read = readOut(text, dictionary)
			.replace(/^……/, "")
			.replaceAll("　", "")
			.replace(/……$/, "。")
			.replaceAll("……", "、")
			.replace(/^『(.+)』。$/, "$1。");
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
