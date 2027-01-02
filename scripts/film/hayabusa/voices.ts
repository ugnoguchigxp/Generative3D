import { join } from "node:path";
import { readOut } from "../../../src/player/reading";
import { tellReads } from "../../sound/reads";
import { clipOf } from "../../sound/score";
import { voices } from "../../sound/shelf";
import { readPart } from "../json/source";
import type { Script } from "./parts";

const { scenes } = await readPart<Script>("works/hayabusa/script.json");

const dictionary = {
	傷んで: "いたんで",
	交じって: "まじって",
	電波で: "デンパで",
	電波が: "デンパが",
	電波を使って: "デンパを使って",
	"電波、": "デンパ、",
	國中均: "くになかひとし",
	國中: "くになか",
	A: "エー",
	B: "ビー",
	C: "シー",
	D: "ディー",
	小惑星: "しょうわくせい",
	中和器: "ちゅうわき",
	イオン源: "イオンげん",
	源: "げん",
	口: "くち",
	一つ: "ひとつ",
	二つ: "ふたつ",
	一台分: "いちだいぶん",
	一台: "いちだい",
	二台目: "にだいめ",
	二台: "にだい",
	三台: "さんだい",
	四台: "よんだい",
	一億五千万: "いちおくごせんまん",
	六月: "ろくがつ",
	何か月: "なんかげつ",
	六年前: "ろくねんまえ",
	六年: "ろくねん",
	十七分: "じゅうななふん",
	五分: "ごふん",
	三分: "さんぷん",
	八日: "ようか",
	十一月十二日: "じゅういちがつじゅうににち",
	一日: "いちにち",
	十二月: "じゅうにがつ",
	一月: "いちがつ",
	二月: "にがつ",
	三月: "さんがつ",
	五月: "ごがつ",
	一円玉一枚: "いちえんだまいちまい",
	一円玉: "いちえんだま",
	一枚: "いちまい",
	二枚半: "にまいはん",
	七年: "ななねん",
	三時間前: "さんじかんまえ",
	四十: "よんじゅう",
	一粒: "ひとつぶ",
	電線一本: "でんせんいっぽん",
	二本: "にほん",
	人さし指: "ひとさしゆび",
	行った: "いった",
	行き: "いき",
	空っぽ: "からっぽ",
	粉: "こな",
};
const voice = voices["young-woman-calm"]!;
export const work = join(import.meta.dir, "../../../works/hayabusa");
export const out = join(
	import.meta.dir,
	"../../../verification-reports/film/hayabusa",
);
export const lines = scenes.flatMap(({ lines }, s) =>
	lines.map((text, i) => {
		const read = readOut(text, dictionary);
		const key = clipOf(read, { ...voice, pace: 1 });
		return {
			id: [s + 1, i + 1].join("-"),
			text,
			who: "語り",
			voice,
			read,
			key,
			file: join(work, "voices", key + ".mp3"),
		};
	}),
);
if (import.meta.main && process.argv[2] === "reads" && (await tellReads(lines)))
	process.exitCode = 1;
