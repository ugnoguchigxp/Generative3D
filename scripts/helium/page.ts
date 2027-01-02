/** 音声、二人の身体データと模型を埋め込む。撮影台本の時刻は上映に使うコマから採る。 */
import { join } from "node:path";
import { episodePage } from "../film/episode-page";
import { secondsOfMp3 } from "../sound/mp3";
import { out } from "./voices";
import { readPart } from "../film/json/source";
import type { Cuts, Script, Timing } from "./parts";

const { angles, shots } = await readPart<Cuts>("works/helium/cuts.json");
const { title, scenes, credit, label } = await readPart<Script>(
	"works/helium/script.json",
);
const { fps, total } = await readPart<Timing>("works/helium/timing.json");

const stamp = (n: number) =>
	[Math.floor(n / fps / 60), Math.floor(n / fps) % 60, n % fps]
		.map((x) => String(x).padStart(2, "0"))
		.join(":");
const mix = await Bun.file(join(out, "mix.mp3")).bytes();
if (secondsOfMp3(mix) !== total / fps)
	throw new Error("音と映像の尺が違います。mix.ts を実行してください。");
const manuscript = [
	"# 「" + title + "」",
	"夕方の天文台。リツがミナに語るのは、手の届く石より先に、太陽で手がかりが見つかった話。リツが読んだ記録を思い浮かべると、当時の光景に切り替わり、研究者自身の言葉が聞こえる。記録はそれぞれ別の声で抄訳を朗読する。",
	"- **ミナ**　標本のすぐ前に立つ。髪を結び、えんじ色のカーディガン。答えを思いつくと、つい口に出る。\n- **リツ**　眼鏡に青緑のシャツ。読んだ本や手紙をミナに紹介し、一緒に実験する。\n- **ロッキャー**　フランクランドと立てた水素の仮説が、観測でどう変わったかを語る。\n- **ラムゼー**　回想、妻への手紙、実験報告から、石のガスとアルゴンを比べた経緯を語る。\n- **クルックス**　1895年の報告を抄訳して朗読。二本の管の光を測る。\n- **アルゴン**　空気中にある気体。実演では放電管と九本の線の模型で示す。",
	"第4稿　／　全" +
		scenes.length +
		"場面　／　" +
		shots.length +
		"カット　／　" +
		stamp(total) +
		"　（分・秒・コマ、毎秒24コマ）。台詞は最初のカットに記す。次のカットにも声が続く。",
];
for (const [i, scene] of scenes.entries()) {
	manuscript.push(
		"## " + (i + 1) + "　" + scene.name,
		"> " + scene.direction,
		"| # | 開始 | 画角 | 動き | 台詞・語り |\n| ---: | :--- | --- | --- | --- |\n" +
			shots
				.map(({ beat, angle, action, start }, n) => {
					if (beat.scene !== i) return "";
					const dialogue =
						start !== beat.start
							? ""
							: beat.text
								? "**" +
									label(beat.who, beat.view) +
									"**　" +
									beat.text +
									(beat.pause ? "（間 " + beat.pause + "秒）" : "")
								: beat.view === "note"
									? credit
									: "（声なし " + beat.pause + "秒）";
					return (
						"| " +
						(n + 1) +
						" | " +
						stamp(start) +
						" | " +
						angles[angle] +
						" | " +
						action +
						" | " +
						dialogue +
						" |"
					);
				})
				.filter(Boolean)
				.join("\n"),
	);
}
manuscript.push(
	"## 朗読に使った記録と実演の資料",
	"- [ノーマン・ロッキャーの報告（1895年）](https://upload.wikimedia.org/wikipedia/commons/1/1f/Nature_%28IA_naturelo52londuoft%29.pdf#page=50)　黄線の観測、水素の仮説、連動する線と仮の名前。\n- [ウィリアム・ラムゼーの回想（1901年）](https://en.wikisource.org/wiki/Popular_Science_Monthly/Volume_59/October_1901/The_Inert_Constituents_of_the_Atmosphere)　アルゴンの探索、手紙の内容、石から出たガスの線、正体の確認を抄訳。\n- [ラムゼーが妻に宛てた手紙（1895年3月24日）](https://electricscotland.com/history/other/Sir-William-Ramsay.pdf#page=153)　試料とアルゴンの同時観測と、目立つ黄線。\n- [ラムゼーとクルックスの報告（1895年）](https://upload.wikimedia.org/wikipedia/commons/3/30/The_chemical_news._Volume_71%2C_January_-_June_1895._%28IA_s713id13691740%29.pdf#page=153)　測定を頼んだ理由、二本の管、一本のまま残る黄線、ナトリウムとの同時観測と測定結果。\n- [ラムゼーの手紙の続き（伝記137頁）](https://electricscotland.com/webclans/ntor/sirwilliamramsay00tildrich.pdf#page=161)　電報を受け取った驚き。\n- [NISTのヘリウムの波長表](https://physics.nist.gov/PhysRefData/Handbook/Tables/heliumtable2.htm)　青・緑・黄色の代表線。\n- [NISTのアルゴンの波長表](https://physics.nist.gov/PhysRefData/Handbook/Tables/argontable2.htm)　中性のアルゴンの線を九本選んだ。実演の図は線の位置を比べるもので、明るさや本数は実際と異なる。",
);
await Bun.write(join(out, "script.md"), manuscript.join("\n\n") + "\n");

// 再生画面は全作共通。場面と行の一覧は works/helium/episode.json にある。
await episodePage(join(import.meta.dir, "../../works/helium/main.json"));
