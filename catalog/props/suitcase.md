# 手に提げる旅行かばん（取っ手と車輪の付いたスーツケース）

縦の筋が入った青い硬い旅行かばんで、下に車輪、上に持ち手がある。
人は持ち手を握り、下げた腕の先にかばんを縦に提げて歩く。面の平らな簡素な絵柄。

- 使える所: JSON の台本
- 別名: スーツケース、キャリーケース、キャリーバッグ、トランク、旅行鞄、旅行カバン、旅行バッグ、旅の荷物、二輪かばん、suitcase、luggage、carry-on
- 向く: 旅行者がかばんを提げて駅に着き、下ろしてひと息つく場面
- 向かない: 車輪で床を転がして引く場面（提げて運ぶ）。開けて中の品を出す場面は `props/chest`
- 置き方: 人に持たせるか、床に置く。駅前なら `stages/station-front` の `forecourt`
- 値: `wide`（0.34〜0.55 m）、`body`（胴の高さ、0.45〜0.55 m）、`out`（取っ手の出た長さ、0.03〜0.1 m）。`stuff` は胴の色
- 撮り方: 歩いて来る人は全身の寄りにすると、かばんの下の車輪まで入る
- 近い物: 書類を入れる革の平たいかばんは `props/briefcase`、今の手提げは `props/handbag`

旅行者が駅前に着き、かばんを下ろす台本。このまま動く。

```json
{ "format": 2, "title": "駅に着いた旅行者", "seed": 1,
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "wear": {"over": "none", "slung": "none"}}}],
  "props": [{"id": "case", "name": "スーツケース", "prop": "suitcase"}],
  "scenes": [{ "id": "s1", "title": "駅に着いた旅行者", "stage": "station-front", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "forecourt-left", "case": "ann"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "whole"}, {"id": "e2", "do": "say", "who": "ann", "text": "やっと駅だ。"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "size": "whole"}, {"id": "e4", "do": "walk", "who": "ann", "to": "forecourt"}] },
      { "id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ann", "size": "whole"}, {"id": "e6", "do": "putDown", "who": "ann", "what": "case"}] },
      { "id": "b4", "events": [{"id": "e7", "do": "shot", "on": "case", "size": "whole", "with": "ann"}, {"id": "e8", "do": "say", "who": "ann", "text": "ここで少し待とう。"}] }] }] }
```

<!-- 確かめた版 1-9752d4 -->
