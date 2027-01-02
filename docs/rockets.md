# ロケットの模型を組む

[完成 GLB](../models/rockets/) は全景23形態と接写用3点です。画像や追加のデコーダーが要らない glTF 2.0 で、部品の位置と向きを別々に変えられます。映像と外観比較用の模型です。各機の長さ、塗り分け、取付位置には推定を含みます。[全景の元資料](../spec/.archived/parametric-rockets-2026-12-29.md)と[接写の比較記録](../spec/.archived/rocket-closeups-2026-12-29.md)にまとめました。

## 開いて見る

```sh
bun scripts/rockets.ts --view
```

`verification-reports/parametric-rockets-2026-12-29/rockets.html` を Chromium で開きます。コードと26個の GLB を含むので、模型の表示にはサーバーも通信も要りません。最初にはやぶさの推進器側が映ります。

- 「表示データ」で計算モデルの遠景・全景・接写と完成 GLB を選べます。ドラッグで回転、右ドラッグで移動、スクロールで拡大します。
- 「分解・展開」は機体ごとに、扉を開いてからアームを出すなどの順で動かします。「部品ごとに動かす」では、例えば M-V の `fairing-left` と `fairing-right` だけを開けます。「取り出す部品」の `stage-3` でキックモーターと探査機も一緒に見られます。
- 「構成を編集」で部品の JSON を変更できます。参考機体を選び直すと編集内容が消えます。残す場合は編集欄を JSON ファイルに写します。「完成 GLB を保存」は一覧の参考機体の組立状態を保存します。

| 機体表の名前 | 組み合わせ |
| --- | --- |
| `fire-arrow`、`goddard` | 火箭の筒と棒、ゴダードの実験機の管と離れたタンク |
| `pencil`、`pencil-two`、`pencil-cluster` | ペンシルの標準型、2段式、下段3本の束 |
| `falcon-1`、`mv-5` | 上下段が離れる Falcon 1、はやぶさを収めた M-V 5号機 |
| `h3-22s`、`h3-22l`、`h3-24l`、`h3-30s` | 主エンジン2基か3基、ブースター0・2・4本、短い覆いと長い覆い |
| `falcon-9`、`falcon-heavy` | 脚と格子フィンのある胴を単独または3本で使用 |
| `starship-stack` | 銀色の胴と黒い腹の `ship`、格子フィン4枚の `super-heavy` |
| `shuttle` | 外部タンク、左右のブースター、貨物室が開くオービター |
| `saturn-v`、`minuteman` | アポロと脱出塔を載せたサターンV、ミニットマン IA の展示台付き一体模型 |

## 宇宙機の単体模型

「参考機体」の「探査機・望遠鏡・宇宙ステーション・衛星」から選びます。例えば `rockets.html#jwst` を開くと、ウェッブの完成 GLB から始まります。「機体の見どころと資料」で本体や観測機器に寄れます。幅・高さ・奥行きは最初の姿勢で、アンテナやアームを含む外寸です。

