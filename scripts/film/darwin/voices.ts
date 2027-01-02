/** Record both readers in order. A line that another work has already recorded word for word has the same name. */
import { mkdir, rename } from "node:fs/promises";
import { join } from "node:path";
import { readOut } from "../../../src/player/reading";
import { keepVoice } from "../../sound/cut";
import { larmHere } from "../../sound/neighbour";
import { tellReads } from "../../sound/reads";
import { clipOf } from "../../sound/score";
import { voices } from "../../sound/shelf";
import { readPart } from "../json/source";
import type { Script } from "./parts";

const { scenes } = await readPart<Script>("works/darwin/script.json");

const cast: Readonly<Record<string, string>> = {
	語り: "young-woman-calm",
	ダーウィン: "man-calm",
};
const dictionary = {
	二百年ほど前: "にひゃくねんほどまえ",
	二匹: "にひき",
	一匹: "いっぴき",
	三匹目: "さんびきめ",
	二十二さい: "にじゅうにさい",
	二十八さい: "にじゅうはっさい",
	四十六さい: "よんじゅうろくさい",
	四年目: "よねんめ",
	五年近く: "ごねんちかく",
	九百キロ: "きゅうひゃっキロ",
	千四百キロ: "せんよんひゃっキロ",
	二メートル: "にメートル",
	一言: "ひとこと",
	三つの種類: "みっつのしゅるい",
	三つとも: "みっつとも",
	三つ: "みっつ",
	一つ: "ひとつ",
	一羽: "いちわ",
	一羽ずつ: "いちわずつ",
	一年あまりあと: "いちねんあまりあと",
	一さつ: "いっさつ",
	百年以上あと: "ひゃくねんいじょうあと",
	十八年: "じゅうはちねん",
	二十年近く: "にじゅうねんちかく",
	一週間: "いっしゅうかん",
	二週間: "にしゅうかん",
	何週間: "なんしゅうかん",
	二十一日: "にじゅういちにち",
	二十八日間: "にじゅうはちにちかん",
	九十日: "きゅうじゅうにち",
	六か月: "ろっかげつ",
	八十七種類: "はちじゅうななしゅるい",
	六十四種類: "ろくじゅうよんしゅるい",
	五百三十七本: "ごひゃくさんじゅうななほん",
	三回: "さんかい",
	一本: "いっぽん",
	一円玉: "いちえんだま",
	自然選択: "しぜんせんたく",
	種の起源: "しゅのきげん",
	綿毛: "わたげ",
	塩水: "しおみず",
	火山: "かざん",
	大西洋: "たいせいよう",
	先祖: "せんぞ",
	雨: "あめ",
	年をとって: "としをとって",
	年をとった: "としをとった",
	ある年: "あるとし",
	ふえた年: "ふえたとし",
	次の年: "つぎのとし",
	ひと月: "ひとつき",
	かたい種を: "かたいたねを",
	軽い種: "かるいたね",
	種が: "たねが",
	種も: "たねも",
	種ども: "たねども",
	種だらけ: "たねだらけ",
	実のついた: "みのついた",
	じゅくした実: "じゅくした、み",
	木の実: "きのみ",
	章: "しょう",
	船よい: "ふなよい",
	塩づけ: "しおづけ",
	知ったウォレス: "しったウオレス",
	ウォレスという: "ウオレスという",
	ウォレスには: "ウオレスには",
	ウォレスの: "ウオレスの",
	二人: "ふたり",
	およそ九百キロ: "およそ、きゅうひゃっキロ",
};
export const work = join(import.meta.dir, "../../../works/darwin");
export const out = join(
	import.meta.dir,
	"../../../verification-reports/film/darwin",
);
const home = join(work, "voices");
export const lines = scenes.flatMap(({ lines: rows }, s) =>
	rows.map(({ role: who, text }, l) => {
		const id = `${s + 1}-${l + 1}`;
		const voice = voices[cast[who]!]!;
		const read = readOut(text, dictionary);
		const key = clipOf(read, { ...voice, pace: 1 });
		return { id, text, read, who, voice, key, file: join(home, key + ".mp3") };
	}),
);
if (import.meta.main) {
	const task = process.argv[2];
	if (task === "reads") {
		if (await tellReads(lines)) process.exitCode = 1;
	} else if (task === "record") {
		await mkdir(home, { recursive: true });
		const larm = await larmHere();
		for (const [i, { id, read, voice, file }] of lines.entries()) {
			if (await Bun.file(file).exists()) continue;
			console.log(i + 1, id, read);
			const wav = await larm.say(read, {
				model: voice.model!,
				voice: voice.voice,
			});
			await keepVoice(wav, file);
		}
		for (const name of new Bun.Glob("*.mp3").scanSync(home)) {
			if (lines.some((l) => l.file === join(home, name))) continue;
			await mkdir(join(out, "unused"), { recursive: true });
			await rename(join(home, name), join(out, "unused", name));
		}
	} else throw new Error("voices.ts reads | record");
}
