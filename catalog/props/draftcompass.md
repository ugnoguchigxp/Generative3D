# 作図コンパス・両針のディバイダー・比例コンパス

金色の脚が円い留めねじを中心に左右に開く。作図用は片側が茶色の描画軸で、もう一方が銀色の針。ルネサンスの工房を想定した意匠。

- 使える所: JSON の台本
- 別名: 製図用コンパス、作図道具、測定器、寸法取り、幾何学、製図器、両脚器、drawing compass、dividers、proportional compass
- 向く: 製図工の机でコンパスの脚を開く場面、図面から寸法を写すためにディバイダーの針の間隔を見せる場面、比例コンパスの長短の脚を見比べる場面
- 向かない: 紙に円弧を描き残す場面。描き終えた橋の図なら `props/artbox`
- 置き方: `stages/room` の木の机の `table-middle` に置き、人は `behind-table`
- 撮り方: 机の上を高い位置から接写すると、針の間隔とねじが見える
- 開き方: `spread` は初めの開き角（5〜84度）。机に置き、ひとりでに開く出来事で84度まで開く。手で開く動きは付かない

| `kind` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `compass` | 作図コンパス | 円を描く道具、製図コンパス | 片脚が針で、もう片脚は茶色の軸に黒い先 |
| `dividers` | 両針器 | ディバイダー、寸法を写す道具 | 両方の脚に銀色の針 |
| `proportional` | 比例コンパス | 比例測定器、比例両脚器 | ねじの両側に長短の脚。`ratio` は長い側と短い側の幅の比（1.25〜4） |

製図台の上で作図コンパスが開く台本。このまま動く。

```json
{ "format": 2, "title": "両脚を開く", "seed": 1,
  "stages": {"room1": {"name": "工房", "like": "room", "values": {"style": "western", "table": "wood", "wide": 9, "deep": 8, "high": 3.6}}},
  "cast": [{"id": "drafter", "name": "製図工", "person": {"seed": 5, "sex": 1, "age": 33, "costume": "renaissance.workshop"}}],
  "props": [{"id": "it", "name": "両脚を開く", "prop": "draftcompass", "values": {"kind": "compass", "spread": 16}}],
  "scenes": [{ "id": "s1", "title": "両脚を開く", "stage": "room1", "time": "day", "seen": "as-film",
    "begins": {"at": {"drafter": "behind-table", "it": "table-middle"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "it", "size": "close", "height": "high"}, {"id": "e2", "do": "wait", "long": "long"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "it", "size": "close", "height": "high"}, {"id": "e4", "do": "comeOpen", "what": "it"}, {"id": "e5", "do": "wait", "long": "long"}]},
      {"id": "b3", "events": [{"id": "e6", "do": "shot", "on": "it", "size": "close", "height": "high"}, {"id": "e7", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 1-b5caf4 -->
