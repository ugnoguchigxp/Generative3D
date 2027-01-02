# 土の明かり（素焼きの小さな油ランプ）

手のひらに載る、素焼きの小さな油のランプ（長さ約13 cm）で、先の口にしずく形の黄色い火がある。合図を出すと火がゆれはじめ、そばの人の顔や手と小道具を暖かい色で照らす。約二千年前の人が使った形を元にした物で、簡素な絵柄。

- 使える所: JSON の台本
- 別名: 炎のランプ、油ランプ、オイルランプ、油の灯り、灯火、明かり、ランプ、灯明、素焼きのランプ、古代のランプ、ともしび、oil lamp、clay lamp、lamp、lantern
- 向く: 夜（night）の部屋で、昔の人が机の明かりを前に眠れない時を過ごし、考える場面
- 向かない: 部屋の壁や机を照らす明かりが要る場面（照らすのは人と小道具だけ）。持ち歩く火を大きく見せる場面（`props/handlamp`）
- 置き方: `stages/room`（`style` は `medieval`、幅5.5 m、奥行き4.5 m）。人は `behind-table`、ランプは `behind-table-beside` で人の前に来る
- 撮り方: 火と形は、ランプを顔だけの寄りで上から撮る。膝上の寄りでは小さい。持たせると胸までの寄りでは画面の下に切れる
- 注意: 人が持ったままでは合図を出せない。火は合図の前から見える
- 近い物: 台に立てたランプは `props/lampstand`、手に持つろうそくは `props/handcandle`

人が机の明かりを前に、眠れずにすわる台本。

```json
{ "format": 2, "title": "眠れない夜", "seed": 1,
  "stages": {"cell": {"name": "ヨナの部屋", "like": "room", "values": {"style": "medieval", "lamp": "candles", "wide": 5.5, "deep": 4.5, "windows": 1, "wallStuff": "loam-wall", "floorStuff": "clay-pavers", "trimStuff": "oak", "switch": "none"}}},
  "cast": [{"id": "yona", "name": "ヨナ", "person": {"seed": 8101, "sex": 1, "age": 31, "costume": "ancient.traveller", "wear": {"slung": "none"}, "hair": {"hat": "none"}}}],
  "props": [{"id": "lamp", "name": "土の明かり", "prop": "oillamp"}],
  "scenes": [{"id": "s1", "title": "眠れない夜", "stage": "cell", "time": "night", "seen": "as-film", "begins": {"at": {"yona": "behind-table", "lamp": "behind-table-beside"}, "faces": {"yona": "lamp"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "yona", "size": "knees", "from": "front", "with": "lamp"}, {"id": "e2", "do": "sit", "who": "yona", "on": "table-seat", "already": true}, {"id": "e3", "do": "comeOpen", "what": "lamp"}, {"id": "e4", "do": "look", "who": "yona", "at": "lamp"}, {"id": "e5", "do": "say", "who": "yona", "text": "今夜も、眠れない。"}]},
      {"id": "b2", "events": [{"id": "e6", "do": "shot", "on": "lamp", "size": "close", "height": "high"}, {"id": "e7", "do": "wait", "long": "long"}]},
      {"id": "b3", "events": [{"id": "e8", "do": "shot", "on": "yona", "size": "chest", "from": "front", "with": "lamp"}, {"id": "e9", "do": "wait", "long": "long"}]}] }] }
```

- 昼にする: 場面の `time` を `day` にする
- 机の真ん中に置く: `lamp` の置き場を `table-middle` にする

<!-- 確かめた版 2-69d9e0 -->
