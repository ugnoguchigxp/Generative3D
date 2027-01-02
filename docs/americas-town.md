# 中南米の町歩き

マヤの集落、アステカの運河、インカの石造街区を、同じ広さで歩き比べられます。いずれも先コロンブス期の住まいと仕事場を参考にした架空の地区です。[設計と参考資料](../spec/.archived/americas-town-2026-12-29.md)に、発掘で分かった寸法と作例用の仮定を分けて記しています。

## 町を開く

```sh
bun scripts/americas-town.ts
```

`verification-reports/americas-town-2026-12-29/index.html` を WebGL 2 の使えるブラウザーで開きます。4点の GLB を含め、必要な物は HTML に入っています。サーバーは使いません。隣の `town.json` は初めの町の配置です。

| ボタン | 見どころ |
| --- | --- |
| マヤ | ホヤ・デ・セレンの例。白土の道から板を渡って六つの作業庭へ。西側中央の一軒だけが丸い台所で、入口近くに枝の台と石皿があります |
| アステカ | メキシコ盆地の例。運河の北岸に四つの庭と干し棚。支流の木橋を渡ると、船着き場の段から丸木舟と対岸の畑が見えます |
| インカ | オリャンタイタンボの例。石積みの路地と細い水路が並びます。台形の門の先で棟の角を回ると、四棟で囲まれた庭に織物と大壺があります |

- 各地区の四つの視点は目の高さ1.6 m。「俯瞰」で地割を見渡せます。「散歩」で代表経路を歩き、もう一度押すとその場で止まります。
- ドラッグで見回し、矢印・WASD で前後左右へ、ホイールで前後へ移動します。俯瞰では前後の操作が高さの調節になります。H か画面のダブルクリックで操作欄を隠し、再び表示できます。
- 「町の設定」で寸法と小物の表示を変えられます。「次の種」で寸法を保って別の町に移ります。「配置を保存」は現在の計画を JSON に書き出します。「読み込む」はその中の `values` と `seed` から組み直します。視点と表示状態は保存しません。
- 対象は60 m四方の一地区です。道や橋とそこから入る庭を歩けます。家の中、畑、段畑、遠景の家は外から眺めます。城、神殿、人物は含みません。

## 戸口と庭の見どころ

同じ庭に住む人の仕事を棟ごとに分けました。マヤの台所では石皿とその脇の食材を、アステカの漁具を扱う家では櫂と網の重りを、インカの織り場では染め糸から織りかけの布までを近くで見られます。道具や布の柄、使い込んだ跡は作例用に組んだものです。

草屋根の軒は束ごとに太さや垂れ方が異なり、石壁は隣り合う石で目地を共有します。庭の土は棟の向きや戸口の位置に合わせて踏み固め、運河沿いには水が染みた石と草を配置します。「小物の GLB」の切り替えの対象は4種類の GLB と舟の荷や係留索です。建物の造作や台所の道具はそのまま残ります。

## 初めの町を指定する

```sh
bun scripts/americas-town.ts --site=mexica --canal=7 --bedWidth=4 --ditch=1.25 --seed=42
```

`site` に対応する値だけを指定します。種は安全な整数で、既定値は41です。長さの単位は m、勾配は水平距離に対する高低差の比です。

| site | 値 | 意味 | 初期値 | 範囲 |
| --- | --- | --- | --- | --- |
| ceren | pathWidth | 白土の道の幅 | 1.86 | 1.51〜2.14 |
| ceren | eave | 矩形の家の軒の出 | 0.7 | 0.5〜0.8 |
| mexica | canal | 幹線運河の幅 | 6 | 4〜8 |
| mexica | bedWidth | 細長い畑の幅 | 5 | 2〜8 |
| mexica | ditch | 畑の間の水路幅 | 1.5 | 1〜2 |
| ollantaytambo | lane | 水路を含む路地の幅 | 3.2 | 2.6〜4 |
| ollantaytambo | grade | 南へ下る勾配 | 0.01 | 0.005〜0.02 |

## 家を1軒だけ置く

[`createAmericasHouse(plan, c, i)`](../src/parts/americas-town/three.ts) で `plan.courts[c].wings[i]` を選べます。例えばインカの庭の2棟目は `createAmericasHouse(americasTown({ site: "ollantaytambo" }, 41), 0, 1)` です。戻り値の [`group` の置き方と解放](algorithms.md#町の家を1軒だけ置く) はほかの町と同じです。

[`americasHouse(plan, c, i)`](../src/algorithms/americas-town/build.ts) は元の棟番号で屋根や道具を作り、本体 `shape` と草葺き `thatch` を分けて返します。インカの棟では庭の外塀を兼ねていた背面も地面まで石を積みます。庭に別に置いた壺や舟は付きません。

## 部品として使う

リポジトリ内の呼び出し例です。

```ts
import { americasTown, americasFloor } from "./src/algorithms/americas-town"
import { createAmericasTown } from "./src/parts/americas-town/three"

const plan = americasTown({ site: "mexica", canal: 6 }, 41)
const y = americasFloor(plan, 0, 18)
const town = await createAmericasTown(plan)
scene.add(town.group)

town.update(americasTown({ site: "ollantaytambo", grade: 0.016 }, 41))
town.showProps(false)

scene.remove(town.group)
town.dispose()
```

- 北辺の中央が原点で、東が +x、南が +z、上が +y。`courts` の各要素に庭の中心、接道位置 `entry`、各棟 `wings`、庭へ入る経路 `path` が入ります。各棟の `use` は住居・調理・貯蔵・収穫作業・漁・織りのいずれかです。`fittings` は戸口側に置く道具の種類、正面中央からの横位置、幅、奥行きを持ちます。これを町の向きに変換して `solid` に加えます。`fields` は耕地区画、`trees` と `props` は取付位置、`route` は散歩の折れ線です。`americasFloor(plan, x, z)` は歩ける足元の y を返し、範囲外では `undefined` を返します。
- `createAmericasTown(plan, models?, reflection?)` は形を読み込んで描画部品を作ります。複数の町で `loadAmericasModels()` の結果を共有するときは、最後に呼び出し側で各形を解放します。省いた場合は `town.dispose()` が解放します。水面の映り込みには [町歩きの画面](../scripts/americas-town/page.ts)と同じように `daylight` の `reflection` を渡し、描画時に `town.water` を指定します。省略すると水面には空の色が映ります。
- `bun scripts/americas-town/models.ts` は石皿 `metate`、収穫籠 `maizeBasket`、丸木舟 `acalli`、大壺 `urpu` を生成し、検査後に `src/parts/americas-town/assets/` を更新します。地形、家、畑、織物や荷は座標と寸法から組みます。
