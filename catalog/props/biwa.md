# 平安の楽琵琶

ふくらみのある木の胴から細い頸が伸び、先端が背中側に折れている。弦が四本あり、表には黒い弧の飾りが二つある。形や配色は時代を想定した創作。

- 使える所: JSON の台本
- 別名: がくびわ、琵琶、雅楽、平安の楽器、宮廷の楽器、弦楽器、四弦、和楽器、biwa、lute
- 向く: 貴族が楽器を手に取り、両手で抱える場面
- 向かない: 演奏や発音。撥は `props/saho` の `bachi`、箏は `props/courtdesk` の `koto`
- 置き方: `stages/temple-veranda` では人と物を `middle` に置き、両手で拾う
- 撮り方: 全身で頸の折れ方を見せ、膝までの寄りで胴を見せる
- 注意: 木の表板に弦のある側が正面

楽琵琶を拾い上げる台本。このまま動く。

```json
{
  "format": 2,
  "title": "楽琵琶",
  "seed": 1,
  "cast": [
    {
      "id": "actor",
      "name": "演者",
      "person": {
        "seed": 8,
        "sex": 1,
        "age": 28,
        "costume": "japanPeriods.genji"
      }
    }
  ],
  "props": [
    {
      "id": "item",
      "name": "楽琵琶",
      "prop": "biwa",
      "values": {}
    }
  ],
  "scenes": [
    {
      "id": "scene",
      "title": "楽琵琶",
      "stage": "temple-veranda",
      "time": "day",
      "seen": "as-film",
      "begins": {
        "at": {
          "actor": "middle",
          "item": "middle"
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

<!-- 確かめた版 1-67c2f2 -->
