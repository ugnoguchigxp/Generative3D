/** 収録の前後に reads。声は一度に一行だけ頼む。 */
import { copyFile, mkdir, rename } from "node:fs/promises";
import { join } from "node:path";
import { readOut } from "../../src/player/reading";
import { keepVoice } from "../sound/cut";
import { larmHere } from "../sound/neighbour";
import { tellReads } from "../sound/reads";
import { clipOf } from "../sound/score";
import { voices } from "../sound/shelf";
import { readPart } from "../film/json/source";
import type { Script } from "./parts";

const { scenes } = await readPart<Script>("works/xray/script.json");

const dictionary: Record<string, string> = {
	"1895年11月8日": "せんはっぴゃくきゅうじゅうごねん、じゅういちがつようか",
	"1895年12月22日":
		"せんはっぴゃくきゅうじゅうごねん、じゅうにがつにじゅうににち",
	"1895年12月28日":
		"せんはっぴゃくきゅうじゅうごねん、じゅうにがつにじゅうはちにち",
	"1901年": "せんきゅうひゃくいちねん",
	第1回: "だいいっかい",
	"2〜3センチ": "に、さんセンチ",
	"2メートル": "にメートル",
	"15ミリ": "じゅうごみり",
	"1.5ミリ": "いってんごみり",
	"10分の1": "じゅうぶんのいち",
	"1枚": "いちまい",
	X線: "エックスせん",
	X: "エックス",
	白金シアン化バリウム: "はっきんシアンかバリウム",
	分銅: "ふんどう",
	鉛: "なまり",
	箔: "はく",
	覆います: "おおいます",
	覆った: "おおった",
	方位磁石: "ほういじしゃく",
	乾板: "かんぱん",
	二組: "ふたくみ",
	二つの: "ふたつの",
	五つ: "いつつ",
	千ページ: "せんページ",
	約千ページ: "やくせんページ",
	左手: "ひだりて",
	指輪: "ゆびわ",
	硬く: "かたく",
	硬くて: "かたくて",
	隙間: "すきま",
	詰まり方: "つまりかた",
	跳ね返: "はねかえ",
	黒い紙: "くろいかみ",
	蛍光板: "けいこうばん",
	写真板: "しゃしんばん",
	アルミ板: "アルミばん",
	放電管: "ほうでんかん",
	ぶ厚い: "ぶあつい",
	通って: "とおって",
	焼き直し: "やきなおし",
	板: "いた",
	管: "くだ",
	記しています: "しるしています",
	名づけた: "なづけた",
	磁石: "じしゃく",
	ヴィルヘルム: "ビルヘルム",
	ヴュルツブルク: "ビュルツブルク",
	さえぎ: "サエギ",
};
const lineOverrides: Record<string, string> = {
	"1-5": "せんページの本を通るのに、指の骨で、さえぎられる。どうして？",
	"2-5":
		"黒い厚紙でおおったくだに電気を通すと、真っ暗な部屋で、薬をぬった紙が明るく光ります。にメートル、はなれても見えました。",
	"3-2":
		"トランプをふたくみ、重ねたもの。さらに、厚さ、にさんセンチの木のいた。向こうのいたは光る？、きえる？",
	"4-1":
		"じゃあ、金属ならどうかな？、あつさ、じゅうごみりのアルミのいたと、そのじゅうぶんのいち、いってんごみりのなまりのいた。",
	"8-1":
		"骨まで透けて見えたこの光、いったい何者だろう？、しらべても、ふつうの鏡やレンズでは曲がりませんでした。",
	"9-3":
		"ここでクイズ。エックスせんが当たった所が黒くなるしゃしんばんで手を撮ると、骨は白くなる？、くろくなる？",
	"9-6":
		"けいこうばんでは骨は「暗い影」。ガラスのしゃしんばんや、今の病院のレントゲン写真では骨は「白い形」。、しろくろが、逆なのです。",
	"12-2":
		"エックスせんの通りやすさは、その物の密度や、厚さ、そして材料の種類で大きく変わります。",
};
const readers: Record<string, keyof typeof voices> = {
	レントゲンの論文: "man-calm",
};
const home = join(import.meta.dir, "../../works/xray/voices");
const pascalHome = join(import.meta.dir, "../../works/pascal/voices");
export const out = join(
	import.meta.dir,
	"../../verification-reports/film/xray",
);

export const lines = scenes.flatMap(({ lines }, s) =>
	lines.flatMap(([, , text, who], i) => {
		if (!text) return [];
		const id = s + 1 + "-" + (i + 1);
		const voice = voices[who ? readers[who]! : "young-woman-calm"]!;
		const read = readOut(text, dictionary, lineOverrides[id]);
		const key = clipOf(read, { ...voice, pace: 1 });
		return [
			{
				id,
				text,
				read,
				who: who ?? "語り",
				voice,
				key,
				file: join(home, key + ".mp3"),
			},
		];
	}),
);

if (import.meta.main) {
	const action = process.argv[2];
	if (action === "reads") {
		if (await tellReads(lines)) process.exitCode = 1;
	} else if (action === "record") {
		await mkdir(home, { recursive: true });
		const larm = await larmHere();
		for (const [i, { id, read, voice, key, file }] of lines.entries()) {
			if (await Bun.file(file).exists()) continue;
			const reused = join(pascalHome, key + ".mp3");
			if (await Bun.file(reused).exists()) {
				console.log(i + 1, id, "[reuse]", read);
				await copyFile(reused, file);
				continue;
			}
			console.log(i + 1, id, read);
			await keepVoice(
				await larm.say(read, { model: voice.model!, voice: voice.voice }),
				file,
			);
		}
		const old = join(out, "unused");
		for (const name of new Bun.Glob("*.mp3").scanSync(home)) {
			if (!lines.some((line) => line.file === join(home, name))) {
				await mkdir(old, { recursive: true });
				await rename(join(home, name), join(old, name));
			}
		}
	} else throw new Error("voices.ts reads | record");
}
