# 割れて散らばった青縁の皿

青い輪を付けた白い皿のかけら。割れ目を挟んで青い輪の続きを追える。

- 使える所: JSON の台本
- 別名: 割れた皿、割れ皿、皿の破片、陶器片、欠片、壊れた食器、割れ物、broken plate、shards、ceramic fragments
- 向く: 落として割れた後の食器を寄って見る場面。
- 向かない: 食器が落ちて割れる瞬間。
- 置き方: `stages/room` の`table-middle`。
- 近い物: `props/table-vessel` は食卓に置く形のそろった器。

```json
{
  "format": 2,
  "title": "割れて散らばった青縁の皿",
  "seed": 1,
  "cast": [],
  "props": [{"id":"it","name":"割れて散らばった青縁の皿","prop":"broken-plate","values":{}}],
  "scenes": [{"id": "one", "title": "割れて散らばった青縁の皿", "stage": "room", "time": "day", "seen": "as-film", "begins": {"at":{"it":"table-middle"}}, "beats": [
    {"id":"show","events":[{"id":"e1","do":"shot","on":"it","size":"close","height":"high"},{"id":"e2","do":"wait","long":"long"}]}
  ]}]
}
```

<!-- 確かめた版 1-960a4f -->
