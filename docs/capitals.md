# 唐・宋・元・明の都を歩く

[後漢の蜀](han-market.md)に続く、4時代5都市の街並みの作例。城壁の中心線で東西196 m、南北164 mの範囲に、各地の特徴を集めた架空の街区です。都の全域、配置や規模、建築の細部は史実の復元ではありません。参考にした発掘・絵巻・文化財の[資料と検証記録](../spec/.archived/capitals-2026-12-29.md)を残しています。

```sh
bun scripts/capitals.ts
```

出力される `verification-reports/capitals-2026-12-29/index.html` を WebGL 2 対応のブラウザーで開きます。GLB と描画コードを含み、オフラインで使えます。会話背景の「散歩」には入れていません。

|都|URL末尾|おすすめの見方|
|---|---|---|
|唐・長安|`#changan`|南城門の五つの門道から朱雀大街へ。左の坊門から灯籠の並ぶ伽藍、右から東市へ入れます。|
|北宋・開封|`#kaifeng`|汴河の岸道から木造の虹橋を見上げ、橋を渡って酒楼の前へ。河岸の市には穀物や布、酒、陶器を並べました。|
|元・上都|`#shangdu`|外城の幕舎と交易所を回って皇城と宮城へ。幕舎の天窓と張り綱、馬具の鐙も近くから見られます。|
|元・大都|`#dadu`|積水潭と荷揚げ場から石の万寧橋へ。橋の東の水門、北岸の白塔、胡同の門構えが見どころです。|
|明・南京|`#nanjing`|城外から聚宝門をくぐり、四つの門と三つの甕城を抜けます。牌楼のある交差点で曲がると白壁と段の付いた屋根が見えます。|

## 城内

上で都、下で視点を選びます。「入城散策」は南門の外から自動で歩きます。「止まる」か手動操作で途中から自由に動けます。ドラッグで見回し、ホイールでズーム、矢印キーか W A S D で歩きます。H で操作欄を出し入れできます。「全景」と「城楼俯瞰」から歩き始めると南城門へ移ります。歩ける範囲は門道、主な街路や岸道、広場、橋の上です。店舗・宮殿の内部、城壁の上や遠景の家は範囲外です。舟は静止しています。

「夕景」で光を、「看板の字」で文字の有無を切り替えます。「街路と保存」から道幅（9〜13 mの整数、初期値11）と種（安全な整数、初期値41）を指定し「組み替え」を押します。道幅は長安では並木と坊壁、上都では幕舎、ほかは主な店や邸宅の列を動かします。種は店の間口、品物、幕舎や家並み、樹木などを変えます。「保存」と「読込」は版、都、道幅、種を JSON でやりとりします。城内は従来どおり版1です。舞台と散歩道は版2で、舞台では場所と画角を、散歩道では南北の位置、東西の位置、水平の向き、進路を保存します。上下の視線と光の状態は保存しません。初期設定はコマンドでも指定できます。

```sh
bun scripts/capitals.ts --city=kaifeng --street=10 --seed=73
```

## 舞台

「舞台」で都ごとの5か所を選べます。地面の輪は、中央で物を受け渡す人とその左右に立つ人の足元です。「立ち位置」で輪を隠せます。「引き」「寄り」「切り返し」「俯瞰」で同じ場所を4方向から見られます。

| 都 | 舞台 |
| --- | --- |
| 長安 | 坊門前、東市の店先、寺の灯籠、大殿前、南門前 |
| 開封 | 橋の上、船着き場、河岸の市、酒楼前、南門前 |
| 上都 | 幕舎の前、交易の広場、皇城前、宮殿前、南門前 |
| 大都 | 荷揚げ場前、胡同の辻、石橋の上、水門の岸、南門前 |
| 南京 | 牌楼の辻、商家の前、横丁の奥、甕城の中、南門前 |

## 散歩道

「散歩道」は各都市の建物や地割りを使って南北に伸ばす架空の通りです。城内の地図とは別の配置です。「次の分岐へ」で角の3 m手前に移り、「歩き続ける」で毎秒1.75 mの自動散歩が始まります。右上の地図は北が上です。矢印は現在地と向き、点線は選んだ進路を示します。

