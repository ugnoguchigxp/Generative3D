---
name: film-people
description: 実在の人・神話の人を演者として登録する、似顔絵を作る、登録済みの人を名前や生涯から引いて配役・差し替えに使う、登録の説明や顔を直すときに使う。「アルキメデスをハサビスに変えて」「著名人を足して」など。
---

# 人物を登録し、登録から引く

登録は `catalog/people/<id>.json`。1人1ファイルで、呼び名、紹介、出典、演者の指定が入る。守ることは[人物の登録の規則](../../../docs/rules/people.md)、欄の意味は[型](../../../scripts/cast/form.ts)。命令はリポジトリの根で実行する。

## 登録から引く

```sh
bun scripts/cast.ts find "ハサビス" "漱石"            # 名前で引く
bun scripts/cast.ts who "独学で学者になった人"        # 生涯や特徴から候補を出す
bun scripts/cast.ts text "着物 作家"                 # 言葉が全部ある人を出す（通信しない）
bun scripts/cast.ts swap archimedes アルキメデス ハサビス   # 作品の写しを作り、役の姿だけを替える
```

`find` は、名前か別名が一致する人だけを出す。「登録なし」なら、似た名前の人で代えず、下の手順で作る。`who` は意味の近さで並べた候補で、合う人がいなくても必ず誰かが出る。実在・伝説の人と、作品の役を分けて出す。紹介を読んで選び、名前を探すのには使わない。`text` は「羽織」「サングラス」「麦わら帽子」のように、物や髪型の名前で探すときに使う。空白で区切った言葉が全部ある人だけが出る。言葉は `choices` の名前と同じ。

「アルキメデスをハサビスに変えて」のような頼みには `swap` を使う。`--keep-clothes` で役の衣装のまま、`--age=43` でその年齢になる。元の作品は変わらず、写しが `verification-reports/people/swap/` にできる。台本なら、表示される `bun scripts/play.ts …` で見られる。役の名前・台詞・声は元のまま残る。

- 若い姿と老いた姿の2役があれば、それぞれ役の年齢で入る。子どもの姿の登録がない人は、子どもの役に入れない。役は元のまま残り、命令がそう知らせる。
- 変装の役（花嫁に化けたトールなど）は、`--keep-clothes` を付けないと変装が外れる。
- 気に入られたら、写しの `person` を頼まれた作品に写し、`bun scripts/cast.ts check --fix` を流す。登録の `roles` が、替えた人に移る。

自分で台本を書くときは `askFor(人, 年齢)`（[form.ts](../../../scripts/cast/form.ts)）の答えを、役の `person` に入れる。年齢を省くと、よく知られた姿になる。元の役の台詞は、替えた人の発言として使わない。

## 検索の索引

```sh
bun scripts/cast.ts index            # 全員の全文索引と埋め込みをまとめて作る・新しくする
bun scripts/cast.ts index --text-only
```

`make`・`add`・`check --fix` の後と `who` の前には自動で新しくなる。JSON を手で直した後や、LARM が使えず「埋め込みは済んでいません」と出た後に流す。変わった文だけを変換し、「未変換 0件」と出れば全部入っている。索引は git 対象外で、消しても作り直せる。

JSON は[言葉に訳して](../../../scripts/cast/words.ts)から変換する。新しい髪型・服の名前は `choices` の日本語名がそのまま入る。顔の数値は入らないので、特徴として探せるようにしたい所は、カードの `traits` に `"importance": "main"` で書く。

## 作品の役を登録する

新しい作品を作ると、`check` が「登録の無い役」を知らせる。登録済みの人を `askFor` で配役した役なら、`check --fix` がその人の `roles` に足す。新しい人は、誰なのかだけを JSON に書いて `add` に渡す。姿は作品から写る。

```json
[{ "id": "xray-guest", "names": ["見物人"], "kind": "role", "line": "レントゲンの講演を見に来た人", "face": "imagined", "roles": ["works/xray#guest"] }]
```

```sh
bun scripts/cast.ts add <役の人.json>
```

`kind` は `real` 実在、`legend` 神話・伝説、`fiction` 作品の中だけの人、`role` 名前のない役。`real` には `profile`・`sources`・`living` と生没年も要る。

## 新しく作る

神話や物語の人は1を飛ばし、カードに `"kind": "legend"`（作品の中だけの人は `"fiction"`）と、`names` に呼び名を全部書く。

### 1. 事実と手がかりの絵

`id<Tab>ja:記事名`（外国の人は `en:`）を1行1人で書いた表を作る。

```sh
bun scripts/cast.ts fetch <表.tsv>
```

