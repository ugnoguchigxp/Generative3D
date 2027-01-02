# 牛の丸焼きと鮭と酒樽のごちそうの食卓（宴の大きな料理台）

低い長い台に、角のある牛の丸焼きが大皿に横たわり、鮭が8匹並び、手前の床に木の酒樽が3つ立つ。幅は約3 m。
北欧神話の詩の「牛1頭、鮭8匹、蜜酒3樽」を大きく見せるための物。簡素な絵柄。

- 使える所: JSON の台本
- 別名: ごちそう、宴会、ご馳走、料理、食卓、祝宴、披露宴、結婚のお祝い、酒盛り、丸焼き、牛、鮭、酒樽、蜜酒、北欧神話、バイキング、feast、banquet
- 向く: 宴の大きな料理を見せて数える場面。全部食べた後の骨と空の樽を見せる場面
- 向かない: 料理を手に取る、食べる身ぶりの場面（持てない）。手に持つパンは `props/bread`
- 置き方: `stages/room`（style を medieval、9×7×4 m、値 table を none）の `floor-middle-beside`
- 撮り方: 物を狙った全身の寄り（目の高さ）で全体が入る。胸までや接写は牛の体で画面がふさがる

| 値 `left` | 姿 |
| --- | --- |
| `all` | 牛の丸焼き、鮭、立った樽がそろう |
| `bones` | 牛と魚の骨だけになり、樽は横に倒れる |

召し使いが、ごちそうの食卓を見て驚く台本。このまま動く。

```json
{ "format": 2, "title": "ごちそうの食卓", "seed": 1,
  "stages": {"hall":{"name":"館の広間","like":"room","values":{"style":"medieval","wide":9,"deep":7,"high":4,"table":"none"}}},
  "cast": [{"id":"maid","name":"召し使い","person":{"seed":3012,"sex":0,"age":24,"costume":"medieval.peasant"}}],
  "props": [{"id":"food","name":"ごちそう","prop":"feast","values":{"left":"all"}}],
  "scenes": [{ "id": "s1", "title": "ごちそうの食卓", "stage": "hall", "time": "day", "seen": "as-film",
    "begins": {"at":{"food":"floor-middle-beside","maid":"behind-table-beside"},"faces":{"maid":"food"}},
    "beats": [
      { "id": "b1", "events": [
        {"id":"e1","do":"shot","on":"food","size":"whole","height":"eye","how":"pull-out"},
        {"id":"e2","do":"narrate","text":"牛が一頭と、鮭が八匹。お酒の樽が三つです。"} ] },
      { "id": "b2", "events": [
        {"id":"e3","do":"shot","on":"maid","size":"chest","from":"front"},
        {"id":"e4","do":"look","who":"maid","at":"food"},
        {"id":"e5","do":"say","who":"maid","text":"こんなに、たくさん。"} ] } ] }] }
```

- 食べ終わった後にする: `food` の `values` を `{ "left": "bones" }` にする。最初の語りの数え方も替える

<!-- 確かめた版 2-4d95dd -->
