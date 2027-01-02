# 食材一つ（レモン・トマト・玉ねぎ・卵を手に持つ）

丸ごとで生の果物や野菜、または卵を一つ。どれも片手に収まる大きさで、値 `kind` で選ぶ。初めはレモン。平塗りの簡素な絵柄。

- 使える所: JSON の台本
- 別名: 食材、食料品、野菜、果物、レモン、檸檬、トマト、玉ねぎ、たまねぎ、タマネギ、卵、たまご、玉子、生卵、lemon、tomato、onion、egg、groceries
- 向く: 台所で、人が食材を相手に見せて手渡し、受け取った人が食卓に置く場面
- 向かない: 切る、かじる、割る場面。かじるなら `props/apple` か `props/carrot`
- 向かない: かごや袋から取り出す、料理する場面。盛ったかごごと運ぶなら `props/basket`
- 置き方: `stages/kitchen` で持つ人は `dining`、置く所は `table-middle`。持つ、見せる、渡す、置くができる
- 撮り方: 手の中では指に半分隠れる。胸までの寄りで顔と一緒に見せ、置いた後に物を高く（`high`）接写すると形が出る
- 近い物: 冷蔵庫に食べ物が入った場面は `props/fridge`

| `kind` | 姿 |
| --- | --- |
| `lemon`（初め） | レモン。黄色で先がとがる |
| `tomato` | トマト。赤く、緑のへたが付く |
| `onion` | 玉ねぎ（たまねぎ）。茶色の皮で、先がとがる |
| `egg` | 卵（たまご）。白に近い薄茶色の殻 |

台所で、レモンを見せて手渡し、受け取った人が食卓に置く台本。このまま動く。

```json
{ "format": 2, "title": "レモンを渡す", "seed": 1,
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 35, "costume": "today.everyday"}}],
  "props": [{"id": "lemon", "name": "レモン", "prop": "groceries"}],
  "scenes": [{ "id": "s1", "title": "レモンを渡す", "stage": "kitchen", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "dining", "ben": "dining-beside", "lemon": "ann"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "chest"}, {"id": "e2", "do": "use", "who": "ann", "what": "lemon", "how": "show", "on": "ben"}, {"id": "e3", "do": "say", "who": "ann", "text": "いいレモンです。"}]},
      {"id": "b2", "events": [{"id": "e4", "do": "shot", "on": "ann", "size": "knees", "with": "ben"}, {"id": "e5", "do": "give", "who": "ann", "what": "lemon", "to": "ben"}]},
      {"id": "b3", "events": [{"id": "e6", "do": "shot", "on": "ben", "size": "knees"}, {"id": "e7", "do": "putDown", "who": "ben", "what": "lemon", "at": "table-middle"}]},
      {"id": "b4", "events": [{"id": "e8", "do": "shot", "on": "lemon", "size": "close", "height": "high"}, {"id": "e9", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 1-c3fd5f -->
