# 酒樽に口を入れる大蛇の首（ヤマタノオロチ）

緑の体に淡い色の腹、白い角と赤い大きな目の大蛇の首が、木の門と竹の垣をくぐって酒樽に口を入れる。高さ約1.4 m、奥行き約1.7 m。日本神話の八つの首の大蛇の、首の一つ。

- 使える所: JSON の台本
- 別名: 大蛇、ヤマタノオロチ、八岐大蛇、オロチ、蛇、龍、竜、ドラゴン、怪物、蛇の首、酒を飲む蛇、神話の怪物、日本神話、Orochi、serpent、dragon
- 向く: 旅の男が、滝つぼの草地で酒を飲む大蛇の首を見つける場面。値を替えて、眠った首や斬られた後の首を見せる画
- 向かない: 首が動いて酒を飲んだり、人に襲いかかったりする場面（動かない）
- 置き方: `stages/waterfall-basin` の `pool-shore`（ほかに `pool-side` などの水辺）、人は `fall-path`。人は首の真後ろに立てない
- 撮り方: 舞台全体の引きでは小さい。首を狙った全身の寄りは、この置き方では後ろ側（back）を指定すると顔が映る
- 近い物: `props/neck` は、門と樽の無い寝首で、斬ると頭が落ちる。`props/tail` は大蛇の尾

| `does` | 姿 |
| --- | --- |
| `drinks`（初め） | 目を開け、酒樽に口を入れる |
| `sleeps` | 目を閉じ、倒れた空の樽の横で舌を出して寝る |
| `slain` | 切り離された頭が転がる。血は無い |

旅の男が滝つぼで大蛇の首を見る台本。このまま動く。

```json
{ "format": 2, "title": "滝つぼの大蛇", "seed": 1,
  "cast": [{"id": "man", "name": "旅の男", "person": {"seed": 1, "sex": 1, "age": 30, "costume": "ancient.shepherd"}}],
  "props": [{"id": "it", "name": "大蛇の首", "prop": "serpent", "values": {"does": "drinks"}}],
  "scenes": [{"id": "s1", "title": "場面", "stage": "waterfall-basin", "time": "day", "seen": "as-film", "begins": {"at": {"man": "fall-path", "it": "pool-shore"}}, "beats": [
    { "id": "b1", "events": [{"id": "e1", "do": "shot", "shot": "wide"},
      {"id": "e2", "do": "wait", "long": "long"}] },
    { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "it", "size": "whole", "from": "back"},
      {"id": "e4", "do": "wait", "long": "long"}] },
    { "id": "b3", "events": [{"id": "e5", "do": "shot", "on": "man", "size": "whole", "with": "it"},
      {"id": "e6", "do": "look", "who": "man", "at": "it"},
      {"id": "e7", "do": "say", "who": "man", "text": "なんて大きな首だ。"}] } ] }] }
```

- 酒を飲んで眠った首にする: `it` の `values` を `{ "does": "sleeps" }` にする

<!-- 確かめた版 1-a6e926 -->
