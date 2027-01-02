# 一匹で座る、眠る、歩く猫

三角の耳と長い尾がある小柄な猫。座ると尾を振り、眠ると目を閉じて丸くなる。

- 使える所: JSON の台本
- 別名: 猫、ねこ、ネコ、子猫、仔猫、飼い猫、ペット、四足動物、寝猫、cat、kitten、pet cat
- 向く: 部屋の床で猫が一匹で座っている場面。
- 向かない: 人が抱き上げる芝居。
- 置き方: `stages/room`（机なし）の`floor-middle`。
- 近い物: `props/stovecat` は黒いストーブと猫が一組の置物。

| 値 | 選び方 |
| --- | --- |
| pose | 座る `sit`、寝る `sleep`、歩く `walk`。歩行は場面の最初の約3秒 |
| coat | 茶 `brown`、灰黒 `charcoal`、薄茶 `cream` |

```json
{
  "format": 2,
  "title": "一匹で座る、眠る、歩く猫",
  "seed": 1,
  "cast": [],
  "stages": {"hall":{"name":"展示室","like":"room","values":{"table":"none","wide":12,"deep":10,"high":4}}},
  "props": [{"id":"it","name":"一匹で座る、眠る、歩く猫","prop":"cat","values":{}}],
  "scenes": [{"id": "one", "title": "一匹で座る、眠る、歩く猫", "stage": "hall", "time": "day", "seen": "as-film", "begins": {"at":{"it":"floor-middle"}}, "beats": [
    {"id":"show","events":[{"id":"e1","do":"shot","on":"it","size":"chest"},{"id":"e2","do":"wait","long":"long"}]}
  ]}]
}
```

<!-- 確かめた版 1-5c9a6c -->
