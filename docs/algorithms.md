# 形を作るアルゴリズム

`src/algorithms/` は、形を作る計算だけを集めた層です。値と種を渡すと、形を表す数の配列や配置のデータを返します。three.js も、画面も、テーマも、部品も要りません。Bun でも、Web Worker でも、空のページでも動きます。中身は TypeScript のままなので、Bun 以外で使うときは、ほかのコードと一緒に束ねます（bundle）。

いま入っているのは南国・諸島・山・岩・岩壁・砂丘・散布・造り物・ろくろと板・丸天井・稲妻の道筋・部屋・乗り物の室内・家・[古代ギリシャの町並み](greek-town.md)・[オリュンポス](olympus.md)・[ハデスの街](hades.md)・[アトランティス](atlantis.md)・[中東の町並み](middle-east.md)・[中南米の町並み](americas-town.md)・橋・舟・積もる雪・屋外の広場・手で書いた字・NYC のビル群・マンハッタン全島・馬・滝・歯車・車・[桟橋](#桟橋algorithmsjetty)・[北欧の家](#北欧の家algorithmsnorse-house)・[人が歩く岸辺](#岸辺と広い土地algorithmsterrain)・城と教会と神殿・[ホールと劇場](venues.md)・[野球場とサッカー場](stadiums.md)・[体育館とアリーナ](gyms.md)・[地形から建てる西洋の城](castles.md)です。マグや机のような名前のある物は、この上の層の[物を作る関数](things.md)が作ります。木などのほかの作り手は、まだ `src/parts/` にあります（[計画](../spec/.todo/avatar-model-sdk-2026-12-24.md)の段5）。

[プレゼンテーション用の図](diagram.md)には `diagram` を使います。ガントチャート、矢羽、三角形、フロー図を組み合わせ、形と文字の位置をまとめて返します。

橋・車・城・滝のように何種類もまとまっている物の、種類ごとの日本語の名前と呼び名は、それぞれの[説明文](catalog.md#種類ごとの呼び名)の表にあります。`bun scripts/search.ts find "ハチロク"` のように、呼び名で探せます。

## 約束

- **入口は `作る(値, 種) → データ`。** 造り物・ろくろと板・岩壁は、部材を箱に足していき、最後に形にします。散布は、種の代わりに乱数の関数を受け取ります。入口は1つの作り手に1つで、`src/algorithms/<名前>/index.ts` です。使用例の `../src/` は、`scripts/` の直下から読むときの書き方です。
- **単位はメートル、+y が上。** 角度は、山の `rest`・`beds` が度、ほか（造り物の `frameAt` の向きと `block` の `tilt`、岩壁の `turn`、散布の `yaw`）はラジアンです。
- **同じ値と種からは、同じ形ができる。** 1ビットまで同じなのは、同じ実行環境と同じ版の中だけです。時刻と `Math.random` は使いません。
- **範囲の外の値は、名前と範囲を付けて止める**（`RangeError`）。文字列や `null` など、数でない値も止めます。
- **読むのは `src/algorithms/` の中だけ。** `test/parts-boundary.test.ts` が確かめます。部品とテーマは、ここを読めます。
- 新しい作り手の乱数は `randomOf`（`src/algorithms/random.ts`）を使います。前からある作り手の乱数は、形が変わらないように元のまま残します。

## 地形（`Field`）

正方形の格子の高さです。中心が原点で、高さは升の中央の値です。

| 値 | 中身 |
| --- | --- |
| `cells` | 1辺の升の数 |
| `metres` | 1辺の長さ（m） |
| `height` | 高さ（m）。`Float32Array`。x の向きに並べた行を、z の順に並べる |
| `repeats` | 端が反対側の端とつながるときだけ `true`（砂丘） |

`heightAt(field, x, z)` で、中心から `x`・`z` m の所の高さを、升の間もなめらかに読めます。外側は縁の高さです。`repeats` があれば、反対側から続きます。

## 形（`Mesh`）

三角形の集まりです。three.js の `BufferGeometry` の属性へ、そのまま渡せます。

| 値 | 中身 |
| --- | --- |
| `position`・`normal` | 頂点ごとに3つずつ（`Float32Array`） |
| `index` | 三角形の角の番号。外から見て左回り（`Uint32Array`） |
| `uv` | あるときだけ。頂点ごとに2つずつ |
| `extra` | 名前ごとの、頂点の追加の値。`size` が1頂点あたりの数、`data` が中身 |

## 南国・諸島（`algorithms/archipelago`）

```ts
import { archipelago, twins, atoll, lagoon } from "../src/algorithms/archipelago";

const pair = archipelago(twins, 7);
const reef = archipelago({ ...atoll, lagoonDepth: 3.5, cayCover: 0.42 }, 7);
const ring = archipelago({ ...lagoon, peak: 105 }, 7);
```

双子島 `twins` は海峡を挟む山が2つ、環礁 `atoll` は低い砂島の列、ラグーン島 `lagoon` は内海を囲む山と外洋への水道が1つです。長半径 `radius` は 1,040〜1,400 m、礁原の幅 `reefWidth` は 112〜208 m、礁湖の水深 `lagoonDepth` は 2.5〜4.5 m。双子島は山の幅と高さが収まる寸法を指定します。

`bed` は一辺 4,096 m の標高図（512 × 512、海面 0 m）、`reef` と `shelter` は同じ升の砕波と波の弱まりを示す 0〜255 の配列です。`passes` は外洋への水道、`palms` はヤシの位置と形、`stages` は芝居ができる平地の中心・幅・奥行き・標高です。

## 山（`algorithms/mountain`）

土地が持ち上がりながら、川が削る計算です。まわりは必ず高さ0になります。

```ts
import { heightAt, mountain, mountainKinds } from "../src/algorithms/mountain";

// 表の山を、そのまま（1辺 8,192 m）
const range = mountain(mountainKinds.range, 41);

// 60 m 四方に、高さ 9 m の丘
const hill = mountain({ ...mountainKinds.old, peak: 9, bed: 1, metres: 60, cells: 128 }, 5);
const y = heightAt(hill, 0, 0);
```

`mountainKinds` に11種（`range`・`wall`・`horn`・`arete`・`old`・`volcano`・`gullied`・`breached`・`caldera`・`neck`・`table`）があります。値を変えれば、表に無い山も作れます。値の意味は `src/algorithms/mountain/kinds.ts` の `MountainKind` にあります。

| 値 | 範囲 |
| --- | --- |
| `metres` | 0 より大きい長さ。省くと 8,192 |
| `cells` | 128・256・512・1024。省くと 256。1024 は1秒近くかかるので、画面では Web Worker で作る |
| `peak`（`uplift`・`neck`） | 1辺の 1〜50% |
| `peak`（`cone`） | 1辺の 1〜26%。頂上を開くと下限が上がる：`crater` 4〜26%、`breached` 12〜24%、`caldera` 8〜22% |
| `top` | `cone` のときだけ。省くと開けない |
| `bed` | `peak` の 0.5〜50% |
| `ice`・`step`・`cap` | `peak` の 0〜10%・0〜30%・0〜100%。`cap`（頂上をそろえる高さ）が効くのは、`step`（段の高さ）が 0 でないときだけ |
| `long`・`single`・`round` | 1〜4・0〜1・0〜1 |
| `rest`・`beds` | 14〜76度・0〜30度 |
| `sharp`・`worn` | 0.3〜3・0〜5 |
| 種 | 整数 |

- **`metres` を変えると、相似に縮む。** 長さの値（`peak`・`bed`・`ice`・`step`・`cap`）はメートルのままなので、一緒に変えます。火口の広さは、1辺との割合が変わりません。
- **`peak` は目安。** `uplift` は 128 格子でちょうど、細かい格子では表の種類で 0.8〜1.4 倍になります。`cap` で頂上をそろえる `table` は、どの格子でも約 0.66 倍です。火山（`cone`）は斜面が支えられる高さまでなので、表の種類で 0.6〜1.0 倍、ゆるい斜面ではもっと低くなります。出来た高さは `height` から読みます。
- **範囲の中でも、組み合わせで止まることがある。** 斜面がゆるくて低い火山に深い火口を開けると、底が山裾より下に出ます。そのときも `RangeError` になります。`peak` か `rest` を上げるか、`long` を 1 に近づけます。

## 岩（`algorithms/rock`）

平らな面で割れた塊です。角の数は、単体で30〜80ほど、層のある岩（`beds`）は100〜270ほどです。y = 0 が地面で、その下にも続きます。底は開いているので、地面に置いて使います。

```ts
import { rock, rockForms } from "../src/algorithms/rock";

// 表の花崗岩を、差し渡し 2.5 m で
const boulder = rock({ ...rockForms.granite, metres: 2.5 }, 7);

// 表に無い、薄い板が重なった岩
const slate = rock({ ...rockForms.sandstone, high: [0.25, 0.35], beds: { count: [6, 8], step: 0.18, dip: 0.3 } }, 3);

// 7〜10個が崩れて積み重なった山（1つの形）
const heap = rock({ ...rockForms.basalt, heap: [7, 10], metres: 4 }, 11);
```

`rockForms` に5種（`granite`・`basalt`・`sandstone`・`limestone`・`fieldstone`）の形の値があります。値の意味は `src/algorithms/rock/kinds.ts` の `RockForm` にあります。色と模様はここには無く、部品の `src/parts/rocks/kinds.ts` にあります。

風が削った石は、`src/algorithms/rock/ventifact.ts` の `ventifact({ metres, high, faces, lean }, 種)`。地面に根を張り、3〜6枚の平らな面が鋭い稜と先で合わさります。`heightAt(x, z)` が描く形と同じ高さを返すので、車輪や足を正確に載せられます。

| 値 | 範囲 | 積み重なった山（`heap`）での範囲 |
| --- | --- | --- |
| `metres`（差し渡し） | 0 より大きい長さ。省くと 1 | 同じ |
| `heap`（個数の幅） | 省くと単体 | 2〜20 |
| `chips` | 0〜40 | 3〜40 |
| `bite` | 0〜0.65 | 0〜0.5 |
| `lean` | 0〜0.8 | 同じ |
| `high`（幅1に対する高さ） | 0.2〜3 | 0.35〜2 |
| `deep`（幅1に対する奥行き） | 0.3〜3 | 0.4〜2 |
| `worn` | 0〜0.5。`high` と `deep` の小さいほうの値まで。`beds` があるときは 0 だけ | 同じ（山では使わない） |
| `beds` | `count` 1〜12、`step` 0〜0.25、`dip` 0〜0.5。無いときは `null` | 同じ（山では使わない） |
| 種 | 整数 | 同じ |

- 幅のある値は `[最小, 最大]` で、岩ごとに間から選ばれます。
- **`extra.open`** は、その角にどれだけ光が届くか（0〜1）です。岩どうしの隙間や地面の近くが暗くなります。
- **範囲の中でも、組み合わせで止まることがある。** 欠けの無い薄い塊を大きく傾けると、地面の上に何も残りません。そのときも `RangeError` になります。
- 山の値をどれも範囲の端に寄せると、まれに細い隙間が見えます（1,040通りのうち1つ）。`rockForms` の値では見えません。
- **別の実行環境では、同じ種でも形が違うことがある。** Bun と Chromium で5種を200ずつ比べると、積み重なった山は角の位置が全部同じでした。単体は、地面に埋まる底の角が違うことがあり、見える所まで違ったのは `basalt` だけです（200のうち18）。どちらの環境でも同じ形が要るなら、出来た `Mesh` を保存して配ります。

## 造り物（`algorithms/works`）

梁、板、縄、鎖、柱、石積み、アーチ、敷石、古い木の幹、枯れ木です。空の箱（`works()`）に部材を足し、`meshOf` で1つの `Mesh` にします。

```ts
import { beam, frameAt, courses, meshOf, post, rope, works } from "../src/algorithms/works";

const jetty = works();
for (const x of [0, 2]) post(jetty, [x, 0, 0], 1.1, 0.07, { stuff: "bark", seed: x });
beam(jetty, [0, 1, 0], [2, 1, 0], [0.05, 0.3], { stuff: "plank" });
rope(jetty, [0, 1.1, 0], [2, 1.1, 0], 0.15, 0.015, { stuff: "rope" });
const shape = meshOf(jetty);
```

| 部材 | 関数 |
| --- | --- |
| 梁・板 | `beam`（まっすぐ）、`slab`（好きな輪郭の板） |
| 丸い物 | `tube`（線に沿う）、`turned`（ろくろで回した形）、`post`（地面に立つ柱） |
| 縄・鎖 | `rope`、`chain` |
| 石 | `block`、`courses`（段積みの壁）、`archRing`、`flag`（敷石） |
| 木 | `trunk`（根の張った幹）、`deadTree`（枯れ木） |

- 材料の名前は `stuffs` にあります。形は材料で変わりません。色と模様は部品（`src/parts/works/glsl.ts`）が、下の `look` を読んで描きます。
- **`extra.look`** は4つの数です：`stuffs` の何番目か、明るさ（1が普通）、種、光の届き方（0〜1）。**`extra.grain`** は、木目に沿った長さと横切る長さ（m）です。
- `block`・`courses`・`archRing` は、位置を `frameAt(原点, 向き)` の中で数えます。向き 0 で +x に沿い、増やすと +z の側へ回ります。
- `courses`・`archRing` の最後の `chance` は、0〜1の数を返す関数です。同じ入口にある `randomOf(種)` を渡すと、毎回同じ石積みになります。
- **まっすぐ立つ `beam` には `up` が要る。** 省いた `up` は上向きなので、梁と同じ向きになって幅が決まりません。
- **検査は2か所。** 箱に足す関数は、終わらなくなる値と、太さや数の間違いを止めます（段の高さ0、輪の長さ0、6回を超える枝分かれなど）。`meshOf` は、数でない値と、つぶれた部材を止めます（長さの無い部材、上の `up` の間違い）。どちらも `RangeError` です。

## ろくろと板（`algorithms/solid`）

器や家具など、人が作る物の部材です。[物を作る関数](things.md)が使います。造り物（`works`）と同じく、空の箱（`solid()`）に足し、`meshOf` で1つの `Mesh` にします。違いは、角が丸く、面がなめらかにつながることです。

```ts
import { curve, meshOf, solid, spun, walled } from "../src/algorithms/solid";

// 厚さ 4 mm の、口の広い鉢
const bowl = solid();
const side = curve([[0, 0.002], [0.03, 0.002], [0.06, 0.03], [0.07, 0.06]], 12);
spun(bowl, walled(side, 0.004));
const shape = meshOf(bowl);
```

| 部材 | できる物 |
| --- | --- |
| `spun(箱, 断面, 分け数)` | 断面を縦の軸のまわりに回した物。器、蓋、つまみ |
| `boxed(箱, 輪郭, 断面)` | 断面を輪郭に沿わせた板。上下は閉じる（`open` で、下だけか両方を開ける）。凹む所のある輪郭は `bays: true`。天板、座面 |
| `swept(箱, 線, [幅, 厚さ], …)` | 楕円を線に沿わせた棒。太さは途中で変えられる。`open` で先に穴が開く。耳、つる、注ぎ口 |
| `post(箱, から, まで, [太さ, 太さ])` | まっすぐな丸棒。脚、貫 |
| `block(箱, 角, 反対の角, 面取り, 見えない面)` | 面を取った箱。見えない面は作らない |
| `plate(箱, 輪郭, 軸, [から, まで])` | 好きな輪郭の、厚みのある板。くぼんだ輪郭もよい |
| `raised(箱, 絵, [から, まで], { bevel, edges, front })` | 穴のある絵に厚みを付けた板。縁の面取りは、細い所と尖った所で自然に小さくなる。`edges` で、丸みの段数（`steps`）、平らに落とす（`cut`）、細い所でも取ってよい割合（`share`）を選ぶ。`front` に別の箱を渡すと、前面だけ別の材料にできる。絵は `drawn(SVG の path の d, ずれてよい幅)` が、なるべく少ない線で、離れた部分ごとに返す |
| `grown(絵, 幅)` | 絵の線を、その幅だけ太く、負なら細くする。細い所も消えない |
| `bordered(絵の並び, 幅)` | 絵から、その幅までの所を全部含む絵。負なら、縁からその幅だけ内側に残る絵。近い物はつながり、狭い穴はふさがり、細い所は消える |
| `pieced(輪の並び)` | 交わらない輪を、外側と穴の組に分ける。2つの絵の間の、枠の形を作れる |
| `merged(絵の並び)` | 重なった絵を、つなぎ目の無い絵にまとめる。囲まれた所は穴になる |
| `scored(箱, 向き, 距離)` | 面を1本の線で切り分ける。角ごとの色が、そこで変われる |
| `bent(箱, 動かし方, 何番目から)` | 足した物の角を動かす。面の向きも付いてくる |

断面は、軸からの距離・高さ・面の向きの行です。`rounds` は角の丸い直線、`curve` はなめらかな線、`walled` は壁の真ん中の線から外側・丸い縁・内側を一度に作ります。輪郭は `cornered`（角の丸い四角）と `oval`、点を並べる `sided`（八角、半円、耳付きの板）、線は `line` です。

太さや長さが0の部材、数でない値は `RangeError` です。

## 丸天井（`algorithms/vault`）

石の丸天井を、柱で区切った1区画ずつ作ります。区画の中心が原点で、アーチの立ち上がりが y = 0 です。

```ts
import { arch, archHeight, vault } from "../src/algorithms/vault";

// 尖ったアーチの上に載る、リブ付きの1区画
const bay = vault({ kind: "ribbed", size: [3.8, 5.6], rise: 3.2, sides: [3.1, 3.1] }, 1);
// 区画の境に渡すアーチ。x に渡るので、z に渡すときは4分の1回転させる
const edge = arch({ span: 3.8, rise: 3.1, wide: 0.42, deep: 0.3, moulding: "roll" });
// 地下の荒い天井
const crypt = vault({ kind: "groin", size: [4, 4], rise: 2, rough: 0.05 }, 7);
const y = archHeight(3.8, 3.1, 0.6); // アーチの下の壁を切るときなどに。中央から 0.6 m の所の高さ
```

| `kind` | 形 |
| --- | --- |
| `barrel` | かまぼこ形。x に渡るアーチが z に続く |
| `groin` | 4枚の面が対角の稜線で交わる。稜線に石は付かない。半円なら、かまぼこ形を2つ交わらせた形と同じ |
| `ribbed` | 同じ面を、対角のリブで支える |

| 値（`vault`） | 範囲 |
| --- | --- |
| `size`（x と z の長さ） | 0.1〜1,000 m。`barrel` のほかは、長い辺が短い辺の4倍まで |
| `rise`（立ち上がりから中央までの高さ） | 渡る長さの 10〜200%。渡る長さは、`barrel` が `size` の x、ほかは対角。**半分なら半円、それより高いと尖り、低いと平たくなる** |
| `sides`（`barrel` のほかの、x に渡る横のアーチと z に渡る横のアーチの高さ） | `rise` の 50〜150%。省くと `rise` |
| `ribs`（`ribbed` のリブ：幅 `wide`、下がる深さ `deep`、`moulding`、`round`） | 短い辺の 0.2〜25%。`deep` は、低いアーチでは `1.6 × rise² ÷ 渡る長さ` までに下がる。省くと、短い辺の 4.5% と 5%、`roll` |
| `boss`（`ribbed` の、リブが交わる所の丸い石の半径） | 0（無し）から、短い辺の4分の1まで。省くと短い辺の 4.5% |
| `rough`（面の狂い） | 0 から、短い辺の3%まで。省くと 0。区画の縁では必ず 0 になる。`barrel` では、長さと `steps` の組み合わせで止まることがある（10万升まで） |
| `steps`（立ち上がりから中央までの分け数） | 2〜64 の整数。省くと 8 |
| 種 | 整数。形が変わるのは `rough` があるときだけ |

| 値（`arch`） | 範囲 |
| --- | --- |
| `span`・`rise` | 0 より大きい長さ・`span` の 10〜200% |
| `wide`・`deep` | `span` の 0.2〜25%。`deep` は、低いアーチでは `1.6 × rise² ÷ span` までに下がる |
| `back`（線の裏へ伸びる長さ） | 0 から、`span` と `rise` の大きいほうまで。省くと `wide` の半分と、6 cm ほど |
| `moulding` | `plain`（四角い帯。省くとこれ）・`roll`（丸い棒の両脇がえぐれた形） |
| `round`（`roll` の丸い棒の分け数。両脇はその半分） | 3〜32 の整数。省くと 6 |
| `steps` | 2〜64 の整数。省くと 8 |

- **見えるのは下からだけ。** 面は全部下を向き、天井の裏は開いています。リブとアーチの背は、隙間が見えないように、天井の中まで伸ばしてあります。
- **`uv`** はメートルです。1つ目が石の段に沿った長さ、2つ目が立ち上がりから測ったアーチの長さなので、そのまま石の模様（部品の [`masonry/glsl.ts`](avatar-parts.md#石積み)）に渡せます。
- **`extra.part`** は、天井の面が0、対角のリブが1、`arch` の石が2、中央の石が3です。
- **隣の区画とは、境の辺の長さ、その辺に渡るアーチの高さ、`steps` が同じなら、隙間なくつながります。** ほかの値や種類は違っていてもかまいません。アーチの高さは `sides` で、省いたときと `barrel` の端では `rise` です。
- 細長い区画（2:1 より長い）では、長い辺に渡した `arch` の背が天井に届かず、隙間が見えることがあります。そのときは `back` を長くします。
- 三角形は、`steps` が 8 の `ribbed` で約1,500、`groin` で512です。

## 稲妻の道筋（`algorithms/bolt`）

ある所から別の所まで、稲妻が走る道筋です。真ん中を少し横へずらす、を6回繰り返して折れ線にし、枝を足します。

```ts
import { bolt } from "../src/algorithms/bolt";

const streaks = bolt({ from: [0, 6, 0], to: [1, 0, 0], branches: 5 }, 7);
```

| 値 | 中身 |
| --- | --- |
| `from`・`to` | 始まりと、落ちる所（m） |
| `branches` | 枝の数。0〜40で、普通は5 |
| `rough` | 横へずれる大きさ。長さに対する割合で0〜0.5。0はまっすぐ、普通は0.16 |

返るのは線（`Streak`）の並びです。1本目が幹で、`from` から `to` までつながっています。2本目からは枝で、途中の空中で終わります。`line` は通る場所、`thick` は始まりの太さ（幹が1）、`ends` は終わりの太さです。線に太さと光を付けて描くのは[魔法](spells.md)の `thunder` です。

## 岩壁（`algorithms/crag`）

割れ目で分かれた塊が、出たり引っこんだりする大きな岩です。造り物と同じく、空の箱（`crag()`）に足し、`meshOf` で1つの `Mesh` にします。

```ts
import { columns, crag, meshOf, stack, wall, whole } from "../src/algorithms/crag";

const cliff = crag();
const feet = [0, 4, 8, 12].map((x) => ({ x, z: 0, low: 0, high: 7 })); // 足元の線。左を向く面になる（最後の true で右）
whole(wall(cliff, feet, { block: [2.4, 1.6], push: 0.8, step: 0.3, seed: 4, lean: 0.1 }));
whole(stack(cliff, { x: 20, z: 0, low: 0, high: 9, wide: 4 }, { block: [2, 1.4], push: 0.7, step: 0.3, seed: 5 }));
const shape = meshOf(cliff);
```

| 形 | 関数 |
| --- | --- |
| 線に沿った崖 | `wall` |
| 1つで立つ岩 | `stack` |
| 線に沿って太さのある岩（アーチなど） | `limb` |
| 六角の柱の並び | `columns` |

- **長い物は少しずつ作れる。** `wall`・`stack`・`limb` は途中で止まれるジェネレーターで、`whole` が最後まで一気に進めます。`whole` に渡し忘れると、何も出来ません。
- **面は片側だけ。** `wall` は裏と両端が開いています。端の足を地面より下へ下げると、切り口が見えません。`stack` は底が、`limb` は両端が開いています。
- **`extra`** は `open`（光の届き方、0〜1）、`shade`（明るさ、1が普通）、`seed`（模様に使う数）です。

| 値 | 範囲 |
| --- | --- |
| `block`（塊の幅と高さ） | 0 より大きい長さ |
| `push`（塊が出入りする幅） | 0 から、`block` の小さいほうまで。さらに `wall` は高さの半分、`stack` は `wide`（中心から端まで）、`limb` は一番細い半径まで |
| `step`（格子の細かさ） | 0 より大きい長さ。1つの部材で100万角まで |
| `lean`（`wall` が後ろへ倒れる量） | -0.5〜1 |
| `relief`（`wall` の面が、大きな単位で奥へ下がる深さ） | 0 から、高さの半分まで。省くと 0 |
| `stretch`（`stack` を一方へ長くする倍率。その向きは `turn`） | 0.4〜2.5。省くと 1 |
| 足元の点、`limb` の線の点 | 2〜1,000個。全部が同じ所だと止まる |
| `wide`・`deep`（`columns`） | 0 より大きい長さ・1以上の整数。全部で1万本まで |
| `ragged`（`columns` の頭のふぞろい） | 0 から、一番高い足の高さの57%に `under` を足した長さまで。省くと 1.1 m |
| `under`（`columns` を足元より下へ伸ばす長さ） | 0 から、一番高い足の高さまで。省くと 0。地面に埋めるときに使う |
| 種 | 整数 |

- `push` を範囲の端まで上げると、面の3%ほど（`stretch` 2.5 の `stack` では6%ほど、多くて8%）が折れ重なって裏を向きます。`wall` の上の端は1.5 m ほど奥へ寝るので、高さ1 m に満たない壁では、これより多くなります。`push` が `block` の半分なら、どちらも減ります（2%ほどと4%ほど）。
- **検査は2か所。** 値の間違いは、作り始める前に止まります。足ごとの間違い（`high` が `low` より上に無い、`rough` が0〜1の外）と、`columns` の柱が足元より下で終わる組み合わせは、`meshOf` が止めます。低い足が混ざるときは、`ragged` を小さくするか、`under` を足して地面に埋めます。
- **`limb` は、大きく曲がる線では作れない。** 輪や、Uの字に戻る線は止まります。2つに分ければ作れます。

## 滝（`algorithms/waterfall`）

流量、縁の線、高さ、岩の段を渡すと、滝の水・崖・滝つぼ・しぶきを返します。水の厚み、速さ、砕ける所、前へ飛ぶ距離、岩を滑る速さ、霧の濃さは、流量から一緒に決まります。

```ts
import { fitted, waterfall, waterfallKinds } from "../src/algorithms/waterfall";

// 水を今の夏の昼まで減らしたカナダ滝
const falls = waterfall({ ...waterfallKinds.horseshoe, flow: 2520 }, 7);
// 袋田の滝を、幅 60 m、高さ 40 m、毎秒 12 m³ にする
const wide = waterfall(fitted(waterfallKinds.fukuroda, { wide: 60, high: 40, flow: 12 }), 7);
```

**幅・高さ・水量は `fitted(型, { wide, high, flow })` で変えます。** 単位は m と m³/s で、省いた値は型のままです。3つは別々に効き、幅だけ広げると水は薄くなって筋に分かれ、水量だけ増やすと厚い幕になります。今の大きさは `sizeOf(型)` が返します。幅は、湧き水の並びも含めた、水の出る線の長さです。

`waterfallKinds` に13の値の組があります。値の意味は `src/algorithms/waterfall/kinds.ts` の `WaterfallForm` にあります。日本の滝の8つ（`src/algorithms/waterfall/japan.ts`）は、高さと幅を資料に、姿と水の量を写真に合わせた物です。測量した形ではありません。

| 型 | 高さ | 流量（m³/s） | 姿 |
| --- | --- | --- | --- |
| `horseshoe` | 53 m | 5,200 | 1896年頃のカナダ滝。縁は約 770 m |
| `american` | 56 m | 580 | 隣のアメリカ滝。崩れた岩の山に落ちる |
| `ribbon` | 90 m | 5 | 細い一本。途中でしぶきになる |
| `steps` | 14 m | 14 | 4つの段を落ちる |
| `garden` | 2.3 m | 0.16 | 庭の小さな滝 |
| `kegon` | 97 m | 3＋湧き水 0.7 | 華厳滝。太い一本がまっすぐ落ち、両脇の崖の途中から湧き水が出る |
| `nachi` | 133 m | 3 | 那智の滝。3つの切れ込みから落ちた筋が、下で1つになる |
| `fukuroda` | 78 m | 9 | 袋田の滝。中ほどで左右2本に分かれ、その下で丸い岩の全面に広がる |
| `shiraito` | 20 m | 0.6＋湧き水 1.7 | 白糸の滝。弧を描く崖の約 90 m から、何百もの筋が出る |
| `nabegataki` | 9.5 m | 0.9 | 鍋ヶ滝。奥が深くえぐれ、水の裏に立てる |
| `shomyo` | 350 m | 16 | 称名滝。段ごとに左右へ振れながら、4段で落ちる |
| `harajiri` | 20 m | 22 | 原尻の滝。平野に弧を描く、幅約 120 m の滝。乾いた岩を挟んで、数本に分かれて落ちる |
| `ryuzu` | 32 m | 1.8 | 竜頭の滝。岩の斜面を、2筋に分かれて走る |

形を変える値のうち、日本の滝のために足した物は次のとおりです。

| 値 | 中身 |
| --- | --- |
| `ledges` の3つ目 | その段の岩が、1 m 下がるごとに前へ出る長さ。大きいほどなだらかで、水は宙に出ずに岩を滑る |
| `uneven` | 段の高さと奥行きが、場所ごとに違う度合い（0〜1） |
| `notches` | 縁の切れ込み（縁の上の位置 0〜1、幅、深さ）。水はここに集まる |
| `fan` | 1 m 下がるごとに、水が横へ広がる長さ。下ほど大きく広がる |
| `gathers` | 途中で、水が決まった筋へ寄る所。縁から何 m 下で始まり何 m 下で終わるかと、筋ごとの中心（縁に沿って 0〜1。外へも出せる）と幅 |
| `springs` | 崖の途中から出る湧き水。縁からの深さ、水量、両岸へ伸びる長さ、出口の凹凸 |

| 返る物 | 中身 |
| --- | --- |
| `sheet`・`behind` | 川・縁・落ちる水をつないだ1枚と、その裂け目の奥に見える水。`extra.water` は、縁に沿った長さ（m）、縁を離れてからの秒、しぶきの秒、厚み（m）。川の上では秒が負。`extra.state` は、砕け具合、縁の何倍の幅に広がったか、高さのうち落ちた割合、岩に触れている割合。`extra.side` は、いちばん近い乾いた所からの距離を、縁がほつれる幅で割った比 |
| `cliff`・`fallen` | 崖と、落ちた岩の並び。岩は、共通の[岩の部品](avatar-parts.md#岩)がそのまま描ける形（種類・形の番号・場所・大きさ・向き）で返る |
| `pool` | 水面。`extra.water` は、流れる速さ（x・z）、泡の濃さ、水が落ちる線までの距離 |
| `springs`・`seeps` | 湧き水の筋の1枚と、それが落ちる線。湧き水の無い型には `springs` が無い |
| `foot` | 水が落ちる線。場所と強さ |
| `spray` | 空中の水。打った所から跳ね上がる水玉の束（`jet`）、落ちる途中でちぎれて風に引かれる水（`wisp`）、足もとを低く這う霧（`bank`）、そこから立ちのぼる霧（`veil`）。水の多い滝が三方から囲む所では、霧が集まって縁より高い柱になる。1つずつ、場所・初めの速さ・大きさ・消えるまでの秒・濃さを持つ |
| `edge`・`from`・`level` | 崖の縁の全部、川が来る向き、上の川の水面の高さ。まわりの地面を合わせるために使う |
| `rests(間隔)` | 崖の水の無い所で、草木が根を張れる場所と、そこの急さ。段も、縁の近くの湧き水も無い型では0件 |
| `told` | 縁の深さ、縁での速さ、足もとまでの秒、縁のうち水のある割合、しぶきの濃さ |

- しぶきと霧の濃さは、縁 1 m 当たりに毎秒落ちてくる水の力（流量 × 落差）で決まります。跳ね上がる高さは、打った速さから出します。水の少ない庭の滝では、立ちのぼる霧は出ません。
- `tornPicture(size, seed)`・`veilPicture(size, seed)` は、ちぎれた水と霧の模様を絵（RGBA の並び）で返します。上下左右がつながり、同じ値からは同じ絵ができます。
- 滝つぼの水面が y = 0 です。水は、縁の線を点の順に進む人の右手へ落ちます。
- **崖がもうある場所には、`waterAt(値, 種, { x, z, turn })` で水だけを作ります。** 縁の中央を x・z に置き、+z から +x へ `turn` ラジアン回した向きへ落とします。返るのは `sheet` から `told` までの水の物だけで、崖と岩はありません。少しずつ作るので、歩きながらでも描画を止めません。一度に作るときは、[岩壁](#岩壁algorithmscrag)と同じ `whole(...)` に渡します。
- **模様は「縁を離れてからの秒 − 時刻」で読みます。** 落ちるほど速く、縦に長くなり、どの秒からでも直接描けます。描く側は[部品](avatar-parts.md#大きな滝)です。
- 水が砕けるまでの長さは `6 q^0.32` に `holds` を、縁の深さは式の値に `deep` を掛けます。この2つは、写真に合わせるための倍率です。
- 縁に沿って水を計算する点は1,600までです。長い縁では `fine` を大きくします。
- 流量を減らすと、縁の高い岩から順に乾き、離れた筋に分かれます。
- 狭い滝は、縁の線が曲がっていても、水が1つの向きへ落ちます。広い滝では、縁の場所ごとの向きへ落ちます。
- 岩を滑る水は、薄いほど遅くなります。段へまっすぐ落ちた水は勢いを失い、3.5 m/s 以下から流れ直します。

## 散布（`algorithms/scatter`）

岩などを地面に散らす計算です。返るのは形ではなく、何番の形をどこへ置くか（`Placement`）の並びです。

```ts
import { rock, rockForms } from "../src/algorithms/rock";
import { meshOf, randomOf, scatter, standing } from "../src/algorithms/scatter";

const stones = [0, 1, 2, 3].map((seed) => rock(rockForms.granite, seed));
const places = scatter(
	{ pattern: "outcrop", at: [0, 0], across: 6, shapes: stones.map(standing), ground: (x, z) => 0.1 * x },
	randomOf(7),
);
const shape = meshOf(places, stones); // 1つの形にする。同じ形を何度も描くなら、places のまま使う
```

| 値 | 中身 |
| --- | --- |
| `pattern` | `single`（1つ）・`heap`（積み重なり）・`outcrop`（地面から出た1続きの岩）・`pebbles`（小石） |
| `at`・`across` | 中心の x と z、全体の幅（m） |
| `shapes` | 置く形ごとの `standing(形)`。形は、幅1で y = 0 に立つ物。y = 0 と、その下の角が地面に埋まる。岩でなくてもよい |
| `heaps` | 初めから積み重なった形。`heap` のときは必ず要る。番号は `shapes` の続き |
| `shape` | 1種類だけを置くときの番号。省くと選ぶ |
| `ground` | その場所の地面の高さを返す関数 |

| `Placement` | 中身 |
| --- | --- |
| `shape` | 形の番号 |
| `at` | 足元の中心（m） |
| `width`・`tall` | 幅（m）と、形の高さに掛ける倍率 |
| `up`・`yaw` | 立つ向きと、そのまわりに回す角度（ラジアン） |
| `shade`・`seed` | 明るさ（1が普通）と、模様に使う整数 |

- 2つ目の `chance` は、0〜1の数を返す関数です。`randomOf(種)` を渡すと、毎回同じ置き方になります。
- 地面に合わせて傾け、下に隙間が見えなくなるまで沈めます。深く沈めないと隙間が残る場所には置きません。急な斜面では、返る数が減るか、空になります。
- `lying(placement)` は、形の中の場所と向きを、置いた後の場所と向きに直します。
- **`meshOf` は、置いた数だけ形を写します。** `uv` と `extra` は元の形から写し、`extra` に、置いた物の `shade` と `seed` を足します。置いた形どうしで `uv` や `extra` の名前がそろっていないと止まります。

## 砂丘（`algorithms/dune`）

風が作る砂丘の地形（`Field`）です。風は +x へ吹き、風下の面は砂が滑る角度（32.5度）で止まります。

```ts
import { dune, duneKinds, heightAt } from "../src/algorithms/dune";

const sea = dune(duneKinds.crescents, 7); // 1辺 8,192 m、1024 格子
const low = dune({ metres: 512, cells: 256, lean: 0.3, swells: [{ length: 90, high: 8, uneven: 0.8, horns: 0.9, wander: 1.2 }] }, 3);
const y = heightAt(low, 900, -40); // 端の外は、反対側から続く
```

`duneKinds` に4種（`waves`・`backs`・`crescents`・`low`）があります。値の意味は `src/algorithms/dune/kinds.ts` にあります。

| 値 | 範囲 |
| --- | --- |
| `metres` | 0 より大きい長さ |
| `cells` | 128・256・512・1024。1024 は1面で0.5秒ほどかかるので、画面では Web Worker で作る |
| `lean` | 0〜1 |
| `swells`（重ねるうねり） | 1〜8個 |
| うねりの `length`（峰から峰） | 10升ぶんから、1辺の半分まで |
| うねりの `high` | 0 から、`length` の30%まで |
| `uneven`・`horns`・`wander` | 0〜1・0〜3・0〜4 |
| 種 | 整数。0 と 1 は同じ形になる |

- **四方の端がつながる。** 同じ正方形を並べても継ぎ目がありません。`Field` の `repeats` がその印です。
- 組み合わせによっては、滑る角度より急な升が残ります（勾配で2割ほど、約38度まで）。

## 部屋（`algorithms/rooms`）

値から部屋の計画を作り、計画から壁・床・天井・梁の形を作ります。窓・扉・シャッター・柱・灯りは、場所と大きさだけを決めます。物を取り付けて部屋にするのは `src/rooms/` です（[値から作る部屋](rooms.md)）。

| 入口 | 中身 |
| --- | --- |
| `plan(値, 種)` | 計画。ただの JSON で、手で直せる |
| `shell(計画)` | 殻の形（材料の名前と役目が付いた `Mesh`）と、窓や扉を入れる場所。計画に無理があれば `RangeError` |
| `lightsOf(計画)`・`sightOf(計画, …)` | 窓や灯りの光の出る面と、床の場所ごとにそれが見える割合 |
| `ceilingOf(計画)` | 場所ごとの天井の高さ |

材料の名前はただの文字で、意味を持ちません。使う側が決めます。

## 乗り物の室内（`algorithms/cabins`）

断面（右半分の折れ線）を前後に延ばし、窓とドアの穴を開け、端の壁を付けて、室内の殻を作ります。席や吊り革を置いて室内にするのは `src/rooms/cabins/` です（[値から作る乗り物の室内](cabins.md)）。

| 入口 | 中身 |
| --- | --- |
| `shellOf(計画)` | 殻の計画（長さ・断面・窓・ドア・端の壁・床）から、部位ごとの名前・材料の名前・形。作れない計画は `RangeError` |
| `halfAt(断面, 高さ)`・`overAt(断面, 横の位置)` | その高さで中心から壁まで何 m か、その場所の天井の高さ |
| `openOn(ドア, 側)` | その側のドアの開き具合。ドアが無い側では `undefined` |

## 岸辺と広い土地（`algorithms/terrain`）

`terrain(値, 種)` は、場所ごとの高さと、そこを覆う物を答えます。升目の配列ではなく関数なので、足元だけ細かく、遠くは粗く読めます。

```ts
import { terrain } from "../src/algorithms/terrain";

const land = terrain(
	{ kind: "fjord-farm", keep: [{ at: [0, -5], long: 15, wide: 8, clear: true }] },
	23,
);
land.height(2, 1); // m
land.cover(2, 1); // { turf, heath, rock, shingle, sand, weed, trodden, moss }。足すと1
land.plants({ wide: 30, deep: 24 }, 0.1, { from: [0, 4], full: 4.5 }); // 草の根元と丈
```

| `kind` | 中身 |
| --- | --- |
| `fjord-farm` | フィヨルドの奥の農地。霜で持ち上がった草の塚、地衣の付いた岩、奥に岸と水（グリーンランド） |
| `strand` | 草地と砂の浜。奥に水（ヴィンランド） |
| `skerry` | 海から出た岩の小島 |
| `flat`・`hill`・`spur`・`crag`・`lake`・`ridge` | [城](castles.md)と[城壁](rampart.md)が建つ、差し渡し数百 m の土地。`boulders` と `plants` は空 |

| 値 | 範囲 |
| --- | --- |
| `relief`（起伏） | 0.3〜2。省くと1 |
| `hummocks`（草の塚） | 0〜1。岸辺の3種だけに効く |
| `across`（島の差し渡し） | 8〜80 m。`skerry` だけ |
| `away`（真ん中から水際まで） | 6〜60 m。`fjord-farm` と `strand` だけ |
| `keep` | 平らにする所。`trodden` で踏み固め、`clear` で中に草を生やさない |
| `ways` | 踏み分け道の折れ線と幅 |

- 描くのは `src/parts/terrain/standard.ts` です。`createTerrain` は、地面・石・草をまとめて作ります。`groundSheet` は、好きな高さの関数を1枚の地面にします。
- 種類を足すときは、`terrain/shores.ts` に、高さ・塚・岩の出方・岸からの距離を答える関数を1つ足します。

## 桟橋（`algorithms/jetty`）

`jetty(値, 種)` は、岸から沖への道に沿って杭の列を立て、梁、縦の材、板の順に載せます。**どの杭も、その場の水底より下まで届きます。**

```ts
import { jetty, meshOf } from "../src/algorithms/jetty";

const it = jetty(
	{ style: "norse", path: [[0, 0], [0, 14]], wide: 3.2, ground: (x, z) => 0.5 - 0.22 * z },
	4,
);
const shape = meshOf(it.built);
it.floor(0, 5); // 歩ける高さ。板の外は undefined
it.moorings; // 船をつなぐ所
```

| `style` | 造り |
| --- | --- |
| `norse` | 丸い杭と丸太の梁、細い丸太、割り板、縁の押さえ木。900年ごろの北欧 |
| `plain` | 製材した板と梁。いまの湖や港 |
| `plank` | 1列に杭2本の、細い桟橋 |
| `crib` | 杭の打てない岩場に置く、石を詰めた丸太の箱。床から水底まで約12 m が上限 |

| 値 | 範囲 |
| --- | --- |
| `path`・`wide` | 2〜200点（長さ 1〜1,000 m）・0.5〜30 m。`head` で先だけ幅を変える |
| `ground` | 数、`Field`、または場所ごとの高さの関数 |
| `water`・`deck` | 水面の高さと、そこから床まで（0.2〜4 m。省くと 0・0.8） |
| `bay`・`gap` | 列の間隔（0.5〜10 m）と、列の中の杭の間隔（0.4〜20 m）。省くと様式の値 |
| `mooring` | `cleats`（床の留め具）、`posts`（両脇の、床より高い杭）、`dolphins`（沖に離れて立つ杭も）、`none` |
| `worn` | 0〜1。板の反りと乱れ。0.75 を超えると、抜けた板がある |
| `into` | 杭が水底に入る深さ（0.05〜10 m）。省くと、深い所ほど深い。底のある模型では浅くする |

- `norse` の列と杭の数え方は、ハイタブで発掘された桟橋の長さ・幅・間隔を入れると、発掘の数と±1で合います（`test/jetty.test.ts`）。
- 家や広場の部材（`house/pieces.ts` の `Built`）と1つの形にするときは、`house/carpentry.ts` の `carpentry` で移します。

## 北欧の家（`algorithms/norse-house`）

`norseHouse(値, 種)` は、1000年ごろの北欧の家を、骨組み（`frame`）・壁（`walls`）・屋根（`roof`）・戸口（`door`）に分けて作ります。戸口の敷居が原点で、外が +z です。

| `style` | 造り |
| --- | --- |
| `turf-hall` | 芝を積んだ厚い壁と芝の屋根の広間。アイスランド、グリーンランド、ヴィンランド |
| `pit-hut` | 壁の低い、小さな半地下の小屋 |
| `daub-house` | 編み枝に土を塗った壁と茅葺き、外から支える控え柱。ハイタブのような交易の町 |

- 部屋の長さと幅（`long`・`wide`）、壁（`wall`）、戸（`door`・`doorAt`）、屋根（`pitch`・`hip`・`cover`）、柱の間隔（`bay`）、煙出し（`vents`）、腰掛け（`bench`）、炉（`hearth`）を変えられます。省くと様式の値です。
- 戸口の上の小さな切妻は `porch` で付け外しします。無い家で戸が軒より高いときは、屋根が戸の上だけ丸く持ち上がります。
- `wallsUpTo(0〜1)` は、途中まで積んだ（土壁なら、柱を立てて途中まで塗った）壁です。`inside()` は、戸を開けた室内です。
- `remains(x, z)` は、千年後に残る土手の高さです。地形の高さに足して、遺跡の地面を作れます。
- `plants` は壁と屋根に生える草の置き場所、`keep` は `terrain` に渡す平らな所です。
- **間取り、壁の厚さ、芝の段、2列の柱は、ランス・オ・メドーとアイスランドの発掘によります。** 壁の高さ、屋根の勾配、戸の寸法は資料に無く、推定です。

## ホールと劇場（`algorithms/venue`）

`venue(値, 種)` は、地下のライブハウスから2,000席のコンサートホールまで、催しの会場の中を作ります。種類は8つ、見本は17です。値、見本の人数、席と通路の決まり、寸法の拠り所は[値から作るホールと劇場](venues.md)にあります。

## 野球場とサッカー場（`algorithms/stadium`）

`stadium(値, 種)` は、河川敷の草野球場やフットサルパークから9万人のスタジアムまで、競技場を作ります。種類は7つ、見本は14です。同じ競技場を、試合、コンサート、展示会に組み替えられます。値、見本の人数、見通しと通路の決まり、寸法の拠り所は[値から作る野球場とサッカー場](stadiums.md)にあります。

## 体育館とアリーナ（`algorithms/gym`）

`gym(値, 種)` は、小学校の体育館から2万席のアリーナまでを作ります。種類は6つ、見本は16です。床の線と器具を、バスケット、バレー、体操競技、柔道など27通りに組み替えられます。値、見本の席の数、種目ごとの広さ、寸法の拠り所は[値から作る体育館とアリーナ](gyms.md)にあります。

## 家（`algorithms/house`）

家1軒の外側です。正面の下の中央が原点で、+z を向きます。中身はありません。

```ts
import { house, styles } from "../src/algorithms/house";

const { shape, eaves, high } = house({ style: "timber", wide: 6, deep: 7, floors: 2 }, 5);
```

| 値 | 範囲 |
| --- | --- |
| `style` | `styles` の名前。`stone`・`timber`・`log`・`adobe`・`machiya`・`brick`・`gabled`・`siding`・`shops`・`offices`・`frontier` |
| `wide`・`deep` | 0 より大きい長さ |
| `floors` | 1〜40 の整数。種類ごとのふつうの数は `styles` の `floors` |
| `left`・`right` | 横の壁を作るか。隣の家に隠れるなら `false`。省くと作る |
| `roof`・`shop` | 屋根の形と、1階が店か。省くと種から決まる |
| `front` | `frontier` だけ。だれの家か（`trade`）、看板壁の形（`shape`）、ひさし（`porch`）、看板の言葉（`words`）、塗装のはげ（`worn`）、歩道の奥行き（`walk`）、手前の隣にバルコニーがあるか（`behind`。看板をひさしの前縁に立てる）。`trade` のほかは省ける。店の名前と形の一覧は `algorithms/frontier/trades.ts` |
| 種 | 整数 |

返る `shape` は、`Mesh` と同じ並びの普通の配列に、木目や石の段に沿った長さ（`grain`）、色（`tint`）、材料と種と影の番号（`look`）を頂点ごとに足した物です。材料の番号は、`src/algorithms/house/stuffs.ts` の並びの順です。`eaves` は正面の壁の高さ、`high` は全体の高さです。塗り方は `src/parts/grounds/built.ts` にあります。`frontier` の家は、看板の場所・大きさ・言葉を `signs` で返します。窓と戸口の奥に見える部屋は `inside`、その手前の透けるガラスは `clear` に、`shape` と同じ並びで分けて返します。部屋は外の光で塗らないので、別に描きます（`src/parts/grounds/inside.ts`）。字は使う側が描きます（`src/stages/grounds/signs.ts`）。

通りに家を並べるときは、`src/algorithms/split.ts` の `lotsAlong(長さ, { unit, twice, asked }, 乱数)` が敷地を割ります。`asked` で頼んだ敷地を先に決まった場所へ置き、残りを `unit` に近い間口で埋めます。[西部の町](grounds.md#西部の町)が使っています。

### 町の家を1軒だけ置く

作った町の配置から家を選び、照明のある three.js の `scene` に置く例です。元の町の配置は変わりません。番号はどれも0から数えます。

```ts
import { greekTown } from "./src/algorithms/greek-town";
import { createGreekHouse } from "./src/parts/greek-town/three";

const plan = greekTown({ openHouse: { row: "north", lot: 3 } }, 41);
const house = await createGreekHouse(plan, 2);
house.group.position.set(12, 0, -6);
house.group.rotation.y = Math.PI / 2;
scene.add(house.group);

// 場面を閉じるとき
house.dispose();
```

| 町 | 選ぶ場所 | 描画用の関数 |
| --- | --- | --- |
| [古代ギリシャ](greek-town.md#家を1軒だけ置く) | 中心街の `plan.houses[i]`、散歩の街区の `block.lots[i]` | `await createGreekHouse(plan, i)` または `await createGreekHouse(block, i)` |
| [マヤ・アステカ・インカ](americas-town.md#家を1軒だけ置く) | `plan.courts[c].wings[i]` | `createAmericasHouse(plan, c, i)` |
| [ヤズド・ジッダ・サナア](middle-east.md#家を1軒だけ置く) | `plan.plots[i]` のうち `use === "house"` | `await createMedinaHouse(plan, i)` |
| [後漢の市場](han-market.md#家を1軒だけ置く) | 屋敷、または `plan.rows[row].shops[shop]` | `await createHanHouse(plan)` または `await createHanHouse(plan, { row, shop })` |
| [唐・宋・元・明の都](capitals.md#家を1軒だけ置く) | `district(plan)` または `streetBlock(plan, n)` の `houses[i]` | `await createCapitalHouse(block, i)` |
| [アトランティス](atlantis.md#家を1軒だけ置く) | `plan.lots[i]` | `createAtlantisHouse(plan, i)` |

どの `group` も正面の壁の下端中央（門のある屋敷は塀、後漢の店は前の柱の列）が原点で、正面は +Z、上は +Y、単位は m です。玄関は中央からずれることがあります。位置と向きは床や付属物にも反映されます。道、町の地面、歩ける範囲は含みません。

形だけが必要なら各町の計算関数を使えます。こちらは町の座標で形を返し、`front` に基準点 `x, y, z` と向き `turn`（ラジアン）が入ります。単独用の形では隣家や外塀が隠していた所も作ります。

## 城・教会・神殿（`algorithms/landmark`）

11種の建物の外側です。様式ごとの比で組みます。日本の天守と櫓は5城を参考にした型と創作2案から、棟の構成と仕上げを選べます。寸法は模型用です。正面が +z、地面が y = 0、全体のまん中が x = 0・z = 0 です。

```ts
import { landmark, landmarkNames, valuesOf } from "../src/algorithms/landmark";

const keep = landmark("tenshu", { floors: 3, wide: 12, deep: 11, high: 21, base: 5 });
const group = landmark("japanese-castle", { style: "himeji", span: 1.1, base: 12 }, 7);
const ruin = landmark("greek-temple", { columns: 8, ruin: 0.5 }, 7); // 種で崩れ方が変わる
const far = landmark("cathedral", {}, 0, 0); // 遠くに置く粗い版
valuesOf("castle"); // 頼める値と、その範囲
```

| 名前 | 中身 | 主な値 |
| --- | --- | --- |
| `tenshu` | 日本の天守。反った石垣、重ねた屋根と破風、しゃちほこ、入口の小さな櫓 | `floors` 1〜6層、`high`（しゃちほこの先まで）、`base`（石垣）、`look`（`white`・`black`・`wood`）、`gables`、`balcony`、`annex` |
| `japanese-castle` | [江戸・姫路・大阪・安土・熊本・岐阜と創作2案](edo.md#天守と櫓の八つの型) | `style`（`edo`・`himeji`・`osaka`・`azuchi`・`kumamoto`・`gifu`・`hirajiro`・`late-edo`）、`span`（平面の倍率）、`height`（建物の高さの倍率）、`base`（石垣の高さ）、`pitch`（勾配） |
| `castle` | 西洋の城。城壁、塔、落とし格子の門、天守、館、井戸 | `wide`・`deep`、`walls`・`towers`、`shape`（`round`・`square`）、`between`（間の塔の数）、`roofs`、`keep` |
| `village-church` | 石の村の教会。正面に鐘の塔 | `tower`、`top`（`spire`・`battlements`・`saddle`）、`porch`、`clock`、`stone`、`roof` |
| `boarded-church` | 板張りの教会 | `steeple`（尖塔の先）、`windows`、`shutters`、`paint`（`white`・`old`・`none`） |
| `cathedral` | 尖ったアーチの大聖堂。双塔、ばら窓、飛び梁、丸い奥 | `wide`（身廊の幅）、`high`、`bays`、`choir`、`transept`、`towers`、`spires`、`flyers` |
| `greek-temple` | 四方を柱で囲む神殿 | `order`（`doric`・`ionic`・`corinthian`）、`columns`、`flank`、`high`（柱の高さ）、`apart`、`ruin` |
| `roman-temple` | 高い基壇と、正面だけの柱廊 | ギリシャの値と、`porch`・`podium` |
| `egyptian-temple` | 塔門、オベリスク、旗竿、中庭、列柱の広間 | `high`、`lean`、`court`・`hall`（0 で無し）、`masts`、`paint` |
| `white-house` | ホワイトハウスの本館。北の三角破風と南の半円形の柱廊 | `scale`（全体の倍率、0.25〜2） |
| `pentagon` | ペンタゴン。五重の棟、光庭、連絡部分と玄関 | `scale`（全体の倍率、0.25〜2） |

- 返るのは `shape`（家と同じ並び。[家](#家algorithmshouse)）、`size`（幅・高さ・奥行き）、`told`（入りきらずに変えた値）です。
- ホワイトハウスの基準面は南の芝生です。ペンタゴンの原点は張り出した玄関も含む外接枠の中心です。[庭と外構を含む舞台の使い方](washington-landmarks.md)に、地面の高低差と中庭の中心を合わせる方法があります。
- **神殿の寸法は、柱の高さと数から決まります。** 柱の太さは高さ ÷ 5.6（ドーリア式）・9（イオニア式）・10（コリント式）で、間隔 `apart` は太さの何倍かです。
- `ruin` は 0 が無傷、1 がほぼ床だけです。0.08 より小さい値は、屋根がまだ保つので 0 にします。両端の柱が立っている所にだけ梁が残り、倒れた柱と石が周りに転がります。
- 細かさは最後の値です。2（近く。約1万1千〜11万7千三角形）、1、0（遠く。約2千6百〜2万5千）。
- three.js では `src/parts/landmarks/three.ts` の `sceneLandmark(名前, 材料, 値, 種, 細かさ)` が、`mesh`・`made`・`dispose()` を返します。材料は `landmarkMaterial()` の1つを全部で共有し、`night(0〜1)` で一部の窓に灯りが入ります。場面の普通の灯りと影で描けます。
- 絵で確かめるのは `bun scripts/landmarks/look.ts <名前か一覧の名前>`（`verification-reports/landmarks/look/`）です。一覧 `backs` は、裏返った面を赤紫で見せます。

## 地形に合わせて延ばす城壁（`algorithms/grounds/rampart`）

[城壁の作り方](rampart.md)には、中国・西洋・日本の様式を選んで、町を囲む例、尾根をたどる例、折れ線を延ばして1区間だけ置く例があります。[`greatWall()` で万里の長城](rampart.md#万里の長城)も作れます。門道、壁上、地上からの階段の高さを同じ計画から読めます。

## 地形から建てる西洋の城（`algorithms/castle`）

`castle({ land: "spur", age: "keep" }, 3)` が、地形から縄張り、歩ける道、壁と塔、建物の計画を作り、`castleShape(計画)` が形と小物の取付点を返します。[値の一覧、画面の操作と描画](castles.md)に例があります。

## 古代ギリシャの町並み（`algorithms/greek-town`）

`greekTown({ agora: { bays: 10 } }, 41)` で中庭のある住宅10戸、街路、柱廊、水場の配置を作ります。`bun scripts/greek-town.ts` で町を組み替えて歩けます。[画面の操作、値の一覧と描画部品の使い方](greek-town.md)に例があります。

## 神々の都（`algorithms/olympus`）

`olympus({ cloud: -24, ruin: 0.3 }, 41)` で、岩山、床と階段と橋、十二の館、木と灯りの位置を作ります。`floorAt(x, z)` と `free(x, z)` で、立てる高さと通れる所が分かります。`bun scripts/olympus.ts` で歩けます。[画面の操作、値の一覧と映像での使い方](olympus.md)に例があります。

## 冥界の街（`algorithms/hades`）

`hades({ lamps: 0.5 }, 41)` で、天井のある空洞、六段の街、館と門、川、木と花、灯りの地図を作ります。`floorAt(x, z)` と `free(x, z)` で、立てる高さと通れる所が分かります。`bun scripts/hades.ts` で歩けます。[画面の操作、値の一覧と映像での使い方](hades.md)に例があります。

## 場から作る皮（`algorithms/skin.ts`）

場所を渡すと「中なら正、外なら負」の数を返す関数から、その表面の形を作ります。空洞、張り出した岩、丸い物をつないだ像のように、高さの面では書けない形に使います。

```ts
import { merged, skinOf } from "../src/algorithms/skin";

const ball = (x, y, z) => 3 - Math.hypot(x, y, z);
const { position, normal, index, extra } = skinOf(ball, { from: [-4, -4, -4], to: [4, 4, 4], each: 0.5 });
```

- 数は、表面の近くで1 m につき約1変わるように書きます。`each`（m）が細かさで、調べる点は600万までです。
- `merged(a, b, soft)` は二つを1つにつなぎ、間のくぼみを `soft` m の幅で埋めます。
- `extra.open` は、表面の前がどれだけ開けているか（0〜1）です。奥まった所を暗くするのに使います。
- 箱の縁で切れた所は閉じません。閉じたいときは、場の方で縁を中にします（`hades/cave.ts` の `shell` が手本）。

## 水の輪の町（`src/algorithms/atlantis`）

リポジトリ内で `atlantis({ sea: 4.2, metal: 0 }, 41)` を呼ぶと、三重の水の輪と海の町、家と市場、神殿の山、背後の山並み、滝、舟と灯りの位置を作ります。`plan.floorAt(x, z)` と `free(x, z)` で、床の高さと通れる所が分かります。`bun scripts/atlantis.ts` で舟と徒歩で回れます。[画面の操作、値の一覧と映像での使い方](atlantis.md)に例があります。

## 中東の町並み（`algorithms/medina`）

`medina({ style: "sanaa", lane: 3 }, 7)` で、ヤズド・ジッダ・サナアのどれかに似た旧市街を作ります。市場通り、モスクと広場、曲がった路地、袋小路、どの家にも戸口がある敷地が決まり、`raised(町)` がその上の建物の形と飾りの取付位置を返します。`bun scripts/medina.ts` で町を組み替えて歩けます。[画面の操作、値の一覧と描画部品の使い方](middle-east.md)に例があります。

## 中南米の町並み（`algorithms/americas-town`）

`americasTown({ site: "mexica", canal: 6 }, 41)` で運河と住宅、木橋、船着き場、耕地を配置します。`site` を `ceren` にするとマヤの集落、`ollantaytambo` にするとインカの街区になります。`bun scripts/americas-town.ts` で[三つの地区を組み替えて歩けます](americas-town.md)。

## 江戸の町並み（`src/algorithms/edo`）

リポジトリ内で `edoStreet({ frontage: 10, deep: 36 }, 7)` を呼ぶと、通りの両側に町屋敷を割り、店・路地・井戸・裏長屋・小物の位置を返します。`bun scripts/edo.ts` でブラウザーから町を歩けます。[江戸町歩きの使い方と値の一覧](edo.md)に配置の読み方と GLB の合わせ方があります。

## 橋（`algorithms/bridge`）

岸から岸へ渡す橋を1つ作ります。原点は真ん中で、岸の地面の高さが y = 0、橋は x の向きに渡ります。

```ts
import { bridge, deckOf, roomUnder } from "../src/algorithms/bridge";

const { shape, moves } = bridge({ style: "japanese", span: 5.6, round: 0.9, water: 1.15, bed: 2.3 }, 7);
const deck = deckOf("japanese", 5.6, 0.9); // deck.at(x) は、そこに立つ人の足元の高さ
const free = roomUnder("japanese", deck, 1.15, 1.1); // 真ん中の左右1.1 m を、水面からこの高さまで通れる
```

| 値 | 範囲 |
| --- | --- |
| `style` | `bridgeStyles` の名前。`stone`・`brick`・`iron`・`chinese`・`japanese`・`plank`・`modern`・`bascule`・`dutch` |
| `span` | 岸から岸までの長さ |
| `round` | 反り。0（平ら）〜1（人が歩いて越えられるいちばん丸い形） |
| `rail`・`paint` | 欄干と色。省くと種類に合わせる |
| `water`・`bed` | 岸から水面までと、水の底までの深さ |

段は1段12 cm までです。`bascule` と `dutch` は、`moves` に動く部分と、その回る軸と角度を持ちます。

可動橋の床面は `deck.at(x)` に合わせます。鋼橋は短い桁を鋼板と補強材で組み、片側の桁が約4 mを超えると上にトラスを組みます。木橋は床板の長手を橋の幅に沿わせ、門柱の上の腕と床が同じ角度で回ります。吊り材の `at` は回転軸から取付点までの差です。反った床では高さの差も使います。

屋外舞台と対話デモは同じ形と[開閉の計算](../src/algorithms/bridge/motion.ts)を使います。動く部材にも材料、木目の方向、模様の種を持たせ、表面の仕上げはそれぞれの描画側が担当します。

## 舟（`algorithms/boat`）

小さな舟を1艘作ります。原点は水面の真ん中で、舳先（へさき）は +z です。`boats` に7種（手漕ぎ・和船・篷船・屋形船・運河の細長い船・帆の舟・モーターボート）の長さ、幅、沈む深さ、水面からの高さがあります。`ribAt` は断面、`skinAt` は船べりの場所を返します。舟を物として作るのは [`things/boat`](things.md) です。

## 積もる雪（`algorithms/snow`）

渡した形の、空に向いた面に積もる雪の形を作ります。

```ts
import { snowOn } from "../src/algorithms/snow";

const coat = snowOn({ shape: { position, index }, deep: 0.12, kept: (x, y, z) => (y > 0.2 ? 1 : 0) }, 3);
```

- `deep` は、広くて平らな面での厚さ（m）です。細い物には少なく、60度より急な面には積もりません。縁は丸くなります。
- `kept` は、その場所に残る割合（0〜1）です。軒下や、踏まれる所を減らすのに使います。軒下は `kept: openSky(shape)` で空きます（同じ形の面が真上にある所は 0）。`cut` を渡すと、その場所の面を指定の大きさまで細かく分けます。
- 角は元の形の上にあり、`extra.lift` がそこから持ち上げる向きと量です。`lift` を何割かにすると、薄い雪になります。

## 床の層（`src/algorithms/floors`）

床を、下から順に重ねた層の値で表します。[`floor`](things.md#床と敷物)と、部屋と屋外の床が使います。フォルダーを持たない、部屋と屋外の床のための計算です。

| 使うもの | 中身 |
| --- | --- |
| `layings`・`tableOf(並び)` | 1枚ずつの張り方と、画面で場所から1枚を引く表。どの張り方も、すき間も重なりもない |
| `gridOf(広さ, 升, 高さ)`・`waterOn(...)`・`puddlesOver(地面, 割合)` | 高さの升と、あふれる直前の水位。`waterOn` はくぼみごとに何割かまで、`puddlesOver` は地面の決めた割合を覆うまで水を入れる |
| `printOf(土, 深さ)`・`treading(升, 土, 深さ)` | 1歩の型と、それを1歩ずつ押す道具。雪・砂・泥の3つ。押す順番では変わらない |
| `flat`・`rolled`・`upStairs`・`folded`・`sheetOf` | 敷物の横から見た線と、厚みのある1枚の形。どう敷いても長さは変わらない |
| `carpet`・`kilim`・`stripes`・`checks` | 柄。種から決まる |

## 屋外の広場（`algorithms/grounds`）

型と値から、家・木・街灯・置く物がどこに立つかを決めます。形は作りません。舞台にするのは `src/stages/grounds/` です（[値から作る屋外の広場](grounds.md)）。

| 入口 | 中身 |
| --- | --- |
| `layouts` | 10の型。立ち位置、道、見る場所、物を置ける範囲 |
| `scenery` | 選べる値の表 |
| `planned(型の名前, 値, 種)` | 計画。ただの JSON |
| `landOf(計画)` | 場所ごとの土地。高さ（`at`。水の底も）、立つ人の足元の高さ（`stands`。橋と桟橋の上も）、舗装の縁からの距離（`paved`）、岸からの距離（`dry`）、森の濃さ（`woods`）と、水面の高さ（`water`） |
| `stairsOf`・`upAt` | 段の縁と、場所ごとの段の高さ |

## 昇降と駅（`algorithms/climbs`・`algorithms/station`）

階段・スロープ・エスカレーター・エレベーターと、それを使う駅です。値の一覧と作りは[値から作る駅](stations.md)にあります。

| 入口 | 中身 |
| --- | --- |
| `stairs`・`ramp`・`escalator`・`lift`（`値, 種`） | 1つの昇り口。足元が原点で、−z へ上る。`shape`・`panes`・`moves` と、立つ人の足元の高さ `stands(x, z)` |
| `planned(値, 種)`（`station`） | 駅の計画。ただの JSON |
| `shaped(計画)` | 駅の形。`shape`・`panes`・`moves` |

## 手で書いた字（`algorithms/writing`）

文を、1画ずつの平たい帯にします。帯は、書く面のまん中を原点に、+z を向きます。

```ts
import { lettersOf, readLetters, writing } from "../src/algorithms/writing";

const letters = readLetters(bytes); // src/parts/writing/assets/ の、lettersOf(hand) の名前のファイル
const { shape, size, missing } = writing(
	{ words: "本日の\n{{ケーキ}}", wide: 0.5, high: 0.7, size: 0.1, hand: "scrawl", runs: "rows", from: "middle", slant: 0, broad: 0.0066 },
	letters,
	3,
);
```

- `size` は、収めるために縮めた後の字の高さ、`missing` は、字のデータに無く「〓」にした字です。半角のカナや、濁点が離れた字は、ふつうの字に直してから探します。`signsIn(文)` は、その文に要る字の一覧です。
- 看板の字は `printed({ words, type, high, most, down }, letters)` です。1行か1列を、太さのそろった平らな形にします（`type` は `brush`・`round`・`heavy`・`fine`）。長ければ幅を詰めてから縮め、`most` を越えません。シェーダーは要りません。[駅名](stations.md#駅名)が使います。
- 立体にする字は `carved({ words, type, high, most }, letters)` です。`printed` と同じ形と幅で、字ごとに、画の重なりを1つにまとめた輪郭（穴つき）と、左右・上下の端を返します。`algorithms/solid` の `raised` で厚みを付けます。[題](play.md#始めの題と終わりの静止)が使います。
- `shape.extra` の `on` は、画のまん中からの距離・画の始まりからの距離・画の長さ・書く順（0〜1）、`own` は、画の番号・そこでの太さの半分・目立つ色かどうかです。チョークやマーカーの質感は、この値から `src/parts/writing/glsl.ts` が描きます。
- 字のデータは、公開フォント Klee One と Yomogi の画の中心線です（SIL Open Font License 1.1。[写し](../THIRD-PARTY-LICENSES.txt)）。`bun scripts/letters.ts` で作り直します。

## NYC のビル群（`algorithms/nyc`）

この地割と棟を使って歩道から店先を撮るには、[アメリカの街角](american-city.md)を参照してください。

2016年のマンハッタンを、1974〜2016年に建った建物だけで作ります。形は市の法律（中心部の商業地区の高さと後退の決まりと、道の際をそろえる地区の決まり）から、敷地の幅・階数・用途・年の混ざり方は市の公開データを数えた表から出ます。名のある建物や、特定の番地は作りません。

```ts
import { block, building, districts, highOf, meshOf } from "../src/algorithms/nyc";

// 1街区：中心部の混ざり方で、長さ 280 m
const midtown = block({ ...districts.midtown, long: 280 }, 41);
const seenFar = meshOf(midtown, "far");

// 1棟：60 m 四方、大通りと脇道の角、2016年、50階の事務所
const tower = building(
	{ width: 60, depth: 60, streets: { front: 30.5, left: 18.3 }, year: 2016, floors: 50, use: "office" },
	4,
);
const high = highOf(tower);
const seenNear = meshOf(tower, "near");
```

`block` と `building` が返すのは、階ごとの床を書いた数だけの設計図です。`meshOf(設計図, 細かさ)` で `Mesh` にします。同じ設計図なら、どの細かさでも階と柱間の数、屋上の物の場所は同じです。

| 細かさ | 中身 | 1街区の三角形 |
| --- | --- | ---: |
| `far` | 塊と、屋上の小屋や囲い | 約 1,000 |
| `middle` | 屋上の手すり壁と水槽、店先、入口のひさしも | 約 5,500 |
| `near` | 窓が1つずつくぼむ。ベランダと冷却塔も | 約 56,000 |

| 値（`building`） | 範囲 |
| --- | --- |
| `width`・`depth` | 6〜250・12〜250 |
| `streets` | 辺ごとの道の幅、6〜60。`front` は必ず要る。書かない辺は隣か裏。`left` は −x（道に立って建物を見たときの左） |
| `year` | 1974〜2016 の整数 |
| `floors` | 1〜110 の整数 |
| `use` | `home`・`office`・`hotel` |
| `form`（省くと選ぶ） | `low`・`steps`（段々。下がるのは2回まで）・`wall`（道の際に8〜15階ほどの壁）・`tower`（基壇と塔）・`plaza`（広場の塔） |
| `skin`（省くと選ぶ） | `bronze`・`bands`・`granite`・`brick`・`curtain`・`clear`・`grid` |

| 値（`block`） | 範囲 |
| --- | --- |
| 地区の表 | `districts` の `midtown`・`downtown`・`uptown`。同じ形の表を自分で書いてもよい（敷地の幅は20〜420フィート、階数は1〜110） |
| `long`・`deep` | 80〜400・40〜120。省くと 280 と 61（5番街から6番街の間）。ほかの長さの例は、6番街より西 244、1番街から2番街 198、2番街から3番街 186 |
| `avenue`・`street` | 6〜60。省くと 30.5 と 18.3 |

- **階数は目安。** 法律か敷地に余地が無ければ、頼んだより低くなります。出来た階数は `floors` から読みます。選んだ `tower` か `plaza` が敷地に入らないときは `RangeError` になります。
- **置き方。** 1棟は敷地の中心が原点で、正面が +z です。街区の `buildings` には、場所（`x`・`z`）と、左へ回す4分の1回転の数（`quarter`）が付きます。three.js なら `position.set(x, 0, z)` と `rotation.y = quarter * Math.PI / 2` です。`meshOf` に街区を渡すと、置いた物を歩道ごと1つにします。`buildings` を空にして渡すと、歩道だけになります。
- **街を並べる。** 隣の街区の中心までは、x に `long + avenue`、z に `deep + street` です。4つとも街区の値に入っています。歩道は y = 0、車道は y = −0.15 で、車道の面は付きません。
- **`extra.look`** は4つの数です：`stuffs` の何番目の材料か、明るさ、種、光の届き方（0〜1）。色は持ちません。普通の材質の色にする例は `scripts/nyc/finish.ts` にあります。窓を描かないときのために、`far` と `middle` の壁は、壁とガラスを混ぜた色にします。近くの形を離れて見た色と同じになります。種は、1棟の壁とガラスでは同じ数です。
- **`uv`** は、窓を描く壁（下の `extra.window` がある面）では柱間と階を1と数えます。ほかの壁と床ではメートルです。細い棒の側面、丸い物、斜めの屋根では0です。
- **`extra.window`** は、`far` と `middle` の平らな壁に窓を描くための値です：ガラスの材料、柱間に占める幅の割合、階の中の下端と上端。窓の無い面では全部0です。画素ごとに、次の式で窓になります。

```glsl
vec2 c = fract(vUv);                       // uv
float pane = step(abs(c.x - 0.5), vWindow.y / 2.0) // extra.window
	* step(vWindow.z, c.y) * step(c.y, vWindow.w);
vec3 colour = mix(wall, glass, pane);      // 窓ごとの明るさは floor(vUv) から決める
```

- 実物との違い：床が敷地を覆う割合は、中央値が合い、ばらつきは実物の7割ほどです。敷地の幅は、とくに角で、実物より狭めです。幅30 m 未満の角の建物は、実物より3割ほど低くなります（[比べた数](../spec/.archived/nyc-buildings-2026-12-24.md#5-結果)）。

GLB と絵にする命令は `bun scripts/nyc.ts midtown` です。`--detail=far` か `--detail=middle` で、遠くの形も書き出せます（[作り元の説明](../scripts/README.md)）。

## マンハッタン全島（`algorithms/manhattan`）

2016年の終わりの島を、市の測量から写します。上の `nyc` と違い、規則から作るのではなく、実在の約4万6千棟が、実物の場所・形・高さで立ちます。何を測り、何を作ったかは[設計書](../spec/.archived/manhattan-2026-12-24.md#2-本物の部分と作った部分)にあります。

```ts
import { buildingsOf, groundAt, laidOn, looksOf, readCity } from "../src/algorithms/manhattan";

const city = readCity(bytes); // bytes は部品の側の cityFile（parts/manhattan/assets/manhattan.bin）
const looks = looksOf(city, 1); // 壁の材料と窓の割り方。建物ごとに1つ
const houses = buildingsOf(city, looks); // 1 km の升ごとに1つの Mesh
const roads = laidOn(city.relief, city.roads); // 地面に沿って敷く
const y = groundAt(city.relief, 0, 0);
```

ここだけは、入口の1つ目が値ではなくファイルの中身です。種が決めるのは、測っていない物だけです。

| 関数 | 返る物 |
| --- | --- |
| `readCity(bytes)` | `City`。建物（地面の高さ・年・用途・階数・屋根）、地形、岸、対岸、公園、水面、車道、橋の床。違うファイルや途中で切れたファイルは、理由を言って止まる |
| `looksOf(city, 種)` | 建物ごとの壁・硝子・窓の割合・階の高さ・柱の間 |
| `buildingsOf(city, looks)` | 升ごとの形。`uv` は窓の数で数えた壁の場所、`extra.own` は建物の番号 |
| `laidOn(relief, 輪郭)`・`platesOf(...)`・`flatOf(...)`・`quaysOf(...)` | 地面に沿わせた面、厚みのある床、平らな面、岸の壁 |
| `treesOf`・`tanksOf`・`housesBeyond`（`city, 種`） | 木、屋上の給水タンク、対岸の家の場所と大きさ。形は使う側が作る |
| `crowdOf(city)` | まわりの建物の平均の高さの地図。道の底の暗さに使う |
| `bridgeOf(bridges[名前], 地面の高さ)` | ブルックリン・マンハッタン・ウィリアムズバーグ・クイーンズボロ・ジョージワシントンの橋 |

場所の原点はコロンバスサークルで、+x が東の岸、+z がダウンタウンの向き（真北から 28.9 度東に傾いた軸）、+y が海面からの高さです。

ファイルを作り直す命令は `bun scripts/manhattan.ts data` です（[作り元の説明](../scripts/README.md)）。

## 電車（`algorithms/train`）

1両（蒸気だけは機関車と炭水車）の形です。先頭は +z、レールの上が y = 0 です。ふつうの電車は、断面を長さ方向に運び、先頭だけ細く低くします。路面電車は前後とも三枚窓で、両端に運転台があります。蒸気は、大きな動輪の上にボイラーを載せ、運転室と炭水車を後ろにつなぎます。

```ts
import { train, trainKinds } from "../src/algorithms/train";

const car = train(trainKinds.shinkansen, 7); // E5系の先頭車。15 m がノーズ
const loco = train({ ...trainKinds.steam, drivers: 4 }, 7); // 動輪の数だけ変えた蒸気
const tram = train(trainKinds.tram, 7); // 二重屋根の路面電車
const short = train({ ...trainKinds.tram, long: 6.4 }, 7); // 窓の数も減る
```

`trainKinds` に6種（`steam`・`tgv`・`shinkansen`・`zairai`・`metro`・`tram`）あります。値は公表寸法をもとにしていて、`src/algorithms/train/kinds.ts` の `TrainKind` に意味があります。

| 値 | 範囲 |
| --- | --- |
| `long`・`wide`・`high`・`floor` | 3〜60・2〜4・2〜5・0.5〜1.6 m |
| `nose` | 0 から `long` の62%まで。先端の幅と高さは `tipWide` 0.1〜1、`tipHigh` 0.2〜1 |
| `boxiness` | 2（楕円）〜6（角の丸い箱） |
| `doors`・`pantographs` | 0〜6・0〜2 の整数 |
| `trailer`（中間車の長さ） | 3〜60 m。新幹線 25 m、TGV 18.7 m のように先頭車と違う |
| `driver`・`drivers`・`boiler`（蒸気だけ） | 0.5〜2.2 m・2〜5 の整数・1〜2.6 m |
| `tram.gauge`・`tram.wheelbase`・`tram.wireHeight`（路面電車だけ） | 軌間・前後の車軸の間隔・レール面から架線までの高さ。標準は 1.067・2.6・5 m |

- **`extra.part`** は部位の番号です（`trainParts` の順に `body`・`glass`・`frame`・`accent`・`gear`・`brass`・`lamp`）。色は使う側が決めます。
- three.js では `src/parts/trains/three.ts` の `createSceneTrains(種類)` が、`build(種)` で1両、`formation(両数, 種)` で編成を返します。ふつうの電車は両端が先頭車、蒸気は機関車と客車、路面電車は先頭の電動車とポールのない付随車です。材料は種類ごとに共有し、形は `disposeTrain` で返します。
- Blender での試作は `bun scripts/trains/trial.ts` で OBJ に出し、`bun scripts/blender.ts --python scripts/trains/render.py` で `verification-reports/trains/` に比較の絵を作ります。

### 路面電車（`tram`）

[平安神宮の保存車両](https://readyfor.jp/projects/heian-nden/announcements/341453)の外寸（長さ 8.382 m、幅 2.020 m、高さ 3.299 m）を参考にした二軸車です。塗装や番号は創作です。`pantographs` は[トロリーポール](https://www.meijimura.com/experience/京都市電-乗車体験/)の本数です。屋根の高さは `high`、滑車の上端は `tram.wireHeight` です。レールと架線は車体に含みません。

側面は扉の間に窓と長椅子を並べます。扉は幅 0.89 m、客室は一区間 0.42 m 以上、床から屋根上までは 2.22 m 以上要ります。`nose` は両端の斜めの窓の奥行き（0.15 m から車幅の36%まで）、`tipWide` は正面中央の幅の割合（0.39〜0.7）です。`tipHigh` と `boxiness` は路面電車には使いません。

## 太陽系（`algorithms/solar`）

[太陽系模型室](solar.md)で地球の大陸を正面に向けたり、雲や大気、昼夜、食、土星の環が落とす影を動かしたりできます。`body({ name: "saturn", detail: 1 }, 7)` は本体と環の形を返します。太陽、8惑星、月、木星の主要4衛星の[単体 GLB](../models/solar/)も同じ定義から作ります。

## ロケット（`algorithms/rocket`）

リポジトリ内の映像で使う [ロケットの模型](rockets.md) は `rocket({ preset: "mv-5", detail: 1 }, 0)` のように作ります。[探査機・望遠鏡・宇宙ステーション・衛星](rockets.md#宇宙機の単体模型)を含む23形態と部品の自由な組み合わせに対応し、取付点、分離する単位、噴射口の中心を返します。`partsOf("shuttle", 0.1)` のように機体表の縮尺を変えられます。画面と GLB で同じ形と材料を使い、はやぶさ・オービター・Starship 上段には[接写用の単体 GLB](rockets.md#接写と実機写真)もあります。

## 車（`algorithms/car`）

T型フォードから路線バスまで21台です。形は値から計算し、読むファイルはありません。前が +z、左が +x、地面が y = 0 です。

```ts
import { car, carNames, valuesOf } from "../src/algorithms/car";

const sedan = car("sedan");
const long = car("step-wagon", { long: 5.1, paint: "navy" });
const delivery = car("delivery-truck", { paint: "sky", wings: "paint" }); // 旧式の箱型配送車
const bus = car("bus", { long: 8.9, doors: "1" }); // 窓の数も減る
const far = car("beetle", {}, 0, 0); // 遠くに置く粗い版
valuesOf("beetle"); // その車に頼める値と、ふつうの値
```

| 作り方 | 名前 |
| --- | --- |
| 値の表（50近い値を、どの車にも頼める） | `sedan`・`sports`・`hatch`・`wagon`・`offroad`・`van`・`pickup`・`truck`、実在の車に合わせた `trueno-86`・`porsche-911`・`gt-r`・`step-wagon`・`land-cruiser`、`dump` |
| 1台ずつ描いた物を、頼んだ寸法へ伸び縮みさせる（各寸法の±12.5%） | `model-t`・`toyoda-aa`・`beetle`・`jeep`・`delivery-truck` |
| バスの値（長さ、窓の幅、扉の側と数。鼻の長さ `nose` は `kit: "school"` のときだけ） | `bus`・`school-bus` |

- 返るのは `parts`（名前、材料の名前 `stuff`、形、動く所 `on`）、`joints`（動く所）、`size`（鏡と背負ったタイヤを除いた幅・高さ・長さ）、`told`（入りきらずに変えた値と、その車には付かない物）です。色は使う側が決めます。知らない名前や値は、止めて知らせます。
- **寸法は実車に合わせてあります。** 全長・全幅・全高が、頼んだ値の±2%に入ります（`test/cars.test.ts`）。`high` は屋根の高さなので、屋根より高い物が載る `truck`・`dump` と、`wing`（羽）を付けた背の高い車は、全体がその分だけ高くなります。元の寸法を資料で確かめていないのは、`toyoda-aa`・`beetle`・`dump` の全部と、`step-wagon` の全長、`land-cruiser` の車軸の間と全長です。
- **動く所**：ドア（`door1.L` など）、ボンネット、後ろの蓋（`lid`）、車輪（`front.L` など）。`step-wagon` の後ろのドアは後ろへ滑り、`trueno-86` の前照灯（`lamps`）は起き上がり、`dump` の荷台（`bed`）は持ち上がり、`school-bus` の停止の板（`stop`）は開きます。
- **顔と後ろは言葉で頼みます。** 値の表の車なら、どの言葉も組み合わせられます。`gt-r` の前照灯をセダンに付ける、などもできます。

  | 値 | 言葉 |
  | --- | --- |
  | `lamp`（前照灯） | `block`・`slit`・`round`・`dots`・`oval`（泥よけの中の楕円）・`hidden`（起き上がる）・`swept`（後ろへ流れる）・`low`（バンパーの中） |
  | `grille`（格子） | `slats`・`bars`・`net`・`none`・`mouth`（顎まで続く口。下の口 `intake` の中央も兼ねる）・`board`（窓の下の大きな板）・`frame`（灯りまで囲む枠） |
  | `tail`（尾灯） | `block`・`tall`・`band`（一文字）・`wide`（横に3色）・`rings`（丸4つ）・`post`（窓の横まで伸びる） |
  | `bumper`（バンパー） | `one`（車体と一続き）・`ledge`（段が回る）・`bar`（車体から離れた別の棒） |
  | `vents`（空気穴） | `none`・`wings`（前輪の後ろとボンネット）・`lid`（後ろ窓の下） |

  入る場所が無い組み合わせは、近い言葉に替えて `told` に入れます（後ろに荷室のある車の `post` や、ボンネットの短い車の `hidden` は `block` になる、など）。
- **灯火と口は、外皮に開けた穴です**（`algorithms/car/inlay.ts`）。見る向きを決めて輪郭を外皮へ写し、外皮をその線で切ります。切り取った面を、透明な蓋と奥の底に使うので、どの曲面にも隙間なく合います。給油口の蓋と、起き上がる灯りの蓋も、同じ仕組みで切り出しています。
- [`delivery-truck`](../catalog/algorithms/car/delivery-truck.md) は1940年ごろを想定した架空のボンネット付き配送車です。全長4.54 m、全幅1.82 m、荷室の屋根までの高さ（`high`）は2.18 mです。荷室の観音扉は `cargo.L` と `cargo.R` で片方ずつ開きます。泥よけと踏み板は標準では別色で、`wings: "paint"` で車体と同じ色になります。
- `model-t` の `top: "down"` は幌をたたみ、`jeep` の `top: "off"` は屋根と窓を外します。
- 細かさは最後の値です。2（近く。約4万5千〜8万三角形）、1（約3万3千〜5万7千）、0（遠く。約1万7千〜2万9千）。
- 会社の記章と文字は付けません。ナンバー板は無地です。`jeep` の縦の格子は、会社の印である7本を避けて6本にしています。
- three.js では `src/parts/cars/three.ts` の `sceneCar(名前, 材料, 値, 種, 細かさ)` が、`group`、`roll(進んだメートル)`、`open(動く所, 0〜1)`、`dispose()` を返します。材料は `carMaterials(色)` で作り、同じ色の車で共有します。
- 絵で確かめるのは `bun scripts/cars/look.ts <車の名前か一覧の名前>`（`verification-reports/cars/look/`）です。

## 歯車（`algorithms/gear`）

歯の形は本物と同じインボリュート曲線です。歯の大きさ `module`（ピッチ円の直径 ÷ 歯の数）が同じ歯車どうしは、歯の数が違っても噛み合います。軸は z、幅のまん中が z = 0、+x の側に歯のまん中が来ます。

```ts
import { gear, gearing } from "../src/algorithms/gear";

const wheel = gear({ teeth: 24, module: 0.01, wide: 0.04, body: "spokes" });
const helical = gear({ teeth: 24, module: 0.01, wide: 0.04, helix: 0.35 });
const { wheels, carrier } = gearing("planets", { teeth: 16, others: 40, module: 0.01 });
```

- `gear(値)` は1つの歯車です。`helix`（歯の傾き。ラジアン）ではすば、`cone`（軸からの角度）でかさ歯車、`inside` で内歯車になります。`body` は歯と軸の間の作り（`solid`・`web`・`spokes`）、`bore` は穴の直径です（`web` と `spokes` では、軸の周りに収まる大きさまで）。
- `rack(歯の数, module, 幅)` は歯の付いた棒、`worm(巻き数, module, 半径)` はねじの歯車です。
- `gearing(組み方, 値)` は、噛み合う所に置いた一組です。組み方は `pair`（2つ）・`train`（3つの列）・`planets`（遊星歯車）・`bevel`（軸が直角）・`rack`（回転を直線に変える）・`worm`（1回転で歯1つ分）の6つです。
- `wheels` のそれぞれに、置いた形 `shape`、中心 `at`、回る軸 `about`、最初の歯車が1ラジアン回る間に回る量 `ratio` が入っています。最初の歯車の角度を決めれば、ほかは `ratio` を掛けるだけで噛み合い続けます。ラックは `slides`（1ラジアンごとに進むメートル）、遊星は `carrier`（3つを支える腕の回る量）も使います。遊星の1つひとつは、`ratio` で自分の軸を回してから、`carrier` で全体のまん中を回します。
- 遊星歯車の歯の数は、3つが等しい間隔に入る数に直します（`others` は外の輪の歯の、およその数）。

## 馬（`algorithms/horse`）

品種・年齢・体つき・毛色・馬具の値から、骨の入った馬を1頭作ります。動き（歩く、駆ける、足で地面をたたく、食べるなど）も同じ入口の `motion` にあります。値、動き、足し方は[値から作る馬](horses.md)にあります。
