# 公園や通りのごみ箱（木の板を巻いた丸いくずかご）

高さ86 cm、直径46 cmの円筒の屑入れ。明るい茶色の細い板を縦にぐるりと並べ、上の口の輪と下の脚元は黒い鉄。上は開いている。簡素な絵柄。

- 使える所: JSON の台本
- 別名: ゴミ箱、屑かご、くずかご、くず入れ、ダストボックス、屋外ごみ箱、公園のごみ箱、屑入れ、ドラム缶型のごみ箱、trash can、rubbish bin、litter bin、garbage can
- 向く: 公園の道や町の通りの脇に立てておく画
- 向かない: 部品が降ってたまる、中身の山を見せる画は `props/capbin`
- 置き方: ベンチや店の横に置く。床にそのまま立つ
- 値: `kind` は laths（木の板を巻く）、iron（塗った鉄）、drum（飾りの無い筒）。`high` と `wide` で大きさを変える
- 撮り方: front の引きで全体が入る。接写は口と底が切れて、板だけが大きく映る

海辺の町の台本。このまま動く。

```json
{ "format": 2, "title": "ベンチとごみ箱", "seed": 1,
  "stages": {"place": {"name": "海辺の町", "like": "seaside-town", "set": {"laid": 2, "things": [
        {"id": "bench", "prop": "bench", "at": {"in": "back"}},
        {"id": "bin", "prop": "bin", "at": {"of": "bench", "side": "left"}}],
      "spots": [{"id": "left", "means": "話す人の所", "at": {"in": "left"}, "faces": {"to": "right"}},
        {"id": "right", "means": "聞く人の所", "at": {"in": "right"}, "faces": {"to": "left"}}]}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "海辺の町", "stage": "place", "time": "day", "seen": "as-film", "faced": true,
    "begins": {"at": {"ann": "left", "ben": "right"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e0", "do": "shot", "shot": "wide"}, {"id": "e1", "do": "say", "who": "ann", "text": "ごみ箱は、あのベンチの横です。"}]}]}] }
```

<!-- 確かめた版 1-097ef4 -->
