# 武者が右腰に下げる箙と矢

黒い筒の上に赤い横木があり、竹色の矢と色違いの矢羽が並ぶ。武者の背中側に穂先とは反対の矢羽がのぞく。形や配色は時代を想定した創作。

- 使える所: JSON の台本
- 別名: えびら、矢筒、矢入れ、矢羽、弓矢、武具、鎌倉武士、騎射、quiver、arrows
- 向く: 源平の武者や鎌倉武士が太刀と弓矢を身に着ける場面
- 向かない: 矢を抜く芝居。射る場面の弓と矢は `props/bow`
- 置き方: `stages/river-bank` では人を `bank` に立たせ、小道具の置き場はその人の名前にする
- 撮り方: 正面からは鎧に隠れる。背後の `back` から腰と矢羽を入れる
- 注意: `arrows` は0〜16本。弓を射っても残数は変わらない
- 注意: `trim` は縁と横木の色

箙と予備の矢を身に着けた姿を映す台本。このまま動く。

```json
{
  "format": 2,
  "title": "箙と予備の矢",
  "seed": 1,
  "cast": [
    {
      "id": "actor",
      "name": "演者",
      "person": {
        "seed": 8,
        "sex": 1,
        "age": 28,
        "costume": "japanPeriods.yoshitsuneBattle"
      }
    }
  ],
  "props": [
    {
      "id": "item",
      "name": "箙と予備の矢",
      "prop": "ebira",
      "values": {}
    },
    {
      "id": "sword",
      "name": "太刀",
      "prop": "scabbard",
      "values": {
        "blade": "tachi"
      }
    }
  ],
  "scenes": [
    {
      "id": "scene",
      "title": "箙と予備の矢",
      "stage": "river-bank",
      "time": "day",
      "seen": "as-film",
      "begins": {
        "at": {
          "actor": "bank",
          "item": "actor",
          "sword": "actor"
        }
      },
      "beats": [
        {
          "id": "b0",
          "events": [
            {"id":"s0","do":"shot","on":"actor","size":"whole","height":"eye","from":"back"},
            {"id":"w0","do":"wait","long":"long"}
          ]
        },
        {
          "id": "b1",
          "events": [
            {"id":"s1","do":"shot","on":"actor","size":"knees","height":"eye","from":"back"},
            {"id":"w1","do":"wait","long":"long"}
          ]
        }
      ]
    }
  ]
}
```

<!-- 確かめた版 1-220ac6 -->
