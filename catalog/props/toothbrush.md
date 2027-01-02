# 手動の歯ブラシ

青緑の細い柄の向こうに白い毛束が並ぶ。長さは約20 cm。

- 使える所: JSON の台本
- 別名: 歯ブラシ、はぶらし、歯磨きブラシ、手動歯ブラシ、洗面具、歯の手入れ、ブラシ、toothbrush、manual toothbrush、tooth brush
- 向く: 洗面の小物としてブラシの毛先を寄って見る場面。
- 向かない: 人物が歯を磨く場面。
- 置き方: `stages/room` の`table-middle`。
- 近い物: `props/toothkit` は歯を扱う診療道具。

```json
{
  "format": 2,
  "title": "手動の歯ブラシ",
  "seed": 1,
  "cast": [],
  "props": [{"id":"it","name":"手動の歯ブラシ","prop":"toothbrush","values":{}}],
  "scenes": [{"id": "one", "title": "手動の歯ブラシ", "stage": "room", "time": "day", "seen": "as-film", "begins": {"at":{"it":"table-middle"}}, "beats": [
    {"id":"show","events":[{"id":"e1","do":"shot","on":"it","size":"close","height":"high"},{"id":"e2","do":"wait","long":"long"}]}
  ]}]
}
```

<!-- 確かめた版 1-47304c -->
