/** 収録の前後に reads。声は一度に一行だけ頼む。 */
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

const { scenes } = await readPart<Script>("works/pascal/script.json");

const dictionary = {
	間: "あいだ",
	下が開いて: "したが、あいて",
	朝八時: "あさはちじ",
	管: "くだ",
	一本: "いっぽん",
	二本: "にほん",
	印: "しるし",
	今朝: "けさ",
	十か月: "じゅっかげつ",
	九月十九日: "くがつじゅうくにち",
	雨が降り: "雨がふり",
	八センチ: "ハッセンチ",
	六回: "ろっかい",
};
const readers = {
	パスカルの手紙: "young-man-serious",
	ペリエの報告: "man-calm",
};
const home = join(import.meta.dir, "../../works/pascal/voices");
export const out = join(
	import.meta.dir,
	"../../verification-reports/film/pascal",
);
export const lines = scenes.flatMap(({ lines }, s) =>
	lines.flatMap(([, , text, who], i) => {
		if (!text) return [];
		const id = s + 1 + "-" + (i + 1);
		const voice = voices[who ? readers[who] : "young-woman-calm"]!;
		const read = readOut(text, dictionary);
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
		for (const [i, { id, read, voice, file }] of lines.entries()) {
			if (await Bun.file(file).exists()) continue;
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
