# 段の上に立つ石の記念碑（とがった石柱、玉の載る円柱、立石）

四角い段を重ねた台座の上に、灰色の石のとがった柱が立つ。玉を載せた円柱と、段の上に石を一本立てた形もある。例は高さ5 mで幅1.7 m。字や彫り物の無い、平らな面の簡素な絵柄。

- 使える所: JSON の台本
- 別名: 記念碑、記念塔、オベリスク形の塔、石塔、方尖塔、尖塔、戦勝記念柱、記念柱、立石、メンヒル、広場の塔、モニュメント、monument、memorial column、standing stone
- 向く: 地面に記念の塔を一本立てる画（町の広場などに）
- 向かない: 字を刻んで読ませる石碑は `things/stele`
- 置き方: 屋外の広い所の奥に置く。部屋には高すぎる
- 値: `high` は全体の高さ（1.6〜12 m）で、台の幅も高さに合わせて変わる
- 撮り方: 全体は引きで撮る。寄ると先が画面から切れる。立石（`stone`）は真横からだと細く見える
- 近い物: ヒエログリフを刻んだエジプトの石柱は `props/obelisk`

| 形 `kind` | 姿 |
| --- | --- |
| `needle` | 台座の上の、先のとがった四角い柱（初めの値） |
| `column` | 台座の上の円柱で、てっぺんに玉 |
| `stone` | 台座が無く、二段の上に角を落とした板のような石が一本 |

石の町の広場の台本。このまま動く。

```json
{ "format": 2, "title": "広場の記念碑", "seed": 1,
  "stages": {"place": {"name": "石の町の広場", "like": "stone-town", "set": {"laid": 2, "things": [
        {"id": "stone", "prop": "monument", "at": {"in": "back"}},
        {"id": "bench", "prop": "bench", "at": {"in": "right"}}],
      "spots": [{"id": "left", "means": "話す人の所", "at": {"in": "left"}, "faces": {"to": "right"}},
        {"id": "right", "means": "聞く人の所", "at": {"in": "right"}, "faces": {"to": "left"}}]}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "石の町の広場", "stage": "place", "time": "day", "seen": "as-film", "faced": true,
    "begins": {"at": {"ann": "left", "ben": "right"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e0", "do": "shot", "shot": "wide"}, {"id": "e1", "do": "say", "who": "ann", "text": "この塔の前で待ち合わせましょう。"}]}]}] }
```

<!-- 確かめた版 1-6eebf5 -->
