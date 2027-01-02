/** bun scripts/paper-voice/voices.ts record | reads */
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

const { scenes, sampleText } = await readPart<Script>(
	"works/paper-voice/script.json",
);

const dictionary = {
	"1860年4月9日": "せんはっぴゃくろくじゅうねん、しがつここのか",
	"17年": "じゅうななねん",
	"1857年": "せんはっぴゃくごじゅうななねん",
	"1860年": "せんはっぴゃくろくじゅうねん",
	"1861年": "せんはっぴゃくろくじゅういちねん",
	"1877年": "せんはっぴゃくななじゅうななねん",
	"148年": "ひゃくよんじゅうはちねん",
	"2008年": "にせんはちねん",
	"2009年": "にせんきゅうねん",
	"3月": "さんがつ",
	"5月": "ごがつ",
	"1秒": "いちびょう",
	"1回": "いっかい",
	"500回": "ごひゃっかい",
	"250回": "にひゃくごじゅっかい",
	"10秒": "じゅうびょう",
	"20秒": "にじゅうびょう",
	音叉: "おんさ",
	一本: "いっぽん",
	蓄音機: "ちくおんき",
	筒: "つつ",
	膜: "まく",
	鼓膜: "こまく",
	一本の線: "いっぽんのせん",
	校正: "こうせい",
	印刷所: "いんさつじょ",
	ガラス板: "ガラスいた",
	語り口: "かたりくち",
	後の世代: "のちのせだい",
	高精細: "こうせいさい",
	二股: "ふたまた",
	毎秒: "まいびょう",
	往復: "おうふく",
	片道: "かたみち",
	読みかえ: "よみかえ",
	手書き: "てがき",
	下の端: "したのはし",
	紙の端: "かみのはし",
	月の光に: "つきのひかりに",
	波の間: "なみのあいだ",
	針: "はり",
	逆の道: "ぎゃくのみち",
};
const home = join(import.meta.dir, "../../works/paper-voice/voices");
export const out = join(
	import.meta.dir,
	"../../verification-reports/film/paper-voice",
);
function line(view: string, text: string, who: string, actor: string) {
	const voice = voices[actor]!;
	const read = readOut(text, dictionary);
	const key = clipOf(read, { ...voice, pace: 1 });
	return { view, text, who, voice, read, key, file: join(home, key + ".mp3") };
}
export const lines = scenes.flatMap(({ lines }) =>
	lines.flatMap(([view, text, who]) =>
		text
			? [line(view, text, who || "語り", who ? "man-calm" : "young-woman-calm")]
			: [],
	),
);
lines.push(line("sample", sampleText, "実演", "man-rough"));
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
