# 静かな水面の手漕ぎ舟に向かい合って座る

濃い緑の舷と明るい木の内側を持つ小さな舟が、水平線まで何も無い水の上に浮かぶ。内側には横に渡した板があり、二本の櫂が載っている。二人が向かい合って座れる。

- 使える所: JSON の台本
- 別名: 手漕ぎボート、小舟の上、舟の座席、ボート遊び、渡し舟、湖の舟、海の小舟、漂流、舟の二人、rowing boat、rowboat
- 向く: 二人きりの舟の上で打ち明け話をする場面。渡し舟で向こう岸を待つ老人と娘
- 向かない: 岸や橋のある川の舟は `stages/stone-bridge` や `stages/river-bank` に `props/boat`（流す舟や和船）。歩き回る船は `stages/ship-deck`
- 置き方: `boat-aft` の人は `aft-seat`、`boat-fore` の人は `fore-seat` に、最初の拍で座らせる（下の例）。立ったままだと舟の中に立つ
- 人の後ろ: 水と空だけ。岸や山は出ない
- 撮り方: 舟ごとは `medium`。話す顔は胸までの寄りで、頭まで収まる
- 注意: 上からの `above` では、空の雲が、舟の下の方の水に白く映る
- 近い物: 舟に迫る高波は `props/breaker`

二人が舟に座り、静かな水の上で言葉を交わす台本。このまま動く。

```json
{ "format": 2, "title": "舟の上で", "seed": 1,
  "cast": [{"id": "hana", "name": "はな", "person": {"seed": 1, "sex": 0, "age": 24, "costume": "oldJapan.villager"}},
    {"id": "gen", "name": "源じい", "person": {"seed": 2, "sex": 1, "age": 62, "costume": "oldJapan.townsman"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "舟の上で", "stage": "boat-seat", "time": "day", "seen": "as-film",
    "begins": {"at": {"hana": "boat-aft", "gen": "boat-fore"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "sit", "who": "hana", "on": "aft-seat", "already": true},
        {"id": "e2", "do": "sit", "who": "gen", "on": "fore-seat", "already": true},
        {"id": "e3", "do": "shot", "shot": "wide"},
        {"id": "e4", "do": "wait", "long": "long"}] },
      { "id": "b2", "events": [
        {"id": "e5", "do": "shot", "shot": "medium"},
        {"id": "e6", "do": "look", "who": "hana", "at": "gen"},
        {"id": "e7", "do": "look", "who": "gen", "at": "hana"},
        {"id": "e8", "do": "say", "who": "gen", "text": "今日の水は、静かだな。"}] },
      { "id": "b3", "events": [
        {"id": "e9", "do": "shot", "on": "gen", "size": "chest"},
        {"id": "e10", "do": "say", "who": "gen", "text": "向こう岸まで、もう少しだ。"}] },
      { "id": "b4", "events": [
        {"id": "e11", "do": "shot", "on": "hana", "size": "chest"},
        {"id": "e12", "do": "say", "who": "hana", "text": "もう少し、このままでいたいな。"}] } ] }] }
```

<!-- 確かめた版 1-9141e4 -->
