# 品の並ぶ棚（店の棚、食器棚、薬びんの棚、道具棚、忘れ物の棚）

木の棚が壁ぎわに立ち、段ごとに品が並ぶ。初めは二台で、袋や箱や缶の並ぶ店の棚。上に、字の書いた小さな板を載せられる。
品は共用の小物を並べた、簡素な絵柄。

- 使える所: JSON の台本
- 別名: 商品棚、陳列棚、店の棚、売り場、食器棚、戸棚、薬棚、薬品棚、薬びん、工具棚、靴棚、靴箱、下駄箱、おもちゃの棚、絵本の棚、絵本棚、書類棚、ファイル棚、忘れ物、遺失物、駄菓子、雑貨、display shelf、shop shelf、cupboard
- 向く: 店、台所、薬屋、魔女の家、工房、靴屋、おもちゃ屋、忘れ物の窓口など、並ぶ品で場所が分かる所
- 向かない: 本だけの大きな書架は `props/bookcase`。品を手に取る場面では、その品を `props` に別に出す
- 置き方: 奥か横の壁ぎわに置く。一台の幅は0.8 mで、`many` は一〜三台。人の前には置かない
- 撮り方: 引きの絵で、並ぶ品の色と形が分かる
- 近い物: 壁に掛かる小さな棚は `props/wallthing` の `cupboard`

| 値 `holds` | 並ぶ品 |
| --- | --- |
| `goods`（初め） | 袋、箱、缶、びん |
| `books`・`picture-books` | 本、表紙の見える絵本 |
| `dishes`・`crocks` | 皿と茶わん、昔の土のつぼ |
| `bottles` | 薬やまじないのびん |
| `tools`・`files` | 工具と缶、書類の箱 |
| `shoes`・`toys`・`lost` | 靴、おもちゃ、忘れ物 |
| `nothing` | 空の棚 |

`wood` は棚の木の色か、白、鋼。`words` は上の板の字。

忘れ物の窓口の台本。このまま動く。

```json
{ "format": 2, "title": "忘れ物の窓口", "seed": 1,
  "stages": {"place": {"name": "忘れ物の窓口", "like": "room", "set": {"laid": 2, "things": [
        {"id": "lost", "prop": "shelves", "values": {"holds": "lost", "many": 3, "words": "忘れ物"}, "at": {"in": "back"}},
        {"id": "counter", "prop": "table", "values": {"stands": "box", "wide": 1.8}, "at": {"in": "middle"}}],
      "spots": [{"id": "left", "means": "話す人の所", "at": {"in": "left"}, "faces": {"to": "right"}},
        {"id": "right", "means": "聞く人の所", "at": {"in": "right"}, "faces": {"to": "left"}}]}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "忘れ物の窓口", "stage": "place", "time": "day", "seen": "as-film", "faced": true,
    "begins": {"at": {"ann": "left", "ben": "right"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e0", "do": "shot", "shot": "wide"}, {"id": "e1", "do": "say", "who": "ann", "text": "黒い傘を忘れたのですが。"}]}]}] }
```

<!-- 確かめた版 1-b0d486 -->
