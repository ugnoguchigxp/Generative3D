# 泡を載せたビールジョッキ

透明な厚めの筒と大きな丸い取っ手がある。中は麦色で、上に淡い泡の層が載る。

- 使える所: JSON の台本
- 別名: ジョッキ、ビールジョッキ、生ビール、ビールグラス、取っ手付きグラス、ガラスジョッキ、泡、beer mug、tankard、beer stein
- 向く: 机に置いたジョッキの泡と取っ手を見せる場面。
- 向かない: 手で持ち上げて飲む芝居。持てる器は `props/mug`。
- 置き方: `stages/room` の`table-middle`。

```json
{
  "format": 2,
  "title": "泡を載せたビールジョッキ",
  "seed": 1,
  "cast": [],
  "props": [{"id":"it","name":"泡を載せたビールジョッキ","prop":"beer-mug","values":{}}],
  "scenes": [{"id": "one", "title": "泡を載せたビールジョッキ", "stage": "room", "time": "day", "seen": "as-film", "begins": {"at":{"it":"table-middle"}}, "beats": [
    {"id":"show","events":[{"id":"e1","do":"shot","on":"it","size":"close","height":"high"},{"id":"e2","do":"wait","long":"long"}]}
  ]}]
}
```

<!-- 確かめた版 1-2c00bf -->
