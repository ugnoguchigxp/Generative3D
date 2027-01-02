/** 収録は bun scripts/sound/fill.ts works/lost-day。 */
import { join } from "node:path";
import { readOut } from "../../src/player/reading";
import { tellReads } from "../sound/reads";
import { clipOf } from "../sound/score";
import { voices } from "../sound/shelf";
import { readPart } from "../film/json/source";
import type { Script } from "./parts";

const { scenes, nico, lia, captain } = await readPart<Script>(
	"works/lost-day/script.json",
);

const dictionary: Record<string, string> = {
	抜けた一日: "ぬけたいちにち",
	一回少なかったら: "いっかい、すくなかったら",
	起きてても: "おきてても",
	書き直す: "かきなおす",
	突き合わせる: "つきあわせる",
	光が来た: "ひかりがきた",
	朝まで: "あさまで",
	今夜: "こんや",
	岩に: "いわに",
	一日早く: "いちにち、ハヤク",
	着いた: "ついた",
	丸一日寝: "まるいちにち、ね",
	一回少ない: "いっかい、すくない",
	新しい塔: "あたらしいとう",
	木曜の市: "もくようの、いち",
	水曜日: "すいようび",
	木曜日: "もくようび",
	木曜: "もくよう",
	西へ: "にしへ",
	一周: "いっしゅう",
	一日: "いちにち",
	二人: "ふたり",
	一つ: "ひとつ",
	一回: "いっかい",
	二回: "にかい",
	三回: "さんかい",
	一度: "いちど",
	今日: "きょう",
	明日: "あした",
	毎日: "まいにち",
	姉さん: "ねえさん",
	日記: "にっき",
	日付: "ひづけ",
	夜番: "よばん",
	日暮れ: "ひぐれ",
	太陽: "たいよう",
	追いつ: "おいつ",
	帆が: "ほが",
	一そう: "いっそう",
	立った: "たった",
	灯台: "とうだい",
	船長: "せんちょう",
	火を: "ひを",
	"火、": "ひ、",
	火は: "ひは",
	入れ: "いれ",
	向き: "むき",
	上と: "うえと",
	戻って: "もどって",
};
const readers = {
	[nico]: "young-man-bright",
	[lia]: "young-woman-calm",
	[captain]: "man-rough",
} as const;
const home = join(import.meta.dir, "../../works/lost-day/voices");
export const out = join(
	import.meta.dir,
	"../../verification-reports/film/lost-day",
);
export const lines = scenes.flatMap(({ lines }, s) =>
	lines.map(([view, who, text], i) => {
		const voice = voices[readers[who]]!,
			read = readOut(text, dictionary),
			key = clipOf(read, { ...voice, pace: 1 });
		return {
			id: `${s + 1}-${i + 1}`,
			view,
			who,
			text,
			voice,
			read,
			key,
			file: join(home, key + ".mp3"),
		};
	}),
);
if (import.meta.main) {
	if (process.argv[2] !== "reads")
		throw Error("収録は bun scripts/sound/fill.ts works/lost-day");
	if (await tellReads(lines)) process.exitCode = 1;
}
