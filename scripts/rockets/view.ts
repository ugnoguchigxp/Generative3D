import { closeNames } from "./close";
import { rocketNames } from "../../src/algorithms/rocket";
export async function sheet(folder: string) {
	const files: Record<string, string> = {};
	for (const name of [...rocketNames, ...closeNames])
		files[name] = Buffer.from(
			await Bun.file("models/rockets/" + name + ".glb").bytes(),
		).toString("base64");
	const build = await Bun.build({
		entrypoints: ["scripts/rockets-page.ts"],
		target: "browser",
		minify: true,
	});
	if (!build.success) throw new Error(build.logs.join("\n"));
	const code = await build.outputs[0]!.text();
	await Bun.write(
		folder + "/rockets.html",
		`<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>ロケット模型室</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#121b27;color:#e6ecf4;font:14px/1.5 system-ui,sans-serif;display:grid;grid-template-columns:300px 1fr;height:100dvh}
aside{background:#131c27;border-right:1px solid #364151;padding:26px;overflow:auto}
[hidden]{display:none!important}#reference button,#reference a,#poses button{font-size:12px;padding:6px 9px}#reference a{background:transparent}#reference nav{margin:8px 0}#reference{margin-bottom:14px}header,footer,nav{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
header{color:#88d9d1;font:bold 12px ui-monospace,monospace;letter-spacing:.14em;margin:0 0 26px}
small{color:#a0b3c9;display:block}button,select,a{border:1px solid #455367;background:#202d40;color:inherit;padding:8px 12px;font:inherit;border-radius:7px;text-decoration:none;cursor:pointer}
button:hover,a:hover,select:hover{border-color:#a8e6df;background:#324155}select{width:100%;margin:5px 0 14px}
h1{font-weight:540;font-size:clamp(16px,2vw,26px);margin:0 0 4px}
label{display:block;font-size:12px;color:#bbcadc}input{display:block;width:100%;margin:9px 0 15px;accent-color:#7fd9cf}
details{padding:6px 0;border-top:1px solid #344255}summary{cursor:pointer;margin:10px 0}
main{position:relative;display:grid;grid-template-rows:auto minmax(0,1fr) auto;min-width:0;min-height:0;background:radial-gradient(ellipse at 43% 45%,#374e65 0,#1e2c3e 55%,#101824)}
#view{min-height:0;min-width:0;overflow:hidden}canvas{display:block}section{padding:24px 30px 0}
#size{font:12px ui-monospace,monospace;letter-spacing:.08em;color:#a9c0d7}footer{padding:0 24px 20px;justify-content:center}footer button{background:#1a2839aa}
#save,#apply{background:#8ee0d0;color:#112135;font-weight:600}nav{margin:10px 0 18px}
dialog{color:#ecf0f5;background:#182332;border:1px solid #455367;border-radius:12px;width:min(600px,95vw)}dialog::backdrop{background:#070d16b8}
textarea{display:block;width:100%;height:57dvh;resize:vertical;background:#0d1725;color:#d3ece6;padding:12px;margin:10px 0;border-radius:6px;font:13px/1.5 ui-monospace,monospace}
#deployment{border:1px solid #405766;border-radius:10px;background:#192636;padding:12px;margin:0 0 16px}
#deployment nav{margin:0 0 12px;gap:6px}#deployment button{padding:6px 9px;font-size:13px}#play{background:#8ee0d0;color:#112135;font-weight:600;flex:1}#deployment input{margin-bottom:3px}
#progress{display:flex;justify-content:space-between;color:#cbdce9;font-size:12px}#elapsed{font-variant-numeric:tabular-nums}
#poses:empty{display:none}#result{color:#9dded5}#error{color:#ffa691;overflow-wrap:anywhere}
@media(max-width:700px){body{grid-template-columns:1fr;grid-template-rows:62% 38%}aside{order:2;padding:16px}header{display:none}section{padding:14px 20px 0}footer{padding:6px}footer button{font-size:12px;padding:6px 9px}}
</style>
<aside><header>◈ &nbsp; ROCKET COLLECTION &nbsp; / &nbsp; ${Object.keys(files).length}</header>
<label>参考機体<select id="name"></select></label>
<label>表示データ<select id="mode"><option value="0">計算モデル　遠景</option><option value="1" selected>計算モデル　全景</option><option value="2">計算モデル　接写</option><option value="file">完成 GLB</option></select></label>
<div id="deployment" hidden>
<nav><button id="stow">収納</button><button id="play">展開を再生</button><button id="deploy">展開完了</button></nav>
<div id="progress"><span id="phase"></span><span id="elapsed"></span></div><small id="measure" hidden></small>
</div>
<div id="reference"></div><nav id="poses"></nav>
<label>取り出す部品<select id="isolate"></select></label>
<label id="opening"><span id="open-label">分解・展開</span><input aria-label="分解・展開" id="open" type="range" min="0" max="1" step=".01" value="0"></label>
<details><summary>部品ごとに動かす</summary><div id="joints"></div></details>
<details id="test-fit"><summary>部品の干渉を調べる</summary><label>調べる部品<select id="part-a"></select></label><label>相手の部品<select id="part-b"></select></label><button id="contact">この姿勢で確認</button><p id="result" role="status"></p></details>
<nav><button id="reset">組立状態</button><button id="modify">構成を編集</button></nav>
<nav><a id="save">完成 GLB を保存</a></nav>
<small>ドラッグで回転、スクロールで拡大。右ドラッグで視点を移動できます。<br><br>模型の寸法は外観比較用の概算です。全景${rocketNames.length}機と接写用${closeNames.length}点を組立状態で保存できます。</small></aside>
<main><section><h1 id="title"></h1><div id="size"></div></section><div id="view"></div><footer><button data-yaw=".43" data-pitch=".085">斜め</button><button data-yaw="0">正面</button><button data-yaw="1.571">側面</button><button data-yaw="3.142">背面</button><button data-yaw="0" data-pitch="-1.5707">真下</button></footer></main>
<dialog id="edit"><h1>部品の構成</h1><small>単位は m、角度はラジアン。機体を選び直すと編集前の状態に戻ります。</small><textarea id="recipe" spellcheck="false"></textarea><p id="error"></p><nav><button id="apply">組み立てる</button><button id="close">閉じる</button></nav></dialog>
<script id="files" type="application/json">${JSON.stringify(files)}</script><script type="module">${code.replaceAll("</script", "<\\/script")}</script></html>`,
	);
}
