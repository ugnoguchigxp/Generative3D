# 生きていた姿のイグアノドンの復元模型

緑がかった体に、長い尾と四つの脚がある。イグアノドンを現代の復元に沿って縮小した、立ち姿の模型。

- 使える所: JSON の台本
- 別名: 恐竜、イグアノドン、草食恐竜、古生物、恐竜模型、生きた姿、dinosaur
- 向く: イグアノドンの体つきや尾を横から見る場面。
- 向かない: 骨格を見せる場面には `props/iguanodon`。歩く姿は作品用の `film/iguanodon/animal`。
- 置き方: `stages/room`（机を無し、幅12・奥行き10・高さ4 m）の `floor-middle`。
- 近い物: `props/fossiltooth` は歯の化石を手元で見せられる。

```json
{ "format": 2, "title": "生きていた姿のイグアノドンの復元模型", "seed": 1,
  "stages": {"hall": {"name": "展示室", "like": "room", "values": {"table": "none", "wide": 12, "deep": 10, "high": 4}}},
  "cast": [],
  "props": [{"id": "it", "name": "生きていた姿のイグアノドンの復元模型", "prop": "dinosaur-model", "values": {}}],
  "scenes": [{"id": "exhibit", "title": "展示", "stage": "hall", "time": "day", "seen": "as-film", "begins": {"at": {"it": "floor-middle"}}, "beats": [
    { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "it", "size": "whole"},
      {"id": "e2", "do": "wait", "long": "long"}] } ] }] }
```

<!-- 確かめた版 1-1c1a0c -->
