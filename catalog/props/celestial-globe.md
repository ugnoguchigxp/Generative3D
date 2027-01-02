# 太陽・惑星・月を一つずつ見せる天体模型

模様の付いた天体を1つ置く。土星を選ぶと環も見える。

- 使える所: JSON の台本
- 別名: 太陽、地球、水星、金星、火星、木星、土星、天王星、海王星、月、惑星、天体、planet
- 向く: 土星の球と環の形を紹介する場面。
- 向かない: 太陽から海王星までまとめて見る場面には `props/solar-system`。
- 置き方: `stages/room`（机を無し、幅12・奥行き10・高さ4 m）の `floor-middle`。
- 近い物: `props/suneclipse` は日食で太陽が欠ける様子を見せる。

| `body` | 天体 |
| --- | --- |
| `earth`（初め） | 地球 |
| `sun`、`mercury`、`venus`、`mars` | 太陽、水星、金星、火星 |
| `jupiter`、`saturn`、`uranus`、`neptune` | 木星、土星、天王星、海王星 |
| `moon` | 月 |
| `io`、`europa`、`ganymede`、`callisto` | 木星の4衛星 |

```json
{ "format": 2, "title": "太陽・惑星・月を一つずつ見せる天体模型", "seed": 1,
  "stages": {"hall": {"name": "展示室", "like": "room", "values": {"table": "none", "wide": 12, "deep": 10, "high": 4}}},
  "cast": [],
  "props": [{"id": "it", "name": "太陽・惑星・月を一つずつ見せる天体模型", "prop": "celestial-globe", "values": {"body":"saturn"}}],
  "scenes": [{"id": "exhibit", "title": "展示", "stage": "hall", "time": "day", "seen": "as-film", "begins": {"at": {"it": "floor-middle"}}, "beats": [
    { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "it", "size": "whole"},
      {"id": "e2", "do": "wait", "long": "long"}] } ] }] }
```

<!-- 確かめた版 1-5f02ae -->
