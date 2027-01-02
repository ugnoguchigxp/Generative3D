# 座る、眠る、歩く犬

垂れ耳と長い鼻、太めの脚の犬。座ると尾を振る。

- 使える所: JSON の台本
- 別名: 犬、いぬ、イヌ、飼い犬、子犬、わんこ、ペット、垂れ耳、四足動物、dog、puppy、pet dog
- 向く: 部屋の床で犬が座って待つ場面。
- 向かない: 人が抱き上げる芝居。診察台と犬を一緒に映すなら `props/sheepdog`。
- 置き方: `stages/room`（机なし）の`floor-middle`。

| 値 | 選び方 |
| --- | --- |
| pose | 座る `sit`、寝る `sleep`、歩く `walk`。歩行は場面の最初の約3秒 |
| coat | 茶 `brown`、灰黒 `charcoal`、薄茶 `cream` |

```json
{
  "format": 2,
  "title": "座る、眠る、歩く犬",
  "seed": 1,
  "cast": [],
  "stages": {"hall":{"name":"展示室","like":"room","values":{"table":"none","wide":12,"deep":10,"high":4}}},
  "props": [{"id":"it","name":"座る、眠る、歩く犬","prop":"dog","values":{}}],
  "scenes": [{"id": "one", "title": "座る、眠る、歩く犬", "stage": "hall", "time": "day", "seen": "as-film", "begins": {"at":{"it":"floor-middle"}}, "beats": [
    {"id":"show","events":[{"id":"e1","do":"shot","on":"it","size":"chest"},{"id":"e2","do":"wait","long":"long"}]}
  ]}]
}
```

<!-- 確かめた版 1-60dc81 -->
