# 座ったくまのぬいぐるみ

丸い耳、明るい鼻先と足の裏、首元の赤茶のリボンがある。足を前に出して座っている。

- 使える所: JSON の台本
- 別名: くま、熊、クマ、ぬいぐるみ、テディベア、くまの人形、玩具、布のくま、縫いぐるみ、teddy bear、stuffed animal
- 向く: 子どもの部屋に置いたぬいぐるみへ寄る場面。
- 向かない: 二足歩行の着ぐるみ。
- 置き方: `stages/room`（机なし）の`floor-middle`。
- 近い物: `props/toy` は長い耳の布のうさぎ。

```json
{
  "format": 2,
  "title": "座ったくまのぬいぐるみ",
  "seed": 1,
  "cast": [],
  "stages": {"hall":{"name":"展示室","like":"room","values":{"table":"none","wide":12,"deep":10,"high":4}}},
  "props": [{"id":"it","name":"座ったくまのぬいぐるみ","prop":"teddy-bear","values":{}}],
  "scenes": [{"id": "one", "title": "座ったくまのぬいぐるみ", "stage": "hall", "time": "day", "seen": "as-film", "begins": {"at":{"it":"floor-middle"}}, "beats": [
    {"id":"show","events":[{"id":"e1","do":"shot","on":"it","size":"chest"},{"id":"e2","do":"wait","long":"long"}]}
  ]}]
}
```

<!-- 確かめた版 1-3dbdcf -->
