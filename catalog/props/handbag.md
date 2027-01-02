# 手提げバッグ（片手に提げる茶色いかばん）

いまの時代の、茶色い革の手提げかばん。上に二本の持ち手があり、下げた片手に提げて歩く。口は閉じたまま。平塗りの簡素な絵柄。

- 使える所: JSON の台本
- 別名: 手提げ、手提げかばん、ハンドバッグ、バッグ、かばん、鞄、トートバッグ、handbag、bag、purse
- 向く: 町で、人がかばんを提げて歩き、相手に預け、受け取った人が足元に置く場面
- 向かない: かばんを開ける、物を出し入れする場面。開けて中を見せるなら `props/chest`
- 向かない: 書類かばんは `props/briefcase`、旅行のスーツケースは `props/suitcase`
- 置き方: `stages/shopping-street` で、持つ人は `left-side` から `mid-street` へ歩き、相手は `mid-street-beside`
- 撮り方: 歩く姿は全身。置いた後は物を高く（`high`）胸までの寄りで、持ち手と胴が入る

商店街で、かばんを提げて来た人が相手に預け、受け取った人が足元に置く台本。このまま動く。

```json
{ "format": 2, "title": "かばんを預ける", "seed": 1,
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 35, "costume": "today.everyday"}}],
  "props": [{"id": "bag", "name": "手提げバッグ", "prop": "handbag"}],
  "scenes": [{ "id": "s1", "title": "かばんを預ける", "stage": "shopping-street", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "left-side", "ben": "mid-street-beside", "bag": "ann"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "whole"}, {"id": "e2", "do": "walk", "who": "ann", "to": "mid-street"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "size": "knees", "with": "ben"}, {"id": "e4", "do": "give", "who": "ann", "what": "bag", "to": "ben"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ben", "size": "whole", "height": "high"}, {"id": "e6", "do": "putDown", "who": "ben", "what": "bag"}]},
      {"id": "b4", "events": [{"id": "e7", "do": "shot", "on": "bag", "size": "chest", "height": "high"}, {"id": "e8", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 1-a32b0f -->
