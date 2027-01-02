# 陰陽師の六壬式盤・硯箱・灯台・箏

四角い木の地盤の上に円い天盤があり、縁に目盛り、中央に星を結んだ線が見える。墨をする道具、油皿を載せた灯台や長い弦楽器も選べる。形や配色は時代を想定した創作。

- 使える所: JSON の台本
- 別名: 陰陽道、安倍晴明、占い、りくじんしきばん、式占、天盤、硯、筆置き、水滴、油灯、灯明、こと、十三弦、koto
- 向く: 陰陽師が机の上の盤を見る場面、女房の脇に筆記具をそろえる場面
- 向かない: 盤や箏を手で扱う芝居。筆を持つ場面は `props/pen`
- 置き方: `stages/room` の木の机の `table-middle` に置き、人は `behind-table`
- 撮り方: 真上から盤を狙うと、机の上の円と四角が分かれる
- 注意: `angle` で式盤の星と目盛りが回る角度を度で指定する。目盛りは装飾で占いの計算はしない
- 注意: `trim` で天盤や箱の縁の色を選ぶ

| 値 `kind` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `shikiban` | 六壬式盤 | りくじんしきばん、式盤、占いの盤 | 陰陽師が使う四角い地盤と丸い天盤。金色の目盛りと星を結んだ線が見える |
| `suzuribako` | 硯箱 | すずりばこ、筆記具一式 | 文机に置く漆の箱。開いた箱の中に硯、筆、水滴が並ぶ |
| `todai` | 油皿の灯台 | とうだい、灯明、油灯 | 室内を照らす背の高い灯台。細い柱の上に油皿を載せ、火をともした姿 |
| `koto` | 箏 | こと、十三弦、そうのこと | 横長の木の胴に十三本の弦を張り、白い琴柱がずれて並ぶ |

六壬式盤を置いて映す台本。このまま動く。

```json
{
  "format": 2,
  "title": "六壬式盤",
  "seed": 1,
  "stages": {
    "heya": {
      "like": "room",
      "name": "座敷",
      "values": {
        "style": "japanese",
        "table": "wood",
        "wide": 9,
        "deep": 8,
        "high": 3.6
      }
    }
  },
  "cast": [
    {
      "id": "actor",
      "name": "演者",
      "person": {
        "seed": 8,
        "sex": 1,
        "age": 28,
        "costume": "japanPeriods.seimei"
      }
    }
  ],
  "props": [
    {
      "id": "item",
      "name": "六壬式盤",
      "prop": "courtdesk",
      "values": {}
    }
  ],
  "scenes": [
    {
      "id": "scene",
      "title": "六壬式盤",
      "stage": "heya",
      "time": "day",
      "seen": "as-film",
      "begins": {
        "at": {
          "actor": "behind-table",
          "item": "table-middle"
        }
      },
      "beats": [
        {
          "id": "b0",
          "events": [
            {"id":"s0","do":"shot","on":"item","size":"chest","height":"high"},
            {"id":"w0","do":"wait","long":"long"}
          ]
        },
        {
          "id": "b1",
          "events": [
            {"id":"s1","do":"shot","on":"item","size":"close","height":"high"},
            {"id":"w1","do":"wait","long":"long"}
          ]
        }
      ]
    }
  ]
}
```

<!-- 確かめた版 1-e5c11a -->
