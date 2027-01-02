import { join } from "node:path";
import { readOut } from "../../../src/player/reading";
import { keepVoice } from "../../sound/cut";
import { larmHere } from "../../sound/neighbour";
import { tellReads } from "../../sound/reads";
import { clipOf } from "../../sound/score";
import { voices } from "../../sound/shelf";
import { readPart } from "../json/source";
import type { Script } from "./parts";

const { names, scenes } = await readPart<Script>(
	"works/helen-on-stage/script.json",
);

export const work = join(import.meta.dir, "../../../works/helen-on-stage");
export const out = join(
	import.meta.dir,
	"../../../verification-reports/film/helen-on-stage",
);
const cast = {
	helen: "young-woman-dry",
	anne: "older-woman-warm",
	lady: "woman-firm",
	narrator: "young-woman-calm",
};
const dictionary = {
	"大、大": "だい、だい",
	"小、小、小": "しょう、しょう、しょう",
	"小、小。大": "しょう、しょう。だい",
	一文字: "ひともじ",
	手に載せ: "、てにのせ",
	器械: "きかい",
	三十も: "さんじゅうも",
	格子: "こうし",
	額に: "ひたいに",
	空っぽ: "からっぽ",
	冷たい水が: "つめたいみずが",
	六歳: "ろくさい",
	指文字: "ゆびもじ",
	片方: "かたほう",
	三十三年: "さんじゅうさんねん",
	問答集: "もんどうしゅう",
};
export const lines = scenes.flatMap(([, parts]) =>
	parts.flatMap(([view, role, text]) => {
		if (!text) return [];
		const voice = voices[cast[role]]!;
		const read = readOut(text, dictionary);
		const key = clipOf(read, { ...voice, pace: 1 }).replace(/-1$/, "");
		const old = join(
			import.meta.dir,
			"../../play/tales/helen-answers/voices",
			key + ".mp3",
		);
		const reuse = Bun.file(old).size > 0;
		return [
			{
				view,
				who: names[role],
				voice,
				text,
				read,
				key,
				reuse,
				file: reuse ? old : join(work, "voices", key + ".mp3"),
			},
		];
	}),
);
if (import.meta.main) {
	if (process.argv[2] === "reads") {
		if (await tellReads(lines)) process.exitCode = 1;
	} else if (process.argv[2] === "record") {
		const larm = await larmHere();
		for (const { file, read, voice, view } of lines) {
			if (await Bun.file(file).exists()) continue;
			console.log(view, read);
			await keepVoice(
				await larm.say(read, { model: voice.model!, voice: voice.voice }),
				file,
			);
		}
	} else throw Error("record | reads");
}
