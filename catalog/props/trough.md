# 馬の水飲み桶（水を張った横長の木の桶）

茶色い板で組んだ横長の桶に、薄い水色の水が張ってある。側板は上へ開くように傾き、両端の板が地面に着いて胴は少し浮く。馬が水を飲むための物。

- 使える所: JSON の台本
- 別名: 水桶、飼い葉桶、まぐさ桶、水槽、水ためおけ、水飲み場、木の槽、かいばおけ、牧場の桶、馬小屋の桶、trough、water trough、manger
- 向く: 牧場や道端に、馬の水飲み場を置く画
- 向かない: 抱えて運ぶ水がめは `props/waterjar`
- 置き方: 家や柵の前の地面に置く
- 値: `wide` は長さ
- 撮り方: 水面は斜め上か真上から見える。前や横の低い目からは板に隠れる

西部の町の台本。このまま動く。

```json
{ "format": 2, "title": "馬の水飲み場", "seed": 1,
  "stages": {"place": {"name": "西部の町", "like": "log-yard", "set": {"laid": 2, "things": [
        {"id": "water", "prop": "trough", "at": {"in": "back"}},
        {"id": "bale", "prop": "oldstore", "at": {"in": "back-left"}}],
      "spots": [{"id": "left", "means": "話す人の所", "at": {"in": "left"}, "faces": {"to": "right"}},
        {"id": "right", "means": "聞く人の所", "at": {"in": "right"}, "faces": {"to": "left"}}]}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "西部の町", "stage": "place", "time": "day", "seen": "as-film", "faced": true,
    "begins": {"at": {"ann": "left", "ben": "right"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e0", "do": "shot", "shot": "wide"}, {"id": "e1", "do": "say", "who": "ann", "text": "馬に水をやっておいたよ。"}]}]}] }
```

<!-- 確かめた版 1-020cde -->
