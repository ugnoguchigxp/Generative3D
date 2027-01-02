# 地形に合わせて城壁を置く

[城壁の計算](../src/algorithms/grounds/rampart/index.ts)は、[西洋の城](castles.md)と同じ順で、地形と経路から計画を作り、計画をもとに形を組み立てます。町や散歩の設定は要りません。リポジトリ内から次のように使えます。座標はメートルで、上は +Y、平面の点は `[x, z]` です。

```ts
import { rampart, extendRampart, rampartShape, rampartSection } from "./src/algorithms/grounds/rampart";
import { createRampart } from "./src/parts/han-market/three";

const wall = rampart({
    style: "han",
    path: { kind: "line", points: [[0, 0], [80, 0]] },
    gates: [{ at: [40, 0], width: 4 }],
    walk: true,
}, 41);

const longer = extendRampart(wall, [[110, 0], [110, -50]]);
if (longer.faults.length) throw new Error(JSON.stringify(longer.faults));

const whole = rampartShape(longer, 2);
const one = rampartSection(longer, 0, 2);
const piece = await createRampart(longer, 0);
piece.group.position.set(120, 0, -15);
scene.add(piece.group);
```

`whole` は折れ線の各辺に対応する配列です。各要素に形 `shape`、瓦などの取付点 `props`、置く基準 `front` が入ります。`one` は指定した1辺を両端の面付きで切り出したものです。どちらも計画上の座標を保ちます。細かさは 0、1、2 の順に上がります。

画面用の `await createRampart(計画, 区間番号, 細かさ)` は、その辺の中心線の中点の地面を原点に、外側を +Z に向けます。番号を省いて `await createRampart(計画)` とすると、全体が地形と同じ座標で組み上がります。視点が動いたら `piece.view(視点の世界座標)`、使い終わったら `piece.dispose()` を呼びます。地面や水面の描画は呼び出し側で行います。

## 万里の長城

`greatWall()` で明代の山岳部をイメージした長城を作れます。標準の種 41 では、東西 720 m の間を約 793 m の城壁が縫い、敵楼が8基立ちます。尾根の形は種によって変わります。実在の特定区間を測量したデータは使っていません。

```ts
import { greatWall, extendRampart } from "./src/algorithms/grounds/rampart";
import { createRampart } from "./src/parts/han-market/three";

const plan = greatWall();
const longer = extendRampart(plan, [[540, 0]]);
if (longer.faults.length) throw new Error(JSON.stringify(longer.faults));
const wall = await createRampart(longer);
scene.add(wall.group);
```

地形を描く高さは `longer.ground(x, z)`、階段と敵楼を通り抜ける高さは `longer.floor(x, z)` で求められます。壁上の道は敵楼の両端でアーチの幅に狭まり、室内で側面の窓まで広がります。屋上の歩行は含みません。敵楼を含む区間の単独配置には `await createRampart(plan, plan.towers[0]!.section)` を使います。

標準の山にある3つの峠には、関門や敵楼を指定できます。次の例では中央に関門を開き、両側の峠に敵楼を固定します。

```ts
const pass = greatWall({
    gates: [{ at: [0, 0], width: 4 }],
    towers: [[-180, 0], [180, 0]],
    towerSpacing: 90,
}, 41);
```

- `greatWall` の既定は高さ 6.8 m、敵楼の間隔の目安 90 m、地上からの上り口ありです。角には通路が曲がれる吹き放しの櫓を使います。
- 手元の標高格子を使う場合は `land` と `path` を渡します。尾根探索の `via` に指定した点にも門や敵楼を固定できます。地形を省くと、指定した折れ線は平地に、指定した尾根道は西洋城と共通の尾根に作ります。
- 通常の城壁と同じ指定でこの様式を使うには `rampart({ style: "great-wall", path: … })` とします。山や経路も自動で選ぶ場合は `greatWall()` を使います。

## 町を囲む、尾根をたどる

```ts
const town = rampart({
    style: "ming", land: "flat",
    path: { kind: "enclose", centre: [0, 0], width: 120, depth: 80 },
    crossings: [
        { from: [0, 0], to: [0, 80], width: 5 },
        { from: [-100, 0], to: [100, 0], kind: "water", width: 8 },
    ],
}, 41);

const mountain = rampart({
    style: "ming", land: "ridge",
    path: { kind: "ridge", from: [-220, 0], to: [220, 0] },
    towerSpacing: 60, walk: true,
}, 41);
```

| 指定 | 動作 |
| --- | --- |
| `style` | 後漢の版築 `han`、唐 `tang`、宋 `song`、元 `yuan`、明 `ming`、万里の長城 `great-wall`、西洋の石壁 `stone` と木柵 `timber`、日本の石垣と土塀 `japanese`。様式に応じて幅と標準の高さが決まります。`height` で高さを 3〜18 m の範囲で指定できます。 |
| `land` | 水平な `flat` が既定です。西洋城の `hill`、`spur`、`crag`、`lake`、`ridge`、[標高格子](algorithms.md#地形field)、高さを返す関数 `(x, z) => y` も使えます。`water` は水面の標高、`blocked(x, z)` は壁を置けない場所で真を返す関数です。 |
| `line` | `points` を順に結びます。開いた壁は進行方向の右が外側で、`outside: "left"` で反転します。`closed: true` は最後と最初を結びます。終点に始点を重ねずに渡します。 |
| `enclose` | 指定した矩形を収め、各辺を外に最大 32 m 動かして水面や急斜面を避けます。道路と水路を `crossings` の線分で渡すと、交点に開口を設けます。 |
| `ridge` | `from` から `to` まで、周囲より高い場所と緩い勾配を優先して探索します。経由する峠は `via` に順に並べます。そこで門を開けるには同じ点を `gates` の `at` にも指定します。 |
| 門と塔 | `gates` は中心線上の位置 `at`、幅 `width`（既定 4 m）、種類 `kind`（道路の `road` または水路の `water`）です。閉じた壁で門を自動で作りたくないときは `gates: []` を渡します。`towers` は固定する塔の座標の配列です。`towerSpacing` は追加する塔の間隔の目安で、既定 60 m、範囲 12〜2,000 m です。 |
| 増設 | 開いた壁に `extendRampart(計画, 追加する点の配列, "end")` を使います。`"start"` は始点からの増設です。どちらも古い端に近い点を先に並べます。元の計画を保ち、新しい計画を返します。 |

## 歩ける高さと問題の場所

- `plan.ground(x, z)` は地面です。`plan.floor(x, z)` は壁上、`plan.floor(x, z, "gate")` は門道、`plan.floor(x, z, "access")` は内側の上り口の高さです。各経路の外では `undefined` を返します。水門には地上の通路を設けません。
- `walk: true` で地上と壁上を結ぶ階段を設けます。閉じた壁では既定で有効です。`sections` の `spans` に各踏み面、`access` に地上からの階段、`gates` と `towers` に水平な門楼と塔の位置が残ります。
- 自動調整は `told` に残ります。固定した開口の重複、幅の収まらない曲がり角、崖などは `faults` の区間番号 `section`、座標 `at`、理由 `reason` で確認できます。配置前に確認してください。無効な数、範囲外の寸法、自己交差は `RangeError` になります。
- 既存の後漢・五都は外周と門の割り付けを共有し、それぞれの門楼や登城路を保ちます。独立した城壁の門楼は壁上を通り抜けられる形です。既存の町で入れなかった門楼の通行範囲や、町の保存位置は変わりません。
