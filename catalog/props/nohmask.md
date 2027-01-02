# 能面（若い女面）

白っぽい顔に細い目と眉、小さな赤い口がある。黒い髪の筋と後ろに回る白い紐が付く。形や配色は時代を想定した創作。

- 使える所: JSON の台本
- 別名: 能、能楽、女面、小面風、面、面打ち、仮面、能の舞、noh、mask
- 向く: 室町の芸能を演じる人に面を着けた姿を映す場面
- 向かない: 途中で面を取る場面。からくり人形の顔の傾きを比べるなら `props/dollface`
- 置き方: `stages/temple-veranda` では人を `middle` に立たせ、小道具の置き場はその人の名前にする
- 撮り方: 胸まで寄ると細い目と小さな口が見える
- 注意: 面は頭に付いて動く。目と口は描いた形のまま

能面（女面）を身に着けた姿を映す台本。このまま動く。

```json
{
  "format": 2,
  "title": "能面（女面）",
  "seed": 1,
  "cast": [
    {
      "id": "actor",
      "name": "演者",
      "person": {
        "seed": 8,
        "sex": 1,
        "age": 28,
        "costume": "japanPeriods.muromachiTown"
      }
    }
  ],
  "props": [
    {
      "id": "item",
      "name": "能面（女面）",
      "prop": "nohmask",
      "values": {}
    }
  ],
  "scenes": [
    {
      "id": "scene",
      "title": "能面（女面）",
      "stage": "temple-veranda",
      "time": "day",
      "seen": "as-film",
      "begins": {
        "at": {
          "actor": "middle",
          "item": "actor"
        }
      },
      "beats": [
        {
          "id": "b0",
          "events": [
            {"id":"s0","do":"shot","on":"actor","size":"whole","height":"low"},
            {"id":"w0","do":"wait","long":"long"}
          ]
        },
        {
          "id": "b1",
          "events": [
            {"id":"s1","do":"shot","on":"actor","size":"chest","height":"eye","from":"front"},
            {"id":"w1","do":"wait","long":"long"}
          ]
        }
      ]
    }
  ]
}
```

<!-- 確かめた版 1-02f617 -->
