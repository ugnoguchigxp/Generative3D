# 回る台の上の振り子（地球の自転を見せる机の上の実験）

一本脚の丸い木の台に、灰色の枠から重りを下げた小さな振り子と、青い服の木の人形が載る。台の白い円には線が放射状に引かれ、一本は赤い。
高さ約1.4 mで床に立つ。振り子が揺れ続け、台がゆっくり回る。19世紀フランスのフーコーの説明をもとにした、簡素な絵柄の作り物。

- 使える所: JSON の台本
- 別名: 回転台、回る台、ターンテーブル、ふりこ、フーコーの振り子、地球の自転、自転の実験、理科の実験、模型、科学史、turntable、Foucault pendulum、rotating table
- 向く: 学者が、台を地球、部屋を宇宙にたとえて説明する場面。台が回っても揺れる向きが変わらない様子を上から寄って見せる画
- 向かない: 人が持ち運ぶ場面（持てない。床に置く）
- 置き方: `stages/room`（`style` は `western`、机を無し（値 table を none）、幅7・奥行き5・高さ3）の `floor-middle` に、人と同じ立ち位置で置く。人は台の後ろに立つ
- 撮り方: 人と台を入れる全身の画で顔が見える。台を狙う胸までの寄り（高め）は、円の線と振り子が大きく写り、人の頭は切れる
- 時間: 開くと92秒ほどかけて回る。その後も振り子は揺れ続ける
- 近い物: 天井から下げる大きな振り子は `props/pendulum`

| 値 `does` | 姿 |
| --- | --- |
| `turns` | 台、枠、人形が回り、重りの揺れる向きは変わらない |
| `seen-from-it` | 台と人形は止まり、重りの揺れる向きのほうが回る |

回りはじめた台を、人が説明する台本。このまま動く。

```json
{ "format": 2, "title": "回る台", "seed": 1,
  "stages": {"study": {"name": "部屋", "like": "room", "values": {"style": "western", "table": "none", "wide": 7, "deep": 5, "high": 3}}},
  "cast": [{"id": "ann", "name": "学者", "person": {"seed": 1473, "sex": 1, "age": 45, "costume": "gaslight.gentleman"}}],
  "props": [{"id": "it", "name": "回る台", "prop": "turntable"}],
  "scenes": [{ "id": "s1", "title": "回る台", "stage": "study", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "floor-middle", "it": "floor-middle"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "on": "ann", "size": "whole", "with": "it"},
        {"id": "e2", "do": "comeOpen", "what": "it"},
        {"id": "e3", "do": "say", "who": "ann", "text": "この部屋が宇宙、台が地球です。"} ] },
      { "id": "b2", "events": [
        {"id": "e4", "do": "shot", "on": "it", "size": "chest", "height": "high"},
        {"id": "e5", "do": "wait", "long": "long"} ] },
      { "id": "b3", "events": [
        {"id": "e6", "do": "shot", "on": "it", "size": "chest", "height": "high"},
        {"id": "e7", "do": "wait", "long": "long"} ] } ] }] }
```

- 人形の目で見た形にする: `it` の `values` を `{ "does": "seen-from-it" }` にする

<!-- 確かめた版 3-664bbd -->
