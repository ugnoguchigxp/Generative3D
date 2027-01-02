import { join } from "node:path";
import { readOut } from "../../../src/player/reading";
import { tellReads } from "../../sound/reads";
import { clipOf } from "../../sound/score";
import { voices } from "../../sound/shelf";
import { readPart } from "../json/source";
import type { Line, Script } from "./parts";

const { scenes } = await readPart<Script>("works/dna/script.json");

const dictionary = {
	物質: "、ぶっしつ",
	ちぢむ: "ちじむ",
	開いて使う: "ひらいて使う",
	間隔: "かんかく",
	二人: "ふたり",
	二年: "にねん",
	脳: "のう",
	土: "つち",
	二つの型: "ふたつのかた",
	DNA: "ディーエヌエー",
	RNA: "アールエヌエー",
	A: "エー",
	T: "ティー",
	G: "ジー",
	C: "シー",
	エンドウ豆: "エンドウまめ",
	白血球: "はっけっきゅう",
	核: "かく",
	糖: "とう",
	親: "おや",
	七千三百二十四: "ななせんさんびゃくにじゅうよん",
	一本: "いっぽん",
	二本: "にほん",
	二本組: "にほんぐみ",
	一本ずつ: "いっぽんずつ",
	二重: "にじゅう",
	十本: "じゅっぽん",
	一組: "ひとくみ",
	二組: "ふたくみ",
	卵: "たまご",
	一枚: "いちまい",
	側: "がわ",
	四通り: "よんとおり",
	六十二時間: "ろくじゅうにじかん",
	"あれっ、": "あれ？　",
	古いお城: "古い、おしろ",
	両はし: "リョウハシ",
	細胞が二つ: "サイボウが、二つ",
	でんぷん作り: "でんぷんづくり",
	中ではたらく: "中で、ハタラク",
};
export const out = join(
	import.meta.dir,
	"../../../verification-reports/film/dna",
);
export const lines = scenes.flatMap(({ lines }) =>
	lines.map((line: Line) => {
		const [id, text, child] = line;
		const voice = voices[child ? "boy-thoughtful" : "young-woman-calm"]!;
		const read = readOut(text, dictionary);
		const key = clipOf(read, { ...voice, pace: 1 });
		return {
			id,
			text,
			read,
			voice,
			who: child ? "ソラ" : "語り",
			file: join(import.meta.dir, "../../../works/dna/voices", key + ".mp3"),
		};
	}),
);
if (import.meta.main && process.argv[2] === "reads" && (await tellReads(lines)))
	process.exitCode = 1;
