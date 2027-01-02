# 鍛冶炉とふいご（炭を並べた石の炉と木の柄の送風具）

低い石組みの中に、黒い炭と赤や橙の炭が並ぶ。隣には木の板で革を挟んだふいごがあり、金属の筒が炉につながる。合わせた幅は約1.8 m。

- 使える所: JSON の台本
- 別名: 鍛冶炉、鍛冶場、鍛冶屋、石炉、火床、炭火、ふいご、鞴、送風具、ドワーフの鍛冶場、工房、北欧神話、bellows、forge
- 向く: 鍛冶師の仕事場を見せる場面、炭火とふいごのつながりを見せる場面
- 向かない: ふいごを動かす場面、火の粉を飛ばす場面
- 置き方: `stages/stone-town` の `centre` に置く。炉とふいごは床置きで動かない
- 撮り方: 道具を狙い、高い位置から全身の寄りで撮ると、炭とふいごの両方が見える
- 近い物: 金づちと金床は `props/smithanvil`

`kind` は一組の `both`、炉だけの `hearth`、ふいごだけの `bellows`。`fire` は赤い炭が混じる `hot` と黒く冷めた `cold`。

鍛冶炉とふいごを見せる台本。このまま動く。

```json
{ "format": 2, "title": "鍛冶炉とふいごを見せる", "seed": 1,
  "cast": [{ "id": "ann", "name": "アン", "person": { "seed": 1, "sex": 0, "age": 30 } }],
  "props": [{ "id": "it", "name": "鍛冶炉", "prop": "smith-forge" }],
  "scenes": [{ "id": "s1", "title": "鍛冶炉とふいごを見せる", "stage": "stone-town", "time": "day", "seen": "as-film", "begins": { "at": { "ann": "centre-beside", "it": "centre" } },
    "beats": [
      { "id": "b1", "events": [{ "id": "e1", "do": "shot", "on": "it", "size": "whole", "height": "high" }, { "id": "e2", "do": "wait", "long": "long" }] }] }] }
```

<!-- 確かめた版 1-37862b -->
