# 人の作り手

ゲームのキャラクリエイトのように、数値と型で1人を決めます。顔、体、髪、服、靴、小物、表情、姿勢、10種類の動きまで作り、セル調（2階調の塗りと輪郭線）で描きます。顔の立体感を強めると、顔には中間の色も付きます。絵やスキャンの素材は使わず、全部を計算で作ります。画面もサーバーも要らない関数が本体です。生成コアは `src/people/`、演技は `src/acting/`、群衆は `src/crowd/` にあり、このフォルダ（`scripts/people/`）には CLI・GLB 書き出し・作成画面・確認撮影・似顔絵検索を置きます。設計と採点の経緯は [`spec/.archived/avatar-character-creator-2026-12-24.md`](../../spec/.archived/avatar-character-creator-2026-12-24.md) にあります。

| 命令 | すること | 出す所 |
| --- | --- | --- |
| `bun scripts/people/make.ts --seed 12 --out person.glb` | 1人を GLB にして終わる。`--json person.json` なら、画面の「数値」で出した人。骨70本と、動き `idle`・`walk`・`run`・乗馬の `rideWalk`（常歩）・`rideTrot`（速歩）・`rideCanter`（駈歩）・`ride`（襲歩）・`wave`・`talk`・`nod` が入る。影と輪郭線も絵と形に入れるので、素の `GLTFLoader` でも描いた絵に見える。1人 1.2〜2.3 MB。場面の光で照らしたいときは `--plain`（影も線も入れない。約1.1 MB） | `--out` で指した所 |
| `bun scripts/people/creator.ts` | つまみと絵で人を作る画面を、1つの HTML にする。そのまま開けば動く。通信はしない | `verification-reports/people/creator.html`（git の対象外） |
| `bun scripts/people/look.ts [名前…]` | 確認の一覧の絵を撮る。何も付けなければ全部。`lineup-1`〜`3`（番号だけの24人が3組）、`crowd`（番号だけの100人）、`examples-1`〜`3`（出来合いの36人）、`faces`、`hair`、`hats`、`world-<世界>`、`tops`、`overs`、`bottoms`、`patterns`、`blocks`、`marks`、`shoes`、`shoulders`、`waists`、`slungs`、`ways`、`moods`、`poses`、`walk`、`origins`、`sexes`、`ages`、`brows`、`beards`、`bodies`、`contour`、`eyes`、`nose`、`mouth`、`ears` | `verification-reports/people/<名前>.webp`（git の対象外） |
| `bun scripts/people/reduce.ts <GNM の3つのファイルがあるフォルダー>` | `people.bin` を作り直す。頂点、寸法、表情の選び方を変えたときだけ要る | `src/people/assets/people.bin`（git に残す） |

## 遠くの群衆

映像で使うときは [`crowd`](../../film/crowd.ts) に1人ずつの指定を並べて渡します。[8人を動かす見本](../../examples/film/crowd/main.json) は `bun run film contact examples/film/crowd/main.json --at 0.2,2.4,4.6,7.3,10.8` で見られます。

```ts
const audience = await crowd([
  { seed: 12, age: "elder", sex: -1, hair: "bun" },
  { seed: 13, age: "child", sex: 1, outfit: "tee" },
]);
scene.add(audience.object);
const applaud = audience.cycle(3, 36, t => ({
  at: [0, 0], yaw: 0, gesture: { how: "clap", since: t, long: 3 },
}));
// 各コマで全員の位置、向き、時刻を渡す。2人目は少しずらす。
applaud(0, [-0.4, 0, 0], 0.1, time);
applaud(1, [0.4, 0, 0], -0.1, time + 0.23);
```

- `seed` は必須。省いた値はこの種から決まります。`age` は `child`・`young`・`middle`・`elder`、`sex` は女が −1、男が 1 です。
- `outfit` は `tee`・`shirt`・`jumper`・`suit`・`uniform`・`dress`・`tunic`・`viking`、`hair` は `crop`・`part`・`bob`・`long`・`bun`・`receding`。上着の色 `coat`、下の色 `bottom`、髪色 `hairColour`、肌の濃さ `skin` も指定できます。
- 同じ場所で繰り返せる動きには `cycle(秒数, 標本数, 指示を返す関数, 舞台)` を使います。最初の1回だけ体格ごとに計算します。個別に歩く人や相手を目で追う人には、コマごとに `audience.pose(番号, PersonNow, 秒, 舞台)` を使います。番号は0から。道を作るときは `audience.body(番号)` が使えます。舞台は省略すると平地です。最後に `audience.dispose()` を呼びます。
- 目口と指の描写は省いています。つば付きの帽子は `hat: "brim"`、兵士の兜と盾と槍は `equipment: "bronze"`、帽子と縦長の盾と槍は `equipment: "woven"` です。盾や銃の位置に合わせて [両手を動かします](../../src/crowd/carry.ts)。顔や手元を見せる役には通常の演者を使います。シアターの段席 `tierseats`、広間 `chessrows`、柱廊 `stoa`、隊列 `ranks` は、この群衆を自動で置きます。

### 北欧の船乗り

`outfit: "viking"` で、襟を縁取った腿の半ばまでの毛織の上衣、革帯、脚絆を身に着けます。両手は櫂を握れるように空けています。頭は `headwear` で、角のない鼻当て付きの鉄兜 `iron`、毛糸帽 `wool`、帽子なし `bare` を選べます。ひげは `beard` で `short`・`long`・`moustache`・`none` を選べます。省略した場合は [戦船の26人](../../works/longship/crew.json) のように、各人の `seed` から決めます。

```ts
const sailors = await crowd([
  { seed: 8123, outfit: "viking", headwear: "iron", beard: "short" },
  { seed: 7621, outfit: "viking" },
])
```

### 歩兵の装備

