# 食卓と机の小物

[models/tabletop](../models/tabletop/) の GLB は1点 50,000 バイト以下。長さの単位はメートルで、机の面を Y=0 に置く。上は +Y、本を読む人の側が +Z、筆記具や食器の先端は +X。作品からは `new URL("../../models/tabletop/quill.glb", import.meta.url)` のように参照できる。Three.js の `GLTFLoader` で読める。頂点には `KHR_mesh_quantization`、絵がある物には `EXT_texture_webp` を使い、画像は GLB に収めてある。

| ファイル名（拡張子 .glb） | 形と使い方 |
| --- | --- |
| `knife`、`fork`、`spoon` | 木柄のナイフ、四本刃のフォーク、くぼみのあるスプーン。長さは順に 212、199、198 mm |
| `chopsticks` | 230 mm の箸。`near` が手前、`far` が奥。両方とも持つ位置を中心に回る |
| `book`、`open-book` | 方位図をあしらった上製本と帆船の挿絵の見開き。表紙は `cover`、見開きは `left-page`、`right-page` の材質の画像を差し替えられる |
| `dictionary` | 索引の付いた厚さ 58 mm の英語辞典。表紙は `cover` |
| `memo` | リングメモ。罫線と綴じ穴の絵は `ruled` |
| `loose-sheet`、`letter` | 同じ折り目の白紙と地図入りの手紙。140 × 196 mm。表面は `message` |
| `envelope` | 星形の封蝋を押した封筒。`seal` が封の中心 |
| `pencil`、`quill`、`brush` | 六角鉛筆、羽ペン、毛筆。鉛筆の軸色は `lacquer`、刻印は `imprint` |
| `fountain-pen` | 万年筆。軸の `pen` とキャップの `cap` が独立。`cap` を Y 軸に半回転して `closedCap` に移すと閉まる |
| `inkwell` | インク壺。`bottle` が本体、`stopper` が栓。`closedStopper` が閉位置、`dip` が液面 |
| `ruler` | 15 cm 定規。`zero` と `end` が目盛りの両端 |
| `eraser`、`paper-clip` | 紙ケース付きの消しゴムと金属製のクリップ |
| `scissors` | はさみ。`upper` と `lower` がねじの中心を共有する。Y 軸にそれぞれ約 +10 度、−10 度回すと閉じる |

ファイルの `scene.extras` は Three.js の `gltf.scene.userData` で読める。`grip` は握る位置、`tip` は先端。座標は読み込み時のシーンのローカル座標で、部品を動かした後はその分を変換する。可動部は `gltf.scene.getObjectByName("near")` のように取れる。ページの画像は左上が UV の (0, 0)。Three.js で差し替えるときは `texture.flipY = false`、色空間は `SRGBColorSpace` にする。

## シアターで使う

台本の `letter` は `values.binding` で紙の形と紙面を選べます。幅 `wide` と奥行き `deep` は見開き全体、または紙束全体の寸法です。両手で持つ、机に置く、ペンで書くといった動作の指定はどの形でも同じです。

| `binding` | 画面に出る物 |
| --- | --- |
| `loose`（既定）・`stack` | １枚の紙・少しずらして重ねた紙束。紙面は `says` で選ぶ |
| `grid` | 表を印刷した紙 |
| `pad` | 上にリングのある罫線入りの手帳 |
| `notebook`・`ledger` | 手書きの見開き・欄のある帳簿 |
| `journal`・`article` | ２段組の雑誌・１段組の論文 |

紙面の筆跡や罫線は雰囲気を出すためのものです。解説で読む数字、図、題字は作品で用意し、[`printOn`](../film/tabletop.ts) で該当する材質に載せます。手に持つペンは `pointed` で芯先を原点に合わせてから動かします。

台本で `pen` の `like` に `pen`、`quill`、`brush`、`pencil` を指定すると、万年筆、羽根ペン、毛筆、鉛筆を使います。`chopsticks` は川に流して拾うときも同じ箸です。砂に描く棒（`like: "stick"`）と地図（`says: "map"`）は元の形を使います。再生ページには[台本から選んだモデル](../scripts/play/stock.ts)だけを同梱します。

## 作り直しと検査

形と絵の原本は [scripts/tabletop](../scripts/tabletop/)。形の寸法は mm で指定する。書き出す前に面の向きや法線、UV、GLB の仕様、容量を検査し、不合格の物は `verification-reports/models/tabletop/rejected/` に置く。

- 一覧は `bun run film catalog models/tabletop/`
- 全点の再生成は `bun scripts/tabletop.ts`。指定した物だけなら `bun scripts/tabletop.ts spoon memo`
- 形と裏面の確認は `bun scripts/look.ts models/tabletop/spoon.glb`
- 容量と寸法、可動部、ページの検査は `bun run verify test/tabletop.test.ts test/finished-models.test.ts test/kept-files.test.ts`

