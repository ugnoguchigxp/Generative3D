# オリュンポス　神々の都

雲海から突き出た山ひだに、十二神の館とゼウスの宮殿が並ぶ架空の都です。雲の中の門から石段を上り、広場を抜けて、空の玉座まで歩けます。神々と人は出ません。

一神に一棟の館、雲の門、黄金の混じる床、広場の柱廊はホメロスの叙事詩から採りました。館の姿、並び順、庭の造りは、この都のための創作です（[原典と設計](../spec/.archived/olympus-2026-12-29.md)）。

## 歩く

```sh
bun scripts/olympus.ts
```

`verification-reports/olympus-2026-12-29/index.html` を開きます。1枚のファイルで、サーバーも通信も要りません。

| 操作 | 動き |
| --- | --- |
| 下の1段目 | 全景、鳥瞰、門、テラス、広場、柱廊、宮殿の前。「宮殿へ歩く」は門から玉座まで269 mを約2分で案内する |
| 下の2段目 | 十二の館 |
| ドラッグ、矢印か WASD、Shift、ホイール | 見回す、歩く、速く歩く、進む。壁、像、水盤は通り抜けない |
| 右上 | 朝、昼、夕、夜 |
| 「都のかたち」 | 種と5つの値。保存した JSON を読み込むと同じ都になる |
| H | 画面だけにする |

`index.html#square` のように場所の名前を付けると、そこから始まります。中に入れるのは、ゼウスの宮殿とヘパイストスの鍛冶場です。ほかの館は庭と柱の間まで歩けます。

## 値

```sh
bun scripts/olympus.ts --seed=7 --ruin=0.4 --cloud=-24
```

| 値 | 初め | 範囲 | 変わる物 |
| --- | ---: | --- | --- |
| `cloud` | −30 | −36〜−16 | 雲の上面の高さ（m）。広場の床が0。上げると低い館から雲に沈む |
| `stair` | 8 | 6〜10 | 大階段の幅（m） |
| `gilding` | 0.4 | 0〜1 | 金と青銅の割合 |
| `green` | 1 | 0.5〜1.5 | 木と花の量 |
| `ruin` | 0 | 0〜0.6 | 崩れた柱と苔 |

種は岩、木、石の色むらを変えます。床の高さ、道、館の位置は変わりません。

## 映像で使う

[見本](../examples/film/olympus/main.json)は、全景、門から玉座まで、夕方と夜の館をつないだ80秒です。音はありません。

```sh
bun run film contact examples/film/olympus/main.json --every 8 --width 960
```

```ts
import { olympusStage } from "../../src/stages/olympus";

const stage = olympusStage(renderer, { seed: 41, values: { cloud: -24 } });
stage.resize(width, height, 1);
await stage.prepare(undefined, [{ time: "evening", weather: "clear" }]);
stage.draw({ eye: [9, 1.6, 21], to: [-6, 4.4, -30], fov: 57 }, seconds, { time: "evening", weather: "clear" });
```

- 単位は m、広場の床の中央が原点、北（宮殿の側）が −z です。
- 天気は `clear` で使います。都はいつも晴れている設定です。
- 仕上げの明暗は舞台が決めます。建物に入ると目が慣れるように明るくなります。`cue.grade` を渡すと、その値に替わります。
- 目が雲の上面より低いと、周りが19 mほどで白く消えます。目の高さだけで決まるので、どの時刻も直接描けます。
- `stage.city` で、下の計算の結果を読めます。

## 形だけを使う

[`olympus(values, seed)`](../src/algorithms/olympus/index.ts) は、描画環境がなくても都を返します。

| 返り値 | 中身 |
| --- | --- |
| `floorAt(x, z)` | 立てる床の高さ。立てない所は `undefined` |
| `free(x, z)` | 肩幅ぶんの余地があるか |
| `pieces`、`ways` | 館、広場、門と、床・階段・橋。`made(2)` は近景、`made(0)` は遠景 |
| `land` | 岩棚の上面 `tops`、岩壁 `crags`、周りの峰と、`at(x, z)` の高さ |
| `puts` | 火、灯り、木、草花、滝（ポセイドンの庭と、テラスの擁壁に2つ）、像の位置 |
| `plan` | 段、階段、橋の割り付け |

[`procession`](../src/algorithms/olympus/walk.ts) は門から玉座までの道筋、`onWay(procession, 40)` はその40 m先です。

## 借りている物

青銅の像、台座、祭壇、壺、籠、布の柄は[古代ギリシャの町](greek-town.md)の物を、館の色と大きさに合わせて使います。向こうを直すと、こちらも変わります。糸杉、オリーブ、月桂樹は[共通の木](avatar-parts.md#木)、雲海は[散歩の尾根](avatar-parts.md)と同じ部品です。館を載せる崖は[岩壁](algorithms.md#岩壁algorithmscrag)の `wall`、3本の滝は[滝](algorithms.md#滝algorithmswaterfall)の `ribbon` を、石の吐水口に合わせて使います。

## 速さ

2026-12-29、macOS arm64 の Chromium、1920×1080、標準シェーダー。19の視点を昼に、広場と柱廊は夕方と夜も、24コマずつ測りました。中央値は20.6〜33.7 ms、遅い方の5%でも37.5 msで、毎秒24コマ（41.7 ms）に収まります。ほかの作業が動いているMacでの値です。開いてから歩けるまでは約8秒です。
