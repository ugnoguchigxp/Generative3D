/** bun scripts/helium/voices.ts record | reads。字幕のないカットと出典は読まない。 */
import { mkdir, rename } from "node:fs/promises";
import { join } from "node:path";
import { readOut } from "../../src/player/reading";
import { keepVoice } from "../sound/cut";
import { larmHere } from "../sound/neighbour";
import { tellReads } from "../sound/reads";
import { clipOf } from "../sound/score";
import { voices } from "../sound/shelf";
import { readPart } from "../film/json/source";
import type { Script } from "./parts";

const { scenes } = await readPart<Script>("works/helium/script.json");

const dictionary = {
	"えっ。太陽の": "えっ？　たいようの",
	"……ちっちゃい。": "……ちっちゃーい。",
	"1868年": "せんはっぴゃくろくじゅうはちねん",
	二十七年: "にじゅうななねん",
	皆既日食: "かいきにっしょく",
	日食: "にっしょく",
	二か月後: "にかげつご",
	分光器: "ぶんこうき",
	青緑: "あおみどり",
	食塩: "しょくえん",
	管: "くだ",
	窒素: "ちっそ",
	鉱物: "こうぶつ",
	知らせ: "しらせ",
	手がかり: "てがかり",
	太陽の: "たいようの",
	太陽のヘリウムの線と: "タイヨウのヘリウムのせんと",
	手が届く: "てがとどく",
	手紙: "てがみ",
	中に: "なかに",
	一通: "いっつう",
	一つ: "ひとつ",
	原子: "げんし",
	元素: "げんそ",
	右の: "みぎの",
	左の: "ひだりの",
	試料: "しりょう",
	炎で熱し: "ほのおでねっし",
	取り除い: "とりのぞい",
	欲しい: "ほしい",
	印: "しるし",
	間隔: "かんかく",
	暗室: "あんしつ",
	圧倒: "あっとう",
	上に: "うえに",
	後だった: "あとだった",
	二本の管: "にほんのくだ",
	私が: "わたしが",
	私は: "わたしは",
	私の: "わたしの",
	空気から: "くうきから",
	物質: "ぶっしつ",
	正確に: "せいかくに",
	同時に: "どうじに",
	一緒に: "いっしょに",
	線と: "せんと",
	クレーベ石: "クレーベせき",
	目盛り: "めもり",
	一本: "いっぽん",
	二本: "にほん",
	三本: "さんぼん",
	何本: "なんぼん",
	二倍: "にばい",
	一としよう: "いちとしよう",
	重なれば: "かさなれば",
	上が太陽: "うえが、たいよう",
	下が水素: "したが、すいそ",
};
const home = join(import.meta.dir, "../../works/helium/voices");
export const out = join(
	import.meta.dir,
	"../../verification-reports/film/helium",
);
const players = {
	ミナ: "young-woman-bright",
	リツ: "man-calm",
	ロッキャー: "man-soft",
	ラムゼー: "man-commanding",
	クルックス: "older-man-kind",
};
export const lines = scenes.flatMap(({ lines }) =>
	lines.flatMap(([view, text, , who]) => {
		if (!text || !who) return [];
		const voice = voices[players[who]]!;
		const read = readOut(text, dictionary);
		const key = clipOf(read, { ...voice, pace: 1 });
		return [
			{
				view,
				text,
				read,
				who,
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
		for (const { view, read, voice, file } of lines) {
			if (await Bun.file(file).exists()) continue;
			console.log(view, read);
			await keepVoice(
				await larm.say(read, { model: voice.model!, voice: voice.voice }),
				file,
			);
		}
		const old = join(out, "unused");
		for (const name of new Bun.Glob("*.mp3").scanSync(home)) {
			if (lines.some((line) => line.key === name.slice(0, -4))) continue;
			await mkdir(old, { recursive: true });
			await rename(join(home, name), join(old, name));
		}
	} else throw new Error("voices.ts record | reads");
}
