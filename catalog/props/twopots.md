# 二つの植木鉢（元気な花と、しおれた花）

一枚の板に、素焼き色の鉢が二つ並ぶ。一方は黄色い花がまっすぐ立ち、もう一方は花がしおれて鉢の外へ垂れ、土が白く乾いている。幅は50 cm。

- 使える所: JSON の台本
- 別名: 植木鉢、鉢植え、二つの鉢、花の鉢、元気な花、しおれた花、枯れかけた花、黄色い花、植物、比べる鉢、potted flowers、flower pots、plants、wilted flower
- 向く: 同じ日に植えた二つの花の育ち方の違いに、人が気づく場面。二つの鉢を並べて比べる画
- 向かない: 花がだんだんしおれていく場面（置くだけで動かない）
- 置き方: `stages/kitchen` の `table-corner`。人は `sink` に立つと同じ部屋に収まる
- 撮り方: 横から高めの接写で二鉢とも大きく入る。向きを指定しない接写では、二鉢が前後に重なる
- 近い物: たくさんの小さな鉢を段に並べるのは `props/seedpots`

台所で、人が二つの鉢の違いに気づく台本。

```json
{ "format": 2, "title": "二つの植木鉢", "seed": 1,
  "cast": [{"id": "today", "name": "ユイ", "person": {"seed": 7645, "sex": -1, "age": 34, "costume": "today.smart", "blend": "eastAsian"}}],
  "props": [{"id": "pots", "name": "二つの植木鉢", "prop": "twopots"}],
  "scenes": [{ "id": "s1", "title": "二つの植木鉢", "stage": "kitchen", "time": "evening", "seen": "as-film",
    "begins": {"at": {"today": "sink", "pots": "table-corner"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "today", "size": "chest"}, {"id": "e2", "do": "look", "who": "today", "at": "pots"}, {"id": "e3", "do": "say", "who": "today", "text": "あれ。……同じ日に植えたのに。"}]},
      {"id": "b2", "events": [{"id": "e4", "do": "shot", "on": "pots", "size": "close", "from": "side", "height": "high"}, {"id": "e5", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 1-e3c7e0 -->
