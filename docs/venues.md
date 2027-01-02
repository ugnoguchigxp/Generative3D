# 値から作るホールと劇場

街の地下のライブハウスから、2,000席の大きなコンサートホールまでを、1つの作り手 `venue(値, 種)` が作ります。部屋、床、舞台、客席、上の階、出入り口、照明、舞台に置く物までが1つにまとまります。中から見る物で、建物の外側とロビーは作りません。特定の建物を写した物ではなく、実在の施設の寸法と、席や通路の決まりから組みます。

## 試す

```sh
bun scripts/venue.ts                                    # 値の一覧と、見本ごとの人数
bun scripts/venue.ts page                               # つまみで試す HTML を1つ作る。サーバー無しで開ける
bun scripts/venue.ts glb brick-warehouse --wide=15      # 見本の値を変えて GLB に書き出す
```

出る所は `verification-reports/venues/` です。

## 使う

```ts
import { examples, venue } from "../src/algorithms/venue";
import { venueModel } from "../src/parts/venues/three";

const made = venue({ ...examples["broad-club"], wide: 20, wear: 0.8 }, 7);
const { group, show, light, dispose } = venueModel(made);
scene.add(group);
show("ceiling", false); // 上から見るとき
light(1, 0.2); // 客席だけを暗く。1つ目が舞台、2つ目が客席
```

- 長さの単位はメートルです。原点は舞台の前の縁の中央の真下、舞台のすぐ前の床です。客席が +z、舞台が −z、上が +y です。
- `venue` は three.js も画面も使いません。返る物は、層ごとの形 `shapes`、席の形と場所 `chairs`、席の数 `seats`、立って入れる人数 `standing`、出入り口 `doors`、灯り `lamps`、見る場所 `views`、配置の計画 `plan` です。
- **無理のある組み合わせは、入る分だけ作り、変えた値と理由を `told` に書きます。** 範囲の外の値は `RangeError` です。
- 灯りの強さは、明るい所を抑える描き方（three.js の `AgXToneMapping`）に合わせてあります。抑えずに描くなら、ライブハウスの舞台は `light(0.25, 1)` くらいに落とします。
- 値と種が同じなら、いつも同じ形になります。種で変わるのは、貼り紙、床の傷、機材の置き方のような細部です。

## 見本

`examples` に17の見本があります。どれも値の組なので、近い見本から始めて値を変えます。立ち見の人数は、柵や段を除いた床に1 m² あたり2.7人で数えています。

| 見本 | どんな所か | 部屋の幅×奥行き×高さ | 人数 |
| --- | --- | --- | --- |
| `basement-club` | 街の地下の小さなライブハウス。黒い壁、低い天井、貼り紙 | 8×9.6×2.8 m | 立ち見 約180人 |
| `brick-cellar` | れんがの地下室。柱と低い舞台 | 9.5×12×2.7 m | 立ち見 約270人 |
| `jazz-club` | 小さなテーブルを囲んで座るクラブ | 9×10×3 m | 46席 |
| `two-level-basement` | 後ろの床が一段高い地下 | 10.4×11.2×3.3 m | 立ち見 約280人 |
| `old-cinema` | 映画館だった、床が段々に上がる縦長の部屋 | 12.4×14×6.4 m | 立ち見 約420人 |
| `brick-warehouse` | れんが倉庫。搬入口のシャッターと、後ろの中二階 | 13×16×7.2 m | 立ち見 約610人 |
| `broad-club` | 横に広く奥が浅い部屋。柱と、柵の付いた段 | 19×16.6×5 m | 立ち見 約780人 |
| `gallery-club` | 扇形の床を、立ち見の2階が三方から囲む | 23×18.5×10 m | 立ち見 約1,230人 |
| `standing-hall` | 1階が立ち見、2階が座席の大きなホール | 25×25×12 m | 立ち見 約1,650人と186席 |
| `black-box` | 舞台の段が無い小劇場 | 11×10.5×6.2 m | 153席 |
| `town-theatre` | 額縁の舞台と扇形の客席の、町の劇場 | 32×31×15 m | 1,427席 |
| `grand-theatre` | 2つの階が重なる大劇場。舞台の塔とピット | 30×33×18 m | 1,867席 |
| `opera-house` | 馬蹄形にボックス席が重なるオペラ劇場 | 23×27×20 m | 1,380席 |
| `court-theatre` | 小さな宮廷劇場 | 15×17×13.5 m | 454席 |
| `chamber-hall` | 室内楽の小ホール | 15×21×10 m | 478席 |
| `symphony-box` | 靴箱型を基に、舞台のまわりにも席を置いた大ホール。オルガン | 28×35×19 m | 2,057席 |
| `terraced-hall` | 舞台を段々畑のような席の塊が囲む大ホール | 46×31×20 m | 1,636席 |

奥行きは、舞台の前の縁から後ろの壁までです。舞台はその外にあります。

## 値

`kind` を選ぶと、書かなかった値はその種類のふつうの値になります。範囲は `bun scripts/venue.ts` が出します。

