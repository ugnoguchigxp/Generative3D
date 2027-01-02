# うすい古い本（擦れた革表紙の一冊）

茶色い革で綴じた薄い本で、表紙に細い枠と星形の飾りがある。高さ約23 cm、厚さ約2 cm。両手で持つ。
元は11世紀のイブン・アル・ハイサムが、前に書いた光の本は捨ててほしいと書いた話の小道具。表紙の飾りは作り物。

- 使える所: JSON の台本
- 別名: 古い本、薄い本、本、書物、古書、写本、冊子、革の本、前に書いた本、光と目の本、book、old book、thin book、volume
- 向く: 学者が自分の古い本を手に持って語る場面、本を机に置く場面
- 向かない: 本を開いてページを見せる場面（開かない）
- 置き方: 初めから人に持たせる。机のある `stages/room` で `behind-table` から置くと、机の上に表紙を見せて立つ
- 撮り方: 持つ人を狙った膝までか全身の寄りで撮る
- 注意: 持つ人を狙った胸までの寄りでは、本が画面の下に切れる
- 近い物: 厚くて大きい赤茶の本は `props/thickvolume`

学者が古い本を持って歩き、机に置く。このまま動く。

```json
{ "format": 2, "title": "前に書いた本", "seed": 1,
  "stages": {"study": {"name": "書斎", "like": "room", "values": {"style": "middle-eastern", "floorStuff": "clay-pavers", "lamp": "candles", "switch": "none", "windows": 2, "table": "wood", "sun": "left", "wide": 7.4, "deep": 6, "high": 3.2}}},
  "cast": [{"id": "man", "name": "学者", "person": {"seed": 9650, "sex": 1, "age": 58, "costume": "ancient.teacher"}}],
  "props": [{"id": "book", "name": "本", "prop": "oldvolume"}],
  "scenes": [{ "id": "s1", "title": "前に書いた本", "stage": "study", "time": "day", "seen": "as-film", "begins": {"at": {"man": "floor-middle", "book": "man"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "man", "size": "knees"}, {"id": "e2", "do": "say", "who": "man", "text": "これは、わたしが前に書いた本です。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "man", "size": "whole"}, {"id": "e4", "do": "walk", "who": "man", "to": "behind-table"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "man", "size": "knees"}, {"id": "e6", "do": "putDown", "who": "man", "what": "book"}]},
      {"id": "b4", "events": [{"id": "e7", "do": "shot", "on": "man", "size": "knees"}, {"id": "e8", "do": "say", "who": "man", "text": "この本を見つけた人は、すててください。"}]},
      {"id": "b5", "events": [{"id": "e9", "do": "shot", "on": "book", "size": "chest"}, {"id": "e10", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 1-5f4a70 -->
