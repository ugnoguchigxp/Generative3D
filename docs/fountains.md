# 庭から湖へ

一基ごとに石組み、彫刻の据付位置、受ける水面、そこへ届く水の経路を作ります。実在の噴水を参考にした5例は、輪郭と水の出方を映像向けに再構成しています。寸法は見本用の設定です。

## 11種類の見本

```sh
bun run film page examples/film/fountains/main.json
```

[116秒の無音の見本](../examples/film/fountains/main.json)を共通の再生画面 `verification-reports/theater/play.html#sample/fountains` で開けます。各場面の前半は全景、後半は斜め、近く、または上からの眺めです。

| 開始 | `style` | 見どころ | 初期の幅 |
| ---: | --- | --- | ---: |
| 0秒 | `bethesda` | ベセスダ型。緑青の翼、二段の鉢と四方の吐水口 | 8.4 m |
| 10秒 | `tiered` | 花形の池と段鉢。見本は全周に薄い水幕 | 4.6 m |
| 20秒 | `spring` | 八角池。頂点から石球を伝う湧水 | 3 m |
| 30秒 | `ring` | 楕円池。内向きの弧と中央の水柱 | 9 m |
| 40秒 | `wall` | 壁の獅子頭から長い水槽へ | 5.2 m |
| 50秒 | `steps` | 矩形の水盤から次の段へ落ちる小滝 | 8 m |
| 60秒 | `floor` | 床の格子と順に立ち上がる噴流 | 8 m |
| 70秒 | `buckingham` | バッキンガム型。三段の水盤、海馬、中央の水柱 | 44 m |
| 80秒 | `trevi` | トレヴィ型。貝殻の上の海神、海馬を導く二人、岩場の五つの落ち口 | 37 m |
| 90秒 | `geneva` | ジュネーブ型。湖上の単独の水柱と風下の飛沫 | 380 m |
| 100秒 | `bellagio` | ベラージオ型。夜の湖の扇形の噴流、円列、時間差と止水 | 230 m |

湖上の2例の幅は噴水に必要な水域です。最後の場面は独自に組んだ動きです。同じ画角で止水や照明を比べることもできます。

```sh
bun run film contact examples/film/fountains/main.json --takes day,night,dry --at 1,16,41,76 --width 960
```

## 形と流れを指定する

[生成器](../src/algorithms/fountain/index.ts)の座標はメートル、基部中央が原点、上が +Y、正面が +Z です。湖では水位が高さ0です。種を同じにすると岩の輪郭や表面の色むらを保てます。

```ts
import { fountainPlan, fountainValues } from "../../../src/algorithms/fountain";
import { fountainStage } from "../../../src/stages/fountains";

const site = { style: "tiered", width: 5.6 };
const limits = fountainValues(site);
const bowls = fountainPlan({
    ...site, height: limits.height.usual, tiers: 3, count: 8,
    outline: "octagon", ornament: "leaves", material: "slate",
    overflow: "ribbons", flow: 0.84,
}, 41);
const wall = fountainPlan({ style: "wall", count: 1, ornament: "lion" }, 41);
const stage = fountainStage(renderer, [bowls, wall]);
stage.resize(width, height, 1);
await stage.prepare();
stage.choose(0);
stage.stopAt(8);
stage.draw({ eye: [3, 1.7, 7], to: [0, 1.55, 0], fov: 39 },
    seconds, { time: "day", weather: "clear" });
```

`prepare` は初めに一度呼びます。`choose(1)` で壁泉に替わります。`stopAt` は選択中の噴水が水を出す最終時刻を秒で指定します。飛行中の水と着水後の飛沫は残り時間に応じて消えます。最後に `stage.dispose()` を呼びます。

- `fountainValues({ style, width })` が型と敷地幅に応じた初期値と範囲を返します。高さは幅に比例する初期値の76〜127%です。輪噴水、床噴水、湖上の型では噴流の高さを決めます。
- 段鉢の `tiers` は1〜3、階段は2〜7。段鉢の `count` は上の鉢で一周に配る区画数で、最下段は倍になります。突出した口の周りは水筋を避けます。壁泉では1〜4口、床では一辺3〜10口です。
- `outline` は円・八角・花形の `round`、`octagon`、`petal`。自由に変えられるのは段鉢、湧水、輪噴水です。石材の `material` は `limestone`、`rose`、`slate` です。
- `ornament` は段鉢の `angel`、`bud`、`leaves`、湧水の `ball`、`urn`、`rock`、壁泉の `lion`、`spout` から型ごとに選びます。専用の[彫刻の作り方](../scripts/fountains.ts)を変えたら `bun scripts/fountains.ts` でGLBを検査して書き出します。
- `flow` は0〜1.8。0では水面と器を残して流れを作りません。鉢の `overflow` は水幕の `veil` と水筋の `ribbons`。輪・床・ベラージオ型の `rhythm` は一定の `steady`、波の `wave`、明滅するように噴く `pulse`。ジュネーブ型の `wind` は −1〜1 です。

## トレヴィ型の彫刻

80秒からは正面全景、85秒からは海馬の横を回り込みながら中央の海神に近づきます。左右の壁龕には豊穣の角を持つ像と、蛇の巻いた杖と皿を持つ像が立ちます。屋上はこの2体に麦束と月桂冠を持つ像を加えた4体です。群像全体で9種類のGLBを11か所に置きます。

[人物像](../scripts/fountains/trevi.ts)は、[人の作り手](../scripts/people/README.md)の人体データ（Google GNM、[Apache License 2.0](../src/people/assets/GNM-LICENSE.txt)）を基に、骨格を動かし、衣、髪、持ち物を加えて作っています。[海馬](../scripts/fountains/steed.ts)は左右で首の向きと前脚の上げ方が異なります。[石像の陰影](../scripts/fountains/marble.ts)は64方向から光の遮られ方を計算し、GLBの頂点色に記録します。貝殻と壁龕は[石組み](../src/algorithms/fountain/trevi.ts)として敷地の幅と建物の高さに合わせて作ります。

## 他の舞台に置く

[リンデン公園](urban-park.md)のように [createFountain](../src/stages/open-fountain.ts) に舞台のシーン、光の共通変数、生成結果、設置座標を渡します。既に描いている湖に置くときは第5引数を `true` にします。舞台の準備で `ready()` を待ち、影には `body` を使います。主水面の `reflect` の間はほかの反射面を隠します。

`pools` は水位と受けられる範囲、`streams` は口ごとの始点、受け先、飛行秒数、流量と軌道です。[滝](../src/algorithms/waterfall/drop.ts)の落下時間と空気抵抗の計算を使い、各段の水位までの時間を求めます。軌道の `path(t)` は出発時が0、着水時が1。噴流の高さの時間変化、霧、波紋は描画時に時刻から求めます。池にたまる水量や風で水位が変わる計算はしていません。
