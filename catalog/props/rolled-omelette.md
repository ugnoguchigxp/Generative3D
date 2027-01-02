# 四角いフライパンに載った卵焼き

黒っぽい角形の鍋と細い取っ手。鍋の中には黄土色の四角い卵焼きが載る。

- 使える所: JSON の台本
- 別名: 卵焼き、玉子焼き、たまご焼き、だし巻き、卵焼き器、四角いフライパン、角形フライパン、tamagoyaki、rolled omelette、omelette pan
- 向く: 四角い鍋の卵焼きを斜め上から見せる場面。
- 向かない: 卵を返して巻く途中の芝居。
- 置き方: `stages/room` の`table-middle`。
- 近い物: `props/pan` は調理に使うフライパン。

```json
{
  "format": 2,
  "title": "四角いフライパンに載った卵焼き",
  "seed": 1,
  "cast": [],
  "props": [{"id":"it","name":"四角いフライパンに載った卵焼き","prop":"rolled-omelette","values":{}}],
  "scenes": [{"id": "one", "title": "四角いフライパンに載った卵焼き", "stage": "room", "time": "day", "seen": "as-film", "begins": {"at":{"it":"table-middle"}}, "beats": [
    {"id":"show","events":[{"id":"e1","do":"shot","on":"it","size":"close","height":"high"},{"id":"e2","do":"wait","long":"long"}]}
  ]}]
}
```

<!-- 確かめた版 1-3b9e43 -->
