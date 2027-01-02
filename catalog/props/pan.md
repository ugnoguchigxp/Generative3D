# フライパンと片手鍋（柄を持つ調理道具）

長い柄の付いた、空の調理道具。値 `kind` で、初めの黒いフライパンか、ふたと木の柄の付いた白い片手鍋を選ぶ。いまの台所の物。

- 使える所: JSON の台本
- 別名: フライパン、片手鍋、鍋、なべ、ソースパン、調理器具、台所道具、料理道具、frying pan、saucepan、pan
- 向く: 台所で、人がフライパンを持って話し、こんろへ歩いて置く場面
- 向かない: 炒める、煮る、材料や湯を入れる、注ぐ場面。中には何も入らず、ふたも開かない。注ぐなら `props/kettle`
- 置き方: `stages/kitchen` で持つ人は `dining`、こんろは立ち位置 `cooker`。持つ、渡す、置くができる
- 撮り方: 持つ姿は膝上。歩いて置くまでは調理台に沿った `counter`、置いた後は真上から（`above`）胸までの寄り
- 注意: こんろの前の人は奥を向き、正面からは手元が隠れる
- 近い物: 火をつけるこんろは `props/hob`

| `kind` | 姿 |
| --- | --- |
| `frying-pan`（初め） | フライパン。黒く浅い皿に黒い柄 |
| `saucepan` | 片手鍋。白く深い鍋にふたと木の柄 |

台所でフライパンを持って話し、こんろに置く台本。このまま動く。

```json
{ "format": 2, "title": "フライパンをこんろに置く", "seed": 1,
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}}],
  "props": [{"id": "pan", "name": "フライパン", "prop": "pan"}],
  "scenes": [{ "id": "s1", "title": "フライパンをこんろに置く", "stage": "kitchen", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "dining", "pan": "ann"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "knees"}, {"id": "e2", "do": "say", "who": "ann", "text": "さあ、始めましょう。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "shot": "counter"}, {"id": "e4", "do": "walk", "who": "ann", "to": "cooker"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "shot": "counter"}, {"id": "e6", "do": "putDown", "who": "ann", "what": "pan", "at": "cooker"}]},
      {"id": "b4", "events": [{"id": "e7", "do": "shot", "on": "pan", "size": "chest", "height": "above"}, {"id": "e8", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 1-e97e7b -->