`downloads/people/<id>.json` に呼び名・生没年・記事の冒頭、同じ場所に絵が入る。`✗` は記事名を直す。`429` は混雑なので、少し後で同じ命令を流すと続きから取る。絵の取れない人は、絵なしで進めてよい。

### 2. 絵を見てカードを書く

```sh
bun scripts/cast.ts refs <表.tsv> <組の名前>
bun scripts/cast.ts choices --draw
```

1つ目は、呼び名・生没年・記事の冒頭を1人1行で出し、手がかりの絵を10人ずつ1枚に並べる。2つ目は選べる名前と、名前付きの髪型の絵を出す。どちらの絵も開いてから、カードを `verification-reports/people/cards/<組の名前>.json` に配列で書く。小さくて読めない顔は `downloads/people/` の元の絵を開く。`looks` の項目は[カードの型](../../../scripts/people/portrait-card.ts)にある。見本は登録済みの `card` 欄（[湯川秀樹](../../../catalog/people/yukawa-hideki.json)、[フリーダ・カーロ](../../../catalog/people/frida-kahlo.json)）。

```json
{
  "id": "yukawa-hideki", "region": "japan", "names": ["湯川"],
  "line": "中間子を予言した理論物理学者。日本人初のノーベル賞",
  "profile": "原子核の中で…",
  "face": "photo", "blend": "eastAsian", "costume": "midcentury.officeman",
  "looks": {
    "age": 42, "sex": "man",
    "traits": { "length": { "level": "high", "importance": "main" }, "forehead": { "level": "veryHigh", "importance": "main" }, "jaw": "low", "opening": "low" },
    "hair": { "texture": "straight", "length": "short", "flow": "back", "hairline": "temples", "colour": "black" },
    "finish": { "glasses": "round", "beard": "none", "skin": "low", "expression": "rest" }
  },
  "hair": { "kind": "slick" },
  "wear": { "top": "shirtTucked", "topColour": "#f1efe8", "over": "blazer", "overColour": "#55534f", "bottom": "straight", "bottomColour": "#4a4845", "necklace": "tie" }
}
```

