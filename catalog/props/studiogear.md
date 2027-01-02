# 写真館と放送スタジオの機材（蛇腹の写真機、テレビカメラ、照明）

木の三脚に載った、黒い布の付いた蛇腹の写真機。放送用の大きなカメラと、スタンドに立つ照明にも替えられる。
面の平らな簡素な絵柄。

- 使える所: JSON の台本
- 別名: 写真機、カメラ、大判カメラ、蛇腹のカメラ、暗箱、三脚、写真館、テレビカメラ、放送用カメラ、撮影機材、スタジオ照明、ライト、ストロボ、studio camera、view camera、tripod、TV camera、studio light
- 向く: 昔の写真館、放送スタジオ、撮影の現場
- 向かない: 手に持って写すカメラ
- 置き方: 部屋の前か横に置き、`faces` で写される人へ向ける。高さは1.6 mほどなので、人の真ん前は避ける
- 撮り方: 斜めから見ると、レンズと三脚が分かる
- 注意: 照明は光を出さない
- 近い物: 背景の白い幕は `props/clothscreen`

| 値 `kind` | 姿 |
| --- | --- |
| `old-camera`（初め） | 木の三脚に載った蛇腹の写真機。1850年ごろから1930年ごろ |
| `tv-camera` | 台に載った放送用のカメラ |
| `light` | スタンドに立つ四角い照明 |

写真館の台本。このまま動く。

```json
{ "format": 2, "title": "昔の写真館", "seed": 1,
  "stages": {"place": {"name": "写真館", "like": "room", "values": {"style": "western"}, "set": {"laid": 2, "things": [
        {"id": "camera", "prop": "studiogear", "at": {"in": "front-left"}, "faces": "right"},
        {"id": "back", "prop": "curtain", "values": {"wide": 2.4}, "at": {"in": "back"}}],
      "spots": [{"id": "left", "means": "話す人の所", "at": {"in": "left"}, "faces": {"to": "right"}},
        {"id": "right", "means": "聞く人の所", "at": {"in": "right"}, "faces": {"to": "left"}}]}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "写真館", "stage": "place", "time": "day", "seen": "as-film", "faced": true,
    "begins": {"at": {"ann": "left", "ben": "right"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e0", "do": "shot", "shot": "wide"}, {"id": "e1", "do": "say", "who": "ann", "text": "では、こちらを向いてください。"}]}]}] }
```

<!-- 確かめた版 1-09bd47 -->
