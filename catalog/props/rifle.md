# 西部劇のレバー式ライフル

暗い細身の銃身の下に短い筒が沿う。くるみ色の木の台と、真鍮色の中央に沿う輪が見える。西部劇の演者が木部の前後に両手を掛けて運ぶ小道具。

- 使える所: JSON の台本
- 別名: レバー式ライフル、長銃、ライフル、カービン、西部劇の長銃、レバーアクション、舞台小道具、lever action rifle、western rifle
- 向く: 保安官が机から小道具を取り上げ、運んで形を見せる場面。机に置いた小道具を上から見る場面
- 向かない: 発射や装填の場面
- 置き方: `stages/room` の木の机で、人を `behind-table`、小道具を `table-middle` に置く
- 撮り方: 人が見せる場面は膝上。形だけを見るときは高い位置から全体を収める
- 近い物: 横に並んだ二本の銃身は `props/shotgun`。片手で提げる拳銃は `props/pistol`。

`long` は小道具の長さ（0.8〜1.24 m）。`wood` は色だけで、`walnut` が茶色、`beech` が淡い木の色。

保安官が上から木部に指を掛けて取り上げ、運んで見せる。元の机に戻し、指を開いて手を離す。

```json
{
  "format": 2,
  "title": "レバー式ライフルの見本",
  "seed": 1,
  "stages": {"office":{"name":"保安官の部屋", "like":"room", "values":{"table":"wood", "wide":8, "deep":7}}},
  "cast": [{"id":"sheriff", "name":"保安官", "person":{"seed":83129, "costume":"western.sheriff", "sex":-0.78, "age":52, "pose":"plain", "portrait":true, "looks":0.85, "drawn":0.47, "likeness":0.7, "kinds":{"contour":"diamond", "eyes":"almond", "nose":"straight", "mouth":"thin"}, "face":{"cheekboneOut":0.22, "chinLong":0.22, "noseWidth":-0.18, "eyeTilt":-0.13}, "body":{"height":0.44, "weight":0.16, "shoulderWidth":0.35}, "hair":{"kind":"lowTail", "long":0.18, "part":0.72, "grey":0.53, "hatColour":"#4e4d53"}, "look":{"hair":"darkBrown", "iris":"grey", "beard":"none", "brow":"natural", "relief":0.61}, "mood":{"squint":0.08}, "wear":{"topColour":"#d7cabc", "overColour":"#42515b", "bottomColour":"#666871", "waistColour":"#4c3730", "shoeColour":"#383035", "necklace":"bowTie", "mark":"sheriffStar", "pattern":"plain"}}}],
  "props": [{"id":"prop", "name":"レバー式ライフル", "prop":"rifle"}],
  "scenes": [{
    "id": "s1",
    "title": "レバー式ライフルを見せる",
    "stage": "office",
    "time": "day",
    "seen": "as-film",
    "begins": {"at":{"sheriff":"behind-table", "prop":"table-middle"}},
    "beats": [
      {"id":"b1", "events":[{"id":"s1a", "do":"shot", "size":"knees", "on":"sheriff", "from":"front"}, {"id":"pick", "do":"pickUp", "who":"sheriff", "what":"prop"}]},
      {"id":"b2", "events":[{"id":"s2a", "do":"shot", "size":"whole", "on":"sheriff", "from":"front", "how":"follow"}, {"id":"carry", "do":"walk", "who":"sheriff", "to":"behind-table-beside"}]},
      {"id":"b3", "events":[{"id":"s3a", "do":"shot", "size":"knees", "on":"sheriff", "from":"front"}, {"id":"show", "do":"use", "who":"sheriff", "what":"prop", "how":"show"}]},
      {"id":"b4", "events":[{"id":"s4a", "do":"shot", "size":"whole", "on":"sheriff", "from":"front", "how":"follow"}, {"id":"back", "do":"walk", "who":"sheriff", "to":"behind-table"}]},
      {"id":"b5", "events":[{"id":"s5a", "do":"shot", "size":"knees", "on":"sheriff", "from":"front"}, {"id":"put", "do":"putDown", "who":"sheriff", "what":"prop", "at":"table-middle"}]},
      {"id":"b6", "events":[{"id":"s6a", "do":"shot", "size":"whole", "on":"prop", "height":"high"}, {"id":"view", "do":"wait", "long":"short"}]}
    ]
  }]
}
```

<!-- 確かめた版 2-60c8a5 -->
