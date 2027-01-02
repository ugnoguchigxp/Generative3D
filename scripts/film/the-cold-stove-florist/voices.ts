/** bun scripts/film/the-cold-stove-florist/voices.ts record | reads */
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

const { scenes, J, S, N } = await readPart<Script>(
	"works/the-cold-stove-florist/script.json",
);

const cast = {
	[J]: "young-man-bright",
	[S]: "woman-low",
	[N]: "young-woman-calm",
};
const dictionary = {
	"ええ。いちばん": "ええ、いちばん",
	一軒七分: "いっけんななふん",
	四軒分: "よんけんぶん",
	やり方が: "やりかたが",
	二十分: "にじゅっぷん",
	十五分: "じゅうごふん",
	十二分: "じゅうにふん",
	二十五分: "にじゅうごふん",
	四十分: "よんじゅっぷん",
	三十分: "さんじゅっぷん",
	二十八分: "にじゅうはっぷん",
	二十九分: "にじゅうきゅうふん",
	十分: "じゅっぷん",
	五分: "ごふん",
	七分: "ななふん",
	四軒: "よんけん",
	一軒: "いっけん",
	四つ: "よっつ",
	何回: "なんかい",
	一回: "いっかい",
	十五本: "じゅうごほん",
	五十本: "ごじゅっぽん",
	一枚: "いちまい",
	本数: "ほんすう",
	手で打つ: "てでうつ",
	手で十分: "てでじゅっぷん",
	方は: "ほうは",
	方が: "ほうが",
	何年: "なんねん",
	二度: "にど",
	空欄: "くうらん",
	控え: "ひかえ",
	店先: "みせさき",
	軒下: "のきした",
	冷めた: "さめた",
	今の: "いまの",
	今日: "きょう",
	長い文: "ながいぶん",
	欄: "らん",
	文だけ: "ぶんだけ",
	閉店: "へいてん",
	先月: "せんげつ",
	送信: "そうしん",
};
export const out = join(
	import.meta.dir,
	"../../../verification-reports/film/the-cold-stove-florist",
);
export const work = join(
	import.meta.dir,
	"../../../works/the-cold-stove-florist",
);
const home = join(work, "voices");
export const lines = scenes.flatMap(({ lines }) =>
	lines.flatMap(([view, who, text]) => {
		if (!text) return [];
		const voice = voices[cast[who]]!;
		const read = readOut(text, dictionary);
		const key = clipOf(read, { ...voice, pace: 1 });
		return [
			{ view, who, text, read, voice, key, file: join(home, key + ".mp3") },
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
		for (const { file, read, voice, view } of lines) {
			if (await Bun.file(file).exists()) continue;
			console.log(view, read);
			await keepVoice(
				await larm.say(read, { model: voice.model!, voice: voice.voice }),
				file,
			);
		}
		for (const name of new Bun.Glob("*.mp3").scanSync(home)) {
			if (lines.some((l) => l.key + ".mp3" === name)) continue;
			await mkdir(join(out, "unused"), { recursive: true });
			await rename(join(home, name), join(out, "unused", name));
		}
	} else throw Error("record | reads");
}