128 mごとに大通りの東西に路地を生成します。「おまかせ」は種と街区に応じて東西どちらかへ曲がり、次の辻で大通りに戻ります。「西の路地」「東の路地」「大通り」で行き先を指定できます。路地に入ってからの変更は合流後の分岐に反映されます。手動で横道や路地の途中を歩いてからも「歩き続ける」で散歩を再開できます。

「前の街区」「次の街区」は大通りを64 mずつ移動します。「距離 m」に正負の数を入力して「移動」を押すと、途中から直接見られます。0 mは起点の街区の中心で、北が正、南が負です。東西に歩く間はこの数字が変わりません。初めは見どころを南21 mの位置から見ています。

「ここを舞台に」で歩いている道を舞台にできます。路地では近くの直線部分に合わせて3人の立ち位置とカメラを置きます。大通りでは北と南の12 m先にも立ち位置があり、門をくぐる、橋ですれ違うといった動きを付けられます。再び「散歩道」を選ぶと元の位置と向きから歩けます。

## 家を1軒だけ置く

城内なら [`district(plan)`](../src/algorithms/grounds/capitals/site.ts)、散歩道なら [`streetBlock(plan, n)`](../src/algorithms/grounds/capitals/street.ts) を使います。どちらも `houses` から商家 `shop`、路地の家 `lane`、ゲル `ger`、遠景の屋敷 `court` を選べます。該当する家がない街区もあります。

```ts
import { capital } from "./src/algorithms/grounds/capitals";
import { district } from "./src/algorithms/grounds/capitals/site";
import { createCapitalHouse } from "./src/parts/han-market/three";

const block = district(capital({ city: "nanjing" }, 41));
const i = block.houses.findIndex(h => h.kind === "shop");
if (i >= 0) {
    const shop = await createCapitalHouse(block, i);
    shop.group.position.set(8, 0, -4);
    scene.add(shop.group);
    shop.view(camera.position);
}
```

