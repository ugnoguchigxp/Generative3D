# 鎖が外れて垂れ、ガスマスクを掛けた昔の自転車

緑の車体に茶色の鞍の自転車が、後輪のスタンドで立つ。外れた鎖が下に垂れ、ハンドルにガスマスクが掛かっている。
数学者チューリングが花粉の季節にマスクをつけて通ったという話のための形。長さ約1.5 m。

- 使える所: JSON の台本
- 別名: 自転車、じてんしゃ、チャリ、二輪車、乗り物、鎖の外れた自転車、チェーン、故障した自転車、ガスマスク、防毒マスク、花粉症、チューリングの自転車、通勤、bicycle、bike
- 向く: 持ち主が道ばたで、鎖の外れた自転車を見て困る場面。チューリングの通勤の逸話を語る画
- 向かない: 自転車に乗る、こぐ、押して歩く場面（動かず、持てない）
- 置き方: `stages/farmland` の `on-the-path-right` に置き、人は `on-the-path`
- 撮り方: 全身の寄りで人と並ぶ。物を狙う膝までの寄りで、車体全体とマスクが映る
- 近い物: `props/chaincount` は、自転車の鎖と回った数を説明する図

道の上で、人が鎖の外れた自転車を見る台本。このまま動く。

```json
{ "format": 2, "title": "鎖の外れた自転車", "seed": 1,
  "stages": {"michi": {"name": "野の道", "like": "farmland"}},
  "cast": [{"id": "ann", "name": "道子", "person": {"seed": 3, "sex": 0, "age": 30, "costume": "gaslight"}}],
  "props": [{"id": "it", "name": "自転車", "prop": "bicycle"}],
  "scenes": [{ "id": "s1", "title": "鎖の外れた自転車", "stage": "michi", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "on-the-path", "it": "on-the-path-right"}, "faces": {"ann": "it"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "whole", "with": "it"}, {"id": "e2", "do": "say", "who": "ann", "text": "また、鎖が外れてる。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "it", "size": "knees"}, {"id": "e4", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 1-f8f8d7 -->
