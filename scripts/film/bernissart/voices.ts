import { join } from "node:path";
import { readOut } from "../../../src/player/reading";
import { tellReads } from "../../sound/reads";
import { clipOf } from "../../sound/score";
import { voices } from "../../sound/shelf";
import { readPart } from "../json/source";
import type { Script } from "./parts";

const { cues, names } = await readPart<Script>("works/bernissart/script.json");

const dictionary = {
	二頭目: "にとうめ",
	説明札: "せつめいふだ",
	札: "ふだ",
	一本ずつ: "いっぽんずつ",
	十年: "じゅうねん",
	釣り針: "つりばり",
	"イグアノドン。鼻に": "イグアノドン。ハナに",
	歯から鼻の形: "歯から、ハナの形",
	鼻: "はな",
	敵: "てき",
	溝: "みぞ",
	一行: "いちぎょう",
	空いて: "あいて",
	"1825年": "せんはっぴゃくにじゅうごねん",
	"322メートル": "さんびゃくにじゅうにメートル",
	"1842年": "せんはっぴゃくよんじゅうにねん",
	"1853年": "せんはっぴゃくごじゅうさんねん",
	"1878年": "せんはっぴゃくななじゅうはちねん",
	金の詰まった: "きんのつまった",
	金色: "きんいろ",
	金によく: "きんによく",
	木だ: "きだ",
	角: "つの",
	二頭: "にとう",
	三十頭分: "さんじゅっとうぶん",
	一頭: "いっとう",
	石切り場: "いしきりば",
	訳して: "やくして",
	あばら骨: "あばらぼね",
	傷んでいる: "いたんでいる",
	石こう: "せっこう",
	炭鉱: "たんこう",
	爬虫類: "はちゅうるい",
	黄鉄鉱: "おうてっこう",
	坑道: "こうどう",
	六百個: "ろっぴゃっこ",
	親指: "おやゆび",
	小指: "こゆび",
	左右: "さゆう",
	一本: "いっぽん",
	何本: "なんぼん",
	三本: "さんぼん",
	四本: "よんほん",
	十メートル: "じゅうメートル",
	白亜紀: "はくあき",
	前足: "まえあし",
	後ろ足: "うしろあし",
	礼拝堂: "れいはいどう",
	型の中: "かたのなか",
	見覚え: "みおぼえ",
	半世紀: "はんせいき",
	九年: "きゅうねん",
	一部: "いちぶ",
	足場: "あしば",
	一年: "いちねん",
	二年: "にねん",
	三年: "さんねん",
	火薬: "かやく",
	食べ物: "たべもの",
	印: "しるし",
	地面: "じめん",
	上がる: "あがる",
	大みそか: "おおみそか",
	科学者: "かがくしゃ",
};
const roles = {
	r: "boy-adventurous",
	n: "young-woman-calm",
	k: "young-woman-bright",
	m: "man-rough",
	c: "older-man-kind",
} as const;
export const lines = cues.flatMap((s) =>
	s.lines
		.filter((l) => l.text)
		.map(({ id, text, speaker }) => {
			const voice = voices[roles[speaker]]!;
			const read = readOut(text, dictionary);
			return {
				id,
				text,
				who: names[speaker],
				voice,
				read,
				file: join(
					import.meta.dir,
					"../../../works/bernissart/voices",
					clipOf(read, { ...voice, pace: 1 }) + ".mp3",
				),
			};
		}),
);
if (import.meta.main && process.argv[2] === "reads" && (await tellReads(lines)))
	process.exitCode = 1;
