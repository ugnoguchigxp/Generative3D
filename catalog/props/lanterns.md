# 綱に並んだ赤い提灯（祭りや居酒屋の前）

二本の柱の間に綱を張り、赤とだいだいの紙の提灯が並んで下がる。初めは四つ、柱の高さは2.5 m。
共用の江戸の町の提灯を使った、簡素な絵柄。

- 使える所: JSON の台本
- 別名: 提灯、ちょうちん、赤提灯、祭り提灯、提灯の列、お祭りの飾り、縁日、夜店、盆踊り、居酒屋の提灯、lanterns、festival lanterns
- 向く: 祭り、縁日の屋台、居酒屋の前、夜の通り
- 向かない: 部屋の天井の明かりは `stages/room` の値 `lamps`
- 置き方: 屋外の奥か横に置く。人は下を通れる高さ。部屋では高い部屋の奥の壁ぎわ
- 撮り方: 引きの絵で、人の頭の上に並ぶ
- 注意: 周りを照らす光は出さない
- 近い物: 字の入った横断幕は `props/hanging` の `banner`

| 値 | 姿 |
| --- | --- |
| `many` | 提灯の数（二〜六） |
| `high` | 柱の高さ |

祭りの台本。このまま動く。

```json
{ "format": 2, "title": "祭りの夜", "seed": 1,
  "stages": {"place": {"name": "祭りの広場", "like": "festival-square", "set": {"laid": 2, "things": [
        {"id": "row", "prop": "lanterns", "values": {"many": 6}, "at": {"in": "back"}},
        {"id": "stall", "prop": "table", "values": {"wide": 1.8}, "at": {"in": "middle"}}],
      "spots": [{"id": "left", "means": "話す人の所", "at": {"in": "left"}, "faces": {"to": "right"}},
        {"id": "right", "means": "聞く人の所", "at": {"in": "right"}, "faces": {"to": "left"}}]}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "祭りの広場", "stage": "place", "time": "night", "seen": "as-film", "faced": true,
    "begins": {"at": {"ann": "left", "ben": "right"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e0", "do": "shot", "shot": "wide"}, {"id": "e1", "do": "say", "who": "ann", "text": "にぎやかなお祭りですね。"}]}]}] }
```

<!-- 確かめた版 1-80b3a2 -->
