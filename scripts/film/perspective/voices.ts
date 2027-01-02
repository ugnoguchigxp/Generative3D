import { join } from "node:path";
import { readOut } from "../../../src/player/reading";
import { tellReads } from "../../sound/reads";
import { clipOf } from "../../sound/score";
import { voices } from "../../sound/shelf";
import { readPart } from "../json/source";
import type { Script } from "./parts";

const { script } = await readPart<Script>("works/perspective/script.json");

export const work = join(import.meta.dir, "../../../works/perspective");
const dictionary = {
	平らな: "たいらな",
	床と平行に: "ゆかと、へいこうに",
	上が下りて: "うえが、おりて",
	下が上がって: "したが、あがって",
	釘: "くぎ",
	壺: "つぼ",
	絵の具: "えのぐ",
	洗礼堂: "せんれいどう",
	扉: "とびら",
	板: "いた",
	一本: "いっぽん",
	二本: "にほん",
	二倍: "にばい",
	下りて: "おりて",
	遠近法: "えんきんほう",
	消失点: "しょうしつてん",
	手前: "てまえ",
	平行: "へいこう",
	床: "ゆか",
	器: "うつわ",
	輪: "わ",
	ひと足: "ひとあし",
	目の位置: "めのいち",
	跡: "あと",
	下の端: "したのはし",
	端っこ: "はしっこ",
};
const voice = voices["young-woman-calm"]!;
export const lines = script.map(({ id, text }) => {
	const read = readOut(text, dictionary);
	return {
		id,
		text,
		read,
		who: "語り",
		voice,
		file: join(work, "voices", clipOf(read, { ...voice, pace: 1 }) + ".mp3"),
	};
});
if (import.meta.main && process.argv[2] === "reads" && (await tellReads(lines)))
	process.exitCode = 1;
