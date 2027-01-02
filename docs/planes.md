# 飛行機

年代の違う飛行機7機のモデルです。形も塗装も値の表から作ります。GLB は塗装ごとに1つで、どれも 50,000 バイト以下です。実寸（メートル）です。

| 名前 | 機体 | 塗装（`-` の後ろ） |
| --- | --- | --- |
| `flyer` | ライトフライヤー（1903年） | なし：生成りの布　`aged`：百年たった布と木 |
| `camel` | 複葉機 ソッピース キャメル（1917年） | なし：陸軍の茶　`naval`：海軍の縞　`clear`：生成りの布と青い機首 |
| `hurricane` | プロペラ機 ハリケーン Mk I（1940年） | なし：茶と緑　`desert`：砂漠　`night`：夜間の黒 |
| `zero` | プロペラ機 零戦 21型（1941年） | なし：開戦のころの灰緑色　`green`：後期の濃緑、白い縁の日の丸　`patchy`：現地で塗り重ねたまだら |
| `schwalbe` | 初期のジェット機 Me 262 A-1a（1944年） | なし：緑の迷彩と斑点　`grey`：灰色　`bare`：無塗装と継ぎ目のパテ |
| `tomcat` | F-14 トムキャット | なし：灰色と白　`quiet`：低視認の灰色　`black-tails`：黒い尾翼 |
| `lightning` | F-35A | なし：米空軍の灰色　`japan`：航空自衛隊　`aggressor`：敵役の迷彩 |

ファイルは `models/planes/<名前>[-<塗装>].glb`、Blender で開ける原本は `scripts/planes/<名前>.blend` です。

## 使い方

圧縮してあるので、読む側に meshopt が要ります。Blender では GLB を開けません。原本の `.blend` を開きます。

```ts
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const { scene } = await loader.loadAsync(
	new URL("../../models/planes/hurricane-desert.glb", import.meta.url).href,
);
scene.getObjectByName("prop")!.rotation.z = seconds * 42;
```

機首は +z、上は +y、左の翼は +x です。引き込み脚の機体は、脚を上げた形です。

| 部品 | 何か |
| --- | --- |
| `body` | 機体。塗装の絵を1枚持つ |
| `canopy` | 風防のガラス。材料が別なので、作品のガラスに替えられる |
| `pilot` | 乗る人（トムキャットは2人） |
| `prop`、フライヤーは `prop-left`・`prop-right` | プロペラ。`rotation.z` で回る。フライヤーの2つは逆に回す |
| `wing-left`・`wing-right`（トムキャットだけ） | 動く翼。`rotation.y` を左は +、右は − に 0〜48 度回すと、広げた形から後ろへたたむ |

## 塗装を足す

`scripts/planes/<名前>.py` の `LIVERIES` に1つ足します。塗装は、下から順に重ねる塗りの並びです。どの塗りも場所（前後・左右・高さ）と面の向きだけで決まるので、どの機体にも使えます。

```py
"racer": ([plain("8f4a44"), stripes(["d2cdbf"], "body", 5.0, 0.3), text("7", "body", (5.6, 0.0), 0.6, "d2cdbf"), seams(LINES), worn()], COMMON),
```

塗りは `scripts/planes/paint.py` にあります。

- 面：`plain`（一色）、`bands`（波打つ迷彩）、`splinter`（直線の迷彩）、`mottle`（斑点）、`under`（下面）、`part`（範囲を決めて塗る）、`stripes`（縞）
- 印：`rings`（円）、`star`、`cross`、`text`（数字と、`STROKES` にある英字）
- 質感：`seams`（継ぎ目）、`ribbed`（布の下の骨）、`soot`（すす）、`slots`（銃口）、`worn`（むら）

```sh
bun scripts/planes/make.ts hurricane              # 1機を全部の塗装で
LIVERIES=racer bun scripts/planes/make.ts hurricane   # 1つの塗装だけ試す
```

1つの塗装だけを試すと、その GLB だけを書きます。原本の `.blend` は、全部の塗装で作ったときに置き換わります。`LIVERIES` から消した塗装の GLB も、そのときに消えます。

50,000 バイトに入るまで、絵の品質を下げます。それでも入らないか、GLB の検査に落ちた物は `models/planes/` に入れず、`verification-reports/planes/work/faulty/` に出します。

## 機体を足す

機体は、[合う物が無いときだけ](../.agents/skills/film-assets/SKILL.md#作ってよいとき)足します。先に `bun scripts/search.ts find "大型の旅客機"` で、いまある物を探します。

`scripts/planes/<名前>.py` に `AT`（回る中心）、`shape()`、`LIVERIES` を書き、`make.ts` の `planes` に名前を足します。寸法は図面のとおりに、機首から後ろへ x、右へ y、上へ z で書きます。胴体の断面、翼の平面形、風防、プロペラ、支柱は `parts.py` の関数に表で渡します。
