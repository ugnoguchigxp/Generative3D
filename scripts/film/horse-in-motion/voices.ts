import { join } from "node:path";
import { readOut } from "../../../src/player/reading";
import { tellReads } from "../../sound/reads";
import { clipOf } from "../../sound/score";
import { voices } from "../../sound/shelf";
import { readPart } from "../json/source";
import type { Script } from "./parts";

const { script } = await readPart<Script>("works/horse-in-motion/script.json");

const dictionary = {
	マイブリッジは: "まいぶりっじは",
	四つ: "よっつ",
	前足: "まえあし",
	後ろ足: "うしろあし",
	四本: "よんほん",
	一本: "いっぽん",
	二本: "にほん",
	十一枚: "じゅういちまい",
	一枚: "いちまい",
	一歩: "いっぽ",
	一回: "いっかい",
	一列: "いちれつ",
	ひと足: "ひとあし",
	四年: "よねん",
	間に: "あいだに",
	一度: "いちど",
	三番: "さんばん",
	八番: "はちばん",
	足の下: "あしのした",
	何枚: "なんまい",
	上の数字: "うえのすうじ",
	一つ: "ひとつ",
	描く: "えがく",
	描いて: "えがいて",
	描いた: "えがいた",
};
export const work = join(import.meta.dir, "../../../works/horse-in-motion");
export const out = join(
	import.meta.dir,
	"../../../verification-reports/film/horse-in-motion",
);
export const lines = script.map(({ text, who }, i) => {
	const voice = voices[who === "語り" ? "young-woman-calm" : "man-calm"]!;
	const read = readOut(
		text.replace(/^……/, "").replaceAll("　", ""),
		dictionary,
	);
	const key = clipOf(read, { ...voice, pace: 1 });
	return {
		id: String(i + 1),
		text,
		read,
		who,
		voice,
		key,
		file: join(work, "voices", key + ".mp3"),
	};
});
if (import.meta.main && process.argv[2] === "reads" && (await tellReads(lines)))
	process.exitCode = 1;
