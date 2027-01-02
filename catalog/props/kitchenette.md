# 今の台所の設備（流し台とこんろの列、冷蔵庫、食器棚、ワゴン）

流し、こんろ、戸棚、換気のフードが一列に並ぶ、壁ぎわの台所。なべとやかんが載る。冷蔵庫だけ、食器棚だけ、茶道具のワゴンだけにもできる。
共用の台所の部品を並べた、簡素な絵柄。

- 使える所: JSON の台本
- 別名: キッチン、台所、流し、流し台、シンク、コンロ、ガス台、ガスこんろ、換気扇、システムキッチン、家の冷蔵庫、食器棚、カップボード、ワゴン、配膳台、給湯室、厨房、kitchen、sink、stove、fridge、refrigerator、trolley
- 向く: 家の台所、給湯室、店の厨房、共同の家の居間
- 向かない: 火をつけたり扉を開けたりする場面は、舞台 `stages/kitchen`。昔のかまどのある家は `stages/old-house`
- 置き方: 奥の壁ぎわに置く。列は幅1.8 m。冷蔵庫はその横に並べる
- 撮り方: 引きの絵で、列の全体とフードが入る
- 近い物: 皿の並ぶ開いた棚は `props/shelves`

| 値 `kind` | 姿 |
| --- | --- |
| `line`（初め） | 流し、こんろ、戸棚、フードの列 |
| `fridge` | 冷蔵庫 |
| `cupboard` | ガラス戸の食器棚 |
| `wagon` | 茶道具の載ったワゴン |

台所の台本。このまま動く。

```json
{ "format": 2, "title": "台所", "seed": 1,
  "stages": {"place": {"name": "台所", "like": "room", "set": {"laid": 2, "things": [
        {"id": "line", "prop": "kitchenette", "at": {"in": "back"}},
        {"id": "fridge", "prop": "kitchenette", "values": {"kind": "fridge"}, "at": {"of": "line", "side": "right"}},
        {"id": "table", "prop": "table", "at": {"in": "middle"}}],
      "spots": [{"id": "left", "means": "話す人の所", "at": {"in": "left"}, "faces": {"to": "right"}},
        {"id": "right", "means": "聞く人の所", "at": {"in": "right"}, "faces": {"to": "left"}}]}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "台所", "stage": "place", "time": "day", "seen": "as-film", "faced": true,
    "begins": {"at": {"ann": "left", "ben": "right"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e0", "do": "shot", "shot": "wide"}, {"id": "e1", "do": "say", "who": "ann", "text": "お湯がわきましたよ。"}]}]}] }
```

<!-- 確かめた版 1-1baa39 -->
