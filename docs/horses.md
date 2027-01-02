# 値から作る馬

品種、年齢、体格、毛色、馬具を値で選ぶと、馬が1頭できます。骨が入っていて、歩き、駆け、足で地面をたたき、手から食べます。形も動きも計算だけで作り、元になるモデルのファイルはありません。

シアターでは、小道具 `horse` として[作品](play.md#馬)に出せます。

## 試す

```sh
bun scripts/horses.ts                                          # 値の一覧
bun scripts/horses.ts look breeds coats faces tack builds      # 12品種、14の毛色、顔の白、馬具、体格を並べた絵
bun scripts/horses.ts look walk trot canter tap deeds          # 歩き、速足、駆け足、足で数える、ほかの動き
bun scripts/horses.ts look one --breed=draft --coat=roan --age=12   # 1頭をまわりから
bun scripts/horses.ts page                                     # つまみで試す HTML を1つ作る。サーバー無しで開ける
```

出る所は `verification-reports/horses/` です。

## 値

値の表は `src/algorithms/horse/values.ts` の `horseValues` にあります。どれも省けます。品種が体つきの全部を決め、ほかの値は、そこからどれだけ変えるかです。

| 分け | 値 |
| --- | --- |
| 品種 `breed` | `warmblood`（ふつうの乗用馬）・`thoroughbred`・`arab`・`trotter`（オルロフ・トロッター）・`andalusian`・`quarter`・`draft`（荷を引く重い馬）・`friesian`・`icelandic`・`kiso`（木曽馬）・`przewalski`・`shetland` |
| 年と大きさ | `age` 0.1〜30歳（3歳までは子馬。脚が長く、頭が短い。18歳ごろから背が下がり、顔が白くなる）、`size` 0.8〜1.2 倍 |
| 体つき（−1〜1） | `heavy`（骨太）・`fat`（肉付き）・`leggy`（脚の長さ）・`long`（胴の長さ）・`neck`（首の長さ）・`head`（頭の大きさ）・`dish`（横顔。−1 で鼻筋が丸く、1 でくぼむ）・`crest`（首の厚さ）・`croup`（尻の丸さ） |
| 毛色 `coat` | 鹿毛・黒鹿毛・青毛・栗毛・栃栗毛・月毛・河原毛・薄墨毛・芦毛・連銭芦毛・白毛・粕毛・駁毛（ぶち）・豹紋。`tone` で明るさを変える |
| 白い所 | `star`（なし・星・流れる線・太い線・鼻先だけ・顔全体）、`socks` 0〜1（脚の白の高さ） |
| 毛 | `mane`（長い・短い・立つ・編む・なし）、`hair`（たてがみと尾の量）、`feather`（足首の毛の量） |
| 馬具 `tack` | なし・頭絡・手綱付き・腹帯・目隠し付き・鞍。`leather` で革の色を選ぶ |

- 範囲の外、選べない言葉は `RangeError` です。同じ値と番号からは、同じ馬ができます。
- ぶちや斑点の並びは、番号で変わります。体の形は変わりません。

## コードから使う

```ts
import { createHorse, motion } from "../src/algorithms/horse";

const horse = createHorse({ breed: "arab", coat: "grey", tack: "halter" }, 7);
const { strikes, lasts } = motion.tapping(6); // 6回たたく。足が着く秒と、全体の長さ
const pose = motion.horseAt(horse, {
  second: 2,
  seed: 7,
  acts: [{ how: "tap", from: 1, lasts, strikes: strikes.map((it) => it + 1) }],
});
```

`createHorse(値, 番号, { fine })` は、皮膚・耳・目・まぶた・毛・馬具のメッシュ（[形](algorithms.md#形mesh)に、骨の番号 `joints` と重み `weights` を足した物）、骨、寸法を返します。原点は4つの足の真ん中の地面で、`+z` を向きます。左は `+x` です。`fine` を下げると、皮膚の網が粗くなります。

`horseAt(馬, いま)` は、その秒の骨の向きです。前のコマは要りません。three.js で描くのは `src/props/horse/` です（2階調の塗り、輪郭線、毛づや）。

## 動き

| 動き | 中身 |
| --- | --- |
| `walk`・`trot`・`canter` | 常歩・速足・駆け足。着いている足は地面を滑らない。歩き始めと終わりは歩幅が短い。道は、半径の決まった円弧と直線でつなぐ |
| `tap` | 右の前足で、頼まれた回数だけ地面をたたく。多いほど速い。最後の足は少し置いてから、低く戻る（もう1回たたいたように見せない）。`leftLast` を付けると、最後の1回だけ左足 |
| `paw` | 前足で地面をかく |
| `nod`・`shake`・`look`・`strain` | うなずく、首を振る、見る、目隠しの先を首をねじって見ようとする |
| `eat`・`nuzzle`・`graze` | 手から食べる、鼻をすり寄せる、草を食べる |
| `shy`・`nip`・`rear` | 驚いて引く、かみつこうとする、立ち上がる |
| `neigh`・`snort`・`droop` | いななく、鼻を鳴らす、首を垂れて片足を休める |

何もしていない間も、息をし、耳と尾を動かし、まばたきをし、ときどき後ろ足を休めます。いつ動くかは番号と秒だけで決まります。

## 層

| 場所 | 受け持つこと | 読む物 |
| --- | --- | --- |
| `src/algorithms/horse/` | 値から、体・毛・馬具の形、骨、毛色 | `algorithms` だけ |
| `src/algorithms/horse/motion/` | 秒から、骨の向き。歩き方、道、足の着く時刻 | `algorithms` だけ |
| `src/props/horse/` | three.js で描く。小道具としての登録（`plan.ts`） | 上の2つ、`play` の型、three.js |
| `src/play/creatures.ts` | 台本の `act` を、時刻と場所にする | `algorithms` |

- **品種を足す。** `values.ts` の `breeds` に1行足します。
- **毛色を足す。** `values.ts` の `coats` に名前を、`coat.ts` に塗り方を足します。
- **動きを足す。** `motion/acts.ts` の `horseActs` に1行と、姿勢を1つ書きます。台本で使うなら、`src/play/script.ts` の `acts`、`src/play/creatures.ts` の長さ、`scripts/play/japanese.ts` の言葉も足します。

## 確かめ方

`test/horse.test.ts` は、12品種の高さ・接地・骨の重み、毛色と馬具の全部、足の滑り、たたく回数と戻りの高さ、全部の動きの始まりと終わりと跳び、道の曲がり方を確かめます。`test/alive.test.ts` は、台本からの時刻、聞く人の頭の動き、検査の間違いを確かめます。

## 映画で演者を乗せる

映画の [riding](../film/riding.ts) は共通の馬と [cast](../film/cast.ts) の演者を別々に動かす。馬の骨から鞍とはみの位置を求め、演者の骨格から靴底と握りを求める。通常の馬には首に置いた手綱が付く。乗せるときは `tack: "saddle"` と `ridden: true` を指定すると、その手綱を外し、代わりに左右の手へつなげる位置を返す。

~~~ts
import { cast } from "../../film/cast";
import { riding } from "../../film/riding";
import { createHorse, motion } from "../../src/algorithms/horse";

const player = await cast();
const rider = player({ seed: 9, pose: "plain", wear: { bottom: "slim", shoes: "tallBoots" } });
const horse = createHorse({ breed: "arab", tack: "saddle" }, 7, { fine: 1.5, ridden: true });
const pair = riding(horse, rider);
scene.add(pair.object);
// 静止した馬に乗って右手だけ引く。second は芝居の時刻。
pair.pose(motion.still(horse), { phase: 0, pace: 0, right: 1 }, second);
~~~

- `pair.pose(馬の姿勢, 乗り方, 秒, 演技, 目標点)` の後ろ二つは省略可。目標点は人馬の組の中での位置。移動と向きは `pair.object` に付ける。演者は `PersonNow.rides` で鞍の位置と片幅を受け、両足を鐙に置く。目標への視線、表情、発話も使える。
- `phase` は一歩で 0 から 1、`pace` は静止で 0、疾走で 1。左右の手綱を引く量 `left` と `right` は 0〜1。スローでは馬、演者、足音に同じ時計を使う。静止ではまばたきの時刻も止める。
- 終了時は `pair.dispose()` で人を降ろして馬と馬具を解放する。演者は再び使える。最後に `rider.actor.dispose()` も呼ぶ。人物単体の作り手と GLB では、下の四つの動作を定位置の鞍に合わせて再生できる。

### 歩様を選ぶ

| 歩様 | 映画での指定 | 人物単体の動作 | 騎手の動き |
| --- | --- | --- | --- |
| 常歩（なみあし） | `walk` | `rideWalk` | 腰を交互に送り、手は首の上下に沿う |
| 速歩（はやあし） | `trot` | `rideTrot` | 対角の脚が着くたびに腰と膝で揺れを受ける |
| 駈歩（かけあし） | `canter` | `rideCanter` | 一歩ごとに腰を前後に送り、首の伸びに合わせて手を出す |
| 襲歩（しゅうほ） | `gallop` または省略 | `ride` | 上体を倒し、鞍から腰を浮かせる |

常歩・速歩・駈歩は `pair.travel` で道を進める。道のりはメートルで渡す。発進と停止では馬と演者の揺れが一緒に変わる。

~~~ts
// 準備時に距離と歩様を決める。
const gait = "walk";
const total = 18;
const journey = motion.paced(gait, total, horse.measures.high);

// 毎コマ。second は出発からの秒数。
pair.travel({
    going: { gait, total, gone: journey.gone(second) },
    second, seed: 7, acts: [],
});
~~~

曲がるときは `going.way` に進んだ距離から `{x,z,yaw}` を返す関数を渡す。道の位置と向きは人馬の親を基準とし、目線の目標は馬を基準とする。`travel` の第2〜4引数に演技、目標点、手綱の引き（左右）を指定できる。

### 全力疾走の撮影

[共通の馬体](../film/horse/racer.ts)は三面図の[輪郭と関節](../film/horse/trace.ts)に合わせたサラブレッド。四拍の[襲歩](../film/horse/run.ts)は写真の間隔を単位に `pair.pose(run(phase * 11), { gait: "gallop", phase, pace: 1 }, second)` で撮る。移動距離と撮影速度は作品で決める。

- [走る馬](../works/horse-in-motion/main.json)のサリーは一周期0.44秒で7.5438 m進む。写真と足音が同じ一歩を追う。
- [ヴィンランド](../works/vinland/mount.json)は馬だけを0.92倍にし、同じエイリークが乗馬と地上の芝居を続ける。石にかかった蹄を支点にして馬体を前へ傾ける。

## JSON 台本の小道具でできないこと

- 人は乗れません。鞍と手綱は付けられますが、乗る動きと、手で引く綱はありません。
- 襲歩（全力疾走）、座る、寝る、障害を跳ぶ動きはありません。
- 荷車や馬車をつなげません。
