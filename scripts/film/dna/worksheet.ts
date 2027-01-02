/** 文字の並びと札の順を本編から変え、決まりを使って解けるかを確かめる。 */
import { join } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { turn } from "../../workshop";
import { out } from "./voices";
import { readPart } from "../json/source";
import type { Helix, Script } from "./parts";

const { mate } = await readPart<Helix>("works/dna/helix.json");
const { title } = await readPart<Script>("works/dna/script.json");

const problem = ["C", "T", "G", "A"] as const;
const paper = `<style>
@page{size:A4;margin:0}
*{box-sizing:border-box}
body{font:16px/1.5 "Hiragino Sans",sans-serif;margin:0;color:#193945;-webkit-print-color-adjust:exact}
article{width:210mm;height:296.8mm;position:relative;padding:14mm 16mm;break-after:page}
article:last-child{break-after:auto}
header,footer,section{display:flex;align-items:center;justify-content:space-between}
header{color:#246358;font-size:14px;letter-spacing:1.4px}
header b{border-top:4px solid #348378;padding-top:7px}
header div{border-bottom:1px solid #718883;width:47%;padding-bottom:5px}
h1{font:800 34px/1.25 "Hiragino Sans";margin:15px 0 8px;letter-spacing:1.3px}
h2{margin:10px 0 4px;font-size:20px;line-height:35px}
h2 span{display:inline-block;background:#215651;color:white;width:34px;text-align:center;border-radius:50%;margin-right:12px}
p{margin:5px 0}
small,aside{color:#426166;font-size:14px}
strong{color:#246358}
.ladder{padding:2px 0}
.ladder div{border-top:6px solid #be9359;border-bottom:6px solid #429382;display:grid;grid-template-columns:repeat(4,75px);gap:12px 16px;padding:8px 14px}
i{font:700 26px/45px Helvetica,sans-serif;text-align:center;border-radius:9px;background:#c5c2e3;height:45px}
i:nth-child(2){background:#b4e4d5}
i:nth-child(3){background:#eeb5a7}
i:nth-child(4){background:#f1d497}
i:nth-child(n+5){background:#fff;border:1.6px solid #517875}
aside{margin:9px 0;padding:9px 16px;background:#eff6f2;border-left:4px solid #348378}
.rule{height:33px;border-bottom:1px solid #83958b}
table{border-collapse:collapse;text-align:center;font-size:16px;line-height:1.55}
th{background:#eaf3f1}td,th{border:1px solid #93a6a5;padding:6px 12px}
td{min-width:98px;height:43px}
section p{width:43%}
footer{position:absolute;bottom:12mm;left:16mm;right:16mm;border-top:1px solid #79918d;padding-top:9px;font-size:13px;letter-spacing:1px;color:#496664}
a{color:#205e63;text-decoration:underline}
.answer{font-size:15px;line-height:1.55}
.answer h2{margin:9px 0 3px;font-size:18px}
.answer h1{font-size:29px}
.answer table{margin:12px 0;width:100%;text-align:left;font-size:14px}
.answer td{height:auto;padding:5px 10px}
.answer th{white-space:nowrap}
</style>`;
const heading = (heading: string, n = 0) =>
	`<h2>${n ? `<span>${n}</span>` : ""}${heading}</h2>`;
const footer = (n: number) =>
	`<footer><b>${title}</b><span>${n === 1 ? "考えるシート" : "教える方へ"}　${n} / 2</span></footer>`;