[`crowd`](../../film/crowd.ts) では `equipment` で1人ずつ服と装備を選べます。[歩兵と騎兵の隊列の表](../../docs/play.md#歩兵と騎兵の隊列)の `era` と同じ名前です。古代ギリシャの `greek` は兜と丸盾です。服を自分で選ぶ場合は、丸盾の `bronze` と縦長の盾の `woven` も使えます。

バイキングは `equipment: "viking"` で斧と丸盾を持つ戦士になります。櫂を握る船員には `outfit: "viking"` だけを指定して両手を空けます。

```ts
const infantry = await crowd([
  { seed: 24, equipment: "ancient-china" },
  { seed: 25, equipment: "mongol" },
  { seed: 26, equipment: "qing" },
  { seed: 27, equipment: "ashigaru" },
])
```

[歩兵の見本](../../examples/film/crowd/army.json) は、正面、斜め、背面、行進の順に映します。`--takes` で見たい組を選びます。

```sh
bun run film contact examples/film/crowd/army.json --takes east,west,default --at 0.6,2,3.5,6.4
bun run film contact examples/film/crowd/army.json --takes shields,armies --at 0.6,2,3.5,6.4
```

| 組 | 左から順に |
| --- | --- |
| `east` | 古代中国（秦風）、モンゴル、清、足軽 |
| `west` | イスラム兵（オスマン風）、スキタイ、ヨーロッパ戦列歩兵、ロシア兵（冬装備） |
| `shields` | 古代ギリシャ、古代ローマ、バイキングの戦士、中世 |
| `armies` | 大陸軍、ヨーロッパ戦列歩兵、第一次世界大戦のドイツ兵、つばの広い鉄帽の歩兵 |
| `default` | 古代ローマ、中世、ナポレオン時代、第一次世界大戦、現代戦 |

装備を含めて一群につき1つのメッシュです。手の位置は装備に合わせるため、拍手など手を使う動きには装備を外します。`cycle` は体格と持ち方が同じ人どうしで動きを共用します。

### 騎乗

どの装備でも `mount: "horse"` を足すと、馬と鞍が付きます。省略時と `"foot"` は徒歩です。同じ群衆で1人ずつ選べます。馬の毛色は `seed` で変わります。兵は武器を持ち、手綱は馬の首に掛けています。

```ts
import { crowd, horsePace } from "../../../film/crowd";

const troop = await crowd([
  { seed: 24, equipment: "mongol", mount: "horse" },
  { seed: 25, equipment: "mongol" },
]);
scene.add(troop.object);
const run = horsePace("canter", 17);

// 各コマで、駆けた距離を馬の位置と歩幅の両方に使う。
const gone = run.gone(time);
troop.pose(0, { at: [0, gone], yaw: 0, going: { gait: "canter", gone, total: 17 } }, time);
troop.pose(1, { at: [2, 0], yaw: 0 }, time);
```

`horsePace` の `seconds` が所要秒数です。`gait` は常歩 `walk`・速歩 `trot`・駈歩 `canter`。位置だけを渡すとその場に立ちます。歩兵と同じ `walk` 経路を渡すと経路の速さから歩様を選びます。鞍の上下と足の接地には[共通の馬](../../docs/horses.md)の計算を使います。最後に `troop.dispose()` で馬も解放します。

全17種類を馬上で見比べるには次の命令を使います。`saddle` はモンゴル弓兵とローマ兵を大きく映します。

```sh
bun run film contact examples/film/crowd/army.json --takes saddle,ride-east,ride-west,ride-shields,ride-armies --at 0.6,2,3.5,6.4
```

## 外見の特徴で設定を探す

顔、髪、体形の観察を1人1枚の JSON にまとめる。画像を読むことと、どの特徴が大切かを判断するのは作り手の役割。数値のつまみと型の選択は [検索処理](portrait-search.ts) が行う。名前、人物番号、既存の人物の設定は入力に含めない。

```json
{
  "age": 48,
  "sex": "woman",
  "traits": {
    "tilt": { "level": "low", "importance": "main" },
    "opening": "normal",
    "jaw": "high",
    "mouthWidth": "high",
    "shoulders": "low",
    "waist": "low"
  },
  "hair": { "length": "jaw", "texture": "straight", "flow": "side", "colour": "black" },
  "finish": { "expression": "smile" }
}
```

上の例を `card.json` に保存した場合は `bun scripts/people/find-portrait.ts card.json`。4枚までファイル名を並べられる。出力は `verification-reports/people-feature-search-2026-12-26/custom/`。正面と斜めを上下に並べた `faces.webp`、全身の `bodies.webp`、入力・人物設定・測定結果の `results.json` が入る。同じ場所に再度出すと上書きする。

- [入力項目の一覧](portrait-card.ts)にある `age`（18〜85歳）、`sex`（`woman`、`man`、`neutral`）、`traits` を書く。分からない項目は省く。強さは `veryLow`、`low`、`normal`、`high`、`veryHigh` の5段階。例えば `tilt` は下がり目からつり目、`opening` は細い目から大きく開いた目、`jaw` はあごの幅、`shoulders` は肩幅。目印には `main`、判断しにくい所には `uncertain` を付けられる。
- `traits.waist` の `high`（恰幅がよい）と `veryHigh`（太っている）は、腰の幅だけでなく、体重・腹・頬・あごの肉をまとめて付ける。ほかの体の寸法は、その体格を基準に強弱を付ける。太りは `waist`、筋肉は `arms` に `high` 以上と書いたときだけ付く。首や肩が太いだけの人は筋肉質にしない。
- 髪の `texture` は巻き具合、`flow` は流れ、`volume` は頭頂の高さ、`sides` は横への広がり、`forehead` は額の露出。顔の `traits.forehead` は骨格上の額の高さ。眼鏡、ひげ、目元の影や表情は `finish` に書く。
- 短い直毛の横分けは `"hair": {"parting":"9:1","frontLift":"high","sweep":"veryHigh"}` のように指定する。`parting` は正面から見た左と右の分量の目安。七三、八二、九一とその逆を選べる。`frontLift` で分け目の上の立ち上がり、`sweep` で反対のこめかみまで流す強さを変える。作成画面では「髪」で「七三」を選び、「分け目」で左右を、「七三・分け目の深さ」で端への寄せ方を調整する。
- `traits.noseToMouth` は鼻の下から口の中央までの距離。`finish.browGrey` は眉の白髪、`finish.lowerLid` は下まぶたのふくらみの陰影。`finish.squint` と `finish.pout` は目を細める強さと口をすぼめる強さで、指定した表情に重ねて使える。
- 丸みのある唇は `kinds.mouth` に `soft` を指定する。旧設定の `bow` も読み込み時にこの型になる。`face.lipBow` で上唇の山を調整しても中央のくぼみは浅く保つ。
- 発話では[上下の唇](../../src/people/lips.ts)が口角を残して開き、角度に応じて[歯と舌](../../src/people/mouth.ts)が奥に見える。「う」「お」は唇の内側を少し狭め、下あごの開きに差を付ける。意図して口を突き出す表情には `mood.pout` を使える。
- `traits.noseBridge` は左右の目頭から鼻筋までの奥行き。`projection` は鼻先の出。`arch` で眉山の高さを眉全体の傾きと別に探す。ひげの `circle` は口とあご、`trimmed` はあごの両側まで短く整えたひげ。
- `finish.relief` は顔の立体感。新しく検索するときは `veryHigh` が既定で、`veryLow` で従来の塗りと加齢の強さに戻る。年齢による頬とまぶたの動き、笑うときの下まぶたや口の開きにも効く。作成画面の「全体」の「肌」に「顔の立体感」、眉の調整に「眉山の高さ」がある。従来の人物設定を開くと、どちらも0から始まる。
- 新しく検索した人は `portrait: true` を保存する。目頭の間には鼻の付け根を収め、笑顔の口幅は頬の余白に合わせて広げる。以前の設定は従来の寸法で開く。`finish.expression` が `smile` か `grin` のとき、`traits.mouthWidth` は笑った顔の口幅。広がる量は自動で探し、`finish.smileWidth` で指定もできる。
- `balance` に `widerEye`（開いている目）、`higherBrow`（高い眉）、`higherCorner`（高い口角）を指定する。画面に向かって `left`、`slightLeft`、`even`、`slightRight`、`right` の5段階。新しい人は未指定なら左右同じ。作成画面では「目」「眉とひげ」「鼻と口」に左右差のつまみがあり、正の値で画面右が開くか高くなる。
- `bun scripts/people/portrait-balance.ts 正面写真.webp 観察カード.json` で、写真から左右差だけを自動で付けた観察カードを標準出力に書く。入力写真には正面を向いた1人を使う。Mac の Swift と Vision を使い、外部に送信しない。観察カードを省くと左右差だけを返す。写真の代わりに[特徴点の JSON](portrait-balance.ts) も読める。目と眉は左右2組の輪郭、唇は外周の点列。右が x の正、上が y の正で、単位は画素。
- `report.errors` の `steps` は指定から何段階ずれたか。負なら小さすぎる。原則は無表情で測る。笑顔の口幅は `basis: "smile"` が付き、`measured` に笑顔での値、`neutral` に無表情の値が入る。体の寸法は自然対数で記録し、`Math.exp(measured - initial)` で元の体形との比が分かる。髪の外形は `report.hair` に分けた。色と表情は指定から直接決める。これらの数に人物の識別率という意味はない。
- コードで使うときは `const find = portraitSearch(model)` とし、`find(card)` で1人を作る。`find(changes, previous.person)` は直前の人を基準に、指定した部位を再検索する。年代だけ変えるなら同じ性別と希望の年齢を指定し、`traits: {}` とする。髪形を指定し直すときはその髪全体の希望を書く。すでに「七三」で前髪がある場合は、分け目、立ち上がり、横に流す量の一つだけでも差し替えられる。

再現試験は `bun test/people-feature.fixture.ts` で4人、`bun test/people-holdout.fixture.ts` で答え合わせの3人を作る。出力は上記の `custom/` と並ぶ `four/`、`holdout/`。下記の数値を指定した試験とは別に走る。[検証記録](../../spec/.archived/people-feature-search-2026-12-26.md)に各列の順と目視した結果がある。

`bun test/people-revised.fixture.ts` で答え合わせ後に2人を見直した結果を `review/` に出す。正面の `changes.webp` と斜めの `angle.webp` は左から初回、髪とひげだけ変更、顔の特徴も修正。`parting.webp` は顔を固定して七三、八二、九一、一九とした比較。

`bun test/people-actors.fixture.ts` で、トム・クルーズとシルベスター・スタローンの[観察カード](../../test/people-actors.fixture.ts)から各1案を検索し、同じ順で `actors/` に出す。過去の検索結果は読み込まない。

同じ2人の2026年の写真を基にした[観察カード](../../test/people-recent.fixture.ts)は `bun test/people-recent.fixture.ts` で再検索する。出力は `verification-reports/people-face-depth-2026-12-26/recent/`。[顔の立体感と加齢の検証記録](../../spec/.archived/people-face-depth-2026-12-26.md)に従来の結果との違いを記した。

`bun test/people-balance.fixture.ts 写真1.webp 写真2.webp` は同じ2枚の観察カードで各1回検索し、同じ人に写真から左右差を加えた結果も比べる。写真を両方省くとカードだけで検索する。出力は `verification-reports/people-face-balance-2026-12-26/`。[笑顔と左右差の検証記録](../../spec/.archived/people-face-balance-2026-12-26.md)に測り方と限界を記した。

## 顔と体形を比べる試験

`bun test/people-portrait.fixture.ts` で、アルトマン、アモデイ、ピチャイ、ベゾスの順に静止画を撮ります。`verification-reports/people-portrait-test/all/` に正面と斜めの顔、全身、体形の前後比較、各人の設定を出します。`bun test/people-portrait.fixture.ts altman pichai` のように名前を絞ると、指定順で別のフォルダーに出します。指定できる名前は `altman`、`amodei`、`pichai`、`bezos` です。

[試験用の入力](../../test/people-portrait.fixture.ts)には、写真を見て見積もった顔の特徴、髪形、眼鏡、表情と体形を記しています。`fitFace` で骨格を求め、同じ特徴から眉の高さや口幅などの線画用の値も決めます。4人とも同じ番号、服、立ち方です。

`comparison.webp` と `side.webp` は上段が体形の指定を空にした人、下段が指定を加えた人です。`ratios.json` は着衣前のモデルで下段の寸法を上段の寸法で割った値です。1より小さければその部分が細く、身長なら低くなっています。体形の指定と比率は描き分けを確かめるためのもので、本人の実測値ではありません。

## 人の決め方

```ts
import { dresser, settled } from "../../src/people";
const { dress } = dresser(model);
dress(settled({ seed: 12 })); // 番号だけ。同じ番号はいつも同じ人
dress(settled({ seed: 12, sex: -1, age: 34, origin: { asian: 0.7, white: 0.3 },
	kinds: { eyes: "long" }, face: { noseSize: 0.6 }, body: { height: 1, muscle: 1.2 },
	hair: { kind: "bob" }, wear: { top: "turtleneck", bottom: "wide" }, pose: "pockets", mood: { smile: 0.8 } }));
dress(settled({ seed: 12, costume: "gaslight.inventor" })); // 19世紀末の発明家。服、靴、髪、帽子、色がそろう
dress(settled({ seed: 13, costume: "medieval", wear: { topColour: "#4c658c" } })); // 中世の誰か。上の色だけ書いた物
```

指定しない所は番号で決まります。人から受け取った JSON は、先に `understood` に通します（知らない名前を落とし、数を範囲の中に収める）。似た人が並ばない大勢は `crowd.ts` で作ります。

| 項目 | 中身 |
| --- | --- |
| `seed`、`bodySeed` | 人の番号。体だけ別の番号にできる |
| `sex`、`age`、`variety` | 女 -1 から男 1、5歳から85歳、平均からの離れ方。18歳になるまでは、体の比率、顔、背の高さが[年齢で決まる](#子ども) |
| `looks`、`drawn` | 顔の整い方と、絵らしさ（大きい目、小さい鼻）。どちらも 0 から 1 |
| `origin` | 中東系・アジア系・白人系・黒人系。割合で混ぜられる。分け方は GNM の頭の生成器のまま。効くのは顔立ちと、番号で決まる肌・髪・目の色の出やすさ。体型には効かない |
| `kinds` | 固定の型。輪郭12、目14、鼻12、口10、耳6 |
| `face`、`body` | つまみ81本と39本 |
| `costume` | 衣装。世界と役（`ancient.teacher`）か、世界だけ（`ancient`） |
| `kit`、`strong` | [チームの服](../../docs/players.md)と、左利き（`left`）。`wear` と `hair` に書いた値が `kit` より先に立つ |
| `hair` | 髪44型、かぶり物54種、薄くなり方3通りと、長さ・量・分け目 |
| `wear` | 上101種、上着55種、下41種、履物17種、柄24種とその大きさ・太さ・色、切り替え17種、胸の印8種、肩に掛ける布、腰に巻く物、かばん、手袋、靴下、眼鏡、耳飾り、首飾り、時計、帯、色、開けたボタン、まくった袖と裾、[仕立ての寸法](#北欧の服と靴)、脚絆 |
| `look` | 眉15種、ひげ16種（なしを含む）、髪19色、目6色、入れ墨、肌・眉・化粧などの数値。`tint`（0〜1）と `hue`（色相の角度。0 赤・120 緑・210 青）を書くと、現実には無い肌の色を重ねる。明るさは元の肌のまま。書かなければ付かない |
| `times` | 体を何倍の大きさにするか（1〜4）。巨人用。シアターで演じる人だけに効き、作る画面と書き出す GLB は元の大きさのまま |
| `mood`、`pose` | 表情8つの強さと、立ち姿10種 |

### 子ども

`age` が18より小さい人は、`growth.ts` の表から、その年の体になります。書くのは年齢だけです。

- **体の比率**：頭、脚、肩幅は、1977年に米国の4,127人を測った表（Snyder ほか、UM-HSRI-77-17）の平均を、18歳の値で割った倍率です。首、腕、手、胴の厚みは、絵を見て決めました。
- **背の高さ**：愛知県の令和元年度学校保健統計の平均を、17歳の値で割った倍率です。同じ番号の人が大人になったときの背に掛けます。画面、GLB、シアターのどれにも、この大きさで出ます。
- **顔**：丸い額、低く短い鼻、ふくらんだ頬、小さいあご、大きい目を、年齢に応じて足します。測った値ではなく、絵を見て決めた形です（`sculpt.ts` の `childlike` と `numbers.ts` の `childs`）。
- **男女の差**：体つきの差は、10歳まで無く、17歳までに出ます。
- **付かない物**：ひげ、入れ墨、しわ、化粧、白髪まじりの髪、薄毛は、指定しても付きません。上と下の服はいつも着ています（`childhood.ts`）。

`Made` の `height` と頂点は大人の大きさのままです。実際の大きさは、`growth.ts` の `sizeOf` を掛けて出します。

### 衣装

`costume` の1語で、時代と役に合う服、靴、髪、かぶり物、持ち物、色がそろいます。名前の正本は `costumes.ts` が読む `worlds/` の表です。

| 世界 | 中身 | 役の数 |
| --- | --- | --- |
| `today` | 今のふだん着。番号だけで決まる人は、ここから出る。子どもは `child`（5〜12歳）と `teen`（13〜17歳） | 21 |
| `work` | 料理人、医師、駅員、工事の人、神父、教皇など、今の仕事 | 19 |
| `occasion` | 結婚、喪服、卒業式、寝間着、雨の日、球技など | 12 |
| `oldJapan` | 昔話の日本 | 9 |
| `jidaigeki` | [戦国と江戸の時代劇](#戦国と江戸の時代劇)。剣客、旅人、町方、足軽、大将など | 14 |
| `japanPeriods` | [日本の歴史衣装](#日本の歴史衣装)。弥生・飛鳥・平安・鎌倉・室町の13役と、人物12人の衣装24通り | 37 |
| `taisho` | 明治・大正の日本 | 5 |
| `ancient` | 古代の地中海と中東 | 8 |
| `greekMyth` | [ギリシャ神話の神々](#ギリシャ神話の神々)16柱。アポロンとペルセポネは2着ずつ | 18 |
| `threeKingdoms` | [後漢末・三国志](#三国志の衣装)の13人の衣装32通りと、文官、将軍、兵士、貴婦人、村人 | 37 |
| `medieval` | 中世のヨーロッパとおとぎ話 | 13 |
| `renaissance` | [イタリア・ルネサンス](#ルネサンスの衣装)の芸術家4人と、町の人、職人、徒弟、注文主 | 8 |
| `baroque` | [バロックから帝政期](#バロックから帝政期の衣装)の6人の衣装10通りと、貴婦人、宮廷人、紳士、士官 | 14 |
| `norse` | 千年ごろの北欧。アイスランド、グリーンランド、バイキングの船 | 3 |
| `asgard` | [北欧神話](#北欧神話)。神々の礼装、旅装、戦乙女、巨人、鍛冶師、使者など | 13 |
| `impressionism` | [印象派とその周辺の画家](#印象派の衣装)9人と、戸外制作、アトリエ、外出の服 | 12 |
| `gaslight` | 19世紀末から1920年代 | 8 |
| `western` | 西部劇の牧場の乗り手、保安官、町の住人 | 3 |
| `midcentury` | 1930〜1970年代 | 5 |
| `lands` | 各地で今も着る服。服の名前で呼ぶ | 9 |
| `sport` | 1920年ごろから今までの[野球とサッカー](../../docs/players.md)の選手。チームは `kit` で着せる | 10 |
| `future` | 近い未来 | 3 |
| `stage` | 影の人と語り手 | 2 |

- **書いた物 → 衣装 → 番号** の順に強い。衣装と一緒に書いた欄だけが替わる。ワンピースの役に、丈の短い上だけを書いたときなど、下に何も残らないときは、合う下を補う。
- chat で「教皇」と頼むと、白い長衣と短いケープ、小帽の `work.pope` が候補に出る。「神父」は黒系の長衣の `work.priest`。個人名を指定したときは人物台帳を優先する。
- その世界にしか無い服を1つ頼むと、`costume` を書かなくても、ほかの所がその世界の物で決まる。
- その時代に無い物（眼鏡、腕時計、染めた髪など）は付かない。書けば付く。
- 昔の日本、明治・大正、後漢末・三国志の衣装では、出自を省くと東アジア系の顔立ちになる。
- 役は、服を決め打ちせず2〜4通りから番号で選ぶ。同じ役の人を並べても、写しにならない。
- 日本の武者には大鎧と胴丸、三国志の演者には胴甲がある。群衆用の鎧とかぶとは[歩兵の装備](#歩兵の装備)にある。

### 戦国と江戸の時代劇

[衣装一覧と台本例](../../catalog/people/worlds/jidaigeki.md)から役を選んで `costume` に指定します。剣客は `jidaigeki.swordsman`、旅人と道連れは `jidaigeki.traveller` と `jidaigeki.companion`。戦記物で一人ずつ配役するときは `jidaigeki.ashigaru`、`jidaigeki.warrior`、`jidaigeki.commander` で陣笠、赤備え、陣羽織を選べます。武器は別に持たせます。

「弥次さん」で[弥次郎兵衛](../../catalog/people/tochimenya-yajirobei.json)を引けます。顔と38歳という設定は創作です。台帳から引いた人を `yaji` とすると、`askFor(yaji)` で三度笠と道中着、`askFor(yaji, 38, "jidaigeki.innGuest")` で同じ顔と体格のまま浴衣に着替えます。

笠だけを選ぶときは `hair.hat` に、縁が丸く下がる旅の三度笠なら `sandogasa`、足軽の陣笠なら `jingasa`、円錐形の菅笠なら `kasa` を指定します。

足軽には江戸時代の[御貸具足](https://www.chiba-muse.or.jp/SONAN/kikaku/yoroi/okasip.htm)を参考にした衣装を使います。藍の小袖と籠手が `koteKosode`、袖なしの胴と草摺が `okashiDo`、臑当が `suneate` です。特定の合戦や軍勢の復元には、その時期の装備や合印を別途確かめてください。

「木下藤吉郎」で[豊臣秀吉](../../catalog/people/toyotomi-hideyoshi.json)を引き、「衣装」で「木下藤吉郎・陣笠の足軽（23歳）」を選べます。`askFor(hideyoshi, 23)` が足軽姿、`askFor(hideyoshi)` が58歳の姿です。[木下藤吉郎という名乗り](https://www.museum.city.nagoya.jp/exhibition/owari_joyubi_news/hideyoshi_monjo/)は文書に残ります。若い顔と23歳という設定は創作です。若い姿だけひげやしわを変えるには、カードの `outfits` の該当する衣装に `"look": { "beard": "none", "foreheadLines": 0, "nasolabial": 0 }` を加えます。

元の衣装を台帳に残したまま、[宮本武蔵](../../catalog/people/miyamoto-musashi.json)に襷掛けの稽古着を着せるなら、`settled({ ...askFor(musashi), costume: "jidaigeki.swordsman", wear: {} })` と書きます。`wear` に元の指定が残ると、衣装よりそちらが優先されます。

### 日本の歴史衣装

「著名人プロフィール」で名前を検索し、人物の「衣装」で着替えます。「北條政子」でも「北条政子」でも同じ人物です。諏訪頼重は[北条時行を支えた諏訪頼重](https://www.city.suwa.lg.jp/uploaded/attachment/44902.pdf#page=8)です。12人の顔は想像で作り、衣装を替えても顔と体格を引き継ぎます。

| 人物 | 標準の衣装 | 着替え |
| --- | --- | --- |
| 聖徳太子 | 飛鳥の袍と冠 `shotoku` | — |
| 紫式部 | 十二単 `murasaki` | 袿 `murasakiUchiki` |
| 清少納言 | 深緑の唐衣と朱の袿の十二単 `shonagon` | 山吹色の袿 `shonagonUchiki` |
| 光源氏 | 白い直衣 `genji` | 束帯 `genjiSokutai`、狩衣 `genjiKariginu` |
| 安倍晴明 | 白い狩衣 `seimei` | 観星用の紺の狩衣 `seimeiNight` |
| 源頼朝 | 束帯と冠 `yoritomo` | 大鎧 `yoritomoBattle` |
| 源義経 | 大鎧 `yoshitsuneBattle` | 直垂 `yoshitsune` |
| 北条政子 | 尼頭巾と袿 `masako` | 頭巾を外した袿姿 `masakoUchiki` |
| 足利尊氏 | 直垂 `takauji` | 大鎧 `takaujiBattle` |
| 諏訪頼重 | 浄衣 `yorishige` | 胴丸 `yorishigeBattle` |
| 足利直義 | 直垂 `tadayoshi` | 胴丸 `tadayoshiBattle` |
| 高師直 | 胴丸 `moronaoBattle` | 直垂 `moronao` |

表の名前に `japanPeriods.` を付けます。台帳の安倍晴明を `seimei` とすると、`askFor(seimei)` が白、`askFor(seimei, 65, "japanPeriods.seimeiNight")` が紺です。ほかの演者にも `settled({ seed: 11, costume: "japanPeriods.seimei" })` で着せられます。`japanPeriods` だけなら、弥生の村人や鎌倉武士など13役から選びます。時代をそろえるには[衣装一覧と台本例](../../catalog/people/worlds/japan-periods.md)の役名まで指定します。

光源氏は紫式部『源氏物語』の登場人物として登録しています。台帳では「光る君」でも検索できます。24歳の同じ顔で、`askFor(genji)` なら直衣、`askFor(genji, 24, "japanPeriods.genjiSokutai")` なら束帯です。

平安貴族の男性装束には、[直衣](https://www.iz2.or.jp/fukushoku/f_disp.php?page_no=0000034) `heianNoshi`、[束帯](https://www.iz2.or.jp/fukushoku/f_disp.php?page_no=0000026) `heianNoble`、[狩衣](https://www.iz2.or.jp/fukushoku/f_disp.php?page_no=0000043) `heianKariginu` があります。直衣は立烏帽子と指貫に合わせ、袖と裾に下の衣の色を出しました。束帯は冠と石帯に裾の広い表袴を合わせます。女性の演者に男装させる場合は `settled({ seed: 58, sex: -1, age: 24, costume: "japanPeriods.heianNoshi" })` のように指定します。

[吉野ヶ里の弥生の衣服](https://www.yoshinogari.jp/introduction/qa/)や風俗博物館の[女房装束](https://www.iz2.or.jp/fukushoku/f_disp.php?page_no=30)、[直垂](https://www.iz2.or.jp/fukushoku/f_disp.php?page_no=0000078)、[素襖](https://www.iz2.or.jp/fukushoku/f_disp.php?page_no=0000090)、[大鎧](https://costume.iz2.or.jp/costume/528.html)、[胴丸](https://costume.iz2.or.jp/costume/534.html)を参考にした舞台衣装です。冠や烏帽子、兜は立体で、勾玉と管玉、重ねの色、威の紐は布や鎧の表面に描いています。晴明の五芒星と北斗七星は演出用の模様です。

### ギリシャ神話の神々

「著名人プロフィール」または `bun scripts/cast.ts text "ギリシャ神話"` で16柱を探せます。人物の名前や別名で引くときは `bun scripts/cast.ts find "アテーナー" "アスクレピオス"` を使います。紹介と出典は人物ごとの登録にあります。姿は舞台用の創作で、年齢は見た目の目安です。

[アポロン](../../catalog/people/apollo.json)は `askFor(apollo)` で金の鎧、`askFor(apollo, 24, "greekMyth.apolloLyrist")` で竪琴の奏者の長衣です。顔と月桂冠は共通です。胸の竪琴は飾りです。両手で支える[竪琴](../../catalog/props/lyre.md)は `lyre` で指定します。

[ペルセポネ](../../catalog/people/persephone.json)の登録を `persephone` とすると、`askFor(persephone)` で地上の花衣、`askFor(persephone, undefined, "greekMyth.persephoneQueen")` で冥界の王衣です。顔、体形、巻き毛は同じまま、花冠が柘榴石の冠に、若草色の花衣が紫の外套とザクロの模様の長衣に替わります。

[ポセイドン](../../catalog/people/poseidon.json)を「三叉の冠」、アテナを「フクロウの胸飾り」、アレスを「青銅胸甲」、ヘルメスを「翼のサンダル」で引けます。[衣装18通りの一覧](../../catalog/people/worlds/greek-myth.md)に髪型と装飾をまとめました。金の葉、真珠、色石の組み合わせは[メトロポリタン美術館のヘレニズム期の装身具](https://www.metmuseum.org/essays/hellenistic-jewelry)を参考にしています。

| 配役 | 冠・兜と胸甲 | 肩と腰の作り |
| --- | --- | --- |
| ポセイドン | `tridentCrown` と `tideCuirass`。三叉の飾りと金の鱗 | `cloak` に波頭の肩当て。腰に18枚の垂れ |
| アテナ | `atticHelmet` と `aegis`。フクロウの周りに青緑の鱗 | `cape` に青と金の肩当て。腰に22枚の垂れ |
| アレス | `chalcidianHelmet` と `warCuirass`。胸と腹を打ち出し、二本の槍を交差させた胸飾り | `cloak` に赤銅色の肩当て。腰に16枚の垂れ |

別の演者に着せるときは `hair.hat`、`wear.over`、`wear.shoulders` に上表の値を指定します。この3着の胸甲に `cloak` か `cape` を合わせると三段の肩当ても付きます。三叉の矛や蛇杖などを手に持つ場合は小道具を別に用意します。

| 配役 | 別の演者にも使える装備 | 形を決めた資料 |
| --- | --- | --- |
| アテナ | `hair.hat: "atticHelmet"` | [アテナ・ニケ神殿の頭部像](https://www.theacropolismuseum.gr/en/athena-nike-temple-east-pediment-head-athena)に見られる跳ね上げた頬当てと、[アテネの銀貨](https://www.getty.edu/art/collection/object/109KKJ)のオリーブの葉と扇形の文様を組み合わせたアッティカ式 |
| アレス | `hair.hat: "chalcidianHelmet"` | [クリーブランド美術館のカルキス式兜](https://www.clevelandart.org/art/2023.106)に沿った弓形の目の開口、鼻当て、顎に沿う頬当て。耳と口元が見える |
| アポロン | `wear.over: "lyreCuirass"` | [紀元前4世紀の南イタリアの青銅胸甲](https://www.metmuseum.org/art/collection/search/256134)の胸と背の起伏を参考にし、[デルポイの白地杯](https://delphi.culture.gr/the-hymns-to-apollo-and-the-white-kylix/)の七弦の竪琴を胸飾りにした |

神ごとの兜の選択、赤い馬毛の形と色、アポロンの金仕上げと腰の革の垂れは舞台用に決めました。顔の大半を覆う[コリント式兜](https://www.metmuseum.org/art/collection/search/256133)は、二人の目や口の動きを見せたい今回の配役から外しています。

別の演者に着せる場合は[衣装の一覧と台本例](../../catalog/people/worlds/greek-myth.md)から選びます。例えば `settled({ seed: 8, costume: "greekMyth.athena" })` で兜とアイギスを着けます。ヘルメスの翼の旅帽は `hair.hat` の `wingedPetasos`、翼のサンダルは `wear.shoes` の `wingedSandals` で別々にも選べます。手に持つ杖や武器は[16柱の持ち物と指定値](../../spec/.todo/greek-myth-assets-2027-01-02.md#実装済みの手持ち小道具)から選び、台本の `props` に指定します。

### 三国志の衣装

演者の `costume` で選びます。[全37通りの衣装と台本例](../../catalog/people/worlds/three-kingdoms.md)を一覧で見られます。顔もそろえたいときは人物台帳から配役できます。13人の顔はいずれも想像で作ったものです。

| 衣装 | 人物台帳の ID | 特徴 |
| --- | --- | --- |
| `threeKingdoms.kongming` | [zhuge-liang](../../catalog/people/zhuge-liang.json) | 孔明の綸巾、交領の白い袍、八卦を縁に入れた広袖の鶴氅 |
| `threeKingdoms.liuBeiVisit` | [liu-bei](../../catalog/people/liu-bei.json) | 三顧の礼の劉備。小さな冠、歩きやすい丈の白い袍、藍の外套、長靴 |
| `threeKingdoms.liuBei` | [liu-bei](../../catalog/people/liu-bei.json) | 即位後の劉備。前後に玉を垂らした冕冠、黒の礼服、雲文を入れた朱の前垂れ |
| `threeKingdoms.guanYu` | [guan-yu](../../catalog/people/guan-yu.json) | 関羽の頭巾と緑の袍、小札の胴甲、胸を覆う長いひげ |
| `threeKingdoms.zhangFei` | [zhang-fei](../../catalog/people/zhang-fei.json) | 張飛の黒頭巾、虎ひげ、胸に円い護心鏡のある鎧 |
| `threeKingdoms.zhaoYun` | [zhao-yun](../../catalog/people/zhao-yun.json) | 趙雲の白い袍、銀の鱗甲、羽根飾りの兜 |
| `threeKingdoms.caoCao` | [cao-cao](../../catalog/people/cao-cao.json) | 曹操の梁冠、黒い錦の袍、紅の外套 |
| `threeKingdoms.zhouYu` | [zhou-yu](../../catalog/people/zhou-yu.json) | 周瑜の絹の頭巾、紺の袍、白い陣羽織風の上着 |
| `threeKingdoms.sunQuan` | [sun-quan](../../catalog/people/sun-quan.json) | 孫権の金飾りの冠、深紅の錦の袍、赤茶のひげ |
| `threeKingdoms.zhugeJin` | [zhuge-jin](../../catalog/people/zhuge-jin.json) | 諸葛瑾の文官の冠、青緑の使者の上着 |
| `threeKingdoms.huangZhong` | [huang-zhong](../../catalog/people/huang-zhong.json) | 黄忠の白ひげ、銅色の兜、黄土色の袍と胴甲 |
| `threeKingdoms.caoRen` | [cao-ren](../../catalog/people/cao-ren.json) | 曹仁の重い兜、鉄色の鱗甲、茶の肩掛け |
| `threeKingdoms.xiahouDun` | [xiahou-dun](../../catalog/people/xiahou-dun.json) | 夏侯惇の左眼帯、紫の袍と胴甲 |
| `threeKingdoms.luBu` | [lu-bu](../../catalog/people/lu-bu.json) | 呂布の二本の雉尾、緋の袍、護心鏡のある鎧 |

「著名人プロフィール」では「平服」「合戦の鎧」で検索し、人物を開いて「衣装」で着替えられます。劉備は三顧の礼、即位後の礼服、合戦の鎧を選べます。人物台帳では `askFor(liuBei, 46)` が訪問時、`askFor(liuBei)` が即位後です。年齢は配役の目安です。

| 場面 | 衣装名の末尾 | 着られる人 |
| --- | --- | --- |
| 日常や訪問 | `Robe` で鎧と兜を外し、袍に頭巾や小冠を合わせる | 張飛、関羽、趙雲、黄忠、曹仁、夏侯惇、呂布 |
| 合戦 | `Battle` で肩当て、籠手、腿を覆う腰甲を備えた鎧を着る | 上の7人と、劉備、曹操、周瑜、孫権 |

同じ年齢に複数の衣装があるときは `askFor(guanYu, 46, "threeKingdoms.guanYuRobe")` のように衣装名まで指定します。衣装名を省くと従来の姿です。

`threeKingdoms` だけなら、文官 `official`、将軍 `general`、兵士 `soldier`、貴婦人 `lady`、村人 `villager` の中から選びます。

```ts
settled({ seed: 17, costume: "threeKingdoms.kongming" });
settled({ seed: 18, costume: "threeKingdoms.official", look: { beard: "flowingBeard" } });
settled({ seed: 19, costume: "threeKingdoms.general", hair: { hat: "warScarf" } });
settled({ seed: 20, costume: "threeKingdoms.xiahouDun", wear: { glasses: "none" } }); // 負傷前
settled({ seed: 21, costume: "threeKingdoms.guanYuRobe" }); // 緑の長袍
settled({ seed: 22, costume: "threeKingdoms.zhangFeiBattle" }); // 黒い鎧と護心鏡
settled({ seed: 23, costume: "threeKingdoms.zhaoYunBattle" }); // 銀の魚鱗甲と翼飾りの兜
```

単品でも組み合わせられます。長いひげの根元は頭に、毛先は胸の動きに合わせます。

| 欄 | 名前 |
| --- | --- |
| `hair.hat` | `guanJin` 綸巾、`mianGuan` 冕冠、`warScarf` 武将の頭巾、`hanCap` 文官の冠、`hanHelmet` 兜、`travelCap` 旅の小冠、`beamCrown` 梁冠、`silkScarf` 絹の頭巾、`princeCap` 金飾りの冠、`plumedHelmet` 羽根兜、`wingedHelmet` 翼飾りの兜、`pheasantCrown` 雉尾の冠 |
| `wear.top` | `hanRobe` 長袍、`courtRobe` 礼服、`battleRobe` 武将の袍、`hanTunic` 短衣、`travelRobe` 旅の袍、`brocadeRobe` 錦の袍 |
| `wear.over` | `craneCloak` 鶴氅、`hanArmour` 胴甲、`scaleArmour` 鱗甲、`mirrorArmour` 護心鏡のある鎧、`heavyArmour` 肩甲と籠手のある小札甲、`heavyScales` 肩甲と籠手のある魚鱗甲、`commandCoat` 都督の上着、`envoyCoat` 使者の上着 |
| `wear.bottom` | `hanTrousers` 足首を絞った袴 |
| `wear.glasses` | `eyePatch` 左眼帯、`none` で外す |
| `look.beard` | `flowingBeard` 関羽風の長いひげ、`tigerBeard` 張飛風の虎ひげ |

『三国志演義』の[張飛のひげ](https://zh.wikisource.org/wiki/三國演義/第001回)や[呂布の装い](https://zh.wikisource.org/wiki/三國演義/第003回)、[三顧の礼の場面](https://zh.wikisource.org/wiki/三國演義/第038回)を参考にしました。夏侯惇の眼帯は[左目の負傷](https://zh.wikisource.org/wiki/三國演義/第018回)を示す演出です。

[東漢の人物俑](https://deyangmuseum.cn/qcorde/list_98_7/)の襟や袖と、[孔明の人形](https://collections.culture.tw/Object?RNO=MTExOTk4MDMwMzQ&SYSUID=17)、[劉備の肖像](https://en.wikipedia.org/wiki/Liu_Bei)、[関羽の図像](https://en.wikipedia.org/wiki/Guan_Yu#Physical_appearance)に見られる後世の表現を舞台向けに組み合わせました。見本は `bun scripts/people/look.ts world-threeKingdoms` で描けます。

### ルネサンスの衣装

「著名人プロフィール」で「工房の作業着」を検索すると、下の4人をまとめて探せます。「ルネサンス」「ルネッサンス」でも検索できます。人物を選んで「衣装」を切り替えると、顔と髪を保ったまま前掛け姿になります。

人物台帳から使うときは、たとえばラファエロの登録を `raphael` として、`askFor(raphael)` で黒い長衣、`askFor(raphael, undefined, "renaissance.workshop")` で工房着を選べます。

| 人物台帳の ID | 衣装 | 髪と服の特徴 |
| --- | --- | --- |
| [`leonardo-da-vinci`](../../catalog/people/leonardo-da-vinci.json) | `renaissance.leonardo` | 銀の長髪と長いひげ、濃い茶の広袖 |
| [`michelangelo`](../../catalog/people/michelangelo.json) | `renaissance.michelangelo` | 白髪交じりの短い巻き毛と濃いひげ、赤茶の広袖 |
| [`raphael`](../../catalog/people/raphael.json) | `renaissance.raphael` | 襟足までの髪と黒い平帽、白い襟元の黒い長衣 |
| [`sandro-botticelli`](../../catalog/people/sandro-botticelli.json) | `renaissance.botticelli` | 金茶の巻き毛と黄土色の肩掛け |

衣装だけを使うときは `settled({ seed: 5, costume: "renaissance.raphael" })` のように書きます。`renaissance` だけなら、町の人 `townsfolk`、腰前掛けの職人 `workshop`、胸当て付きの前掛けの徒弟 `apprentice`、注文主 `patron` の中から選びます。[8役の一覧と台本例](../../catalog/people/worlds/renaissance.md)もあります。

- `hair.kind` は襟足までの髪 `pageboy`、フィレンツェ風の巻き毛 `florentineCurls`。平帽は `hair.hat` に `berretta`、脱ぐときは `none` を指定します。
- `wear.top` は編み上げの短い上衣 `farsetto`、画家の長衣 `painterGown`、角襟のドレス `gamurra`。長衣とドレスは `wear.hemLong` と `wear.hemWide` で裾の丈と広がりを変えられます。広袖の外衣は `wear.over` の `lucco` です。

[ラファエロの自画像](https://www.uffizi.it/en/artworks/raphael-self-portrait)の平帽と襟元、[1490年代の服飾](https://fashionhistory.fitnyc.edu/1490-1499/)の袖や胴衣を参考に、舞台用に色と模様を決めました。見本は `bun scripts/people/look.ts world-renaissance` で描けます。

### バロックから帝政期の衣装

「著名人プロフィール」で名前を選ぶと、台帳の顔と衣装がそろいます。ワシントンは大統領時代と独立戦争時代の2通りです。台帳の登録を `washington` とすると、`askFor(washington)` で62歳の黒い礼服姿、`askFor(washington, 46, "baroque.washingtonGeneral")` で46歳の軍服姿になります。

| 人物 | `costume` | 衣装と髪 |
| --- | --- | --- |
| マリー・アントワネット | `baroque.marieAntoinette` | 真珠とリボンを合わせた水色のドレス、高い結い髪 |
| モーツァルト | `baroque.mozart` | 金の葉模様の赤い上着、短い銀の巻き毛 |
| ナポレオン | `baroque.napoleon` | 黒い二角帽、赤い袖口と勲章の付いた紺の軍服 |
| 同・砲兵士官（19歳） | `baroque.napoleonArtillery` | 後ろで束ねた髪、赤い縁の上着と青いズボン |
| 同・イタリア遠征（26歳） | `baroque.napoleonItaly` | 襟までの髪、紺に金の刺繍、赤い線の入った白い帯 |
| 同・戴冠式（35歳） | `baroque.napoleonCoronation` | 金の月桂冠、白い長衣、金の蜜蜂を散らした深紅のマント |
| ジョージ・ワシントン | `baroque.washington` | 後ろで束ねた白髪、白い首布に黒い礼服 |
| 同・総司令官 | `baroque.washingtonGeneral` | 紺と淡い黄の軍服、金の肩章と長靴 |
| ゲーテ | `baroque.goethe` | 後ろに流した銀髪、暗い色の礼服と長ズボン |
| ルソー | `baroque.rousseau` | 耳を覆う巻き毛、茶の上着と黄土色のジレ |

ナポレオンの標準は43歳の軍服姿です。「衣装」で着替えるか、台帳の登録を `napoleon` として `askFor(napoleon, 19)`、`askFor(napoleon, 26)`、`askFor(napoleon, 35)` と指定します。「小さな伍長」は[ロディの戦いを機に付いた愛称](https://www.napoleon.org/magazine/lieux/lodi/)です。若い時代の衣装は[砲兵士官服の復元資料](https://www.auxonne.fr/static/37b336a71dc107744d8550cc0692bc17/infauxonne-ndeg70.pdf#page=12)と[同じ遠征のアルコレ橋での将軍像](https://www.musee-armee.fr/fileadmin/user_upload/Documents/dossier_presse/MA_DP_Napoleon_stratege.pdf#page=2)、戴冠式の衣装は[ジェラールの肖像画](https://www.grandpalais.fr/en/node/1406)を参考にしました。

別の演者に着せるには `settled({ seed: 5, costume: "baroque.mozart" })` のように書きます。`baroque` だけなら、貴婦人 `lady`、宮廷人 `courtier`、紳士 `gentleman`、士官 `officer` から選びます。[衣装一覧と台本例](../../catalog/people/worlds/baroque.md)もあります。

- ドレスは `wear.top` に `pannierGown` を指定します。`wear.hemWide` で裾の幅、`wear.hemLong` で丈を変えられます。
- ジレは `wear.top` の `courtVest`、上着は `wear.over` の `justaucorps`、`cutawayCoat`、`continentalCoat`、`imperialCoat` です。膝丈のズボン `breeches` には `wear.tights` の `silkHose` が合います。
- `hair.kind` は結い髪 `pouf`、巻き毛 `powderedCurls`、後ろで束ねた髪 `powderedQueue`。二角帽は `hair.hat` に `bicorne`、脱ぐときは `none` を指定します。
- 若いナポレオンの上着は `wear.over` の `artilleryCoat` と `campaignCoat`。戴冠式の長衣は `wear.top` の `coronationRobe`、マントは `wear.shoulders` の `imperialCloak`、月桂冠は `hair.hat` の `laurel` です。

[宮廷ドレスの形](https://www.metmuseum.org/art/collection/search/82426?pg=1)、[ナポレオンの肖像の軍服](https://www.nga.gov/artworks/46114-emperor-napoleon-his-study-tuileries)と[二角帽](https://www.napoleon.org/jeunes-historiens/napodoc/une-journee-avec-napoleon-ier-1)、[ワシントンの軍服と髪](https://www.mountvernon.org/george-washington/the-revolutionary-war/painting-the-revolution-an-interview-with-don-troiani)を参考にした舞台衣装です。刺繍や勲章は布の表面に描いています。

### 印象派の衣装

「著名人プロフィール」で「印象派の画家」を検索すると、次の9人が並びます。「印象派」では、紹介文で印象派に触れているほかの人物も後に続きます。人物を選び、「衣装」で下表の標準姿と、戸外制作 `impressionism.pleinAir`、アトリエ `impressionism.atelier`、外出 `impressionism.salon` を切り替えられます。着替えても顔、体格、髪型、ひげは共通です。

検索語を空白で区切ると、すべての語に当てはまる人に絞れます。たとえば「印象派 麦わら帽子」でゴッホ、「睡蓮 ベレー帽」でモネ、「草上の昼食 シルクハット」でマネが見つかります。帽子やひげは標準姿の特徴を使います。着替えは「印象派のアトリエの仕事着」などの衣装名で探せます。「ポスト印象派」と「後期印象派」はゴッホとセザンヌに当たります。

| 人物と台帳での年齢 | `costume` | 標準の衣装と髪 |
| --- | --- | --- |
| ゴッホ（35歳） | `impressionism.vanGogh` | 麦わら帽子、赤褐色のひげ、青い上着 |
| モネ（62歳） | `impressionism.monet` | 黒いベレー帽、長い灰色のひげ、濃紺のフロックコート |
| マネ（46歳） | `impressionism.manet` | シルクハット、こめかみの巻き毛、黒い蝶ネクタイ、茶の背広 |
| モリゾ（29歳） | `impressionism.morisot` | 羽根帽子と巻き毛、黒いドレスにスミレの胸飾り |
| カサット（68歳） | `impressionism.cassatt` | 羽根帽子と銀のまとめ髪、真珠の首飾りとショール |
| ルノワール（36歳） | `impressionism.renoir` | 七三分けの茶髪、蝶ネクタイ、灰色のフロックコート |
| ドガ（23歳） | `impressionism.degas` | 後ろへ流した髪、口ひげ、黒いフロックコート |
| ピサロ（70歳） | `impressionism.pissarro` | 白い巻き毛、胸まである白ひげ、茶のフロックコート |
| セザンヌ（35歳） | `impressionism.cezanne` | 両脇に広がる黒髪と黒ひげ、ツイードの背広 |

台帳のモネの登録を `monet` とすると、`settled(askFor(monet))` が標準姿、`settled(askFor(monet, undefined, "impressionism.atelier"))` が上っ張り姿です。別の顔の演者にモネの衣装と髪型を使うには `settled({ seed: 5, costume: "impressionism.monet" })` と書きます。`impressionism` だけを指定すると、男女とも制作や外出の3通りから選びます。[衣装一覧と台本例](../../catalog/people/worlds/impressionism.md)もあります。

- 帽子は `hair.hat` に `beret`、`plumedHat`、`strawHat`、`topHat`、脱ぐときは `none` を指定します。額を出して両脇を巻いた髪は `hair.kind` の `templeCurls` です。
- 上っ張り `artistSmock` と散歩着 `promenadeDress` は `wear.top` に指定します。`wear.hemLong` で丈、`wear.hemWide` で裾幅を変えられます。腰を絞らない背広 `sackCoat` は `wear.over` に指定します。
- スミレの胸飾りは `wear.mark` の `violets` で、一番上の布に描きます。蝶ネクタイは `wear.necklace` の `bowTie` です。ネクタイやスカーフの色は `wear.neckwearColour` に `"#302b30"` のように指定できます。

[ゴッホの麦わら帽子の自画像](https://www.metmuseum.org/art/collection/search/436532)、[モネのベレー帽の自画像](https://commons.wikimedia.org/wiki/File:Autoportret_Claude_Monet.jpg)、[マネのパレットを持つ自画像](https://en.wikipedia.org/wiki/Self-Portrait_with_Palette_%28Manet%29)、[マネが描いたモリゾ](https://www.musee-orsay.fr/fr/oeuvres/berthe-morisot-au-bouquet-de-violettes-100102)や台帳の顔写真を参考にした舞台衣装です。モネのように異なる時期の髪や服を組み合わせたものがあります。仕事着、配色、装飾には創作を含みます。

### 西部劇の衣装

- `western.cowboy` はカウボーイハット、バンダナ、ベスト、乗馬ブーツ、空の革ホルスターを着けます。
- `western.sheriff` は濃い色のベストに星章を付け、右腰のホルスターにシングルアクションアーミー風の小道具を収めます。
- `western.townsfolk` はシャツやブラウスにズボンまたはロングスカートを合わせます。

腰の装備は `wear.waist` で `holster`（空）、`holsteredSingleActionArmy`（小道具入り）、`none`（なし）から選べます。革の色は `wear.waistColour` です。ほかの衣装にも組み合わせられます。

```json
{
  "seed": 500,
  "costume": "western.cowboy",
  "wear": {
    "waist": "holsteredSingleActionArmy",
    "waistColour": "#694630"
  }
}
```

腰の装備は衣装と一緒に動きます。独立した舞台小道具には [`pistol` の `like: "single-action-army"`](../../catalog/props/pistol.md) を使います。見本は `bun scripts/people/look.ts world-western` で描けます。

### 北欧神話

[衣装一覧と台本例](../../catalog/people/worlds/asgard.md)から衣装だけを選べます。人物台帳では `bun scripts/cast.ts find "オーディン" "フリッグ" "ブリュンヒルド"` で名前を引けます。神話上の人物の顔、年齢、体格と衣装の配色は舞台用の創作です。

| 配役 | 台帳の人物 ID | 衣装を替えるときの指定 |
| --- | --- | --- |
| オーディン | `odin` | 旅は `asgard.wanderer`、高座では `asgard.highSeat`、戦いでは `asgard.warLord` |
| 『花嫁トール』の5人 | `thor`、`loki`、`freyja`、`heimdall`、`thrym` | トールとヘイムダルは `asgard.warrior`、ロキは `asgard.runner`、フレイヤは `asgard.queen`、スリュムは `asgard.jotun`。指定を省くと従来の姿 |
| 運命の三女神 | `urdr`、`verdandi`、`skuld` | 3人とも `asgard.norn`。スクルドは `asgard.valkyrie` で戦乙女に |
| 英雄伝説 | `brynhild`、`sigurd`、`gudrun` | ブリュンヒルドは `asgard.valkyrie` と `asgard.queen`、シグルズは `asgard.warrior` と `asgard.court`、グズルーンは `asgard.queen` |

登録したオーディンを `odin` とすると、`settled(askFor(odin, undefined, "asgard.warLord"))` で同じ顔に兜と鎖帷子を合わせられます。泉に片目を預ける前の場面は `wear.glasses` を `none` にします。台帳の旅装は右肩で留めた `pinnedCloak` です。腕や上衣の裾が外套から出る姿勢には、前が開く `wear.shoulders: "cloak"` が向きます。

テュールは右手を失う前の姿です。ヘルの明暗は長衣の左右で表現しました。巨人や小人は人型の体格の範囲で作ってあるので、場面ごとに必要な身長差を決めてください。

### 北欧の服と靴

`costume: "norse.farmer"`（農場の人）、`norse.sailor`（船乗り。男だけ）、`norse.chief`（首長の家の人）で、千年ごろの服がそろいます。形は、次の値で変えます。値は `wear` に書きます。

| 書く所 | 変わる所 | 効く服 |
| --- | --- | --- |
| `hemLong`（-1〜1） | 丈。上衣は腿の半ばから膝下まで | `norseTunic`、`strapDress` |
| `hemWide`（-1〜1） | 裾の広がり。脇に入れたまちで広がる | 同じ |
| `bandWide`（0〜1） | 織り帯の幅。`norseTunic` は首・袖口・裾、`strapDress` は上の縁。0 で無くなる | 同じ |
| `shoeHigh`（0〜1） | 履き口の高さ。0.3 までは甲の低い靴、その上は足首を覆う筒 | `turnshoes` |
| `shoeToe`（0〜1） | つま先。0 で丸く、1 でとがる | 同じ |
| `shoeTie` | 留め方。`none`、`toggles`（革の留め玉）、`thong`（革ひも） | 同じ |
| `wraps`、`wrapsColour` | `none`、`wound`（巻き脚絆）、`suneate`（篠臑当）、`shinGuards`（捕手用）とその色 | 脚絆と篠臑当は長靴と裸足では付かない |
| `wrapsHigh`、`wrapsWide`（0〜1） | 巻く高さ（すねの半ばから膝下）と、布の幅 | 同じ |
| `belt` | 革帯。`knife` は小刀と小袋を下げる。`none` で帯なしの上衣 | `norseTunic` |
| `shoulders: "pinnedCloak"` | 右肩をブローチで留め、右腕を空ける外とう | どの服とも |

脚絆を巻かずに裾が足首まで来るズボンをはくと、靴の履き口と留め具はズボンに隠れます。脚絆は、はだしと長いブーツには付きません。

両端の見本は `bun scripts/people/look.ts north turned` で描けます。

根拠のある所と、推定で補った所は次のとおりです。

- **靴**：裏返して縫い、表に返す平底の革靴。踵は無い。York は横の縫い目と革の留め玉、Hedeby は中央の縫い目。多くは足首の高さ（[Hurstwic](https://hurstwic.org/history/articles/daily_living/text/clothing.htm)、[Turnshoe](https://en.wikipedia.org/wiki/Turnshoe)）。つま先の形と革の色は推定。
- **上衣**：腿から膝の丈で、まちで裾を広げ、首・袖口に織り帯を付ける。革帯は細く、小刀と袋を下げる（同じ Hurstwic）。
- **ズボン**：前あきもポケットも無い。細い物と太い物の断片があり、全体の形はよく分かっていない（[Thunem](https://urd.priv.no/viking/bukser.html)、[デンマーク国立博物館](https://en.natmus.dk/historical-knowledge/denmark/prehistoric-period-until-1050-ad/the-viking-age/the-people/clothes-and-jewellery)）。
- **脚絆**：巻き布は出土しているが、西の北欧では証拠が少ない。布の幅、杉綾、巻く高さは推定。
- **肩ひもの服**：麻の下着に重ね、2つの楕円のブローチで吊る。アイスランドに出土例がある（[Thunem](https://urd.priv.no/viking/smokkr.html)）。グリーンランドで着たかどうかは推定。

### 布と持ち物

- **柄**（`pattern`・`overPattern`・`bottomPattern`）は、`patternSize`（0.5〜2.5倍）、`patternBold`（0〜1）、`patternColour`（2つ目の色）で変えられる。
- **切り替え**（`blocks`・`overBlocks`）は、袖だけ、胸から上、左右、裾、袖口などを `blocksColour` の布にする。**印**（`mark`）は胸に付く抽象的な形やスミレの花で、文字や実在の印は無い。
- **重ねる物**は、肩（`shoulders`：マント、短いケープ、ショール、右肩で留める外とう）、腰（`waist`：前掛け、胸当ての付いた前掛け、腰に巻いた上着）、ひもで掛ける物（`slung`：肩掛けかばん、背負いかばん、斜めの帯）、手袋（`gloves`）。
- **着方**は、`undone`（前を開ける）、`rolled`（裾を折る）、`pushed`（袖をまくる）。
- マント、ショール、肩掛けかばんの人は、歩くとき、腕を後ろへあまり振らない（かばんは掛けた側だけ）。

### つまみ

- **寸法**のつまみ（鼻の幅、えらの幅など）は、「その寸法を持つ、いちばんありそうな人」を解く。値は人のばらつき何個ぶんか。0 は変えない。
- **造形**のつまみ（目の大きさ、耳のとがりなど）は、場所を決めて直接動かす。実在の範囲を越えられる。1 で見て分かる変化になる。
- **腕と手**のつまみ（上腕・前腕・手首・手のひら・5本の指の長さや太さ、節の張り）は、骨ごとに伸び縮みさせ、関節も一緒に動かす。袖、腕時計、手袋も付いてくる。
- **医療用手袋**は `wear: { gloves: "medicalGloves", glovesColour: "#76b6d4" }`。指に沿う薄手の手袋で、手首の断面に合わせてしわと巻き縁を作る。白衣は `costume: "work.scientist"` と `wear.over: "labCoat"`。手元の寄り用の `limbs()` でも同じ指定が使える。
- 端は `dials.ts` にある。皮膚が折れ重なる手前で止めている。
- 性別による体つきの差は体格調査のおおよその値、年齢のたるみやしわは手で決めた物で、学習した物ではない。

## 作り

- 体に付く物は全部 `Piece`（休めの姿勢の形、面、骨4本までの重み、塗りの絵）です。立ち姿も動きも、骨の回転だけで決まります。
- 服は、中くらいの体で骨の重みと「下に隠れる肌」を決め、縫うのは1人ずつその人の体に合わせます。上に重なる服の下で見えない所は描きません。
- 長い裾は、前後2本ずつの骨にぶら下がり、脚の前後に合わせて動きます。脇の布は、そちら側の脚の骨に付きます。まちで広げた服（`gored`）は、左右の脚の間をなだらかに受け渡します。ひざより上で終わるスカートや、前の開かない上着とワンピースは、左右の太ももだけに付きます。下に長いスカートやワンピースを重ねたときは、そちらと同じ付け方にします。
- 袖の無い服の腕ぐりは、底が丸く、わきの真下がいちばん低くて外にあります。
- 肩・腰・ひもの物は、服を着せたあとの体の外側を測って、その上に載せます。骨の重みは、すぐ下の服と肌からもらいます。
- 髪は、その人の頭から先細りの房を生やし、頭・首・服の外へ押し出しながら垂らします。
- 肌と目は、画面では場所から計算して塗り、GLB では小さな絵に焼きます。輪郭線は、画面では材質で、GLB では裏返した外側の殻で描きます。

| ファイル | 役目 |
| --- | --- |
| `asked.ts`、`chance.ts`、`crowd.ts`、`understood.ts` | 頼める内容、番号で決まる所、大勢、外から来た値の確かめ |
| `costumes.ts`、`worlds/*.ts`、`dressing.ts`、`folk.ts` | 衣装の一覧、世界ごとの服と役の表、役から1人ぶんを選ぶ所（昔の日本だけは `folk.ts`） |
| `cloths.ts`、`laid-on.ts` | 番号で決まる柄・切り替え・印と、重ねる物・着方。色みのある色を3つまでに抑える |
| `person.ts`、`numbers.ts`、`sculpt.ts`、`figure.ts`、`arm-form.ts` | 数値から頂点と骨の位置を解く所と、顔と体の造形。腕と手は `arm-form.ts` |
| `growth.ts`、`childhood.ts` | 18歳になるまでの体の比率と背の高さと、子どもには付かない物 |
| `years.ts` | 登録済みの人を別の年齢・重量にする。年齢には白髪、しわ、たるみ、生え際も合わせる。重量は腰まわりに付け、肩幅は保ち、腕は太くしすぎない |
| `contour.ts`、`eye-drawn.ts` | 輪郭と目の、手で決めた曲線。型を足すときはここに1組足す |
| `choices.ts`、`dials.ts`、`examples.ts` | 型と色の一覧、つまみの名前と端、出来合いの36人 |
| `dress.ts`、`piece.ts`、`rig.ts`、`pose.ts`、`motion.ts`、`riding.ts` | 1人の組み立て、部品の形、骨、立ち姿、動き |
| `hair*.ts`、`wear*.ts`、`shoes*.ts`、`extras*.ts` | 髪とひげ、服、靴、小物。種類を足す所は `hair.ts`、`wear-tops.ts`、`wear-overs.ts`、`wear-bottoms.ts`、`shoes-kinds.ts` と、その世界だけの服は `worlds/` の表。前で合わせる服は `wear-crossed*.ts`、北欧の服の絵と金具は `wear-north*.ts`、縫い返しの靴と脚絆は `shoes-turned.ts` と `leg-wraps.ts` |
| `wear-cloth.ts`、`wear-blocks.ts` | 柄の表と、切り替え・印の表。1つ足すのは、表の1つ |
| `hat-shapes.ts`、`hair-veils.ts`、`hair-cloths.ts` | 形のある帽子（山とつばの数値の表）、頭から垂れる布、手ぬぐい |
| `over-body.ts`、`laid-over.ts`、`capes.ts`、`aprons.ts`、`slung.ts`、`straps.ts` | 服の上に重ねる物。体の外側と骨の重みを測る所、重ねる順、肩の布、前掛け、かばん、ひもと結び目 |
| `jaw.ts`、`finer.ts` | あごの縁に当たる点を選ぶ所と、頭の輪郭の辺を半分に割って滑らかにする所 |
| `paint.ts`、`paint-beard.ts`、`toon.ts`、`scene.ts`、`actor.ts` | 肌と目の塗り、塗りのひげ、2階調と輪郭線、照明とカメラ、画面の上の1人 |
| `file.ts`、`laid.ts`、`make.ts` | GLB の書き出し |
| `creator*`、`page-*.ts` | 作る画面 |
| `look.ts`、`sheet-page.ts`、`studio.ts` | 確認の絵。画面なしのブラウザーで描く |
| `reduce.ts`、`measures.ts`、`moods.ts`、`npz.ts`、`model.ts` | 元のデータを縮める所と、その形式 |

試験は `test/people*.test.ts`（形、しわ、立ち姿、服の重なり、衣装の表、帽子と髪、かばん・マントと腕）と、画面と GLB を確かめる `browser/people.spec.ts` です。

## できないこと

- 三国志の胴甲は小札を描いた服として体と一緒に曲がる。小札ごとの衝突や冕冠の玉の揺れは計算しない。
- 座る、物を持つ、踊るなどの動きは無い。動きは、待機、歩く、走る、手を振る、話す、うなずくの6つ。
- 髪と裾は骨で動くだけで、揺れの計算はしない。
- 近くで見ると、髪の生え際や服のしわは手描きの絵より単純に見える。

## 元のデータとライセンス

`people.bin` は、Google の [GNM](https://github.com/google/gnm)（Generative aNthropometric Model）の `gnm_body.npz`・`gnm_head.npz`・`identity_decoder_model.npz` を変えた物です。ライセンスは Apache License 2.0 で、写しは [`GNM-LICENSE.txt`](../../src/people/assets/GNM-LICENSE.txt) にあります。変えた所は次のとおりです。

- 頂点を 37,105 から 15,019 に減らし、歯と舌を外した。顔を一番細かく残した。
- 人ごとの差を1バイトの整数に丸めた。体の差は161方向から、効き目の大きい72方向を選んだ。
- 体の差が目のまわりをゆがめないように、眼球とまぶたがひとまとまりで動くようにした。
- 頭の生成器から、性別と系統ごとの平均の顔と、その中のばらつきだけを取り出した。
- 383個の表情の成分から、ほほえみ、笑い、まばたきなど8つの表情だけを解いて残した。
