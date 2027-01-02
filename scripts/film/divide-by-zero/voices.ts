/** 声の行と置き場所。録るのは `bun scripts/sound/fill.ts works/divide-by-zero`、読みの照合は `voices.ts reads`。 */
import { join } from "node:path";
import { readOut } from "../../../src/player/reading";
import { tellReads } from "../../sound/reads";
import { clipOf } from "../../sound/score";
import { voices } from "../../sound/shelf";
import { readPart } from "../json/source";
import type { Reader, Script } from "./parts";

const { scenes } = await readPart<Script>("works/divide-by-zero/script.json");

const dictionary = {
	"1、2、3、と": "いち、に、さん、と",
	"6わる2": "ろく、わる、に",
	"5わるゼロ": "ご、わる、ゼロ",
	ゼロわるゼロ: "ゼロ、わる、ゼロ",
	"ゼロわる、ゼロ": "ゼロ、わる、ゼロ",
	"1かご": "ひとかご",
	一かごぶん: "ひとかごぶん",
	"2本": "にほん",
	"5本": "ごほん",
	"6本": "ろっぽん",
	ゼロ本: "ゼロほん",
	一本: "いっぽん",
	"1000": "せん",
	"7でも": "ななでも",
	"5から": "ごから",
	"5も、": "ごも、",
	"5。": "ご。",
	"5？": "ご？",
	"3だけ": "さんだけ",
	"3です": "さんです",
	答えは3: "こたえは、さん",
	三つ: "みっつ",
	一つ: "ひとつ",
	一回: "いっかい",
	好きな数: "すきなかず",
	あなたの数: "あなたのかず",
	残った花: "のこったはな",
	残っています: "のこっています",
	残っていなければ: "のこっていなければ",
	かごの数: "かごのかず",
	答えの数: "こたえのかず",
	合う数: "あうかず",
	どの数: "どのかず",
	合わない数: "あわないかず",
	数の手品: "かずのてじな",
	数えて: "かぞえて",
	数が書: "かずが書",
	数は: "かずは",
	数なら: "かずなら",
	前の晩: "まえのばん",
	千四百年: "せんよんひゃくねん",
	無限: "むげん",
	続き: "つづき",
	続けて: "つづけて",
	種明かし: "たねあかし",
	"手品の、種": "てじなの、たね",
	真っ先: "まっさき",
	扉: "とびら",
	空くらい: "そらくらい",
	その空: "そのそら",
	空にも: "そらにも",
	空っぽ: "からっぽ",
	空のかご: "からのかご",
	開ける: "あける",
	達人: "たつじん",
	今夜: "こんや",
	"問題を、解いて": "もんだいを、といて",
};
const readers: Record<Reader, string> = {
	ブラーマグプタ: "young-man-serious",
	実験室の人: "man-soft",
};
export const work = join(import.meta.dir, "../../../works/divide-by-zero");
export const out = join(
	import.meta.dir,
	"../../../verification-reports/film/divide-by-zero",
);
export const lines = scenes.flatMap(({ lines }, s) =>
	lines.map(({ text, who }, i) => {
		const voice = voices[who ? readers[who] : "young-woman-calm"]!;
		const read = readOut(text, dictionary)
			.replace(/^……/, "")
			.replaceAll("　", "")
			.replaceAll("。……", "。")
			.replaceAll("……", "、");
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
