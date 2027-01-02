/** bun scripts/atlantic/voices.ts reads | record。字幕はそのまま、収録にだけ辞書を使う。 */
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

const { script } = await readPart<Script>("works/atlantic/script.json");

const dictionary = {
	船室: "せんしつ",
	一本分: "いっぽんぶん",
	今朝早く: "けさ、ハヤク",
	交替: "コウタイ",
	もう直りましたか: "もう、ナオリましたか",
	真っただ中: "まっただなか",
	一方: "いっぽう",
	端: "はし",
	三度も: "さんども",
	十分の一を: "じゅうぶんのいちを",
	一つの: "ひとつの",
	数か月: "すうかげつ",
	数時間: "すうじかん",
	数週間: "すうしゅうかん",
	上々: "じょうじょう",
	ひと言: "ひとこと",
	夜も: "よるも",
	一度でも: "いちどでも",
	"Both O.K.": "ボウス、オーケー。",
	翌年も: "よくねんも",
	七年前: "ななねんまえ",
	七年ぶり: "ななねんぶり",
	十一年前: "じゅういちねんまえ",
	十日後: "とおかご",
	十日: "とおか",
	六日後: "むいかご",
	二年半: "にねんはん",
	三年: "さんねん",
	一年: "いちねん",
	八年前: "はちねんまえ",
	十年以上: "じゅうねんいじょう",
	朝八時前: "あさはちじまえ",
	夜十時過ぎ: "よるじゅうじすぎ",
	九時二十八分: "くじにじゅうはっぷん",
	九日間: "ここのかかん",
	十分の一: "じゅうぶんのいち",
	二度目: "にどめ",
	三度目: "さんどめ",
	四百通: "よんひゃくつう",
	一文字: "ひともじ",
	一隻: "いっせき",
	二隻: "にせき",
	一本目: "いっぽんめ",
	二つ: "ふたつ",
	針金: "はりがね",
	綱: "つな",
	爪: "つめ",
	出航: "しゅっこう",
	九十九: "きゅうじゅうきゅう",
	今朝: "けさ",
	海底: "かいてい",
	地球儀: "ちきゅうぎ",
	湾: "わん",
	光ファイバー: "ひかりファイバー",
	光の: "ひかりの",
	光に: "ひかりに",
	敷く: "しく",
	後ろ: "うしろ",
	真ん中: "まんなか",
	分かった: "わかった",
	行っても: "いっても",
	荷物: "にもつ",
	空港: "くうこう",
	一週間: "いっしゅうかん",
	大西洋: "たいせいよう",
	大喜び: "おおよろこび",
	覆い: "おおい",
	兄弟: "きょうだい",
	家族: "かぞく",
	今度: "こんど",
	手紙: "てがみ",
	知らせ: "しらせ",
	取る: "とる",
	文字: "もじ",
	今も: "いまも",
	時代: "じだい",
	口: "くち",
	切り口: "きりくち",
	日も: "ひも",
	書類: "しょるい",
	思い出: "おもいで",
	二時間: "にじかん",
	一人: "ひとり",
	暗い: "くらい",
	手で: "てで",
	世話: "せわ",
	見届け: "みとどけ",
	振り: "ふり",
	岸: "きし",
	今は: "いまは",
	神さま: "かみさま",
	大丈夫: "だいじょうぶ",
	車輪: "しゃりん",
	浜: "はま",
	海岸: "かいがん",
	通信: "つうしん",
	"1858年": "せんはっぴゃくごじゅうはちねん",
	"1865年": "せんはっぴゃくろくじゅうごねん",
	"1866年": "せんはっぴゃくろくじゅうろくねん",
	七年後の: "ななねんごの、",
	七月: "しちがつ",
	八月: "はちがつ",
	八月十七日: "はちがつじゅうしちにち",
	九月二日: "くがつふつか",
	九月八日: "くがつようか",
	夜中の一時少し前: "よなかのいちじ、すこしまえ",
	三千: "さんぜん",
	三センチ: "さんセンチ",
	七本: "ななほん",
	三分の二: "さんぶんのに",
	一本: "いっぽん",
	二本: "にほん",
	三か所: "さんかしょ",
	もう一度: "もういちど",
	五時四十五分: "ごじ、よんじゅうごふん",
	一か所: "いっかしょ",
	三つ: "みっつ",
	甲板: "かんぱん",
	技師: "ぎし",
	通信士: "つうしんし",
	巻いた: "まいた",
	日曜日: "にちようび",
	船べり: "ふなべり",
	船乗り: "ふなのり",
	丸: "まる",
	島: "しま",
	手もと: "てもと",
	その朝: "そのあさ",
	逆回り: "ぎゃくまわり",
	手ごたえ: "てごたえ",
	船じゅう: "ふねじゅう",
	本船: "ほんせん",
	的: "まと",
	数日後: "すうじつご",
	北アメリカ: "きたアメリカ",
	グレート・イースタン号: "グレートイースタンごう",
	メドウェイ号: "メドウェイごう",
	オールバニ号: "オールバニごう",
	ニューファンドランド島: "ニューファンドランドとう",
	端っこ: "はしっこ",
	船の上: "ふねのうえ",
	銅: "どう",
	通った: "とおった",
	目印: "めじるし",
	翌年: "よくねん",
	浮き: "うき",
	合図: "あいず",
	石だ: "いしだ",
	力: "ちから",
	傷んだ: "いたんだ",
	目盛り: "めもり",
	鏡ではね返して: "鏡で、跳ね返して",
	計器: "けいき",
	磁石: "じしゃく",
	片方: "かたほう",
	船の中: "ふねのなか",
	お話し: "おはなし",
};

const home = join(import.meta.dir, "../../works/atlantic/voices");
export const out = join(
	import.meta.dir,
	"../../verification-reports/film/atlantic",
);
export const lines = script.flatMap(({ lines }) =>
	lines.flatMap(([, id, text, role]) => {
		if (!text) return [];
		const voice =
			voices[
				role.startsWith("フィールド")
					? "man-calm"
					: role.startsWith("兄")
						? "older-man-kind"
						: role
							? "young-man-serious"
							: "young-woman-calm"
			]!;
		const read = readOut(text, dictionary);
		const key = clipOf(read, { ...voice, pace: 1 });
		return [
			{
				id,
				voice,
				who: role || "語り",
				text,
				read,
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
		for (const { id, read, file, voice } of lines) {
			if (await Bun.file(file).exists()) continue;
			console.log(id, read);
			const bytes = await larm.say(read, {
				model: voice.model!,
				voice: voice.voice,
			});
			await keepVoice(bytes, file);
		}
		for (const name of new Bun.Glob("*.mp3").scanSync(home)) {
			if (lines.some((line) => line.file === join(home, name))) continue;
			await mkdir(join(out, "unused"), { recursive: true });
			await rename(join(home, name), join(out, "unused", name));
		}
	} else throw new Error("voices.ts reads | record");
}
