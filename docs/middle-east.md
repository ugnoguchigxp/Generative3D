# 中東の町並み

市場通り、モスクと広場、曲がった路地、袋小路のある旧市街を、種と12の値から組みます。町の全体を一度に組む画面と、[歩いた先に街区を作り続ける画面](#連続散歩と撮影)があります。実在の三つの町を写真と寸法の資料から写した様式があり、町そのものは架空です。[調べた資料、写真との比較、検証記録](../spec/.archived/middle-east-town-2026-12-29.md)もあります。

| 様式 | もとにした町 | 見分けになる物 |
| --- | --- | --- |
| `yazd` | ヤズド（イラン） | 土壁の低い中庭の家、風の塔、路地をまたぐアーチ、青いタイルの門と丸屋根、塔に囲まれた貯水槽 |
| `jeddah` | ジッダの旧市街（サウジアラビア） | 白い漆喰の3〜5階、壁に入った横木、木の出窓（ローシャン）、屋上の格子の部屋、ナツメヤシ |
| `sanaa` | サナアの旧市街（イエメン） | 石の足元に煉瓦を積んだ4〜7階の塔の家、白い石膏の帯、色ガラスの半円窓、屋上の見晴らしの間 |

## 町を開く

リポジトリの直下で実行します。

```sh
bun scripts/medina.ts
```

表示された `index.html` をブラウザーで開きます。描画用のコードも GLB 21点もこの1枚に入っています。サーバーは不要です。WebGL 2 が使える環境で開いてください。

- **全景・屋根の上・鳥瞰**は上から、**広場・角の家・市場通り・路地・戸口**は人の目の高さから見ます。ドラッグで見回し、矢印キーか WASD で動きます。地上では壁や屋台を通り抜けません。
- **散歩**で広場から出て、路地のいちばん奥まで歩きます。途中でドラッグか移動の操作をすると、その場から自分で歩けます。
- **様式**を選ぶと、値もその町のふだんの値に替わります。**時刻**は昼・夕方・夜です。夜は店と戸口のランタンが周りを照らします。
- **次の町へ**で種を1つ進めます。**町を保存**で種と値を JSON に書き出し、**読込**で同じ町に戻します。視点と時刻は保存しません。
- H キーで操作を隠し、もう一度押すと戻ります。

初めの町を変えたいときは、次のように指定します。

```sh
bun scripts/medina.ts --style=sanaa --seed=12 --high=8 --lane=3.2
```

実行のたびに `verification-reports/middle-east-2026-12-29/index.html` を上書きします。

## 連続散歩と撮影

次の命令で、ヤズドの門前から歩き始める `verification-reports/medina-walks-2026-12-29/index.html` ができます。上の画面で「この町の様式で連続散歩へ」を押しても入れます。現在の種、道幅、家の階数などを使って新しい地割りを作ります。「元の町へ」で元の全景に戻ります。

```sh
bun scripts/medina.ts --region=yazd --seed=7
```

1. **門から中庭へ**　矢印キーか WASD で歩き、ドラッグで見回します。地図は北が上で、赤い矢印が現在地、緑の点が中庭です。東の壁の戸口から書斎にも入れます。書斎の扉は散歩中は開いています。
2. **町を歩き続ける**　「自動散歩」で選んだ方角へ進みます。「散歩の種」を変えると町を保ったまま寄り道が変わります。移動、ドラッグ、一時停止のいずれでもその場から手動で歩けます。
3. **舞台を選ぶ**　「現在地を舞台に」は近くの門や庭などを映します。「ここから歩く」で元の足元と向きに戻ります。「次の候補」は条件に合う場所へ移動します。例えば「市場・24 m 歩ける」「中庭・池のある庭」「書斎・座って話す」を試せます。探す範囲は、道のり300 m以内、この町全体、同じ地域の別の町から選べます。
4. **画角を確かめる**　全景、二人、上から、切り返し、肩越し、手元などを切り替えます。書斎では「庭を望む」を選び、扉のつまみを左右に動かせます。画面は撮影位置を確認するためのもので、役者と手に持つ物は作品側で置きます。
5. **番地を持ち帰る**　「町を保存」で JSON を保存し、「読込」で再開します。連続散歩の版2には町の設定、街区、位置と向き、時刻、散歩の種、次の出口までの道が入ります。撮影中なら敷地と用途、画角、書斎の扉の開き具合も入ります。版のない保存データは元の全景で開きます。

### 地域と年代

ヤズド、ジッダ、サナアは上の三様式です。次の六設定は科学史の撮影用に作った架空の町で、各地の建物を想定した舞台を決まった番地に置きます。周囲の住宅はヤズドの家を基に風の塔を除いています。道順と部屋の配置は演出用です。[設計書](../spec/.archived/medina-walks-2026-12-29.md#地域と時代を先に決める)に史料と想定の範囲を記しました。

| `--region` | 地域・年代 | 最初に開く場所と見所 |
| --- | --- | --- |
| `samarkand` | 15世紀のサマルカンド | 学院の庭。「観測施設・二人で手渡す」を探して「器具」を選ぶと、東隣の街区にある半径40 mの円弧の一部と1度ごとの目盛りを見られる |
| `upper` | 1200年頃の上メソポタミア | 工房の庭、銅器と秤の作業台 |
| `maragha` | 13世紀のマラーゲ | 円環のある観測施設 |
| `damascus`、`cairo` | 13世紀のダマスクス、カイロ | 池のある病院の庭。町ごとに別の地割り |
| `fatimid` | 11世紀のカイロ | 扉を閉じた暗室。光学実験は作品側で加える |

### 作品で同じ場所を使う

次は、撮影時に保存した JSON を開く呼び出しの例です。JSON の作品では、同じファイルと名前を `needs` に、呼び出しを `do` に書きます（[書き方](film-json.md)）。番地と画角を固定しておけば、撮影時に再検索する必要がありません。

```ts
import { restore } from "../../src/stages/medina/bookmark";
import { createMedinaStage, medinaSetting } from "../../src/stages/medina";
import data from "./location.json";

const visit = restore(data);
if (!visit.stage) throw new Error("撮影中の番地を指定してください");
const { site, shot, door } = visit.stage;
const cut = medinaSetting(visit.w, site);
const stage = await createMedinaStage(cut);
if (door !== undefined) stage.setDoor(door);
scene.add(stage.group);
const cameraPlan = stage.plan.shots[shot]!;
camera.position.set(...cameraPlan.eye);
camera.lookAt(...cameraPlan.to);
camera.fov = cameraPlan.fov;
camera.updateProjectionMatrix();
```

舞台の中心が原点です。東は +x、南は +z で、立ち位置 `marks.left` と `marks.right` は手渡し用です。人物は `stage.actors` に置きます。光源は作品で用意し、夜の明るさを `stage.night(0〜1)` に渡し、近くの `stage.lamps` に灯りを置きます。扉を動かすときは各時刻の開き具合を `stage.setDoor(0〜1)` に渡し、全開で敷居を通ります。撮影後に `stage.dispose()` を呼びます。

条件から選ぶ場合は [findSets](../src/stages/medina/search.ts) に町、出発街区、条件、範囲を渡します。範囲は `fixed`、`near`、`city`、`worlds` です。1回の `next()` は最大32回の探索で最大3件を返します。空なら `done` と `reason` を見て続けます。`resumeSearch(search.checkpoint())` で未提示の候補も含めて続きます。検索の途中経過は BigInt を含む構造化複製用の値で、採用した場所の JSON とは別です。

## 家を1軒だけ置く

[`createMedinaHouse(plan, i, models?)`](../src/parts/medina/three.ts) で `plan.plots[i]` の住宅を選べます。例えば `const i = plan.plots.findIndex(p => p.use === "house" && p.near)` で近景の住宅を探します。モスクと庭を指定すると `RangeError` になります。連続散歩の街区では `plan` に `block.town` を使います。

[`medinaHouse(plan, i)`](../src/algorithms/medina/index.ts) は路地側の飾りを保ち、隣り合う壁を地面まで延ばします。[`group` の置き方と解放](algorithms.md#町の家を1軒だけ置く) はほかの町と同じです。正面は戸口のある辺です。`night(0)` で昼、`night(1)` で夜になり、`lamps` は家を基準にした灯りの位置です。`loadMedinaModels()` の結果を渡した場合は呼び出した側でモデルを解放します。

## 別の場面で使う

`medina(値, 種)` は描画環境がなくても使えます。次の例の `scene` は呼び出し側が用意した、照明のある three.js のシーンです。

```ts
import { medina, medinaFloor, stroll, viewOf } from "../src/algorithms/medina";
import { createMedina } from "../src/parts/medina/three";

const plan = medina({ style: "jeddah", lane: 3 }, 7);
const town = await createMedina(plan);
scene.add(town.group);

const { eye, to } = viewOf(plan, "square"); // 広場に立つ目の位置と、見る先
const route = stroll(plan); // 広場から路地の奥まで歩く通過点 [x, z]
const free = medinaFloor(plan, eye[0], eye[2]) !== undefined; // 立てる所か

town.night(1); // 0 が昼、1 が夜
town.update(medina({ ...plan.values, crooked: 1 }, plan.seed)); // 別の町に替える
town.dispose(); // 場面を閉じるときに呼ぶ
```

確認画面と同じ光の仕上げも使うときは、`renderer.render` の代わりに[光の部品](../src/parts/daylight/three.ts)で描きます。物の際の影、屋根の切れ目から差す光、明るい壁の白飛び止めが付きます。[江戸の町](edo.md)と同じ部品です。

```ts
const light = daylight(renderer, {
	sun: towardsSun, // 太陽への向き。長さ1の Vector3
	reach: [22, 46], // 物の際の影が薄れ始める距離と、消える距離（m）
	mirrored: false, // 水たまりに映す絵を描かない
});
light.render(scene, camera); // 毎コマ。大きさは描画先に合わせて変わる
light.dispose(); // 画面を閉じるときに呼ぶ
```

`sun` と、差す光の色 `shafts` は毎コマ読むので、時刻が変わったら渡した物の中身を書き換えます。

`plan.values` と `plan.seed` を保存すれば、同じ版では同じ町になります。範囲の外の値、知らない名前、`high` より大きい `low` では `RangeError` が出ます。

| 値 | 範囲 | ふだんの値（`yazd`・`jeddah`・`sanaa`） | 内容 |
| --- | --- | --- | --- |
| `style` | 上の3つ | `yazd` | どの町に似せるか |
| `wide`・`deep` | 90〜180・80〜150 | 120・100 | 細部まで作る範囲の東西と南北（m） |
| `street` | 4〜9 | 5・7・5 | 市場通りの幅（m） |
| `lane` | 2.2〜4 | 2.6・3.2・2.8 | 路地の幅（m）。袋小路はその86% |
| `crooked` | 0〜1 | 0.8・0.4・0.65 | 道の曲がり |
| `low`・`high` | 1〜7・1〜8 | 1〜2・3〜5・4〜7 | 家の階数の下限と上限 |
| `crowns` | 0〜1 | 0.5・0.5・0.6 | 風の塔、屋上の格子の部屋、見晴らしの間がある家の割合 |
| `spans` | 0〜1 | 0.6・0.1・0.15 | 路地をまたぐアーチや部屋の割合。ジッダとサナアでは2階以上の家の間だけに架かる |
| `shade` | 0〜1 | 0.4・0.3・0.3 | 市場通りにかかる布の割合 |
| `green` | 0〜1 | 0.5・0.3・0.5 | 中庭と空き地に木がある割合 |

広場の北にあるモスクの正面が +z を向き、東が +x、上が +y、単位は m です。市場通りは z = 0 を東西に通ります。`plan.plots` が敷地で、輪郭 `line`、辺ごとの隣家と道幅 `sides`、戸口 `door`、階数、高さを持ちます。`near` が真の敷地だけを細部まで作り、その外の84 mは窓と屋根だけの家、さらに半径590 mまでは箱の家で埋めます。

## 三つの作り方の分担

| 作り方 | 受け持つ物 | 場所 |
| --- | --- | --- |
| アルゴリズム | 路地、街区、袋小路、敷地、戸口、路地をまたぐ所、散歩の道筋 | [`plan.ts`](../src/algorithms/medina/plan.ts)・[`ground.ts`](../src/algorithms/medina/ground.ts) |
| パラメトリック | 敷地の形と階数に合わせる家、窓割り、店、路地の壁、モスク、塔、アーチ、屋台 | [`yazd.ts`](../src/algorithms/medina/yazd.ts)・[`jeddah.ts`](../src/algorithms/medina/jeddah.ts)・[`sanaa.ts`](../src/algorithms/medina/sanaa.ts)・[`shops.ts`](../src/algorithms/medina/shops.ts)・[`lanes.ts`](../src/algorithms/medina/lanes.ts)・[`mosque.ts`](../src/algorithms/medina/mosque.ts)・[`street.ts`](../src/algorithms/medina/street.ts) |
| GLB | 大きさの決まった細かい飾り21種。建物に付く出窓・色ガラスの窓・鋲の扉・頂の飾り・ランタン、店の品物と道具、鉢植え、ナツメヤシ | [`assets/`](../src/parts/medina/assets/) |

- 土地を路地の幅だけ空けて二つに切ることを、街区の大きさになるまで繰り返します。街区は袋小路を1本入れてから敷地に分けます。切って分けるだけなので敷地は重ならず、どの敷地にも道に面した辺が残ります。最後に全体をなめらかに曲げます。長い壁は、曲がりに沿うように途中で折ります。
- 家は敷地の辺ごとに作ります。辺が道に面していれば窓と戸口、隣家に接していれば窓のない壁です。サナアの1階とヤズドの路地側には窓がほとんどありません。
- 店は香辛料・銅器・布・陶器の四つの商売に分かれ、台の上、棚、開いた戸板、軒下、店の前に置く品物が商売ごとに違います。日よけは壁に差した2本の棒で張るので、道に柱は立ちません。店の部屋は、敷地に収まり、家のほかの部屋と重ならない奥行きにします。入らない所は、板で閉まった店になります。品物の並びは `shops.ts` の `trades` にあります。
- 路地の壁には、物置の戸、塞いだアーチ、灯りを置くくぼみ、石の腰掛け、鉢植え、雨樋、漆喰の剥がれを、種に従って間を空けて置きます。
- [描画部品](../src/parts/medina/three.ts)は、壁を40 m四方ごとに1つのメッシュにまとめ、GLB を14 m四方と種類で分けて、距離で3段階に切り替えます。店の中の品物は48 mより遠くでは描きません。材料は[建物の共通の材料](../src/parts/landmarks/three.ts)を使います。

複数の町で GLB を共有するときは、`loadMedinaModels()` で読んだ物を `createMedina(plan, models)` に渡します。この場合だけ、すべての町を閉じた後に、呼び出し側で各形の `near`・`mid`・`far` を `dispose()` します。

## 直すとき

- 飾りの形は[作り元](../scripts/medina/models.ts)を直し、`bun scripts/medina/models.ts 名前` を実行します。検査を通った GLB だけが `src/parts/medina/assets/` に入ります。
- `bun scripts/medina/compare.ts 様式` で、町の絵と実在の町の写真を1枚に並べます（`verification-reports/middle-east-2026-12-29/compare-様式.webp`）。写真は同じフォルダーの `refs/` に置きます。題名と作者は[検証記録](../spec/.archived/middle-east-town-2026-12-29.md#比べた写真)にあります。写真は git に載せません。
- 様式を足すときは、[値と色](../src/algorithms/medina/styles.ts)、家の作り手、モスク、地面の色を1つずつ足します。
