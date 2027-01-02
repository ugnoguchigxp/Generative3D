/** bun scripts/ship.ts — the stages as one offline page, and the ships as portable GLBs. */
import { join } from "node:path";
import { carried } from "./play/worker";
import { folder } from "./ship/glb";
import { exportShips } from "./ship/export";
const root = join(import.meta.dir, "..");
const build = await Bun.build({
	entrypoints: [join(import.meta.dir, "ship/page.ts")],
	target: "browser",
	minify: true,
});
const code = await build.outputs[0]!.text();
const html = `<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>船の舞台</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;background:#101f2a;color:#f2ece0;display:grid;place-content:center;font:15px system-ui}
main{width:min(100vw,165vh,1920px)}header{display:flex;align-items:center;flex-wrap:wrap;gap:12px;padding:18px}
h1{font-size:19px;letter-spacing:.1em;margin:0 auto 0 0}input,select,button{background:#223b4b;border:1px solid #59717e;color:inherit;border-radius:5px;padding:7px;font:inherit}button{cursor:pointer;color:#202e37;background:#e1c28e;padding-inline:18px}details{padding:0 18px 13px}summary{cursor:pointer;color:#c6dce5}details div{display:flex;flex-wrap:wrap;gap:14px;margin-top:10px}label:not([hidden]){display:flex;gap:6px;align-items:center}input{width:6em}button:disabled,select:disabled{opacity:.55}canvas{display:block;width:100%;aspect-ratio:16/9}output{display:block;padding:6px;text-align:center}
</style>
<main><header><h1>船の舞台</h1><select id="kind" aria-label="船種"></select><select id="view" aria-label="見る場所"></select><select id="pose" aria-label="沈没時の姿勢" hidden></select><label id="cut-label" hidden>破断位置 <input type="number" aria-label="船尾からの破断位置" id="cut" min="11" max="89" step="1"> %</label><select id="time" aria-label="光と天候"><option value="day">昼</option><option value="evening">夕方</option><option value="night">夜</option><option value="rain">雨</option></select><select id="motion" aria-label="動き"><option value="underway">航行</option><option value="moored">停泊</option></select><button>再生</button></header>
<details><summary>寸法・塗装を変える</summary>
<div>
<label>全長 m<input name="long" type="number" step="any"></label>
<label>幅 m<input name="wide" type="number" step="any"></label>
<label>喫水 m<input name="draught" type="number" step="any"></label>
<label>乾舷 m<input name="freeboard" type="number" step="any"></label>
<label>装備<select name="outfit"><option value="standard">標準</option><option value="survey">測量船（ビーグル号）</option></select></label>
<label>帆<select name="canvas"><option value="set">満帆</option><option value="reefed">縮帆</option><option value="furled">帆を畳む</option></select></label>
<label>塗装<select name="paint"><option value="own">標準</option><option value="light">淡い灰</option><option value="dark">濃い灰</option><option value="navy">紺</option></select></label>
<label>傷み<select name="wear"><option value="used">使用中</option><option value="new">新品</option><option value="old">古い</option></select></label>
<label>種<input name="variant" type="number"></label>
<button id="reset">標準に戻す</button>
</div></details><aside style="text-align:center;color:#c6dce5;padding:0 12px 10px;font-size:13px">ドラッグで回転　ホイールで拡大・縮小　Shift＋ドラッグで船首・船尾へ移動　ダブルクリックで元の構図</aside><canvas></canvas><output></output></main>
<script>${await carried(root, code)}</script><script type="module">${code.replaceAll("</script", "<\\/script")}</script></html>`;
await Bun.write(join(folder, "ships.html"), html);
if (!Bun.argv.includes("--page")) await exportShips();
