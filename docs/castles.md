# 地形から建てる西洋の城

地形、時代の考え方、種から、縄張り、道、壁と塔、建物までを一つの計算で決めます。城ごとの座標は書いていません。日本の城は[江戸の町並み](edo.md)にあります。

~~~sh
bun scripts/castles.ts --land=crag --age=keep --region=castile --seed=7
~~~

`verification-reports/castles/index.html` をブラウザーで直接開きます。three.js と小物の GLB を含み、通信は不要です。値を渡さなければ、湖の城から始まります。再実行すると上書きします。

- 値を選ぶと、その場で建て替わります。「次の城」は種だけを1つ進めます。
- 「全景」「麓」「門」「中庭」と、「朝」「昼」「夕」「夜」を切り替えます。
- 「歩く」で、町からすべての曲輪を通って主塔まで目の高さで進みます。つまみでも動かせます。ドラッグで見回します。
- ページの番地に値と種が残ります。同じ番地を開くと同じ城に戻ります。

## 選べる値

| 値 | 選択肢 | 効く所 |
| --- | --- | --- |
| `land` 地形 | `flat` 平地、`hill` 丘、`spur` 尾根の舌、`crag` 岩山、`lake` 湖の島、`ridge` 山の背 | 建てる場所、輪郭、道、堀と橋 |
| `age` 時代 | `timber` 木と土（11世紀）、`keep` 主塔（12世紀）、`concentric` 二重の城壁（13世紀）、`palace` 城館（16世紀）、`romantic` 眺める城（19世紀） | 曲輪の組み方、壁と塔、建物の量 |
| `added` 増築 | `none`、`walls` 外の壁、`house` 館、`both` | 後の時代の壁と館。石の色と窓が元の部分と違う |
| `region` 地方 | `wales`、`loire`、`castile`、`bavaria`、`baltic`、`levant` | 石、屋根、狭間、塔の頭、盾の紋と色、木、草の色 |
| `rank` 城主 | `small`、`great`、`royal` | 広さ、曲輪の数、石の仕上げ |
| `state` 今の姿 | `used`、`old`、`ruin` | 苔、雨だれ、崩れ、屋根と小物の有無 |
| `relief` 起伏 | 0.7〜1.3 | 地形の高さ |
| `free` 組み合わせ | `no`、`yes` | `no` では、時代と地方があり得ない組を近い組に直す |

直した値と、場所に合わせて変えたことは `told` に言葉で返ります。

## 計画と形

~~~ts
import { castle } from "../src/algorithms/castle";
import { castleShape } from "../src/algorithms/castle/shape";

const plan = castle({ land: "spur", age: "keep", region: "loire" }, 3);
const { parts, mounts } = castleShape(plan, 2); // 細かさは 0（遠く）〜2（近く）
~~~

`castle(値, 種)` は、数と名前だけの計画を返します。単位は m、上が +y です。

| 返る物 | 中身 |
| --- | --- |
| `wards`・`walls`・`towers`・`gates`・`houses`・`keep` | 曲輪の輪郭と高さ、壁、塔、門、建物、主塔 |
| `road`・`spans`・`route` | 登城路、橋と斜路、町から主塔まで実際に歩ける線 |
| `ground(x, z)`・`floor(x, z)`・`water` | 地面の高さ、橋や床を含む足元の高さ、水面 |
| `town` | 城の外の道とつなぐ点。位置、高さ、向き、幅 |
| `faults` | 検査に通らなかった理由。空なら歩ける |
| `features` | 角、広さ、塔、最も高い所などの特徴。城どうしの隔たりを測る |

決まる順番は、地形、建てる場所と攻め口、曲輪、門と道、堀と整地、壁と塔、建物、検査です。後の段が前の段の結果だけを読みます。道が通らないときは、納屋、外側の曲輪、壁ぎわ以外の建物、主塔の順に減らして組み直します。

歩く線は、橋と斜路では中心を、門では真ん中を通ります。ほかの所では、塔、壁、建物の実際の寸法から45 cm 離します。できた線を50 cm ごとに同じ寸法で確かめ、何かに入る、水に浸かる、80 cm を超える段がある、のどれかなら `faults` に出します。

形の三つの受け持ちは次のとおりです。

- **計算で決める物**　周りとの関係で決まる縄張り、道、塔の間隔、建物の割り付け。
- **寸法を変えて組む物**　塔、壁、門、主塔、館、礼拝堂、木の柵とやぐら、橋。塔、壁、門、主塔の部品は `landmark("castle", …)` と共有する（`src/algorithms/landmark/fort.ts`）。
- **GLB を付ける物**　扉の金具、松明受け、紋の盾5種、雨樋の獣、井戸の巻き上げ機、鐘、風見、投石機。中庭の荷車、薪、干し草、槍立て、弓の的、樽、かご（置き場所は `clutter.ts` が、壁ぎわと建物の前から、道と扉をふさがない所を選ぶ）。`mounts` が名前、位置、向きを持つ。伸び縮みはさせない。

## 描く

`src/parts/castle/three.ts` の `createCastles` が、城、地面、草、木、水、小物を場面に置きます。`src/places/castle/scene.ts` の `castlePlace` は、空、太陽、影、霞、松明の灯りを合わせて1枚を描きます。`src/places/castle/walk.ts` の `wayUp` は、道のりの m から目の位置と見る先を返します。

空、光、水、木などは、ほかの場所と共通の部品で描きます。城が持つのは、大きな切石の壁と、どこに何を置くかだけです。

| 描く物 | 共通の部品 | 城の側で決めること |
| --- | --- | --- |
| 空、雲、霞、仕上げ | `sky`・`climate`・`weather`・`post` | 朝・昼・夕・夜の光（`src/places/castle/hours.ts`）。太陽は、正門の斜め前に来るように回す |
| 影 | `sun-shadows` | 目の周り34 mの細かい影と、城全体の影の2枚 |
| 屋根、木、漆喰 | `grounds/built` | 壁だけは、城の大きな石、足場の穴、雨だれ、苔（`src/parts/castle/stone.ts`） |
| 石畳、土の道、草地、林の床、岩肌 | `paths`・`grass`・`woodland`・`rocks`・`crags` | 地方ごとの石と土の色、敷石の大きさ、荒れ具合 |
| 草、シダ、葦、花、転がる岩 | `grass`・`undergrowth`・`rocks` | 生える所、岩のある所（`src/algorithms/castle/strewn.ts`） |
| 木 | `trees` | 地方と水辺ごとの樹種（`src/algorithms/castle/woods.ts`）。30 m より先は、木を写した板 |
| 水 | `waters` の池と `floor-mirror` | 水のある所と深さ。城と岸が、さざ波で揺れて映る |

GLB は `bun scripts/castles/models.ts` で作り直します。形の検査に通ったときだけ `src/parts/castle/assets/` に書きます。

## 確かめる

~~~sh
bun run test test/castles.test.ts
bun run test:browser browser/western-castles.spec.ts
bun scripts/castles/look.ts trial 2 hill/keep/wales/7@air crag/keep/castile/7/rank=royal@yard@night
bun scripts/castles/list.ts
~~~

`look.ts` は好きな城を並べた絵を、`list.ts` は偶然に選んだ120城のうち互いに最も違う24城の一覧を `verification-reports/castles/` に出します。

## 限り

- 名前のある城に近い値（`known`）は、作り手を試すための見本です。復元ではありません。
- 城内の部屋、戦い、人は作りません。扉の奥には入れません。
- 町は作りません。`town` に、町の側が道をつなぎます。
