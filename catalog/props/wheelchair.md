# 手でこぐ車いす

布張りの背もたれと座面、大きな後輪と小さな前輪がある。後輪の外に手で回す輪、前に足台、後ろに持ち手がある。

- 使える所: JSON の台本
- 別名: 車いす、車椅子、車イス、手動車いす、手こぎ車椅子、車輪付き椅子、介助用具、移動補助、wheelchair、manual wheelchair
- 向く: 部屋や通路に空の車いすが止まっている場面。
- 向かない: 人物が座る、押す、車輪を手で回して進む芝居。
- 置き方: `stages/room`（机なし）の`floor-middle`。
- 近い物: `props/public-equipment` の担架は人を横に寝かせる形。

```json
{
  "format": 2,
  "title": "手でこぐ車いす",
  "seed": 1,
  "cast": [],
  "stages": {"hall":{"name":"展示室","like":"room","values":{"table":"none","wide":12,"deep":10,"high":4}}},
  "props": [{"id":"it","name":"手でこぐ車いす","prop":"wheelchair","values":{}}],
  "scenes": [{"id": "one", "title": "手でこぐ車いす", "stage": "hall", "time": "day", "seen": "as-film", "begins": {"at":{"it":"floor-middle"}}, "beats": [
    {"id":"show","events":[{"id":"e1","do":"shot","on":"it","size":"whole"},{"id":"e2","do":"wait","long":"long"}]}
  ]}]
}
```

<!-- 確かめた版 1-323aad -->
