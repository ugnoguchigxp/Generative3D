# 檜扇と紙扇

平安の公家や女房が手にする扇。檜扇には要から広がる木の薄板と朱の親骨、紙扇には交互に折れた白い面が見える。形や配色は時代を想定した創作。

- 使える所: JSON の台本
- 別名: ひおうぎ、扇子、衵扇、舞扇、宮廷の扇、桧扇、おうぎ、檜の扇、folding fan、hiogi
- 向く: 女房が手に扇を取る場面、広げた扇を胸元で見せる場面
- 向かない: 持ったまま開く芝居。開き具合は配置時に選ぶ
- 置き方: `stages/temple-veranda` では人と物を `middle` に置き、片手で拾う
- 撮り方: 手元を含む膝までの寄りで扇の広がりが分かる
- 近い物: 文を持たせるなら `props/courtpage`、笏なら `props/saho` を選ぶ
- 注意: `open` が0で閉じ、1で開く。`leaves` は板か骨の枚数、`long` は要からの長さ
- 注意: `trim` で親骨の色を選ぶ

| 値 `kind` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `cypress` | 檜扇 | ひおうぎ、桧扇、宮廷の扇 | 平安の女房の扇。要から檜の薄板が広がり、朱の親骨と金の留めが見える |
| `paper` | 紙扇 | かわほり扇、紙の扇子 | 細い骨の間で白い紙が山折りと谷折りを繰り返し、縁に金の線が走る |

檜扇を拾い上げる台本。このまま動く。

```json
{
  "format": 2,
  "title": "檜扇",
  "seed": 1,
  "cast": [
    {
      "id": "actor",
      "name": "演者",
      "person": {
        "seed": 8,
        "sex": -1,
        "age": 28,
        "costume": "japanPeriods.shonagon"
      }
    }
  ],
  "props": [
    {
      "id": "item",
      "name": "檜扇",
      "prop": "hiogi",
      "values": {}
    }
  ],
  "scenes": [
    {
      "id": "scene",
      "title": "檜扇",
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

<!-- 確かめた版 1-305dc6 -->
