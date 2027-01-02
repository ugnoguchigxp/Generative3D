# 弥生時代の銅鐸

緑がかった扁平な青銅の胴に、縦横の帯と細い山形の線が走る。上の半円の持ち手には穴がある。形や配色は時代を想定した創作。

- 使える所: JSON の台本
- 別名: どうたく、弥生の祭器、青銅器、祭具、銅の鐘、古代の鐘、青銅の祭器、bronze bell、dotaku、ritual bell
- 向く: 祭りで銅鐸を両手で運び、文様を見せる場面
- 向かない: 音を鳴らす場面。小さな柄付きの鐘は `props/handbell`
- 置き方: `stages/river-bank` では人と物を `bank` に置き、両手で拾う
- 撮り方: 膝までの寄りにすると頭から下の胴の縁まで見える
- 注意: 胴の広い面が正面。模様は簡略にした

銅鐸を拾い上げる台本。このまま動く。

```json
{
  "format": 2,
  "title": "銅鐸",
  "seed": 1,
  "cast": [
    {
      "id": "actor",
      "name": "演者",
      "person": {
        "seed": 8,
        "sex": 1,
        "age": 28,
        "costume": "japanPeriods.yayoiRitual"
      }
    }
  ],
  "props": [
    {
      "id": "item",
      "name": "銅鐸",
      "prop": "dotaku",
      "values": {}
    }
  ],
  "scenes": [
    {
      "id": "scene",
      "title": "銅鐸",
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
            {"id":"s1","do":"shot","on":"actor","size":"knees","height":"low"},
            {"id":"w1","do":"wait","long":"long"}
          ]
        }
      ]
    }
  ]
}
```

<!-- 確かめた版 1-9c8806 -->
