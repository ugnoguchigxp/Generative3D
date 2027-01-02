# 工房や工事の物（作業台、工具箱、台車、うま、足場、ホース）

直しかけの物が載った長い作業台、赤い工具箱、低い台車、板を渡した台、車輪の付いた足場、巻いたホースから、一つを選ぶ。
共用の部品を並べた、簡素な絵柄。

- 使える所: JSON の台本
- 別名: 作業台、工作台、工具箱、道具箱、台車、手押し車、うま、馬（作業台の脚）、架台、足場、はしご、ホース、ガレージ、整備工場、修理工場、工事現場、町工場、workbench、toolbox、cart、scaffold、garage
- 向く: 自動車の整備場、町工場、工房、舞台裏、工事の場所
- 向かない: 手に持つ工具は `props/hammer` など
- 置き方: 作業台は部屋の中ほどか奥、工具箱と台車はその横。足場は高さ3.2 mなので、屋外か高い部屋の奥
- 撮り方: 引きの絵で、作業台の上の物まで分かる
- 近い物: 工具の並ぶ棚は `props/shelves` の `tools`、壁の工具は `props/wallthing` の `tools`

| 値 `kind` | 姿 |
| --- | --- |
| `workbench`（初め） | 直しかけの物の載った作業台 |
| `toolbox`・`trolley` | 大きな工具箱、低い台車 |
| `trestles`・`scaffold` | 板を渡した台、はしごの付いた足場 |
| `hoses` | 巻いて重ねたホース |

整備場の台本。このまま動く。

```json
{ "format": 2, "title": "整備場", "seed": 1,
  "stages": {"place": {"name": "自動車の整備場", "like": "room", "values": {"style": "garage"}, "set": {"laid": 2, "things": [
        {"id": "bench", "prop": "worksite", "at": {"in": "back"}},
        {"id": "box", "prop": "worksite", "values": {"kind": "toolbox"}, "at": {"in": "left"}},
        {"id": "tools", "prop": "shelves", "values": {"holds": "tools", "many": 1}, "at": {"in": "back-right"}}],
      "spots": [{"id": "left", "means": "話す人の所", "at": {"in": "left"}, "faces": {"to": "right"}},
        {"id": "right", "means": "聞く人の所", "at": {"in": "right"}, "faces": {"to": "left"}}]}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "自動車の整備場", "stage": "place", "time": "day", "seen": "as-film", "faced": true,
    "begins": {"at": {"ann": "left", "ben": "right"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e0", "do": "shot", "shot": "wide"}, {"id": "e1", "do": "say", "who": "ann", "text": "明日までに直しておきます。"}]}]}] }
```

<!-- 確かめた版 1-512014 -->
