# 摘んだ稲穂・収穫籠・銭差し

黄金色の穂を束ね、下を茶色の帯で留めた姿。稲穂を籠に入れた形や、穴あき銭を束ねた姿にもなる。形や配色は時代を想定した創作。

- 使える所: JSON の台本
- 別名: 稲束、穂摘み、収穫した稲、収穫かご、銭、緡、古銭、穴あき銭、銅銭、貨幣、rice ears、cash coins
- 向く: 弥生の収穫を見せる場面、中世の市で銭差しを見せる場面
- 向かない: 個別に穂を摘んだり銭を一枚ずつ抜いたりする場面。荷として積む米は `props/ricebale`
- 置き方: `stages/river-bank` では人と物を `bank` に置き、両手で拾う
- 撮り方: 全身では小さいので、手元を含む膝まで寄る
- 注意: `count` で穂か銭の数、`sag` で銭差しのたわみを選ぶ

| 値 `kind` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `rice` | 稲穂 | 摘み穂、稲束 | 収穫した稲を帯で束ね、黄金色の穂先が外へしなる |
| `basket` | 稲穂の籠 | 収穫籠、穂を入れたかご | 浅い籠の縁から収穫した稲穂の束がのぞく |
| `cash` | 銭差し | ぜにさし、緡、さし銭 | 中世の市で使う銭の束。四角い穴のある銭を紐に通し、弧状に並べた姿 |

摘み穂を拾い上げる台本。このまま動く。

```json
{
  "format": 2,
  "title": "摘み穂",
  "seed": 1,
  "cast": [
    {
      "id": "actor",
      "name": "演者",
      "person": {
        "seed": 8,
        "sex": 1,
        "age": 28,
        "costume": "japanPeriods.yayoi"
      }
    }
  ],
  "props": [
    {
      "id": "item",
      "name": "摘み穂",
      "prop": "ine",
      "values": {}
    }
  ],
  "scenes": [
    {
      "id": "scene",
      "title": "摘み穂",
      "stage": "river-bank",
      "time": "day",
      "seen": "as-film",
      "begins": {
        "at": {
          "actor": "bank",
          "item": "bank"
        }
      },
      "beats": [
        {
          "id": "b0",
          "events": [
            {"id":"s0","do":"shot","on":"actor","size":"whole","height":"low"},
            {"id":"p","do":"pickUp","who":"actor","what":"item"}
          ]
        },
        {
          "id": "b1",
          "events": [
            {"id":"s1","do":"shot","on":"actor","size":"knees","height":"eye","from":"front"},
            {"id":"w1","do":"wait","long":"long"}
          ]
        }
      ]
    }
  ]
}
```

<!-- 確かめた版 1-516b23 -->
