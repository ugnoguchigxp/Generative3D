# 太陽と八つの惑星を並べた太陽系模型

太陽、水星から海王星までが順番に並ぶ。土星には環がある。展示用に大きさと間隔を変えてある。

- 使える所: JSON の台本
- 別名: 太陽系、八惑星、8惑星、惑星の順番、天体の並び、太陽系模型、solar system
- 向く: 太陽から遠い順に惑星を見比べる場面。
- 向かない: 惑星が公転する場面。太陽系の天体を1つだけ大きく見せるなら `props/celestial-globe`。
- 置き方: `stages/room`（机を無し、幅12・奥行き10・高さ4 m）の `floor-middle`。
- 近い物: `props/orbitmount` は地球の周りを回る玉の図。

```json
{ "format": 2, "title": "太陽と八つの惑星を並べた太陽系模型", "seed": 1,
  "stages": {"hall": {"name": "展示室", "like": "room", "values": {"table": "none", "wide": 12, "deep": 10, "high": 4}}},
  "cast": [],
  "props": [{"id": "it", "name": "太陽と八つの惑星を並べた太陽系模型", "prop": "solar-system", "values": {}}],
  "scenes": [{"id": "exhibit", "title": "展示", "stage": "hall", "time": "day", "seen": "as-film", "begins": {"at": {"it": "floor-middle"}}, "beats": [
    { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "it", "size": "whole"},
      {"id": "e2", "do": "wait", "long": "long"}] } ] }] }
```

<!-- 確かめた版 1-d5c249 -->
