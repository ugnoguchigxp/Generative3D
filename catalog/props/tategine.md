# 穀物を搗く木の竪杵

真ん中が細く、両端が太い木の棒。人の腕より長く両手で支える。形や配色は時代を想定した創作。

- 使える所: JSON の台本
- 別名: たてぎね、杵、つき棒、木の杵、弥生の道具、脱穀、籾すり、木製農具、pestle、wooden pestle
- 向く: 弥生の村で木臼のそばに杵を運ぶ場面
- 向かない: 振り下ろして搗く芝居。臼は `props/utsuwa` の `usu`
- 置き方: `stages/river-bank` では人と物を `bank` に置き、両手で拾う
- 撮り方: 全身で両端を入れる。膝まで寄ると端が切れることがある
- 注意: `long` は両端までの長さをメートルで指定する

竪杵を拾い上げる台本。このまま動く。

```json
{
  "format": 2,
  "title": "竪杵",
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
      "name": "竪杵",
      "prop": "tategine",
      "values": {}
    }
  ],
  "scenes": [
    {
      "id": "scene",
      "title": "竪杵",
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

<!-- 確かめた版 1-eda539 -->
