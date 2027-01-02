# 弥生時代の石包丁

平たい石の二つの穴に褐色の紐を通した穂摘み具。下側に薄い灰色の刃がある。形や配色は時代を想定した創作。

- 使える所: JSON の台本
- 別名: 石庖丁、いしぼうちょう、石器、穂摘み、穂刈り、収穫具、弥生の農具、石の刃、収穫、stone reaping knife
- 向く: 稲の収穫を前に道具を手に取る場面
- 向かない: 穂を切り離す場面。摘み終えた束は `props/ine`
- 置き方: `stages/river-bank` では人と物を `bank` に置き、片手で拾う
- 撮り方: 全身では小さい。膝までの寄りで握った手を入れる
- 注意: 紐の側に握りがある

石包丁を拾い上げる台本。このまま動く。

```json
{
  "format": 2,
  "title": "石包丁",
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
      "name": "石包丁",
      "prop": "ishibocho",
      "values": {}
    }
  ],
  "scenes": [
    {
      "id": "scene",
      "title": "石包丁",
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

<!-- 確かめた版 1-0f0aee -->
