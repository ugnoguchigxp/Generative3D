# 道路に塗られた横断歩道の白線

灰白色の平たい縞が9本並ぶ。敷地の床の上にほぼ面一で重なる。

- 使える所: JSON の台本
- 別名: 横断歩道、歩行者用横断歩道、白線、ゼブラ、縞、横断帯、路面標示、道路標示、crosswalk、zebra crossing
- 向く: 上から横断歩道の並びを見せる場面。
- 向かない: 車や歩行者が信号に連動して動く場面。
- 置き方: `stages/stone-square` の`square`。
- 近い物: `props/traffic-signal` は脇に設置する車両用の灯器。

```json
{
  "format": 2,
  "title": "道路に塗られた横断歩道の白線",
  "seed": 1,
  "cast": [],
  "props": [{"id":"it","name":"道路に塗られた横断歩道の白線","prop":"crosswalk","values":{}}],
  "scenes": [{"id": "one", "title": "道路に塗られた横断歩道の白線", "stage": "stone-square", "time": "day", "seen": "as-film", "begins": {"at":{"it":"square"}}, "beats": [
    {"id":"show","events":[{"id":"e1","do":"shot","on":"it","size":"far","height":"high"},{"id":"e2","do":"wait","long":"long"}]}
  ]}]
}
```

<!-- 確かめた版 1-d4f9e9 -->
