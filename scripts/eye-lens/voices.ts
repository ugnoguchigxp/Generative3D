/** Records the storyboard's narration through the configured LARM service. */
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { readOut } from "../../src/player/reading";
import { keepVoice } from "../sound/cut";
import { larmHere } from "../sound/neighbour";
import { tellReads } from "../sound/reads";
import { clipOf } from "../sound/score";
import { voices } from "../sound/shelf";
import { readPart } from "../film/json/source";
import type { Script } from "./parts";

const { scenes, speaker } = await readPart<Script>(
	"works/eye-lens/script.json",
);

const dictionary = {
	"白内障（はくないしょう）": "はくないしょう",
	白内障: "はくないしょう",
	水晶体: "すいしょうたい",
	網膜: "もうまく",
	凸レンズ: "とつレンズ",
	眼内レンズ: "がんないレンズ",
	眼科: "がんか",
	風防: "ふうぼう",
	アクリル樹脂: "アクリルじゅし",
	屈折率: "くっせつりつ",
	一九四九年十一月二十九日: "1949年じゅういちがつにじゅうくにち",
	交わる: "まじわる",
	曲がり方: "まがりかた",
	三文字: "さんもじ",
	一番上: "いちばんうえ",
	重ならない: "かさならない",
	後の回想: "のちのかいそう",
	八ミリ: "はちミリ",
	消毒薬: "しょうどくやく",
};
export const out = join(
	import.meta.dir,
	"../../verification-reports/film/eye-lens",
);
const home = join(import.meta.dir, "../../works/eye-lens/voices");
const parts = {
	語り: voices["young-woman-calm"]!,
	技師: voices["man-soft"]!,
	患者: voices["older-woman-warm"]!,
};
export const lines = scenes.flatMap(({ lines }) =>
	lines.flatMap(([view, text]) => {
		if (!text) return [];
		const who = speaker(view);
		const voice = parts[who];
		const read = readOut(text, dictionary);
		const key = clipOf(read, { ...voice, pace: 1 });
		return [
			{
				view,
				text,
				read,
				key,
				who,
				voice,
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
		const larm = await larmHere();
		await mkdir(home, { recursive: true });
		const pending = [
			...new Map(lines.map((line) => [line.file, line])).values(),
		];
		while (pending.length) {
			const group = await Promise.allSettled(
				pending.splice(0, 3).map(async ({ view, read, file, voice }) => {
					if (await Bun.file(file).exists()) return;
					await keepVoice(
						await larm.say(read, { model: voice.model!, voice: voice.voice }),
						file,
					);
					console.log(view);
				}),
			);
			const missing = group.filter((result) => result.status === "rejected");
			if (missing.length)
				throw new AggregateError(
					missing.map(({ reason }) => reason),
					"録音できない行があります。",
				);
		}
	} else {
		throw new Error("bun scripts/eye-lens/voices.ts record | reads");
	}
}
