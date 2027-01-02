# 屋外の木のベンチ（背もたれ付きの長椅子、鉄の脚）

明るい茶色の細長い板を並べた座面に、2枚の板の背もたれが後ろへ傾いて付く。脚と背の支えは黒い鉄。幅1.7 mで、面の平らな簡素な絵柄。

- 使える所: JSON の台本
- 別名: 公園のベンチ、屋外ベンチ、木のベンチ、長いす、背もたれ付きベンチ、板張りのベンチ、街路の椅子、庭のベンチ、石のベンチ、bench、park bench
- 向く: 公園、広場、海辺、バスの停留所。一人が腰かけて話す場面
- 向かない: 部屋の中の木の長椅子は `props/settle`
- 置き方: 屋外の地面か、広い部屋に置く。人が腰かけるのは、まんなかに一人
- 値: `frame` は鉄・木・石、`back` を0にすると背が無い。幅は `wide`（1〜2.6 m）
- 撮り方: 斜め前と front の引きで全体が入り、背の板と脚が分かる。真横からは細く見える

海辺の町の台本。このまま動く。

```json
{ "format": 2, "title": "海辺のベンチ", "seed": 1,
  "stages": {"place": {"name": "海辺の町", "like": "seaside-town", "set": {"laid": 2, "things": [
        {"id": "bench", "prop": "bench", "at": {"in": "back"}},
        {"id": "bin", "prop": "bin", "at": {"of": "bench", "side": "left"}}],
      "spots": [{"id": "left", "means": "話す人の所", "at": {"in": "left"}, "faces": {"to": "right"}},
        {"id": "right", "means": "聞く人の所", "at": {"in": "right"}, "faces": {"to": "left"}}]}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "海辺の町", "stage": "place", "time": "day", "seen": "as-film", "faced": true,
    "begins": {"at": {"ann": "left", "ben": "right"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e0", "do": "shot", "shot": "wide"}, {"id": "e1", "do": "say", "who": "ann", "text": "ここで少し休みましょう。"}]}]}] }
```

<!-- 確かめた版 1-17b52e -->
