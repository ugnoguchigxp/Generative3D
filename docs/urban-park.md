# リンデン公園

街から歩いて入れる架空の都市公園です。並木を直進すると噴水のテラスへ、左の小径へ入ると大芝生へ出ます。テラスの東側から橋を渡り、林を抜けて西側から戻れます。正門の向かいには[アメリカの街角](american-city.md)の店と歩道の足場が見えます。

## 見本

```sh
bun run film page examples/film/urban-park/main.json
```

見本を `verification-reports/theater/play.html#sample/urban-park` で開けます。[見本](../examples/film/urban-park/main.json)は112秒、無音です。途中から再生できます。

| 時間 | 画面 |
| --- | --- |
| 0〜12秒 | 横断歩道、並木、大芝生からの街並み |
| 12〜28秒 | 水面から見上げる鉄橋、橋の上、林道、噴水 |
| 28〜40秒 | 全景、正門の向かいの商店、湖畔の見晴らし場 |
| 40〜64秒 | 横断歩道から正門をくぐる |
| 64〜88秒 | 並木の分岐を曲がり、芝生へ出る |
| 88〜112秒 | 橋と並木の夕景、夜の噴水、雨の門前、秋の芝生、冬の橋 |

同じ構図で配置や天候を比べられます。見本の `meadow` は住宅街と小さめの湖、`woodland` は石橋と大きめの湖を組み合わせています。

```sh
bun run film contact examples/film/urban-park/main.json --takes balanced,meadow,woodland --at 8,12,20,28 --width 960
bun run film contact examples/film/urban-park/main.json --takes day,evening,night --at 12,16,24,32 --width 960
bun run film contact examples/film/urban-park/main.json --takes rain,autumn,winter --at 0,4,12,16 --width 960
```

## 作品から使う

[配置を作る関数](../src/algorithms/urban-park/index.ts)は `urbanPark(values, seed)` です。[描画する舞台](../src/stages/urban-park/index.ts)からは同じ配置を `stage.park` で読めます。座標はメートルで、中央が原点、上が +Y、正門が +Z です。

```ts
import { urbanParkStage } from "../../../src/stages/urban-park";

const stage = urbanParkStage(renderer, {
    seed: 41,
    values: { layout: "woodland", bridge: "stone", trees: 1.2 },
});
stage.resize(width, height, 1);
await stage.prepare();
stage.inSeason("autumn");
const park = stage.park;
const route = park.system.loop;
const at = route.at((seconds * 1.45) % route.length);
const ahead = route.at((seconds * 1.45 + 7) % route.length);
stage.draw({
    eye: [at.x, park.groundAt(at.x, at.z) + 1.6, at.z],
    to: [ahead.x, park.groundAt(ahead.x, ahead.z) + 1.6, ahead.z],
    fov: 56,
}, seconds, { time: "evening", weather: "clear" });
```

初期化と `prepare` は最初の一度だけ、視点の計算と `draw` は描く時刻ごとに行い、終了時に `stage.dispose()` を呼びます。季節は `summer`、`autumn`、`winter`。既存の小広場 `city-park` はそのまま使えます。

| 値 | 初期値 | 指定できる範囲 |
| --- | --- | --- |
| `layout` | `balanced` | 標準、芝生の広い `meadow`、林の多い `woodland` |
| `width`、`length` | 320、480 | 幅280〜420 m、奥行き420〜640 m |
| `lake` | 1 | 0.8〜1.2。橋の長さを保って両側の入り江を調整 |
| `trees`、`benches` | 各1 | 独立に0.5〜1.5。道や空地を守るため、本数と座席数は配置によって変わる |
| `bridge` | `iron` | 鉄のアーチ、石造の `stone` |
| `fountain` | `bethesda` | [噴水](fountains.md)を翼のある二段鉢、庭の段鉢 `tiered`、輪噴水 `ring`、庭の湧水 `spring` から選択 |
| `skyline` | `midtown` | 高層街、住宅街の `uptown` |

テラスの噴水は24〜28秒と96〜100秒に映ります。`stage.stopFountainAt(24.3)` で24.3秒にポンプを止められます。見本の `stopped` で着水まで確認できます。

```sh
bun run film contact examples/film/urban-park/main.json --takes stopped,tiered,ring --at 24.5,27.5 --width 960
```

## 道と高さ

- `park.system.entry` は正門から分岐まで、`green` は分岐から芝生まで、`loop` はその分岐に戻る周回路です。標準の種41で一周は約958 mです。テラスには階段があり、周回路はその横を通ります。
- `system.links` には各区間の両端の名前、幅、長さがあります。`at(距離)` は位置 `x, z` と接線方向 `dx, dz` を返します。距離は平面上で測ります。自動で引いた曲線が岸に近すぎる場合は経路を探し直し、基本の経路に戻した区間は `system.told` に残ります。
- `park.groundAt(x, z)` は橋や階段を含む足元、`bedAt` は地面と湖底、`waterAt` は湖の水位です。水がない所の水位は `-Infinity` です。`park.view` には `mall`、`grass`、`water`、`bridge` などの視点候補が `[x, z]` で入ります。
- 店先の作り込みは正門の向かいが中心です。ほかの街区は公園から見る遠景用です。公園は値から組み立てる場面で、信号機、消火栓、ごみ箱、青果の箱には既存の GLB を使います。