| 機体表の名前と GLB | 最初の姿と可動部 | 外観・寸法の参考資料 |
| --- | --- | --- |
| [`voyager`](../models/rockets/voyager.glb) | ボイジャー1・2号共通の姿。直径3.7 m のアンテナ、磁力計のブーム、電源3基とレコード。観測台 `voyager-scan` を回せる | NASA [機体図](https://science.nasa.gov/photojournal/model-of-voyager-artist-concept/)・[主要寸法](https://science.nasa.gov/mission/voyager/frequently-asked-questions/) |
| [`curiosity`](../models/rockets/curiosity.glb) | 火星探査車キュリオシティ。「動作を再生」で前進、見回し、アームによる地表の観察と格納を再生できる | NASA [探査車とアーム](https://science.nasa.gov/photojournal/curiosity-the-next-mars-rover-artists-concept/)・[着陸資料](https://science.nasa.gov/wp-content/uploads/2024/03/44747_MSL-Landing.pdf#page=38) |
| [`hubble`](../models/rockets/hubble.glb) | ハッブル宇宙望遠鏡。「展開を再生」で左右の太陽電池翼を開き、アンテナを伸ばして開口扉を開く。鏡筒の内側に遮光板と副鏡が見える | NASA [整備後の姿](https://science.nasa.gov/image-detail/hubble-released-at-end-of-sm4/)・[寸法](https://science.nasa.gov/missions/hubble/a-nasa-refresher-on-hubble-facts-for-the-25th-anniversary/) |
| [`jwst`](../models/rockets/jwst.glb) | ジェイムズ・ウェッブ宇宙望遠鏡。「展開を再生」で収納状態から観測姿勢まで動かせる。`jwst-wing-left` と `jwst-wing-right` で左右3枚ずつを背面へ畳む | NASA [鏡の構造](https://science.nasa.gov/mission/webb/webbs-mirrors/)・[寸法](https://science.nasa.gov/mission/webb/fact-sheet/) |
| [`iss`](../models/rockets/iss.glb) | 国際宇宙ステーション。2011年ごろの主要な構成を参考に、訪問機を省略。「きぼう」は `iss-kibo`。太陽電池翼8枚とロボットアーム `iss-arm` を別々に回せる | NASA [2011年の写真](https://www.nasa.gov/image-article/international-space-station-15/)・[構成図](https://ntrs.nasa.gov/api/citations/20170010135/downloads/20170010135.pdf#page=5)・[主要寸法](https://www.nasa.gov/international-space-station/space-station-facts-and-figures/) |
| [`starlink`](../models/rockets/starlink.glb) | SpaceX の Starlink V2 Mini。地球側が −y。光通信端末3基を載せ、`starlink-solar-left` と `starlink-solar-right` で左右の太陽電池翼を回す | SpaceX [第2世代](https://starlink.com/public-files/Gen2StarlinkSatellites.pdf)・[衛星の構成](https://starlink.com/technology)、Spaceflight Now [展開時の寸法](https://spaceflightnow.com/2023/02/26/spacex-unveils-first-batch-of-larger-upgraded-starlink-satellites/) |

6機とも運用中の姿から始まります。機器の細部や関節の可動範囲は模型用の概算です。ハッブルとウェッブは「収納」で折り畳んだ姿を見られます。`rocket({preset: "iss", detail: 2})` で接写用に生成できます。縮尺を変えるときは `partsOf("iss", 0.1)` のように倍率を渡します。

### 走行と展開の再生

完成 GLB と計算モデルの遠景・全景・接写で同じ操作ができます。「一時停止」と「再開」で途中を確認できます。スライダーを動かすとその位置で止まります。GLB 単体には組み立てた形と各部の回転中心が入っています。再生時間は模型の説明用に決めたものです。

- **キュリオシティ**　`rockets.html#curiosity` の「動作を再生」で18秒間の走行と観察を見られます。6輪で1.2 m 前進し、マストのカメラで見回してから、アームを伸ばし、先端を地表に向けて観察し、格納します。「走行前」で始点、「観測」で先端を下ろした位置に移ります。再生中は走行距離と先端の高さを表示します。格子は50 cm 間隔で、輪が示すのは観測位置です。格子と輪は模型室だけに表示します。作品からは [`curiosityPose(秒)`](../film/rockets/curiosity.ts) を使います。
- **ハッブル**　`rockets.html#hubble` の「展開を再生」で折り畳んだ姿から12秒で開きます。[NASA の太陽電池翼の図と説明](https://ntrs.nasa.gov/api/citations/20030032201/downloads/20030032201.pdf#page=2)を参考に、2002年の整備で交換した硬いパネルを片側2枚ずつ開きます。模型では翼を本体に取り付けた状態から始め、宇宙飛行士による取付作業を省いています。続いて[整備後の操作](https://asd.gsfc.nasa.gov/archive/hubble/operations/control-center.html)に沿って、通信アンテナ2基と開口扉を動かします。作品からは [`hubblePose(秒)`](../film/rockets/hubble.ts) を使います。

### ウェッブの展開

「展開を再生」で収納状態から20秒かけて展開します。ハッブルと同じく「収納」「展開完了」で両端の姿勢に移ります。

[NASA の展開手順](https://science.nasa.gov/blogs/webb/2021/12/24/key-milestones-after-liftoff/)を参考に、太陽電池パネル、前後の台座、望遠鏡の支柱、左右のブーム、5層の遮熱膜、副鏡、主鏡の両翼の順に動かします。膜の折り畳みは幅と層間隔の変化で、上側の副鏡支持脚は伸縮する筒で表現しています。アンテナやカバーの操作などは省きました。

動きは[展開の時刻表](../film/rockets/webb.ts)にあります。標準寸法のウェッブを読み込み、`controlRocket(root)` で作った操作用のオブジェクトに `pose(webbPose(秒))` を渡します。

## 接写と実機写真

「参考機体」で下の模型を選び、「写真と構図を比べる」のボタンを押すと視点と可動部がそろいます。隣のリンクで外部サイトの写真を開くときだけ通信します。カメラの角度と距離は目視で合わせた概算です。

| GLB | 視点と見どころ | 資料 |
| --- | --- | --- |
| [はやぶさ](../models/rockets/hayabusa-close.glb) | 「推進器側」の4基と「カプセル側」の金色の覆い。折り畳んだ太陽電池パネルと断熱材のしわ | JAXA [推進器側](https://edu.jaxa.jp/contents/other/spaceinf/hayabusa/photo/satellite01.html)・[カプセル側](https://edu.jaxa.jp/contents/other/spaceinf/hayabusa/photo/satellite02.html) |
| [オービター](../models/rockets/orbiter-close.glb) | 「貨物室を開く」で左右の扉を開き、放熱器と積荷を上から見る | [NASA の Atlantis](https://www.nasa.gov/wp-content/uploads/2021/07/sts_135_4_atlantis_during_approach_from_iss_iss028e015811.jpg) |
| [Starship 上段](../models/rockets/ship-close.glb) | 「前方フラップ」で機首から見下ろす。耐熱タイル、外板と溶接線、前後の可動翼 | [SpaceX の機体紹介](https://www.spacex.com/vehicles/starship/) |
| [M-V 5号機](../models/rockets/mv-5.glb) | 「打ち上げ」で傾きと下段の縦線を見る | [JAXA の打上げ写真](https://edu.jaxa.jp/contents/other/spaceinf/hayabusa/photo/satellite03.html) |
| [ゴダードの実験機](../models/rockets/goddard.glb) | 「実験機の側面」で細い管、モーターと下のタンクを確認 | [NASA の写真と略図](https://www.nasa.gov/history/95-years-ago-goddards-first-liquid-fueled-rocket/) |
| [Falcon 9](../models/rockets/falcon-9.glb) | 「脚の取付部」で格納時の脚と胴を見る | [NASA の整備中の写真](https://www.nasa.gov/blogs/commercialresupply/2014/02/25/an-unusual-first-stage-photo/) |
| [Falcon Heavy](../models/rockets/falcon-heavy.glb) | 「発射台の正面」で3本の配置、「補助機の着陸」で脚を開いた1本を見る | [NASA の打ち上げと帰還の写真](https://www.nasa.gov/history/5-years-ago-first-flight-of-the-falcon-heavy-rocket/) |

接写用の模型は機体表から対象の部品を取り出し、取付先と分離の動きを外して作ります。扉やフラップの軸は残ります。全景と同じく、動かす時刻は作品で決めます。

## 作品から使う

このリポジトリ内の作品から読みます。JSON の作品では、同じファイルと名前を `needs` に、呼び出しを `do` に書きます（[書き方](film-json.md)）。次は呼び出しの例です。

```ts
import { rocket, partsOf } from "../../src/algorithms/rocket"
import { drawRocket, controlRocket, disposeRocket } from "../../src/parts/rockets/three"

const model = rocket({preset: "starship-stack", detail: 1}, 7)
const root = drawRocket(model)
scene.add(root)
const rig = controlRocket(root)
rig.pose({"super-heavy": 0.7, ship: 0.2, "ship-forward-left": 0.65})
rig.pose({ship: {offset: [0, 20, 0], rotation: [0, 0, Math.SQRT1_2, Math.SQRT1_2]}})
rig.pose({})
// 使い終えたら
scene.remove(root)
disposeRocket(root)
```

`controlRocket` は組立状態で1回作ります。完成 GLB を `GLTFLoader` で読んだ場合も `controlRocket(gltf.scene)` が使えます。`names` は部品名、`joints` は独立して操作する可動部の名前です。`pose` は毎回、指定のない部品を組立時の相対位置に戻します。`follow` を持つ子は、値を省略すると親と連動します。0〜1 の開き具合、または `{open, offset, rotation, scale, detached}` を渡します。追加の移動は親の座標、回転は部品の軸で四元数の x、y、z、w 順です。`scale` は組立時を1とした部品の各軸の倍率です。`detached: true` なら移動の基準を機体全体に替え、親の変化を打ち消します。補助ロケットは標準で、親への追従から機体全体に対する独立した姿勢へ滑らかに移ります。完全に分離すると親を動かしても追従しません。`detached: false` で常に親を基準にできます。

### 展開と分離

| 模型室での操作 | 作品から `pose` に渡せる部品名 |
| --- | --- |
| キュリオシティの「動作を再生」 | `curiosity-head` で旋回、`curiosity-camera` で俯角を調整。`curiosity-shoulder` と肘が連動し、`curiosity-elevation` で上下、`curiosity-turret` で先端を回す。足回りは `curiosity-rocker-left` と `curiosity-bogie-left` で腕が傾き、`curiosity-steer-left-front` などで四隅の車輪の向きが変わり、`curiosity-wheel-left-front` などで転がる。左右は、車から見た左右。地面に合わせて全部を決めるのは[動く探査車](film.md#火星の野外と探査車) |
| ハッブルの「展開を再生」 | `hubble-solar-left` と `hubble-solar-right` で翼を回し、それぞれの `-upper` と `-lower` でパネルを畳む。`hubble-boom-front` と `hubble-boom-back` でアンテナを収納し、`hubble-door` で開口扉を閉じる |
| はやぶさの「航行姿勢」「カプセル分離」 | `hayabusa-solar-left`・`hayabusa-solar-right` で各2枚のパネルが開く。`hayabusa-horn` でホーンが伸び、`hayabusa-capsule` で帰還カプセルが離れる |
| Falcon 9 の「第1段の着陸」 | `stage-1-leg-1` から `stage-1-leg-4` と `stage-1-grid-1` から `stage-1-grid-4`。脚の支柱は両端の取付位置に合わせて伸縮する |
| シャトルの「アーム展開」 | `orbiter-door-left`・`orbiter-door-right` を開けてから `orbiter-arm`。肘と手首は連動し、`orbiter-elbow` と `orbiter-wrist` で上書きできる |
| シャトルの「着陸装置」 | `orbiter-gear-nose` と `orbiter-gear-left`・`orbiter-gear-right`。車輪は格納から展開まで向きを保つ |

模型室では M-V の「航行姿勢」は探査機だけを、シャトルの「着陸装置」はオービターだけを取り出します。部品の指定を変えるときは「取り出す部品」で「機体全体」に戻せます。GLB は各模型の初期状態で保存され、連動の計算には `controlRocket` を使います。アニメーションの時刻は含みません。

### 飛行アニメーション

[58秒の無音の作例](../works/rocket-animation-2026-12-29/main.json)は、[飛行と噴射](../film/rockets/flight.ts)、[旋回と分離](../film/rockets/motion.ts)、[日照と再突入](../film/rockets/orbit.ts)を組み合わせています。`bun run film preview works/rocket-animation-2026-12-29/main.json` で作例を動画にできます。`bun run film contact works/rocket-animation-2026-12-29/main.json --at 2.7,12.6,18.9,25.3,34,41.5,50,54.6 --takes off,default` で効果の有無を見比べられます。

| 作例の開始秒 | 見られる動き |
| --- | --- |
| 0 | サターン V の着氷、点火時の剥離と離昇。発射台に噴煙が残る |
| 9 | M-V の噴煙と短い凝結雲。霜は付けない |
| 14 | Falcon 9 の第1段と左右のフェアリングの分離、噴炎の広がり、消火と再点火 |
| 22 | シャトルの短い噴射、惰性での旋回、逆噴射、微調整、横移動と衛星のアンテナ展開 |
| 31 | はやぶさの太陽電池パネルとホーンの展開、日陰の通過と地球の反射光、カプセルの分離 |
| 38 | Starship のフラップ、水平に近い姿勢からの引き起こし、減速と降下 |
| 45 | Falcon 9 第1段の着陸脚と接地 |
| 51 | はやぶさ本体の分裂と、先に進む帰還カプセルの光跡 |

各場面は独立しています。寸法の単位はメートル、時刻は秒、回転角はラジアンです。演出用に時間や距離を縮め、シャトルの姿勢制御用噴射点、光の強さ、気体の広がりを画面に合わせて決めています。

次は組立直後の模型を上昇させる例です。`body` は `GLTFLoader` で読んだサターン V の `gltf.scene` にも置き換えられます。機体をシーンに追加する前に `flight` に渡します。

```ts
import { rocket } from "../../src/algorithms/rocket"
import { drawRocket, disposeRocket } from "../../src/parts/rockets/three"
import { flight, engines } from "../../film/rockets/flight"

const body = drawRocket(rocket({preset: "saturn-v", detail: 1}, 7))
const height = (t: number) => 1.5 * Math.max(0, t - 1) ** 2
const launch = flight(body, {
  course: t => ({position: [0, height(t), 0]}),
  jets: engines(body, "stage-1", {
    radius: 1.48, length: 68, power: t => Math.min(1, Math.max(0, t * 2))
  }),
  altitude: height,
  floor: 0,
  frost: [{part: "stage-1", radius: 5.05, band: [26, 33.56], start: .42, end: 3.65}],
  smoke: [{point: [0, 0, 0], radius: 9, start: .5, end: 5}]
})
scene.add(launch.root)
launch.draw(2.7) // 作品の draw から、その場面の秒数を渡す
// 作品を閉じるとき
launch.dispose()
disposeRocket(body)
```

- `course(t)` の `position` に模型上の `pivot` が来ます。`rotation` は Three.js の四元数、`parts` は上の `pose` と同じ指定です。`flight` が毎回姿勢を設定します。放出時の位置や速度も引くため、時刻関数は直前のコマに依存させず、開始前の時刻にも値を返します。
- `releases` は部品名 `part` と分離時刻 `time` を受け取ります。分離点の速度に `push`、角速度に `spin` を足します。回転中心の `pivot` は部品の座標、追加の速度や加速度 `gravity` は `flight.root` の座標です。
- `engines` は指定した段の直下の噴出口を拾います。`power(t)` は 0〜1 で、途中で 0 に戻すと消火します。`altitude(t)` は噴炎を広げるための高度です。姿勢制御は `jets` に `part`、局所座標の `port` と `direction`、`cold: true` を指定します。`maneuver(開始秒, 噴射秒数, 制動開始秒, 変化量)` の `at(t)` を角度か移動量に、`jet(t)` の正負を噴射する組の選択に使えます。
- `frost` は円筒の側面に限り、部品内の高さ `band` と周方向の角度 `arc` で範囲を選びます。`smoke` の `part` を省くと固定点、指定するとその部品の放出時点から煙が流れます。`condensation` は指定した部品に一時的な雲を作ります。
- `orbitLight` と `reentry` はそれぞれ `root` をシーンに加えて `draw(t)` で更新し、最後に `dispose()` で外します。`reentry` は過去の `position(t)` に尾を残し、`face(t)` で縁の向き、`breakup` で分裂の開始秒を指定できます。分裂しないカプセルは `breakup` を省きます。

### 交差の確認

模型室で「部品の干渉を調べる」を開き、別の枝の2部品を選んで「この姿勢で確認」を押します。作品からは次のように `pose` の直後に調べます。

```ts
import { rocketContacts } from "../../src/parts/rockets/three"

// オービター単体を読み込んだ root と rig を使う
const pairs = [["orbiter-arm", "orbiter-door-left"], ["orbiter-arm", "orbiter-door-right"]] as const
for (const open of [0, 0.25, 0.5, 0.75, 1]) {
  rig.pose({"orbiter-door-left": 1, "orbiter-door-right": 1, "orbiter-arm": open})
  const crossing = rocketContacts(root, pairs)
  if (crossing.length) throw new Error(JSON.stringify(crossing))
}
```

指定した部品とその子の三角形を現在の座標に移し、表面を辺が横切る組を返します。画面で隠した部分も含みます。完全な包含、同一平面での重なりや、指定した時刻の間だけ起きる交差は検出の対象外です。

### 組み替えと外装

```ts
const parts = partsOf("h3-22s")
parts.push({id: "camera", of: "probe", at: ["stage-2", "top"], height: 2})
const revised = rocket({preset: "custom", parts, detail: 2}, 0)
```

`partsOf` は[参考機体の表](../src/algorithms/rocket/presets.ts)のコピーを返します。単位は m、角度はラジアン。機首方向は +y、正面は +z、機体の基準軸と組立時の最下面が交わる点が原点です。形を変えるたびに生成し直し、動かすだけのときは同じ形を使います。種でステンレスの外板の色むらや断熱材のしわが変わります。

例えば `rocket({preset: "custom", parts: partsOf("shuttle", 0.1)})` で10分の1のシャトルを作れます。第2引数の倍率を寸法、取付位置、分離時の移動量に掛けます。角度と基数は保ちます。変更後の部品にも下の寸法範囲が適用されます。

| [部品の値](../src/algorithms/rocket/types.ts) | 役目 |
| --- | --- |
| `id`、`of` | 小文字で始まる英小文字・数字・ハイフンの固有名と原型。生成される枝の名前も重複不可 |
| `at`、`parent` | `[相手の id, 取付点]` と動きに従う親。親の省略時は取付相手。外部タンクに付く物と `null` 指定の物は機体直下 |
| `mounts`、`shift`、`yaw` | `{名前: {point: [x,y,z], yaw: 角度}}` で独自の取付点を追加。取付先の座標で平行移動し、機軸の周りに回転 |
| `top`、`bottom`、`left`、`right`、`front`、`side` | 標準の取付点。側面は両方の半径と `gap` で離す。`side` は +z から `yaw` で方位を選ぶ |
| `diameter`、`height` | 基準径 0.01〜24 m と取付面間の高さ 0.03〜150 m。下に出るノズルを含む組立時の外寸は `bounds` で確認 |
| `profile`、`engines`、`bell`、`recess` | 段の半径と高さを下から順に並べた列、ノズル数、下に出る長さ、上面のくぼみ。上下段のノズルの余裕は構成時に決める |
| `straight`、`thickness` | 覆いの直線部の長さと肉厚。左右の殻には内面と縁がある |
| `wear`、`mark` | 輪郭を指定しない段と Starship 上段の外装。0〜1 のすす・熱変色、英大文字・数字・ハイフン1〜12字の表示。全景と接写で有効 |
| `motion` | `slide` は移動量、`hinge` と `turn` は回転軸の単位ベクトルと角度。時刻、軌道、炎は作品側で指定 |

[生成結果](../src/algorithms/rocket/kit.ts)の `units` に各部の局所座標、親、形、材料、取付点があります。ノズルの `outlet` はその部品から見た噴射口の中心。GLB にも取付点と可動範囲、噴射口をノードの `extras` に記録します。

組立時に入力の重複や循環、胴同士の重なり、覆いからのはみ出しを調べ、問題があれば `RangeError` にします。胴は基準半径や輪郭の各折れ点で重なりを調べ、面や側面がちょうど接する配置を許します。並列の覆いは `at` の取付関係をたどって積荷を分けるので、`parent` を変えても判定は同じです。探査機、カプセル、キックモーター、外部 GLB は、それぞれの子部品を含む外接箱で重なりを調べます。斜めに置いた物などで箱の隅だけが重なっても安全側に倒して拒否します。可動部の表面は上記の「交差の確認」で調べます。

例えば `partsOf("falcon-9")` の第1段に `wear: 0` で汚れのない状態、`wear: 0.8, mark: "B-02"` で使用後の識別表示付きの状態を作れます。表示は模型用の記号です。

## 自分の GLB を部品にする

`rocketPart` を描画側から読み、組み立てる前に `rocketPart(gltf.scene.getObjectByName("orbiter")!)` のように原型を取り出します。原型は取付原点を合わせた直立状態にし、各ノードの尺度を1、初期回転を機軸周りだけにします。法線付きの三角形、単色の標準 PBR 材料を使います。スキン、モーフ、テクスチャ、アニメーションクリップは対象外です。

```ts
const parts = partsOf("shuttle")
const plane = parts.find(p => p.id === "orbiter")!
Object.assign(plane, {of: "asset", source: "my-plane", diameter: 4.9, height: 37.2})
const assembled = rocket({preset: "custom", parts, assets: {"my-plane": body}}, 0)
```

`body` が `rocketPart` の戻り値です。直径と高さは接続に用いる寸法で、原型の頂点を伸縮しません。原型に別の物を付けるときは、取付点を `mounts` または GLB のノードの `extras.mounts` に指定します。

## 書き出す

```sh
bun scripts/rockets.ts
bun scripts/rockets.ts mv-5 hayabusa-close
bun scripts/rockets.ts --custom verification-reports/parametric-rockets-2026-12-29/custom.json
```

1行目は全26点、2行目は指定した機体だけを生成し、形と glTF の検査を通った物を `models/rockets/` に保存します。全景は細かさ1、接写は2、どちらも種0です。3行目は部品配列、または `{parts, detail, seed}` の JSON を読み、同じ確認用フォルダの `custom.glb` に出します。GLB を部品として渡す場合は Bun から [`glb(assembled)` と `issues(assembled, bytes)`](../scripts/rockets/file.ts) を使います。
