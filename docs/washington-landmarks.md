# ホワイトハウスとペンタゴン

2010年代の外観を参考にした映像用の模型です。ホワイトハウスには北の庭と南の芝生、ペンタゴンには中庭と外周の並木があります。室内は作っていません。外構・植栽・遠景の配置は演出用です。

## 見本を開く

見本のデータを次のコマンドで更新できます。共通プレーヤーのリンクは `verification-reports/theater/play.html#sample/washington-landmarks` です。サーバー無しで開けます。

```sh
bun run film page examples/film/washington-landmarks/main.json
```

[72秒の見本](../examples/film/washington-landmarks/main.json)は無音です。昼、夕暮れ、夜に同じ軌道で6か所を撮ります。

| 画面 | 昼 | 夕暮れ | 夜 |
| --- | ---: | ---: | ---: |
| ホワイトハウスの北庭と噴水 | 0秒 | 24秒 | 48秒 |
| 南の柱廊と階段 | 4秒 | 28秒 | 52秒 |
| ペンタゴンの屋根と中庭 | 8秒 | 32秒 | 56秒 |
| 角から見る石の外壁と窓 | 12秒 | 36秒 | 60秒 |
| ペンタゴンの玄関 | 16秒 | 40秒 | 64秒 |
| ホワイトハウスの北の柱頭と窓飾り | 20秒 | 44秒 | 68秒 |

建物だけの一覧と、外構を含む同じ時刻の比較は次のコマンドで作れます。

```sh
bun scripts/landmarks/look.ts washington
bun run film contact examples/film/washington-landmarks/main.json --takes day,evening,night --at 0,4,8,12,16,20 --width 1216
```

## 作品で使う

[建物単体](algorithms.md#城教会神殿algorithmslandmark)は `landmark("white-house", { scale: 1 }, 41, 2)` または `landmark("pentagon", {}, 41, 2)` です。最後の値は遠景が0、中景が1、近景が2です。倍率1で1単位が1 mです。

庭や照明まで必要な場合は、作品の `create` で [washingtonLandmarks](../src/stages/washington-landmarks/index.ts) を呼びます。次は `examples/film/` にある見本と同じ階層から使う例です。

```ts
import { washingtonLandmarks } from "../../../src/stages/washington-landmarks";

const stage = washingtonLandmarks(renderer, {
  seed: 41,
  values: { building: "white-house", scale: 1, garden: 1, trees: 1 },
});
stage.resize(width, height, 1);
await stage.prepare();
// コマごとに時刻を渡す
stage.draw(
  { eye: [4, 6.19, 65], to: [0, 10.46, 0], fov: 40 },
  time,
  { time: "day", weather: "clear" },
);
// 作品を閉じるとき
stage.dispose();
```

| 値 | 範囲 | 作用 |
| --- | --- | --- |
| `building` | `white-house`（初期値）・`pentagon` | 建物と庭の組み合わせ |
| `scale` | 0.25〜2 | 建物と外構の一様な倍率。上の例の視点と注視点も同じ倍率で動かす |
| `garden` | 0.8〜1.3 | 噴水や囲いまでの距離、ペンタゴンの外周道路や並木までの距離 |
| `trees` | 0〜1.5 | 樹木の密度。0でも花壇と低木は残る |

数値の初期値は1です。同じ値と種で植栽と窓の点灯が再現されます。建物の輪郭は種で変わりません。街灯と植木鉢は既存のGLBを使い、北庭と南庭の灯具は六角形の庭園灯を組みます。

- ホワイトハウスは +Z が北です。南の地面が高さ0 m、北は約2.95 mです。地面の高さは `stage.groundAt(x,z)` で拾えます。
- ペンタゴンの舞台の原点は中庭の中心です。建物単体では玄関まで含む外接枠の中心が原点です。[舞台](../src/stages/washington-landmarks/index.ts)では等倍の建物を Z 方向に `pentagonPlan.front - size[2] / 2` だけ移し、地面と一緒に拡大縮小します。高度が等倍で155 mを超えると外壁の窓を面に描き、俯瞰用の樹冠を使います。
