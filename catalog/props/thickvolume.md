# 厚い大きな本（赤茶の革に金の飾りの一冊）

赤茶の革で綴じた厚い本で、表紙に金の細い枠と星形、背に綴じ目の筋がある。高さ約30 cm、厚さ約7 cm。両手で持つ。
元は、イブン・アル・ハイサムの光の本のラテン語訳を、のちにケプラーが読む話の小道具。表紙の飾りは作り物。

- 使える所: JSON の台本
- 別名: 厚い本、大きな本、分厚い本、本、書物、洋書、古典、大著、革表紙の本、ラテン語の本、book、big book、thick book、tome、volume
- 向く: 学者のもとに大事な大著が届き、手に持って紹介してから机に置く場面
- 向かない: 本を開いてページを読ませる場面（開かない）
- 置き方: 初めから人に持たせる。机のある `stages/room` で `behind-table` から置くと、机の上に表紙を見せて立つ
- 撮り方: 持つ人を狙った膝までか全身の寄りで撮る
- 注意: 持つ人を狙った胸までの寄りでは、本が画面の下に切れる
- 近い物: 薄くて小さい茶色の本は `props/oldvolume`

学者が厚い本を持って歩き、机に置く。このまま動く。

```json
{ "format": 2, "title": "とどいた大きな本", "seed": 1,
  "stages": {"study": {"name": "書斎", "like": "room", "values": {"style": "western", "lamp": "candles", "switch": "none", "windows": 2, "table": "wood", "sun": "left", "wide": 6.6, "deep": 5.8, "high": 3.2, "wallStuff": "cream-wall", "floorStuff": "oak-floor"}}},
  "cast": [{"id": "man", "name": "学者", "person": {"seed": 1604, "sex": 1, "age": 32, "costume": "medieval.merchant"}}],
  "props": [{"id": "book", "name": "大きな本", "prop": "thickvolume"}],
  "scenes": [{ "id": "s1", "title": "とどいた大きな本", "stage": "study", "time": "day", "seen": "as-film", "begins": {"at": {"man": "floor-middle", "book": "man"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "man", "size": "knees"}, {"id": "e2", "do": "say", "who": "man", "text": "光のことを書いた、大きな本がとどいた。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "man", "size": "whole"}, {"id": "e4", "do": "walk", "who": "man", "to": "behind-table"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "man", "size": "knees"}, {"id": "e6", "do": "putDown", "who": "man", "what": "book"}]},
      {"id": "b4", "events": [{"id": "e7", "do": "shot", "on": "man", "size": "knees"}, {"id": "e8", "do": "say", "who": "man", "text": "五百年より前に、書かれた本だ。"}]},
      {"id": "b5", "events": [{"id": "e9", "do": "shot", "on": "book", "size": "chest"}, {"id": "e10", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 1-641a45 -->