- **本人らしさは、髪の外形、ひげ、眼鏡、眉、服の順に効く。** まずこの5つを絵と合わせる。`hair.kind` と `wear` の上着・下・色は必ず書く。書かないと番号まかせの服になる。
- **恰幅のよい人には `waist` を必ず書く。** `high` は恰幅がよい、`veryHigh` は太っている。体重・腹・首・頬・あごの肉がまとめて付く。`cheek` だけでは顔も体も痩せて見える。筋肉質な人には `arms` を `high` 以上と書く。書かなければ筋肉は付かない。写真が顔だけでも、体格がよく知られた人には書く。`neck`・`shoulders`・`chest` は、同じ体格の人と比べて目立つときだけ足す。
- `traits` は、その人の目立つ所を4〜8個。並の所は書かない。いちばん目立つ2〜3個に `"importance": "main"` を付ける。全部を `high` にしない。
- `age` は絵に写った年齢。よく知られた姿の絵を選ぶ。`looks.age` は18〜85。
- 髪を束ねた人は `bun`・`looseBun`・`lowTail`・`ponytail` などを選ぶ。`flow: "tied"` だけでは三つ編みになる。髪を剃った人は `buzz`、短い縮れ毛は `buzz` か `shortAfro`。
- `hair` には形を整える値も書ける。`recess`（こめかみの後退）0〜1、`line`（額の生え際の高さ）・`full`（量）・`long`（長さ）・`fringe`（前髪）-1〜1、`bald` は `none`・`receding`・`crown`（頭頂）・`horseshoe`（頭頂から額まで）。月代のまげは `kind: "bun"` と `bald: "horseshoe"`。
- 似た名前の髪型は広がり方が違う。`fluffy` と `wavyBob` は大きく横に広がり、`bangsBob` は前髪が厚い。男性の波打つ髪は `backWaves`、短い前髪のある女性は `pixie`。写真でなでつけた短い髪に、前髪の垂れる `short` を使わない（`slick`・`sweptBack`）。
- `short` は前髪が額を覆い、おかっぱに見える。額の見える短髪は、分け目があれば `sidePart`、立っていれば `quiff`、刈り上げは `undercut`、なでつけは `sweptBack` か `slick`。
- **`looks.age` は見た目の年齢。** 40歳を過ぎると鼻の脇のしわが濃く出る。写真でしわの目立たない人は、実際より10歳ほど若く書く。
- 笑顔（`expression`）で作成に失敗したら、エラーに触れた規則が出る。「there is a lip over the mouth」なら `traits` に `"noseToMouth": "high"` を足す。ほかの規則なら `rest` にする。歯を見せて笑う人は、カードの `over` に `"mood": { "smile": 0.6, "laugh": 0.62, "squint": 0 }` のように書くと口が開く。`laugh` が0.8を超えると目が閉じる。ネクタイとスカーフの色は選べない。
- 眼鏡の縁の色は `wear.frameColour`。書かなければ黒に近い色になる。金縁や銀縁、赤い縁の人は書く。
- ベレー帽や、16世紀の平たい帽子は `flatCap` が近い。
- `peakedCap` には徽章が付き、船長や警官に見える。ふだんの帽子は `flatCap`。頭にぴったりした黒い布の帽子は `beanie`。
- **合うかぶりものが無ければ、かぶせない。** 冠・烏帽子・兜は部品が無い。`pillbox`・`crown`・`toque` で代えると別の国の帽子に見えるので、男性はまげ（`bun`）か束ね髪、女性は時代の髪にする。
- **肌の色は写真に合わせ、`finish.skin` を必ず書く。** `low` は明るい、`normal` は少し日に焼けた色、`high` は明るい褐色、`veryHigh` は濃い褐色。書かないと `blend` の標準の濃さになり、写真と合わないことが多い。白黒の写真や、古い絵・像の変色を肌の色と思わない。
- `buzz` に `recess` や生え際の後退（`hairline: "receding"`）を足すと、額に髪が島のように残る。薄い人は `bald: "horseshoe"` にし、薄くない人には何も足さない。
- 紹介文に、本人の病気・家族のもめごと・信仰など、仕事と関わりの無い私事を書かない。
- `finish.glasses` は `none`・`round`・`square` だけ。細かい形は `wear.glasses` に書く。`wear.shoes` も書く（和装は `zori`）。
- 40歳を過ぎた人は黒髪でも白髪が混じる。黒いままなら `looks.hair.grey: "veryLow"`。
- 白髪は `looks.hair.colour` を `grey` か `silver` にし、眉も白ければ `finish.browGrey` を付ける。
- 時代の服が無ければ、形の近い物を色で合わせる。写真が白黒なら、落ち着いた色にする。会社や球団の印は付けない。
- `face` は、写真を見たなら `photo`、本人を見て描いた肖像なら `portrait`、後世の絵や像しか無い人と姿の伝わらない人は `imagined`。絵が手元に無くても、広く知られた姿を確かに知っている人は、それをもとに描いて `memory` とする。確かでない所は `traits` に書かない。
- **事実の誤りはカードで正す。** Wikidata の値は、呼び名が英字のままや古い姓、生没年が1〜数年違うことがある。記事の冒頭と違えば、カードに `name`（画面に出す名前）、`born`、`died` を書く。分からない年は `null`。
- `line` は40字まで、`profile` は60〜200字。`downloads/people/<id>.json` の `intro` にある事と、確かに知られた事だけを書く。生まれ、苦労、したこと、転機を入れると、生涯から探せる。外見、評判、推測は書かない。

### 3. 作って見比べる

```sh
bun scripts/cast.ts make verification-reports/people/cards/<組の名前>.json --draw <組の名前>
```

`verification-reports/people/registry/<組の名前>-1.webp` に、手がかりの絵、正面、斜め、全身が10人ずつ並ぶ。全員を見て、次を直す。

1. 髪の外形、ひげ、眼鏡、髪の色が絵と違う。
2. 服の種類や色、時代が違う。帽子が顔を隠す。
3. 顔が崩れている。髪が目を覆う。年齢が違って見える。
4. 目立つ特徴（長い顔、大きな鼻、太い眉など）が出ていない。`main` を付けるか、1段強める。
5. 並んだ人どうしが同じ顔に見える。

直すのは必ずカード。カードから作った人の JSON を手で直しても、次の `make` で消える。直した人だけが作り直され、`<組の名前>-b-1.webp` のような別の一覧に出る。全員を並べ直すときは `bun scripts/cast.ts draw <名前> <id>…`、作り方のほうを変えて全員を作り直すときは `make … --again`。カードが手元に無い人は、登録の `card` 欄と `line`・`profile` から書き起こす。作品に出ている人は `make` で作り直せない。カードから作っていない人は `--force` を付けたときだけ、今の姿を捨てて作り直す。直すのは2回まで。それでも似ない人は、名前と似ない所を報告する。写真のように似せる仕組みではないので、名札なしで分かることは求めない。

### 4. 仕上げる

```sh
bun scripts/cast.ts check          # 名前の重なり、作品との違い、登録の無い役
bun scripts/cast.ts check --fix    # 作品で直した顔や服、演じる人の入れ替わりを、登録に写す
bun run verify test/people-registry.test.ts
```
