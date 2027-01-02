/** bun scripts/quantum-cat/voices.ts record | reads */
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

const { scenes, kai, shino } = await readPart<Script>(
	"works/quantum-cat/script.json",
);

const dictionary = {
	開館: "かいかん",
	題は決まった: "だいわ、きまった",
	いらっしゃい: "、イラッシャイ",
	目の前の一匹: "めのまえのいっぴき",
	丸の中: "まるのなか",
	次の子: "つぎのこ",
	私も: "わたしも",
	言い表せた: "いいあらわせた",

	遠いな: "とおいな",
	もう着いてる: "もう、ついてる",
	強め合う: "つよめあう",
	外村彰: "とのむらあきら",
	次の一点: "つぎのいってん",
	一点: "いってん",
	電子顕微鏡: "でんしけんびきょう",
	電子一個: "でんしいっこ",
	一個: "いっこ",
	粒: "つぶ",
	縞: "しま",
	火薬: "かやく",
	原子: "げんし",
	一匹: "いっぴき",
	糸の方へ: "いとのほうへ",
	二つ: "ふたつ",
	描いて: "かいて",
	描くよ: "かくよ",
	谷: "たに",
	一つ一つ: "ひとつひとつ",
	一つ: "ひとつ",
	一か所: "いっかしょ",
	一億分の一秒: "いちおくぶんのいちびょう",
	一メートル: "いちメートル",
	千九百八十九年: "せんきゅうひゃくはちじゅうきゅうねん",
	千九百二十四年: "せんきゅうひゃくにじゅうよねん",
	千九百三十五年: "せんきゅうひゃくさんじゅうごねん",
	六十年: "ろくじゅうねん",
	二十分: "にじゅっぷん",
	二年後: "にねんご",
	重ね合わせ: "かさねあわせ",
	重なっ: "かさなっ",
	重なる: "かさなる",
	量子力学: "りょうしりきがく",
	博士論文: "はくしろんぶん",
	確率: "かくりつ",
	来やすい: "きやすい",
	生き死に: "いきしに",
	波: "なみ",
	式: "しき",
	横へ: "よこへ",
	左右: "さゆう",
	両側: "りょうがわ",
	下の段: "したのだん",
	二倍: "にばい",
	山と谷: "やまとたに",
	一時間: "いちじかん",
	間で: "あいだで",
	端では: "はしでは",
	頭の中: "あたまのなか",
	猫: "ねこ",
};
const parts = {
	[kai]: voices["young-man-bright"]!,
	[shino]: voices["woman-firm"]!,
};
const home = join(import.meta.dir, "../../works/quantum-cat/voices");
export const out = join(
	import.meta.dir,
	"../../verification-reports/film/quantum-cat",
);
export const lines = scenes.flatMap(({ lines }) =>
	lines.flatMap(([view, , who, text]) => {
		if (!text || !who) return [];
		const voice = parts[who];
		const read = readOut(text, dictionary)
			.replaceAll(/[『』]/g, "")
			.replace("？。", "？　")
			// 外した間は画で取る。シノが強め合いを説明し始める語頭には一拍置く。
			.replace(/^……/, "")
			.replace(/^つよめあうところと/, "、つよめあうところと");
		const key = clipOf(read, { ...voice, pace: 1 });
		return [
			{ view, text, who, read, key, voice, file: join(home, key + ".mp3") },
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
		for (const [i, { file, voice, read, view }] of lines.entries()) {
			if (await Bun.file(file).exists()) continue;
			const wav = await larm.say(read, {
				model: voice.model!,
				voice: voice.voice,
			});
			await keepVoice(wav, file);
			console.log(i + 1, view);
		}
		const old = join(out, "unused");
		for (const f of new Bun.Glob("*.mp3").scanSync(home)) {
			if (lines.some((l) => l.file === join(home, f))) continue;
			await mkdir(old, { recursive: true });
			await rename(join(home, f), join(old, f));
		}
	} else throw new Error("voices.ts record | reads");
}
