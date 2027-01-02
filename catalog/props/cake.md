# 苺を載せた丸いホールケーキ

白いクリームの丸いケーキを皿に載せた。赤い苺が外周に並び、側面には淡い赤の帯が見える。

- 使える所: JSON の台本
- 別名: ケーキ、ホールケーキ、苺ケーキ、誕生日ケーキ、デザート、洋菓子、お祝い、cake、strawberry cake、whole cake
- 向く: 机の上のホールケーキを斜め上から見せる場面。
- 向かない: 切り分けて断面を見る場面。
- 置き方: `stages/room` の`table-middle`。
- 近い物: `props/bread` はパンを見せる小道具。

```json
{
  "format": 2,
  "title": "苺を載せた丸いホールケーキ",
  "seed": 1,
  "cast": [],
  "props": [{"id":"it","name":"苺を載せた丸いホールケーキ","prop":"cake","values":{}}],
  "scenes": [{"id": "one", "title": "苺を載せた丸いホールケーキ", "stage": "room", "time": "day", "seen": "as-film", "begins": {"at":{"it":"table-middle"}}, "beats": [
    {"id":"show","events":[{"id":"e1","do":"shot","on":"it","size":"close","height":"high"},{"id":"e2","do":"wait","long":"long"}]}
  ]}]
}
```

<!-- 確かめた版 1-0b71a7 -->
