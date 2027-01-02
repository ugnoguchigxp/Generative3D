# わらで包み、縄でしばった米俵

わらの太い筒。両はしに丸いわらのふた、胴に縄が何本も回り、ふたの上で縄が十文字に交わる。長さは大人の腕ほど。数を増やすと、横に並んで三角に積み上がる。

- 使える所: JSON の台本
- 別名: 俵、米、たわら、年貢、荷物、穀物、わら、rice bale、straw bag、sack of rice
- 向く: 米を運ぶ、納める、蔵に積む画。店先や船着き場に荷を積む画
- 向かない: 口の開く袋、こぼれる米つぶ（中身は無い）。牧草の四角い束
- 置き方: 壁ぎわや蔵の奥に置く。`many` で積む数を変える
- 注意: 積んだ俵は全部で一つの形なので、一つずつは動かせない。動かす分は、`many` を1にして別に置く
- 近い物: `things/cargoboat` は、値 `load` で初めから米俵を積んでいる

商家の蔵の台本。このまま動く。

```json
{ "format": 2, "title": "米俵の蔵", "seed": 1,
  "stages": {"place": {"name": "商家の蔵", "like": "room", "values": {"style": "japanese"}, "set": {"laid": 2, "things": [
        {"id": "bales", "prop": "ricebale", "values": {"many": 6}, "at": {"in": "back"}},
        {"id": "pails", "prop": "oldstore", "values": {"kind": "pails"}, "at": {"in": "back-left"}}],
      "spots": [{"id": "left", "means": "話す人の所", "at": {"in": "left"}, "faces": {"to": "right"}},
        {"id": "right", "means": "聞く人の所", "at": {"in": "right"}, "faces": {"to": "left"}}]}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "商家の蔵", "stage": "place", "time": "day", "seen": "as-film", "faced": true,
    "begins": {"at": {"ann": "left", "ben": "right"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e0", "do": "shot", "shot": "wide"}, {"id": "e1", "do": "say", "who": "ann", "text": "今年の米が全部入りました。"}]}]}] }
```

<!-- 確かめた版 1-0959ea -->
