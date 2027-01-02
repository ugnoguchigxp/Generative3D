# 飛行機や特急の座席（背の倒れる横並びの客席）

青灰色のクッションの席が横に三つ並び、間と両端に黒いひじ掛けがある。高い背の上に頭当てが付き、灰色の脚二組で床に立つ。背の裏には暗い小さな画面と、閉じた机、下の物入れがある。乗り物の席で、簡素な絵柄。

- 使える所: JSON の台本
- 別名: 座席、客席、シート、機内の座席、エコノミークラスの席、新幹線の座席、高速バスの座席、リクライニングシート、三人掛けの座席、airplane seat、row of seats
- 向く: 乗客の座る席の列を一列置いて見せる画
- 向かない: 壁に沿う電車の長椅子や向かい合わせのボックス席は `props/carbench`
- 置き方: 部屋の中ほどか後ろに、何列かを `row` で並べる。人が腰かけるのは列のまんなかに一人
- 値: `across` は1〜4席、値 table は背の机（なし・閉じる・開く）、`cover` は張り地
- 撮り方: 斜め前は三席が見分けられ、後ろからは画面と物入れが見える。真横は三席が重なる

客室の台本。このまま動く。

```json
{ "format": 2, "title": "機内の席", "seed": 1,
  "stages": {"place": {"name": "客室", "like": "room", "set": {"laid": 2, "things": [
        {"id": "seats", "prop": "rowseat", "at": {"in": "middle"}, "row": {"across": 1, "deep": 2}}],
      "spots": [{"id": "left", "means": "話す人の所", "at": {"in": "left"}, "faces": {"to": "right"}},
        {"id": "right", "means": "聞く人の所", "at": {"in": "right"}, "faces": {"to": "left"}}]}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "客室", "stage": "place", "time": "day", "seen": "as-film", "faced": true,
    "begins": {"at": {"ann": "left", "ben": "right"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e0", "do": "shot", "shot": "wide"}, {"id": "e1", "do": "say", "who": "ann", "text": "窓ぎわの席が空いています。"}]}]}] }
```

<!-- 確かめた版 1-cf9e98 -->
