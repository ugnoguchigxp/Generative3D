# 机の上の電気スタンド（緑のかさの読書灯・首の曲がった丸がさ）

丸い真鍮色の台から細い柱が立ち、緑の横長のかまぼこ形のかさが載る高さ40 cmの卓上灯。値で、曲がった腕の先に丸いかさを下げる形になる。
面の平らな簡素な絵柄。

- 使える所: JSON の台本
- 別名: 電気スタンド、スタンドライト、卓上ランプ、デスクランプ、読書灯、机の灯り、バンカーズランプ、緑のランプ、勉強机の明かり、書斎の照明、desk lamp、banker's lamp、reading lamp
- 向く: 書斎や研究室の書き物机の上に、灯りの道具として立てる画
- 向かない: 火のともる昔のランプは `props/oillamp`
- 置き方: 机（`props/table`）の上に立てる。丸いかさは腕の向きに出る
- 注意: 周りを照らす光は出さない
- 近い物: 台に立てる火の灯りは `props/lampstand`

| 値 | 姿 |
| --- | --- |
| `kind` が `banker`（初め） | まっすぐな柱に、横長の緑のかさ |
| `kind` が `bell` | 弓なりに曲がった腕の先に、丸いかさ |

色の値: `shade` を `enamel` にすると白いかさになる。

書斎の台本。このまま動く。

```json
{ "format": 2, "title": "書斎の電気スタンド", "seed": 1,
  "stages": {"place": {"name": "書斎", "like": "room", "set": {"laid": 2, "things": [
        {"id": "desk", "prop": "table", "values": {"wide": 1.4}, "at": {"in": "middle"}},
        {"id": "lamp", "prop": "desklamp", "at": {"on": "desk"}},
        {"id": "books", "prop": "bookcase", "at": {"in": "back-left"}}],
      "spots": [{"id": "left", "means": "話す人の所", "at": {"in": "left"}, "faces": {"to": "right"}},
        {"id": "right", "means": "聞く人の所", "at": {"in": "right"}, "faces": {"to": "left"}}]}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "書斎", "stage": "place", "time": "day", "seen": "as-film", "faced": true,
    "begins": {"at": {"ann": "left", "ben": "right"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e0", "do": "shot", "shot": "wide"}, {"id": "e1", "do": "say", "who": "ann", "text": "この机で、毎晩書いています。"}]}]}] }
```

<!-- 確かめた版 1-e59ed2 -->
