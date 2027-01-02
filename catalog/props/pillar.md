# 天井を支える柱（角柱、丸柱、台と頭のある円柱、丸太、H形鋼）

白く塗った細長い四角柱が、床からまっすぐ立つ。丸柱、下と上に飾りのある円柱、H形の鋼の柱などにも替えられる。例は太さ20 cm、高さ2.6 m。面のなめらかな簡素な絵柄。

- 使える所: JSON の台本
- 別名: 柱、支柱、円柱、角柱、丸柱、列柱、大黒柱、鉄骨、H鋼、神殿の柱、朱塗りの柱、pillar、column、post、steel beam
- 向く: 形の違う柱や同じ柱を、何本も並べて立てる画
- 向かない: 段の台座に立つ屋外の記念の塔は `props/monument`
- 置き方: 奥に `row` で何本も並べると列柱になる。屋根や梁は支えない。初めは台と頭のある高さ2.6 mの円柱
- 値: `wide` は太さ（0.12〜0.6 m）、`high` は高さ（1.8〜6.6 m）。`stuff` は白塗り（初め）・石・木・朱・鉄など
- 撮り方: 引きで全体が入る。近い接写は上下が切れ、角柱はただの帯に見える

| 形 `kind` | 姿 |
| --- | --- |
| `square` / `round` | 飾りの無い角柱（初めの値） / 丸柱 |
| `column` | 四角い台と平たい頭を持つ、上が少し細い円柱 |
| `drum` | 丸い石の上に立つ丸い柱で、頭に四角い受け |
| `slender` | 細い柱身の上に、大きく厚い四角の頭 |
| `h-beam` | 底の板に立つ、断面がH形の鋼の柱 |

神殿の台本。このまま動く。

```json
{ "format": 2, "title": "神殿の柱", "seed": 1,
  "stages": {"place": {"name": "神殿", "like": "stone-town", "set": {"laid": 2, "things": [
        {"id": "row", "prop": "pillar", "values": {"kind": "column", "high": 4, "wide": 0.4}, "at": {"in": "back"}, "row": {"across": 5}},
        {"id": "altar", "prop": "table", "values": {"stands": "box"}, "at": {"in": "middle"}}],
      "spots": [{"id": "left", "means": "話す人の所", "at": {"in": "left"}, "faces": {"to": "right"}},
        {"id": "right", "means": "聞く人の所", "at": {"in": "right"}, "faces": {"to": "left"}}]}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "神殿", "stage": "place", "time": "day", "seen": "as-film", "faced": true,
    "begins": {"at": {"ann": "left", "ben": "right"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e0", "do": "shot", "shot": "wide"}, {"id": "e1", "do": "say", "who": "ann", "text": "神々に祈りをささげよう。"}]}]}] }
```

<!-- 確かめた版 1-34499e -->