| 分け | 値 |
| --- | --- |
| 種類 | `kind`：`livehouse`（ライブハウス）、`livehall`（大きな立ち見のホール）、`studio`（小劇場）、`playhouse`（劇場）、`opera`（オペラ劇場）、`recital`（小ホール）、`shoebox`（靴箱型）、`terraces`（段々畑型） |
| 部屋 | `plan`（`box` 四角、`fan` 扇形、`horseshoe` 馬蹄形、`polygon` 多角形）、`wide`、`long`、`high`、`splay`（扇の開き）、`below`（道からの深さ。0 でなければ、降りる階段が付く） |
| 舞台 | `stageWide`、`stageDeep`、`stageHigh`、`frame`（`open` 部屋と一体、`proscenium` 額縁）、`openHigh`、`wing`（袖）、`fly`（舞台の塔）、`curtain`（幕の開き）、`pit`（オーケストラピット）、`set`（置く物。`none`、`band`、`piano`、`orchestra`、`play`）、`dock`（搬入口のシャッター。`no`、`yes`） |
| 1階 | `floor`（`standing` 立ち見、`loose` 並べた椅子、`fixed` 固定席）、`steps` と `stepHigh`（立ち見の床の段）、`pitch`（席の前後の間隔）、`seat`（席の幅）、`sight`（前の人の目の上を、何 cm 上で見通すか）、`bend`（列の曲がり）、`around`（舞台の横と後ろの列数） |
| 上の階 | `tiers`（数）、`tierDeep`、`tierSide`、`upstairs`（`seats` 座る、`standing` 立つ）、`boxes`（下から何階をボックス席にするか） |
| 仕上げ | `finish`（`black` 黒、`brick` れんが、`wood` 木、`white` 白、`gilt` 赤と金、`concrete` コンクリート）、`ceiling`（`rig` むき出しの梁、`coffer` 格子、`waves` 波形の反射板、`clouds` つり下げた反射板、`dome` ドーム）、`organ` と `bar`（`no`、`yes`）、`pillars`、`wear`（使い込み） |

## 組み方の決まり

- **床の傾き**　後ろの席の目が、前の席の目の `sight` cm 上を通って舞台の縁を見る高さを、前から順に求めます。勾配が10分の1を超えると、1列ごとの段に変わります。
- **通路**　1列は、両側に通路があれば20席、片側だけなら10席までで、超えれば通路を足します。前後の間隔は80 cm 以上です。
- **上の階**　下の階の頭の上を2.3 m 以上空け、張り出しの奥行きを、口の高さの1倍（音楽のホール）、1.5倍（立ち見）、2倍（劇場）までにします。足りなければ持ち上げ、天井に届くなら階を減らします。
- **歩ける所**　どの席にも、出入り口から、通路と段だけを通って行けます。段の上がりは19 cm までで、客席の高い段は半分の踏み段を挟みます。
- **見え方**　ボックス席の奥と、舞台の真横や後ろの席は、舞台の一部が見えません。本物の馬蹄形の劇場と同じで、直していません。

これらは [`test/venue.test.ts`](../test/venue.test.ts) が、17の見本と、値をでたらめに変えた部屋で確かめます。

## 重さ

三角形は席を含めた数です。作る時間は、どれも0.4秒までです（クラウドの4コアの計算機で測りました）。

| 見本 | 三角形 |
| --- | --- |
| `jazz-club`・`basement-club`・`black-box`・`two-level-basement`・`old-cinema` | 1.2万〜1.9万 |
| `broad-club`・`gallery-club`・`standing-hall`・`chamber-hall` | 2.5万〜4.4万 |
| `court-theatre`・`brick-cellar` | 6.8万〜8.4万 |
| `town-theatre`・`brick-warehouse`・`terraced-hall` | 12.3万〜15.7万 |
| `grand-theatre`・`opera-house`・`symphony-box` | 17.8万〜18.8万 |

席は1つの形を並べて描くので、席の多いホールでも描く命令は増えません。`brick-cellar` と `brick-warehouse` が部屋の割に重いのは、れんがを1つずつ作るからです。遠くの背景に置くときは、れんがの部屋を避けます。

## 寸法の拠り所

**資料のある物**

| 決めた物 | 資料 |
| --- | --- |
| 大ホールの大きさ、舞台、天井 | [横浜みなとみらいホール](https://yokohama-minatomiraihall.jp/information/main.html)の公開の寸法（2,020席、舞台の幅19.5〜22.5 m・奥行き11〜13.4 m） |
| 小さなライブハウスの舞台と天井 | [渋谷の180人の店の撮影案内](https://tokio.world/contents/livehouse-location-shooting)（舞台の幅4.85 m・高さ0.46 m、天井2.65 m） |
| 中くらいの店の舞台と天井 | 代官山の UNIT の会場資料（500人、舞台の高さ0.8 m、天井4.3〜5.1 m） |
| 400人から1,300人の店の段、柵、柱、2階 | 店ごとの来場者向けの案内記事。段差と人数だけを使った |
| 席の間隔、1列の席数、通路の幅、柵の高さ | 東京都と札幌市の火災予防条例の客席の基準 |
| 靴箱型の幅（15〜25 m）、一番遠い席（40 m まで）、張り出しの比 | 音響の教科書（ベラネク、バロン）の引用 |
| 額縁の幅（12〜17 m）、ピットの広さ、舞台の塔の高さ | オペラ劇場の設計の資料と、英国の劇場の保存団体の手引き |

**自分で決めた物**　見本それぞれの正確な寸法、立ち見の密度、立ち見のホールの張り出しの比、壁や天井の模様、色、汚れの量、機材の並び、灯りの強さ。音の響きは計算していません。

## 作り

| 場所 | 受け持つこと |
| --- | --- |
| `src/algorithms/venue/values.ts` | 値の表、種類ごとのふつうの値、見本 |
| `outline.ts`・`band.ts` | 部屋の輪郭と、輪郭で切った列の帯。床も上の階も、この帯でできている |
| `plan.ts`・`doors.ts`・`seating.ts` | 値から配置を決め、入る分に直し、通路と席と出入り口を置く |
| `walls.ts`・`galleries.ts`・`stage.ts`・`things.ts`・`gear.ts`・`rig.ts`・`wear.ts` | 計画から形を作る |
| `src/parts/venues/three.ts` | three.js の材料、席の置き方、灯り |
| `scripts/venue.ts`・`scripts/venues/` | 一覧、つまみで試す HTML、GLB |