計算だけなら [`capitalHouse(block, i)`](../src/algorithms/grounds/capitals/site.ts) の `all` に各部の配置と `build()` が入っています。商家には売り台、看板、鉢植えが付き、隣家に隠れていた屋根下を閉じます。路地の家には門から母屋までの左右の塀が付きます。[位置、向き、解放の例](algorithms.md#町の家を1軒だけ置く)。

## コードから使う

```ts
import { capital, floor } from "./src/algorithms/grounds/capitals";
import { createCapital } from "./src/parts/han-market/three";

const p = capital({ city: "dadu", street: 11 }, 41);
const town = await createCapital(p);
scene.add(town.group);
camera.position.set(0, 1.65 + floor(p, 0, 0)!, 0);
camera.lookAt(0, 2, -24);
town.view(camera.position);
renderer.render(scene, camera);
```

シーン、光、カメラ、レンダラーを用意してから使います。東が +x、南が +z、上が +y。単位は m。生成だけなら [capital](../src/algorithms/grounds/capitals/index.ts) と [district](../src/algorithms/grounds/capitals/site.ts) で、three.js を読み込みません。後者が返す各部の `build()` が形と GLB の取付位置を決めます。漢の瓦当・壺・注ぎ器を近中遠の3段階で再利用します。[散策ページ](../scripts/capitals/page.ts)では水面に[反射の描画](../scripts/capitals/river.ts)を加えています。

同じ描画部品で別の都を出すときは `town.update(capital({ city: "changan" }, 41))` を呼び、毎回描画前に `town.view(camera.position)`、終了時に `town.dispose()` を呼びます。`floor(p, x, z)` は歩行面の高さ、歩けない場所では `undefined` を返します。`advance(p, [x, z], dx, dz)` は歩ける範囲で小刻みに移動します。

### 舞台を Three.js の場面に置く

[立ち位置とカメラの計算](../src/stages/capitals/plan.ts)と[描画部品](../src/stages/capitals/index.ts)を分けています。舞台の中央が x = 0、z = 0 で、橋の上でも水面や地面の高さは都と同じです。場所の指定には `settingsFor(p)` のキーか、散歩道の距離を渡します。路地の座標 `[x, z]` から舞台を作るときは `capitalSetting(p, -z, x)` を使います。

```ts
import { capital } from "./src/algorithms/grounds/capitals";
import { capitalSetting, createCapitalStage } from "./src/stages/capitals";

const p = capital({ city: "kaifeng" }, 41);
const cut = capitalSetting(p, "橋の上"); // 距離を指定する例は capitalSetting(p, 256)
const stage = await createCapitalStage(cut);
scene.add(stage.group);
const [x, z] = stage.plan.marks.middle!.at;
actor.position.set(x, stage.groundAt(x, z)!, z); // 足元を原点にしたモデル
stage.actors.add(actor);
const shot = stage.plan.shots.wide;
camera.position.set(...shot.eye);
camera.lookAt(...shot.to);
camera.fov = shot.fov;
camera.updateProjectionMatrix();
stage.view(camera.position);
renderer.render(scene, camera);
```

`plan` はシアターと共通の `StagePlan` 型です。`marks` に立ち位置と小道具の位置、`ways` に途中の点、`reach` に手渡せる組、`shots` に画角があります。実際の人物や小道具、空や照明は呼び出し側で置きます。最後に `stage.dispose()` を呼びます。人物のモデルは呼び出し側で解放します。

### 途中から散歩を描く

[場所](../src/places/capitals/scene.ts)は移動の仕方を決めません。[街区](../src/algorithms/grounds/capitals/street.ts)の長さは64 mで、現在地と前後3区画を保持します。街区ごとに種と番号から配置を決めるので、手前から順に作る必要はありません。

```ts
import { FogExp2 } from "three";
import { capital } from "./src/algorithms/grounds/capitals";
import { blockAt, blockLength } from "./src/algorithms/grounds/capitals/street";
import { createCapitalPlace } from "./src/places/capitals/scene";

const town = capital({ city: "changan", street: 11 }, 41);
const place = await createCapitalPlace({ town, street: true });
scene.add(place.group);
scene.fog = new FogExp2(0xe2ddd3, 0.013);
let origin = 0;
function draw(second: number) {
    const z = 21 - second * 1.75;
    const centre = -blockAt(z) * blockLength;
    if (origin !== centre) {
        origin = centre;
        place.set({ town, street: true, at: [0, origin] });
        renderer.shadowMap.needsUpdate = true;
    }
    const local = z - origin;
    camera.position.set(0, 1.65 + place.groundAt(0, local)!, local);
    camera.lookAt(0, 2.6 + place.groundAt(0, local - 8)!, local - 8);
    place.view(camera.position);
    renderer.render(scene, camera);
}
```

長距離でも精度を保つため、上の例では現在の街区を原点にしています。遠くへ移るときは同じだけ人物などの座標もずらします。自由に動くときには `walkOn(place.groundAt, [x, z], dx, dz)` を使えます。視点ごとに `place.view`、終了時に `place.dispose()` を呼びます。

### 分岐で曲がる

[自動散歩](../src/algorithms/grounds/capitals/promenade.ts)は現在地から次の街区の入口までの道筋を返します。以下は直近の分岐で東に曲がる例です。

```ts
import { nextFork, promenade } from "./src/algorithms/grounds/capitals/promenade";

const start = nextFork(town, 0);
const leg = promenade(town, [0, -start], "east");
const [x, z] = leg.at(1.75 * second);
const [tx, tz] = leg.at(1.75 * second + 1.65);
const next = promenade(town, leg.at(leg.total), "auto");
```

`leg.total` は曲がり角を含む経路の長さです。`at` にはその経路上で進んだ距離を m で渡します。上の描画例の視点に `[x, z]`、注視点に `[tx, tz]` を使い、どちらも z から同じ `origin` を引きます。次の街区に入ったら余った距離を `next.at` に渡します。進路には `"auto"`、`"west"`、`"main"`、`"east"` が使えます。
