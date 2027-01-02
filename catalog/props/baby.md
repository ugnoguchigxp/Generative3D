# 赤ん坊（白い布にくるまれて眠る赤ちゃん）

白い布にくるまれ、赤茶のひもを十字に掛けた赤ん坊。黒い髪で、目を閉じて眠っている。長さは30 cmほどで、大人の前腕くらい。泣いたり動いたりはしない。簡素な絵柄。

- 使える所: JSON の台本
- 別名: 赤ちゃん、乳児、乳飲み子、新生児、嬰児、みどりご、生まれた子、おくるみ、眠る赤子、子ども、こども、baby、newborn、infant
- 向く: 母が眠る子を抱き上げる場面、産院で生まれた子を看護する人が母親に手渡す場面（出産のあと）、大きな桃が割れて中から現れる場面
- 向かない: 泣く、笑う、はう、歩く子の場面（動かない）。言葉を話せる年の子どもは、人物の年を5〜17にする
- 置き方: 床に寝かせる。人が抱いた状態で始めるなら、初めの置き場に人を指定する。`props/giant-peach` の中にも入る
- 動き: 両手で拾い上げ、腹の前で横向きに抱く。人に渡せる。抱いて歩くと少し遅くなる
- 撮り方: 抱く姿は、抱く人へのひざまでの寄りで顔と子の両方が入る。胸までの寄りは子が画面の下に切れる。全身では子が小さい
- 近い物: 中に子を入れる桃は `props/giant-peach`

母が眠る子を抱き上げ、また寝かせる台本。このまま動く。

```json
{ "format": 2, "title": "眠る赤ん坊", "seed": 1,
  "stages": { "ie": { "name": "部屋", "like": "room", "values": { "table": "none", "style": "western" } } },
  "cast": [{ "id": "yuki", "name": "母", "person": { "seed": 5, "sex": 0, "age": 28 } }],
  "props": [{ "id": "baby", "name": "赤ちゃん", "prop": "baby" }],
  "scenes": [
    { "id": "s1", "title": "眠る赤ん坊", "stage": "ie", "time": "day", "seen": "as-film",
      "begins": { "at": { "yuki": "floor-middle", "baby": "floor-middle" } },
      "beats": [
        { "id": "b1", "events": [{ "id": "e1", "do": "shot", "on": "yuki", "with": "baby", "size": "whole" }, { "id": "e2", "do": "look", "who": "yuki", "at": "baby" }, { "id": "e3", "do": "say", "who": "yuki", "text": "よく眠っているね。" }] },
        { "id": "b2", "events": [{ "id": "e4", "do": "shot", "on": "yuki", "size": "whole" }, { "id": "e5", "do": "pickUp", "who": "yuki", "what": "baby" }] },
        { "id": "b3", "events": [{ "id": "e6", "do": "shot", "on": "yuki", "size": "knees" }, { "id": "e7", "do": "say", "who": "yuki", "text": "起こさないように、そっと。" }] },
        { "id": "b4", "events": [{ "id": "e8", "do": "shot", "on": "yuki", "size": "whole" }, { "id": "e9", "do": "putDown", "who": "yuki", "what": "baby" }] }] }] }
```

- 手渡す: 抱く人に `{ "do": "give", "who": "nurse", "what": "baby", "to": "yuki" }` を書く（二人は隣り合う立ち位置）
- 桃の中から: `props` に `{ "id": "peach", "name": "桃", "prop": "giant-peach" }` を足し、`"begins": { "at": { "peach": "floor-middle", "baby": "peach" } }` にして、桃を開ける

<!-- 確かめた版 2-427774 -->
