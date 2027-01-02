# 電車の長椅子（クッションの付いた車内の席、ロングシート）

青灰色の座面と背もたれが三つずつ並ぶ横長の席で、下は横に細い溝のある灰色の箱。背の後ろは平らな板。簡素な絵柄の、電車の席。幅1.38 m。

- 使える所: JSON の台本
- 別名: 電車の椅子、電車のシート、ロングシート、車内の座席、通勤電車の席、列車の腰掛け、車両のベンチ、三人掛け、鉄道、地下鉄の座席、train seat、bench seat
- 向く: 電車の車内で、壁に沿う席を置く画
- 向かない: 公園や道ばたに置く木のベンチは `props/bench`
- 置き方: 長い席は壁ぎわに置き、`faces` で部屋の内へ向ける。短い席を二つ向かい合わせると、汽車の席になる。人が腰かけるのは、まんなかに一人
- 値: `ends` は両端の形。`wide` は長さ（0.5〜4.6 m）で、一人分が0.46 m
- 撮り方: 斜め前の引きで座面、背、下の箱が分かる。真後ろは灰色の板と箱だけ。斜め前の接写は下が切れる

| 値 `ends` | 両端 |
| --- | --- |
| `none` | 何も無い |
| `pipe` | 上で曲がる金属のパイプ |
| board | 背より高い白い板 |
| `glass` | 低い板の上に透明な板とパイプ |
| `arms` | 低い肘掛け |

電車の中の台本。このまま動く。

```json
{ "format": 2, "title": "電車の席", "seed": 1,
  "stages": {"place": {"name": "電車の中", "like": "room", "set": {"laid": 2, "things": [
        {"id": "seat", "prop": "carbench", "values": {"wide": 2.3}, "at": {"in": "back"}},
        {"id": "lost", "prop": "shelves", "values": {"many": 1, "holds": "lost"}, "at": {"in": "back-right"}}],
      "spots": [{"id": "left", "means": "話す人の所", "at": {"in": "left"}, "faces": {"to": "right"}},
        {"id": "right", "means": "聞く人の所", "at": {"in": "right"}, "faces": {"to": "left"}}]}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "電車の中", "stage": "place", "time": "day", "seen": "as-film", "faced": true,
    "begins": {"at": {"ann": "left", "ben": "right"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e0", "do": "shot", "shot": "wide"}, {"id": "e1", "do": "say", "who": "ann", "text": "次の駅で降ります。"}]}]}] }
```

<!-- 確かめた版 1-f3e7a1 -->
