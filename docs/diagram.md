# プレゼンテーション用の図を描く

ガントチャート、矢羽、三角形、フロー図を一枚の Canvas に描けます。入力は TypeScript の値か、同じ形の JSON です。日程や進捗の計算、分岐条件の評価は行いません。Mermaid の構文は読み込みません。

| 見せたいこと | 選ぶ図 | 作例の名前 |
| --- | --- | --- |
| 展示会の準備で、どの作業が並行し、どこまで進んだか | 工程表・ガントチャート（Gantt chart） | `schedule` |
| 試作から改善まで、何をどの順にするか | 矢羽根・シェブロン（chevrons）と三段のピラミッド図 | `steps` |
| 展示台の設計で、何と何を両立させたいか | 三角形の頂点を使う三者関係図 | `aspects` |
| 試作品が条件を満たさないとき、どの工程に戻るか | Mermaid 風のフローチャート（flowchart） | `review` |

[作例の入力](../test/diagram-samples.ts)は `drawDiagram` の第2引数に渡せます。映像の中に掲示する場合は、[図解パネルの説明と設置例](../catalog/parts/diagram/index.md)を参照してください。`bun scripts/notes.ts --find="図解 差し戻し"` でも探せます。

## 一枚描く

```ts
import { drawDiagram } from "../src/parts/diagram";

const canvas = document.createElement("canvas");
canvas.width = 1280;
canvas.height = 720;
const plan = drawDiagram(canvas.getContext("2d")!, {
  kind: "column",
  title: "目的から作業へ",
  items: [
    { kind: "triangle", layers: ["目的", "方針", "作業"] },
    { kind: "chevrons", items: ["試作", "検証", "改善"] },
  ],
});
document.body.append(canvas);
for (const issue of plan.issues) console.warn(issue.where, issue.reason);
```

`drawDiagram(描画先, 値, 種 = 0, オプション)` は Canvas の寸法に合わせて文字を測り、描いた内容を `Plan` として返します。オプションの `font` は CSS のフォントファミリー、`background` は背景色です。既定は白で、`"transparent"` を指定すると既存の絵の上に描けます。ウェブフォントは読み込みを待ってから呼びます。

## 図を選ぶ

[設計書](../spec/.archived/presentation-diagrams-2026-12-30.md)には4例の JSON と読み方を載せています。

| `kind` | 指定のしかた |
| --- | --- |
| `gantt` | `columns` の順に左から1列目。各行は `{ id, label, bar: [3, 6], text: "50%" }` のように指定します。両端を含む4列です。`bar` の代わりに `mark: 9` と書くと9列目の中央に節目を描きます。`edges` を省けば接続線はありません。 |
| `chevrons` | `items` に文字列か `{ label, detail, fill }` を並べます。`tip` と `notch` は先端と切り欠きの長さ、`gap` は隙間です。最初の後端を平らにする `flatStart` は標準で有効、最後の先端を平らにする `flatEnd` は標準で無効です。 |
| `triangle` | 単体は `label`、段分けは `layers`、三者関係は `vertices: ["見やすさ", "強度", "費用"]` と `center: "展示台"` を指定します。頂点の順は通常は上、左下、右下。`inverted: true` で上下を反転しても段の語順は上からです。 |
| `flow` | `nodes` に `{ id, label, shape }` を、`edges` に接続を並べます。形は `rect`（標準）、`round`、`diamond`、`circle`、`ellipse`。箱の中心を `at: [x, y]` で指定できます。 |
| `shape` | `shape` にフロー図の5種、`trapezoid`、`parallelogram`、`arrow`、`doubleArrow`、`polygon` を指定できます。多角形の `points` は輪郭をたどる順に並べた座標です。 |
| `row`、`column`、`text` | `items` を横か縦に並べます。子の `weight` で配分を、親の `gap` で間隔を変えます。凡例や説明文には `{ kind: "text", label: "◆ 開幕" }` を使えます。 |

矢羽、フロー図、太い矢印は `direction` に `LR`（右向き、標準）、`RL`（左）、`TB`（下）、`BT`（上）を指定できます。

接続は同じガントかフロー図の中の ID を使います。`{ from: "check", to: "try", label: "いいえ" }` は「try」側に矢先が付きます。`arrow: "none"` は線のみ、`"both"` は両矢印。フロー図の戻り道は `via` に `top`、`bottom`、`left`、`right` のいずれかを指定できます。別の図では同じ ID を再利用できます。

### 線や文字の位置を調整する

- ガントの横軸には日付や週名など、任意の文字列を使えます。ほかの図と横に並べて日付が途中で折り返されたら、工程表を画面の横幅いっぱいに描いてください。作例の `50%` は棒に表示する文字で、棒の長さは開始列と終了列で決まります。
- フロー図は箱を置いた後で接続する辺を選びます。例えば `LR` でも、`at` で右に置いた「下書き」から左に置いた「校正」へつなぐと、下書きの左辺から校正の右辺に矢印が向かいます。
- 分岐名は線上か、箱と線を避けた余白に置きます。離れるときは短い点線で元の線を示します。線の `fill` で文字の背景色を指定できます。既定は白です。
- ガントでは途中の行の棒や文字を避けて線を回します。節目に複数の線が集まる場合は、矢先をひし形の斜辺に分けて置きます。
- 縦の矢羽の `detail` は各項目の右にそろいます。多角形の `label` は指定した輪郭の内側に置きます。

## 文字と注釈

`title` は見出し、`padding` は図の余白です。図形の `fill` は塗り、`stroke` は枠の色、`line` は太さ、`dash` は破線の長さの列です。文字には `ink`、`size`、`align`（`left`、`center`、`right`）を使います。

`notes` は図の上に重ねる注釈の配列です。囲みは `frame`、下括弧は `bracket`、引き出し線は `leader`、吹き出しは `callout` です。例えば次の値で、右上の説明から左下に線を引けます。

```json
{ "kind": "callout", "box": [0.6, 0.7, 0.35, 0.2], "label": "注目", "target": [0.25, 0.3] }
```

`box` は左下の x、y、幅、高さの順です。`box`、`target`、`points`、`at` は各図の領域の左下が [0, 0]、右上が [1, 1]。`box: [0.8, 0.8, 0.2, 0.2]` のように端に接する配置も使えます。フロー図の `at` は外周の線のために空けた部分を除きます。

## 配置を取り出す

[`src/algorithms/diagram`](../src/algorithms/diagram/index.ts) の `diagram(値, 種)` で描画前の配置を作れます。紙面は標準で `wide: 1.6`、`high: 0.9`。長さはメートルで、紙面の中心から右が +x、上が +y です。種は整数で、配置に乱数は使いません。文字幅は概算です。実測する場合は `measure(文字列, 文字サイズ)` で幅をメートルで返します。

`Plan.marks` には四角、楕円、折れ線・多角形、文字が描く順に入ります。[`src/parts/diagram`](../src/parts/diagram/index.ts) の `paintDiagram(描画先, plan, オプション)` で同じ配置を再描画できます。

重複 ID、存在しない接続先、範囲外の列番号などは `RangeError` です。文字が入らないときや線が別の箱を横切るときは `plan.issues` を確認してください。例えば分岐名の置き場がない場合は、線を描き、`where` に「始点の ID → 終点の ID」、`reason` に置けなかった文字を返します。線が多い図では交差が残ることがあります。図を分けたり、`at` と `via` で配置を調整したりしてください。
