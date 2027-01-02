# 歩道に置く植木鉢と木製プランター

赤茶色の素焼きの鉢から細い幹が一本立ち、濃い緑の葉が丸くまとまる。灰色の石鉢や横長の木箱に替えられ、白い花や茂みも選べる。近くでは葉の一枚一枚が角ばって見える。

- 使える所: JSON の台本
- 別名: 鉢植え、植木、植栽、鉢花、花鉢、観葉植物、低木、園芸、街路の緑、植木箱、鉢植えの木、プランター、planter、flowerpot、potted plant、topiary、bush
- 向く: 歩道に鉢を並べ、通り過ぎる旅行者の進み具合を見せる。玄関先に置く丸鉢の上から土と葉を見下ろす。
- 向かない: つぼみと開いた花を一輪ずつ見比べる画には `things/lotus`。
- 置き方: 床や地面に置く。花屋なら `kind` と `plant` を変えて、いくつも並べる

| 選ぶ所 | 見た目 |
| --- | --- |
| 器 `kind` | `clay` は素焼きの丸鉢、`stone` は石の鉢、`trough` は脚のある木の長鉢。 |
| 植物 `plant` | `box` は丸く刈った木、`flowers` は小花、`bush` は茂み。 |

花屋の台本。このまま動く。

```json
{ "format": 2, "title": "花屋の鉢植え", "seed": 1,
  "stages": {"place": {"name": "花屋", "like": "room", "set": {"laid": 2, "things": [
        {"id": "pots", "prop": "planter", "values": {"plant": "flowers"}, "at": {"in": "back"}, "row": {"across": 3}},
        {"id": "counter", "prop": "table", "values": {"stands": "box", "wide": 1.2}, "at": {"in": "middle"}}],
      "spots": [{"id": "left", "means": "話す人の所", "at": {"in": "left"}, "faces": {"to": "right"}},
        {"id": "right", "means": "聞く人の所", "at": {"in": "right"}, "faces": {"to": "left"}}]}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "花屋", "stage": "place", "time": "day", "seen": "as-film", "faced": true,
    "begins": {"at": {"ann": "left", "ben": "right"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e0", "do": "shot", "shot": "wide"}, {"id": "e1", "do": "say", "who": "ann", "text": "白い花をください。"}]}]}] }
```

<!-- 確かめた版 1-4e1720 -->
