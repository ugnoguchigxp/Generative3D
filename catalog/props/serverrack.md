# サーバーラック（機器とケーブルの詰まった黒い棚、60年代のテープ装置にもなる）

黒い背の高い箱の中に、通気口やつまみの並ぶ機器が何段も積まれ、色とりどりのケーブルが垂れる。縁に細い青い光が走る。例は三台並びで、高さ2 m。計算機室の機械で、簡素な絵柄。

- 使える所: JSON の台本
- 別名: サーバー、ラックサーバー、サーバールーム、データセンター、計算機室、通信機器の棚、大型コンピュータ、磁気テープ装置、server rack、data center、mainframe
- 向く: 計算機室の機械を何台も並べて見せる画
- 向かない: 机の上に置くパソコンの画面は `props/monitor`
- 置き方: 壁ぎわ（奥や左右）に置く。高さ2 mなので、人の前には置かない
- 値: `kind` は壁のある箱・開いた枠・60年代のガラス越しに二つのテープリールがある装置
- 値: `many` は台数（1〜6）、`holds` は中の機器の種類
- 撮り方: front と斜め前で機器とケーブルが見える。後ろは通気の格子、真横は黒い板だけになる

計算機室の台本。このまま動く。

```json
{ "format": 2, "title": "計算機室", "seed": 1,
  "stages": {"place": {"name": "計算機室", "like": "room", "set": {"laid": 2, "things": [
        {"id": "rack", "prop": "serverrack", "values": {"many": 4}, "at": {"in": "back"}},
        {"id": "desk", "prop": "table", "at": {"in": "middle"}}],
      "spots": [{"id": "left", "means": "話す人の所", "at": {"in": "left"}, "faces": {"to": "right"}},
        {"id": "right", "means": "聞く人の所", "at": {"in": "right"}, "faces": {"to": "left"}}]}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "計算機室", "stage": "place", "time": "day", "seen": "as-film", "faced": true,
    "begins": {"at": {"ann": "left", "ben": "right"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e0", "do": "shot", "shot": "wide"}, {"id": "e1", "do": "say", "who": "ann", "text": "機械が全部止まっています。"}]}]}] }
```

<!-- 確かめた版 1-20feec -->