const html = `<!doctype html><html lang="ja"><meta charset="utf-8"><title>${title}　考えるシート</title>${paper}<body>
<article>
<header><b>見て、書いて、話そう　｜　本編 15分</b><div>名前</div></header>
<h1>${title}</h1>
<p><b>見る前に</b>　丸だけの家族と、しわだけの家族。かけ合わせると、子の豆はどんな形？</p><div class="rule"></div>
${heading("かくされた文字を当てよう", 1)}
<p>今度はちがう並びのDNAです。下のわくに、相手の文字を書こう。</p>
<section class="ladder"><div>${problem.map((l) => "<i>" + l + "</i>").join("")}<i></i><i></i><i></i><i></i></div>
<aside><b>ヒント</b>　Aの相手はT。<br>Gの相手は何だっけ？</aside></section>
<p>片方だけで、もう片方が分かるのはなぜ？</p><div class="rule"></div>
${heading("しわになるのは、どの組？", 2)}
<p>この豆は「道具」の札が一まいでもあれば丸くなります。「―」は道具を作れない札。<br>花粉の札の順が変わったよ。四つのマスに「丸」か「しわ」を書こう。</p>
<section><table><tr><th>もらう札</th><th>花粉　―</th><th>花粉　道具</th></tr><tr><th>卵　道具</th><td></td><td></td></tr><tr><th>卵　―</th><td></td><td></td></tr></table>
<p>丸い豆を見ただけで、どの札を<br>持っているか分かるかな？<br><br>分かる　・　分からない</p></section>
${heading("豆のひみつを、友だちに教えよう", 3)}
<p>道具が作れないと、どうして、かわいた豆にしわができるのかな？<br>「糖（とう）」「水」「ちぢむ」を使って、絵か文で表してみよう。</p>
<div class="rule"></div><div class="rule"></div>
${heading("きみの体の中では？", 4)}
<p>ほっぺたと脳（のう）の細胞は、ほとんど同じ本を持っています。使い方のちがいは？</p>
<div class="rule"></div>
${footer(1)}</article>
<article class="answer">
<header><b>教える方へ　｜　答えと問い返し</b><strong>DNAと、消えたしわ</strong></header>
<h1>親から何を受け取ったのか、話してみる</h1>
<p>丸い豆だけの家系と、しわ豆だけの家系をかけ合わせると、子の代は全部丸くなります。最初の予想を残し、最後に「今ならどう描く？」と聞きましょう。</p>
${heading("決まった相手がいる", 1)}
<p>左から <b>${problem.map((b) => mate[b]).join("・")}</b>。AとT、GとCが対になります。紙の上下を交代でかくし、どちらからでも残りの列を当てられることを確かめます。DNAを写すときは、元の鎖が一本ずつ別々のお手本になり、それぞれに新しい鎖ができます。</p>
${heading("見た目だけでは分からない", 2)}
<p>上の段は<b>丸・丸</b>、下の段は<b>しわ・丸</b>。丸くても、横棒の札を一枚持っていることがあります。この例でしわになる確率は4分の1。四つ取るたびに必ず一つ出る、という決まりではありません。</p>
<aside><b>よくある取りちがえ</b>　DNAのはしご一つに鎖が二本あります。花粉と卵から一つずつ受け取るのは、この遺伝子の二つのコピーです。二本の鎖を両親から一本ずつ受け取るわけではありません。</aside>
${heading("ふくらんだほうが、よくちぢむ", 3)}
<p>この豆で、でんぷんの枝分かれを作るたんぱく質ができないと、でんぷんが減って糖が多く残ります。育つ間に水を多く取りこみ、乾くと大きく縮んでしわができます。<strong>伝わるのは、道具の作り方を記したDNAの情報です。</strong></p>
${heading("細胞ごとに、開くページが違う", 4)}
<p>同じ人の皮膚と脳の細胞には、ほぼ同じDNAがあります。どんな遺伝子を使うかで作られるたんぱく質が変わり、違う仕事ができます。<a href="https://www.genome.gov/about-genomics/fact-sheets/Epigenomics-Fact-Sheet">細胞ごとの違い</a></p>
<aside><b>次の日に、絵をかくして</b>　「しわになる豆が、育つときは大きくふくらむって、本当？」と聞きます。まずはヒントなしで。糖が多く残ること、水を多く吸うこと、乾いたときの縮み方を結びつけて話せるかが目安です。</aside>
${heading("発見の三つの節目")}
<table>
<tr><th>1869年</th><td><a href="https://www.genome.gov/25520232/online-education-kit-1869-dna-first-isolated">ミーシャー</a>が白血球から、DNAを含む物を取り出す。</td></tr>
<tr><th>1944年</th><td><a href="https://www.genome.gov/25520250/online-education-kit-1944-dna-is-transforming-principle">エイブリーら</a>が細菌の性質の変化を伝える物質はDNAだと示す。</td></tr>
<tr><th>1952〜53年</th><td><a href="https://www.kcl.ac.uk/the-story-behind-photograph-51">フランクリンとゴスリングの写真51</a>などが手がかりに。ワトソンとクリックが二重らせんの模型を発表。</td></tr>
</table>
<small>もっと調べる　<a href="https://cs.brown.edu/people/rblumber/MendelWeb/archive/Mendel.Experiments.html">メンデルの記録</a>　／　<a href="https://www.jic.ac.uk/advances/a-history-of-wrinkled-seeded-research-in-pea/">豆のしわができる仕組み</a>　／　<a href="https://www.genome.gov/about-genomics/fact-sheets/Deoxyribonucleic-Acid-Fact-Sheet">DNAの仕組み</a></small>
${footer(2)}</article></body></html>`;

const leave = await turn("browser", 2);
try {
	const browser = await chromium.launch({ args: ["--mute-audio"] });
	try {
		const page = await browser.newPage({
			viewport: { width: 800, height: 1125 },
		});
		await page.setContent(html);
		await page.emulateMedia({ media: "print" });
		await page.evaluate(() => document.fonts.ready);
		const sheets = page.locator("article");
		for (let i = 0; i < 2; i++) {
			const sheet = sheets.nth(i);
			const space = await sheet.evaluate((el) => {
				const last = el.querySelector("footer")!;
				return (
					last.getBoundingClientRect().top -
					last.previousElementSibling!.getBoundingClientRect().bottom
				);
			});
			const bytes = await sheet.screenshot();
			await sharp(bytes)
				.webp({ quality: 86 })
				.toFile(join(out, "sheet-" + (i + 1) + ".webp"));
			if (space < 8)
				throw new Error("余白が足りません " + (i + 1) + " " + space);
		}
		const pdf = await page.pdf({
			path: join(out, "worksheet.pdf"),
			printBackground: true,
			preferCSSPageSize: true,
		});
		if ((pdf.toString("latin1").match(/\/Type\s*\/Page\b/g) ?? []).length !== 2)
			throw new Error("用紙は2ページです");
	} finally {
		await browser.close();
	}
} finally {
	leave();
}
